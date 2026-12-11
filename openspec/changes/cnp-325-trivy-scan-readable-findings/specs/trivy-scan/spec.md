## ADDED Requirements

### Requirement: Findings are logged to the job log
When `log-findings` is true (default), `trivy-scan` SHALL print the text report to the job log after the job summary is written.
With findings, the report SHALL be inside a collapsed group named `Trivy findings` and list severity, ID, package, installed version and fixed version for each finding.
Without findings, it SHALL log a single line saying so and no group.

#### Scenario: Findings logged
- **WHEN** a scan finds vulnerabilities and `log-findings` is true
- **THEN** the log has a group `Trivy findings` containing the text report

#### Scenario: No findings
- **WHEN** a scan finds nothing and `log-findings` is true
- **THEN** one line states that no vulnerabilities were found and no group is written

#### Scenario: Disabled
- **WHEN** `log-findings` is false
- **THEN** nothing is added to the log

### Requirement: JSON report is uploaded as an artifact
When `upload-report` is true (default), `trivy-scan` SHALL upload `.trivy/report.json` as artifact `trivy-report` with 7 days retention, replacing an existing artifact of that name.
An upload failure SHALL produce a warning and SHALL NOT fail the action.

#### Scenario: Uploaded
- **WHEN** a scan completes and `upload-report` is true
- **THEN** artifact `trivy-report` contains the JSON report

#### Scenario: Upload fails
- **WHEN** the upload throws
- **THEN** a warning is logged and the action result is unchanged

#### Scenario: Disabled
- **WHEN** `upload-report` is false
- **THEN** no artifact is uploaded

### Requirement: Reused scan function is unchanged by default
`trivy()` SHALL default `logFindings` and `uploadReport` to false.
The job summary, Slack notification and `fail-on-vulnerabilities` behaviour SHALL be unchanged.

#### Scenario: Other action calls trivy()
- **WHEN** another action calls `trivy()` without the new options
- **THEN** nothing is logged or uploaded beyond today's behaviour
