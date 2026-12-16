import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest';

import { runGuard } from '../src/guard.js';

const sh = (cwd, cmd, args) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: 'pipe' });
const git = (cwd, ...args) => sh(cwd, 'git', args);

let tmp;
let repo;

const write = (rel, content) => {
  const f = path.join(repo, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
};

// new_repo: base commit on main with the store, the service list and an approved change `hicc-1-old`.
const newRepo = () => {
  repo = path.join(tmp, 'r');
  fs.rmSync(repo, { recursive: true, force: true });
  fs.mkdirSync(repo, { recursive: true });
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'user.email', 't@t');
  git(repo, 'config', 'user.name', 't');
  git(repo, 'config', 'commit.gpgsign', 'false');
  git(repo, 'config', 'core.hooksPath', '/dev/null');
  write('.openspec-store/store.yaml', 'version: 1\nid: hiiconnect\n');
  write(
    '.agent/discovered.md',
    '# Discovered\n\n- **Repo:** experience-cardpayment-common\n\n### Other services in this clan\n\n- hiiconnect-router\n- payment-router\n- hps-nets\n- payment-router-ui\n\n### Fetch\n',
  );
  write(
    'openspec/changes/hicc-1-old/tasks.md',
    '## 1. payment-router: Old (HICC-2)\n\n- [ ] 1.1 a\n- [] 1.2 b\n',
  );
  write('.gitignore', '*.zip\n');
  write('openspec/changes/archive/.gitkeep', '');
  write('openspec/specs/.gitkeep', '');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'base');
  git(repo, 'checkout', '-q', '-b', 'feat/x');
};

const guard = (opts = {}) =>
  runGuard({
    cwd: repo,
    base: 'main',
    clanPrefix: 'cardpayment-',
    ...opts,
  });

const ok = (r) => r.failures.length === 0;
const show = (r) => JSON.stringify(r.failures);

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openspec-guard-'));
});
afterAll(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

const six =
  '- [ ] 1.1 a\n- [ ] 1.2 b\n- [ ] 1.3 c\n- [ ] 1.4 d\n- [ ] 1.5 e\n- [ ] 1.6 f\n';
const good =
  '## 1. payment-router: Do it (HICC-3)\n\n- [ ] 1.1 a\n\n## 2. hps-nets: More (HICC-4)\n\n- [ ] 2.1 b\n';
const hdr = '## 1. payment-router: Do it (HICC-3)\n\n';

// caseOf <name> <expected ok> <tasks.md body> <spec folder or "-">
const caseOf = (name, wantOk, tasks, spec, extra) => {
  test(name, () => {
    newRepo();
    const d = 'openspec/changes/hicc-9-new';
    write(`${d}/tasks.md`, tasks);
    if (spec !== '-') {
      write(`${d}/specs/${spec}/spec.md`, 'spec\n');
    }
    if (extra) {
      extra();
    }
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'change');
    const r = guard();
    expect(ok(r), show(r)).toBe(wantOk);
  });
};

const widenedList = () =>
  write(
    '.agent/discovered.md',
    '# Discovered\n\n### Other services in this clan\n\n- payment-router\n- hiiconnect\n- anything\n',
  );

