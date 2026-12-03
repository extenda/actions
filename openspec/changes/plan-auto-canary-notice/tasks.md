## 1. Shared helper
- [ ] 1.1 Add `cloud-deploy/src/utils/canary-config.js` (`getCanaryConfig(traffic)` → `{enabled, steps, slackChannel}`, incl. step validation) moved from `cloud-deploy/src/index.js` ~117-151
- [ ] 1.2 Use it in `cloud-deploy/src/index.js`; keep cloud-deploy tests green

## 2. Plan
- [ ] 2.1 `deploy-info.js`: cloud-run only, return `canary`, `serveTraffic=false` when enabled
- [ ] 2.2 `create-comment.js`: automatic canary NOTE (steps, 0%, Operations Hub, slack channel, first-deploy line); keep manual NOTE / CAUTION paths
- [ ] 2.3 Tests in `deploy-info.test.js`, `create-comment.test.js`; helper unit test
- [ ] 2.4 README if it describes the notice (grep found no mention of traffic/canary — likely no change)
- [ ] 2.5 Rebuild `cloud-deploy-plan/dist` and `cloud-deploy/dist` (`npm run build` in each; dist is committed)
