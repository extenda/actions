import nock from 'nock';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { execGcloud } from '../../setup-gcloud/src/index.js';
import getDeployInfo from '../src/deploy-info.js';

vi.mock('../../setup-gcloud/src/index.js');

let token;

const DISABLED = {
  enabled: false,
  steps: [10, 25, 50, 75, 100],
  slackChannel: undefined,
};

beforeEach(async () => {
  execGcloud.mockResolvedValueOnce('token');
  token = await execGcloud(['auth', 'print-identity-token'], 'gcloud', true);
});

afterEach(() => {
  nock.cleanAll();
});

test('Get deploy info', async () => {
  const scope = nock('https://platform-api.retailsvc.com')
    .post('/info/deploy')
    .once()
    .reply(200, {
      serviceName: 'checkout-service-manager-api',
      updates: false,
      vulnerabilities: false,
    });

  const deployInfo = await getDeployInfo(
    {
      'cloud-run': {
        service: 'testrunner-eu-checkout-api',
        protocol: 'http',
        timeout: 300,
      },
      security: 'none',
      environments: {
        production: {
          'domain-mappings': ['checkout-service-manager.retailsvc.com'],
          'path-mappings': [
            {
              paths: ['/platform-api/health', '/platform-api/health/*'],
              service: 'hiiretail-platform-api',
              'path-rewrite': '/health',
            },
          ],
        },
      },
    },
    'platform-prod-2481',
    token,
  );
  expect(scope.isDone()).toEqual(true);
  expect(deployInfo).toEqual({
    serviceName: 'checkout-service-manager-api',
    updates: false,
    vulnerabilities: false,
    serveTraffic: true,
    canary: DISABLED,
  });
});

test('Get deploy info with canary deployment', async () => {
  const scope = nock('https://platform-api.retailsvc.com')
    .post('/info/deploy')
    .once()
    .reply(200, {
      serviceName: 'checkout-service-manager-api',
      updates: false,
      vulnerabilities: false,
    });

  const deployInfo = await getDeployInfo(
    {
      'cloud-run': {
        service: 'testrunner-eu-checkout-api',
        protocol: 'http',
        timeout: 300,
        traffic: {
          'serve-traffic': false,
        },
      },
      security: 'none',
      environments: {
        production: {
          'domain-mappings': ['checkout-service-manager.retailsvc.com'],
          'path-mappings': [
            {
              paths: ['/platform-api/health', '/platform-api/health/*'],
              service: 'hiiretail-platform-api',
              'path-rewrite': '/health',
            },
          ],
        },
      },
    },
    'platform-prod-2481',
    token,
  );
  expect(scope.isDone()).toEqual(true);
  expect(deployInfo).toEqual({
    serviceName: 'checkout-service-manager-api',
    updates: false,
    vulnerabilities: false,
    serveTraffic: false,
    canary: DISABLED,
  });
});

test('Get deploy info with Kubernetes', async () => {
  const scope = nock('https://platform-api.retailsvc.com')
    .post('/info/deploy')
    .once()
    .reply(200, {
      serviceName: 'checkout-service-manager-api',
      updates: false,
      vulnerabilities: false,
    });

  const deployInfo = await getDeployInfo(
    {
      kubernetes: {
        service: 'testrunner-eu-checkout-api',
        protocol: 'http',
        timeout: 300,
      },
      security: 'none',
      environments: {
        production: {
          'domain-mappings': ['checkout-service-manager.retailsvc.com'],
        },
      },
    },
    'platform-prod-2481',
    token,
  );
  expect(scope.isDone()).toEqual(true);
  expect(deployInfo).toEqual({
    serviceName: 'checkout-service-manager-api',
    updates: false,
    vulnerabilities: false,
    serveTraffic: true,
    canary: DISABLED,
  });
});

const canaryService = (canary, platform = 'cloud-run', extra = {}) => ({
  [platform]: {
    service: 'testrunner-eu-checkout-api',
    protocol: 'http',
    timeout: 300,
    traffic: { canary, ...extra },
  },
  security: 'none',
  environments: { production: { 'domain-mappings': ['a.retailsvc.com'] } },
});

const mockInfo = () =>
  nock('https://platform-api.retailsvc.com')
    .post('/info/deploy')
    .once()
    .reply(200, { serviceName: 'svc', updates: false });

test('Get deploy info with automatic canary', async () => {
  mockInfo();
  const info = await getDeployInfo(
    canaryService(true, 'cloud-run', { 'serve-traffic': true }),
    'platform-prod-2481',
    token,
  );
  expect(info.serveTraffic).toEqual(false);
  expect(info.canary).toEqual({
    enabled: true,
    steps: [10, 25, 50, 75, 100],
    slackChannel: undefined,
  });
});

test('Get deploy info with custom canary steps and Slack channel', async () => {
  mockInfo();
  const info = await getDeployInfo(
    canaryService({ steps: [20, 60], 'slack-channel': 'alerts' }),
    'platform-prod-2481',
    token,
  );
  expect(info.canary).toEqual({
    enabled: true,
    steps: [20, 60, 100],
    slackChannel: 'alerts',
  });
});

test('Get deploy info with canary disabled', async () => {
  mockInfo();
  const info = await getDeployInfo(
    canaryService({ enabled: false }),
    'platform-prod-2481',
    token,
  );
  expect(info.serveTraffic).toEqual(true);
  expect(info.canary.enabled).toEqual(false);
});

test('Canary is not detected for Kubernetes', async () => {
  mockInfo();
  const info = await getDeployInfo(
    canaryService(true, 'kubernetes'),
    'platform-prod-2481',
    token,
  );
  expect(info.canary.enabled).toEqual(false);
});

test('Get deploy info for a cloudrun-job without calling the platform API', async () => {
  const scope = nock('https://platform-api.retailsvc.com')
    .post('/info/deploy')
    .reply(200, {});

  const deployInfo = await getDeployInfo(
    {
      'cloudrun-job': {
        job: 'my-job',
        cpu: 1,
        memory: '512Mi',
        env: { A: '1' },
        schedule: { cron: '0 6 * * *' },
      },
      labels: { component: 'c', product: 'p' },
    },
    'clan-prod-1234',
    token,
  );

  expect(scope.isDone()).toBe(false);
  expect(deployInfo).toMatchObject({
    kind: 'cloudrun-job',
    serviceName: 'my-job',
    envVariables: 1,
    serviceAccount: 'my-job@clan-prod-1234.iam.gserviceaccount.com',
    schedule: { cron: '0 6 * * *', timeZone: 'UTC' },
  });
  expect(deployInfo.canary).toBeUndefined();
  expect(deployInfo.serveTraffic).toBeUndefined();
});
