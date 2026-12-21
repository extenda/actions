import { describe, expect, test } from 'vitest';

import {
  isValidCron,
  validateCloudRunJob,
} from '../../src/cloudrun-job/validate.js';

const spec = (job = {}, rest = {}) => ({
  'cloudrun-job': { job: 'my-job', cpu: 1, memory: '512Mi', ...job },
  labels: { component: 'c', product: 'p' },
  ...rest,
});

describe('validateCloudRunJob', () => {
  test('accepts a minimal job', () => {
    expect(validateCloudRunJob(spec())).toEqual([]);
  });

  test('accepts a complete job with a schedule', () => {
    const errors = validateCloudRunJob(
      spec({
        timeout: 900,
        'max-retries': 1,
        parallelism: 2,
        tasks: 4,
        env: { KEY: 'value', SECRET: 'sm://*/secret' },
        secrets: { OTHER: 'other-secret' },
        schedule: { cron: '0 6 * * *', 'time-zone': 'Europe/Stockholm' },
      }),
    );
    expect(errors).toEqual([]);
  });

  test.each(['job', 'cpu', 'memory'])('names the missing field %s', (field) => {
    const s = spec();
    delete s['cloudrun-job'][field];
    expect(validateCloudRunJob(s)).toContain(
      `cloudrun-job.${field} is required`,
    );
  });

  test('requires labels', () => {
    const s = spec();
    delete s.labels;
    expect(validateCloudRunJob(s)).toContain('labels is required');
  });

  test.each([
    'domain-mappings',
    'path-mappings',
    'traffic',
    'canary',
    'scaling',
    'security',
    'cloud-armor',
  ])('rejects %s in the job block', (setting) => {
    const errors = validateCloudRunJob(spec({ [setting]: {} }));
    expect(errors).toContain(
      `cloudrun-job.${setting} is not supported for cloudrun-job`,
    );
  });

  test.each(['security', 'environments', 'traffic'])(
    'rejects top level %s',
    (setting) => {
      expect(validateCloudRunJob(spec({}, { [setting]: 'none' }))).toContain(
        `${setting} is not supported for cloudrun-job`,
      );
    },
  );

  test('rejects cloud-run and kubernetes next to a job', () => {
    expect(validateCloudRunJob(spec({}, { 'cloud-run': {} }))[0]).toContain(
      'cloud-run cannot be combined',
    );
    expect(validateCloudRunJob(spec({}, { kubernetes: {} }))[0]).toContain(
      'kubernetes cannot be combined',
    );
  });

  test('names schedule.cron when it is invalid', () => {
    const errors = validateCloudRunJob(spec({ schedule: { cron: '* * *' } }));
    expect(errors.join('\n')).toContain('cloudrun-job.schedule.cron');
  });

  test('names schedule.cron when it is missing', () => {
    const errors = validateCloudRunJob(spec({ schedule: {} }));
    expect(errors).toContain('cloudrun-job.cron is required');
  });

  test('rejects an invalid time zone', () => {
    const errors = validateCloudRunJob(
      spec({ schedule: { cron: '* * * * *', 'time-zone': 'Nowhere/Land' } }),
    );
    expect(errors.join('\n')).toContain('schedule.time-zone');
  });

  test('rejects unknown settings and bad values', () => {
    const errors = validateCloudRunJob(spec({ cpu: 100, bogus: true }));
    expect(errors.some((e) => e.includes('cloudrun-job.cpu'))).toBe(true);
    expect(errors.some((e) => e.includes('bogus'))).toBe(true);
  });

  test('rejects a non-object block', () => {
    expect(validateCloudRunJob({ 'cloudrun-job': 'x', labels: {} })).toContain(
      'cloudrun-job must be an object',
    );
  });

  test('isValidCron', () => {
    expect(isValidCron('*/5 * * * *')).toBe(true);
    expect(isValidCron('0 6 * * MON-FRI')).toBe(true);
    expect(isValidCron('* * * *')).toBe(false);
    expect(isValidCron('* * * * * *')).toBe(false);
    expect(isValidCron(5)).toBe(false);
  });
});
