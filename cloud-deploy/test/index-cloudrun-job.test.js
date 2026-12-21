import * as core from '@actions/core';
import { setupGcloud, withGcloud } from 'setup-gcloud/src/index.js';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import projectInfo from '../../cloud-run/src/project-info.js';
import { deployCloudRunJob } from '../src/cloudrun-job/index.js';
import action from '../src/index.js';
import buildManifest from '../src/manifests/build-manifest.js';
import deploy from '../src/manifests/deploy.js';
import getImageWithSha256 from '../src/manifests/image-sha256.js';
import loadCredentials from '../src/utils/load-credentials.js';
import { sendDeployRequest } from '../src/utils/send-request.js';
import loadServiceDefinition from '../src/utils/service-definition.js';

vi.mock('../src/utils/load-credentials.js');
vi.mock('@actions/core');
vi.mock('../src/utils/service-definition.js');
vi.mock('../src/manifests/deploy.js');
vi.mock('../src/manifests/build-manifest.js');
vi.mock('../../cloud-run/src/project-info.js');
vi.mock('../../utils/src');
vi.mock('setup-gcloud/src/index.js');
vi.mock('../src/manifests/image-sha256.js');
vi.mock('../src/utils/send-request.js');
vi.mock('../src/cloudrun-job/index.js');

const jobDef = {
  'cloudrun-job': { job: 'my-job', cpu: 1, memory: '512Mi' },
  labels: { product: 'actions', component: 'jest' },
};

describe('Action with a cloudrun-job', () => {
  beforeEach(() => {
    withGcloud.mockImplementationOnce((sa, fn) => fn('project-id'));
  });
  afterEach(() => {
    vi.resetAllMocks();
  });

  test('deploys the job and nothing else', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-deploy.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadServiceDefinition.mockReturnValueOnce(jobDef);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({ project: 'clan-name', env: 'prod' });
    setupGcloud.mockResolvedValueOnce('project-id');

    await action();

    expect(deployCloudRunJob).toHaveBeenCalledWith({
      deployYaml: jobDef,
      image: 'gcr.io/project/image@sha256:1',
      projectID: 'project-id',
      env: 'prod',
      serviceAccountKey: 'clan-service-account',
    });
    expect(loadCredentials).not.toHaveBeenCalled();
    expect(buildManifest).not.toHaveBeenCalled();
    expect(deploy).not.toHaveBeenCalled();
    expect(sendDeployRequest).not.toHaveBeenCalled();
  });

  test('fails the action when the job deploy fails', async () => {
    core.getInput.mockReturnValue('x');
    loadServiceDefinition.mockReturnValueOnce(jobDef);
    getImageWithSha256.mockResolvedValueOnce('img');
    projectInfo.mockReturnValueOnce({ project: 'clan-name', env: 'prod' });
    setupGcloud.mockResolvedValueOnce('project-id');
    deployCloudRunJob.mockRejectedValueOnce(
      new Error('Cloud Run job deploy failed: boom'),
    );

    await expect(action()).rejects.toThrow('Cloud Run job deploy failed');
  });
});
