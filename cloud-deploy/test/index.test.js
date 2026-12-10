import * as core from '@actions/core';
import { setupGcloud, withGcloud } from 'setup-gcloud/src/index.js';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import projectInfo from '../../cloud-run/src/project-info.js';
import action from '../src/index.js';
import buildManifest from '../src/manifests/build-manifest.js';
import deploy from '../src/manifests/deploy.js';
import getImageWithSha256 from '../src/manifests/image-sha256.js';
import publishPolicies from '../src/policies/publish-policies.js';
import {
  getNewRevision,
  getOtherActiveRevisions,
  getPreviousRevision,
} from '../src/utils/canary-revisions.js';
import loadCredentials from '../src/utils/load-credentials.js';
import {
  refreshCanaryStatus,
  registerAutomaticCanary,
  sendDeployInfo,
  sendDeployRequest,
  sendScaleSetup,
} from '../src/utils/send-request.js';
import loadServiceDefinition from '../src/utils/service-definition.js';
import supersedeCanary from '../src/utils/supersede-canary.js';
import runScan from '../src/utils/vulnerability-scanning.js';

vi.mock('../src/utils/load-credentials.js');
vi.mock('@actions/core');
vi.mock('../src/utils/service-definition.js');
vi.mock('../src/manifests/deploy.js');
vi.mock('../src/manifests/build-manifest.js');
vi.mock('../../cloud-run/src/project-info.js');
vi.mock('../../utils/src');
vi.mock('setup-gcloud/src/index.js');
vi.mock('../src/manifests/image-sha256.js');
vi.mock('../src/policies/publish-policies.js');
vi.mock('../src/utils/send-request.js');
vi.mock('../src/utils/vulnerability-scanning.js');
vi.mock('../src/utils/cloud-armor.js');
vi.mock('../src/utils/canary-revisions.js');
vi.mock('../src/utils/supersede-canary.js');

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

