import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@actions/core');
vi.mock('@actions/io');
vi.mock('../src/guard.js');
vi.mock('node:child_process');

import { execFileSync } from 'node:child_process';
import path from 'node:path';

import * as core from '@actions/core';
import * as io from '@actions/io';

import { runGuard } from '../src/guard.js';
import action from '../src/index.js';

const orgEnv = process.env;

const inputs = (values) =>
  core.getInput.mockImplementation((name) => values[name] ?? '');

describe('openspec-guard action', () => {
  beforeEach(() => {
    process.env = { ...orgEnv, GITHUB_BASE_REF: 'master' };
    delete process.env.GITHUB_ACTION_PATH;
    io.which.mockImplementation(async (tool) => `/usr/bin/${tool}`);
    execFileSync.mockImplementation((bin, args) =>
      args[0] === 'rev-parse' ? '/work/store\n' : '',
    );
    runGuard.mockReturnValue({ failures: [], skipped: false });
  });
  afterEach(() => {
    vi.resetAllMocks();
    process.env = orgEnv;
  });

  test('passes the inputs to the guard', async () => {
    inputs({ 'clan-prefix': 'cardpayment-', 'store-id': 'hiiconnect' });
    await action();
    expect(runGuard).toHaveBeenCalledWith(
      expect.objectContaining({
        cwd: '/work/store',
        base: 'origin/master',
        clanPrefix: 'cardpayment-',
        storeId: 'hiiconnect',
        servicesFile: undefined,
        gitBin: '/usr/bin/git',
      }),
    );
    expect(core.setFailed).not.toHaveBeenCalled();
  });

  test('passes without npm, and installing the OpenSpec CLI then throws', async () => {
    inputs({});
    io.which.mockImplementation(async (tool) =>
      tool === 'npm' ? '' : `/usr/bin/${tool}`,
    );
    await action();
    expect(core.setFailed).not.toHaveBeenCalled();
    const { openspecCommand } = runGuard.mock.calls[0][0];
    expect(() => openspecCommand()).toThrow(/npm is required/);
    expect(execFileSync).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.arrayContaining(['ci']),
      expect.anything(),
    );
  });

  test('runs from the git toplevel, also with a checkout path', async () => {
    inputs({});
    await action();
    expect(execFileSync).toHaveBeenCalledWith(
      '/usr/bin/git',
      ['rev-parse', '--show-toplevel'],
      expect.anything(),
    );
  });

  test('an explicit base ref wins over the event', async () => {
    inputs({ 'base-ref': 'origin/main' });
    await action();
    expect(runGuard).toHaveBeenCalledWith(
      expect.objectContaining({ base: 'origin/main' }),
    );
  });

  test('reports each failure with its file and fails the action', async () => {
    inputs({});
    runGuard.mockReturnValue({
      failures: [
        { file: 'a.md', message: 'one' },
        { file: 'b.md', message: 'two' },
      ],
      skipped: false,
    });
    await action();
    expect(core.error).toHaveBeenCalledWith('one', { file: 'a.md' });
    expect(core.error).toHaveBeenCalledWith('two', { file: 'b.md' });
    expect(core.setFailed).toHaveBeenCalledWith(
      'openspec-guard found 2 problem(s).',
    );
  });

  test('a skipped run passes', async () => {
    inputs({});
    runGuard.mockReturnValue({ failures: [], skipped: true });
    await action();
    expect(core.setFailed).not.toHaveBeenCalled();
  });

  test('installs the locked OpenSpec CLI only when the guard asks for it', async () => {
    inputs({});
    await action();
    const installs = () =>
      execFileSync.mock.calls.filter(([bin]) => bin === '/usr/bin/npm');
    expect(installs()).toHaveLength(0);
    // The runner sets no GITHUB_ACTION_PATH for a node action: the folder is found from the bundle location.
    expect(process.env.GITHUB_ACTION_PATH).toBeUndefined();
    const cliDir = path.resolve(__dirname, '..', 'openspec-cli');
    const { openspecCommand } = runGuard.mock.calls[0][0];
    const command = openspecCommand();
    expect(execFileSync).toHaveBeenCalledWith(
      '/usr/bin/npm',
      ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--prefix', cliDir],
      expect.anything(),
    );
    expect(command[0]).toBe(process.execPath);
    expect(command[1]).toBe(
      path.join(cliDir, 'node_modules/@fission-ai/openspec/bin/openspec.js'),
    );
  });

  test('an explicit openspec-command is used as is', async () => {
    inputs({ 'openspec-command': 'npx @fission-ai/openspec@2.0.0' });
    await action();
    expect(execFileSync).not.toHaveBeenCalledWith(
      '/usr/bin/npm',
      expect.anything(),
      expect.anything(),
    );
    expect(runGuard).toHaveBeenCalledWith(
      expect.objectContaining({
        openspecCommand: ['npx', '@fission-ai/openspec@2.0.0'],
      }),
    );
  });

  test('needs a base', async () => {
    delete process.env.GITHUB_BASE_REF;
    inputs({});
    await expect(action()).rejects.toThrow(/base-ref/);
  });
});
