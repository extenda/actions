import fs from 'node:fs';

import { DefaultArtifactClient } from '@actions/artifact';
import * as core from '@actions/core';

import { withGcloud } from '../../setup-gcloud/src/index.js';
import notifySlack from '../../slack-notify/src/slack-notify.js';
import authenticateDocker from './docker-auth.js';
import setupTrivy from './setup-trivy.js';
import { writeTrivyJobSummary } from './trivy-report.js';
import trivyScan from './trivy-scan.js';
import uploadSbom from './upload-sbom.js';

const DEFAULT_ATTESTATION_KEY_URI =
  'gcpkms://projects/platform-prod-2481/locations/europe-west1/keyRings/sbom-keyring/cryptoKeys/sbom-attestor-key/cryptoKeyVersions/1';

const REPORT_ARTIFACT_PREFIX = 'trivy-report-';
const REPORT_FALLBACK_NAME = 'trivy-report-image';
const REPORT_RETENTION_DAYS = 7;

/**
 * Print the compact text report to the job log in a collapsed group so it can be read through the API.
 */
const logFindingsToJobLog = (scanResult) => {
  const textPath = scanResult.report?.text;
  const text =
    textPath && fs.existsSync(textPath)
      ? fs.readFileSync(textPath, 'utf8')
      : '';
  if (!text || text.includes('No vulnerabilities found')) {
    core.info('Trivy found no vulnerabilities.');
    return;
  }
  core.startGroup('Trivy findings');
  core.info(text);
  core.endGroup();
};

/**
 * Derive the artifact name of the JSON report. A `reportName` is used as the full name, otherwise the name is
 * `trivy-report-<image name>`, where the image name is the last path segment without tag and digest.
 * Characters not allowed in artifact names are replaced with `-`.
 *
 * @param image - The scanned image reference
 * @param reportName - Optional override for the full artifact name
 * @return {string}
 */
