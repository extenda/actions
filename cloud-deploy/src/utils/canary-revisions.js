import getRevisions from '../cloudrun/get-revisions.js';
import gcloudOutput from './gcloud-output.js';
import { retryUntil } from './retry-until.js';

const TRAFFIC_TIMEOUT_MILLIS = 5 * 60 * 1000;
const RETIRE_TIMEOUT_MILLIS = 3 * 60 * 1000;
const RETIRE_POLL_MILLIS = 5 * 1000;
const TIMED_OUT = 'Timed out waiting for condition';

/**
 * Look up the revision currently serving 100% traffic.
 * @returns {Promise<{firstDeploy: boolean, revision: string|null}>}
 *   firstDeploy is true when the service does not exist or has no traffic
 *   entries. revision is null when no single revision serves 100% traffic,
 *   for example while a canary is in progress.
 * gcloud failures are rethrown so they never look like a first deploy.
 */
const getPreviousRevision = async (
  service,
  projectID,
  region = 'europe-west1',
) => {
  // `list` returns an empty list for a missing service, whereas `describe`
  // fails. skipErrorHandling makes real gcloud errors throw.
  let output;
  try {
    output = await gcloudOutput(
      [
        'run',
        'services',
        'list',
        `--project=${projectID}`,
        `--region=${region}`,
        `--filter=metadata.name~^${service}$`,
        '--format=json(metadata.name,status.traffic)',
      ],
      'gcloud',
      true,
      true,
    );
  } catch (err) {
    throw new Error(
      `Failed to look up service ${service} in project ${projectID}, region ${region}: ${err.message}`,
      { cause: err },
    );
  }
  if (!output?.trim()) {
    throw new Error(
      `Unexpected empty output when looking up service ${service}`,
    );
  }
  const found = JSON.parse(output).find((s) => s.metadata?.name === service);
  const traffic = found?.status?.traffic ?? [];
  if (traffic.length === 0) {
    return { firstDeploy: true, revision: null };
  }
  const serving = traffic.find((t) => t.percent === 100);
  return { firstDeploy: false, revision: serving?.revisionName ?? null };
};

const getNewRevision = async (service, projectID, region = 'europe-west1') => {
  return gcloudOutput([
    'run',
    'revisions',
    'list',
    `--service=${service}`,
    `--project=${projectID}`,
    `--region=${region}`,
    '--sort-by=~creationTimestamp',
    '--limit=1',
    '--format=value(metadata.name)',
  ]);
};

/**
 * Read the traffic split of a service.
 * @returns {Promise<Array<{revisionName: string, percent: number}>>}
 */
const getTrafficSplit = async (service, projectID, region = 'europe-west1') => {
  let output;
  try {
    output = await gcloudOutput(
      [
        'run',
        'services',
        'list',
        `--project=${projectID}`,
        `--region=${region}`,
        `--filter=metadata.name~^${service}$`,
        '--format=json(metadata.name,status.traffic)',
      ],
      'gcloud',
      true,
      true,
    );
  } catch (err) {
    throw new Error(
      `Failed to read traffic for service ${service} in project ${projectID}, region ${region}: ${err.message}`,
      { cause: err },
    );
  }
  if (!output?.trim()) {
    return [];
  }
  const found = JSON.parse(output).find((s) => s.metadata?.name === service);
  const entries = found?.status?.traffic ?? [];
  const unresolved = entries.find((t) => !t.revisionName && t.percent > 0);
  if (unresolved) {
    // Fail closed: a target such as latestRevision that is not resolved to a
    // concrete revision would hide real traffic from the safety checks.
    throw new Error(
      `Service ${service} has ${unresolved.percent}% traffic on a target without a revision name (for example latestRevision), cannot safely change traffic`,
    );
  }
  return entries
    .filter((t) => t.revisionName)
    .map((t) => ({ revisionName: t.revisionName, percent: t.percent ?? 0 }));
};

/**
 * Route 100% of the traffic to one revision.
 */