describe('openspec-guard: spec names of a change that is not on the base', () => {
  caseOf('valid change', true, good, 'payment-router-refunds');
  caseOf('six tasks', true, `${hdr}${six}`, 'cardpayment-refunds');
  caseOf(
    'repo not on the clan list',
    true,
    '## 1. hiiretail-payments-connector-nexi-pos: Do it (HICC-3)\n\n- [ ] 1.1 a\n',
    'payment-router-x',
  );
  caseOf(
    'repo with dots and caps',
    true,
    '## 1. Some.Repo_x-1: Do it (HICC-3)\n\n- [ ] 1.1 a\n',
    'payment-router-x',
  );
  caseOf(
    'link is not a task',
    true,
    `${hdr}${six}- [docs](x) here\n`,
    'cardpayment-refunds',
  );
  caseOf(
    'PR cannot widen the list',
    false,
    good,
    'hiiconnect-refunds',
    widenedList,
  );
  caseOf(
    'TBD on a draft PR',
    true,
    '## 1. payment-router: Do it (TBD)\n\n- [ ] 1.1 a\n',
    'payment-router-x',
  );
  caseOf('store id as prefix', false, good, 'hiiconnect-refunds');
  caseOf(
    'service named like the store',
    true,
    good,
    'hiiconnect-router-refunds',
  );
  // The store id is never a prefix, whatever the clan prefix says.
  describe.each(['hiiconnect-', 'hiiconnect', 'hiiconnect-x'])(
    'clan prefix %j',
    (clanPrefix) => {
      test('does not admit the store id as a prefix', () => {
        newRepo();
        write('openspec/changes/hicc-9-new/tasks.md', good);
        write(
          'openspec/changes/hicc-9-new/specs/hiiconnect-refunds/spec.md',
          'x\n',
        );
        git(repo, 'add', '-A');
        git(repo, 'commit', '-q', '-m', 'change');
        const r = guard({ clanPrefix });
        expect(ok(r), show(r)).toBe(false);
        expect(show(r)).toContain('never the store id hiiconnect');
      });
      test('still admits a service that starts with the id', () => {
        newRepo();
        write('openspec/changes/hicc-9-new/tasks.md', good);
        write(
          'openspec/changes/hicc-9-new/specs/hiiconnect-router-refunds/spec.md',
          'x\n',
        );
        git(repo, 'add', '-A');
        git(repo, 'commit', '-q', '-m', 'change');
        const r = guard({ clanPrefix });
        expect(ok(r), show(r)).toBe(true);
      });
    },
  );
  caseOf('unknown service prefix', false, good, 'foo-refunds');
  caseOf('bare service name', false, good, 'payment-router');
  caseOf('bare name with service prefix', false, good, 'payment-router-ui');
  caseOf('files only in specs/', true, good, '-', () =>
    write('openspec/changes/hicc-9-new/specs/note.md', 'x\n'),
  );
  caseOf('no specs', true, good, '-');
});

const tickAll = (file) => {
  const f = path.join(repo, file);
  const text = fs
    .readFileSync(f, 'utf8')
    .split('\n')
    .map((l) => l.replace('[ ]', '[x]').replace('[]', '[x]'))
    .join('\n');
  fs.writeFileSync(f, text);
};

