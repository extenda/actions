## 1. Implementation
- [ ] 1.1 Add and export `reportArtifactName(image, reportName)` in `trivy-scan/src/index.js` per design.md; remove `REPORT_ARTIFACT_NAME`
- [ ] 1.2 Change `uploadJsonReport` to `deleteArtifact(name)` for the derived name only (existing try/catch), then `uploadArtifact`; log the name with `core.info` and include it in the failure warning; add `reportName` option to `trivy()`
- [ ] 1.3 Add `report-name` input and rewrite the `upload-report` description in `trivy-scan/action.yml`; read it in `action()`; update the JSDoc

## 2. Tests and docs
- [ ] 2.1 Update the two tests in `trivy-scan/test/index.test.js` that expect `trivy-report`
- [ ] 2.2 Add naming tests: tag, digest, `name:tag@sha256:...`, registry port, no slash, uppercase, unsafe characters (including tab), very long name, collision after sanitising, `report-name` override, empty and whitespace-only `report-name`, name sanitising to nothing
- [ ] 2.3 Add upload tests: two different images each delete only their own name; a repeat of the same image deletes and uploads under the same name; a failing delete is swallowed (debug only) and the upload still runs; a failing upload only warns, with the name (test only the upload-failure warning)
- [ ] 2.4 Update `trivy-scan/README.md`: name, `report-name` row, rename note, limitations (same last segment, same image in parallel legs, best-effort delete) and an example `report-name: trivy-report-${{ matrix.arch }}`

## 3. Release
- [ ] 3.1 Run `.scripts/build-all-workspaces.js` and commit every changed dist, `cloud-deploy/dist` included
- [ ] 3.2 Check `trivy-scan/dist` and `cloud-deploy/dist` contain no `REPORT_ARTIFACT_NAME` and no quoted literal `"trivy-report"` (the substring `trivy-report` still appears in source-path comments and the `trivy-report-` prefix)
- [ ] 3.3 Run lint and tests
- [ ] 3.4 Manual checks, run after release by the PR author on a consumer pinned to the new tag: (a) a 10-image matrix gives 10 distinct artifacts; (b) two parallel jobs scanning the same image with different `report-name` values give two artifacts