const shiftTrafficToRevision = async (service, projectID, region, revision) => {
  try {
    await gcloudOutput(
      [
        'run',
        'services',
        'update-traffic',
        service,
        `--project=${projectID}`,
        `--region=${region}`,
        `--to-revisions=${revision}=100`,
      ],
      'gcloud',
      true,
      true,
    );
  } catch (err) {
    throw new Error(
      `Failed to route 100% traffic to ${revision} for service ${service}: ${err.message}`,
      { cause: err },
    );
  }
};

/**
 * Wait until the revision serves 100% of the traffic in status.traffic.
 * Traffic is checked, not the Active condition of the revision.
 */
const waitForFullTraffic = async (
  service,
  projectID,
  region,
  revision,
  timeoutMillis = TRAFFIC_TIMEOUT_MILLIS,
) => {
  try {
    await retryUntil(
      () => getTrafficSplit(service, projectID, region),
      (traffic) =>
        traffic.some((t) => t.revisionName === revision && t.percent === 100),
      timeoutMillis,
    );
  } catch (err) {
    throw new Error(
      `Revision ${revision} did not reach 100% traffic for service ${service}: ${err.message}`,
      { cause: err },
    );
  }
};

/**
 * Names of the revisions other than `revision` whose Active condition is True.
 * Uses the same Active flag as the "2 active revisions" check in
 * build-manifest, so an empty result means that check passes.
 */
const getOtherActiveRevisions = async (service, projectID, region, revision) =>
  (await getRevisions(service, projectID, region))
    .filter((r) => r.active && r.name !== revision)
    .map((r) => r.name);

/**
 * Describe where traffic is after a wait timed out, so the error never claims
 * that traffic is safe when it is not.
 */
const describeTraffic = async (service, projectID, region, stable) => {
  try {
    const traffic = await getTrafficSplit(service, projectID, region);
    if (traffic.some((t) => t.revisionName === stable && t.percent === 100)) {
      return `Traffic is safe on stable revision ${stable}.`;
    }
    const split = traffic
      .filter((t) => t.percent > 0)
      .map((t) => `${t.revisionName}=${t.percent}%`)
      .join(', ');
    return `Traffic is not on stable revision ${stable} alone: ${split || 'no revision serves traffic'}.`;
  } catch (err) {
    return `Could not read the traffic split: ${err.message}.`;
  }
};

/**
 * Wait until none of the given revisions is Active any more. Cloud Run
 * retires a revision some seconds after it leaves the traffic configuration.
 * The revisions are not deleted: the latest created revision cannot be
 * deleted, and cleanRevisions removes inactive revisions on later deploys.
 * `kind` names the revisions in the timeout error, for example Canary.
 */
const waitForInactive = async (
  service,
  projectID,
  region,
  revisions,
  stable,
  kind = 'Canary',
) => {
  if (revisions.length === 0) {
    return;
  }
  let stillActive = revisions;
  try {
    await retryUntil(
      () => getOtherActiveRevisions(service, projectID, region, stable),
      (active) => {
        stillActive = revisions.filter((r) => active.includes(r));
        return stillActive.length === 0;
      },
      RETIRE_TIMEOUT_MILLIS,
      RETIRE_POLL_MILLIS,
    );
  } catch (err) {
    if (err.message !== TIMED_OUT) {
      throw new Error(
        `Failed to check whether ${revisions.join(', ')} of service ${service} retired: ${err.message}`,
        { cause: err },
      );
    }
    const label =
      stillActive.length === 1
        ? `${kind} revision ${stillActive[0]} is`
        : `${kind} revisions ${stillActive.join(', ')} are`;
    const traffic = await describeTraffic(service, projectID, region, stable);
    throw new Error(
      `${label} still active after ${RETIRE_TIMEOUT_MILLIS / 1000}s. ${traffic} Re-run the deploy`,
      { cause: err },
    );
  }
};

export {
  getNewRevision,
  getOtherActiveRevisions,
  getPreviousRevision,
  getTrafficSplit,
  shiftTrafficToRevision,
  waitForFullTraffic,
  waitForInactive,
};
