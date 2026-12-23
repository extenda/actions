## Naming

Pure exported helper `reportArtifactName(image, reportName)` in `trivy-scan/src/index.js`:

1. If `reportName` is non-empty, the base is `reportName`.
2. Otherwise take the last `/` segment of `image` (so `host:5000/app:1.2` yields `app:1.2`), cut at `@` (digest), then at the first `:` (tag), and prefix `trivy-report-`.
3. Replace every `"`, `:`, `<`, `>`, `|`, `*`, `?`, `\`, `/`, `\r`, `\n` with `-`.
4. If the image name is empty, use `trivy-report-image`, so the fixed name `trivy-report` is never used.

## Replacing a repeated scan

`@actions/artifact` (^6.3.1) is the toolkit client; to be confirmed against the installed version when implementing.
If `uploadArtifact` has no overwrite option, call `deleteArtifact(name)` for the derived name only (errors ignored, as today), then upload.
If it has one, use it and drop the delete.
Different names never touch each other, so parallel jobs do not race.

## Plumbing

`trivy()` gets a `reportName` option and passes the image to `uploadJsonReport(scanResult, name)`; `action()` reads `report-name`.
`cloud-deploy` is unchanged (uploads off).
`trivy-scan/dist` is committed and is rebuilt with the repo build script, not edited by hand.
