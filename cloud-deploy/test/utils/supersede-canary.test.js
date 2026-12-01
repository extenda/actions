import * as core from '@actions/core';
import axios from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import execGcloud from '../../src/utils/gcloud-output.js';
import getToken from '../../src/utils/identity-token.js';
import { setRetryDelay } from '../../src/utils/retry-until.js';
import supersedeCanary from '../../src/utils/supersede-canary.js';

// Only the exec and axios layers are mocked. The helpers, send-request and
// retry-until are real, driven by a fake Cloud Run and a fake platform API.
vi.mock('@actions/core');
vi.mock('axios');
vi.mock('google-auth-library');
vi.mock('../../src/utils/identity-token.js');
vi.mock('../../src/utils/gcloud-output.js');

const args = {
  service: 'svc',
  project: 'proj',
  region: 'europe-west1',
  supersededBy: 'abc1234',
};

let calls;
let run;

const condition = (active) => [
  { type: 'Active', status: active ? 'True' : 'False' },
];

/**
 * Build a fake Cloud Run that behaves like the real one where it matters:
 *
 * - `traffic` maps revision to percent in spec.traffic and status.traffic.
 *   `latestTarget` adds the `latestRevision: true` 0% target that the deploy
 *   manifest writes, resolved to the latest created revision.
 *   `latestOmitsPercent` drops the `percent` key from that entry, as real
 *   Cloud Run does.
 * - `revisions` is the list of [name, creationTimestamp]. The last one is the
 *   latest created revision, unless `latestCreated` says otherwise.
 * - A revision is Active while a traffic target references it, and for
 *   `retirePolls` revision list calls after it leaves traffic.
 * - update-traffic --to-revisions=X=100 drops every other untagged target,
 *   including the latestRevision 0% target, like gcloud does.
 * - Deleting the latest created revision fails with Cloud Run's real
 *   FAILED_PRECONDITION message, and deleting an Active revision fails.
 */
const world = ({
  traffic,
  revisions,
  latestTarget = false,
  latestOmitsPercent = false,
  latestCreated = revisions[revisions.length - 1][0],
  retirePolls = 2,
  extraStatusTraffic = [],
}) => {
  const state = {
    traffic: { ...traffic },
    latestTarget,
    latestCreated,
    revisions: [...revisions],
    retireIn: {},
  };
  const referenced = (name) =>
    name in state.traffic ||
    (state.latestTarget && name === state.latestCreated);
  const isActive = (name) => referenced(name) || state.retireIn[name] > 0;

  execGcloud.mockImplementation(async (a) => {
    const cmd = a.slice(0, 3).join(' ');
    calls.push(cmd);
    if (cmd === 'run services list') {
      const entries = Object.entries(state.traffic).map(([r, percent]) => ({
        revisionName: r,
        percent,
      }));
      if (state.latestTarget) {
        // Real Cloud Run resolves revisionName on the latestRevision entry
        // and omits percent when it is 0.
        entries.push({
          revisionName: state.latestCreated,
          ...(latestOmitsPercent ? {} : { percent: 0 }),
          latestRevision: true,
        });
      }
      return JSON.stringify([
        {
          metadata: { name: 'svc' },
          status: { traffic: [...entries, ...extraStatusTraffic] },
        },
      ]);
    }
    if (cmd === 'run services update-traffic') {
      const target = a.find((x) => x.startsWith('--to-revisions=')).slice(15);
      const [name, percent] = target.split('=');
      const before = state.revisions.map(([n]) => n).filter(referenced);
      state.traffic = { [name]: Number(percent) };
      state.latestTarget = false;
      before
        .filter((n) => !referenced(n))
        .forEach((n) => {
          state.retireIn[n] = retirePolls;
        });
      return '';
    }
    if (cmd === 'run revisions list') {
      const out = JSON.stringify(
        state.revisions.map(([name, creationTimestamp]) => ({
          metadata: { name, creationTimestamp },
          status: { conditions: condition(isActive(name)) },
        })),
      );
      Object.keys(state.retireIn).forEach((n) => {
        state.retireIn[n] -= 1;
      });
      return out;
    }
    if (cmd === 'run revisions delete') {
      const name = a[3];
      if (name === state.latestCreated) {
        throw new Error(
          `ERROR: (gcloud.run.revisions.delete) FAILED_PRECONDITION: The latest created Revision "${name}" cannot be directly deleted.`,
        );
      }
      if (isActive(name)) {
        throw new Error(
          `ERROR: (gcloud.run.revisions.delete) FAILED_PRECONDITION: Revision "${name}" is active.`,
        );
      }
      state.revisions = state.revisions.filter(([n]) => n !== name);
      return '';
    }
    throw new Error(`unexpected gcloud call ${cmd}`);
  });
  state.isActive = isActive;
  return state;
};

