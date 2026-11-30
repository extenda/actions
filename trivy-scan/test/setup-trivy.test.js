import os from 'node:os';

import { afterEach, expect, test, vi } from 'vitest';

import { loadTool } from '../../utils/src/index.js';
import setupTrivy from '../src/setup-trivy.js';

vi.mock('../../utils/src/index.js');
vi.mock('node:os');

afterEach(() => {
  vi.resetAllMocks();
});

test('It can setup specified Trivy version', async () => {
  os.platform.mockReturnValue('linux');
  loadTool.mockResolvedValueOnce('/tmp/trivy');

  const trivyBinary = await setupTrivy('v0.69.2');

  expect(trivyBinary).toEqual('/tmp/trivy');
  expect(loadTool).toHaveBeenCalledWith({
    tool: 'trivy',
    binary: 'trivy',
    version: '0.69.2',
    downloadUrl:
      'https://github.com/aquasecurity/trivy/releases/download/v0.69.2/trivy_0.69.2_Linux-64bit.tar.gz',
  });
});

test('It can setup specified Trivy version without tag prefix', async () => {
  os.platform.mockReturnValue('linux');
  loadTool.mockResolvedValueOnce('/tmp/trivy');

  const trivyBinary = await setupTrivy('0.69.2');

  expect(trivyBinary).toEqual('/tmp/trivy');
  expect(loadTool).toHaveBeenCalledWith({
    tool: 'trivy',
    binary: 'trivy',
    version: '0.69.2',
    downloadUrl:
      'https://github.com/aquasecurity/trivy/releases/download/v0.69.2/trivy_0.69.2_Linux-64bit.tar.gz',
  });
});

test('It can setup Trivy on Windows', async () => {
  os.platform.mockReturnValue('win32');
  loadTool.mockResolvedValueOnce('C:\\trivy\\trivy.exe');

  const trivyBinary = await setupTrivy('v0.69.2');

  expect(trivyBinary).toEqual('C:\\trivy\\trivy.exe');
  expect(loadTool).toHaveBeenCalledWith({
    tool: 'trivy',
    binary: 'trivy.exe',
    version: '0.69.2',
    downloadUrl:
      'https://github.com/aquasecurity/trivy/releases/download/v0.69.2/trivy_0.69.2_windows-64bit.zip',
  });
});

test('It throws if no release is found for the version', async () => {
  os.platform.mockReturnValue('linux');
  const error = new Error('Unexpected HTTP response: 404');
  error.httpStatusCode = 404;
  loadTool.mockRejectedValueOnce(error);

  await expect(setupTrivy('v0.invalid')).rejects.toThrow(
    'Invalid Trivy version: v0.invalid. No release found.',
  );
});

test('It rethrows other download errors unchanged', async () => {
  os.platform.mockReturnValue('linux');
  const error = new Error('Unexpected HTTP response: 500');
  error.httpStatusCode = 500;
  loadTool.mockRejectedValueOnce(error);

  await expect(setupTrivy('0.69.2')).rejects.toBe(error);
});
