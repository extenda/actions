import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { DefaultArtifactClient } from '@actions/artifact';
import * as core from '@actions/core';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { withGcloud } from '../../setup-gcloud/src/index.js';
import notifySlack from '../../slack-notify/src/slack-notify.js';
import authenticateDocker from '../src/docker-auth.js';
import action, { reportArtifactName } from '../src/index.js';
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
  {
    uploadSbomArtifact = false,
    attestationKeyUri = '',
    logFindings = false,
    uploadReport = false,
    image = 'ubuntu',
    reportName = '',
    cvss = '',
  } = {},
) => {
  core.getInput
    .mockReturnValueOnce(image) // image
    .mockReturnValueOnce('sa') // service-account-key
    .mockReturnValueOnce('latest') // trivy-version
    .mockReturnValueOnce('CRITICAL,HIGH') // severity
    .mockReturnValueOnce('5m0s') // timeout
    .mockReturnValueOnce(attestationKeyUri) // sbom-attestation-key-uri
    .mockReturnValueOnce(cvss) // cvss-score-threshold
    .mockReturnValueOnce(reportName); // report-name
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
  setInput(false, false, { cvss: '' });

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
  setInput(true, true, { cvss: '7.0' });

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

  setInput(false, false, { uploadSbomArtifact: true });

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

  setInput(false, false, {
    uploadSbomArtifact: true,
    attestationKeyUri: 'none',
  });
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

  setInput(false, false, { uploadSbomArtifact: true, attestationKeyUri });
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
    setInput(false, false, { logFindings: true, uploadReport: true });
    scan(TEXT);
    await action();
    expect(core.startGroup).toHaveBeenCalledWith('Trivy findings');
    expect(core.info).toHaveBeenCalledWith(TEXT);
    expect(core.endGroup).toHaveBeenCalledTimes(2);
    expect(uploadArtifact).toHaveBeenCalledWith(
      'trivy-report-ubuntu',
      [path.join(dir, 'report.json')],
      '.',
      { retentionDays: 7 },
    );
  });

  test('logs a single line when there are no findings', async () => {
    setInput(false, false, { logFindings: true });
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
    setInput(false, false, { uploadReport: true });
    scan(TEXT);
    deleteArtifact.mockRejectedValueOnce(new Error('not found'));
    await action();
    expect(deleteArtifact).toHaveBeenCalledWith('trivy-report-ubuntu');
    expect(uploadArtifact).toHaveBeenCalled();
    expect(core.warning).not.toHaveBeenCalled();
  });

  test('upload failure only warns', async () => {
    setInput(false, false, { uploadReport: true });
    scan(TEXT);
    uploadArtifact.mockRejectedValueOnce(new Error('already exists'));
    await action();
    expect(core.warning).toHaveBeenCalledWith(
      'Failed to upload Trivy report artifact trivy-report-ubuntu: already exists',
    );
  });

  test('different images keep their own artifact', async () => {
    setInput(false, false, {
      uploadReport: true,
      image: 'eu.gcr.io/p/payment-adyen:1',
    });
    scan(TEXT);
    await action();
    authenticateDocker.mockResolvedValueOnce(0);
    setInput(false, false, {
      uploadReport: true,
      image: 'eu.gcr.io/p/payment-nets:1',
    });
    scan(TEXT);
    await action();
    expect(deleteArtifact.mock.calls.map((c) => c[0])).toEqual([
      'trivy-report-payment-adyen',
      'trivy-report-payment-nets',
    ]);
    expect(uploadArtifact.mock.calls.map((c) => c[0])).toEqual([
      'trivy-report-payment-adyen',
      'trivy-report-payment-nets',
    ]);
  });

  test('a repeated scan of the same image replaces its own report', async () => {
    for (const tag of ['1', '2']) {
      authenticateDocker.mockResolvedValueOnce(0);
      setInput(false, false, {
        uploadReport: true,
        image: `host:5000/app:${tag}`,
      });
      scan(TEXT);
      await action();
    }
    expect(deleteArtifact.mock.calls.map((c) => c[0])).toEqual([
      'trivy-report-app',
      'trivy-report-app',
    ]);
    expect(uploadArtifact.mock.calls.map((c) => c[0])).toEqual([
      'trivy-report-app',
      'trivy-report-app',
    ]);
  });

  test('report-name has no effect when upload-report is false', async () => {
    setInput(false, false, { reportName: 'custom' });
    scan(TEXT);
    await action();
    expect(deleteArtifact).not.toHaveBeenCalled();
    expect(uploadArtifact).not.toHaveBeenCalled();
  });

  test('report-name overrides the artifact name', async () => {
    setInput(false, false, { uploadReport: true, reportName: 'my:report' });
    scan(TEXT);
    await action();
    expect(deleteArtifact).toHaveBeenCalledWith('my-report');
    expect(uploadArtifact.mock.calls[0][0]).toBe('my-report');
  });

  test('findings are logged before the fail-on-vulnerabilities error', async () => {
    setInput(true, false, { logFindings: true, uploadReport: true });
    scan(TEXT, false);
    await expect(action()).rejects.toThrow('Vulnerabilities with CVSS');
    expect(core.startGroup).toHaveBeenCalledWith('Trivy findings');
    expect(uploadArtifact).toHaveBeenCalled();
  });
});

describe('reportArtifactName', () => {
  test.each([
    [
      'eu.gcr.io/proj/payment-adyen:1.2.3',
      undefined,
      'trivy-report-payment-adyen',
    ],
    ['eu.gcr.io/proj/app@sha256:abc', undefined, 'trivy-report-app'],
    ['host:5000/app@sha256:abc', undefined, 'trivy-report-app'],
    ['host:5000/app:1.2', undefined, 'trivy-report-app'],
    ['host:5000/app', undefined, 'trivy-report-app'],
    ['host:5000/app:1.2@sha256:abc', undefined, 'trivy-report-app'],
    ['app:1.2', undefined, 'trivy-report-app'],
    // Different report-name values that collide after sanitising share one artifact (documented limitation).
    ['x', 'a:b', 'a-b'],
    ['x', 'a-b', 'a-b'],
    ['name:tag@sha256:abc', undefined, 'trivy-report-name'],
    ['ubuntu', undefined, 'trivy-report-ubuntu'],
    ['gcr.io/p/MyApp:1', undefined, 'trivy-report-MyApp'],
    [
      'gcr.io/p/a"b<c>d|e*f?g\\h\ti:1',
      undefined,
      'trivy-report-a-b-c-d-e-f-g-h-i',
    ],
    ['gcr.io/p/app:1', 'custom', 'custom'],
    ['gcr.io/p/app:1', ' custom:name ', 'custom-name'],
    ['gcr.io/p/app:1', 'a/b\r\nc', 'a-b--c'],
    ['gcr.io/p/app:1', '', 'trivy-report-app'],
    ['gcr.io/p/app:1', '   ', 'trivy-report-app'],
    ['gcr.io/p/:1', undefined, 'trivy-report-image'],
    ['gcr.io/p/app:1', '///', 'trivy-report-image'],
  ])('%s with report-name %j gives %s', (image, reportName, expected) => {
    expect(reportArtifactName(image, reportName)).toBe(expected);
  });

  test('a very long name is kept as is', () => {
    const long = 'a'.repeat(300);
    expect(reportArtifactName(`r/${long}:1`)).toBe(`trivy-report-${long}`);
  });
});
