import * as core from '@actions/core';
import { setupGcloud, withGcloud } from 'setup-gcloud/src/index.js';

import projectInfo from '../../cloud-run/src/project-info.js';
import { failIfNotTrunkBased } from '../../utils/src/index.js';
import { deployCloudRunJob } from './cloudrun-job/index.js';
import buildManifest from './manifests/build-manifest.js';
import { imageTag as collectorVersion } from './manifests/collector-sidecar.js';
import deploy from './manifests/deploy.js';
import getImageWithSha256 from './manifests/image-sha256.js';
import { securityVersion } from './manifests/security-sidecar.js';
import publishPolicies from './policies/publish-policies.js';
import { getCanaryConfig } from './utils/canary-config.js';
import {
  getNewRevision,
  getOtherActiveRevisions,
  getPreviousRevision,
} from './utils/canary-revisions.js';
import checkPolicyExists from './utils/cloud-armor.js';
import readSecret from './utils/load-credentials.js';
import {
  refreshCanaryStatus,
  registerAutomaticCanary,
  sendDeployInfo,
  sendDeployRequest,
  sendScaleSetup,
} from './utils/send-request.js';
import loadServiceDefinition from './utils/service-definition.js';
import supersedeCanary from './utils/supersede-canary.js';
import runScan from './utils/vulnerability-scanning.js';

