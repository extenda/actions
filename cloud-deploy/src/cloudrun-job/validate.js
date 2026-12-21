import { validate } from 'jsonschema';

import jsonSchema from '../utils/cloud-deploy.schema.json';

const KIND = 'cloudrun-job';

// Settings that only make sense for a service. Jobs have no HTTP traffic,
// domains, load balancer, scaling or sidecars and are internal only.
const UNSUPPORTED_SETTINGS = [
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
];

const CRON_FIELD = /^[0-9A-Za-z*,/?\-#LW]+$/;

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

/**
 * Validate a cloud-deploy.yaml that has a cloudrun-job block.
 * @param {object} spec the parsed service definition
 * @returns {string[]} error messages, empty if the definition is valid
 */
const validateCloudRunJob = (spec) => {
  const errors = [];
  const job = spec[KIND];

  for (const other of ['cloud-run', 'kubernetes']) {
    if (spec[other]) {
      errors.push(`${other} cannot be combined with ${KIND}`);
    }
  }

  // Unsupported settings, both at the top level and inside the job block.
  const jobKeys = job && typeof job === 'object' ? Object.keys(job) : [];
  for (const setting of UNSUPPORTED_SETTINGS) {
    if (setting in spec) {
      errors.push(`${setting} is not supported for ${KIND}`);
    }
    if (jobKeys.includes(setting)) {
      errors.push(`${KIND}.${setting} is not supported for ${KIND}`);
    }
  }
  if (!spec.labels) {
    errors.push('labels is required');
  }
  if (!job || typeof job !== 'object') {
    errors.push(`${KIND} must be an object`);
    return errors;
  }

  // Everything else in the block is checked against the job schema, which
  // names the offending field in each message.
  const result = validate(
    Object.fromEntries(
      Object.entries(job).filter(
        ([key]) => !UNSUPPORTED_SETTINGS.includes(key),
      ),
    ),
    {
      ...jsonSchema.definitions.CloudRunJob,
      definitions: jsonSchema.definitions,
    },
    { propertyName: KIND },
  );
  for (const error of result.errors) {
    if (error.name === 'required') {
      errors.push(`${KIND}.${error.argument} is required`);
    } else {
      errors.push(
        `${error.property.replace('instance', KIND)} ${error.message}`,
      );
    }
  }

  if (job.schedule) {
    if (job.schedule.cron !== undefined && !isValidCron(job.schedule.cron)) {
      const message = `${KIND}.schedule.cron must be a cron expression with five fields, got '${job.schedule.cron}'`;
      if (!errors.some((e) => e.startsWith(`${KIND}.schedule.cron`))) {
        errors.push(message);
      }
    }
    const timeZone = job.schedule['time-zone'];
    if (timeZone !== undefined && !isValidTimeZone(timeZone)) {
      errors.push(
        `${KIND}.schedule.time-zone '${timeZone}' is not a valid time zone`,
      );
    }
  }
  return errors;
};

export { isValidCron, KIND, validateCloudRunJob };
