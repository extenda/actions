import * as core from '@actions/core';
import axios from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import getToken from '../../src/utils/identity-token.js';
import {
  cancelAutomaticCanary,
  isProjectWhitelisted,
  refreshCanaryStatus,
  registerAutomaticCanary,
  sendDeployInfo,
  sendDeployRequest,
  sendJobRequest,
  sendScaleSetup,
  sendSchedulerRequest,
} from '../../src/utils/send-request.js';

vi.mock('@actions/core');
vi.mock('axios');
vi.mock('google-auth-library');
vi.mock('../../src/utils/identity-token.js');

const service = 'service-name';
const projectid = 'projectid';
const region = 'europe-west1';
const platform = 'cloud-run';
const mininstances = 1;
const scaleup = '08:00';
const scaledown = '20:00';
const timestamp = new Date().toISOString();
const version = 'v1.1.1';
const githubrepository = 'repository';
const githubsha = 'githubsha';
const slackchannel = 'slackchannel';
const image = 'eu.gcr.io/extenda/service@sha256:1';

const serviceDef = {
  kubernetes: {
    type: 'Deployment',
    service: 'service-name',
    resources: {
      cpu: 1,
      memory: '512Mi',
    },
    protocol: 'http',
    scaling: {
      cpu: 40,
    },
  },
  security: 'none',
  labels: {
    product: 'actions',
    component: 'jest',
  },
  environments: {
    production: {
      'min-instances': 1,
      'max-instances': 10,
      env: {
        KEY1: 'value1',
        KEY2: 'value2',
      },
    },
    staging: {
      'min-instances': 1,
      'max-instances': 1,
      env: {},
      'domain-mappings': ['example.com'],
    },
  },
};

