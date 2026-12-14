## ADDED Requirements

### Requirement: Optional user-container health check
The service YAML SHALL accept an optional `health-check` object in `cloud-run` and `kubernetes` with `type` (`http`|`tcp`), `path`, `port`, `initial-delay-seconds`, `period-seconds`, `timeout-seconds` and `failure-threshold`.
Cloud Run SHALL apply it to the user-container `startupProbe` and GKE to the user-container `readinessProbe`.

#### Scenario: No health check
- **WHEN** `health-check` is omitted
- **THEN** the manifests are identical to today's (TCP on 8080 with the current timings) for Cloud Run and GKE

#### Scenario: HTTP path only
- **WHEN** `health-check: {path: /health}`
- **THEN** the user-container probe is `httpGet` on `/health`, port 8080, with the target's default timings

#### Scenario: Custom port and thresholds
- **WHEN** port and timing values are set
- **THEN** they appear in the user-container probe

#### Scenario: Sidecars unchanged
- **WHEN** a custom health check is set
- **THEN** the evaluation sidecar probes (`/health?bundles=true` on 8282) and the OPA probe on 9001 are unchanged

### Requirement: Health check validation
The schema SHALL reject a `path` not starting with `/`, non-positive numbers, a `type: http` without `path`, and unknown keys, with a clear schema error that fails the action.

#### Scenario: Invalid path
- **WHEN** `health-check.path` is `health`
- **THEN** validation fails
