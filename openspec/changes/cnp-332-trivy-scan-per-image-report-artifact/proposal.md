## Why

`trivy-scan` uploads its JSON report as artifact `trivy-report` and deletes an earlier artifact of that name first.
That only works for scans run one after another.
In a matrix of parallel jobs the delete-and-upload races: in `extenda/hiiretail-payment-service` a matrix of 10 scans left 2 artifacts, both named `trivy-report`.

## What Changes

- The artifact is named `trivy-report-<image name>`: the last `/` segment of the image, tag and digest removed, characters not allowed in artifact names (`" : < > | * ? \ /`, tab, line breaks) replaced with `-`.
- New optional input `report-name`: used as the full artifact name (same character replacement, no prefix).
- Only the artifact of the same name is replaced; the shared delete of `trivy-report` is removed.
- The upload logs the artifact name, and the failure warning includes it.
- README and the `upload-report` description in `action.yml` document the name, `report-name`, a rename note (`trivy-report` becomes `trivy-report-<image>`) and the limitations: parallel scans that end up with the same name share one artifact and can still race.
  This covers images with the same last path segment and the same image scanned in parallel legs (per tag, architecture or matrix entry).
  Each needs a distinct `report-name`, for example `report-name: trivy-report-${{ matrix.arch }}`.
- `trivy-scan/dist` and `cloud-deploy/dist` (which bundles trivy-scan) are rebuilt.

Decision (settled by the platform): document the limitation only; no unique suffix and no conflict failure, to keep the name predictable.

Out of scope: cloud-deploy behaviour (uploads off), the deprecated `trivy-report` action, other repositories.
Consumers: the ticket states no workflow in the organisation downloads this artifact as `trivy-report`; only this repo was checked here, so the rename note in the README covers anyone else.
