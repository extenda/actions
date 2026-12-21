import { describe, expect, test } from 'vitest';

import {
  buildDeployArgs,
  serviceAccountEmail,
} from '../../src/cloudrun-job/job-args.js';

const labels = { component: 'c', product: 'p' };

describe('buildDeployArgs', () => {
  test('builds a jobs deploy command with defaults', () => {
    const args = buildDeployArgs(
      { job: 'my-job', cpu: 1, memory: '512Mi' },
      'gcr.io/p/img@sha256:1',
      'clan-prod-1234',
      labels,
    );
    expect(args.slice(0, 4)).toEqual(['run', 'jobs', 'deploy', 'my-job']);
    expect(args).toEqual(
      expect.arrayContaining([
        '--image=gcr.io/p/img@sha256:1',
        '--project=clan-prod-1234',
        '--region=europe-west1',
        '--service-account=my-job@clan-prod-1234.iam.gserviceaccount.com',
        '--cpu=1',
        '--memory=512Mi',
        '--task-timeout=600s',
        '--max-retries=3',
        '--tasks=1',
        '--clear-env-vars',
        '--clear-secrets',
      ]),
    );
    expect(args.join(' ')).not.toContain('--parallelism');
    expect(args).not.toContain('execute');
  });

  test('sets parallelism, env vars and secrets', () => {
    const args = buildDeployArgs(
      {
        job: 'j',
        cpu: 2,
        memory: '1Gi',
        timeout: 60,
        'max-retries': 0,
        parallelism: 3,
        tasks: 5,
        env: { A: '1,2', B: 'sm://*/b-secret', C: 'sm://clan-prod-1234/c' },
        secrets: { D: 'd-secret' },
      },
      'img',
      'clan-prod-1234',
      labels,
    );
    expect(args).toContain('--parallelism=3');
    expect(args).toContain('--task-timeout=60s');
    expect(args).toContain('--max-retries=0');
    expect(args).toContain('--tasks=5');
    expect(args).toContain('--set-env-vars=^@^A=1,2');
    expect(args).toContain(
      '--set-secrets=B=b-secret:latest,C=c:latest,D=d-secret:latest',
    );
    expect(args).toContain(
      '--labels=iso-country=global,tenant-alias=multi-tenant,component=c,product=p',
    );
  });

  test('rejects cross-project secrets', () => {
    expect(() =>
      buildDeployArgs(
        { job: 'j', cpu: 1, memory: '1Gi', env: { A: 'sm://other/x' } },
        'img',
        'clan-prod-1234',
        labels,
      ),
    ).toThrow(/Cross-project/);
  });

  test('derives the service account from the job name', () => {
    expect(serviceAccountEmail('a', 'p')).toBe('a@p.iam.gserviceaccount.com');
  });
});
