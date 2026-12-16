## Approach
In `trivy()` in `trivy-scan/src/index.js`, after `writeTrivyJobSummary` and before the SBOM upload, Slack and fail logic:

1. If `logFindings`: when `scanResult.report.text` contains `No vulnerabilities found` (or there are no findings), `core.info('Trivy found no vulnerabilities.')`.
   Otherwise `core.startGroup('Trivy findings')`, `core.info(text)`, `core.endGroup()`.
2. If `uploadReport`: `new DefaultArtifactClient().uploadArtifact('trivy-report', ['.trivy/report.json'], rootDir, {retentionDays: 7})`, wrapped in try/catch that calls `core.warning`.
   The client overwrites an existing artifact of the same name in v2+ only by deleting first; handle by passing through and treating errors as warnings (verify behaviour against the installed version).

Both steps are placed so an error in them cannot affect the summary, Slack or failure result.
`action()` reads inputs with `core.getBooleanInput`; `action.yml` defaults both to `'true'`.
The artifact client needs `ACTIONS_RUNTIME_TOKEN`, which node actions receive automatically.
