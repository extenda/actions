import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { hasUndone, headingKey, isGroupHeading } from './tasks-md.js';

const OPENSPEC_DIRS = ['openspec', '.openspec-store'];
const ARCHIVED_PATHS = ['openspec/specs', 'openspec/changes/archive'];
const ARCHIVE_DATE = String.raw`\d{4}-\d{2}-\d{2}`;
const ARCHIVE_NAME_RE = new RegExp(`^${ARCHIVE_DATE}-(.+)$`);
const JIRA_KEY_RE = /^[A-Z][A-Z0-9]*-\d+$/;
const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_BUFFER = 256 * 1024 * 1024;
// Code-unit order, the default of sort(); the elements are unique.
const byCodeUnit = (a, b) => (a < b ? -1 : 1);

class GuardError extends Error {}

const die = (message) => {
  throw new GuardError(message);
};

/**
 * Keeps an OpenSpec store honest where nothing else can: openspec/specs/ and openspec/changes/archive/ may only
 * change the way `openspec archive` changes them. The check is by content, not by branch name: every archive
 * folder the PR adds is moved back to openspec/changes/<change> in a worktree of the merge base, `openspec
 * archive` runs there, and openspec/specs/ plus openspec/changes/archive/ of the result must equal the PR's.
 * That holds for an archive PR of a change on the base and for a PR that adds a change and archives it.
 * Archived change names must be kebab-case, every archived folder needs a tasks.md and every task in it must be
 * [x], and nothing under openspec/ or .openspec-store/ may be a symlink or a submodule. Every change the PR
 * touches or archives gets its Jira keys and spec names checked (for a change on the base only the spec
 * folders the PR adds).
 *
 * Throws when it cannot run (unresolvable base, git error); a pass is never silent about that.
 *
 * @param {object} options
 * @param {string} options.cwd the git work tree
 * @param {string} options.base the base ref, e.g. origin/master
 * @param {string[]|(() => string[])} [options.openspecCommand] the OpenSpec CLI command, or a function that
 *   returns it; only called when the PR archives a change
 * @param {string} [options.storeId] the store id; default the `id:` of .openspec-store/store.yaml on the base
 * @param {string} [options.clanPrefix] a spec name prefix of the clan, e.g. cardpayment-
 * @param {string} [options.servicesFile] the clan service list on the base
 * @param {string} [options.servicesHeading] the heading of the bullets in servicesFile that list the services
 * @param {string} [options.gitBin] the git executable, default git from the PATH
 * @returns {{failures: {file: string, message: string}[], skipped: boolean}}
 */
