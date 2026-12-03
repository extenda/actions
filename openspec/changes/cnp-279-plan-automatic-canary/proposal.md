## Why

The `cloud-deploy-plan` PR comment does not recognise automatic canary.
`deploy-info.js` reads only `cloud-run.traffic.serve-traffic` (default `true`),
so `traffic.canary: true` yields `serveTraffic=true` and `create-comment.js`
shows `> [!CAUTION] Traffic will be served immediately to a new deployment`.
This is wrong: `cloud-deploy/src/index.js` forces `serveTraffic=false` when canary
is enabled and rolls traffic out in steps.

## What changes

- Extract the canary rule into a shared helper in `cloud-deploy/src/utils/canary-config.js`
  (`canary === true`, or an object with `enabled !== false`; steps default to 10/25/50/75 with 100 appended; Slack channel from `slack-channel`).
  `cloud-deploy/src/index.js` and `cloud-deploy-plan` both use it (the plan already imports from `cloud-deploy/src`).
- `getDeployInfo` returns `canary: {enabled, steps, slackChannel}`.
  Canary is only enabled for `cloud-run` services; `kubernetes` services always get `enabled: false`.
- `create-comment.js` shows an automatic canary NOTE instead of the CAUTION when canary is enabled.
  The NOTE states traffic starts at 0%, lists the steps, mentions the Slack channel if set, links to Operations Hub, and adds one line that a service's first deploy skips canary and serves 100% traffic.
- Update `deploy-info.test.js`, `create-comment.test.js`, the cloud-deploy-plan README, and rebuild `dist/` of both actions.

Out of scope: changes to the cloud-deploy canary logic (behaviour must stay identical; the step validation stays in cloud-deploy) and the platform API.

## Assumptions

- The plan comment is about prod, the only environment where automatic canary applies.
- Canary wins over `serve-traffic: true`, as in cloud-deploy.
EOF
cat > $D/specs/cloud-deploy-plan/spec.md <<'E'
## ADDED Requirements

### Requirement: Detect automatic canary in the plan
`cloud-deploy-plan` SHALL detect automatic canary with the same rule as `cloud-deploy`, through a shared helper, and expose `canary: {enabled, steps, slackChannel}` from `getDeployInfo`.

#### Scenario: canary true
- **WHEN** a cloud-run service has `traffic.canary: true`
- **THEN** `canary.enabled` is true and `canary.steps` is `[10, 25, 50, 75, 100]`

#### Scenario: custom canary
- **WHEN** `canary` is `{steps: [20, 60], slack-channel: "#x"}`
- **THEN** steps are `[20, 60, 100]` and `slackChannel` is `#x`

#### Scenario: disabled or absent
- **WHEN** `canary` is `{enabled: false}` or absent
- **THEN** `canary.enabled` is false

#### Scenario: kubernetes
- **WHEN** the service is `kubernetes`
- **THEN** `canary.enabled` is false

### Requirement: Plan comment notice
The comment SHALL reflect how traffic is served.

#### Scenario: automatic canary
- **WHEN** canary is enabled
- **THEN** the comment has a NOTE that automatic canary is used, traffic starts at 0%, lists the steps (and Slack channel if set), links to Operations Hub, and notes the first deploy of a service serves 100% traffic
- **AND** no CAUTION about immediate traffic is shown

#### Scenario: no canary
- **WHEN** canary is not enabled and `serve-traffic` is not false
- **THEN** the existing CAUTION is shown

#### Scenario: manual canary
- **WHEN** canary is not enabled and `serve-traffic: false`
- **THEN** the existing manual canary NOTE is shown