describe('Send request to platform api', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });
  it('should send scale setup request successfully', async () => {
    getToken.mockResolvedValue('token');
    axios.post.mockResolvedValue({ status: 200 });
    await sendScaleSetup(
      service,
      projectid,
      region,
      platform,
      mininstances,
      scaleup,
      scaledown,
    );
    expect(axios.post).toHaveBeenCalledWith(
      '/scaling/setup',
      {
        service,
        projectid,
        region,
        platform,
        mininstances,
        scaleup,
        scaledown,
        scaled: true,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token',
        },
      },
    );
    expect(core.info).toHaveBeenCalledWith(
      expect.stringContaining('/scaling/setup with response code 200'),
    );
  });

  it('should log error on request failure for sendScaleSetup', async () => {
    getToken.mockResolvedValue('token');
    axios.post.mockRejectedValue('some error');
    await sendScaleSetup(
      service,
      projectid,
      region,
      platform,
      mininstances,
      scaleup,
      scaledown,
    );
    expect(axios.post).toHaveBeenCalledWith(
      '/scaling/setup',
      {
        service,
        projectid,
        region,
        platform,
        mininstances,
        scaleup,
        scaledown,
        scaled: true,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token',
        },
      },
    );
    expect(core.error).toHaveBeenCalledWith(
      expect.stringContaining('some error'),
    );
  });
  it('should send deploy information request successfully', async () => {
    getToken.mockResolvedValue('token');
    axios.post.mockResolvedValue({ status: 200 });
    await sendDeployInfo({
      service,
      timestamp,
      version,
      projectid,
      githubrepository,
      githubsha,
      slackchannel,
      image,
    });
    expect(axios.post).toHaveBeenCalledWith(
      '/deployinfo/add',
      {
        service,
        timestamp,
        version,
        projectid,
        githubrepository,
        githubsha,
        slackchannel,
        image,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token',
        },
      },
    );
    expect(core.info).toHaveBeenCalledWith(
      expect.stringContaining('/deployinfo/add with response code 200'),
    );
  });

  it('should log error on request failure for sendDeployInfo', async () => {
    getToken.mockResolvedValue('token');
    axios.post.mockRejectedValue('some error');
    await sendDeployInfo({
      service,
      timestamp,
      version,
      projectid,
      githubrepository,
      githubsha,
      slackchannel,
      image,
    });
    expect(axios.post).toHaveBeenCalledWith(
      '/deployinfo/add',
      {
        service,
        timestamp,
        version,
        projectid,
        githubrepository,
        githubsha,
        slackchannel,
        image,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token',
        },
      },
    );
    expect(core.error).toHaveBeenCalledWith(
      expect.stringContaining('some error'),
    );
  });

  it('should send deploy setup request successfully', async () => {
    getToken.mockResolvedValue('token');
    axios.post.mockResolvedValue({ status: 200 });
    await sendDeployRequest(serviceDef);
    expect(axios.post).toHaveBeenCalledWith(
      '/loadbalancer/deploy',
      serviceDef,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token',
        },
      },
    );
    expect(core.info).toHaveBeenCalledWith(
      expect.stringContaining('/loadbalancer/deploy with response code 200'),
    );
  });

  it('should send deploy setup request and fail the action on failure', async () => {
    getToken.mockResolvedValue('token');
    axios.post.mockRejectedValue({ status: 500, error: 'some error' });
    await expect(sendDeployRequest(serviceDef)).rejects.toEqual(
      new Error(
        'Deployment rolled out successfully! loadbalancer setup failed!',
      ),
    );
    expect(axios.post).toHaveBeenCalledWith(
      '/loadbalancer/deploy',
      serviceDef,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token',
        },
      },
    );
  });

  it('should refresh canary status successfully', async () => {
    getToken.mockResolvedValue('token');
    axios.post.mockResolvedValue({ status: 200 });
    const data = { projectID: 'proj', serviceName: 'svc' };
    await expect(refreshCanaryStatus(data)).resolves.toBe(true);
    expect(axios.post).toHaveBeenCalledWith(
      '/services/revisions/canary',
      data,
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer token',
        }),
      }),
    );
  });

  describe('registerAutomaticCanary', () => {
    const canaryData = {
      project: 'my-project',
      service: 'my-service',
      region: 'europe-west1',
      revision: 'my-service-00002-abc',
      previousRevision: 'my-service-00001-xyz',
      steps: [10, 25, 50, 75, 100],
    };

    it('posts to /canary/automatic and returns true on success', async () => {
      getToken.mockResolvedValue('token');
      axios.post.mockResolvedValue({ status: 201 });

      const result = await registerAutomaticCanary(canaryData);

      expect(result).toBe(true);
      expect(axios.post).toHaveBeenCalledWith(
        '/canary/automatic',
        canaryData,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer token',
          }),
        }),
      );
      expect(core.info).toHaveBeenCalledWith(
        expect.stringContaining('/canary/automatic with response code 201'),
      );
    });

    it('logs a warning and returns false on failure without throwing', async () => {
      getToken.mockResolvedValue('token');
      axios.post.mockRejectedValue(new Error('network error'));

      const result = await registerAutomaticCanary(canaryData);

      expect(result).toBe(false);
      expect(core.warning).toHaveBeenCalledWith(
        expect.stringContaining('Failed to register automatic canary'),
      );
    });
  });

  describe('isProjectWhitelisted', () => {
    it('returns true when the platform api reports the project as whitelisted', async () => {
      getToken.mockResolvedValue('token');
      axios.get.mockResolvedValue({ data: { whitelisted: true } });

      const result = await isProjectWhitelisted('platform-prod-2481');

      expect(result).toBe(true);
      expect(axios.get).toHaveBeenCalledWith(
        '/security/whitelist/platform-prod-2481',
        {
          headers: {
            Authorization: 'Bearer token',
          },
        },
      );
    });

    it('returns false when the platform api reports the project as not whitelisted', async () => {
      getToken.mockResolvedValue('token');
      axios.get.mockResolvedValue({ data: { whitelisted: false } });

      const result = await isProjectWhitelisted('some-other-project');

      expect(result).toBe(false);
    });

    it('encodes the project id when building the request path', async () => {
      getToken.mockResolvedValue('token');
      axios.get.mockResolvedValue({ data: { whitelisted: false } });

      await isProjectWhitelisted('some/project?with=chars');

      expect(axios.get).toHaveBeenCalledWith(
        '/security/whitelist/some%2Fproject%3Fwith%3Dchars',
        expect.anything(),
      );
    });

    it('propagates the error when the platform api request fails', async () => {
      getToken.mockResolvedValue('token');
      axios.get.mockRejectedValue(new Error('network error'));

      await expect(isProjectWhitelisted('some-project')).rejects.toThrow(
        'network error',
      );
    });
  });

  describe('automatic canary supersede', () => {
    it('posts the cancel request with reason superseded', async () => {
      getToken.mockResolvedValue('token');
      axios.post.mockResolvedValue({ status: 200, data: { revision: 'r2' } });
      expect(await cancelAutomaticCanary('svc', 'p', 'r', 'sha')).toEqual({
        revision: 'r2',
      });
      expect(axios.post).toHaveBeenCalledWith(
        '/canary/automatic/svc/cancel',
        {
          project: 'p',
          region: 'r',
          reason: 'superseded',
          supersededBy: 'sha',
        },
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: 'Bearer token' }),
        }),
      );
    });

    it('returns null on 404 with code NO_CANARY_IN_PROGRESS', async () => {
      getToken.mockResolvedValue('token');
      axios.post.mockRejectedValue({
        response: { status: 404, data: { code: 'NO_CANARY_IN_PROGRESS' } },
      });
      expect(await cancelAutomaticCanary('svc', 'p', 'r', 'sha')).toBeNull();
    });

    it('fails on any other 404 (endpoint not available)', async () => {
      getToken.mockResolvedValue('token');
      axios.post.mockRejectedValue({
        response: { status: 404, data: { message: 'Not Found' } },
      });
      await expect(
        cancelAutomaticCanary('svc', 'p', 'r', 'sha'),
      ).rejects.toThrow('cancel endpoint not available');
    });

    it('throws when cancel fails', async () => {
      getToken.mockResolvedValue('token');
      axios.post.mockRejectedValue(new Error('500'));
      await expect(
        cancelAutomaticCanary('svc', 'p', 'r', 'sha'),
      ).rejects.toThrow('Failed to cancel automatic canary for svc: 500');
    });
  });
});