const runGuard = ({
  cwd,
  base,
  openspecCommand = [],
  storeId = '',
  clanPrefix = '',
  servicesFile = '.agent/discovered.md',
  servicesHeading = 'Other services in this clan',
  gitBin = 'git',
}) => {
  const failures = [];
  const fail = (file, message) => failures.push({ file, message });

  const run = (cmd, args, opts = {}) =>
    execFileSync(cmd, args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: MAX_BUFFER,
      stdio: ['ignore', 'pipe', 'pipe'],
      ...opts,
    });
  const git = (args, opts) =>
    run(gitBin, ['-c', 'core.quotePath=false', ...args], opts);
  const gitOrDie = (args, opts) => {
    try {
      return git(args, opts);
    } catch {
      return die(`git ${args[0]} failed.`);
    }
  };
  const gitShow = (spec) => {
    try {
      return git(['show', spec]);
    } catch {
      return null;
    }
  };
  const gitOk = (args) => {
    try {
      git(args);
      return true;
    } catch {
      return false;
    }
  };

  // NUL separated `git diff --name-status` output as [status, path] pairs.
  const nameStatus = (args) => {
    const parts = gitOrDie([
      'diff',
      '-z',
      '--name-status',
      '--no-renames',
      ...args,
    ]).split('\0');
    const entries = [];
    for (let i = 0; i + 1 < parts.length; i += 2) {
      entries.push([parts[i], parts[i + 1]]);
    }
    return entries;
  };

  // True when change $1 is on the base branch.
  const onBase = (change) =>
    gitOk(['cat-file', '-e', `${base}:openspec/changes/${change}`]);

  const readWork = (p) => fs.readFileSync(path.join(cwd, p), 'utf8');

  // Everything under openspec/ and .openspec-store/ must be a regular file: no symlinks, no submodules.
  const checkModes = () => {
    const entries = gitOrDie([
      'ls-tree',
      '-r',
      '-z',
      'HEAD',
      '--',
      ...OPENSPEC_DIRS,
    ])
      .split('\0')
      .filter(Boolean);
    for (const entry of entries) {
      const mode = entry.split(' ')[0];
      const p = entry.slice(entry.indexOf('\t') + 1);
      if (mode !== '100644' && mode !== '100755') {
        fail(p, `Only regular files are allowed here (mode ${mode}).`);
      }
    }
  };

  let services = null;
  // The bullets under the services heading in the service list on the base, never the PR's copy, which a PR
  // could widen.
  const loadServices = () => {
    if (services) {
      return services;
    }
    const text = gitShow(`${base}:${servicesFile}`);
    if (text === null) {
      die(`No ${servicesFile} on ${base}; cannot check spec names.`);
    }
    const list = [];
    let on = false;
    for (const line of text.split('\n')) {
      if (line.startsWith('### ')) {
        on = line.includes(servicesHeading);
      } else if (on) {
        const m = /^- ([a-z0-9-]+)\s*$/.exec(line);
        if (m) {
          list.push(m[1]);
        }
      }
    }
    if (list.length === 0) {
      die(
        `No services found in ${servicesFile} on ${base}; cannot check spec names.`,
      );
    }
    services = list;
    return services;
  };

  const resolveStoreId = () => {
    if (storeId) {
      return storeId;
    }
    const text = gitShow(`${base}:.openspec-store/store.yaml`) ?? '';
    const line = text.split('\n').find((l) => l.startsWith('id:'));
    return line ? line.slice('id:'.length).trim() : '';
  };

  // Capability folders of an unapproved change start with a service of the clan or the clan prefix; the store
  // id is not a prefix of its own (hiiconnect-router is a service, hiiconnect-refunds is not).
  const checkSpecNames = (dir, only = () => true) => {
    const names = fs
      .readdirSync(path.join(cwd, dir), { withFileTypes: true })
      .filter((e) => e.isDirectory() && only(e.name))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b));
    if (names.length === 0) {
      return;
    }
    const list = loadServices();
    const id = resolveStoreId();
    const servicePrefixes = list.filter((s) => s !== id).map((s) => `${s}-`);
    const startsWith = (name, prefixes) =>
      prefixes.some((x) => name.startsWith(x) && name.length > x.length);
    for (const name of names) {
      const bare = list.includes(name); // a bare service name is not a capability name
      // The store id is never a prefix of its own, whatever the clan prefix says; only a service of the clan
      // that starts with it (hiiconnect-router) admits a name.
      const idName = id !== '' && (name === id || name.startsWith(`${id}-`));
      const ok =
        !bare &&
        (startsWith(name, servicePrefixes) ||
          (!idName && clanPrefix !== '' && startsWith(name, [clanPrefix])));
      if (!ok) {
        const orPrefix = clanPrefix ? ` or ${clanPrefix}` : '';
        const notId = id ? ` (never the store id ${id})` : '';
        fail(
          `${dir}/${name}`,
          `Spec name must start with a service of this clan${orPrefix}${notId}.`,
        );
      }
    }
  };

  let headKeys = null;
  // The Jira keys of the group headings of every tasks.md at HEAD, open and archived changes: per file, and as
  // upper-case key -> the files that use it.
  const loadHeadKeys = () => {
    if (headKeys) {
      return headKeys;
    }
    headKeys = { byFile: new Map(), byKey: new Map() };
    let out = '';
    try {
      out = git([
        'grep',
        '-z',
        '-a',
        '-e',
        '^## ',
        'HEAD',
        '--',
        ':(glob)openspec/changes/**/tasks.md',
      ]);
    } catch (err) {
      if (err.status !== 1) {
        die('git grep failed.');
      }
    }
    for (const entry of out.split('\n')) {
      const nul = entry.indexOf('\0');
      const file = entry.slice(0, nul);
      const heading = entry.slice(nul + 1).trimEnd();
      if (nul > 0 && file.startsWith('HEAD:') && isGroupHeading(heading)) {
        const key = headingKey(heading).toUpperCase();
        if (JIRA_KEY_RE.test(key)) {
          const name = file.slice('HEAD:'.length);
          headKeys.byFile.set(name, [
            ...(headKeys.byFile.get(name) ?? []),
            key,
          ]);
          headKeys.byKey.set(
            key,
            (headKeys.byKey.get(key) ?? new Set()).add(name),
          );
        }
      }
    }
    return headKeys;
  };

  // Jira keys of the groups of a tasks.md that the PR touches: a key names one group, in this file and in the
  // store, compared case-insensitively. Headings that are no group headings, (TBD) and non-Jira keys are not
  // keys.
  const checkKeys = (tasksFile) => {
    const { byFile, byKey } = loadHeadKeys();
    const seen = new Set();
    for (const key of byFile.get(tasksFile) ?? []) {
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const files = [...byKey.get(key)].sort(byCodeUnit);
      if (byFile.get(tasksFile).filter((k) => k === key).length > 1) {
        fail(
          tasksFile,
          `"${key}" is the key of more than one group of this tasks.md.`,
        );
      }
      const other = files.find((f) => f !== tasksFile);
      if (other) {
        fail(tasksFile, `"${key}" is already the key of a group in ${other}.`);
      }
    }
  };

  // Spec names of the capability folders under dir (a change folder or the folder it was archived to); for a
  // change on the base only the folders that the PR adds.
  const checkSpecs = (dir, change) => {
    const specs = `${dir}/specs`;
    const specsPath = path.join(cwd, specs);
    if (!fs.existsSync(specsPath) || !fs.statSync(specsPath).isDirectory()) {
      return;
    }
    const baseChange = onBase(change);
    checkSpecNames(
      specs,
      (name) =>
        !baseChange ||
        !gitOk([
          'cat-file',
          '-e',
          `${base}:openspec/changes/${change}/specs/${name}`,
        ]),
    );
  };

  // Every change the PR touches or archives: Jira keys of the tasks.md files it touches, spec names of the
  // changes it touches and of the folders it archived to.
  const checkChanges = (entries, archived) => {
    const changes = new Set();
    const tasksFiles = new Set();
    for (const [st, p] of entries) {
      if (
        st !== 'D' &&
        /^openspec\/changes\/(?:archive\/)?[^/]+\/tasks\.md$/.test(p)
      ) {
        tasksFiles.add(p);
      }
      if (
        st !== 'D' &&
        !p.startsWith('openspec/changes/archive/') &&
        /^openspec\/changes\/[^/]+\/./.test(p)
      ) {
        changes.add(p.slice('openspec/changes/'.length).split('/')[0]);
      }
    }
    for (const tasksFile of [...tasksFiles].sort(byCodeUnit)) {
      checkKeys(tasksFile);
    }
    for (const change of [...changes].sort((x, y) => x.localeCompare(y))) {
      checkSpecs(`openspec/changes/${change}`, change);
    }
    for (const { folder, change } of archived) {
      if (!changes.has(change)) {
        checkSpecs(folder, change);
      }
    }
  };

  // The archive folders openspec/changes/archive/<date>-<change> that HEAD has and the base does not.
  const newArchivedFolders = () => {
    const dir = path.join(cwd, 'openspec/changes/archive');
    if (!fs.existsSync(dir)) {
      return [];
    }
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => ({
        folder: `openspec/changes/archive/${e.name}`,
        change: ARCHIVE_NAME_RE.exec(e.name)?.[1],
      }))
      .filter(
        ({ folder, change }) =>
          change && !gitOk(['cat-file', '-e', `${base}:${folder}`]),
      )
      .sort((x, y) => x.folder.localeCompare(y.folder));
  };

  const tail = (err) => {
    const out = `${err.stderr ?? ''}${err.stdout ?? ''}`.trim();
    return out ? `\n${out.slice(-1000)}` : '';
  };

  let cli = null;
  const openspecCli = () => {
    if (!cli) {
      cli =
        typeof openspecCommand === 'function'
          ? openspecCommand()
          : openspecCommand;
      if (cli.length === 0) {
        die('The OpenSpec CLI command is required to check an archive.');
      }
    }
    return cli;
  };

  const archiveNames = (t) => {
    const dir = path.join(t, 'openspec/changes/archive');
    return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
  };

  // Writes the archived folders of the PR back as open changes into the worktree t of the merge base and runs
  // `openspec archive` on each, oldest folder first. Returns false after a failure.
  const replayArchives = (t, archived, headSha) => {
    const [cmd, ...args] = openspecCli();
    for (const { folder, change } of archived) {
      let before;
      try {
        git(['--literal-pathspecs', 'checkout', headSha, '--', folder], {
          cwd: t,
        });
        const open = path.join(t, 'openspec/changes', change);
        fs.rmSync(open, { recursive: true, force: true });
        fs.renameSync(path.join(t, folder), open);
        before = new Set(archiveNames(t));
        run(cmd, [...args, 'archive', change, '--yes'], { cwd: t });
      } catch (err) {
        fail(
          folder,
          `openspec archive ${change} fails on its base.${tail(err)}`,
        );
        return false;
      }
      const produced = archiveNames(t).filter(
        (name) =>
          !before.has(name) && ARCHIVE_NAME_RE.exec(name)?.[1] === change,
      );
      if (produced.length !== 1) {
        fail(
          folder,
          `openspec archive ${change} wrote ${produced.length} new archived folders, not one.`,
        );
        return false;
      }
      // The archive date may differ: the folder gets the name the PR gave it.
      fs.renameSync(
        path.join(t, 'openspec/changes/archive', produced[0]),
        path.join(t, folder),
      );
    }
    return true;
  };

  // The openspec/specs/ and openspec/changes/archive/ of the PR must equal those of the merge base with the
  // archive of every archived folder of the PR replayed on it.
  const checkArchive = (archived, work) => {
    const headSha = gitOrDie(['rev-parse', 'HEAD']).trim();
    const mergeBase = gitOrDie(['merge-base', base, 'HEAD']).trim();
    const t = path.join(work, 'base');
    try {
      git(['worktree', 'add', '-q', '--detach', t, mergeBase]);
    } catch {
      fail('openspec', `Cannot check out ${mergeBase}.`);
      return;
    }
    try {
      for (const { folder, change } of archived) {
        if (fs.existsSync(path.join(cwd, 'openspec/changes', change))) {
          fail(
            `openspec/changes/${change}`,
            `${change} is archived to ${folder} and must not stay open.`,
          );
        }
        const tasks = `${folder}/tasks.md`;
        if (!fs.existsSync(path.join(cwd, tasks))) {
          fail(folder, 'An archived change needs a tasks.md.');
        } else if (hasUndone(readWork(tasks))) {
          fail(
            tasks,
            'Archived with tasks that are not ticked; every task must be [x].',
          );
        }
      }
      if (archived.length > 0) {
        if (!replayArchives(t, archived, headSha)) {
          return;
        }
        try {
          const [cmd, ...args] = openspecCli();
          run(cmd, [...args, 'validate', '--specs'], { cwd: t });
        } catch (err) {
          fail(
            'openspec/specs',
            `openspec validate --specs fails.${tail(err)}`,
          );
          return;
        }
      }
      let ignored;
      try {
        ignored = git(
          [
            'ls-files',
            '-o',
            '-i',
            '--exclude-standard',
            '--',
            ...OPENSPEC_DIRS,
          ],
          { cwd: t },
        )
          .split('\n')
          .filter(Boolean);
      } catch {
        return die('Cannot list ignored files.');
      }
      if (ignored.length > 0) {
        fail(
          'openspec',
          `openspec archive wrote files that .gitignore hides, so they cannot be compared: ${ignored.join(' ')}`,
        );
        return;
      }
      let tree;
      try {
        git(['add', '-A'], { cwd: t });
        tree = git(['write-tree'], { cwd: t }).trim();
      } catch {
        die('Cannot snapshot the archived base.');
      }
      const replayNote =
        archived.length > 1
          ? ' Archives are replayed in folder-name order, so archives made on one day must be named in the order they were made.'
          : '';
      for (const [, p] of nameStatus([tree, 'HEAD', '--', ...ARCHIVED_PATHS])) {
        fail(
          p,
          `Differs from what openspec archive produces; openspec/specs/ and openspec/changes/archive/ change only by archiving a change.${replayNote}`,
        );
      }
    } finally {
      try {
        git(['worktree', 'remove', '--force', t]);
      } catch {
        // The temp dir is removed by the caller.
      }
    }
  };

  // ---- Run

  if (
    !gitOk(['rev-parse', '-q', '--verify', `${base}^{commit}`]) ||
    !gitOk(['merge-base', base, 'HEAD'])
  ) {
    die(
      `Cannot resolve ${base}...HEAD (missing base ref or shallow clone; use fetch-depth: 0).`,
    );
  }
  try {
    git(['diff', '--quiet', `${base}...HEAD`, '--', ...OPENSPEC_DIRS]);
    return { failures, skipped: true };
  } catch (err) {
    if (err.status !== 1) {
      die('git diff failed.');
    }
  }

  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'openspec-guard-'));
  try {
    checkModes();
    const entries = nameStatus([`${base}...HEAD`, '--', 'openspec']);
    for (const [st, p] of entries) {
      if (p.startsWith('"')) {
        fail(p, 'Quoted path; refusing to guess what it is.');
      } else if (st === 'T') {
        fail(p, 'File type changes are not allowed.');
      }
    }
    const all = newArchivedFolders();
    const archived = [];
    for (const item of all) {
      if (KEBAB_RE.test(item.change)) {
        archived.push(item);
      } else {
        fail(
          item.folder,
          'The name of an archived change must be kebab-case (lower-case letters, digits and single dashes).',
        );
      }
    }
    const touched = entries.some(([, p]) =>
      ARCHIVED_PATHS.some((dir) => p.startsWith(`${dir}/`)),
    );
    if (touched || all.length > 0) {
      checkArchive(archived, work);
    }
    checkChanges(entries, archived);
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
  return { failures, skipped: false };
};

export { GuardError, runGuard };
