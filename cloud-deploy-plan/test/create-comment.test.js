import { expect, test } from 'vitest';

import createComment from '../src/create-comment.js';

test('It can create a comment for no changes', () => {
  const comment = createComment('cloud-deploy.yaml', {
    serviceName: 'checkout-service-manager-api',
    updates: false,
    vulnerabilities: false,
  });
  expect(comment).toContain('No changes');
});

test('It can create a comment for domain changes', () => {
  const comment = createComment('cloud-deploy.yaml', {
    serviceName: 'checkout-service-manager-api',
    updates: {
      timeout: 600,
      domainMappings: {
        removed: ['checkout-service-manager.retailsvc.com'],
        added: ['csm.retailsvc.com'],
      },
    },
    vulnerabilities: false,
  });
  expect(comment).toContain('Changes to domain mappings');
});

test('It can create a comment for a new service', () => {
  const comment = createComment('cloud-deploy.yaml', {
    serviceName: 'csm-test',
    updates: {
      new: true,
      pathMappings: {
        added: [
          {
            target: 'service/hiiretail-platform-api',
            paths: ['/platform-api/health', '/platform-api/health/*'],
            rewrite: '/health',
            pathid: 1,
          },
        ],
      },
    },
    vulnerabilities: [],
  });
  expect(comment).toContain('is **new**');
});

test('It includes vulnerabilities in comment', () => {
  const comment = createComment('cloud-deploy.yaml', {
    serviceName: 'checkout-app-releases',
    updates: false,
    vulnerabilities: [
      {
        vulnerabilityid: 'CVE-2022-32207',
        severity: 'CRITICAL',
      },
      {
        vulnerabilityid: 'CVE-2022-32221',
        severity: 'CRITICAL',
      },
      {
        vulnerabilityid: 'CVE-2023-23914',
        severity: 'CRITICAL',
      },
      {
        vulnerabilityid: 'CVE-2023-38545',
        severity: 'CRITICAL',
      },
      {
        vulnerabilityid: 'CVE-2022-27404',
        severity: 'CRITICAL',
      },
      {
        vulnerabilityid: 'CVE-2022-1586',
        severity: 'CRITICAL',
      },
      {
        vulnerabilityid: 'CVE-2022-1587',
        severity: 'CRITICAL',
      },
      {
        vulnerabilityid: 'CVE-2022-37434',
        severity: 'CRITICAL',
      },
    ],
  });
  expect(comment).toContain('[CVE-2022-37434]');
});

test('It can create a comment with new and old values in changes', () => {
  const comment = createComment('cloud-deploy.yaml', {
    serviceName: 'checkout-service-manager-api',
    updates: {
      timeout: [600, 300],
    },
    vulnerabilities: false,
  });
  expect(comment).toContain('600 | 300');
});

test('It can create a comment for canary', () => {
  const comment = createComment('cloud-deploy.yaml', {
    serviceName: 'checkout-service-manager-api',
    updates: false,
    serveTraffic: false,
  });
  expect(comment).toContain('> [!NOTE]');
});

test('It can create a comment for automatic canary', () => {
  const comment = createComment('cloud-deploy.yaml', {
    serviceName: 'checkout-service-manager-api',
    updates: false,
    serveTraffic: false,
    canary: { enabled: true, steps: [10, 25, 50, 75, 100] },
  });
  expect(comment).toContain('> [!NOTE]');
  expect(comment).toContain('Automatic canary');
  expect(comment).toContain('10% → 25% → 50% → 75% → 100%');
  expect(comment).toContain('operations.retailsvc.com');
  expect(comment).toContain('first deploy');
  expect(comment).not.toContain('CAUTION');
  expect(comment).not.toContain('Slack');
});

test('It shows the Slack channel for automatic canary', () => {
  const comment = createComment('cloud-deploy.yaml', {
    serviceName: 'checkout-service-manager-api',
    updates: false,
    serveTraffic: false,
    canary: { enabled: true, steps: [20, 100], slackChannel: 'my-alerts' },
  });
  expect(comment).toContain('20% → 100%');
  expect(comment).toContain('`my-alerts`');
});

test('It keeps the CAUTION when canary is disabled', () => {
  const comment = createComment('cloud-deploy.yaml', {
    serviceName: 'checkout-service-manager-api',
    updates: false,
    serveTraffic: true,
    canary: { enabled: false, steps: [10, 25, 50, 75, 100] },
  });
  expect(comment).toContain('> [!CAUTION]');
});

const jobInfo = {
  kind: 'cloudrun-job',
  serviceName: 'my-job',
  cpu: 1,
  memory: '512Mi',
  timeout: 600,
  maxRetries: 3,
  tasks: 1,
  serviceAccount: 'my-job@clan-prod-1234.iam.gserviceaccount.com',
};

test('It shows a cloudrun-job with its schedule and no traffic or canary notices', () => {
  const comment = createComment('cloud-deploy.yaml', {
    ...jobInfo,
    parallelism: 2,
    schedule: { cron: '0 6 * * *', timeZone: 'UTC' },
  });

  expect(comment).toContain(
    'Cloud Run job `my-job` will be created or updated',
  );
  expect(comment).toContain('`0 6 * * *` (UTC)');
  expect(comment).toContain('| Parallelism | 2 |');
  expect(comment).not.toContain('[!CAUTION]');
  expect(comment).not.toContain('[!NOTE]');
  expect(comment).not.toContain('Traffic');
  expect(comment).not.toContain('canary');
});

test('It shows a cloudrun-job without a schedule', () => {
  const comment = createComment('cloud-deploy.yaml', jobInfo);

  expect(comment).toContain('none, triggered manually');
  expect(comment).not.toContain('Parallelism');
});