describe('cloud run jobs', () => {
  const schedulerData = {
    name: 'my-job',
    projectId: 'clan-prod-1234',
    region: 'europe-west1',
    cron: '0 6 * * *',
    timeZone: 'UTC',
    serviceAccount: 'my-job@clan-prod-1234.iam.gserviceaccount.com',
  };

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('registers a job through /cloudrun-jobs', async () => {
    getToken.mockResolvedValueOnce('token');
    axios.post.mockResolvedValueOnce({ status: 200 });
    const data = { name: 'my-job', projectId: 'p', region: 'europe-west1' };

    await expect(sendJobRequest(data)).resolves.toBe(true);

    expect(axios.post).toHaveBeenCalledWith('/cloudrun-jobs', data, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token',
      },
    });
  });

  it('names the registration step when it fails', async () => {
    getToken.mockResolvedValueOnce('token');
    axios.post.mockRejectedValueOnce(new Error('500'));

    await expect(sendJobRequest({ name: 'my-job' })).rejects.toThrow(
      'Service Manager registration failed for Cloud Run job my-job',
    );
  });

  it('creates a scheduler that runs the job with OAuth', async () => {
    getToken.mockResolvedValueOnce('token');
    axios.post.mockResolvedValueOnce({ status: 200 });

    await sendSchedulerRequest(schedulerData);

    const [url, body] = axios.post.mock.calls[0];
    expect(url).toBe('/resources/google/scheduler');
    expect(body).toEqual({
      name: 'my-job-trigger',
      type: 'scheduler',
      projectId: 'clan-prod-1234',
      location: 'europe-west1',
      description: 'Triggers Cloud Run job my-job',
      scheduler: {
        schedule: '0 6 * * *',
        timeZone: 'UTC',
        body: '{}',
        http: {
          method: 'POST',
          url: 'https://run.googleapis.com/v2/projects/clan-prod-1234/locations/europe-west1/jobs/my-job:run',
          authentication: {
            oauth: {
              serviceAccount: 'my-job@clan-prod-1234.iam.gserviceaccount.com',
            },
          },
        },
      },
    });
  });

  it('names the scheduler step when it fails', async () => {
    getToken.mockResolvedValueOnce('token');
    axios.post.mockRejectedValueOnce(new Error('403'));

    await expect(sendSchedulerRequest(schedulerData)).rejects.toThrow(
      'Cloud Scheduler setup failed for Cloud Run job my-job',
    );
  });
});
