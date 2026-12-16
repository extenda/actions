import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { DefaultArtifactClient } from '@actions/artifact';
import * as core from '@actions/core';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { withGcloud } from '../../setup-gcloud/src/index.js';
import notifySlack from '../../slack-notify/src/slack-notify.js';
import authenticateDocker from '../src/docker-auth.js';
import action from '../src/index.js';
import { writeTrivyJobSummary as trivyJobSummary } from '../src/trivy-report.js';
import trivyScan from '../src/trivy-scan.js';
import uploadSbom from '../src/upload-sbom.js';

vi.mock('@actions/core');
vi.mock('@actions/artifact');
vi.mock('../src/docker-auth.js');
vi.mock('../src/upload-sbom.js');
vi.mock('../src/trivy-report.js');
vi.mock('../src/trivy-scan.js');
vi.mock('../../slack-notify/src/slack-notify.js');
vi.mock('../../setup-gcloud/src/index.js');

beforeEach(() => {
  withGcloud.mockImplementation(async (serviceAccountKey, fn) =>
    fn('test-project'),
  );
  authenticateDocker.mockResolvedValueOnce(0);
});

afterEach(() => {
  vi.resetAllMocks();
});

const setInput = (
  failOnVulnerabilities,
  notifySlackOnVulnerabilities,
  uploadSbomArtifact = false,
  attestationKeyUri = '',
  logFindings = false,
  uploadReport = false,
) => {
  core.getInput
    .mockReturnValueOnce('ubuntu') // image
    .mockReturnValueOnce('sa') // service-account-key
    .mockReturnValueOnce('latest') // trivy-version
    .mockReturnValueOnce('CRITICAL,HIGH') // severity
    .mockReturnValueOnce('5m0s') // timeout
    .mockReturnValueOnce(attestationKeyUri); // sbom-attestation-key-uri
  core.getBooleanInput
    .mockReturnValueOnce(false) // ignore-unfixed
    .mockReturnValueOnce(failOnVulnerabilities) // fail-on-vulnerabilities
    .mockReturnValueOnce(notifySlackOnVulnerabilities) // notify-slack-on-vulnerabilities
    .mockReturnValueOnce(uploadSbomArtifact) // upload-sbom
    .mockReturnValueOnce(logFindings) // log-findings
    .mockReturnValueOnce(uploadReport); // upload-report
};

test('Action runs with successful scan', async () => {
  setInput(false, false);
  trivyScan.mockResolvedValueOnce({
    success: true,
    summary: { message: 'Summary' },
  });

  await action();

  expect(trivyScan).toHaveBeenCalledWith('ubuntu', {
    version: 'latest',
    severity: 'CRITICAL,HIGH',
    ignoreUnfixed: false,
    timeout: '5m0s',
    scoreThreshold: 9.5,
  });

  expect(authenticateDocker).toHaveBeenCalledWith('ubuntu');
  expect(notifySlack).not.toHaveBeenCalled();
  expect(uploadSbom).not.toHaveBeenCalled();
  expect(trivyJobSummary).toHaveBeenCalledWith({
    success: true,
    summary: { message: 'Summary' },
  });
});

test('Action runs with default score threshold if blank provided', async () => {
  setInput(false, false);

  // cvss-score-threshold
  core.getInput.mockReturnValueOnce('');

  trivyScan.mockResolvedValueOnce({
    success: true,
    summary: { message: 'Summary' },
  });

  await action();

  expect(trivyScan).toHaveBeenCalledWith('ubuntu', {
    version: 'latest',
    severity: 'CRITICAL,HIGH',
    ignoreUnfixed: false,
    timeout: '5m0s',
    scoreThreshold: 9.5,
  });
});

test('Action runs with vulnerabilities found and no notifications', async () => {
  setInput(true, false);
  trivyScan.mockResolvedValueOnce({
    success: false,
    summary: { message: 'Summary' },
    report: { text: 'Report' },
  });

  await expect(action()).rejects.toThrow(
    'Vulnerabilities with CVSS score >= 9.5 found in image scan. Check the report for details: undefined',
  );

  expect(trivyScan).toHaveBeenCalledWith('ubuntu', {
    version: 'latest',
    severity: 'CRITICAL,HIGH',
    ignoreUnfixed: false,
    timeout: '5m0s',
    scoreThreshold: 9.5,
  });

  expect(authenticateDocker).toHaveBeenCalledWith('ubuntu');
  expect(notifySlack).not.toHaveBeenCalled();
  expect(trivyJobSummary).toHaveBeenCalledWith({
    success: false,
    summary: { message: 'Summary' },
    report: { text: 'Report' },
  });
});

test('Action runs with vulnerabilities found and notifications enabled', async () => {
  setInput(true, true);

  // cvss-score-threshold
  core.getInput.mockReturnValueOnce('7.0');

  trivyScan.mockResolvedValueOnce({
    success: false,
    summary: { message: 'Summary' },
    report: { text: 'Report' },
  });

  await expect(action()).rejects.toThrow(
    'Vulnerabilities with CVSS score >= 7.0 found in image scan. Check the report for details: undefined',
  );

  expect(authenticateDocker).toHaveBeenCalledWith('ubuntu');
  expect(trivyScan).toHaveBeenCalledWith('ubuntu', {
    version: 'latest',
    severity: 'CRITICAL,HIGH',
    ignoreUnfixed: false,
    timeout: '5m0s',
    scoreThreshold: 7,
  });

  expect(notifySlack).toHaveBeenCalledWith('sa', 'Summary', '', 'Report');
  expect(trivyJobSummary).toHaveBeenCalledWith({
    success: false,
    summary: { message: 'Summary' },
    report: { text: 'Report' },
  });
});

