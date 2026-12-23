## ADDED Requirements

### Requirement: Cloud Run job deployment
cloud-deploy SHALL create or update a Cloud Run job with `gcloud run jobs deploy` when cloud-deploy.yaml has a top-level `cloudrun-job` block, on staging and prod, in a code path separate from services.
It SHALL use the service account `<job>@<project>.iam.gserviceaccount.com`, SHALL NOT deploy a Cloud Run service and SHALL NOT execute the job.
The image scan SHALL run as for services.

#### Scenario: New or changed job
- **WHEN** a valid `cloudrun-job` block is deployed, whether the job exists or not
- **THEN** the job is created or updated and no service is deployed and `jobs execute` is not called

#### Scenario: No routing
- **WHEN** a job is deployed
- **THEN** no load balancer, domain mapping, traffic or canary request is made

### Requirement: Job validation
The schema SHALL reject `domain-mappings`, `path-mappings`, `traffic`, `canary`, `scaling`, `security` and Cloud Armor settings in a job block with a message saying the setting is not supported for jobs.
A missing required field SHALL fail validation and name the field.
An invalid `schedule.cron` SHALL fail validation and name the `schedule` field.

#### Scenario: Unsupported setting
- **WHEN** a job block contains `traffic`
- **THEN** validation fails with `traffic is not supported for cloudrun-job`

#### Scenario: Invalid cron
- **WHEN** `schedule.cron` is `* * *`
- **THEN** validation fails naming `schedule.cron`

### Requirement: Registration and schedule
On prod, after a successful job deploy, cloud-deploy SHALL register the job in Service Manager with `POST /cloudrun-jobs` (type `cloudrun-job`).
When `schedule` is set it SHALL call `POST /resources/google/scheduler` to create or update a Scheduler job named `<job>-trigger` that POSTs to `https://run.googleapis.com/v2/projects/<p>/locations/<r>/jobs/<job>:run` with OAuth from the job service account, using the cron and time zone (default UTC).
Without `schedule` no scheduler call is made.
A failure of the job deploy, the registration or the scheduler call SHALL fail the pipeline with an error naming that step.

#### Scenario: With schedule
- **WHEN** the prod deploy succeeds and `schedule` is set
- **THEN** registration and the scheduler call are made

#### Scenario: Without schedule
- **WHEN** the prod deploy succeeds and no `schedule` is set
- **THEN** the job is registered and no scheduler call is made

#### Scenario: Step failure
- **WHEN** the scheduler call fails
- **THEN** the pipeline fails with an error naming the Cloud Scheduler step
