## 1. Shared helper
- [ ] 1.1 Add `cloud-deploy/src/utils/canary-config.js` with unit tests
- [ ] 1.2 Use it in `cloud-deploy/src/index.js`, keeping step-spacing validation there

## 2. Plan
- [ ] 2.1 Use the helper in `cloud-deploy-plan/src/deploy-info.js` (cloud-run only); return `canary` and force `serveTraffic=false`
- [ ] 2.2 Add the automatic canary NOTE branch in `cloud-deploy-plan/src/create-comment.js`
- [ ] 2.3 Update `deploy-info.test.js` and `create-comment.test.js`

## 3. Release
- [ ] 3.1 Rebuild `cloud-deploy-plan/dist` and `cloud-deploy/dist` if committed
- [ ] 3.2 Run lint and tests
