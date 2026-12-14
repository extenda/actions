## Placement

`health-check` sits inside `cloud-run` and `kubernetes`, next to the other per-target settings, and both reference one shared `HealthCheck` schema definition (`additionalProperties: false`).

## Probe builder

A small helper `cloud-deploy/src/manifests/health-probe.js` exports `userProbe(healthCheck, defaults)`:

- `type` defaults to `http` when `path` is set, otherwise `tcp`. `type: http` requires `path`; `type: tcp` rejects `path`.
- `tcp` produces `{tcpSocket: {port}}`, `http` produces `{httpGet: {path, port}}`; `port` defaults to 8080.
- Timing fields use the user value or the per-target default passed by the caller.
- Cloud Run keeps `startupProbe`, GKE keeps `readinessProbe`.
- With no `health-check`, the helper returns exactly the current object, so snapshots do not change.

Sidecar probes are built in their own files and are not touched.

## Validation

Schema rules: `path` matches `^/`; `port` is an integer 1-65535; the timing fields are integers `>= 1` (`initial-delay-seconds` `>= 0`); unknown keys fail. The existing schema validation reports the error and fails the action.