describe('Action', () => {
  beforeEach(() => {
    withGcloud.mockImplementationOnce((sa, fn) => fn('project-id'));
  });
  afterEach(() => {
    vi.resetAllMocks();
  });

  test('It can run the action', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    loadServiceDefinition.mockReturnValueOnce(serviceDef);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({
      project: 'clan-name',
      env: 'staging',
    });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(true);
    setupGcloud.mockResolvedValueOnce('project-id');
    publishPolicies.mockResolvedValueOnce();
    await action();

    expect(withGcloud).toHaveBeenCalled();
    expect(core.getInput).toHaveBeenCalledTimes(5);
    expect(publishPolicies).toHaveBeenCalledWith(
      'service-name',
      'staging',
      'tag',
      serviceDef,
    );
    expect(buildManifest).toHaveBeenCalledWith(
      'gcr.io/project/image@sha256:1',
      serviceDef,
      'project-id',
      'clan-name',
      'staging',
      300,
      'envoy-certs',
      'internal-cert',
      'internal-key',
      'clan-service-account',
      true,
    );
    expect(sendDeployRequest).toHaveBeenCalledWith(
      expect.objectContaining({ image: 'gcr.io/project/image@sha256:1' }),
    );
  });
  test('It can fail the action', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    loadServiceDefinition.mockReturnValueOnce(serviceDef);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({
      project: 'clan-name',
      env: 'staging',
    });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(false);
    setupGcloud.mockResolvedValueOnce('project-id');

    await expect(action()).rejects.toThrow(
      'Deployment failed! Check container logs and status for error!',
    );
    expect(core.getInput).toHaveBeenCalledTimes(5);
    expect(buildManifest).toHaveBeenCalledWith(
      'gcr.io/project/image@sha256:1',
      serviceDef,
      'project-id',
      'clan-name',
      'staging',
      300,
      'envoy-certs',
      'internal-cert',
      'internal-key',
      'clan-service-account',
      true,
    );
  });

  test('It will throw error if consumers are set for kubernetes', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    const serviceDefconsumers = {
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
      security: {
        consumers: {
          'service-accounts': ['some-account'],
          audiences: ['some-audience'],
        },
      },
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

    loadServiceDefinition.mockReturnValueOnce(serviceDefconsumers);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({
      project: 'clan-name',
      env: 'staging',
    });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(true);
    setupGcloud.mockResolvedValueOnce('project-id');
    publishPolicies.mockResolvedValueOnce();
    await expect(action()).rejects.toThrow(
      'Consumers security configuration is only for cloud-run',
    );
  });

  test('It will setup scaling schedule', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    const serviceDefconsumers = {
      'cloud-run': {
        service: 'service-name',
        resources: {
          cpu: 1,
          memory: '512Mi',
        },
        protocol: 'http',
        scaling: {
          concurrency: 40,
          schedule: [
            {
              'scale-hours': '08:00-20:00',
            },
          ],
        },
      },
      security: {
        consumers: {
          'service-accounts': ['some-account'],
          audiences: ['some-audience'],
        },
      },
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

    loadServiceDefinition.mockReturnValueOnce(serviceDefconsumers);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({
      project: 'clan-name',
      env: 'prod',
    });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(true);
    setupGcloud.mockResolvedValueOnce('project-id');
    publishPolicies.mockResolvedValueOnce();
    runScan.mockResolvedValueOnce();
    await action();
    expect(sendScaleSetup).toHaveBeenCalledTimes(1);
    expect(sendDeployInfo).toHaveBeenCalledTimes(1);
  });

  test('It will register automatic canary when serve-traffic is false and canary is enabled', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    const serviceDefCanary = {
      'cloud-run': {
        service: 'service-name',
        resources: { cpu: 1, memory: '512Mi' },
        protocol: 'http',
        scaling: { concurrency: 40 },
        traffic: {
          'static-egress-ip': false,
          'serve-traffic': false,
          canary: {
            steps: [10, 50, 100],
            'slack-channel': '#deployments',
          },
        },
      },
      security: 'none',
      labels: { product: 'actions', component: 'jest' },
      environments: {
        production: {
          'min-instances': 0,
          'max-instances': 10,
          'domain-mappings': ['example.com'],
          env: {},
        },
        staging: {
          'min-instances': 0,
          'max-instances': 1,
          'domain-mappings': ['example.dev'],
          env: {},
        },
      },
    };

    loadServiceDefinition.mockReturnValueOnce(serviceDefCanary);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({ project: 'clan-name', env: 'prod' });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(true);
    setupGcloud.mockResolvedValueOnce('project-id');
    publishPolicies.mockResolvedValueOnce();
    runScan.mockResolvedValueOnce();
    getPreviousRevision.mockResolvedValueOnce({
      firstDeploy: false,
      revision: 'service-name-00041-xyz',
    });
    getOtherActiveRevisions.mockResolvedValueOnce([]);
    getNewRevision.mockResolvedValueOnce('service-name-00042-abc');
    registerAutomaticCanary.mockResolvedValueOnce(true);

    await action();

    expect(getOtherActiveRevisions).toHaveBeenCalledWith(
      'service-name',
      'project-id',
      'europe-west1',
      'service-name-00041-xyz',
    );
    expect(supersedeCanary).not.toHaveBeenCalled();

    expect(buildManifest.mock.calls[0][10]).toBe(false);
    expect(getPreviousRevision).toHaveBeenCalledWith(
      'service-name',
      'project-id',
      'europe-west1',
    );
    expect(getNewRevision).toHaveBeenCalledWith(
      'service-name',
      'project-id',
      'europe-west1',
    );
    expect(registerAutomaticCanary).toHaveBeenCalledWith({
      project: 'project-id',
      service: 'service-name',
      region: 'europe-west1',
      revision: 'service-name-00042-abc',
      previousRevision: 'service-name-00041-xyz',
      steps: [10, 50, 100],
      slackChannel: '#deployments',
    });
  });

  test('It skips canary and serves 100% traffic on first deploy (no previous revision)', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    const serviceDefCanary = {
      'cloud-run': {
        service: 'service-name',
        resources: { cpu: 1, memory: '512Mi' },
        protocol: 'http',
        scaling: { concurrency: 40 },
        traffic: {
          'static-egress-ip': false,
          'serve-traffic': false,
          canary: {
            steps: [10, 50, 100],
            'slack-channel': '#deployments',
          },
        },
      },
      security: 'none',
      labels: { product: 'actions', component: 'jest' },
      environments: {
        production: {
          'min-instances': 0,
          'max-instances': 10,
          'domain-mappings': ['example.com'],
          env: {},
        },
        staging: {
          'min-instances': 0,
          'max-instances': 1,
          'domain-mappings': ['example.dev'],
          env: {},
        },
      },
    };

    loadServiceDefinition.mockReturnValueOnce(serviceDefCanary);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({ project: 'clan-name', env: 'prod' });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(true);
    setupGcloud.mockResolvedValueOnce('project-id');
    publishPolicies.mockResolvedValueOnce();
    runScan.mockResolvedValueOnce();
    getPreviousRevision.mockResolvedValueOnce({
      firstDeploy: true,
      revision: null,
    });

    await action();

    expect(getPreviousRevision).toHaveBeenCalledWith(
      'service-name',
      'project-id',
      'europe-west1',
    );
    expect(buildManifest.mock.calls[0][10]).toBe(true);
    expect(getNewRevision).not.toHaveBeenCalled();
    expect(registerAutomaticCanary).not.toHaveBeenCalled();
    expect(refreshCanaryStatus).not.toHaveBeenCalled();
    expect(core.info).toHaveBeenCalledWith(
      expect.stringContaining('Canary skipped'),
    );
  });

  test('It supersedes an in-progress canary and registers the new canary against the stable revision', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    const serviceDefCanary = {
      'cloud-run': {
        service: 'service-name',
        resources: { cpu: 1, memory: '512Mi' },
        protocol: 'http',
        scaling: { concurrency: 40 },
        traffic: {
          'static-egress-ip': false,
          'serve-traffic': false,
          canary: {
            steps: [10, 50, 100],
            'slack-channel': '#deployments',
          },
        },
      },
      security: 'none',
      labels: { product: 'actions', component: 'jest' },
      environments: {
        production: {
          'min-instances': 0,
          'max-instances': 10,
          'domain-mappings': ['example.com'],
          env: {},
        },
        staging: {
          'min-instances': 0,
          'max-instances': 1,
          'domain-mappings': ['example.dev'],
          env: {},
        },
      },
    };

    loadServiceDefinition.mockReturnValueOnce(serviceDefCanary);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({ project: 'clan-name', env: 'prod' });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(true);
    setupGcloud.mockResolvedValueOnce('project-id');
    publishPolicies.mockResolvedValueOnce();
    runScan.mockResolvedValueOnce();
    getPreviousRevision.mockResolvedValueOnce({
      firstDeploy: false,
      revision: null,
    });
    supersedeCanary.mockResolvedValueOnce('service-name-00041-xyz');
    getNewRevision.mockResolvedValueOnce('service-name-00043-def');
    registerAutomaticCanary.mockResolvedValueOnce(true);

    vi.stubEnv('GITHUB_SHA', 'abcdef1234');
    await action();
    vi.unstubAllEnvs();

    expect(getPreviousRevision).toHaveBeenCalledWith(
      'service-name',
      'project-id',
      'europe-west1',
    );
    expect(buildManifest.mock.calls[0][10]).toBe(false);
    expect(core.info).not.toHaveBeenCalledWith(
      expect.stringContaining('Canary skipped'),
    );
    expect(getOtherActiveRevisions).not.toHaveBeenCalled();
    expect(supersedeCanary).toHaveBeenCalledWith({
      service: 'service-name',
      project: 'project-id',
      region: 'europe-west1',
      supersededBy: 'abcdef1234',
    });
    expect(buildManifest).toHaveBeenCalled();
    expect(supersedeCanary.mock.invocationCallOrder[0]).toBeLessThan(
      buildManifest.mock.invocationCallOrder[0],
    );
    expect(registerAutomaticCanary).toHaveBeenCalledWith(
      expect.objectContaining({ previousRevision: 'service-name-00041-xyz' }),
    );
  });

  test('It supersedes a canary that is still active at 0% next to the stable revision', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    const serviceDefCanary = {
      'cloud-run': {
        service: 'service-name',
        resources: { cpu: 1, memory: '512Mi' },
        protocol: 'http',
        scaling: { concurrency: 40 },
        traffic: {
          'static-egress-ip': false,
          'serve-traffic': false,
          canary: {
            steps: [10, 50, 100],
            'slack-channel': '#deployments',
          },
        },
      },
      security: 'none',
      labels: { product: 'actions', component: 'jest' },
      environments: {
        production: {
          'min-instances': 0,
          'max-instances': 10,
          'domain-mappings': ['example.com'],
          env: {},
        },
        staging: {
          'min-instances': 0,
          'max-instances': 1,
          'domain-mappings': ['example.dev'],
          env: {},
        },
      },
    };

    loadServiceDefinition.mockReturnValueOnce(serviceDefCanary);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({ project: 'clan-name', env: 'prod' });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(true);
    setupGcloud.mockResolvedValueOnce('project-id');
    publishPolicies.mockResolvedValueOnce();
    runScan.mockResolvedValueOnce();
    getPreviousRevision.mockResolvedValueOnce({
      firstDeploy: false,
      revision: 'service-name-00041-xyz',
    });
    getOtherActiveRevisions.mockResolvedValueOnce(['service-name-00042-abc']);
    supersedeCanary.mockResolvedValueOnce('service-name-00041-xyz');
    getNewRevision.mockResolvedValueOnce('service-name-00043-def');
    registerAutomaticCanary.mockResolvedValueOnce(true);

    vi.stubEnv('GITHUB_SHA', 'abcdef1234');
    await action();
    vi.unstubAllEnvs();

    expect(getPreviousRevision).toHaveBeenCalledWith(
      'service-name',
      'project-id',
      'europe-west1',
    );
    expect(buildManifest.mock.calls[0][10]).toBe(false);
    expect(core.info).not.toHaveBeenCalledWith(
      expect.stringContaining('Canary skipped'),
    );
    expect(getOtherActiveRevisions).toHaveBeenCalledWith(
      'service-name',
      'project-id',
      'europe-west1',
      'service-name-00041-xyz',
    );
    expect(core.info).toHaveBeenCalledWith(
      'Canary: service-name-00042-abc still active next to service-name-00041-xyz at 100% traffic',
    );
    expect(supersedeCanary).toHaveBeenCalledWith({
      service: 'service-name',
      project: 'project-id',
      region: 'europe-west1',
      supersededBy: 'abcdef1234',
    });
    expect(buildManifest).toHaveBeenCalled();
    expect(supersedeCanary.mock.invocationCallOrder[0]).toBeLessThan(
      buildManifest.mock.invocationCallOrder[0],
    );
    expect(registerAutomaticCanary).toHaveBeenCalledWith(
      expect.objectContaining({ previousRevision: 'service-name-00041-xyz' }),
    );
  });

  test('It throws when canary steps do not each increment by at least 5', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    const serviceDefBadSteps = {
      'cloud-run': {
        service: 'service-name',
        resources: { cpu: 1, memory: '512Mi' },
        protocol: 'http',
        scaling: { concurrency: 40 },
        traffic: {
          'static-egress-ip': false,
          canary: { steps: [5, 5, 50, 75] },
        },
      },
      security: 'none',
      labels: { product: 'actions', component: 'jest' },
      environments: {
        production: {
          'min-instances': 0,
          'domain-mappings': ['example.com'],
          env: {},
        },
        staging: {
          'min-instances': 0,
          'domain-mappings': ['example.dev'],
          env: {},
        },
      },
    };

    loadServiceDefinition.mockReturnValueOnce(serviceDefBadSteps);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({ project: 'clan-name', env: 'prod' });
    setupGcloud.mockResolvedValueOnce('project-id');

    await expect(action()).rejects.toThrow(
      'canary steps must each increase by at least 5',
    );
  });

  test('It will not register automatic canary when serve-traffic is true', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    const serviceDefNoCanary = {
      'cloud-run': {
        service: 'service-name',
        resources: { cpu: 1, memory: '512Mi' },
        protocol: 'http',
        scaling: { concurrency: 40 },
        traffic: { 'static-egress-ip': false },
      },
      security: 'none',
      labels: { product: 'actions', component: 'jest' },
      environments: {
        production: {
          'min-instances': 0,
          'max-instances': 10,
          'domain-mappings': ['example.com'],
          env: {},
        },
        staging: {
          'min-instances': 0,
          'max-instances': 1,
          'domain-mappings': ['example.dev'],
          env: {},
        },
      },
    };

    loadServiceDefinition.mockReturnValueOnce(serviceDefNoCanary);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({ project: 'clan-name', env: 'prod' });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(true);
    setupGcloud.mockResolvedValueOnce('project-id');
    publishPolicies.mockResolvedValueOnce();
    runScan.mockResolvedValueOnce();

    await action();

    expect(getPreviousRevision).not.toHaveBeenCalled();
    expect(registerAutomaticCanary).not.toHaveBeenCalled();
  });

  test('It will send loadbalancer deploy request', async () => {
    core.getInput
      .mockReturnValueOnce('service-account')
      .mockReturnValueOnce('clan-service-account')
      .mockReturnValueOnce('cloud-run.yaml')
      .mockReturnValueOnce('gcr.io/project/image:tag');
    loadCredentials
      .mockResolvedValueOnce('envoy-certs')
      .mockResolvedValueOnce('internal-key')
      .mockResolvedValueOnce('internal-cert');

    const serviceDefPathmappings = {
      'cloud-run': {
        service: 'service-name',
        resources: {
          cpu: 1,
          memory: '512Mi',
        },
        protocol: 'http',
        scaling: {
          concurrency: 40,
          schedule: [
            {
              'scale-hours': '08:00-20:00',
            },
          ],
        },
        'request-logs': {
          'cloud-run': false,
          'load-balancer': true,
        },
      },
      security: {
        consumers: {
          'service-accounts': ['some-account'],
          audiences: ['some-audience'],
        },
      },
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
          'domain-mappings': ['example.com'],
          'path-mappings': [
            {
              paths: ['/login/*'],
              service: 'some-service',
              'path-rewrite': '/',
            },
            {
              paths: ['/bucket/*'],
              bucket: 'some-bucket',
              'path-rewrite': '/',
            },
          ],
        },
        staging: {
          'min-instances': 1,
          'max-instances': 1,
          env: {},
          'domain-mappings': ['example.com'],
        },
      },
    };

    loadServiceDefinition.mockReturnValueOnce(serviceDefPathmappings);
    getImageWithSha256.mockResolvedValueOnce('gcr.io/project/image@sha256:1');
    projectInfo.mockReturnValueOnce({
      project: 'clan-name',
      env: 'prod',
    });
    buildManifest.mockResolvedValueOnce();
    deploy.mockResolvedValueOnce(true);
    setupGcloud.mockResolvedValueOnce('project-id');
    publishPolicies.mockResolvedValueOnce();
    runScan.mockResolvedValueOnce();
    await action();
    expect(sendScaleSetup).toHaveBeenCalledTimes(1);
    expect(sendDeployInfo).toHaveBeenCalledTimes(1);
  });
});
