## Naming

Pure exported helper `reportArtifactName(image, reportName)` in `trivy-scan/src/index.js`:

1. Trim `reportName`; a blank value counts as unset.
2. If `reportName` is set, the name is `reportName` as is (no prefix).
3. Otherwise take the last `/` segment of `image` (so `host:5000/app:1.2` yields `app:1.2`), cut at the first `@` (digest), then at the first `:` (tag), and prefix `trivy-report-`.
   `name:tag@sha256:...` therefore yields `name`.
   If the image name is empty, use `trivy-report-image`.
4. Replace every `"`, `:`, `<`, `>`, `|`, `*`, `?`, `\`, `/`, `\r`, `\n` and `\t` with `-`.
5. If the result is empty or only `-` characters, use `trivy-report-image`.
   This applies to a `report-name` that sanitises to nothing too.
6. Case is kept.
   No length cap is applied; the toolkit validates the name and an over-long name fails the upload, which only warns.
   A test covers one long name.

`report-name` has no effect when `upload-report` is false.
Two names that collide after sanitising share one artifact; this is documented, not prevented.

## Replacing a repeated scan

The installed `@actions/artifact` is ^6.3.1; its `uploadArtifact` options are only `retentionDays` and `compressionLevel`, so there is no overwrite option.
Outcome: call `deleteArtifact(name)` for the derived name only, inside the existing try/catch, then `uploadArtifact`.
The delete is best-effort and not atomic, so parallel jobs that share a name can still race.
A delete failure is swallowed (`core.debug` only, as today) because it fails on every first scan; the upload still runs.
If the delete failed and the upload then fails on the duplicate name, the report is lost and only the upload-failure warning, with the name, is logged.
Different names never touch each other.
The implementer confirms the option list against the installed version and records any difference here.

## Logging

`core.info` states the artifact name before uploading, and the failure warning includes the name.

## Plumbing

`trivy()` gets a `reportName` option and passes the image to `uploadJsonReport(scanResult, name)`; `action()` reads `report-name`.
`cloud-deploy` code is unchanged (uploads off), but its committed `dist/index.cjs` bundles trivy-scan and is rebuilt.
All dists are rebuilt with `.scripts/build-all-workspaces.js`, not edited by hand.

Confirmed against the installed `@actions/artifact`: no `overwrite` option in `UploadArtifactOptions`, so delete-then-upload stands.
