import os from 'node:os';

import * as core from '@actions/core';

import { loadTool } from '../../utils/src/index.js';

const normalizeVersion = (providedVersion) => providedVersion.replace(/^v/, '');

/**
 * Setup Trivy by downloading the specified version and returning the path to the binary.
 * @param version - The semantic version of Trivy to install (e.g., '0.50.0' or 'v0.50.0')
 * @return {Promise<string>} the path to the Trivy binary
 */
export default async function setupTrivy(version) {
  const trivyVersion = normalizeVersion(version);
  const windows = os.platform() === 'win32';

  core.info(`Install trivy ${trivyVersion}...`);

  try {
    return await loadTool({
      tool: 'trivy',
      binary: windows ? 'trivy.exe' : 'trivy',
      version: trivyVersion,
      downloadUrl: `https://github.com/aquasecurity/trivy/releases/download/v${trivyVersion}/trivy_${trivyVersion}_${windows ? 'windows-64bit.zip' : 'Linux-64bit.tar.gz'}`,
    });
  } catch (error) {
    // Avoid the GitHub API (rate limited when unauthenticated): a 404 on download means no such release.
    if (error?.httpStatusCode === 404) {
      throw new Error(`Invalid Trivy version: ${version}. No release found.`, {
        cause: error,
      });
    }
    throw error;
  }
}
