## Why
The `cloud-deploy-plan` PR comment does not recognise automatic canary.
`deploy-info.js` only reads `traffic.serve-traffic` (default true),
so `traffic.canary: true` yields `serveTraffic=true`
and the comment shows `[!CAUTION] Traffic will be served immediately`.
That is wrong: `cloud-deploy` forces `serveTraffic=false` and rolls out in steps when canary is enabled.

## What changes
- Extract the canary rule and steps logic from `cloud-deploy/src/index.js` into a shared helper `cloud-deploy/src/utils/canary-config.js`.
- `cloud-deploy` and `cloud-deploy-plan/src/deploy-info.js` both use it.
- `getDeployInfo` exposes `canary: {enabled, steps, slackChannel}` for cloud-run and sets `serveTraffic=false` when enabled (canary wins over `serve-traffic: true`).
- `create-comment.js` shows a NOTE for automatic canary and no CAUTION.
- Rebuild `cloud-deploy-plan/dist` (committed).

## Out of scope
Changes to the cloud-deploy canary behaviour or the platform API.
