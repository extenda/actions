## ADDED Requirements

### Requirement: Plan comment for jobs
`cloud-deploy-plan` SHALL show a `cloudrun-job` in the plan comment (image, resources, schedule) and SHALL NOT show traffic or canary notices for it.

#### Scenario: Job in pull request
- **WHEN** a pull request adds or changes a `cloudrun-job` block
- **THEN** the comment shows the job and has no traffic CAUTION and no canary NOTE
