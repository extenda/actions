import { afterEach, describe, expect, it, vi } from 'vitest';

import getRevisions from '../../src/cloudrun/get-revisions.js';
import {
  getNewRevision,
  getOtherActiveRevisions,
  getPreviousRevision,
  getTrafficSplit,
  shiftTrafficToRevision,
  waitForFullTraffic,
  waitForInactive,
} from '../../src/utils/canary-revisions.js';
import gcloudOutput from '../../src/utils/gcloud-output.js';
import { retryUntil } from '../../src/utils/retry-until.js';

vi.mock('../../src/utils/gcloud-output.js');
vi.mock('../../src/cloudrun/get-revisions.js');
vi.mock('../../src/utils/retry-until.js');

describe('canary-revisions', () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('getPreviousRevision', () => {
    it('returns the revision name that has 100% traffic', async () => {
      gcloudOutput.mockResolvedValue(
        JSON.stringify([
          {
            metadata: { name: 'my-service' },
            status: {
              traffic: [
                { revisionName: 'my-service-00001-abc', percent: 100 },
                { revisionName: 'my-service-00002-xyz', percent: 0 },
              ],
            },
          },
        ]),
      );

      const result = await getPreviousRevision('my-service', 'my-project');

      expect(result).toEqual({
        firstDeploy: false,
        revision: 'my-service-00001-abc',
      });
      expect(gcloudOutput).toHaveBeenCalledWith(
        [
          'run',
          'services',
          'list',
          '--project=my-project',
          '--region=europe-west1',
          '--filter=metadata.name~^my-service$',
          '--format=json(metadata.name,status.traffic)',
        ],
        'gcloud',
        true,
        true,
      );
    });

    it('is not a first deploy when traffic is split', async () => {
      gcloudOutput.mockResolvedValue(
        JSON.stringify([
          {
            metadata: { name: 'my-service' },
            status: {
              traffic: [
                { revisionName: 'my-service-00001-abc', percent: 90 },
                { revisionName: 'my-service-00002-xyz', percent: 10 },
              ],
            },
          },
        ]),
      );

      expect(await getPreviousRevision('my-service', 'my-project')).toEqual({
        firstDeploy: false,
        revision: null,
      });
    });

    it('is a first deploy when the service does not exist', async () => {
      gcloudOutput.mockResolvedValue('[]');

      expect(await getPreviousRevision('my-service', 'my-project')).toEqual({
        firstDeploy: true,
        revision: null,
      });
    });

    it('does not match a service with a longer name', async () => {
      gcloudOutput.mockResolvedValue(
        JSON.stringify([
          {
            metadata: { name: 'my-service-worker' },
            status: {
              traffic: [{ revisionName: 'worker-00001', percent: 100 }],
            },
          },
        ]),
      );

      expect(await getPreviousRevision('my-service', 'my-project')).toEqual({
        firstDeploy: true,
        revision: null,
      });
    });

    it('is a first deploy when the service has no traffic status', async () => {
      gcloudOutput.mockResolvedValue(
        JSON.stringify([{ metadata: { name: 'my-service' }, status: {} }]),
      );

      expect(await getPreviousRevision('my-service', 'my-project')).toEqual({
        firstDeploy: true,
        revision: null,
      });
    });

    it('throws when the output is empty', async () => {
      gcloudOutput.mockResolvedValue('');

      await expect(
        getPreviousRevision('my-service', 'my-project'),
      ).rejects.toThrow('empty output');
    });

    it('throws when gcloud fails', async () => {
      gcloudOutput.mockRejectedValue(new Error('gcloud failed'));

      await expect(
        getPreviousRevision('my-service', 'my-project'),
      ).rejects.toThrow(
        'Failed to look up service my-service in project my-project, region europe-west1: gcloud failed',
      );
    });

    it('accepts a custom region', async () => {
      gcloudOutput.mockResolvedValue(
        JSON.stringify([
          {
            metadata: { name: 'my-service' },
            status: {
              traffic: [{ revisionName: 'my-service-00001-abc', percent: 100 }],
            },
          },
        ]),
      );

      await getPreviousRevision('my-service', 'my-project', 'us-central1');

      expect(gcloudOutput).toHaveBeenCalledWith(
        expect.arrayContaining(['--region=us-central1']),
        'gcloud',
        true,
        true,
      );
    });
  });

  describe('getNewRevision', () => {
    it('returns the latest revision name', async () => {
      gcloudOutput.mockResolvedValue('my-service-00003-new');

      const result = await getNewRevision('my-service', 'my-project');

      expect(result).toBe('my-service-00003-new');
      expect(gcloudOutput).toHaveBeenCalledWith([
        'run',
        'revisions',
        'list',
        '--service=my-service',
        '--project=my-project',
        '--region=europe-west1',
        '--sort-by=~creationTimestamp',
        '--limit=1',
        '--format=value(metadata.name)',
      ]);
    });

    it('accepts a custom region', async () => {
      gcloudOutput.mockResolvedValue('my-service-00003-new');

      await getNewRevision('my-service', 'my-project', 'us-central1');

      expect(gcloudOutput).toHaveBeenCalledWith(
        expect.arrayContaining(['--region=us-central1']),
      );
    });
  });

  describe('getTrafficSplit', () => {
    it('returns revisions with their traffic percent', async () => {
      gcloudOutput.mockResolvedValue(
        JSON.stringify([
          {
            metadata: { name: 'my-service' },
            status: {
              traffic: [
                { revisionName: 'r1', percent: 90 },
                { revisionName: 'r2', percent: 10 },
                { latestRevision: true },
              ],
            },
          },
        ]),
      );
      expect(await getTrafficSplit('my-service', 'p')).toEqual([
        { revisionName: 'r1', percent: 90 },
        { revisionName: 'r2', percent: 10 },
      ]);
    });

    it('fails closed on traffic without a revision name (latestRevision)', async () => {
      gcloudOutput.mockResolvedValue(
        JSON.stringify([
          {
            metadata: { name: 'my-service' },
            status: {
              traffic: [
                { revisionName: 'r1', percent: 50 },
                { latestRevision: true, percent: 50 },
              ],
            },
          },
        ]),
      );
      await expect(getTrafficSplit('my-service', 'p')).rejects.toThrow(
        'target without a revision name',
      );
    });

    it('keeps the resolved latestRevision entry that Cloud Run returns without a percent key', async () => {
      gcloudOutput.mockResolvedValue(
        JSON.stringify([
          {
            metadata: { name: 'eva-clearon-adapter' },
            status: {
              traffic: [
                { percent: 100, revisionName: 'eva-clearon-adapter-lqcchy4m' },
                {
                  latestRevision: true,
                  revisionName: 'eva-clearon-adapter-mfgi65mb',
                },
              ],
            },
          },
        ]),
      );
      expect(await getTrafficSplit('eva-clearon-adapter', 'p')).toEqual([
        { revisionName: 'eva-clearon-adapter-lqcchy4m', percent: 100 },
        { revisionName: 'eva-clearon-adapter-mfgi65mb', percent: 0 },
      ]);
    });

    it('ignores nameless entries without traffic', async () => {
      gcloudOutput.mockResolvedValue(
        JSON.stringify([
          {
            metadata: { name: 'my-service' },
            status: {
              traffic: [
                { revisionName: 'r1', percent: 100 },
                { latestRevision: true, percent: 0 },
              ],
            },
          },
        ]),
      );
      expect(await getTrafficSplit('my-service', 'p')).toEqual([
        { revisionName: 'r1', percent: 100 },
      ]);
    });

    it('returns an empty list for empty output and wraps gcloud errors', async () => {
      gcloudOutput.mockResolvedValueOnce('');
      expect(await getTrafficSplit('my-service', 'p')).toEqual([]);
      gcloudOutput.mockRejectedValueOnce(new Error('boom'));
      await expect(getTrafficSplit('my-service', 'p')).rejects.toThrow(
        'Failed to read traffic for service my-service in project p, region europe-west1: boom',
      );
    });
  });

  describe('shiftTrafficToRevision', () => {
    it('routes 100% traffic to the revision', async () => {
      gcloudOutput.mockResolvedValue('');
      await shiftTrafficToRevision('svc', 'p', 'r', 'svc-1');
      expect(gcloudOutput).toHaveBeenCalledWith(
        [
          'run',
          'services',
          'update-traffic',
          'svc',
          '--project=p',
          '--region=r',
          '--to-revisions=svc-1=100',
        ],
        'gcloud',
        true,
        true,
      );
    });

    it('wraps update-traffic failures', async () => {
      gcloudOutput.mockRejectedValue(new Error('denied'));
      await expect(
        shiftTrafficToRevision('svc', 'p', 'r', 'svc-1'),
      ).rejects.toThrow('Failed to route 100% traffic to svc-1');
    });
  });

  describe('waitForFullTraffic', () => {
    it('polls traffic until the revision has 100%', async () => {
      retryUntil.mockImplementation(async (queryFn, checkFn) => {
        gcloudOutput.mockResolvedValue(
          JSON.stringify([
            {
              metadata: { name: 'svc' },
              status: { traffic: [{ revisionName: 'svc-1', percent: 100 }] },
            },
          ]),
        );
        const out = await queryFn();
        expect(checkFn(out)).toBe(true);
        expect(checkFn([{ revisionName: 'svc-1', percent: 90 }])).toBe(false);
        expect(checkFn([{ revisionName: 'svc-2', percent: 100 }])).toBe(false);
        return out;
      });
      await waitForFullTraffic('svc', 'p', 'r', 'svc-1', 1000);
      expect(retryUntil).toHaveBeenCalledWith(
        expect.any(Function),
        expect.any(Function),
        1000,
      );
    });

    it('fails with a clear error on timeout', async () => {
      retryUntil.mockRejectedValue(
        new Error('Timed out waiting for condition'),
      );
      await expect(
        waitForFullTraffic('svc', 'p', 'r', 'svc-1'),
      ).rejects.toThrow(
        'Revision svc-1 did not reach 100% traffic for service svc: Timed out',
      );
    });
  });

  describe('getOtherActiveRevisions', () => {
    it('returns the active revisions other than the given one', async () => {
      getRevisions.mockResolvedValueOnce([
        { name: 'svc-3', active: true },
        { name: 'svc-2', active: false },
        { name: 'svc-1', active: true },
      ]);
      expect(await getOtherActiveRevisions('svc', 'p', 'r', 'svc-1')).toEqual([
        'svc-3',
      ]);
      expect(getRevisions).toHaveBeenCalledWith('svc', 'p', 'r');
    });
  });

  describe('waitForInactive', () => {
    const servicesList = (traffic) =>
      JSON.stringify([{ metadata: { name: 'svc' }, status: { traffic } }]);
    const timedOut = () =>
      retryUntil.mockRejectedValue(
        new Error('Timed out waiting for condition'),
      );

    it('returns without polling when there is nothing to wait for', async () => {
      await waitForInactive('svc', 'p', 'r', [], 'svc-1');
      expect(retryUntil).not.toHaveBeenCalled();
    });

    it('polls the active revisions every 5 seconds for up to 3 minutes', async () => {
      getRevisions.mockResolvedValue([
        { name: 'svc-2', active: false },
        { name: 'svc-1', active: true },
      ]);
      retryUntil.mockImplementation(async (queryFn, checkFn) => {
        const active = await queryFn();
        expect(active).toEqual([]);
        expect(checkFn(['svc-2'])).toBe(false);
        expect(checkFn(['svc-3'])).toBe(true);
        expect(checkFn([])).toBe(true);
        return active;
      });
      await waitForInactive('svc', 'p', 'r', ['svc-2'], 'svc-1');
      expect(retryUntil).toHaveBeenCalledWith(
        expect.any(Function),
        expect.any(Function),
        180000,
        5000,
      );
      expect(getRevisions).toHaveBeenCalledWith('svc', 'p', 'r');
    });

    it('on timeout says traffic is safe when stable serves 100%', async () => {
      timedOut();
      gcloudOutput.mockResolvedValueOnce(
        servicesList([{ revisionName: 'svc-1', percent: 100 }]),
      );
      await expect(
        waitForInactive('svc', 'p', 'r', ['svc-2'], 'svc-1'),
      ).rejects.toThrow(
        'Canary revision svc-2 is still active after 180s. Traffic is safe on stable revision svc-1. Re-run the deploy',
      );
    });

    it('on timeout reports the actual split when stable does not serve 100%', async () => {
      timedOut();
      gcloudOutput.mockResolvedValueOnce(
        servicesList([
          { revisionName: 'svc-1', percent: 90 },
          { revisionName: 'svc-2', percent: 10 },
        ]),
      );
      const err = await waitForInactive(
        'svc',
        'p',
        'r',
        ['svc-2'],
        'svc-1',
      ).catch((e) => e);
      expect(err.message).toBe(
        'Canary revision svc-2 is still active after 180s. Traffic is not on stable revision svc-1 alone: svc-1=90%, svc-2=10%. Re-run the deploy',
      );
      expect(err.message).not.toContain('safe');
    });

    it('on timeout says when the traffic cannot be read', async () => {
      timedOut();
      gcloudOutput.mockRejectedValueOnce(new Error('boom'));
      await expect(
        waitForInactive(
          'svc',
          'p',
          'r',
          ['svc-2', 'svc-3'],
          'svc-1',
          'Retiring',
        ),
      ).rejects.toThrow(
        'Retiring revisions svc-2, svc-3 are still active after 180s. Could not read the traffic split: Failed to read traffic for service svc in project p, region r: boom. Re-run the deploy',
      );
    });

    it('wraps errors other than the timeout', async () => {
      retryUntil.mockRejectedValue(new Error('gcloud down'));
      await expect(
        waitForInactive('svc', 'p', 'r', ['svc-2'], 'svc-1'),
      ).rejects.toThrow(
        'Failed to check whether svc-2 of service svc retired: gcloud down',
      );
      expect(gcloudOutput).not.toHaveBeenCalled();
    });
  });
});
