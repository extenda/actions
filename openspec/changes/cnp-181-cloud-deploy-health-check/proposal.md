## Why

`cloud-deploy` hardcodes the user-container probe.
Cloud Run gets a `startupProbe` with `tcpSocket` on 8080 (`periodSeconds` 240, `failureThreshold` 1, `timeoutSeconds` 240).
GKE gets a `readinessProbe` with `tcpSocket` on 8080.
Services cannot declare an application-level check such as HTTP `/health`,
so a revision can be marked healthy while the app is not ready.

## What Changes

- Add an optional `health-check` object to the `cloud-run` and `kubernetes` sections of the service YAML.
  Keys: `type` (`http` | `tcp`), `path`, `port`, `initial-delay-seconds`, `period-seconds`, `timeout-seconds`, `failure-threshold`.
  Unknown keys are rejected.
- Cloud Run: the setting maps to the user-container `startupProbe`.
  GKE: it maps to the user-container `readinessProbe`.
- Omitting `health-check` keeps today's output byte for byte.
- Update the JSON schema, regenerate `schema_doc.md`, add a README section, add unit tests and snapshots, and rebuild `cloud-deploy/dist`.

Decisions on the open questions:

1. No liveness variant now (it can be added later under a `liveness` key without breaking this change).
2. No gRPC probes.
3. Defaults for an HTTP check keep the platform's current timings per target (Cloud Run 0/240/240/1, GKE 3/5/3/10), so only the probe type and path change unless the user overrides a value.

Out of scope: sidecar probes (evaluation `/health?bundles=true` on 8282, OPA on 9001), post-deploy smoke tests, load balancer or uptime checks.

## Impact

- Affected code: `cloud-deploy/src/utils/cloud-deploy.schema.json`, `cloud-deploy/src/manifests/build-manifests-run.js`, `build-manifests-gke.js`, `build-manifest.js` (pass the setting through), `schema_doc.md`, `README.md`, `test/manifests/build-manifest.test.js` and snapshots, `dist`.
- No change for services without `health-check`.
