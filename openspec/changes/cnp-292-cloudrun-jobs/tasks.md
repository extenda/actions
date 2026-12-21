## 1. Schema and validation
- [ ] 1.1 Add the `cloudrun-job` `oneOf` branch to `cloud-deploy.schema.json` (required: labels, image, cpu, memory)
- [ ] 1.2 Add custom validation: reject unsupported settings with `not supported for cloudrun-job`; validate the cron (5 fields) naming `schedule.cron`
- [ ] 1.3 Schema and validation tests; existing tests unchanged

## 2. Deploy
- [ ] 2.1 Add `src/cloudrun-job/` (args builder and deploy using `gcloud run jobs deploy`, no execute) with tests
- [ ] 2.2 Branch early in `src/index.js`: scan, deploy, then (prod) register and schedule
- [ ] 2.3 Add `sendJobRequest` and `sendSchedulerRequest` to `send-request.js`, throwing step-named errors; tests
- [ ] 2.4 Assert no loadbalancer, domain or traffic calls for jobs

## 3. Plan
- [ ] 3.1 `deploy-info.js` and `create-comment.js`: job variant without traffic or canary notices; tests

## 4. Docs and release
- [ ] 4.1 Update `cloud-deploy/README.md` and `schema_doc.md`
- [ ] 4.2 Rebuild `dist` for cloud-deploy and cloud-deploy-plan; lint and tests
