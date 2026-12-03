# agent-registry

Registers A2A agents, MCP servers, and skills into the [GCP Agent Registry](https://docs.cloud.google.com/agent-registry), and syncs Claude Code settings, hooks, commands, conventions, and review policy to GCS — all on every push to main. Only items whose files changed in the commit are processed; unchanged items are skipped.

## Workflow setup

Add this workflow to your repo (typically a `-common` repo that owns the registry definitions):

```yaml
# .github/workflows/agent-registry.yml
name: Agent Registry

on:
  push:
    branches: [main, master]
    paths: [agent-registry/**]
  pull_request:
    paths: [agent-registry/**]

permissions:
  contents: read
  id-token: write

jobs:
  register:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 2  # required for changed-file detection

      - uses: extenda/actions/agent-registry@v0
        env:
          GITHUB_BASE_SHA: ${{ github.event.pull_request.base.sha }}
        with:
          service-account-key: ${{ secrets.SECRET_AUTH }}
          dry-run: ${{ github.event_name == 'pull_request' }}
```

`GITHUB_BASE_SHA` is needed for accurate changed-file detection on pull requests. On push events it is empty, and the action falls back to `HEAD~1`.

On a **pull request** the action runs in dry-run mode — it prints what would happen without touching the registry or GCS. On **merge to main** it registers and uploads for real.

## Directory layout

```
agent-registry/
  agents/
    <agent-id>/
      agent.yaml          # required
      instructions.md     # optional — uploaded to GCS on merge
  mcp/
    <mcp-id>/
      mcp.yaml            # required
  skills/
    <skill-id>/
      SKILL.md            # required
      references/**       # optional; any other files, synced with the skill
  config/                 # clan-specific Claude Code settings
    settings.yaml         # clan name, additional permissions, hooks, and commands
    hooks/
      *.sh, *.mjs         # clan SessionStart, PreToolUse, PostToolUse and Stop hook scripts (.mjs runs with node)
    commands/
      *.md                # slash commands available to clan developers
    conventions.md        # clan coding conventions — downloaded to .agent/conventions.md
    review.md             # clan review policy — downloaded to .agent/review.md
```

Any directory prefixed with `example-` is ignored.

---

## Defining an agent

Create `agent-registry/agents/<agent-id>/agent.yaml`:

```yaml
displayName: My Agent
description: Does something useful.
url: https://my-agent.example.com

skills:
  - id: my-skill
    name: My Skill
    description: A short description of what the skill does.
    tags: [example, tag]
    examples:
      - An example prompt the agent handles

capabilities:
  streaming: true

defaultInputModes: [text/plain]
defaultOutputModes: [text/plain]
```

| Field | Required | Description |
|-------|----------|-------------|
| `displayName` | no | Human-readable name. Defaults to the agent directory name. |
| `description` | no | Short description of what the agent does. |
| `url` | yes | Base URL where the agent is reachable; A2A clients fetch the agent card from `/.well-known/agent-card.json` there. The registry rejected a URL ending in an endpoint path such as `/a2a/v1` (`invalid URL ending`). |
| `skills` | no | Skills this agent advertises. Each entry can be a plain string ID or an object with `id`, `name`, `description`, `tags`, `examples`. |
| `capabilities` | no | A2A capabilities object (e.g. `streaming: true`). |
| `defaultInputModes` | no | Defaults to `[text/plain]`. |
| `defaultOutputModes` | no | Defaults to `[text/plain]`. |

Agents have no `interfaces`: an `a2a-agent-card` Service must not have any
([`services create`](https://docs.cloud.google.com/sdk/gcloud/reference/agent-registry/services/create):
"The `interfaces` field must be empty"), and the registry rejects them with
`interfaces must be empty for A2A_AGENT_CARD`. The action fails on an `agent.yaml` that sets
them, in the dry run too.

### Agent versioning

The action reads the current version from the registry and bumps it automatically — **do not add a `version` field to `agent.yaml`**. Version format is `major.minor` (`0.1`, `0.2`, `1.0`).

- Default branch → minor bump (`0.1` → `0.2`)
- Branch named `breaking/*` or `major/*` → major bump (`0.3` → `1.0`)

### Agent instructions

If `agent-registry/agents/<agent-id>/instructions.md` exists it is uploaded to GCS at:

```
gs://extenda-agent-artifacts/agents/<agent-id>/<git-sha>/instructions.md
gs://extenda-agent-artifacts/agents/<agent-id>/instructions.md   (latest alias)
```

The GCS bucket (`extenda-agent-artifacts`) is fixed. How the agent uses this file is up to the agent implementation.

---

## Defining a skill

Create `agent-registry/skills/<skill-id>/SKILL.md` with a YAML frontmatter block:

```markdown
---
name: Fix Failing Dependabot PR
description: Fixes failing Dependabot PRs by identifying breaking changes and applying the minimal code fix needed to pass CI.
metadata:
  category: DeveloperTooling
---

# Fix Failing Dependabot PR

You are a dependency upgrade specialist...
(skill instructions follow)
```

| Frontmatter field | Required | Description |
|-------------------|----------|-------------|
| `name` | yes | Display name shown in the registry. |
| `description` | yes | Short description of what the skill does. Max 1024 characters (checked in dry-run too). Frontmatter is parsed as YAML, so quote values containing `: ` or use `>` for multi-line text. |
| `metadata` | no | Arbitrary key/value pairs (e.g. `category`). |

The skill is registered as `private-<clan>-<skill-id>` (`private-<skill-id>` when no clan is resolved) in the `eu` location.
`SKILL.md` and every other file in the skill directory (e.g. `references/**`, including nested folders) are zipped, preserving relative paths, and uploaded as the skill payload.
The same files are copied to `gs://extenda-agent-artifacts/skills/<clan>-<skill-id>/<revision>/` (`skills/<skill-id>/<revision>/` when no clan is resolved).
Symbolic links inside a skill directory are ignored.
Each revision gets its own prefix, so reference files removed from the skill do not appear in the new revision.
A change to any file under `skills/<skill-id>/`, including references, triggers a new revision of that skill.

### Skill limits

Checked before anything is created or uploaded, and also in dry-run, so pull requests catch them.
A skill that exceeds a limit fails with a message naming the file or size.
A failing skill does not stop the others: the action continues with the remaining skills, skill deletions and clan settings, then fails the run once at the end, listing every failed skill.
Dry-run reports failures the same way.

| Limit | Value |
|-------|-------|
| Size of any `.md` file in the skill (`SKILL.md` and references) | 64 KB |
| Files in the skill (`SKILL.md` plus references) | 150 |
| Payload zip | 400 KB |

### Revision pruning

Before a new revision of an existing skill is created, the action prunes the old ones.
Afterwards exactly 20 revisions remain once the new one exists: the new revision, the default (active) revision, and the newest of the others.
The registry allows 100 revisions per skill, and a skill at the cap could not otherwise get a new revision.
Each pruned revision is deleted from the registry, then its `gs://extenda-agent-artifacts/skills/<clan>-<skill-id>/<revision>/` prefix is removed; a prefix that is already gone is not an error.
The default revision is never deleted, even when it is among the oldest.
Pruning problems are logged as warnings and never fail the run.
In dry-run the action only logs which revisions it would prune, and logs nothing for a skill that does not exist yet.

### Skill versioning

Versions are tracked as revisions in the registry — **do not add a version to `SKILL.md`**. Version format is `v<major>-<minor>` (`v0-1`, `v0-2`, `v1-0`).

- Default branch → minor bump
- Branch named `breaking/*` or `major/*` → major bump

### Removing a skill

Delete `skills/<skill-id>/SKILL.md` (or rename its directory) and, on merge, the action removes the skill from the registry (its revisions first, then the skill) and deletes `gs://extenda-agent-artifacts/skills/<clan>-<skill-id>/`. A rename removes the old id and registers the new one. On pull requests and in dry-run it only logs what it would delete. Deletions are detected from the git diff, so the checkout needs `fetch-depth: 2`. Agents and MCP servers are not deleted. Skills removed in earlier runs that were missed are not cleaned up automatically.

---

## Defining an MCP server

Create `agent-registry/mcp/<mcp-id>/mcp.yaml`:

```yaml
displayName: My MCP Server
description: Provides tools for X.
specType: tool-spec

spec:
  tools:
    - name: do-something
      description: Does something useful.

interfaces:
  - protocolBinding: JSONRPC
    url: https://my-mcp-server.retailsvc.com/mcp
```

| Field | Required | Description |
|-------|----------|-------------|
| `displayName` | no | Human-readable name. Defaults to the MCP directory name. |
| `description` | no | Short description. |
| `specType` | no | MCP spec type. Defaults to `tool-spec`. |
| `spec` | no | The MCP server spec content (tools, resources, etc.). |
| `interfaces` | no | Protocol bindings. Defaults `protocolBinding` to `JSONRPC`. |

---

## Claude Code settings

The action manages Claude Code `settings.json` for developers in a clan. It merges the global baseline (managed by the platform team) with clan-specific additions defined in `config/settings.yaml`, then uploads the merged result to GCS. On every session start, Claude Code downloads the merged `settings.json` for its clan automatically.

### Clan settings

`agent-registry/config/settings.yaml` defines clan-specific additions on top of the global baseline. Only the clan's common repo should have this file.

```yaml
permissions:
  allow:
    - "Bash(./gradlew *)"   # any additional permissions beyond the global set

hooks:
  SessionStart:
    - script: hooks/ensure-pre-commit.sh  # runs once on session start, after hook scripts are downloaded
  PreToolUse:
    - matcher: "Bash"
      script: hooks/my-guard.sh           # additional PreToolUse hooks
  PostToolUse:
    - matcher: "Write|Edit"
      script: hooks/my-check.sh           # runs after a matching tool call succeeds
  Stop:
    - script: hooks/my-verify.sh          # runs when Claude finishes a turn; exit 2 blocks the stop
      args: ["--strict"]                  # optional, shell-quoted into the command
      timeout: 600                        # optional, seconds

commands:
  - commands/platform.md    # clan-specific slash commands
```

| Field | Required | Description |
|-------|----------|-------------|
| `permissions.allow` | no | Additional permission strings merged with the global set. |
| `hooks.SessionStart` | no | Scripts the bootstrap runs once per session start, after it installs the config. |
| `hooks.PreToolUse` | no | Additional PreToolUse hooks merged with the global set. |
| `hooks.PostToolUse` | no | Additional PostToolUse hooks merged with the global set. Each entry takes `matcher` and `script`; the hook runs after a matching tool call. |
| `hooks.Stop` | no | Hooks that run when Claude finishes a turn. Exit code 2 blocks the stop. |
| `commands` | no | Additional slash-command files added alongside global commands. |

Hook scripts go in `agent-registry/config/hooks/` and slash-command files in `agent-registry/config/commands/`.

Every hook entry (in any event, global or clan) accepts two optional fields: `args` (list of strings, shell-quoted into the generated command) and `timeout` (seconds). A hook runs as `bash script args` (`node` instead of `bash` for a `.mjs` script; Node is a prerequisite of the orchestrator install) behind a `[ -f script ]` check (the executable bit is not required), and the script's own exit code is propagated: exit 2 blocks the tool call (PreToolUse) or the stop (Stop); on PostToolUse the tool has already run, so exit 2 only feeds the hook's stderr back to Claude. SessionStart scripts never block session start, whatever their exit code.

What happens when a hook cannot run depends on the event. The scripts are not committed in consumer repos: the SessionStart sync downloads them, so they are missing on a fresh clone or when the download fails.

- **PreToolUse fails closed.** The command is `[ -f script ] || { echo '<message>' >&2; exit 2; }; bash script args`; a `.mjs` script also gets `command -v node >/dev/null 2>&1 || { echo '<message>' >&2; exit 2; };` before `node script args`. A missing script or a missing `node` blocks the tool call, and Claude sees a stderr message such as `agent-guard: .claude/hooks/tool-guardian.mjs is missing, so this tool call is blocked. Start a new session so the SessionStart sync installs the hooks (needs gcloud auth login and node).` (for a missing `node`: install Node.js, then start a new session). A guard that never ran therefore never allows a call the permission allow list would auto-approve. Because a PreToolUse script that is never published would block every matching tool call in every syncing repo, publishing fails when a global PreToolUse script is not in `agent-registry/global/hooks/`, or a clan PreToolUse script is in neither the clan's `agent-registry/config/hooks/` nor the global hooks (`global/hooks/` in the platform repo, otherwise the hooks published to `gs://extenda-agent-artifacts/hooks/`). A global publish, which deletes the published global hooks that are no longer in `global/hooks/` and rebuilds every clan, also fails when a published clan PreToolUse script is in neither `global/hooks/` nor that clan's `hooks/<clan>/` in GCS. The clan published in the same run is checked against its local `config/settings.yaml` and `config/hooks/` instead, so a hook can move from `global/hooks/` to `config/hooks/` in one commit. Only an empty `config/` in GCS (the first publish) counts as no clans; any other GCS error while loading the clans fails the publish before a global hook is synced or deleted.
- **PostToolUse and Stop fail open.** The command is `[ -f script ] || exit 0; bash script args`, so a missing script is a no-op: a PostToolUse hook runs after the tool and cannot stop it, and blocking a stop on a missing file would lock the user out of the session.
- **SessionStart** runs through the bootstrap command below, which reports a missing bootstrap as a `systemMessage` and never blocks.

The global `settings.yaml` (platform team only) must set `bootstrap: hooks/<script>.sh` (or `.mjs`). The SessionStart hook has matcher `startup|clear|fork` (it does not run on resume or compaction) and runs that script: `bash .claude/hooks/<script>.sh [--clan <clan>] --run '<script> [args]'...` (`node` for a `.mjs` bootstrap, checked with `node --check` instead of `bash -n`). It downloads the script first when the repository does not have it. The platform's bootstrap checks that gcloud has credentials, downloads `hooks/`, `commands/`, `config/<clan>/`, the shared `CLAUDE.md` and the orchestrator instructions in one copy, validates and installs them, then runs the `--run` scripts in order. SessionStart script names and `args` must match `^[A-Za-z0-9_@%+=:,./-]+$`, and the hook timeout is the sum of the scripts' `timeout` values plus 60 seconds. The publish fails when the bootstrap script is missing from `agent-registry/global/`, and a clan publish fails when the global baseline cannot be fetched.

With `agent: <agent-id>` in the global `settings.yaml`, every `settings.json` sets `"agent": "<agent-id>"`, so Claude Code runs that agent as the main thread. The bootstrap installs `agents/<agent-id>/instructions.md` as `.claude/agents/<agent-id>.md`, and `agent-registry/global/CLAUDE.md`, published as `CLAUDE.md`, as the shared rules for every role in `CLAUDE.md` and `AGENTS.md`. Every publish fails when either file is missing. Only the platform repo publishes that agent: a publish from any other repo that defines `agents/<agent-id>/` fails, and so does a clan `settings.yaml` with `agent` (the clan schema allows only `permissions`, `hooks` and `commands`).

Hook `script` paths must be direct children of `hooks/` (for example `hooks/my-guard.sh`). Subdirectories are rejected, because scripts are stored and downloaded by file name. A clan script with the same file name as a global script is ignored; the global script wins.

### Clan conventions

`agent-registry/config/conventions.md` contains clan-specific coding conventions. It is uploaded to GCS and downloaded to `.agent/conventions.md` on every session start, making it available to the Orchestrator as context.

### Clan review policy

`agent-registry/config/review.md` contains the clan's review policy: extra review passes, what counts as Important, what not to report, the Nit cap. It is uploaded to GCS and downloaded to `.agent/review.md` on every session start, where the `review-change` skill reads it next to the repository's own `REVIEW.md`, which wins where the two differ.
The file is optional, and an empty file means no policy.
Edit it in the clan common repo, not in `.agent/review.md`, which is replaced on every session start.

### GCS layout

All artifacts land in `gs://extenda-agent-artifacts/`. The clan's portion of the bucket looks like:

```
CLAUDE.md                        # shared rules for every role (platform repo only)
config/
  <clan>/
    settings.json                # merged settings.json downloaded by developers on session start
    conventions.md               # clan conventions
    review.md                    # clan review policy
hooks/
  <clan>/
    <clan-hook>.sh               # clan hook scripts
commands/
  <clan>/
    <clan-command>.md            # clan slash commands
agents/
  <agent-id>/
    instructions.md              # latest agent instructions
    <git-sha>/instructions.md    # versioned snapshot
skills/
  <skill-id>/
    <revision>/SKILL.md
    <revision>/<reference files>   # e.g. references/usage.md
```

Global hooks, commands, and the baseline `settings.json` are managed by the platform team and merged in automatically — clan repos do not need to define or upload them.

---

## Inputs

| Input | Required | Default | Description |
|-------|----------|---------|-------------|
| `service-account-key` | yes | — | GCP service account key for authentication. |
| `dry-run` | no | `false` | If `true`, print planned changes without modifying the registry or GCS. Set to `false` to run for real even on a PR. |