const reportArtifactName = (image, reportName) => {
  const override = (reportName ?? '').trim();
  let name = override;
  if (!override) {
    const segment = String(image ?? '')
      .split('/')
      .pop();
    const imageName = segment.split('@')[0].split(':')[0];
    name = imageName ? `${REPORT_ARTIFACT_PREFIX}${imageName}` : '';
  }
  const safe = name.replaceAll(/["<>:|*?\\/\r\n\t]/g, '-');
  return /^-*$/.test(safe) ? REPORT_FALLBACK_NAME : safe;
};

/**
 * Upload the JSON report as a workflow artifact. Failures are reported as warnings.
 */
const uploadJsonReport = async (scanResult, name) => {
  const jsonPath = scanResult.report?.json;
  if (!jsonPath || !fs.existsSync(jsonPath)) {
    core.warning('Trivy JSON report not found, skipping report upload.');
    return;
  }
  try {
    const client = new DefaultArtifactClient();
    try {
      // Replace a report left by an earlier scan of the same name; other names are never touched.
      await client.deleteArtifact(name);
    } catch {
      core.debug(`No earlier ${name} artifact to replace.`);
    }
    core.info(`Uploading Trivy report artifact ${name}`);
    await client.uploadArtifact(name, [jsonPath], '.', {
      retentionDays: REPORT_RETENTION_DAYS,
    });
  } catch (err) {
    core.warning(
      `Failed to upload Trivy report artifact ${name}: ${err.message}`,
    );
  }
};

/**
 * Scan an image with Trivy and handle the results according to the specified options. This includes uploading
 * SBOM artifacts, sending Slack notifications, and failing the action if vulnerabilities are found.
 *
 * This method can be used from other actions that want to leverage the Trivy scanning functionality without
 * running a separate step in the CI/CD pipeline.
 *
 * @param serviceAccountKey - The Google Cloud service account key with permissions to upload to Artifact Registry and send Slack notifications
 * @param image - The image to scan, either a semantic image or a sha256 digest
 * @param version - The Trivy version to use
 * @param severity - The severity levels to report on, e.g. "CRITICAL,HIGH"
 * @param ignoreUnfixed - Whether to ignore unfixed vulnerabilities
 * @param timeout - The maximum time spent on each trivy invocation, e.g. `5m0s`
 * @param failOnVulnerabilities - Whether to fail the action if any vulnerabilities are found
 * @param scoreThreshold - The CVSS score threshold above which vulnerabilities should be considered critical (default: 9.5)
 * @param notifySlackOnVulnerabilities - Whether to send a Slack notification if vulnerabilities are found
 * @param uploadSbomArtifacts - Whether to upload SBOM artifacts to Artifact Registry
 * @param attestationKeyUri - The KMS key URI to use for signing the SBOM attestations. If omitted, the default binary authz key is used. Pass `null` to upload SBOMs without attestation.
 * @param logFindings - Whether to print the text report to the job log
 * @param uploadReport - Whether to upload the JSON report as the `trivy-report-<image name>` artifact
 * @param reportName - Optional full artifact name for the JSON report, overriding the image-based name
 * @return {Promise<{success: boolean, image: string, summary: {message: string, critical: int, high: int, cvssScore: Number}, sbom: {spdx: string, cdx: string}, report: {json: string, text: string}}>}
 */
const trivy = async (
  serviceAccountKey,
  image,
  {
    version = 'v0.69.3',
    severity,
    ignoreUnfixed,
    timeout,
    failOnVulnerabilities = false,
    notifySlackOnVulnerabilities = false,
    scoreThreshold = 9.5,
    uploadSbomArtifacts = false,
    attestationKeyUri = DEFAULT_ATTESTATION_KEY_URI,
    logFindings = false,
    uploadReport = false,
    reportName = '',
  } = {},
) =>
  withGcloud(serviceAccountKey, async () => {
    await authenticateDocker(image);

    core.startGroup(`Scanning image ${image} with Trivy...`);
    const scanResult = await trivyScan(image, {
      version,
      severity,
      ignoreUnfixed,
      timeout,
      scoreThreshold,
    });
    core.endGroup();

    const summaryUrl = await writeTrivyJobSummary(scanResult);
    if (summaryUrl) {
      core.notice(`Trivy summary is available on the run page: ${summaryUrl}`);
    }

    if (logFindings) {
      logFindingsToJobLog(scanResult);
    }

    if (uploadReport) {
      await uploadJsonReport(scanResult, reportArtifactName(image, reportName));
    }

    if (uploadSbomArtifacts) {
      await uploadSbom(
        image,
        scanResult.sbom,
        typeof attestationKeyUri == 'string' ? attestationKeyUri : undefined,
      );
    }

    if (!scanResult.success) {
      if (notifySlackOnVulnerabilities) {
        core.info('Sending slack notification...');
        await notifySlack(
          serviceAccountKey,
          scanResult.summary.message,
          '',
          scanResult.report.text,
        );
      }

      const vulnerableMessage = `Vulnerabilities with CVSS score >= ${scoreThreshold.toFixed(1)} found in image scan. Check the report for details: ${summaryUrl}`;
      if (failOnVulnerabilities) {
        throw new Error(vulnerableMessage);
      } else {
        core.warning(vulnerableMessage);
      }
    }

    return scanResult;
  });

const action = async () => {
  const image = core.getInput('image', { required: true });
  const serviceAccountKey = core.getInput('service-account-key', {
    required: true,
  });
  const version = core.getInput('trivy-version') || 'v0.69.3';
  const severity = core.getInput('severity');
  const ignoreUnfixed = core.getBooleanInput('ignore-unfixed');
  const timeout = core.getInput('timeout');
  const failOnVulnerabilities = core.getBooleanInput('fail-on-vulnerabilities');
  const notifySlackOnVulnerabilities = core.getBooleanInput(
    'notify-slack-on-vulnerabilities',
  );
  const uploadSbomArtifacts = core.getBooleanInput('upload-sbom');
  const logFindings = core.getBooleanInput('log-findings');
  const uploadReport = core.getBooleanInput('upload-report');
  const attestationKeyUri = core.getInput('sbom-attestation-key-uri');
  const resolvedAttestationKeyUri =
    attestationKeyUri === 'none' ? null : attestationKeyUri || undefined;
  const scoreThreshold = core.getInput('cvss-score-threshold');
  const reportName = core.getInput('report-name');

  await trivy(serviceAccountKey, image, {
    version,
    severity,
    ignoreUnfixed,
    timeout,
    failOnVulnerabilities,
    scoreThreshold:
      scoreThreshold &&
      scoreThreshold.trim() !== '' &&
      Number.isFinite(Number(scoreThreshold))
        ? Number(scoreThreshold)
        : undefined,
    notifySlackOnVulnerabilities,
    uploadSbomArtifacts,
    logFindings,
    uploadReport,
    reportName,
    attestationKeyUri: resolvedAttestationKeyUri,
  });
};

export { authenticateDocker, reportArtifactName, setupTrivy, trivy };

/** Default export used by action entrypoint. */
export default action;
