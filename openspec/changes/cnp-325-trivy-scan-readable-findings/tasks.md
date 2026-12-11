## 1. Implementation
- [ ] 1.1 Add `@actions/artifact` to the root `package.json`
- [ ] 1.2 Add `logFindings` and `uploadReport` options to `trivy()` in `trivy-scan/src/index.js`, with the log group/no-findings line and the artifact upload (warning on failure)
- [ ] 1.3 Read `log-findings` and `upload-report` in `action()`; add both inputs (default `'true'`) to `action.yml`

## 2. Tests and docs
- [ ] 2.1 Extend `trivy-scan/test/index.test.js`: log on/off, upload on/off, no-findings line, upload failure warns, summary/Slack/fail unchanged
- [ ] 2.2 Update `trivy-scan/README.md`: inputs, artifact name `trivy-report`, retention, manual upload examples

## 3. Release
- [ ] 3.1 Rebuild `trivy-scan/dist`
- [ ] 3.2 Run lint and tests
