# openspec-guard

Keeps the living specs of an OpenSpec store honest.
Run it on every pull request of the store.

The spec pull request stays open while a change is implemented, so a change may be proposed, edited, ticked and archived in one pull request.
The action therefore does not freeze an approved change; approval is a review matter.
It checks only what nothing else can: that `openspec/specs/` and `openspec/changes/archive/` change nowhere but through `openspec archive`.

- **Archive by content.**
  `openspec/specs/` and `openspec/changes/archive/` of the pull request must equal what `openspec archive` produces.
  The branch name does not matter.
  The action takes every `openspec/changes/archive/<date>-<change>` folder that the pull request adds, puts it back as `openspec/changes/<change>` in a worktree of the merge base, runs `openspec archive <change> --yes` and then `openspec validate --specs`.
  The resulting `openspec/specs/` and `openspec/changes/archive/` must be identical to those at the head of the pull request, apart from the archive date in a folder name.
  This holds for the archive of a change that is on the base (a `chore/archive-<change>` pull request) and for a pull request that adds a change and archives it.
  A change that is archived must not also stay open.
  Any edit of the specs or the archive that no archived folder explains fails, and lists the files.
  The check also fails when the archive writes files that `.gitignore` would hide, and when `openspec archive` or `openspec validate` fails.
  Exactly one new `archive/<date>-<change>` folder must come out of each replayed archive; folders that the base already has are ignored.
  The name of an archived change must be kebab-case, and the replay copies each folder by its literal path.
  The folders are replayed in folder-name order, so archives made on one day must be named in the order they were made; a different order fails with a diff.
- **Archived tasks are ticked.**
  An archived change must have a `tasks.md`, and every task in it is `[x]` or `[X]`; `[ ]`, `[]`, `[~]` and `[-]` fail.
  Tasks are counted as OpenSpec 2.0.0 counts them: a `-`, `*` or `+` bullet or a numbered item (`1.` or `1)`), then a box.
- **Regular files only.**
  Everything below `openspec/` and `.openspec-store/` must be a regular file, no symlinks or submodules.
- **Jira keys.**
  For every `tasks.md` that the pull request adds or edits, including archived ones, a Jira key names one group.
  A key fails when it is also the key of a group in another `tasks.md` at the head, open or archived, or when it is the key of two groups of its own file.
  Keys are compared case-insensitively.
  Group headings are `## <n>. <repo>: <title> (<KEY>)`; other headings, `(TBD)` and non-Jira keys are not checked.
- **Spec names.**
  For every change that the pull request touches or archives, a capability folder under `specs/` starts with a service of the clan, or with the clan prefix.
  The store id is never a prefix of its own, whatever the clan prefix is: only a service of the clan that starts with it, such as `hiiconnect-router`, admits a name.
  A bare service name is not a capability name.
  The clan services are read from the **base** branch, never from the pull request, which could widen the list.
  For a change that is already on the base, only the capability folders that the pull request adds are checked.
  The list is only loaded when there are spec folders to check.

The proposal, design, spec deltas and `tasks.md` of a change are not checked for edits, and neither are group headings, task counts or draft state.
Reviewers and the approval flow own those.

The action exits with an error, and never passes silently, when it cannot run: an unresolvable base ref, a shallow clone or a git error.

The spec first check of the service repositories, [openspec-spec-first](../openspec-spec-first#readme), shares the group heading parsing with this action.

## Usage

See [action.yml](action.yml).

The action needs the default `pull_request` checkout, the merge commit, where `HEAD` includes the base.
Do not check out `ref: <head sha>`: the Jira keys are read at `HEAD`, so keys that the base gained after the branch was cut would be missed.

The action runs from the git toplevel, so a checkout `path:` works.
The checkout needs the history to compare with the base: `fetch-depth: 0`.

```yaml
name: openspec-guard
on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: read

jobs:
  openspec-guard:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0

      - uses: extenda/actions/openspec-guard@v0.x.y # a release tag, see below
        with:
          clan-prefix: cardpayment-
```

Pin a release tag, not `@v0`.
`@v0` moves on every merge to this repository, so a new `@v0` could change the merge gate of the store without a pull request in the store.
A release tag makes every change of the gate a reviewed change in the store, and a shadow run compares a fixed version.
Replace `v0.x.y` with the latest release.

### Store and clan settings

Nothing about a clan is hard-coded.

| Input              | Default                                           | Description                                                                             |
| ------------------ | ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `clan-prefix`      | none                                              | A spec name prefix besides the services, e.g. `cardpayment-`.                           |
| `store-id`         | `id:` of `.openspec-store/store.yaml` on the base | The store id. A spec name never starts with it.                                         |
| `services-file`    | `.agent/discovered.md`                            | The file on the base that lists the services of the clan.                               |
| `services-heading` | `Other services in this clan`                     | The services are the `- name` bullets under the `### ` heading that contains this text. |

### Other inputs

| Input              | Default                      | Description                                                          |
| ------------------ | ---------------------------- | -------------------------------------------------------------------- |
| `base-ref`         | `origin/<pull request base>` | The ref to compare with.                                             |
| `openspec-command` | the pinned CLI, see below    | The OpenSpec command to run when the pull request archives a change. |

### The OpenSpec CLI

Only a pull request that archives a change needs the OpenSpec CLI; it is installed on demand.
It is pinned to `@fission-ai/openspec@2.0.0`, with all transitive dependencies locked in [openspec-cli/package-lock.json](openspec-cli/package-lock.json).
The action installs it with `npm ci --ignore-scripts` from that folder, which fails when `package.json` and the lock disagree and skips install scripts.
It runs with the Node of the action, which satisfies OpenSpec's `>=22.12` requirement.

To upgrade, edit [openspec-cli/package.json](openspec-cli/package.json), run `npm install --package-lock-only --ignore-scripts` in that folder and commit both files.
Dependabot does not update this folder on purpose: an OpenSpec upgrade changes what an archive looks like and must be a deliberate change.
The GitHub dependency graph still scans `openspec-cli/package-lock.json`, so security alerts, and security update pull requests where enabled, still apply to it.

`openspec-command` replaces the pinned CLI, for example `npx @fission-ai/openspec@2.0.0`.
That does not lock the transitive dependencies.

### Moving from a copy of the script

A store that ran `scripts/openspec-guard.sh --ci` replaces the checkout, the Node setup and the CLI install of its workflow with the one `uses:` step above.
The hook part of that script, the PreToolUse hook for Claude Code, is not part of this action.
