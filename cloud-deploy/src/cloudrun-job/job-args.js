const REGION = 'europe-west1';
const ENV_DELIMITER = '^@^';

const serviceAccountEmail = (jobName, projectID) =>
  `${jobName}@${projectID}.iam.gserviceaccount.com`;

// sm://*/name and sm://<project>/name both name a secret in the job project.
const secretName = (value, projectID) => {
  const match = /^sm:\/\/([^/]+)\/(.+)$/.exec(value);
  if (!match) {
    return value;
  }
  const [, project, name] = match;
  if (project !== '*' && project !== projectID) {
    throw new Error(
      `Cross-project secret reference '${value}' is not supported for cloudrun-job`,
    );
  }
  return name;
};

const splitEnv = (projectID, env = {}, secrets = {}) => {
  const plain = {};
  const secret = {};
  for (const [key, value] of Object.entries(env)) {
    if (String(value).startsWith('sm://')) {
      secret[key] = secretName(value, projectID);
    } else {
      plain[key] = String(value);
    }
  }
  for (const [key, value] of Object.entries(secrets)) {
    secret[key] = secretName(value, projectID);
  }
  return { plain, secret };
};

const buildLabels = (labels = {}) =>
  Object.entries({
    'iso-country': 'global',
    'tenant-alias': 'multi-tenant',
    ...labels,
  }).map(([key, value]) => `${key}=${value}`);

/**
 * Build the arguments for `gcloud run jobs deploy`, which creates the job
 * or updates it if it already exists. It never executes the job.
 */
const buildDeployArgs = (job, image, projectID, labels) => {
  const {
    job: name,
    cpu,
    memory,
    timeout = 600,
    'max-retries': maxRetries = 3,
    parallelism,
    tasks = 1,
  } = job;
  const { plain, secret } = splitEnv(projectID, job.env, job.secrets);

  const args = [
    'run',
    'jobs',
    'deploy',
    name,
    `--image=${image}`,
    `--project=${projectID}`,
    `--region=${REGION}`,
    `--service-account=${serviceAccountEmail(name, projectID)}`,
    `--cpu=${cpu}`,
    `--memory=${memory}`,
    `--task-timeout=${timeout}s`,
    `--max-retries=${maxRetries}`,
    `--tasks=${tasks}`,
    `--labels=${buildLabels(labels).join(',')}`,
  ];
  if (parallelism !== undefined) {
    args.push(`--parallelism=${parallelism}`);
  }

  const envPairs = Object.entries(plain).map(([k, v]) => `${k}=${v}`);
  args.push(
    envPairs.length > 0
      ? `--set-env-vars=${ENV_DELIMITER}${envPairs.join('@')}`
      : '--clear-env-vars',
  );
  const secretPairs = Object.entries(secret).map(
    ([k, name]) => `${k}=${name}:latest`,
  );
  args.push(
    secretPairs.length > 0
      ? `--set-secrets=${secretPairs.join(',')}`
      : '--clear-secrets',
  );
  return args;
};

export { buildDeployArgs, REGION, serviceAccountEmail };
