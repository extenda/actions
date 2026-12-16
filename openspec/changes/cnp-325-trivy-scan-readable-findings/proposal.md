## Why
`trivy-scan` shows findings only in the job summary, which GitHub does not expose through its API.
Tools and agents that read CI through the API see that the check passed, but not which vulnerabilities remain.
This matters for images built locally and never pushed, where the CI scan is the only scan of the real image
(engineering-pact-broker#16: a base-image scan found 77 findings, CI's scan of the built image found 18).

## What changes
- New input `log-findings` (default `true`): after the job summary, print the text report to the job log in a collapsed group `Trivy findings`.
  With no findings, log a single line instead of a group.
- New input `upload-report` (default `true`): upload `.trivy/report.json` as workflow artifact `trivy-report`, retention 7 days, overwriting an existing artifact of that name.
  Upload failures are warnings.
- `trivy()` gets options `logFindings` and `uploadReport`, default `false`, so other actions that reuse it are unchanged. `action()` reads the inputs.
- New dependency `@actions/artifact`, because the node24 action cannot call `actions/upload-artifact`.
- README, `action.yml`, tests and `dist` updated.

## Impact
- Affected: `trivy-scan` only (`src/index.js`, `action.yml`, README, tests, `dist`, root `package.json`).
- Unchanged: what is scanned, severities and thresholds, job summary, Slack notification, `fail-on-vulnerabilities`.
- Several scans in one job overwrite the same artifact; add an artifact-name input later if needed.
- Very large reports may be long in the log; check whether the package column truncates.
