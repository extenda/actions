## Shared helper

`cloud-deploy/src/utils/canary-config.js` exports `getCanaryConfig(traffic)`.
It returns `{enabled, steps, slackChannel}`.
`steps` is the final list (with 100 appended) and is only meaningful when `enabled`.
It does not validate step spacing, so `cloud-deploy` keeps that check using the configured steps.
`cloud-deploy-plan` already imports from `../../cloud-deploy/src/...`, so no new dependency direction is introduced.

## Plan behaviour

- Only `cloud-run` services are inspected.
  `kubernetes` services never get a canary result, because automatic canary is Cloud Run and prod only.
- When canary is enabled, `serveTraffic` is `false` and `canary` is included in the result.
  Canary wins over `serve-traffic: true`, as in `cloud-deploy`.
- `createComment` branches in order: automatic canary NOTE, then CAUTION when `serveTraffic`, else the manual canary NOTE.
- The first deploy of a service skips canary and serves 100% traffic (decision on the open question: yes).
  The NOTE states this in one short line.
