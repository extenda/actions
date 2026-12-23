## MODIFIED Requirements

### Requirement: JSON report is uploaded as an artifact
When `upload-report` is true (default), `trivy-scan` SHALL upload `.trivy/report.json` with 7 days retention as an artifact named after the scanned image: `trivy-report-<image name>`.
The image name is the last `/` segment of the image reference without tag and digest.
When `report-name` is set, its value SHALL be the full artifact name instead.
Every character not allowed in artifact names (`"`, `:`, `<`, `>`, `|`, `*`, `?`, `\`, `/`, tab, line breaks) SHALL be replaced with `-`.
An existing artifact of the same name SHALL be replaced and artifacts of other names SHALL NOT be touched.
`report-name` SHALL be trimmed, and a blank value SHALL count as unset.
When the sanitised name is empty, `trivy-report-image` SHALL be used.
`report-name` SHALL have no effect when `upload-report` is false.
The upload SHALL log the artifact name, and an upload failure SHALL produce a warning that includes the name and SHALL NOT fail the action.
Deleting before uploading is best-effort and not atomic.
Parallel scans that end up with the same name (images with the same last path segment, or the same image in parallel legs) share one artifact and can race; each needs a distinct `report-name`, and the README SHALL say so with an example.

#### Scenario: Default name
- **WHEN** `eu.gcr.io/proj/payment-adyen:1.2.3` is scanned
- **THEN** the artifact is named `trivy-report-payment-adyen`

#### Scenario: Digest and registry port
- **WHEN** `host:5000/app@sha256:abc` or `host:5000/app:1.2@sha256:abc` is scanned
- **THEN** the artifact is named `trivy-report-app`

#### Scenario: No slash
- **WHEN** `app:1.2` is scanned
- **THEN** the artifact is named `trivy-report-app`

#### Scenario: Unsafe characters and case
- **WHEN** the name contains a character not allowed in artifact names, or uppercase letters
- **THEN** each unsafe character is replaced with `-` and case is kept

#### Scenario: Long name
- **WHEN** the image name is very long
- **THEN** no cap is applied by the action

#### Scenario: report-name override
- **WHEN** `report-name` is `my:report`
- **THEN** the artifact is named `my-report`

#### Scenario: Blank report-name
- **WHEN** `report-name` is empty or only whitespace
- **THEN** the image-based name is used

#### Scenario: Name sanitises to nothing
- **WHEN** the sanitised name is empty or only `-`
- **THEN** the artifact is named `trivy-report-image`

#### Scenario: Different images
- **WHEN** two different images are scanned in the same run
- **THEN** each deletes only its own name and both artifacts exist

#### Scenario: Same image scanned again
- **WHEN** an image is scanned a second time in the same run
- **THEN** it deletes and uploads under the same name and other artifacts are unchanged

#### Scenario: Names collide after sanitising
- **WHEN** two images produce the same sanitised name
- **THEN** they share one artifact, as documented

#### Scenario: Delete fails
- **WHEN** the delete throws (for example because no artifact of that name exists yet)
- **THEN** the error is swallowed (debug only) and the upload still runs

#### Scenario: Upload fails
- **WHEN** the upload throws
- **THEN** a warning including the artifact name is logged and the action result is unchanged
