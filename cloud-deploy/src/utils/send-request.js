import * as core from '@actions/core';
import axios from 'axios';

import getToken from './identity-token.js';

axios.defaults.baseURL = 'https://platform-api.retailsvc.com';

const sendRequest = async (url, data) => {
  return axios
    .post(url, data, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getToken()}`,
      },
    })
    .then((response) => {
      const statuscode = response.status;
      core.info(`response from ${url} with response code ${statuscode}`);
      return true;
    })
    .catch((error) => {
      core.error(`${error}`);
      return false;
    });
};

const sendDeployRequest = async (data) => {
  const url = '/loadbalancer/deploy';
  const result = await sendRequest(url, data);
  if (!result) {
    throw new Error(
      'Deployment rolled out successfully! loadbalancer setup failed!',
    );
  }
  return result;
};

/**
 * Register a Cloud Run job in Service Manager. Jobs never go through the
 * load balancer deploy.
 */
const sendJobRequest = async (data) => {
  const result = await sendRequest('/cloudrun-jobs', data);
  if (!result) {
    throw new Error(
      `Service Manager registration failed for Cloud Run job ${data.name}`,
    );
  }
  return result;
};

/**
 * Create or update the Cloud Scheduler job that runs a Cloud Run job.
 * The Cloud Run jobs API is a Google API, so it needs an OAuth token.
 */
const sendSchedulerRequest = async ({
  name,
  projectId,
  region,
  cron,
  timeZone,
  serviceAccount,
}) => {
  const result = await sendRequest('/resources/google/scheduler', {
    name: `${name}-trigger`,
    type: 'scheduler',
    projectId,
    location: region,
    description: `Triggers Cloud Run job ${name}`,
    scheduler: {
      schedule: cron,
      timeZone,
      body: '{}',
      http: {
        method: 'POST',
        url: `https://run.googleapis.com/v2/projects/${projectId}/locations/${region}/jobs/${name}:run`,
        authentication: { oauth: { serviceAccount } },
      },
    },
  });
  if (!result) {
    throw new Error(`Cloud Scheduler setup failed for Cloud Run job ${name}`);
  }
  return result;
};

const refreshCanaryStatus = async (data) => {
  const url = `/services/revisions/canary`;
  return sendRequest(url, data);
};

const registerAutomaticCanary = async (data) => {
  const url = '/canary/automatic';
  const result = await sendRequest(url, data);
  if (!result) {
    core.warning(
      'Failed to register automatic canary — deploy succeeded but canary tracking is unavailable',
    );
  }
  return result;
};

const authHeaders = async () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${await getToken()}`,
});

const canaryUrl = (service) =>
  `/canary/automatic/${encodeURIComponent(service)}`;

/**
 * Cancel the automatic canary of a service because a new deploy supersedes it.
 * @returns {Promise<object|null>} the cancelled record (revision,
 *   previous_revision, status), or null when the API answers 404 with code
 *   NO_CANARY_IN_PROGRESS. Any other failure, including any other 404, throws.
 */
const cancelAutomaticCanary = async (
  service,
  project,
  region,
  supersededBy,
) => {
  const url = `${canaryUrl(service)}/cancel`;
  try {
    const response = await axios.post(
      url,
      { project, region, reason: 'superseded', supersededBy },
      { headers: await authHeaders() },
    );
    core.info(`response from ${url} with response code ${response.status}`);
    return response.data ?? {};
  } catch (error) {
    if (error.response?.status === 404) {
      if (error.response.data?.code === 'NO_CANARY_IN_PROGRESS') {
        return null;
      }
      throw new Error(
        `Failed to cancel automatic canary for ${service}: cancel endpoint not available (404)`,
        { cause: error },
      );
    }
    throw new Error(
      `Failed to cancel automatic canary for ${service}: ${error.message ?? error}`,
      { cause: error },
    );
  }
};

const sendScaleSetup = async (
  service,
  projectid,
  region,
  platform,
  mininstances,
  scaleup,
  scaledown,
) => {
  const url = '/scaling/setup';
  const data = {
    service,
    projectid,
    region,
    platform,
    mininstances,
    scaleup,
    scaledown,
    scaled: true,
  };
  return sendRequest(url, data);
};

const sendDeployInfo = async (deployInfo) =>
  sendRequest('/deployinfo/add', deployInfo);

const saveVulnerabilities = async (
  service,
  reportJson,
  labels,
  githubRepository,
) => {
  const url = '/security/vulnerabilities';
  const data = {
    service,
    labels,
    reportJson,
    githubRepository,
  };
  return sendRequest(url, data);
};

const isProjectWhitelisted = async (projectId) => {
  const url = `/security/whitelist/${encodeURIComponent(projectId)}`;
  const response = await axios.get(url, {
    headers: {
      Authorization: `Bearer ${await getToken()}`,
    },
  });
  return response.data.whitelisted === true;
};

export {
  cancelAutomaticCanary,
  isProjectWhitelisted,
  refreshCanaryStatus,
  registerAutomaticCanary,
  saveVulnerabilities,
  sendDeployInfo,
  sendDeployRequest,
  sendJobRequest,
  sendScaleSetup,
  sendSchedulerRequest,
};
