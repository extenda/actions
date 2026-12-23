## Why

`trivy-scan` uploads its JSON report as artifact `trivy-report` and deletes an earlier artifact of that name first.
That only works for scans run one after another.
In a matrix of parallel jobs the delete-and-upload races: in `extenda/hiiretail-payment-service` a matrix of 10 scans left 2 artifacts, both named `trivy-report`.

## What Changes

- The artifact is named `trivy-report-<image name>`: the last `/` segment of the image, tag and digest removed, characters not allowed in artifact names (`" : < > | * ? \ /`, line breaks) replaced with `-`.
- New optional input `report-name`: used as the full artifact name (same character replacement, no prefix).
- Only the artifact of the same name is replaced; the shared delete of `trivy-report` is removed.
- README and the `upload-report` description in `action.yml` document the name, `report-name` and the limitation that images with the same last path segment share an artifact.

Out of scope: `cloud-deploy` (uploads off), the deprecated `trivy-report` action, other repositories, making names unique for same-last-segment images (use `report-name`).
No known workflow downloads the artifact as `trivy-report`, so the rename breaks no consumer.
