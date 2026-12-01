import * as exec from '@actions/exec';
import { afterEach, describe, expect, test, vi } from 'vitest';

import handleError from '../../src/utils/error-handler.js';
import execGcloud from '../../src/utils/gcloud-output.js';

vi.mock('@actions/exec');
vi.mock('../../src/utils/error-handler.js');

const gcloudArgs = ['compute', 'create', 'url-maps', 'name'];

describe('execGcloud', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  test('it executes gcloud and returns trimmed standard output', async () => {
    // Set up mock for exec
    exec.exec.mockImplementation((command, args, options) => {
      options.listeners.stdout('Mocked Standard Output\n');
      return Promise.resolve(0); // Simulate success
    });
    const result = await execGcloud(gcloudArgs);
    expect(result).toEqual('Mocked Standard Output');
    expect(exec.exec).toHaveBeenCalledWith('gcloud', gcloudArgs, {
      silent: true,
      listeners: expect.any(Object),
    });
    expect(handleError).not.toHaveBeenCalled();
  });

  test('it handles errors and calls handleError', async () => {
    exec.exec.mockImplementation((command, args, options) => {
      options.listeners.stderr('Mocked Error Output\n');
      return Promise.reject(new Error('Command failed'));
    });

    await execGcloud(gcloudArgs);
    expect(exec.exec).toHaveBeenCalledWith('gcloud', gcloudArgs, {
      silent: true,
      listeners: expect.any(Object),
    });
    expect(handleError).toHaveBeenCalledWith(
      'Mocked Error Output',
      'create url-maps name',
    );
  });

  test('it throws gcloud stderr when error handling is skipped', async () => {
    const failure = new Error("The process 'gcloud' failed with exit code 1");
    exec.exec.mockImplementation((command, args, options) => {
      options.listeners.stderr(
        'ERROR: (gcloud.run.revisions.delete) FAILED_PRECONDITION: The latest created Revision "svc-2" cannot be directly deleted.\n',
      );
      return Promise.reject(failure);
    });

    const err = await execGcloud(gcloudArgs, 'gcloud', true, true).catch(
      (e) => e,
    );
    expect(err.message).toBe(
      'ERROR: (gcloud.run.revisions.delete) FAILED_PRECONDITION: The latest created Revision "svc-2" cannot be directly deleted.',
    );
    expect(err.cause).toBe(failure);
    expect(handleError).not.toHaveBeenCalled();
  });

  test('it keeps the exec error when skipped and stderr is empty', async () => {
    exec.exec.mockImplementation(() =>
      Promise.reject(new Error("The process 'gcloud' failed with exit code 1")),
    );

    await expect(execGcloud(gcloudArgs, 'gcloud', true, true)).rejects.toThrow(
      "The process 'gcloud' failed with exit code 1",
    );
  });
});
