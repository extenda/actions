import { describe, expect, test } from 'vitest';

import {
  hasUndone,
  hasUnticked,
  headingKey,
  isTask,
  keyFromTitle,
} from '../src/tasks-md.js';

describe('task pattern (OpenSpec 2.0.0 task-progress)', () => {
  test.each([
    '- [ ] a',
    '- [x] a',
    '- [X] a',
    '* [ ] a',
    '+ [ ] a',
    '1. [ ] a',
    '12) [ ] a',
    '  - [ ] a',
    '- [] a',
    '- [  ] a',
    '- [ ](x) a',
    '- [ ][x] a',
    '-[ ] a',
    '- [x]',
  ])('counts %j', (line) => expect(isTask(line)).toBe(true));

  test.each([
    '- [docs](x) a',
    '- [x](y)',
    '- [x][y]',
    '- text',
    '[ ] no bullet',
    '## 1. a: b (K-1)',
    '- [xx] a',
  ])('does not count %j', (line) => expect(isTask(line)).toBe(false));

  test('undone boxes', () => {
    expect(hasUndone('- [~] a\n')).toBe(true);
    expect(hasUndone('- [-] a\n')).toBe(true);
    expect(hasUndone('- [ ] a\n')).toBe(true);
    expect(hasUndone('- [x] a\n- [X] b\ntext\n')).toBe(false);
  });

  test('unticked boxes', () => {
    expect(hasUnticked('- [ ] a\n')).toBe(true);
    expect(hasUnticked('- [] a\n')).toBe(true);
    expect(hasUnticked('- [  ] a\n')).toBe(true);
    expect(hasUnticked('- [ ](x)\n')).toBe(true);
    expect(hasUnticked('- [x] a\n- [X] b\n')).toBe(false);
    expect(hasUnticked('text\n')).toBe(false);
  });
});

describe('headingKey', () => {
  test('takes the last parenthesis', () => {
    expect(headingKey('## 1. repo: Fix (a) thing (HICC-3)  ')).toBe('HICC-3');
    expect(headingKey('## 1. repo: Title (TBD)')).toBe('TBD');
  });
});

describe('linear time on adversarial lines', () => {
  const long = 'a('.repeat(50000);
  test.each([
    ['headingKey', () => headingKey(`## 1. r: t ${long}   `)],
    ['keyFromTitle', () => keyFromTitle(`feat(${long}`)],
  ])('%s finishes fast', (_, fn) => {
    const start = Date.now();
    fn();
    expect(Date.now() - start).toBeLessThan(1000);
  });
});

describe('keyFromTitle', () => {
  test.each([
    ['feat(HICC-12): Add x', 'HICC-12'],
    ['FEAT(hicc-12)!: Break z', 'HICC-12'],
    ['feat(AB2-7): x', 'AB2-7'],
  ])('%j has key %s', (title, key) =>
    expect(keyFromTitle(title)).toEqual({ status: 'key', key }),
  );

  test.each([
    'feat: no scope',
    'feat(parser): not a key',
    'feat(HICC-12, other): two scopes',
    'feat!: breaking without scope',
    'feat(): empty',
    'feat(1A-2): starts with a digit',
  ])('%j is a feat without a key', (title) =>
    expect(keyFromTitle(title).status).toBe('missing'),
  );

  test.each([
    'fix: no scope',
    'fix(HICC-12): fix keys are not checked',
    'chore(deps): Bump x',
    'docs: Update readme',
    'test(HICC-12): More tests',
    'Add something',
    'feature(HICC-1): x',
    ' feat(HICC-1): leading space',
  ])('%j does not apply', (title) =>
    expect(keyFromTitle(title).status).toBe('skip'),
  );
});
