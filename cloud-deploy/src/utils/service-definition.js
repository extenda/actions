import fs from 'node:fs';

import * as core from '@actions/core';
import { validate } from 'jsonschema';
import yaml from 'yaml';

import { KIND, validateCloudRunJob } from '../cloudrun-job/validate.js';
import jsonSchema from './cloud-deploy.schema.json';

const validateSchema = (serviceFile, spec) => {
  if (spec && typeof spec === 'object' && KIND in spec) {
    const errors = validateCloudRunJob(spec);
    if (errors.length > 0) {
      const message = `${serviceFile} is not valid.\n${errors.join('\n')}`;
      core.error(message);
      throw new Error(message);
    }
  }
  const result = validate(spec, jsonSchema, { nestedErrors: true });
  if (!result.valid) {
    const message = `${serviceFile} is not valid.\n${result.toString()}`;
    core.error(message);
    throw new Error(message);
  }
};

const loadServiceDefinition = (serviceFile) => {
  if (!fs.existsSync(serviceFile)) {
    throw Error(`Service specification file not found: ${serviceFile}`);
  }
  core.info(`Load service specification from ${serviceFile}`);
  const spec = yaml.parse(fs.readFileSync(serviceFile, 'utf8'), {
    merge: true,
  });
  validateSchema(serviceFile, spec);
  return spec;
};

export default loadServiceDefinition;