describe('openspec-guard: more cases', () => {
  const commit = () => {
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'change');
  };

  test('nothing under openspec changed passes without checks', () => {
    newRepo();
    write('README.md', 'x\n');
    commit();
    const r = guard();
    expect(ok(r), show(r)).toBe(true);
    expect(r.skipped).toBe(true);
  });

  test('an unresolvable base cannot pass', () => {
    newRepo();
    expect(() => guard({ base: 'origin/nope' })).toThrow(/Cannot resolve/);
  });

  test('file type changes are refused', () => {
    newRepo();
    fs.rmSync(path.join(repo, 'openspec/changes/hicc-1-old/tasks.md'));
    fs.symlinkSync(
      'x',
      path.join(repo, 'openspec/changes/hicc-1-old/tasks.md'),
    );
    commit();
    const r = guard();
    expect(show(r)).toContain('File type changes are not allowed.');
    expect(show(r)).toContain('Only regular files are allowed here');
  });

  test('symlinks under openspec are refused', () => {
    newRepo();
    write('openspec/changes/hicc-9-new/tasks.md', good);
    fs.symlinkSync(
      'tasks.md',
      path.join(repo, 'openspec/changes/hicc-9-new/link.md'),
    );
    commit();
    expect(show(guard())).toContain(
      'Only regular files are allowed here (mode 120000)',
    );
  });

  test('the store id comes from the base store.yaml unless set', () => {
    newRepo();
    write('openspec/changes/hicc-9-new/tasks.md', good);
    write('openspec/changes/hicc-9-new/specs/hiiconnect-x/spec.md', 'x\n');
    commit();
    expect(show(guard())).toContain('never the store id hiiconnect');
    expect(show(guard({ storeId: 'other' }))).toContain(
      'never the store id other',
    );
  });

  test('the store id is never a prefix, even when the clan prefix or the list says so', () => {
    newRepo();
    write('openspec/changes/hicc-9-new/tasks.md', good);
    write(
      'openspec/changes/hicc-9-new/specs/hiiconnect-refunds/spec.md',
      'x\n',
    );
    commit();
    expect(ok(guard({ clanPrefix: 'hiiconnect-' }))).toBe(false);
    expect(
      ok(guard({ clanPrefix: 'hiiconnect-', storeId: 'hiiconnect' })),
    ).toBe(false);
  });

  test('a service named like the store id gives no prefix, its longer siblings do', () => {
    newRepo();
    write(
      '.agent/discovered.md',
      '### Other services in this clan\n\n- hiiconnect\n- hiiconnect-router\n',
    );
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'list');
    git(repo, 'branch', '-f', 'main');
    write('openspec/changes/hicc-9-new/tasks.md', good);
    write(
      'openspec/changes/hicc-9-new/specs/hiiconnect-refunds/spec.md',
      'x\n',
    );
    write(
      'openspec/changes/hicc-9-new/specs/hiiconnect-router-x/spec.md',
      'x\n',
    );
    commit();
    const r = guard({ clanPrefix: 'hiiconnect-' });
    expect(r.failures.map((f) => f.file)).toEqual([
      'openspec/changes/hicc-9-new/specs/hiiconnect-refunds',
    ]);
  });

  test('a clan without a prefix accepts only its services', () => {
    newRepo();
    write('openspec/changes/hicc-9-new/tasks.md', good);
    write('openspec/changes/hicc-9-new/specs/cardpayment-x/spec.md', 'x\n');
    commit();
    expect(ok(guard({ clanPrefix: '' }))).toBe(false);
    expect(ok(guard({ clanPrefix: 'cardpayment-' }))).toBe(true);
  });

  test('service list location and heading are inputs', () => {
    newRepo();
    write('docs/services.md', '### Our services\n\n- alpha\n');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'list');
    git(repo, 'branch', '-f', 'main');
    write('openspec/changes/hicc-9-new/tasks.md', good);
    write('openspec/changes/hicc-9-new/specs/alpha-x/spec.md', 'x\n');
    write('openspec/changes/hicc-9-new/specs/payment-router-x/spec.md', 'x\n');
    commit();
    const r = guard({
      servicesFile: 'docs/services.md',
      servicesHeading: 'Our services',
    });
    expect(r.failures.map((f) => f.file)).toEqual([
      'openspec/changes/hicc-9-new/specs/payment-router-x',
    ]);
  });

  test('the service list is only loaded when spec names are checked', () => {
    newRepo();
    git(repo, 'rm', '-q', '.agent/discovered.md');
    git(repo, 'commit', '-q', '-m', 'rm');
    git(repo, 'branch', '-f', 'main');
    write('openspec/changes/hicc-9-new/tasks.md', good);
    commit();
    expect(ok(guard())).toBe(true);
    write('openspec/changes/hicc-9-new/specs/a-x/spec.md', 'x\n');
    commit();
    expect(() => guard()).toThrow(/No \.agent\/discovered\.md on main/);
  });

  test('editing a spec of a change on the base needs no service list', () => {
    newRepo();
    write('openspec/changes/hicc-1-old/specs/anything/spec.md', 'x\n');
    git(repo, 'rm', '-q', '.agent/discovered.md');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'base spec, no list');
    git(repo, 'branch', '-f', 'main');
    write('openspec/changes/hicc-1-old/specs/anything/spec.md', 'y\n');
    commit();
    const r = guard();
    expect(ok(r), show(r)).toBe(true);
  });

  test('an empty service list cannot pass', () => {
    newRepo();
    write('.agent/discovered.md', '### Other services in this clan\n\n');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'empty');
    git(repo, 'branch', '-f', 'main');
    write('openspec/changes/hicc-9-new/tasks.md', good);
    write('openspec/changes/hicc-9-new/specs/a-x/spec.md', 'x\n');
    commit();
    expect(() => guard()).toThrow(/No services found/);
  });

  test('a change already on the base is not re-checked as new', () => {
    newRepo();
    write('openspec/changes/hicc-1-old/design.md', 'x\n');
    commit();
    expect(show(guard())).not.toContain('Spec name');
  });
});