test('Action maps sbom attestation key input before uploading SBOMs', async () => {
  const scanResult = {
    success: true,
    summary: { message: 'Summary' },
    sbom: { spdx: '.trivy/sbom.spdx.json', cdx: '.trivy/sbom.cdx.json' },
  };
  const defaultAttestationKeyUri =
    'gcpkms://projects/platform-prod-2481/locations/europe-west1/keyRings/sbom-keyring/cryptoKeys/sbom-attestor-key/cryptoKeyVersions/1';

  setInput(false, false, true);

  trivyScan.mockResolvedValueOnce(scanResult);
  uploadSbom.mockResolvedValueOnce(undefined);
  await action();

  expect(authenticateDocker).toHaveBeenCalledWith('ubuntu');
  expect(uploadSbom).toHaveBeenNthCalledWith(
    1,
    'ubuntu',
    scanResult.sbom,
    defaultAttestationKeyUri,
  );

  setInput(false, false, true, 'none');
  trivyScan.mockResolvedValueOnce(scanResult);
  uploadSbom.mockResolvedValueOnce(undefined);
  await action();

  expect(uploadSbom).toHaveBeenNthCalledWith(
    2,
    'ubuntu',
    scanResult.sbom,
    undefined,
  );

  const attestationKeyUri =
    'gcpkms://projects/test/locations/global/keyRings/ci/cryptoKeys/sbom';

  setInput(false, false, true, attestationKeyUri);
  trivyScan.mockResolvedValueOnce(scanResult);
  uploadSbom.mockResolvedValueOnce(undefined);
  await action();

  expect(uploadSbom).toHaveBeenNthCalledWith(
    3,
    'ubuntu',
    scanResult.sbom,
    attestationKeyUri,
  );
});

describe('findings in the job log and report artifact', () => {
  let dir;
  let uploadArtifact;
  let deleteArtifact;
  const TEXT =
    'Total: 1\nSeverity Vulnerability Package\nHIGH CVE-1 pkg 1.0 1.1\n';

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trivy-test-'));
    fs.writeFileSync(path.join(dir, 'report.json'), '{}');
    uploadArtifact = vi.fn().mockResolvedValue({ id: 1 });
    deleteArtifact = vi.fn().mockResolvedValue({ id: 1 });
    DefaultArtifactClient.mockImplementation(function () {
      this.uploadArtifact = uploadArtifact;
      this.deleteArtifact = deleteArtifact;
    });
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const scan = (text, success = true) => {
    fs.writeFileSync(path.join(dir, 'report.txt'), text);
    trivyScan.mockResolvedValueOnce({
      success,
      summary: { message: 'Summary' },
      report: {
        text: path.join(dir, 'report.txt'),
        json: path.join(dir, 'report.json'),
      },
    });
  };

  test('logs findings in a group and uploads the report by default', async () => {
    setInput(false, false, false, '', true, true);
    scan(TEXT);
    await action();
    expect(core.startGroup).toHaveBeenCalledWith('Trivy findings');
    expect(core.info).toHaveBeenCalledWith(TEXT);
    expect(core.endGroup).toHaveBeenCalledTimes(2);
    expect(uploadArtifact).toHaveBeenCalledWith(
      'trivy-report',
      [path.join(dir, 'report.json')],
      '.',
      { retentionDays: 7 },
    );
  });

  test('logs a single line when there are no findings', async () => {
    setInput(false, false, false, '', true, false);
    scan('Total: 0\nNo vulnerabilities found\n');
    await action();
    expect(core.startGroup).not.toHaveBeenCalledWith('Trivy findings');
    expect(core.info).toHaveBeenCalledWith('Trivy found no vulnerabilities.');
  });

  test('does neither when both are disabled', async () => {
    setInput(false, false);
    scan(TEXT);
    await action();
    expect(core.startGroup).not.toHaveBeenCalledWith('Trivy findings');
    expect(uploadArtifact).not.toHaveBeenCalled();
  });

  test('replaces an existing report, and uploads when there is none', async () => {
    setInput(false, false, false, '', false, true);
    scan(TEXT);
    deleteArtifact.mockRejectedValueOnce(new Error('not found'));
    await action();
    expect(deleteArtifact).toHaveBeenCalledWith('trivy-report');
    expect(uploadArtifact).toHaveBeenCalled();
    expect(core.warning).not.toHaveBeenCalled();
  });

  test('upload failure only warns', async () => {
    setInput(false, false, false, '', false, true);
    scan(TEXT);
    uploadArtifact.mockRejectedValueOnce(new Error('already exists'));
    await action();
    expect(core.warning).toHaveBeenCalledWith(
      'Failed to upload Trivy report artifact: already exists',
    );
  });

  test('findings are logged before the fail-on-vulnerabilities error', async () => {
    setInput(true, false, false, '', true, true);
    scan(TEXT, false);
    await expect(action()).rejects.toThrow('Vulnerabilities with CVSS');
    expect(core.startGroup).toHaveBeenCalledWith('Trivy findings');
    expect(uploadArtifact).toHaveBeenCalled();
  });
});
