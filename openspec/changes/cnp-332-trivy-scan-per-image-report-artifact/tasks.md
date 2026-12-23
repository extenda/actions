## 1. Implementation
- [ ] 1.1 Add and export `reportArtifactName(image, reportName)` in `trivy-scan/src/index.js`; remove `REPORT_ARTIFACT_NAME`
- [ ] 1.2 Change `uploadJsonReport` to use the derived name (overwrite option if supported, else delete only that name, then upload); add `reportName` option to `trivy()`
- [ ] 1.3 Add `report-name` input and rewrite the `upload-report` description in `trivy-scan/action.yml`; read it in `action()`; update the JSDoc

## 2. Tests and docs
- [ ] 2.1 Update the two tests in `trivy-scan/test/index.test.js` that expect `trivy-report`
- [ ] 2.2 Add naming tests (tag, digest, registry port, unsafe characters, `report-name`, empty `report-name`) and tests that different images do not interfere and a repeat replaces only its own
- [ ] 2.3 Update `trivy-scan/README.md`: name, `report-name` row, same-last-segment limitation

## 3. Release
- [ ] 3.1 Rebuild `trivy-scan/dist`
- [ ] 3.2 Run lint and tests
- [ ] 3.3 Manual check: a 10-image matrix run gives 10 distinct artifacts
