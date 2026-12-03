import * as core from '@actions/core';
import { readFileSync, existsSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { load } from 'js-yaml';
import { validate } from 'jsonschema';
import fg from 'fast-glob';
import { execGcloud } from '../../setup-gcloud/src/exec-gcloud.js';
import { upload } from './upload-gcs.js';

import globalSchema from './global-settings.schema.json';
import clanSchema from './clan-settings.schema.json';

const validateSettings = (filePath, data, schema) => {
  const result = validate(data, schema, { nestedErrors: true });
  if (!result.valid) {
    throw new Error(`${filePath} is not valid.\n${result.toString()}`);
  }
};

const GCS_BUCKET = 'extenda-agent-artifacts';
const GCS = `gs://${GCS_BUCKET}`;
const CD = '${CLAUDE_PROJECT_DIR}';
// Clan files in agent-registry/config/ that land in .agent/ of every clan repo.
const CLAN_AGENT_FILES = ['conventions.md', 'review.md'];

const fetchGlobalBaseline = async () => {
  const tmpPath = path.join(tmpdir(), `global-settings-${process.pid}.yaml`);
  try {
    await execGcloud(
      ['storage', 'cp', `${GCS}/config/settings.yaml`, tmpPath],
      'gcloud',
      true,
    );
    return load(readFileSync(tmpPath, 'utf8'));
  } finally {
    try { unlinkSync(tmpPath); } catch { /* ignore */ }
  }
};

const filename = (scriptPath) => path.basename(scriptPath);

// Quote an argument for POSIX sh. Plain tokens such as `--baseline` stay bare.
const SHELL_SAFE_ARG = /^[A-Za-z0-9_@%+=:,./-]+$/;

const shellQuote = (arg) => {
  const str = String(arg);
  if (SHELL_SAFE_ARG.test(str)) return str;
  const escaped = str.replaceAll("'", String.raw`'\''`);
  return `'${escaped}'`;
};

const argString = (entry) => (entry.args ?? []).map(shellQuote).map((a) => ` ${a}`).join('');

// The interpreter a hook script is started with: node for a .mjs script,
// bash for everything else. Node is a prerequisite of the orchestrator install.
const interpreter = (script) => (script.endsWith('.mjs') ? 'node' : 'bash');

// Events whose hook guards a tool call before it runs. When the hook cannot run
// there (script not downloaded yet, or node not installed), the command blocks
// the tool call with exit 2 and a stderr message instead of allowing it.
const FAIL_CLOSED_EVENTS = new Set(['PreToolUse']);

// Builds the command for a hook script in the given event. The script is the
// last command so its exit code propagates; exit 2 blocks the tool call or stop.
//
// PreToolUse fails closed: a missing script, or node missing for a .mjs script,
// exits 2 with a stderr message, so a guard that never ran does not allow the
// call. Every other event fails open (a missing script is a no-op), so a
// missing file never blocks a stop or a turn.
//
// The script is started with `bash` or `node` and tested with `-f`, never
// `-x`: the executable bit is not reliable (it is lost on every download, and
// Windows has none), and hook commands run in Git Bash there too.
const hookCommand = (entry, event) => {
  const name = filename(entry.script);
  const script = `"${CD}/.claude/hooks/${name}"`;
  const run = interpreter(name);
  const call = `${run} ${script}${argString(entry)}`;
  if (!FAIL_CLOSED_EVENTS.has(event)) {
    return `[ -f ${script} ] || exit 0; ${call}`;
  }
  const block = (message) => `{ echo ${shellQuote(message)} >&2; exit 2; }`;
  const missing = block(
    `agent-guard: .claude/hooks/${name} is missing, so this tool call is blocked. ` +
      'Start a new session so the SessionStart sync installs the hooks (needs gcloud auth login and node).',
  );
  const noNode = block(
    'agent-guard: node is not installed, so this tool call is blocked. ' +
      'Install Node.js, then start a new session.',
  );
  const nodeCheck = run === 'node' ? `command -v node >/dev/null 2>&1 || ${noNode}; ` : '';
  return `[ -f ${script} ] || ${missing}; ${nodeCheck}${call}`;
};

const hookCmd = (command, timeout) => ({
  type: 'command',
  command,
  ...(timeout ? { timeout } : {}),
});

const hookEntryCmd = (entry, event) => hookCmd(hookCommand(entry, event), entry.timeout);

// The bootstrap hook's timeout is the SUM of the SessionStart scripts' own
// timeouts plus an allowance for its download, validation and install.
const SETUP_TIMEOUT_ALLOWANCE = 60;

// Global SessionStart scripts, then the clan's; a clan script named like a global one is skipped.
const sessionStartScripts = (baseline, clanConfig, clanName) => {
  const global = baseline?.hooks?.SessionStart ?? [];
  if (!clanName) return global;
  const globalNames = new Set(global.map((e) => filename(e.script)));
  const clan = (clanConfig?.hooks?.SessionStart ?? []).filter(
    (e) => !globalNames.has(filename(e.script)),
  );
  return [...global, ...clan];
};

// `--run 'script args'`: the bootstrap script splits the value on spaces, so the
// script name and every argument must be shell-safe words.
const runArg = (entry) => {
  const words = [filename(entry.script), ...(entry.args ?? []).map(String)];
  const bad = words.find((w) => !SHELL_SAFE_ARG.test(w));
  if (bad !== undefined) {
    throw new Error(
      `SessionStart script names and args must match ${SHELL_SAFE_ARG} when bootstrap is set: ${JSON.stringify(bad)} (${entry.script})`,
    );
  }
  return ` --run ${shellQuote(words.join(' '))}`;
};

// With `bootstrap` in the global baseline, SessionStart is one command that runs
// that script: it checks the gcloud credentials, downloads the config in one copy,
// validates and installs it, then runs the SessionStart scripts given with --run.
// The command downloads the script first when the repository does not have it yet
// (its settings.json came from an older version).
const bootstrapHooks = (baseline, clanConfig, clanName) => {
  const name = filename(baseline.bootstrap);
  const clanArg = clanName ? ` --clan ${shellQuote(clanName)}` : '';
  const scripts = sessionStartScripts(baseline, clanConfig, clanName);
  const runs = scripts.map(runArg).join('');
  const run = interpreter(name);
  const check = run === 'node' ? 'node --check' : 'bash -n';
  const fix =
    run === 'node'
      ? ', or node is not installed. Install Node.js or run gcloud auth login'
      : '. Run gcloud auth login';
  const command =
    `s="${CD}/.claude/hooks/${name}"; ` +
    `[ -f "$s" ] || CLOUDSDK_CORE_DISABLE_PROMPTS=1 gcloud storage cp ${GCS}/hooks/${name} "$s" </dev/null >/dev/null 2>&1; ` +
    `if ${check} "$s" 2>/dev/null; then ${run} "$s"${clanArg}${runs}; ` +
    `else echo '{"systemMessage":"agent-sync: .claude/hooks/${name} is missing and could not be downloaded${fix}, then start a new session."}'; fi`;
  const timeout =
    scripts.reduce((sum, e) => sum + (e.timeout ?? 0), 0) +
    SETUP_TIMEOUT_ALLOWANCE;
  return [hookCmd(command, timeout)];
};

// The bootstrap script is the only way settings.json syncs the agent config.
const buildSessionStartHooks = (baseline, clanConfig, clanName) => {
  if (!baseline?.bootstrap) {
    throw new Error(
      'The global baseline has no bootstrap: settings.json would not sync the agent config',
    );
  }
  return bootstrapHooks(baseline, clanConfig, clanName);
};

export const buildSettingsJson = (baseline, clanConfig, clanName) => {
  const basePerms = baseline?.permissions?.allow ?? [];
  const clanPerms = clanConfig?.permissions?.allow ?? [];
  const allPerms = [...new Set([...basePerms, ...clanPerms])];

  const preToolUse = [
    ...(baseline?.hooks?.PreToolUse ?? []).map((e) => ({
      matcher: e.matcher,
      hooks: [hookEntryCmd(e, 'PreToolUse')],
    })),
    ...(clanConfig?.hooks?.PreToolUse ?? []).map((e) => ({
      matcher: e.matcher,
      hooks: [hookEntryCmd(e, 'PreToolUse')],
    })),
  ];

  const postToolUse = [
    ...(baseline?.hooks?.PostToolUse ?? []),
    ...(clanConfig?.hooks?.PostToolUse ?? []),
  ].map((e) => ({ matcher: e.matcher, hooks: [hookEntryCmd(e, 'PostToolUse')] }));

  const stop = [
    ...(baseline?.hooks?.Stop ?? []),
    ...(clanConfig?.hooks?.Stop ?? []),
  ].map((e) => ({ hooks: [hookEntryCmd(e, 'Stop')] }));

  return {
    ...(baseline?.agent ? { agent: baseline.agent } : {}),
    permissions: { allow: allPerms },
    hooks: {
      // Run for events that begin a new session id: startup, clear and fork. Skip resume and
      // compact, which keep the session id: running verify-on-stop.sh --baseline again there
      // would hide earlier edits from Stop.
      SessionStart: [
        {
          matcher: 'startup|clear|fork',
          hooks: buildSessionStartHooks(baseline, clanConfig, clanName),
        },
      ],
      ...(preToolUse.length ? { PreToolUse: preToolUse } : {}),
      ...(postToolUse.length ? { PostToolUse: postToolUse } : {}),
      ...(stop.length ? { Stop: stop } : {}),
    },
  };
};

// The direct children of gs://<bucket>/<gcsPrefix>/ (no subdirectories). Throws when the listing fails.
const listGcsFiles = async (gcsPrefix) => {
  const lsOut = await execGcloud(['storage', 'ls', `${GCS}/${gcsPrefix}/`], 'gcloud', true);
  return (lsOut || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('gs://') && !l.endsWith('/'))
    .map((l) => l.replace(`gs://${GCS_BUCKET}/${gcsPrefix}/`, ''))
    .filter(Boolean);
};

// PreToolUse hooks fail closed, so a settings.json whose PreToolUse script is never uploaded would
// block every matching tool call in every syncing repo, and a new session cannot fix it.
// Returns the PreToolUse script names for which `exists(name)` is false.
const missingPreToolUseScripts = (config, exists) =>
  (config?.hooks?.PreToolUse ?? [])
    .map((e) => filename(e.script))
    .filter((name) => !exists(name));

const preToolUseError = (file, missing, where) =>
  new Error(
    `${file}: PreToolUse script ${missing.join(', ')} does not exist in ${where}. ` +
      'A PreToolUse hook whose script is missing blocks every matching tool call.',
  );

// Global PreToolUse scripts must be in global/hooks/, which is uploaded to hooks/.
const checkGlobalPreToolUseScripts = (registryRoot, globalConfig) => {
  const dir = path.join(registryRoot, 'global', 'hooks');
  const missing = missingPreToolUseScripts(globalConfig, (name) => existsSync(path.join(dir, name)));
  if (missing.length) {
    throw preToolUseError('global/settings.yaml', missing, 'agent-registry/global/hooks/');
  }
};

// Clan PreToolUse scripts must be in the clan's config/hooks/ or be a global hook: global/hooks/
// in the platform repo, otherwise the hooks published to gs://<bucket>/hooks/.
const checkClanPreToolUseScripts = async (registryRoot, clanConfig, hasGlobal) => {
  const clanDir = path.join(registryRoot, 'config', 'hooks');
  const globalDir = path.join(registryRoot, 'global', 'hooks');
  let missing = missingPreToolUseScripts(
    clanConfig,
    (name) =>
      existsSync(path.join(clanDir, name)) ||
      (hasGlobal && existsSync(path.join(globalDir, name))),
  );
  if (missing.length && !hasGlobal) {
    let published;
    try {
      published = new Set(await listGcsFiles('hooks'));
    } catch (e) {
      throw new Error(
        `Could not list the global hooks in GCS to check the PreToolUse scripts ${missing.join(', ')}: ${e.message}`,
        { cause: e },
      );
    }
    missing = missing.filter((name) => !published.has(name));
  }
  if (missing.length) {
    throw preToolUseError(
      'config/settings.yaml',
      missing,
      'agent-registry/config/hooks/ or the global hooks',
    );
  }
};

// gcloud storage reports an empty prefix as "The following URLs matched no objects or files".
const NO_OBJECTS = /matched no objects/;

// The clans that pushed config/<clan>/settings.yaml, with their parsed settings. Only an empty
// config/ (the first publish) means no clans. Any other listing error, or a clan settings.yaml
// that cannot be fetched, throws: the clans could not be checked before the global hooks change.
const fetchPublishedClans = async () => {
  let lsOutput;
  try {
    lsOutput = await execGcloud(['storage', 'ls', `${GCS}/config/`], 'gcloud', true);
  } catch (e) {
    if (NO_OBJECTS.test(e.message)) return [];
    throw new Error(`Could not list the published clans in GCS to check them: ${e.message}`, {
      cause: e,
    });
  }
  const clanNames = (lsOutput || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.endsWith('/') && l.includes('/config/'))
    .map((l) => l.replace(/.*\/config\/([^/]+)\/$/, '$1'))
    .filter(Boolean);

  const clans = [];
  for (const clanName of clanNames) {
    const tmpYamlPath = path.join(tmpdir(), `clan-yaml-${clanName}-${process.pid}`);
    try {
      await execGcloud(
        ['storage', 'cp', `${GCS}/config/${clanName}/settings.yaml`, tmpYamlPath],
        'gcloud',
        true,
      );
      clans.push({ clanName, clanConfig: load(readFileSync(tmpYamlPath, 'utf8')) });
    } catch (e) {
      throw new Error(
        `Could not fetch config/${clanName}/settings.yaml from GCS to check the clan: ${e.message}`,
        { cause: e },
      );
    } finally {
      try { unlinkSync(tmpYamlPath); } catch { /* ignore */ }
    }
  }
  return clans;
};

// A global publish deletes every published global hook that is no longer in global/hooks/ and
// rebuilds every clan's settings.json. Fails when a clan's PreToolUse script is in neither
// global/hooks/ nor that clan's own hooks, so no clan gets a blocking hook whose script is gone.
// A clan's own hooks are hooks/<clan>/ in GCS, except for a clan marked `local`: this run uploads
// its settings.yaml and config/hooks/, so it is checked against those local files.
const checkPublishedClanPreToolUseScripts = async (registryRoot, clans) => {
  const globalDir = path.join(registryRoot, 'global', 'hooks');
  const localClanDir = path.join(registryRoot, 'config', 'hooks');
  const problems = [];
  for (const { clanName, clanConfig, local } of clans) {
    let missing = missingPreToolUseScripts(
      clanConfig,
      (name) =>
        existsSync(path.join(globalDir, name)) ||
        (local && existsSync(path.join(localClanDir, name))),
    );
    if (!missing.length || local) {
      if (missing.length) problems.push(`${clanName} (${missing.join(', ')})`);
      continue;
    }
    let clanHooks;
    try {
      clanHooks = new Set(await listGcsFiles(`hooks/${clanName}`));
    } catch (e) {
      if (!NO_OBJECTS.test(e.message)) {
        throw new Error(
          `Could not list hooks/${clanName}/ in GCS to check the clan: ${e.message}`,
          { cause: e },
        );
      }
      clanHooks = new Set();
    }
    missing = missing.filter((name) => !clanHooks.has(name));
    if (missing.length) problems.push(`${clanName} (${missing.join(', ')})`);
  }
  if (problems.length) {
    throw new Error(
      `Clan PreToolUse scripts would be missing after this publish: ${problems.join('; ')}. ` +
        "They are in neither agent-registry/global/hooks/ nor the clan's own hooks, " +
        'and a PreToolUse hook whose script is missing blocks every matching tool call.',
    );
  }
};

const syncFiles = async (localDir, gcsPrefix, dryRun) => {
  const localFiles = existsSync(localDir)
    ? fg.sync('**/*', { cwd: localDir, onlyFiles: true })
    : [];

  for (const file of localFiles) {
    const localPath = path.join(localDir, file);
    const gcsPath = `${gcsPrefix}/${file}`;
    if (dryRun) {
      core.info(`[dry-run] Would upload ${file} → gs://${GCS_BUCKET}/${gcsPath}`);
    } else {
      await upload(localPath, gcsPath);
      core.info(`Uploaded: gs://${GCS_BUCKET}/${gcsPath}`);
    }
  }

  // Delete GCS objects no longer present locally (non-recursive — subdirs owned by other clans are untouched)
  let gcsFiles;
  try {
    gcsFiles = await listGcsFiles(gcsPrefix);
  } catch {
    return; // prefix not in GCS yet — nothing to delete
  }

  const localSet = new Set(localFiles);
  for (const f of gcsFiles) {
    if (!localSet.has(f)) {
      const gcsPath = `${gcsPrefix}/${f}`;
      if (dryRun) {
        core.info(`[dry-run] Would delete gs://${GCS_BUCKET}/${gcsPath}`);
      } else {
        await execGcloud(['storage', 'rm', `${GCS}/${gcsPath}`], 'gcloud', true);
        core.info(`Deleted: gs://${GCS_BUCKET}/${gcsPath}`);
      }
    }
  }
};

// Uploads config/<file> to config/<clan>/<file>, or deletes the published copy when the clan removed the file,
// so a removed conventions or review policy stops reaching new sessions.
const syncAgentFile = async (registryRoot, clanName, f, dryRun) => {
  const localPath = path.join(registryRoot, 'config', f);
  const gcsPath = `config/${clanName}/${f}`;
  if (existsSync(localPath)) {
    if (dryRun) {
      core.info(`[dry-run] Would upload ${f} → gs://${GCS_BUCKET}/${gcsPath}`);
    } else {
      await upload(localPath, gcsPath);
      core.info(`Uploaded: gs://${GCS_BUCKET}/${gcsPath}`);
    }
    return;
  }
  if (dryRun) {
    core.info(`[dry-run] Would delete gs://${GCS_BUCKET}/${gcsPath} if it exists`);
    return;
  }
  try {
    await execGcloud(['storage', 'rm', `${GCS}/${gcsPath}`], 'gcloud', true);
    core.info(`Deleted: gs://${GCS_BUCKET}/${gcsPath}`);
  } catch {
    // Not published — nothing to delete.
  }
};

const writeTempFile = (content, suffix) => {
  const tmpPath = path.join(tmpdir(), `${suffix}-${process.pid}`);
  writeFileSync(tmpPath, content, 'utf8');
  return tmpPath;
};

/**
 * Runs on every publish, before anything is uploaded, whatever paths changed.
 * Platform repo (has global/settings.yaml): throws when its agent has no agents/<agent>/instructions.md
 * or no global/CLAUDE.md, so the bootstrap cannot install it.
 * Any other repo: throws when it defines the main-thread agent, which would replace that agent in every repo.
 */
export const checkMainAgent = async (registryRoot) => {
  const globalYamlPath = path.join(registryRoot, 'global', 'settings.yaml');
  if (!existsSync(globalYamlPath)) {
    await checkNotMainAgent(registryRoot);
    return;
  }
  const { agent } = load(readFileSync(globalYamlPath, 'utf8')) ?? {};
  if (!agent) return;
  for (const required of [
    `agents/${agent}/instructions.md`,
    'global/CLAUDE.md',
  ]) {
    if (!existsSync(path.join(registryRoot, required))) {
      throw new Error(
        `global/settings.yaml: agent ${agent} needs agent-registry/${required}`,
      );
    }
  }
};

const checkNotMainAgent = async (registryRoot) => {
  const local = fg
    .sync('agents/*', { cwd: registryRoot, onlyDirectories: true })
    .map((dir) => path.basename(dir));
  if (!local.length) return;
  let baseline;
  try {
    baseline = await fetchGlobalBaseline();
  } catch (e) {
    throw new Error(
      `Could not fetch the global baseline from GCS to check agents/: ${e.message}`,
      { cause: e },
    );
  }
  const agent = baseline?.agent;
  if (agent && local.includes(agent)) {
    throw new Error(
      `agents/${agent}/ is the main-thread agent; only the platform repo (with global/settings.yaml) publishes it`,
    );
  }
};

export const syncClanSettings = async (registryRoot, changedPaths, dryRun, clan) => {
  const globalYamlPath = path.join(registryRoot, 'global', 'settings.yaml');
  const clanYamlPath = path.join(registryRoot, 'config', 'settings.yaml');

  const hasGlobal = existsSync(globalYamlPath);
  const hasClan = existsSync(clanYamlPath);

  if (!hasGlobal && !hasClan && !clan) return;

  const affected = (prefix) =>
    !changedPaths.length || changedPaths.some((p) => p.startsWith(`agent-registry/${prefix}`));
  // The clan section below runs for this clan: with a local config/settings.yaml that changed,
  // or as a global-only merge without one.
  const clanSectionRuns = Boolean(clan) && (!hasClan || affected('config/'));

  // --- Global baseline (platform repo only) ---
  if (hasGlobal && affected('global/')) {
    await checkMainAgent(registryRoot);
    core.startGroup('Global baseline');
    const globalConfig = load(readFileSync(globalYamlPath, 'utf8'));
    validateSettings('global/settings.yaml', globalConfig, globalSchema);
    // Never publish a settings.json that runs a script which is not uploaded with it.
    const { bootstrap } = globalConfig;
    if (
      bootstrap &&
      !existsSync(path.join(registryRoot, 'global', bootstrap))
    ) {
      throw new Error(
        `global/settings.yaml: bootstrap ${bootstrap} does not exist in agent-registry/global/`,
      );
    }
    checkGlobalPreToolUseScripts(registryRoot, globalConfig);
    // The clan published later in this run is checked and rebuilt from its local settings.yaml
    // and config/hooks/, which this run uploads, not from the copies already in GCS.
    let localClan;
    if (clanSectionRuns) {
      let localConfig = {};
      if (hasClan) {
        localConfig = load(readFileSync(clanYamlPath, 'utf8'));
        validateSettings('config/settings.yaml', localConfig, clanSchema);
      }
      localClan = { clanName: clan, clanConfig: localConfig, local: true };
    }
    const publishedClans = (await fetchPublishedClans()).map((c) =>
      localClan && c.clanName === localClan.clanName ? localClan : c,
    );
    await checkPublishedClanPreToolUseScripts(registryRoot, publishedClans);

    await syncFiles(path.join(registryRoot, 'global', 'hooks'), 'hooks', dryRun);
    await syncFiles(path.join(registryRoot, 'global', 'commands'), 'commands', dryRun);

    // The shared rules for every role, installed by the bootstrap as CLAUDE.md and AGENTS.md
    const rulesPath = path.join(registryRoot, 'global', 'CLAUDE.md');
    if (existsSync(rulesPath)) {
      if (dryRun) {
        core.info(`[dry-run] Would upload global/CLAUDE.md → gs://${GCS_BUCKET}/CLAUDE.md`);
      } else {
        await upload(rulesPath, 'CLAUDE.md');
        core.info(`Shared rules uploaded: gs://${GCS_BUCKET}/CLAUDE.md`);
      }
    }

    // Upload raw global YAML for clan repos that need to fetch the baseline
    if (dryRun) {
      core.info(`[dry-run] Would upload global/settings.yaml → gs://${GCS_BUCKET}/config/settings.yaml`);
    } else {
      await upload(globalYamlPath, 'config/settings.yaml');
      core.info(`Global baseline uploaded: gs://${GCS_BUCKET}/config/settings.yaml`);
    }

    // Build and upload the global settings.json (clan-agnostic; derives clan at runtime)
    const globalJson = buildSettingsJson(globalConfig, {}, null);
    const globalJsonStr = JSON.stringify(globalJson, null, 2);
    if (dryRun) {
      core.info(`[dry-run] Would upload settings.json → gs://${GCS_BUCKET}/config/settings.json`);
    } else {
      const tmpPath = writeTempFile(globalJsonStr, 'settings.json');
      try {
        await upload(tmpPath, 'config/settings.json');
        core.info(`Global settings.json uploaded: gs://${GCS_BUCKET}/config/settings.json`);
      } finally {
        unlinkSync(tmpPath);
      }
    }

    // Rebuild settings.json for all clans that have already pushed config/<clan>/settings.yaml
    for (const { clanName, clanConfig } of publishedClans) {
      try {
        const merged = buildSettingsJson(globalConfig, clanConfig, clanName);
        if (dryRun) {
          core.info(`[dry-run] Would rebuild config/${clanName}/settings.json`);
        } else {
          const tmpJsonPath = writeTempFile(JSON.stringify(merged, null, 2), `settings-${clanName}.json`);
          try {
            await upload(tmpJsonPath, `config/${clanName}/settings.json`);
            core.info(`Rebuilt: gs://${GCS_BUCKET}/config/${clanName}/settings.json`);
          } finally {
            unlinkSync(tmpJsonPath);
          }
        }
      } catch (e) {
        core.warning(`Skipped rebuilding ${clanName}: ${e.message}`);
      }
    }

    core.endGroup();
  }

  // --- Clan settings ---
  // Run when there is a local config/settings.yaml (custom hooks/commands) OR
  // when the caller provides a clan name (no yaml = global-only merge).
  if (!hasClan && !clan) return;
  if (hasClan && !affected('config/')) return;

  let clanYamlContent, clanConfig, clanName;
  if (hasClan) {
    clanYamlContent = readFileSync(clanYamlPath, 'utf8');
    clanConfig = load(clanYamlContent);
    validateSettings('config/settings.yaml', clanConfig, clanSchema);
    clanName = clan;
  } else {
    clanConfig = {};
    clanName = clan;
  }

  if (!clanName) throw new Error('Clan name could not be determined from the service account project ID');

  core.startGroup(`Clan settings: ${clanName}`);

  let baseline;
  if (hasGlobal) {
    baseline = load(readFileSync(globalYamlPath, 'utf8'));
    core.info('Using local global/settings.yaml as baseline');
  } else {
    try {
      baseline = await fetchGlobalBaseline();
      core.info('Fetched global baseline from GCS');
    } catch (e) {
      throw new Error(
        `Could not fetch the global baseline from GCS: ${e.message}`,
        { cause: e },
      );
    }
  }

  await checkClanPreToolUseScripts(registryRoot, clanConfig, hasGlobal);

  const merged = buildSettingsJson(baseline, clanConfig, clanName);

  if (dryRun) {
    core.info(`[dry-run] Would upload settings.json → gs://${GCS_BUCKET}/config/${clanName}/settings.json`);
  } else {
    const jsonTmp = writeTempFile(JSON.stringify(merged, null, 2), 'settings.json');
    try {
      await upload(jsonTmp, `config/${clanName}/settings.json`);
      core.info(`Clan settings.json uploaded: gs://${GCS_BUCKET}/config/${clanName}/settings.json`);
    } finally {
      unlinkSync(jsonTmp);
    }

    // Always upload settings.yaml (empty when no local clan yaml) so global-change rebuild can find this clan
    const yamlContent = hasClan ? clanYamlContent : '';
    const yamlTmp = writeTempFile(yamlContent, 'settings.yaml');
    try {
      await upload(yamlTmp, `config/${clanName}/settings.yaml`);
      core.info(`Clan settings.yaml stored: gs://${GCS_BUCKET}/config/${clanName}/settings.yaml`);
    } finally {
      unlinkSync(yamlTmp);
    }
  }

  await syncFiles(path.join(registryRoot, 'config', 'hooks'), `hooks/${clanName}`, dryRun);
  await syncFiles(path.join(registryRoot, 'config', 'commands'), `commands/${clanName}`, dryRun);

  await Promise.all(CLAN_AGENT_FILES.map((f) => syncAgentFile(registryRoot, clanName, f, dryRun)));

  core.endGroup();
};
