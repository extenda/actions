import * as core from '@actions/core';

import getRevisions from '../cloudrun/get-revisions.js';
import {
  getOtherActiveRevisions,
  getTrafficSplit,
  shiftTrafficToRevision,
  waitForFullTraffic,
  waitForInactive,
} from './canary-revisions.js';
import { cancelAutomaticCanary } from './send-request.js';

const serving = (traffic) => traffic.filter((t) => t.percent > 0);

const percentOf = (traffic, revision) =>
  traffic.find((t) => t.revisionName === revision)?.percent ?? 0;

const assertAtMostTwoServing = (service, traffic) => {
  const live = serving(traffic);
  if (live.length > 2) {
    throw new Error(
      `Cannot determine the stable revision for ${service}: ${live.length} revisions serve traffic (${live
        .map((t) => `${t.revisionName}=${t.percent}%`)
        .join(', ')}). Resolve the traffic split manually`,
    );
  }
};

/**
 * The record is usable when its stable revision serves traffic and no other
 * revision than its canary serves traffic.
 */
const recordMatchesTraffic = (record, traffic) => {
  if (
    !record.previous_revision ||
    percentOf(traffic, record.previous_revision) <= 0
  ) {
    return false;
  }
  return serving(traffic).every(
    (t) =>
      t.revisionName === record.previous_revision ||
      t.revisionName === record.revision,
  );
};

/**
 * Fallback when the database record cannot be used and no revision serves
 * 100%: the oldest revision that still serves traffic is stable.
 */
const oldestServingFallback = async (service, project, region, traffic) => {
  const live = serving(traffic);
  if (live.length === 0) {
    throw new Error(
      `Cannot determine the stable revision for ${service}: no revision serves traffic`,
    );
  }
  assertAtMostTwoServing(service, traffic);
  if (live.length === 1) {
    return live[0].revisionName;
  }
  const revisions = await getRevisions(service, project, region);
  const dated = live.map((t) => {
    const rev = revisions.find((r) => r.name === t.revisionName);
    // A missing or unparsable timestamp gives NaN, which is not > 0.
    const time = Date.parse(rev?.creationTimestamp ?? '');
    if (time > 0) {
      return { name: t.revisionName, time };
    }
    throw new Error(
      `Cannot determine the stable revision for ${service}: no creation time for ${t.revisionName}`,
    );
  });
  dated.sort((a, b) => a.time - b.time);
  return dated[0].name;
};

const createdAt = (rev) => Date.parse(rev?.creationTimestamp ?? '');

/**
 * With one revision at 100%, another Active revision is either a canary that
 * has not taken its first step (created after the 100% revision) or a former
 * stable revision that is retiring after a finished canary (created before
 * it). Returns the retiring revisions when every other Active revision is
 * older than the 100% revision, otherwise null. A missing or unparsable
 * creation time counts as a canary, so the cancel is never skipped by mistake.
 */
const findRetiring = async (service, project, region, traffic) => {
  const full = traffic.find((t) => t.percent === 100);
  if (!full) {
    return null;
  }
  const revisions = await getRevisions(service, project, region);
  const fullTime = createdAt(
    revisions.find((r) => r.name === full.revisionName),
  );
  const others = revisions.filter(
    (r) => r.active && r.name !== full.revisionName,
  );
  // NaN compares false, so an unknown time is never older.
  const older = (r) => createdAt(r) < fullTime;
  if (others.length === 0 || !others.every(older)) {
    return null;
  }
  return { stable: full.revisionName, retiring: others.map((r) => r.name) };
};

/**
 * Route all traffic to the stable revision when any other revision is still
 * in the traffic configuration, also at 0%, and wait until it serves 100%.
 */
const detachOthers = async (service, project, region, traffic, stable) => {
  const referenced = traffic
    .map((t) => t.revisionName)
    .filter((r) => r !== stable);
  if (referenced.length > 0) {
    // Also drops 0% targets without a tag, such as latestRevision.
    await shiftTrafficToRevision(service, project, region, stable);
    await waitForFullTraffic(service, project, region, stable);
  }
  return referenced;
};

/**
 * A canary is in progress and a new deploy starts. Cancel the canary in the
 * platform API first, then route all traffic to the stable revision, wait for
 * it and wait until no other revision is Active. Returns the stable revision.
 *
 * This also covers a canary that has not taken its first step: the stable
 * revision serves 100% and the canary is Active at 0% through the
 * latestRevision target. An Active revision older than the revision at 100%
 * is a former stable revision retiring after a finished canary: nothing is
 * cancelled, the action only waits until it is no longer Active.
 *
 * The canary revision is not deleted. Cloud Run refuses to delete the latest
 * created revision, and cleanRevisions removes inactive revisions on later
 * deploys.
 *
 * The stable and canary revisions come from the cancelled record. The record
 * is stale when its stable revision no longer serves traffic, and then the
 * revision serving 100% or the oldest serving revision is used instead.
 */
const supersedeCanary = async ({
  service,
  project,
  region = 'europe-west1',
  supersededBy,
}) => {
  // Read the traffic first: a former stable revision that is retiring next to
  // the revision at 100% is not a canary, and nothing is cancelled for it.
  const before = await getTrafficSplit(service, project, region);
  assertAtMostTwoServing(service, before);
  const retire = await findRetiring(service, project, region, before);
  if (retire) {
    const { stable, retiring } = retire;
    core.info(
      `No canary in progress: waiting for revision ${retiring.join(', ')} to retire, revision ${stable} serves 100% traffic`,
    );
    await detachOthers(service, project, region, before, stable);
    await waitForInactive(
      service,
      project,
      region,
      retiring,
      stable,
      'Retiring',
    );
    return stable;
  }

  const cancelled = await cancelAutomaticCanary(
    service,
    project,
    region,
    supersededBy,
  );
  const traffic = await getTrafficSplit(service, project, region);
  assertAtMostTwoServing(service, traffic);

  let stable;
  if (cancelled !== null && recordMatchesTraffic(cancelled, traffic)) {
    stable = cancelled.previous_revision;
  } else {
    if (cancelled === null) {
      core.info('No automatic canary in progress to cancel');
    } else {
      core.warning(
        `Canary record does not match the live traffic (stable revision ${cancelled.previous_revision ?? '(none)'}, canary revision ${cancelled.revision ?? '(none)'}), using the revision that serves traffic`,
      );
    }
    const full = traffic.find((t) => t.percent === 100);
    stable = full
      ? full.revisionName
      : await oldestServingFallback(service, project, region, traffic);
  }

  // Every other revision in the traffic split (also at 0%, for example the
  // latestRevision target) or still Active is part of the cancelled canary.
  const referenced = traffic
    .map((t) => t.revisionName)
    .filter((r) => r !== stable);
  const active = await getOtherActiveRevisions(
    service,
    project,
    region,
    stable,
  );
  const canaries = [...new Set([...referenced, ...active])];

  if (canaries.length === 0) {
    core.info(
      `Revision ${stable} already serves 100% traffic, nothing to supersede`,
    );
    return stable;
  }

  core.warning(
    `New deploy supersedes the canary in progress: cancelling ${canaries.join(', ')}, keeping stable revision ${stable}`,
  );

  await detachOthers(service, project, region, traffic, stable);
  await waitForInactive(service, project, region, canaries, stable);
  return stable;
};

export default supersedeCanary;
