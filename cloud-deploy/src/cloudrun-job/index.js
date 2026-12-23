import * as core from '@actions/core';

import execGcloud from '../utils/gcloud-output.js';
import { sendJobRequest, sendSchedulerRequest } from '../utils/send-request.js';
import runScan from '../utils/vulnerability-scanning.js';
import { buildDeployArgs, REGION, serviceAccountEmail } from './job-args.js';

const STEP_DEPLOY = 'Cloud Run job deploy';

const deployJob = async (job, image, projectID, labels) => {
  const args = buildDeployArgs(job, image, projectID, labels);
  core.info(`Deploy Cloud Run job ${job.job}`);
  try {
    await execGcloud(args, 'gcloud', true, true);
  } catch (error) {
    throw new Error(`${STEP_DEPLOY} failed: ${error.message}`, {
      cause: error,
    });
  }
};

/**
 * Deploy a Cloud Run job. This is a separate path from services: there is no
 * canary, scaling, manifest, load balancer or traffic handling, and the job
 * is never executed by the deploy.
 */
const deployCloudRunJob = async ({
  deployYaml,
  image,
  projectID,
  env,
  serviceAccountKey,
}) => {
  const { 'cloudrun-job': job, labels } = deployYaml;
  const name = job.job;

  // Image vulnerability scan, under the same conditions as for services.
  if (process.platform !== 'win32') {
    if (env !== 'staging' || projectID === 'quotes-staging-ccdf') {
      await runScan(serviceAccountKey, image, name, labels, projectID);
    }
  }

  await deployJob(job, image, projectID, labels);

  // Service Manager and Cloud Scheduler only exist for production.
  if (env === 'prod') {
    await sendJobRequest({ name, projectId: projectID, region: REGION });
    if (job.schedule) {
      await sendSchedulerRequest({
        name,
        projectId: projectID,
        region: REGION,
        cron: job.schedule.cron,
        timeZone: job.schedule['time-zone'] ?? 'UTC',
        serviceAccount: serviceAccountEmail(name, projectID),
      });
    }
  }
};

export { deployCloudRunJob };