const apiCancels = (outcome) => {
  axios.post.mockImplementation(async () => {
    calls.push('api cancel');
    if (outcome.reject) {
      throw outcome.reject;
    }
    return { status: 200, data: outcome.data };
  });
};

const noCanary = {
  reject: {
    response: { status: 404, data: { code: 'NO_CANARY_IN_PROGRESS' } },
  },
};

const record = {
  data: {
    revision: 'svc-2',
    previous_revision: 'svc-1',
    status: 'cancelled',
  },
};

/**
 * The waits poll every 5 seconds, so drive the fake clock until the flow
 * settles and return the original promise.
 */
const settle = async (promise) => {
  let done = false;
  promise.then(
    () => {
      done = true;
    },
    () => {
      done = true;
    },
  );
  while (!done) {
    await vi.advanceTimersByTimeAsync(5000);
  }
  return promise;
};

const T1 = '2026-01-01T00:00:00Z';
const T2 = '2026-01-02T00:00:00Z';
const T3 = '2026-01-03T00:00:00Z';

const twoRevisions = [
  ['svc-1', T1],
  ['svc-2', T2],
];

describe('supersedeCanary (end to end with fake gcloud and API)', () => {
  beforeEach(() => {
    calls = [];
    vi.useFakeTimers();
    run = () => settle(supersedeCanary(args));
    setRetryDelay(1, 1000);
    getToken.mockResolvedValue('token');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it('75/25 with the record: cancels, rolls back, waits until the canary is inactive and keeps it', async () => {
    const state = world({
      traffic: { 'svc-1': 75, 'svc-2': 25 },
      revisions: twoRevisions,
    });
    apiCancels(record);

    expect(await run()).toBe('svc-1');

    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(state.isActive('svc-2')).toBe(false);
    // The canary is kept: it is the latest created revision, which Cloud Run
    // refuses to delete. cleanRevisions removes it on a later deploy.
    expect(state.revisions.map(([n]) => n)).toEqual(['svc-1', 'svc-2']);
    expect(calls).not.toContain('run revisions delete');
    expect(axios.post).toHaveBeenCalledWith(
      '/canary/automatic/svc/cancel',
      {
        project: 'proj',
        region: 'europe-west1',
        reason: 'superseded',
        supersededBy: 'abc1234',
      },
      expect.anything(),
    );
    // Cancel before any traffic change, then wait on the revision list.
    expect(calls[0]).toBe('run services list');
    expect(calls.indexOf('api cancel')).toBe(1);
    expect(calls.indexOf('api cancel')).toBeLessThan(
      calls.indexOf('run services update-traffic'),
    );
    expect(calls.lastIndexOf('run revisions list')).toBeGreaterThan(
      calls.indexOf('run services update-traffic'),
    );
    expect(core.warning).toHaveBeenCalledWith(
      'New deploy supersedes the canary in progress: cancelling svc-2, keeping stable revision svc-1',
    );
  });

  it('latestRevision entry without a percent key (real Cloud Run shape): still rolls back, waits, no timeout and no delete', async () => {
    const state = world({
      traffic: { 'svc-1': 100 },
      latestTarget: true,
      latestOmitsPercent: true,
      revisions: twoRevisions,
    });
    apiCancels(record);

    expect(await run()).toBe('svc-1');

    expect(execGcloud).toHaveBeenCalledWith(
      expect.arrayContaining(['--to-revisions=svc-1=100']),
      'gcloud',
      true,
      true,
    );
    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(state.latestTarget).toBe(false);
    expect(state.isActive('svc-2')).toBe(false);
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(calls).toContain('api cancel');
    expect(calls).toContain('run services update-traffic');
    expect(calls).not.toContain('run revisions delete');
    expect(core.warning).toHaveBeenCalledWith(
      expect.stringContaining(
        'cancelling svc-2, keeping stable revision svc-1',
      ),
    );
  });

  it('stable at 100% and the canary Active at 0% (before its first step): rolls back and waits', async () => {
    const state = world({
      traffic: { 'svc-1': 100 },
      latestTarget: true,
      revisions: twoRevisions,
    });
    apiCancels(record);

    expect(await run()).toBe('svc-1');

    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(state.latestTarget).toBe(false);
    expect(state.isActive('svc-2')).toBe(false);
    // svc-2 is newer than the revision at 100%: an unstarted canary.
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(calls).toContain('run services update-traffic');
    expect(calls).not.toContain('run revisions delete');
    expect(core.warning).toHaveBeenCalledWith(
      expect.stringContaining(
        'cancelling svc-2, keeping stable revision svc-1',
      ),
    );
  });

  it('stable at 100% and the canary Active at 0% with no record (coded 404): rolls back and waits', async () => {
    const state = world({
      traffic: { 'svc-1': 100 },
      latestTarget: true,
      revisions: twoRevisions,
    });
    apiCancels(noCanary);

    expect(await run()).toBe('svc-1');

    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(state.latestTarget).toBe(false);
    expect(state.isActive('svc-2')).toBe(false);
    expect(calls).not.toContain('run revisions delete');
  });

  it('a newer revision out of traffic but still Active counts as a canary: cancels and waits', async () => {
    const state = world({
      traffic: { 'svc-1': 100 },
      revisions: twoRevisions,
    });
    state.retireIn['svc-2'] = 2;
    apiCancels(noCanary);

    expect(await run()).toBe('svc-1');

    expect(state.isActive('svc-2')).toBe(false);
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(calls).not.toContain('run services update-traffic');
    expect(calls).not.toContain('run revisions delete');
  });

  it('an older revision retiring after a finished canary: no cancel, only waits', async () => {
    const state = world({
      traffic: { 'svc-2': 100 },
      revisions: twoRevisions,
    });
    state.retireIn['svc-1'] = 2;
    apiCancels(noCanary);

    expect(await run()).toBe('svc-2');

    expect(state.isActive('svc-1')).toBe(false);
    expect(axios.post).not.toHaveBeenCalled();
    expect(calls).not.toContain('api cancel');
    expect(calls).not.toContain('run services update-traffic');
    expect(core.info).toHaveBeenCalledWith(
      'No canary in progress: waiting for revision svc-1 to retire, revision svc-2 serves 100% traffic',
    );
    expect(core.warning).not.toHaveBeenCalled();
  });

  it('an older revision with an unknown creation time counts as a canary', async () => {
    const state = world({
      traffic: { 'svc-2': 100 },
      revisions: [
        ['svc-1', 'not-a-date'],
        ['svc-2', T2],
      ],
    });
    state.retireIn['svc-1'] = 2;
    apiCancels(noCanary);

    expect(await run()).toBe('svc-2');
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(state.isActive('svc-1')).toBe(false);
  });

  it('fails after 180s when the canary stays active, and says traffic is safe', async () => {
    const state = world({
      traffic: { 'svc-1': 75, 'svc-2': 25 },
      revisions: twoRevisions,
      retirePolls: Infinity,
    });
    apiCancels(record);

    await expect(run()).rejects.toThrow(
      /^Canary revision svc-2 is still active after 180s\. Traffic is safe on stable revision svc-1\. Re-run the deploy$/,
    );
    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(calls).not.toContain('run revisions delete');
  });

  it('fails after 180s with the real split when traffic moved back to the canary', async () => {
    const state = world({
      traffic: { 'svc-1': 75, 'svc-2': 25 },
      revisions: twoRevisions,
    });
    apiCancels(record);
    // A canary step already in flight lands after the rollback.
    const base = execGcloud.getMockImplementation();
    execGcloud.mockImplementation(async (a) => {
      if (
        a.slice(0, 3).join(' ') === 'run revisions list' &&
        calls.includes('run services update-traffic')
      ) {
        state.traffic = { 'svc-1': 90, 'svc-2': 10 };
      }
      return base(a);
    });

    const err = await run().catch((e) => e);
    expect(err.message).toBe(
      'Canary revision svc-2 is still active after 180s. Traffic is not on stable revision svc-1 alone: svc-1=90%, svc-2=10%. Re-run the deploy',
    );
  });

  it('nothing to supersede when only the stable revision is referenced and active', async () => {
    const state = world({
      traffic: { 'svc-1': 100 },
      revisions: twoRevisions,
    });
    apiCancels(noCanary);

    expect(await run()).toBe('svc-1');
    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(calls).not.toContain('run services update-traffic');
    expect(core.warning).not.toHaveBeenCalled();
  });

  it('stale record (stable at 0%): falls back to the oldest serving revision', async () => {
    const state = world({
      traffic: { 'svc-0': 0, 'svc-1': 50, 'svc-2': 50 },
      revisions: [
        ['svc-0', T1],
        ['svc-1', T2],
        ['svc-2', T3],
      ],
    });
    apiCancels({
      data: {
        revision: 'svc-2',
        previous_revision: 'svc-0',
        status: 'cancelled',
      },
    });

    expect(await run()).toBe('svc-1');
    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(state.isActive('svc-0')).toBe(false);
    expect(state.isActive('svc-2')).toBe(false);
    expect(calls).not.toContain('run revisions delete');
    expect(core.warning).toHaveBeenCalledWith(
      expect.stringContaining('does not match the live traffic'),
    );
  });

  it('valid record plus a third serving revision: fails without touching traffic', async () => {
    const state = world({
      traffic: { 'svc-1': 60, 'svc-2': 20, 'svc-3': 20 },
      revisions: [
        ['svc-1', T1],
        ['svc-2', T2],
        ['svc-3', T3],
      ],
    });
    apiCancels(record);

    await expect(run()).rejects.toThrow('3 revisions serve traffic');
    expect(state.traffic).toEqual({ 'svc-1': 60, 'svc-2': 20, 'svc-3': 20 });
    expect(calls).not.toContain('run services update-traffic');
  });

  it('record canary at 0% while another unnamed revision serves: stale, uses the fallback', async () => {
    const state = world({
      traffic: { 'svc-1': 50, 'svc-2': 0, 'svc-3': 50 },
      revisions: [
        ['svc-1', T1],
        ['svc-2', T2],
        ['svc-3', T3],
      ],
    });
    apiCancels(record);

    expect(await run()).toBe('svc-1');
    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(state.isActive('svc-2')).toBe(false);
    expect(state.isActive('svc-3')).toBe(false);
    expect(core.warning).toHaveBeenCalledWith(
      expect.stringContaining('does not match the live traffic'),
    );
  });

  it('50/50 with no record: the oldest serving revision is stable', async () => {
    const state = world({
      traffic: { 'svc-2': 50, 'svc-1': 50 },
      revisions: [
        ['svc-2', T2],
        ['svc-1', T1],
      ],
      latestCreated: 'svc-2',
    });
    apiCancels(noCanary);

    expect(await run()).toBe('svc-1');
    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(state.isActive('svc-2')).toBe(false);
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['unparsable', 'not-a-date'],
  ])(
    'fails without touching traffic when a creation time is %s',
    async (_n, bad) => {
      const state = world({
        traffic: { 'svc-1': 50, 'svc-2': 50 },
        revisions: [
          ['svc-1', T1],
          ['svc-2', bad],
        ],
      });
      apiCancels(noCanary);

      await expect(run()).rejects.toThrow('no creation time for svc-2');
      expect(state.traffic).toEqual({ 'svc-1': 50, 'svc-2': 50 });
      expect(calls).not.toContain('run services update-traffic');
    },
  );

  it('fails without touching traffic when 3 revisions serve traffic', async () => {
    const state = world({
      traffic: { 'svc-1': 40, 'svc-2': 30, 'svc-3': 30 },
      revisions: [
        ['svc-1', T1],
        ['svc-2', T2],
        ['svc-3', T3],
      ],
    });
    apiCancels(noCanary);

    await expect(run()).rejects.toThrow('3 revisions serve traffic');
    expect(state.traffic).toEqual({ 'svc-1': 40, 'svc-2': 30, 'svc-3': 30 });
    expect(calls).not.toContain('run services update-traffic');
  });

  it('fails without touching traffic on a nameless target with traffic', async () => {
    const state = world({
      traffic: { 'svc-1': 90 },
      revisions: twoRevisions,
      extraStatusTraffic: [{ percent: 10, latestRevision: true }],
    });
    apiCancels(record);

    await expect(run()).rejects.toThrow('target without a revision name');
    expect(state.traffic).toEqual({ 'svc-1': 90 });
    expect(calls).not.toContain('run services update-traffic');
  });

  it('canary promoted with the old stable still at 0%: no cancel, drops the 0% target and waits', async () => {
    const state = world({
      traffic: { 'svc-2': 100, 'svc-1': 0 },
      revisions: twoRevisions,
    });
    apiCancels(noCanary);

    expect(await run()).toBe('svc-2');
    expect(state.traffic).toEqual({ 'svc-2': 100 });
    expect(state.isActive('svc-1')).toBe(false);
    expect(axios.post).not.toHaveBeenCalled();
    expect(calls).not.toContain('run revisions delete');
  });

  it('cancel 404 while still split (re-run): rolls back with the fallback', async () => {
    const state = world({
      traffic: { 'svc-1': 80, 'svc-2': 20 },
      revisions: twoRevisions,
    });
    apiCancels(noCanary);

    expect(await run()).toBe('svc-1');
    expect(state.traffic).toEqual({ 'svc-1': 100 });
    expect(state.isActive('svc-2')).toBe(false);
  });

  it('a 404 without the code fails the deploy and changes nothing', async () => {
    const state = world({
      traffic: { 'svc-1': 80, 'svc-2': 20 },
      revisions: twoRevisions,
    });
    apiCancels({
      reject: { response: { status: 404, data: { message: 'Not Found' } } },
    });

    await expect(run()).rejects.toThrow('cancel endpoint not available');
    expect(state.traffic).toEqual({ 'svc-1': 80, 'svc-2': 20 });
    expect(calls).toEqual(['run services list', 'api cancel']);
  });

  it('a cancel failure aborts before any traffic change', async () => {
    world({
      traffic: { 'svc-1': 80, 'svc-2': 20 },
      revisions: twoRevisions,
    });
    apiCancels({ reject: new Error('500') });

    await expect(run()).rejects.toThrow('Failed to cancel automatic canary');
    expect(calls).toEqual(['run services list', 'api cancel']);
  });
});
