## ADDED Requirements

### Requirement: Automatic canary is detected in the plan
`cloud-deploy-plan` SHALL treat a `cloud-run` service as using automatic canary when `traffic.canary` is `true`, or an object whose `enabled` is not `false`, using the same rule as `cloud-deploy`.
`getDeployInfo` SHALL expose `canary: {enabled, steps, slackChannel}` and SHALL return `serveTraffic=false` when canary is enabled, even if `serve-traffic: true` is set.

#### Scenario: Canary true
- **WHEN** a cloud-run service sets `traffic.canary: true`
- **THEN** `canary.enabled` is true, `canary.steps` is `[10, 25, 50, 75, 100]` and `serveTraffic` is false

#### Scenario: Custom steps and Slack channel
- **WHEN** `canary` is `{steps: [20, 60], slack-channel: "#x"}`
- **THEN** `canary.steps` is `[20, 60, 100]` and `canary.slackChannel` is `#x`

#### Scenario: Canary disabled or absent
- **WHEN** `canary` is `{enabled: false}` or not set
- **THEN** `canary.enabled` is false and `serveTraffic` follows `serve-traffic` (default true)

#### Scenario: Kubernetes service
- **WHEN** the service is `kubernetes`
- **THEN** no automatic canary is reported

### Requirement: Plan comment describes automatic canary
The plan comment SHALL show a `[!NOTE]` for automatic canary that states traffic starts at 0%, lists the steps, shows the Slack channel when set, notes that the first deploy of a service serves 100% traffic, and links to the Operations Hub.
It SHALL NOT show the CAUTION about immediate traffic in that case.
Without automatic canary, the comment SHALL show the CAUTION unless `serve-traffic` is false, which keeps the manual canary NOTE.

#### Scenario: Automatic canary comment
- **WHEN** `deployInfo.canary.enabled` is true
- **THEN** the comment has the automatic canary NOTE and no CAUTION

#### Scenario: Existing behaviour unchanged
- **WHEN** canary is not enabled and `serveTraffic` is true
- **THEN** the comment shows the CAUTION
- **WHEN** canary is not enabled and `serveTraffic` is false
- **THEN** the comment shows the manual canary NOTE
