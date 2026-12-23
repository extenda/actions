import * as core from '@actions/core';
import axios from 'axios';

import { imageTag as collectorVersion } from '../../cloud-deploy/src/manifests/collector-sidecar.js';
import { securityVersion } from '../../cloud-deploy/src/manifests/security-sidecar.js';
import { getCanaryConfig } from '../../cloud-deploy/src/utils/canary-config.js';

const readProperty = (object, propertyName, defaultValue) => {
  if (propertyName in object) {
    return object[propertyName];
  }
  return defaultValue;
};

const copyInfo = (platform, service, data) => {
  data.platform = platform;
  const o = service[platform];
  data.serviceName = o.service;
  data.protocol = o.protocol || 'http';
  data.timeout = o.timeout || 300;
  data.sessionAffinity = readProperty(o, 'session-affinity', false);
  data.internalTraffic = readProperty(o, 'internal-traffic', true);
  data.collectorVersion = o.monitoring
    ? collectorVersion(o.monitoring)
    : 'none';
  const { traffic: { 'static-egress-ip': staticEgress = true } = {} } = o;
  data.staticEgress = staticEgress;
  const {
    'request-logs': { 'load-balancer': enableLoadBalancerLogs = false } = {},
  } = o;
  data.loggingSampleRate = enableLoadBalancerLogs ? 1 : 0;
};

const pathMappings = (env) => {
  if ('path-mappings' in env) {
    return env['path-mappings'].map((mapping) => {
      let target;
      if ('service' in mapping) {
        target = `service/${mapping.service}`;
      } else if ('bucket' in mapping) {
        target = `bucket/${mapping.bucket}`;
      }
      return {
        target,
        paths: mapping.paths,
        rewrite: mapping['path-rewrite'],
      };
    });
  }
  return [];
};

// A Cloud Run job has no domains, traffic or load balancer, so there is no
// deploy info to fetch from the platform API. Describe the job from the file.
const getJobInfo = (service, projectId) => {
  const {
    job,
    cpu,
    memory,
    timeout = 600,
    'max-retries': maxRetries = 3,
    parallelism,
    tasks = 1,
    env = {},
    secrets = {},
    schedule,
  } = service['cloudrun-job'];
  return {
    kind: 'cloudrun-job',
    serviceName: job,
    projectID: projectId,
    region: 'europe-west1',
    cpu,
    memory,
    timeout,
    maxRetries,
    parallelism,
    tasks,
    envVariables: Object.keys(env).length + Object.keys(secrets).length,
    serviceAccount: `${job}@${projectId}.iam.gserviceaccount.com`,
    schedule: schedule
      ? { cron: schedule.cron, timeZone: schedule['time-zone'] ?? 'UTC' }
      : undefined,
  };
};

const getDeployInfo = async (service, projectId, bearerToken) => {
  if ('cloudrun-job' in service) {
    const info = getJobInfo(service, projectId);
    core.info(`Job info for:\n${JSON.stringify(info, null, 2)}`);
    return info;
  }

  const prod = service.environments.production;

  const { security } = service;
  const {
    security: { 'cloud-armor': { 'policy-name': cloudArmorPolicy } = {} } = {},
  } = service;

  const data = {
    projectID: projectId,
    // prod.regions
    region: 'europe-west1',
    migrate: true,
    domainMappings: prod['domain-mappings'] || [],
    pathMappings: pathMappings(prod),
    cloudArmorPolicy,
    securityVersion: security === 'none' ? 'none' : securityVersion(security),
  };

  if ('cloud-run' in service) {
    copyInfo('cloud-run', service, data);
  } else if ('kubernetes' in service) {
    copyInfo('kubernetes', service, data);
  }

  core.info(`Get deploy info for:\n${JSON.stringify(data, null, 2)}`);

  return axios
    .post('https://platform-api.retailsvc.com/info/deploy', data, {
      headers: {
        authorization: `Bearer ${bearerToken}`,
      },
    })
    .then((response) => {
      const data = response.data;
      core.info(`Deploy info returned:\n${JSON.stringify(data, null, 2)}`);
      const { 'cloud-run': cloudRun } = service;
      const { traffic: { 'serve-traffic': serveTraffic = true } = {} } =
        cloudRun || {};
      // Automatic canary applies to Cloud Run only.
      const { enabled, steps, slackChannel } = getCanaryConfig(
        cloudRun?.traffic?.canary,
      );
      return {
        ...data,
        serveTraffic: enabled ? false : serveTraffic,
        canary: { enabled, steps, slackChannel },
      };
    })
    .catch((err) => {
      core.error(`${err.message}:\n${err.response.data}`);
      throw err;
    });
};

export default getDeployInfo;