describe('openspec-guard: group keys across the store', () => {
  const commit = () => {
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'change');
  };
  const proposal = (key) =>
    `## 1. payment-router: Do it (${key})\n\n- [ ] 1.1 a\n`;

  test('a key of an open change on the base is rejected', () => {
    newRepo();
    write('openspec/changes/hicc-9-new/tasks.md', proposal('HICC-2'));
    commit();
    const r = guard();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain(
      '\\"HICC-2\\" is already the key of a group in openspec/changes/hicc-1-old/tasks.md.',
    );
  });

  test('a key of an archived change on the base is rejected', () => {
    newRepo();
    write(
      'openspec/changes/archive/2020-01-01-gone/tasks.md',
      '## 1. payment-router: Old (HICC-77)\n\n- [x] 1.1 a\n',
    );
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'archived');
    git(repo, 'branch', '-f', 'main');
    write('openspec/changes/hicc-9-new/tasks.md', proposal('HICC-77'));
    commit();
    const r = guard();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain('already the key of a group in');
  });

  test('two new changes sharing a key are rejected', () => {
    newRepo();
    write('openspec/changes/hicc-9-new/tasks.md', proposal('HICC-5'));
    write('openspec/changes/hicc-8-other/tasks.md', proposal('HICC-5'));
    commit();
    const r = guard();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain('\\"HICC-5\\" is already the key of a group in');
  });

  test('a key in two groups of the same tasks.md is rejected', () => {
    newRepo();
    write(
      'openspec/changes/hicc-9-new/tasks.md',
      `${proposal('HICC-5')}\n## 2. hps-nets: More (HICC-5)\n\n- [ ] 2.1 b\n`,
    );
    commit();
    const r = guard();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain('more than one group of this tasks.md');
  });

  test('a duplicate key is caught when tasks.md holds a NUL byte', () => {
    newRepo();
    write('openspec/changes/hicc-9-new/tasks.md', `${proposal('HICC-2')}\0\n`);
    commit();
    const r = guard();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain('HICC-2');
  });

  test('a duplicate key is caught when .gitattributes marks tasks.md -diff', () => {
    newRepo();
    write('.gitattributes', 'tasks.md -diff\n');
    write('openspec/changes/hicc-9-new/tasks.md', proposal('HICC-2'));
    commit();
    const r = guard();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain('HICC-2');
  });

  test('a fresh key passes', () => {
    newRepo();
    write('openspec/changes/hicc-9-new/tasks.md', proposal('HICC-5'));
    commit();
    const r = guard();
    expect(ok(r), show(r)).toBe(true);
  });
});

describe('openspec-guard: dropped hygiene rules no longer fire', () => {
  // One tasks.md that broke every deleted rule: seven tasks, no key, an owner in the repo, two repos, group
  // numbering, a task outside a group.
  caseOf(
    'a tasks.md that broke the old rules',
    true,
    [
      '## 2. extenda/payment-router, hps-nets: Do it',
      '',
      `${six}- [ ] 1.7 g`,
      '+ [ ] 1.8 h',
      '## 3. .: Dot (TBD)',
      '',
      '- [ ] 3.1 x',
      '',
    ].join('\n'),
    'payment-router-x',
  );
});

