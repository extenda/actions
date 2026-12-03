## ADDED Requirements

### Requirement: Automatic canary notice
The plan comment SHALL describe automatic canary when a cloud-run service enables it.
Canary is enabled when `traffic.canary === true` or is an object with `enabled !== false`.

#### Scenario: canary true
- **WHEN** a cloud-run service has `traffic.canary: true`
- **THEN** the comment has a NOTE that automatic canary is used, traffic starts at 0%, steps are 10/25/50/75/100, and it links to Operations Hub
- **AND** the comment has no CAUTION about immediate traffic
- **AND** one short line says a service's first deploy skips canary and serves 100% traffic

#### Scenario: custom canary
- **WHEN** `canary` is `{steps: [...], slack-channel}`
- **THEN** the custom steps (with 100 appended if missing) and the Slack channel are shown

#### Scenario: canary disabled or absent
- **WHEN** `canary: {enabled: false}` or no canary is set
- **THEN** behaviour is unchanged: CAUTION unless `serve-traffic: false`, which keeps the manual canary NOTE

#### Scenario: kubernetes
- **WHEN** the service is `kubernetes`
- **THEN** no automatic canary notice is shown
