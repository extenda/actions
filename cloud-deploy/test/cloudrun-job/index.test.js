import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { deployCloudRunJob } from '../../src/cloudrun-job/index.js';
import execGcloud from '../../src/utils/gcloud-output.js';
import {
  sendDeployRequest,
  sendJobRequest,
  sendSchedulerRequest,
} from '../../src/utils/send-request.js';
import runScan from '../../src/utils/vulnerability-scanning.js';

vi.mock('@actions/core');
vi.mock('../../src/utils/gcloud-output.js');
vi.mock('../../src/utils/send-request.js');
vi.mock('../../src/utils/vulnerability-scanning.js');

const deployYaml = (job = {}) => ({
  'cloudrun-job': { job: 'my-job', cpu: 1, memory: '512Mi', ...job },
  labels: { component: 'c', product: 'p' },
});

const run = (yaml, env) =>
  deployCloudRunJob({
    deployYaml: yaml,
    image: 'img@sha256:1',
    projectID: `clan-${env}-1234`,
    env,
    serviceAccountKey: 'key',
  });

describe('deployCloudRunJob', () => {
  beforeEach(() => {
    execGcloud.mockResolvedValue('');
  });
  afterEach(() => {
    vi.resetAllMocks();
  });

  test('deploys the job on staging without scan or registration', async () => {
    await run(deployYaml({ schedule: { cron: '* * * * *' } }), 'staging');

    expect(execGcloud).toHaveBeenCalledTimes(1);
    expect(execGcloud.mock.calls[0][0].slice(0, 4)).toEqual([
      'run',
      'jobs',
      'deploy',
      'my-job',
    ]);
    expect(runScan).not.toHaveBeenCalled();
    expect(sendJobRequest).not.toHaveBeenCalled();
    expect(sendSchedulerRequest).not.toHaveBeenCalled();
  });

  test('scans the image on prod as for services', async () => {
    await run(deployYaml(), 'prod');

    expect(runScan).toHaveBeenCalledWith(
      'key',
      'img@sha256:1',
      'my-job',
      { component: 'c', product: 'p' },
      'clan-prod-1234',
    );
  });

  test('registers the job on prod without a scheduler when there is no schedule', async () => {
    await run(deployYaml(), 'prod');

    expect(sendJobRequest).toHaveBeenCalledWith({
      name: 'my-job',
      projectId: 'clan-prod-1234',
      region: 'europe-west1',
    });
    expect(sendSchedulerRequest).not.toHaveBeenCalled();
  });

  test('creates the scheduler on prod when there is a schedule', async () => {
    await run(
      deployYaml({
        schedule: { cron: '0 6 * * *', 'time-zone': 'Europe/Stockholm' },
      }),
      'prod',
    );

    expect(sendSchedulerRequest).toHaveBeenCalledWith({
      name: 'my-job',
      projectId: 'clan-prod-1234',
      region: 'europe-west1',
      cron: '0 6 * * *',
      timeZone: 'Europe/Stockholm',
      serviceAccount: 'my-job@clan-prod-1234.iam.gserviceaccount.com',
    });
  });

  test('defaults the time zone to UTC', async () => {
    await run(deployYaml({ schedule: { cron: '0 6 * * *' } }), 'prod');

    expect(sendSchedulerRequest.mock.calls[0][0].timeZone).toBe('UTC');
  });

  test('never calls the load balancer deploy or executes the job', async () => {
    await run(deployYaml({ schedule: { cron: '0 6 * * *' } }), 'prod');

    expect(sendDeployRequest).not.toHaveBeenCalled();
    for (const [args] of execGcloud.mock.calls) {
      expect(args).not.toContain('execute');
    }
  });

  test('fails with the step name when the job deploy fails', async () => {
    execGcloud.mockRejectedValueOnce(new Error('PERMISSION_DENIED'));

    await expect(run(deployYaml(), 'prod')).rejects.toThrow(
      'Cloud Run job deploy failed: PERMISSION_DENIED',
    );
    expect(sendJobRequest).not.toHaveBeenCalled();
  });

  test('propagates a registration failure', async () => {
    sendJobRequest.mockRejectedValueOnce(
      new Error('Service Manager registration failed for Cloud Run job my-job'),
    );

    await expect(run(deployYaml(), 'prod')).rejects.toThrow(
      'Service Manager registration failed',
    );
  });

  test('propagates a scheduler failure', async () => {
    sendSchedulerRequest.mockRejectedValueOnce(
      new Error('Cloud Scheduler setup failed for Cloud Run job my-job'),
    );

    await expect(
      run(deployYaml({ schedule: { cron: '* * * * *' } }), 'prod'),
    ).rejects.toThrow('Cloud Scheduler setup failed');
  });
});