describe('openspec-guard: archive, checked by content (stub openspec)', () => {
  let cli;
  beforeAll(() => {
    // The stub archives like OpenSpec: the change moves to archive/<date>-<change> and the capabilities of its
    // spec deltas are written to openspec/specs/ (here: copied). With STUB_ZIP it also writes a *.zip, which the
    // fixture .gitignore hides.
    const bin = path.join(tmp, 'bin');
    fs.mkdirSync(bin, { recursive: true });
    cli = path.join(bin, 'openspec');
    fs.writeFileSync(
      cli,
      `#!/bin/bash
[ "$1" = archive ] || exit 0
mkdir -p openspec/changes/archive openspec/specs
for d in "openspec/changes/$2"/specs/*/; do
  [ -d "$d" ] || continue
  mkdir -p "openspec/specs/$(basename "$d")"
  cp "$d"spec.md "openspec/specs/$(basename "$d")/spec.md"
done
mv "openspec/changes/$2" "openspec/changes/archive/\${STUB_DATE:-2026-01-01}-$2"
[ -z "$STUB_ZIP" ] || echo z >openspec/specs/cap.zip
`,
      { mode: 0o755 },
    );
  });
  afterEach(() => {
    delete process.env.STUB_ZIP;
    delete process.env.STUB_DATE;
  });

  const commit = () => {
    git(repo, 'add', '-A', '-f');
    git(repo, 'commit', '-q', '-m', 'work');
  };
  const archive = (change) => sh(repo, cli, ['archive', change, '--yes']);
  const check = (opts = {}) => guard({ openspecCommand: [cli], ...opts });

  // A change that is not on the base: tasks.md and one spec delta.
  const addChange = (name = 'hicc-9-new', spec = 'payment-router-x') => {
    write(`openspec/changes/${name}/tasks.md`, good);
    write(`openspec/changes/${name}/specs/${spec}/spec.md`, 'delta\n');
  };

  test('same PR: adds a change and archives it', () => {
    newRepo();
    addChange();
    commit();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    commit();
    const r = check();
    expect(ok(r), show(r)).toBe(true);
    expect(r.skipped).toBe(false);
  });

  test('same PR: the spec is edited in a later commit, then archived', () => {
    newRepo();
    addChange();
    commit();
    write('openspec/changes/hicc-9-new/specs/payment-router-x/spec.md', 'v2\n');
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    commit();
    archive('hicc-9-new');
    commit();
    const r = check();
    expect(ok(r), show(r)).toBe(true);
  });

  test('same PR: the archive date may differ from the replay', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    commit();
    process.env.STUB_DATE = '2025-12-31';
    archive('hicc-9-new');
    commit();
    process.env.STUB_DATE = '2026-02-02';
    const r = check();
    expect(ok(r), show(r)).toBe(true);
  });

  test('the archive branch name does not matter', () => {
    newRepo();
    git(repo, 'checkout', '-q', '-b', 'feat/anything');
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    commit();
    expect(ok(check())).toBe(true);
  });

  test('chore/archive flow: archives a change that is on the base', () => {
    newRepo();
    git(repo, 'checkout', '-q', '-b', 'chore/archive-hicc-1-old');
    tickAll('openspec/changes/hicc-1-old/tasks.md');
    archive('hicc-1-old');
    commit();
    const r = check();
    expect(ok(r), show(r)).toBe(true);
  });

  test('a change on the base with a spec delta is replayed from the PR', () => {
    newRepo();
    write('openspec/changes/hicc-1-old/specs/payment-router-y/spec.md', 'a\n');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'delta');
    git(repo, 'branch', '-f', 'main');
    // The PR edits the delta before archiving, which is allowed.
    write('openspec/changes/hicc-1-old/specs/payment-router-y/spec.md', 'b\n');
    tickAll('openspec/changes/hicc-1-old/tasks.md');
    archive('hicc-1-old');
    commit();
    const r = check();
    expect(ok(r), show(r)).toBe(true);
  });

  test('tampered archive: specs differ from what openspec archive produces', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    write('openspec/specs/payment-router-x/spec.md', 'tampered\n');
    commit();
    const r = check();
    expect(r.failures.map((f) => f.file)).toEqual([
      'openspec/specs/payment-router-x/spec.md',
    ]);
    expect(show(r)).toContain('Differs from what openspec archive produces');
  });

  test('tampered archive: the archived delta is edited, its specs are not', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    write(
      'openspec/changes/archive/2026-01-01-hicc-9-new/specs/payment-router-x/spec.md',
      'other\n',
    );
    commit();
    const r = check();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain('openspec/specs/payment-router-x/spec.md');
  });

  test('tampered archive: an extra spec is added', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    write('openspec/specs/extra/spec.md', 'x\n');
    commit();
    expect(ok(check())).toBe(false);
  });

  test('tampered archive on the chore branch fails too', () => {
    newRepo();
    git(repo, 'checkout', '-q', '-b', 'chore/archive-hicc-1-old');
    write('openspec/changes/hicc-1-old/specs/payment-router-y/spec.md', 'a\n');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'delta');
    git(repo, 'branch', '-f', 'main');
    tickAll('openspec/changes/hicc-1-old/tasks.md');
    archive('hicc-1-old');
    write('openspec/specs/payment-router-y/spec.md', 'tampered\n');
    commit();
    expect(show(check())).toContain('Differs from what openspec archive');
  });

  test('specs edited without archiving a change fail', () => {
    newRepo();
    write('openspec/specs/cap/spec.md', 'x\n');
    commit();
    const r = check();
    expect(r.failures.map((f) => f.file)).toEqual([
      'openspec/specs/cap/spec.md',
    ]);
  });

  test('a hand-made archive folder is a change: its delta must show up in the specs', () => {
    newRepo();
    write('openspec/changes/archive/2026-01-01-z/tasks.md', good);
    write(
      'openspec/changes/archive/2026-01-01-z/specs/payment-router-z/spec.md',
      'd\n',
    );
    commit();
    const r = check();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain('Differs from what openspec archive produces');
  });

  test('an archived change that stays open fails', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    write('openspec/changes/hicc-9-new/tasks.md', good);
    commit();
    expect(show(check())).toContain('must not stay open');
  });

  test('archive with unticked tasks fails', () => {
    newRepo();
    addChange();
    archive('hicc-9-new');
    commit();
    expect(show(check())).toContain('tasks that are not ticked');
  });

  test('archive with a file that .gitignore hides fails', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    process.env.STUB_ZIP = '1';
    archive('hicc-9-new');
    commit();
    expect(show(check())).toContain('gitignore hides');
  });

  test('a failing openspec archive fails', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    commit();
    const failing = path.join(tmp, 'bin', 'failing');
    fs.writeFileSync(failing, '#!/bin/bash\nexit 3\n', { mode: 0o755 });
    expect(show(check({ openspecCommand: [failing] }))).toContain(
      'openspec archive hicc-9-new fails',
    );
  });

  test('a failing openspec validate fails', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    commit();
    const bad = path.join(tmp, 'bin', 'badvalidate');
    fs.writeFileSync(
      bad,
      `#!/bin/bash\n[ "$1" = validate ] && exit 4\nexec ${cli} "$@"\n`,
      { mode: 0o755 },
    );
    expect(show(check({ openspecCommand: [bad] }))).toContain(
      'openspec validate --specs fails',
    );
  });

  test('the archived change gets the key and spec name checks of a new change', () => {
    newRepo();
    addChange('hicc-9-new', 'foo-refunds');
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    commit();
    expect(show(check())).toContain('Spec name must start with');
  });

  test('the archived change may not reuse a key of the base', () => {
    newRepo();
    write(
      'openspec/changes/hicc-9-new/tasks.md',
      '## 1. payment-router: Dup (HICC-2)\n\n- [ ] 1.1 a\n',
    );
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    commit();
    expect(show(check())).toContain('already the key of a group in');
  });

  const baseWithGone = () => {
    newRepo();
    write('openspec/changes/archive/2025-01-01-gone/proposal.md', 'original\n');
    write('openspec/changes/archive/2025-01-01-gone/tasks.md', '- [x] a\n');
    git(repo, 'add', '-A', '-f');
    git(repo, 'commit', '-q', '-m', 'gone');
    git(repo, 'branch', '-f', 'main');
  };

  test('a glob folder name cannot hide an edit of an archived change', () => {
    baseWithGone();
    write('openspec/changes/archive/2025-01-01-gone/proposal.md', 'edited\n');
    write('openspec/changes/archive/2025-01-01-*/tasks.md', '- [x] a\n');
    commit();
    const r = check();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain('must be kebab-case');
  });

  test('an archived change name must be kebab-case', () => {
    newRepo();
    write('openspec/changes/archive/2026-01-01-Bad_Name/tasks.md', '- [x] a\n');
    commit();
    expect(show(check())).toContain('must be kebab-case');
  });

  test('a key and a spec name of a base change are checked when the PR edits it and archives it', () => {
    newRepo();
    write(
      'openspec/changes/hicc-1-old/tasks.md',
      '## 1. payment-router: Old (HICC-2)\n\n- [x] 1.1 a\n\n## 2. hps-nets: Stolen (HICC-3)\n\n- [x] 2.1 b\n',
    );
    write('openspec/changes/hicc-8-other/tasks.md', good);
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'other');
    git(repo, 'branch', '-f', 'main');
    write(
      'openspec/changes/hicc-1-old/tasks.md',
      '## 1. payment-router: Old (HICC-2)\n\n- [x] 1.1 a\n\n## 2. hps-nets: Stolen (HICC-4)\n\n- [x] 2.1 b\n',
    );
    write('openspec/changes/hicc-1-old/specs/foo-bad/spec.md', 'd\n');
    archive('hicc-1-old');
    commit();
    const r = check();
    expect(ok(r)).toBe(false);
    expect(show(r)).toContain('\\"HICC-4\\" is already the key of a group in');
    expect(show(r)).toContain('Spec name must start with');
  });

  test('an edited key of an open change on the base may not duplicate another', () => {
    newRepo();
    write('openspec/changes/hicc-8-other/tasks.md', good);
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'other');
    git(repo, 'branch', '-f', 'main');
    write(
      'openspec/changes/hicc-1-old/tasks.md',
      '## 1. payment-router: Old (HICC-3)\n\n- [ ] 1.1 a\n',
    );
    commit();
    expect(show(check())).toContain('already the key of a group in');
  });

  test('an old spec folder of a base change is not re-checked, a new one is', () => {
    newRepo();
    write('openspec/changes/hicc-1-old/specs/legacy-bad/spec.md', 'a\n');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'legacy');
    git(repo, 'branch', '-f', 'main');
    write('openspec/changes/hicc-1-old/specs/legacy-bad/spec.md', 'b\n');
    commit();
    expect(ok(check())).toBe(true);
    write('openspec/changes/hicc-1-old/specs/foo-new/spec.md', 'b\n');
    commit();
    expect(show(check())).toContain('hicc-1-old/specs/foo-new');
  });

  test('renaming an open change on the base does not clash with its old self', () => {
    newRepo();
    git(
      repo,
      'mv',
      'openspec/changes/hicc-1-old',
      'openspec/changes/hicc-1-renamed',
    );
    commit();
    const r = check();
    expect(ok(r), show(r)).toBe(true);
  });

  test('a lower-case key duplicates an upper-case one', () => {
    newRepo();
    write(
      'openspec/changes/hicc-9-new/tasks.md',
      '## 1. payment-router: Dup (hicc-2)\n\n- [ ] 1.1 a\n',
    );
    commit();
    expect(show(check())).toContain('already the key of a group in');
  });

  test.each(['[~]', '[-]', '[ ]', '[]'])(
    'archived task with box %s fails',
    (box) => {
      newRepo();
      addChange();
      tickAll('openspec/changes/hicc-9-new/tasks.md');
      write(
        'openspec/changes/hicc-9-new/tasks.md',
        `## 1. payment-router: Do it (HICC-3)\n\n- [x] 1.1 a\n- ${box} 1.2 b\n`,
      );
      archive('hicc-9-new');
      commit();
      expect(show(check())).toContain('tasks that are not ticked');
    },
  );

  test('an upper-case [X] counts as ticked', () => {
    newRepo();
    addChange();
    write(
      'openspec/changes/hicc-9-new/tasks.md',
      '## 1. payment-router: Do it (HICC-3)\n\n- [X] 1.1 a\n',
    );
    archive('hicc-9-new');
    commit();
    const r = check();
    expect(ok(r), show(r)).toBe(true);
  });

  test('an archived change without tasks.md fails, new or on the base', () => {
    newRepo();
    write('openspec/changes/hicc-9-new/proposal.md', 'p\n');
    archive('hicc-9-new');
    commit();
    expect(show(check())).toContain('needs a tasks.md');

    newRepo();
    fs.rmSync(path.join(repo, 'openspec/changes/hicc-1-old/tasks.md'));
    write('openspec/changes/hicc-1-old/proposal.md', 'p\n');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'no tasks');
    git(repo, 'branch', '-f', 'main');
    archive('hicc-1-old');
    commit();
    expect(show(check())).toContain('needs a tasks.md');
  });

  test('archives of one day replay in folder-name order, and the failure says so', () => {
    newRepo();
    for (const n of ['zeta', 'alpha']) {
      write(`openspec/changes/${n}/tasks.md`, '- [x] a\n');
      write(`openspec/changes/${n}/specs/payment-router-cap/spec.md`, `${n}\n`);
    }
    commit();
    archive('zeta');
    archive('alpha');
    commit();
    expect(show(check())).toContain('replayed in folder-name order');
  });

  test('the OpenSpec CLI is only asked for when a change is archived', () => {
    newRepo();
    addChange();
    commit();
    const openspecCommand = () => {
      throw new Error('must not be called');
    };
    const r = check({ openspecCommand });
    expect(ok(r), show(r)).toBe(true);
  });

  test('the OpenSpec CLI function is called once for an archive', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    commit();
    let calls = 0;
    const r = check({
      openspecCommand: () => {
        calls += 1;
        return [cli];
      },
    });
    expect(ok(r), show(r)).toBe(true);
    expect(calls).toBe(1);
  });

  test('a symlink in the archived folder fails', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    fs.symlinkSync(
      'tasks.md',
      path.join(repo, 'openspec/changes/archive/2026-01-01-hicc-9-new/link.md'),
    );
    commit();
    expect(show(check())).toContain('Only regular files are allowed here');
  });

  test('a merge base that moved on is replayed, not the base tip', () => {
    newRepo();
    addChange();
    tickAll('openspec/changes/hicc-9-new/tasks.md');
    archive('hicc-9-new');
    commit();
    // main gains another spec after the branch point.
    git(repo, 'checkout', '-q', 'main');
    write('openspec/specs/other/spec.md', 'o\n');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'other');
    git(repo, 'checkout', '-q', 'feat/x');
    const r = check();
    expect(ok(r), show(r)).toBe(true);
  });
});

describe('openspec-guard: approved changes are no longer frozen', () => {
  const commit = () => {
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'change');
  };
  test('proposal, spec delta and tasks.md of a change on the base may change', () => {
    newRepo();
    write('openspec/changes/hicc-1-old/proposal.md', 'x\n');
    write('openspec/changes/hicc-1-old/specs/payment-router-a/spec.md', 'x\n');
    write(
      'openspec/changes/hicc-1-old/tasks.md',
      '## 1. payment-router: Old (HICC-2)\n\n- [x] 1.1 rewritten\n',
    );
    commit();
    const r = guard();
    expect(ok(r), show(r)).toBe(true);
  });
  test('a tasks.md of a change on the base may be deleted', () => {
    newRepo();
    fs.rmSync(path.join(repo, 'openspec/changes/hicc-1-old/tasks.md'));
    commit();
    expect(ok(guard())).toBe(true);
  });
});
