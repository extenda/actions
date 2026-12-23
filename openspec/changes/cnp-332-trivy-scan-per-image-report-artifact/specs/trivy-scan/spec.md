## MODIFIED Requirements

### Requirement: JSON report is uploaded as an artifact
When `upload-report` is true (default), `trivy-scan` SHALL upload `.trivy/report.json` with 7 days retention as an artifact named after the scanned image: `trivy-report-<image name>`.
The image name is the last `/` segment of the image reference without tag and digest.
When `report-name` is set, its value SHALL be the full artifact name instead.
Every character not allowed in artifact names (`"`, `:`, `<`, `>`, `|`, `*`, `?`, `\`, `/`, line breaks) SHALL be replaced with `-`.
An existing artifact of the same name SHALL be replaced and artifacts of other names SHALL NOT be touched.
An upload failure SHALL produce a warning and SHALL NOT fail the action.
Images with the same last path segment share an artifact unless `report-name` is set.

#### Scenario: Default name
- **WHEN** `eu.gcr.io/proj/payment-adyen:1.2.3` is scanned
- **THEN** the artifact is named `trivy-report-payment-adyen`

#### Scenario: Digest and registry port
- **WHEN** `host:5000/app@sha256:abc` is scanned
- **THEN** the artifact is named `trivy-report-app`

#### Scenario: Unsafe characters
- **WHEN** the name contains a character not allowed in artifact names
- **THEN** each such character is replaced with `-`

#### Scenario: report-name override
- **WHEN** `report-name` is `my:report`
- **THEN** the artifact is named `my-report`

#### Scenario: Empty report-name
- **WHEN** `report-name` is empty
- **THEN** the image-based name is used

#### Scenario: Different images
- **WHEN** two different images are scanned in the same run
- **THEN** both artifacts exist and neither is deleted or replaced

#### Scenario: Same image scanned again
- **WHEN** an image is scanned a second time in the same run
- **THEN** its artifact holds the newer report and other artifacts are unchanged

#### Scenario: Upload fails
- **WHEN** the upload throws
- **THEN** a warning is logged and the action result is unchanged
