import { validate } from 'jsonschema';

import jsonSchema from '../utils/cloud-deploy.schema.json';

const KIND = 'cloudrun-job';

// Settings that only make sense for a service. Jobs have no HTTP traffic,
// domains, load balancer, scaling or sidecars and are internal only.
const UNSUPPORTED_SETTINGS = new Set([
  'domain-mappings',
  'path-mappings',
  'traffic',
  'canary',
  'scaling',
  'security',
  'cloud-armor',
  'min-instances',
  'max-instances',
  'sidecars',
  'environments',
]);

const CRON_FIELD = /^[\w*,/?\-#]+$/;

const isValidCron = (cron) => {
  if (typeof cron !== 'string') {
    return false;
  }
  const fields = cron.trim().split(/\s+/);
  return fields.length === 5 && fields.every((f) => CRON_FIELD.test(f));
};

const isValidTimeZone = (timeZone) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
};

const unsupportedErrors = (spec, job) => {
  const errors = [];
  const jobKeys = job && typeof job === 'object' ? Object.keys(job) : [];
  for (const setting of UNSUPPORTED_SETTINGS) {
    if (setting in spec) {
      errors.push(`${setting} is not supported for ${KIND}`);
    }
    if (jobKeys.includes(setting)) {
      errors.push(`${KIND}.${setting} is not supported for ${KIND}`);
    }
  }
  return errors;
};

const schemaErrors = (job) => {
  const result = validate(
    Object.fromEntries(
      Object.entries(job).filter(([key]) => !UNSUPPORTED_SETTINGS.has(key)),
    ),
    {
      ...jsonSchema.definitions.CloudRunJob,
      definitions: jsonSchema.definitions,
    },
    { propertyName: KIND },
  );
  return result.errors.map((error) =>
    error.name === 'required'
      ? `${KIND}.${error.argument} is required`
      : `${error.property.replace('instance', KIND)} ${error.message}`,
  );
};

const scheduleErrors = (schedule, existing) => {
  const errors = [];
  const { cron } = schedule;
  const timeZone = schedule['time-zone'];
  const cronNamed = existing.some((e) => e.startsWith(`${KIND}.schedule.cron`));
  if (cron !== undefined && !cronNamed && !isValidCron(cron)) {
    errors.push(
      `${KIND}.schedule.cron must be a cron expression with five fields, got '${cron}'`,
    );
  }
  if (timeZone !== undefined && !isValidTimeZone(timeZone)) {
    errors.push(
      `${KIND}.schedule.time-zone '${timeZone}' is not a valid time zone`,
    );
  }
  return errors;
};

/**
 * Validate a cloud-deploy.yaml that has a cloudrun-job block.
 * @param {object} spec the parsed service definition
 * @returns {string[]} error messages, empty if the definition is valid
 */
const validateCloudRunJob = (spec) => {
  const job = spec[KIND];
  const errors = ['cloud-run', 'kubernetes']
    .filter((other) => spec[other])
    .map((other) => `${other} cannot be combined with ${KIND}`);
  errors.push(...unsupportedErrors(spec, job));
  if (!spec.labels) {
    errors.push('labels is required');
  }
  if (!job || typeof job !== 'object') {
    errors.push(`${KIND} must be an object`);
    return errors;
  }
  errors.push(...schemaErrors(job));
  if (job.schedule) {
    errors.push(...scheduleErrors(job.schedule, errors));
  }
  return errors;
};

export { isValidCron, KIND, validateCloudRunJob };
