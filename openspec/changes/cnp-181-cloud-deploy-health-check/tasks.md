## 1. Schema
- [ ] 1.1 Add the `HealthCheck` definition to `cloud-deploy/src/utils/cloud-deploy.schema.json` and reference it from `CloudRun` and `Kubernetes`
- [ ] 1.2 Regenerate `cloud-deploy/schema_doc.md`

## 2. Manifests
- [ ] 2.1 Add `src/manifests/health-probe.js` with unit tests
- [ ] 2.2 Use it for `startupProbe` in `build-manifests-run.js` and `readinessProbe` in `build-manifests-gke.js`; pass the setting from `build-manifest.js`
- [ ] 2.3 Add tests and update snapshots in `test/manifests/build-manifest.test.js`, incl. invalid-config cases

## 3. Docs and release
- [ ] 3.1 Add a `health-check` section to `cloud-deploy/README.md`
- [ ] 3.2 Rebuild `cloud-deploy/dist`; run lint and tests
