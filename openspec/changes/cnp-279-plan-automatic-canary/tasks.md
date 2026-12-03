## 1. Shared helper
- [ ] 1.1 Add `cloud-deploy/src/utils/canary-config.js` exporting a function returning `{enabled, steps, slackChannel}` (default steps, 100 appended)
- [ ] 1.2 Use it in `cloud-deploy/src/index.js` (keep step validation and behaviour unchanged); add unit tests

## 2. Plan
- [ ] 2.1 `deploy-info.js`: return `canary` (cloud-run only; kubernetes disabled)
- [ ] 2.2 `create-comment.js`: automatic canary NOTE, else existing CAUTION/manual NOTE
- [ ] 2.3 Update `deploy-info.test.js` and `create-comment.test.js`
- [ ] 2.4 Update cloud-deploy-plan README if it describes the notice

## 3. Build
- [ ] 3.1 Rebuild `dist/` for cloud-deploy and cloud-deploy-plan; run tests and lint
