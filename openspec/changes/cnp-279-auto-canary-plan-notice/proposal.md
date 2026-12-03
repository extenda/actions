## Why

The `cloud-deploy-plan` PR comment does not recognise automatic canary.
`deploy-info.js` reads only `cloud-run.traffic.serve-traffic` (default `true`),
so `traffic.canary: true` yields `serveTraffic=true`.
`create-comment.js` then warns `Traffic will be served immediately to a new deployment`.
That is wrong: `cloud-deploy/src/index.js` forces `serveTraffic=false` and rolls traffic out in steps when canary is enabled.

## What Changes

- Extract the canary rule from `cloud-deploy/src/index.js` into a shared helper `cloud-deploy/src/utils/canary-config.js`.
  The rule: canary is on when `canary === true`, or an object with `enabled !== false`.
  Steps default to 10/25/50/75, with 100 appended if the last step is not 100.
  `slack-channel` is read from the canary object.
- `cloud-deploy` uses the helper (behaviour unchanged, including the step-spacing validation, which stays in `cloud-deploy`).
- `getDeployInfo` uses the helper for `cloud-run` services only, returns `canary: {enabled, steps, slackChannel}` and sets `serveTraffic=false` when canary is on.
- `createComment` shows a NOTE for automatic canary instead of the CAUTION.
- Update `deploy-info.test.js`, `create-comment.test.js` and rebuild the committed `cloud-deploy-plan/dist`.
  The README does not describe the notice, so it needs no change.

Out of scope: changes to the cloud-deploy canary logic or the platform API.

## Impact

- Affected code: `cloud-deploy/src/index.js`, `cloud-deploy/src/utils/canary-config.js` (new), `cloud-deploy-plan/src/deploy-info.js`, `cloud-deploy-plan/src/create-comment.js`, tests, `cloud-deploy-plan/dist`.
- No change for services without canary or with `canary.enabled: false`.