const action = async () => {
  const serviceAccountKeyPipeline = core.getInput('secrets-account-key', {
    required: true,
  });
  const serviceAccountKeyCICD = core.getInput('service-account-key', {
    required: true,
  });
  const serviceFile =
    core.getInput('service-definition') || 'cloud-deploy.yaml';
  const userImage = core.getInput('image', { required: true });
  const updateDns = core.getInput('update-dns');

  // Only migrate DNS if explicitly set to always.
  const migrate = `${updateDns}`.trim().toLowerCase() === 'always';
  core.info(`update-dns set to '${updateDns}' results in migrate=${migrate}`);

  failIfNotTrunkBased();

  // Ensure our gcloud is available and installed.
  const projectID = await setupGcloud(serviceAccountKeyCICD, 'latest', true);

  const { project: clanName, env } = projectInfo(projectID);

  const deployYaml = loadServiceDefinition(serviceFile);

  // Cloud Run jobs have a separate code path: no certificates, canary,
  // manifests, scaling or load balancer.
  if (deployYaml['cloudrun-job']) {
    const jobImage = await getImageWithSha256(userImage);
    core.info(`Provided image ${userImage} resolved to ${jobImage}`);
    await deployCloudRunJob({
      deployYaml,
      image: jobImage,
      projectID,
      env,
      serviceAccountKey: serviceAccountKeyCICD,
    });
    return;
  }

  const [
    http2Certificate,
    internalHttpsCertificateKey,
    internalHttpsCertificateCrt,
  ] = await withGcloud(serviceAccountKeyPipeline, async () => [
    await readSecret(
      serviceAccountKeyPipeline,
      env,
      'envoy-http2-certs',
      'HTTPS_CERTIFICATES',
    ),
    await readSecret(
      serviceAccountKeyPipeline,
      env,
      'internal-https-certs-key',
      'INTERNAL_HTTPS_CERTIFICATES_KEY',
    ),
    await readSecret(
      serviceAccountKeyPipeline,
      env,
      'internal-https-certs-crt',
      'INTERNAL_HTTPS_CERTIFICATES_CRT',
    ),
    await readSecret(
      serviceAccountKeyPipeline,
      env,
      'sec-launchdarkly-sdk-key',
      'SEC_LAUNCHDARKLY_SDK_KEY',
    ),
  ]);

  const {
    'cloud-run': cloudrun,
    kubernetes,
    environments,
    security,
    labels,
  } = deployYaml;

  const image = await getImageWithSha256(userImage);
  core.info(`Provided image ${userImage} resolved to ${image}`);

  const {
    timeout = 300,
    type = 'cloud-run',
    service: serviceName,
    protocol,
    'internal-traffic': internalTraffic = true,
    scaling,
    monitoring,
    traffic = {},
    'request-logs': { 'load-balancer': enableLoadBalancerLogs = false } = {},
  } = kubernetes || cloudrun;

  const { staging, production } = environments;

  const { consumers, 'cloud-armor': cloudArmor } =
    security === 'none' ? {} : security || {};

  const { 'service-accounts': IAMServiceAccounts = [] } = consumers || {};

  const { 'policy-name': cloudArmorPolicy = undefined } = cloudArmor || {};

  const {
    'static-egress-ip': staticEgress = true,
    'serve-traffic': serveTrafficFlag = true,
    canary: trafficCanary = null,
  } = traffic;

  const {
    enabled: isNewCanary,
    steps: canarySteps,
    configuredSteps,
    slackChannel: canarySlackChannel,
  } = getCanaryConfig(trafficCanary);

  if (configuredSteps) {
    for (let i = 1; i < configuredSteps.length; i++) {
      if (configuredSteps[i] - configuredSteps[i - 1] < 5) {
        throw new Error(
          `canary steps must each increase by at least 5: ${configuredSteps[i - 1]} → ${configuredSteps[i]}`,
        );
      }
    }
  }
  const serveTraffic = isNewCanary ? false : serveTrafficFlag;

  if (!cloudrun && consumers) {
    throw new Error('Consumers security configuration is only for cloud-run');
  }

  // fail early if cloud armor policy doesn't exist
  if (cloudArmorPolicy) {
    await checkPolicyExists(cloudArmorPolicy, projectID);
  }

  const {
    'domain-mappings': domainMappings,
    'path-mappings': pathMappings = [],
    'min-instances': minInstances,
  } = env === 'staging' ? staging : production;

  const domainMappingsClone = [].concat(domainMappings);
  const platformGKE = !cloudrun;

  // Trivvy scanning
  if (process.platform !== 'win32') {
    if (env !== 'staging' || projectID === 'quotes-staging-ccdf') {
      await runScan(
        serviceAccountKeyCICD,
        image,
        serviceName,
        labels,
        projectID,
      );
    }
  }

  // Automatic canary needs a previous revision to fall back to. On a first
  // deploy there is none, so skip canary and serve 100% traffic right away.
  let previousRevision = null;
  let firstDeploy = false;
  if (isNewCanary && env === 'prod' && !platformGKE) {
    const previous = await getPreviousRevision(
      serviceName,
      projectID,
      'europe-west1',
    );
    if (previous.firstDeploy) {
      core.info(
        `Canary skipped: no active revision found for ${serviceName} (first deploy). Deploying with 100% traffic.`,
      );
      firstDeploy = true;
    } else {
      previousRevision = previous.revision;
      // A canary that has not taken its first step is Active at 0% next to
      // the revision serving 100%, and fails the active revisions check.
      const pending = previousRevision
        ? await getOtherActiveRevisions(
            serviceName,
            projectID,
            'europe-west1',
            previousRevision,
          )
        : [];
      if (previousRevision && pending.length === 0) {
        core.info(`Canary: previous revision is ${previousRevision}`);
      } else {
        if (previousRevision) {
          core.info(
            `Canary: ${pending.join(', ')} still active next to ${previousRevision} at 100% traffic`,
          );
        }
        previousRevision = await supersedeCanary({
          service: serviceName,
          project: projectID,
          region: 'europe-west1',
          supersededBy: /^[0-9a-f]{7,40}$/.test(process.env.GITHUB_SHA ?? '')
            ? process.env.GITHUB_SHA
            : undefined,
        });
        core.info(`Canary: previous revision is ${previousRevision}`);
      }
    }
  }
  const effectiveServeTraffic = firstDeploy ? true : serveTraffic;

  // setup manifests (hpa, deploy, negs)
  const version = new Date().getTime();

  core.info('Build manifests');
  await buildManifest(
    image,
    deployYaml,
    projectID,
    clanName,
    env,
    timeout,
    http2Certificate,
    internalHttpsCertificateCrt,
    internalHttpsCertificateKey,
    serviceAccountKeyCICD,
    effectiveServeTraffic,
  );

  await publishPolicies(
    serviceName,
    env,
    userImage.split(':')[1] || version,
    deployYaml,
  );

  core.info('Run cloud-deploy');
  const succesfulDeploy = await deploy(
    projectID,
    serviceName,
    version,
    platformGKE,
    IAMServiceAccounts,
  );

  if (succesfulDeploy) {
    // Setup scaling scheduler
    if (scaling.schedule && env === 'prod' && minInstances > 0) {
      const requests = [];
      for (const schedule of scaling.schedule) {
        // check region match once region is implemented
        const [scaleUp, scaleDown] = schedule['scale-hours'].split('-');
        requests.push(
          sendScaleSetup(
            serviceName,
            projectID,
            'europe-west1',
            platformGKE ? 'kubernetes' : 'cloudrun',
            minInstances,
            scaleUp,
            scaleDown,
          ),
        );
      }
      await Promise.all(requests);
    }
    // Send deploy information when deployed to production
    if (env === 'prod') {
      const requests = [];
      const timestamp = new Date().toISOString();
      const githubRepository = `https://github.com/${process.env.GITHUB_REPOSITORY}`;
      const githubSHA = process.env.GITHUB_SHA;
      const slackChannel = await readSecret(
        serviceAccountKeyCICD,
        env,
        'clan_slack_channel',
        'CLAN_SLACK_CHANNEL',
      );

      requests.push(
        sendDeployInfo({
          service: serviceName,
          timestamp,
          version,
          projectid: projectID,
          githubrepository: githubRepository,
          githubsha: githubSHA,
          slackchannel: slackChannel,
          image,
        }),
      );

      if (!effectiveServeTraffic) {
        const serviceInfo = {
          service: serviceName,
          project: projectID,
        };
        requests.push(refreshCanaryStatus(serviceInfo));
      }

      await Promise.all(requests);
    }

    // new traffic.canary config — register automatic canary for prod only
    if (isNewCanary && env === 'prod' && !platformGKE && previousRevision) {
      const newRevision = await getNewRevision(
        serviceName,
        projectID,
        'europe-west1',
      );
      if (newRevision) {
        const resolvedSlackChannel =
          canarySlackChannel ||
          (await readSecret(
            serviceAccountKeyCICD,
            env,
            'clan_slack_channel',
            'CLAN_SLACK_CHANNEL',
          ).catch(() => '#platform-notifications'));
        await registerAutomaticCanary({
          project: projectID,
          service: serviceName,
          region: 'europe-west1',
          revision: newRevision,
          previousRevision,
          steps: canarySteps,
          slackChannel: resolvedSlackChannel,
        });
      }
    }

    const deployData = {
      serviceName,
      projectID,
      platform: platformGKE ? 'kubernetes' : 'cloud-run',
      type,
      protocol,
      timeout,
      region: 'europe-west1',
      migrate,
      cloudArmorPolicy,
      internalTraffic,
      loggingSampleRate: enableLoadBalancerLogs ? 1 : 0,
      domainMappings: domainMappingsClone,
      pathMappings,
      staticEgress,
      securityVersion: security === 'none' ? 'none' : securityVersion(security),
      collectorVersion: monitoring ? collectorVersion(monitoring) : 'none',
    };

    Object.keys(deployData).forEach((key) =>
      deployData[key] === undefined ? delete deployData[key] : {},
    );
    if (pathMappings) {
      for (const pathMap of pathMappings) {
        if (pathMap.service) {
          pathMap.target = `service/${pathMap.service}`;
          delete pathMap.service;
        }
        if (pathMap.bucket) {
          pathMap.target = `bucket/${pathMap.bucket}`;
          delete pathMap.bucket;
        }
        if (pathMap['path-rewrite']) {
          pathMap.rewrite = pathMap['path-rewrite'];
          delete pathMap['path-rewrite'];
        }
      }
    }
    await sendDeployRequest(deployData);
  } else {
    throw new Error(
      'Deployment failed! Check container logs and status for error!',
    );
  }
};

export default action;
