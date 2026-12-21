## Why

Cloud-deploy deploys only Cloud Run services and Kubernetes workloads.
Teams also need Cloud Run jobs: no HTTP traffic, domains or load balancer, internal only, optionally started by Cloud Scheduler.

## What Changes

- **Schema:** a third top-level `oneOf` branch `cloudrun-job` in `cloud-deploy/src/utils/cloud-deploy.schema.json`.
  Settings: `image`, `cpu`, `memory`, `timeout`, `max-retries`, `parallelism`, `tasks`, `env`, `secrets`, optional `schedule {cron, time-zone}`.
  The service account is not a setting: it is `<job>@<project>.iam.gserviceaccount.com`.
- **Unsupported settings:** `domain-mappings`, `path-mappings`, `traffic`, `canary`, `scaling`, `security`, `cloud-armor` in a job block are rejected by a custom validation step with the message `<setting> is not supported for cloudrun-job`.
  A missing required field names the field; an invalid cron names `schedule.cron`.
- **Deploy:** an early branch in `cloud-deploy/src/index.js` calls a new module `cloud-deploy/src/cloudrun-job/`.
  It runs `gcloud run jobs deploy` (creates or updates) on staging and prod, region europe-west1, and never `jobs execute`.
  No canary, scaling, manifests or `/loadbalancer/deploy`.
  The Trivy scan runs as for services (same condition, same `runScan` and `getImageWithSha256`).
- **Registration and schedule (prod only):** `send-request.js` gets `sendJobRequest` (`POST /cloudrun-jobs`) and `sendSchedulerRequest` (`POST /resources/google/scheduler`, HTTP target `https://run.googleapis.com/v2/projects/<p>/locations/<r>/jobs/<job>:run`, POST, OAuth with the job service account, scheduler name `<job>-trigger`).
  The scheduler call is made only when `schedule` is set.
  Each helper throws an error naming its step (`Cloud Run job deploy`, `Service Manager registration`, `Cloud Scheduler`) and the pipeline fails.
- **Plan:** `cloud-deploy-plan` shows the job (image, resources, schedule) with no traffic or canary notices.
- **Docs and build:** update `cloud-deploy/README.md`, `schema_doc.md`; rebuild `dist` of both actions.
- Companion change in `hiiretail-platform-api` (same change id): job endpoint and OAuth for the scheduler.

Out of scope: Cloud functions, security authz type, deleting jobs, executing the job, creating the service account or IAM (tf-infra-gcp), changes to cloud-run and kubernetes behaviour, hiiretail-platform-worker.

## Impact

- Affected: `cloud-deploy/src/index.js`, `src/cloudrun-job/` (new), `src/utils/cloud-deploy.schema.json`, `send-request.js`, `cloud-deploy-plan/src/deploy-info.js`, `create-comment.js`, tests, docs, `dist`.
- Existing cloud-run and kubernetes tests stay unchanged.
- Prerequisite (tf-infra-gcp): the job-named service account needs permission to run the job (`run.jobs.run`, for example `roles/run.invoker` on the job) and to be used by Cloud Scheduler.

## Decisions and assumptions (confirm)

1. Registration and scheduler call are prod only, as the platform API exists only in prod; staging gets the job deploy only.
2. `security` and `environments` are NOT required in a job block (`security` is rejected).
   `labels` stays required, as for services.
3. `env` and `secrets` mirror the cloud-run `environment` / `secrets` schema (check the existing definitions and reuse them).
4. Jobs reuse the `services` table with type `cloudrun-job`; see the platform-api design.
