# cloud-deploy

This is a GitHub Action to deploy a service with [Cloud Deploy](https://cloud.google.com/sdk/gcloud/reference/deploy).
It supports these types of deployment targets

  * Managed Cloud Run
  * Cloud Run jobs
  * Kubernetes Deployment
  * Kubernetes StatefulSet

## Usage

See [action.yml](action.yml).

See the [schema documentation](schema_doc.md) for details about the `cloud-deploy.yaml`.

### Secrets

This action requires a GCP service account key with permission to deploy the cloud run services.
Once created, the JSON key should be `base64` encoded and added as secret in the GitHub repository.

**Important:** Always store service account keys as GitHub secrets. Never commit them to your repository.

### Example Workflow

```yaml
name: Deploy Service

on:
  push:
    branches:
      - master

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Build Docker image
        run: docker build -t my-image:${{ github.sha }} .

      - name: Deploy to Cloud
        uses: extenda/actions/cloud-deploy@v0
        with:
          secrets-account-key: ${{ secrets.SECRET_AUTH }}
          service-account-key: ${{ secrets.GCLOUD_AUTH_STAGING }}
          image: my-image:${{ github.sha }}
          update-dns: if-missing
```

### Configuration File

The action will read a `cloud-deploy.yaml` file for its configuration.

## YAML Configuration Examples

The following examples demonstrate common deployment configurations for different use cases.
Each example includes inline explanations and can be adapted to your specific requirements.

### Managed Cloud Run

#### Basic Cloud Run service with IAM security

The security sidecar will use default resources. This example shows the minimal configuration
for a Cloud Run service with IAM-based authentication.

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    domain-mappings:
      - my-service.retailsvc.com
      - my-service.retailsvc-test.com
    env: &env
      KEY: value
  staging:
    min-instances: 0
    max-instances: 1
    domain-mappings:
      - my-service.retailsvc.dev
    env:
      <<: *env
```

#### Cloud Run service with SQL instance connection

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    domain-mappings:
      - my-service.retailsvc.com
      - my-service.retailsvc-test.com
    env: &env
      SQL_INSTANCE_NAME: sm://*/secret-name # Important ENV variable
  staging:
    min-instances: 0
    max-instances: 1
    domain-mappings:
      - my-service.retailsvc.dev
    env:
      <<: *env
```

#### Cloud Run service with IAM bindings

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false

security:
  consumers:
    service-accounts:
      - my-service@project-id.iam.gserviceaccount.com
      - user:user-account@extendaretail.com
      - group:group-account@extendaretail.com
    audiences:
      - https://my-service.retailsvc.com
      - my-service

```

**Configuration:**
- `service-accounts`: List of service accounts, users (prefix with `user:`), or groups (prefix with `group:`) allowed to invoke the service
- `audiences`: List of allowed audiences in JWT tokens for authentication

#### Cloud Run service with Cloud Armor

Protect your Cloud Run service with a Cloud Armor security policy to defend against DDoS attacks
and other web-based threats.

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false

security:
  cloud-armor:
    policy-name: cloud-armor-policy-name

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
```

**Note:** The Cloud Armor policy must be created beforehand in your GCP project.

#### Cloud Run with performance optimization

This example demonstrates advanced Cloud Run features for optimizing performance and resource usage:
- **startup-cpu-boost**: Allocates extra CPU during container startup for faster cold starts
- **cpu-throttling**: Disabled to keep CPU available even when not serving requests (useful for background tasks)
- **session-affinity**: Enabled to route requests from the same client to the same instance
- **request-logs**: Configured to reduce logging overhead while keeping error logs

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 2
    memory: 1Gi
  protocol: http
  scaling:
    concurrency: 100
  traffic:
    static-egress-ip: false
  startup-cpu-boost: true
  cpu-throttling: false
  session-affinity: true
  request-logs:
    cloud-run: false
    load-balancer: false

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 2
    max-instances: 50
    domain-mappings:
      - my-service.retailsvc.com
```

**Note:** Request logs for 429 and 5xx responses are always logged, even when `cloud-run: false`.

#### Cloud Run with scheduled scaling

Automatically scale your service up and down based on time of day to optimize costs.
This example scales up at 07:00 UTC and down to 0 instances at 22:00 UTC.

**Important notes:**
- All times are in UTC
- Scaling triggers run every 30 minutes at :00 and :30
- If scale-hours is set to 07:50, scaling will occur at 08:00
- The `min-instances` value in the environment is used during scale-up hours
- Outside scale-hours, instances scale to 0

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
    schedule:
      - scale-hours: 07:00-22:00
        region: europe-west1
  traffic:
    static-egress-ip: false

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    domain-mappings:
      - my-service.retailsvc.com
```

#### Cloud Run with path-based routing

Route different URL paths to different backend services or Cloud Storage buckets using path-based routing.
This example shows how to route different API versions to separate services.

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    domain-mappings:
      - my-service.retailsvc.com
      - my-service.retailsvc-test.com
    path-mappings:
      - paths:
          - /login/*
          - /api/v2/*
          - /api/beta/*
        service: my-service-a
        path-rewrite: /
      - paths:
          - /api/v3/*
        service: my-service-b
```

**Example:** A request to `my-service.retailsvc.com/api/v2/feature` will be routed to
`my-service-a` with the path rewritten to `/feature`.

**Configuration:**
- `service` or `bucket`: Target backend service or Cloud Storage bucket (must exist in the same project)
- `paths`: URL path patterns to match for this target
- `path-rewrite`: Optional path prefix to rewrite on the downstream service

#### Cloud Run with static egress IP

Configure your Cloud Run service to route all outgoing traffic through a NAT router with a static public IP address.
This is useful when your service needs to communicate with external APIs or services that require IP whitelisting.

**Note:** While IP whitelisting is generally discouraged in favor of more secure authentication methods,
it may be required when integrating with legacy systems or third-party services.

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: true

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    env:
      EXTERNAL_API_URL: https://api.example.com
```

**Configuration:**
- `static-egress-ip`: Set to `true` (default) to route egress traffic through a NAT router with a static public IP
- When enabled, all outbound requests from the service will appear to originate from the same static IP address
- The static IP address is managed by the platform and shared across services in the same region
- Set to `false` to use direct VPC egress without a static IP (better performance, no IP whitelisting capability)

#### Cloud Run with automatic canary deployment

Automatic canary gradually shifts traffic to a new revision in production, checking Cloud Run error logs
between each step. If errors are detected the rollout is rolled back automatically.

**How it works:**
1. The action automatically withholds traffic from the new revision and registers it for canary rollout
2. The platform advances traffic at each step (~15 minute intervals)
3. Before each advancement, Cloud Run error logs are checked for the new revision
4. If errors are found, traffic is shifted back 100% to the previous revision
5. If all steps pass, the new revision ends up at 100% traffic

**Important:** Automatic canary only activates in production (`env: prod`). Staging deployments are unaffected.

**New deploy while a canary is in progress:**
When a new production Cloud Run deploy with automatic canary starts while a canary is still rolling out, the action supersedes it.
A canary is in progress when no revision serves 100% traffic, or when a revision serves 100% and a newer revision is still Active at 0%.
The second case is a canary that has not taken its first step yet: the deploy's `latestRevision` 0% target keeps it Active.

1. The action reads the traffic split before it changes anything.
   If three or more revisions serve traffic, or a traffic target with traffic has no revision name, the deploy fails.
   Nothing is cancelled and traffic is not touched.
2. When a revision serves 100% and every other Active revision is older (by creation time), no canary is in progress.
   The older revision is a former stable revision that is retiring after a finished canary.
   Nothing is cancelled: the action logs that it is waiting for the revision to retire, and continues with steps 5 and 6.
   A revision without a readable creation time counts as a canary.
3. Otherwise the canary is cancelled in the platform API (`POST /canary/automatic/{service}/cancel`, reason `superseded`) before any traffic change.
   The response carries the stable revision (`previous_revision`) and the canary (`revision`) from the database.
   A 404 with code `NO_CANARY_IN_PROGRESS` means there is nothing to cancel.
   Any other 404 or error fails the deploy, and traffic is not touched.
4. The action reads the traffic split again and applies the same checks as in step 1.
   The record is used only when its stable revision serves traffic and no revision other than its canary serves traffic.
   Otherwise, or without a record, the revision serving 100% is stable, or else the oldest serving revision (by creation time).
   If no stable revision can be determined, the deploy fails and traffic is not touched.
5. If any other revision is in the traffic configuration, also at 0%, 100% of the traffic is routed to the stable revision with `gcloud run services update-traffic --to-revisions=<stable>=100`.
   This also removes the `latestRevision` 0% target.
   The action waits (5 minute timeout) until `status.traffic` shows the stable revision at 100%.
6. The action waits (3 minute timeout, polled every 5 seconds) until no revision other than the stable one is Active.
   This is the same check that the "2 active revisions" guard runs before the manifest is built.
   If a revision is still Active after the timeout, the deploy fails.
   The error reads the traffic again and says whether it is safe on the stable revision or gives the actual split.
   Re-run the deploy.
7. The cancelled canary revision is not deleted.
   Cloud Run refuses to delete the latest created revision, and the canary is that revision until the new deploy creates one.
   The normal revision cleanup after each deploy removes it once it is no longer among the three newest revisions.
8. The deploy then continues and the new canary is registered against the stable revision.

Warnings in the log name the cancelled and the stable revisions.
Staging, GKE, first deploys and deploys without canary are unchanged.
The deploying service account needs `run.services.list`, `run.services.update` and `run.revisions.list` for this flow.
It still needs `run.revisions.delete` for the revision cleanup that runs after every Cloud Run deploy.
The action calls the platform API with a Google ID token (audience `platform`), which the API policy admits without a permission check.
The `pla.canary.cancel` permission only matters for other callers, such as users or workload identity.

**Simple form** — uses default steps `[10, 25, 50, 75, 100]`:

```yaml
cloud-run:
  traffic:
    static-egress-ip: false
    canary: true
```

**Custom steps:**

```yaml
cloud-run:
  traffic:
    static-egress-ip: false
    canary:
      steps:
        - 10
        - 25
        - 50
        - 75
```

**Default steps with a custom Slack channel:**

```yaml
cloud-run:
  traffic:
    static-egress-ip: false
    canary:
      slack-channel: '#my-deployments'
```

**Custom steps with a custom Slack channel:**

```yaml
cloud-run:
  traffic:
    static-egress-ip: false
    canary:
      steps:
        - 10
        - 25
        - 50
        - 75
      slack-channel: '#my-deployments'
```

**Temporarily disable canary without removing configuration:**

```yaml
cloud-run:
  traffic:
    static-egress-ip: false
    canary:
      enabled: false
      steps:
        - 10
        - 25
        - 50
        - 75
      slack-channel: '#my-deployments'
```

**Steps configuration rules:**
- Provide 2–7 steps; `100` is always appended automatically as the final step (so total steps are 3–8)
- `100` may be included explicitly as the last step if preferred
- Each step must be at least 5 percentage points higher than the previous one
- Omit `steps` entirely to use the default steps `[10, 25, 50, 75]`

**Slack notifications** are always sent for every canary to the clan Slack channel. Use `slack-channel`
to override with a specific channel.

#### Cloud Run with Prometheus and Open Telemetry monitoring

A `collector` sidecar can be configured on Cloud Run to collect Prometheus and Open Telemetry metrics and traces.
The same sidecar supports both Prometheus and Open Telemetry.

**Prometheus configuration:**
- Set the `prometheus` section if your service exposes a metrics endpoint to be scraped
- Scraping is performed on the internal service port 8080 and will not pass through the security sidecar
- Default scraping path is `/metrics`, but can be customized

**Open Telemetry configuration:**
- Set the `open-telemetry` key to activate the Open Telemetry feature in the collector
- The default `auto` configuration should be correct for most solutions on Google Cloud
- Configuration is injected as environment variables on the user container to enable auto instrumentation
- The collector exposes an OTLP endpoint which is the default exporter
- By default, only `traces` are collected. Use `collect: [traces, metrics]` to also collect OTEL metrics

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false
  monitoring:
    prometheus:
      interval: 60
      path: /metrics
      port: 8080
    open-telemetry:
      config: auto

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
```

#### Cloud Run with advanced Open Telemetry configuration

For more control over Open Telemetry behavior, you can customize the collector configuration:

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false
  monitoring:
    open-telemetry:
      config:
        sampler: parentbased_traceidratio
        sampler-ratio: 0.5
        propagators: [tracecontext, baggage]
        otlp-exporter-protocol: grpc
        collect: [traces, metrics]

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
```

**Configuration options:**
- `sampler`: Sampling strategy (e.g., `parentbased_traceidratio`, `always_on`, `always_off`)
- `sampler-ratio`: Sampling ratio (0.0 to 1.0) when using ratio-based sampling
- `propagators`: Context propagation formats (e.g., `tracecontext`, `baggage`, `b3`)
- `otlp-exporter-protocol`: Protocol for exporting data (`grpc` or `http/protobuf`)
- `collect`: Signals to export (`traces`, `metrics`, or both)

#### Cloud Run with CORS enabled

Enable CORS (Cross-Origin Resource Sharing) support in the security proxy for services that need
to handle preflight requests from web browsers. By default, CORS preflight requests are denied.

**Important:** CORS settings only work when using an auth-proxy (default: `envoy-opa`). They are ignored
when `security: none` is configured.

**Basic CORS configuration** - Enable CORS with default allowed origins (only domain-mapped origins):

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false

security:
  permission-prefix: mye
  cors:
    enabled: true

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    domain-mappings:
      - my-service.retailsvc.com
      - my-service.retailsvc-test.com
```

**Advanced CORS configuration** - Allow additional origins and custom headers:

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false

security:
  permission-prefix: mye
  cors:
    enabled: true
    additional-allow-origins:
      - https://external-app.example.com
      - .trusted-partners.com  # Matches any subdomain of trusted-partners.com
    additional-allow-headers:
      - X-Custom-Header
      - X-API-Key
    additional-expose-headers:
      - X-Request-Id
      - X-RateLimit-Remaining

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    domain-mappings:
      - my-service.retailsvc.com
      - my-service.retailsvc-test.com
```

**CORS Configuration Reference:**

- `enabled`: Set to `true` to enable CORS preflight request handling (default: `false`)
- `additional-allow-origins`: List of allowed origins for CORS requests
  - Use full URI (e.g., `https://example.com`) for exact match
  - Use leading dot (e.g., `.example.com`) for suffix match (matches any subdomain)
  - Domain-mapped origins are automatically allowed when `enabled: true`
- `additional-allow-headers`: List of allowed request headers from browsers
  - Cannot include `Tenant-Id` (reserved header)
  - Standard headers like `Content-Type`, `Authorization` are always allowed
- `additional-expose-headers`: List of response headers accessible to browsers
  - Cannot include `Tenant-Id` (reserved header)
  - Useful for custom headers clients need to read (e.g., pagination, rate limit info)

**Example request headers and responses:**

A browser making a CORS request might send:
```
Origin: https://external-app.example.com
Access-Control-Request-Method: POST
Access-Control-Request-Headers: X-Custom-Header
```

The service will respond with:
```
Access-Control-Allow-Origin: https://external-app.example.com
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization, X-Custom-Header, X-API-Key
Access-Control-Expose-Headers: X-Request-Id, X-RateLimit-Remaining
Access-Control-Allow-Credentials: true
```

#### Cloud Run with internal load balancer access

Configure whether your service should be accessible via the internal load balancer at `service-name.internal`.
This is enabled by default and is required for service-to-service communication within your VPC.

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false
  internal-traffic: true

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    domain-mappings:
      - my-service.retailsvc.com
    env:
      SERVICE_MODE: production
```

**Configuration:**
- `internal-traffic: true` (default): Service is accessible via internal load balancer at `my-service.internal` for VPC-internal communication
- `internal-traffic: false`: Disables internal load balancer access; service is only reachable via external domain mappings
- Both internal and external access can be enabled simultaneously by keeping `internal-traffic: true` and configuring `domain-mappings`

**Note:** Most services should keep `internal-traffic: true` to enable service-to-service communication within your infrastructure.

#### Cloud Run with multi-region deployment

> [!WARNING]
> Multi-region deployments are currently in preview and may be subject to change without notice.

Deploy your service to multiple Google Cloud regions for high availability and reduced latency.
Each region can have its own configuration.

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 2
    memory: 1Gi
  protocol: http
  scaling:
    concurrency: 100
  traffic:
    static-egress-ip: false

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 2
    max-instances: 100
    domain-mappings:
      - my-service.retailsvc.com
    regions:
      - europe-west1
      - us-central1
      - asia-northeast1
    env: &env
      DATABASE_URL: sm://*/database-connection-string
  staging:
    min-instances: 0
    max-instances: 5
    regions:
      - europe-west1
    env:
      <<: *env
```

**Note:** Multi-region deployments automatically set up global load balancing across all specified regions.

#### Cloud Run with comprehensive configuration

This example demonstrates combining multiple advanced features in a production-ready configuration:

```yaml
cloud-run:
  service: my-production-service
  resources:
    cpu: 2
    memory: 2Gi
  protocol: http
  timeout: 60
  scaling:
    concurrency: 100
    schedule:
      - scale-hours: 06:00-23:00
        region: europe-west1
  traffic:
    static-egress-ip: true
    direct-vpc-connection: false
  startup-cpu-boost: true
  cpu-throttling: true
  session-affinity: false
  monitoring:
    prometheus:
      interval: 60
      path: /metrics
      port: 8080
    open-telemetry:
      config:
        sampler: parentbased_traceidratio
        sampler-ratio: 0.1
        collect: [traces, metrics]
  request-logs:
    cloud-run: true
    load-balancer: false

security:
  permission-prefix: mye
  cloud-armor:
    policy-name: production-armor-policy
  cors:
    enabled: true
  resources:
    cpu: 0.5
    memory: 512Mi

labels:
  product: my-product
  component: my-component
  iso-country: global

environments:
  production:
    min-instances: 3
    max-instances: 100
    domain-mappings:
      - my-service.retailsvc.com
      - my-service.retailsvc-test.com
    path-mappings:
      - paths:
          - /api/v1/*
        service: my-service-v1
        path-rewrite: /
    regions:
      - europe-west1
      - us-central1
    env: &env
      DATABASE_URL: sm://*/database-url
      REDIS_URL: sm://*/redis-url
      LOG_LEVEL: info
  staging:
    min-instances: 0
    max-instances: 5
    domain-mappings:
      - my-service.retailsvc.dev
    env:
      <<: *env
      LOG_LEVEL: debug
```

### Kubernetes

The action supports deploying to Google Kubernetes Engine (GKE) Autopilot clusters with both
Deployment and StatefulSet resources.

#### Kubernetes Deployment with IAM security

A Kubernetes deployment with IAM security and customized resource allocation for the security sidecar.

```yaml
kubernetes:
  type: Deployment
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    cpu: 50

security:
  permission-prefix: mye
  resources:
    cpu: 1
    memory: 1Gi

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    max-instances: 20
    domain-mappings:
      - my-service.retailsvc.com
      - my-service.retailsvc-test.com
    env: &env
      KEY: value
  staging:
    min-instances: 1
    max-instances: 1
    domain-mappings:
      - my-service.retailsvc.dev
    env:
      <<: *env
```

#### Kubernetes Deployment with vertical scaling

Configure vertical scaling to automatically adjust CPU and memory resources based on actual usage.
This is useful for workloads with variable resource requirements.

```yaml
kubernetes:
  type: Deployment
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    cpu: 50
    vertical:
      threshold: 50
      kafka-lag-threshold: 1000
      increments-cpu: 1
      max-cpu: 5
      max-memory: 8Gi
      scale-up-interval: 8
      scale-up-threshold: 5

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 2
    max-instances: 20
    domain-mappings:
      - my-service.retailsvc.com
```

**Vertical scaling behavior:**
- Every minute, the autoscaler checks pod CPU usage and the kafka lag metrics
- If any pod uses CPU above the threshold (50%), a scale-up is triggered
- Scale-up increases CPU by `increments-cpu` (1 core) up to `max-cpu` (5 cores)
- Scale-up can only occur 8 minutes after the previous scale-up
- Scale-down occurs 30 minutes after the last scale-up when CPU is below threshold
- A scale-up requires 5 consecutive successful checks before triggering

**Configuration:**
- `threshold`: CPU percentage utilization to trigger vertical scaling (10-100%)
- `kafka-lag-threshold`: (Optional) Kafka consumer lag threshold to trigger vertical scaling ( amount of records )
- `increments-cpu`: CPU increase per scale-up event
- `max-cpu`: Maximum CPU cores allowed
- `max-memory`: Maximum memory allowed (scales proportionally with CPU)
- `scale-up-interval`: Minimum minutes between scale-up events
- `scale-up-threshold`: Number of consecutive checks before scaling up

#### Kubernetes Deployment with increased ephemeral storage

By default pods get the GKE default of 1Gi ephemeral storage.
A service that needs more scratch space can opt in with `resources.ephemeral-storage`.
It applies to the user container only.
Allowed values are `1Gi` to `7Gi`.
The maximum leaves room for up to 3 sidecars (security, collector and evaluation) at about 1Gi each,
which keeps the pod within the 10Gi per-pod limit.

```yaml
kubernetes:
  type: Deployment
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
    ephemeral-storage: 7Gi
  protocol: http
  scaling:
    cpu: 50
```

#### Kubernetes Deployment as internal service

An internal Kubernetes gRPC service without IAM security. The request timeout has been increased from
the default 300s to 900s (15 minutes) for long-running operations. This service will only be available
on the internal domain.

```yaml
kubernetes:
  type: Deployment
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http2
  timeout: 900
  scaling:
    cpu: 50

security: none

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    env: &env
      KEY: value
  staging:
    min-instances: 1
    max-instances: 1
    env:
      <<: *env
```

**Note:** Use `protocol: http2` for gRPC services. Set `security: none` to disable IAM authentication.

#### Kubernetes Deployment with Prometheus monitoring

GKE Autopilot includes managed Prometheus. Configure a `PodMonitoring` resource to automatically
scrape metrics from your pods. This example collects metrics every 60 seconds from the `/metrics` endpoint.

Scraping is performed on the internal service port 8080 and does not pass through the security sidecar,
so your application can expose metrics without authentication overhead.

```yaml
kubernetes:
  type: Deployment
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    cpu: 50
  monitoring:
    prometheus:
      interval: 60

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    max-instances: 20
    domain-mappings:
      - my-service.retailsvc.com
      - my-service.retailsvc-test.com
    env: &env
      KEY: value
  staging:
    min-instances: 0
    max-instances: 1
    domain-mappings:
      - my-service.retailsvc.dev
    env:
      <<: *env
```

#### Kubernetes Deployment with Open Telemetry

Open Telemetry is supported on GKE Autopilot using a collector sidecar. The configuration is similar to Cloud Run,
but Prometheus scraping in Kubernetes always uses `PodMonitoring` resources instead of the collector sidecar.

The collector sidecar is only used for Open Telemetry traces and metrics. By default, only `traces` are collected.
To also collect OTEL `metrics`, use `collect: [traces, metrics]`.

This configuration works the same way for both `Deployment` and `StatefulSet`.

```yaml
kubernetes:
  type: Deployment
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    cpu: 50
  monitoring:
    open-telemetry:
      config: auto

security:
  permission-prefix: mye

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
    max-instances: 20
    domain-mappings:
      - my-service.retailsvc.com
      - my-service.retailsvc-test.com
    env:
      KEY: value
```

#### Kubernetes StatefulSet with persistent storage

A Kubernetes StatefulSet for stateful applications that require persistent storage. This example doesn't use
IAM security and has a persistent SSD volume mounted at `/mnt/shared/data`.

StatefulSets are ideal for applications that need:
- Stable, unique network identifiers
- Stable, persistent storage
- Ordered, graceful deployment and scaling

```yaml
kubernetes:
  type: StatefulSet
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    cpu: 50
  volumes:
    - disk-type: ssd
      size: 5Gi
      mount-path: /mnt/shared/data

security: none

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 3
    max-instances: 3
    env: &env
      KEY: value
  staging:
    min-instances: 1
    max-instances: 1
    env:
      <<: *env
```

**Volume configuration:**
- `disk-type`: Type of persistent disk (`ssd` or `standard`)
- `size`: Disk size (e.g., `5Gi`, `10Gi`, `100Gi`)
- `mount-path`: Directory where the volume will be mounted in the container

**Note:** StatefulSets maintain a sticky identity for each pod. If a pod is rescheduled, it maintains
the same name and persistent volume.

### Cloud Run jobs

A Cloud Run job runs to completion instead of serving requests. Jobs are internal only and have no HTTP traffic,
domains, load balancer, canary or scaling. Use a top-level `cloudrun-job` block instead of `cloud-run` or `kubernetes`.

```yaml
cloudrun-job:
  job: nightly-export        # Job name. Required.
  cpu: 1                     # CPU per task. Required.
  memory: 512Mi              # Memory per task. Required.
  timeout: 900               # Task timeout in seconds. Default 600.
  max-retries: 1             # Retries per failed task. Default 3.
  parallelism: 2             # Tasks running in parallel. Optional.
  tasks: 4                   # Tasks per execution. Default 1.
  env:
    LOG_LEVEL: info
    DATABASE_URL: sm://*/database-url   # Secret Manager secret in the deploying project
  secrets:
    API_KEY: api-key         # Environment variable name: secret name
  schedule:                  # Optional. Without it the job is only triggered manually.
    cron: "0 6 * * *"        # Unix cron expression with five fields
    time-zone: Europe/Stockholm   # Default UTC

labels:
  component: exporter
  product: my-product
```

How it works:

  * The job is created or updated with `gcloud run jobs deploy` on staging and prod, in `europe-west1`.
    The deploy never executes the job.
  * The image comes from the `image` input of the action and is scanned as for services.
  * The job runs as the service account `<job>@<project>.iam.gserviceaccount.com`. It is not a setting.
    The account must exist and be allowed to run the job, see the prerequisites below.
  * On prod the job is registered in Service Manager with type `cloudrun-job`. With `schedule`, a Cloud Scheduler
    job named `<job>-trigger` is created or updated. It calls the Cloud Run jobs API with an OAuth token for the
    job service account. Staging only gets the job deploy, as the platform API exists only in prod.
  * `labels` is required. `security` and `environments` are not used and are rejected.
  * Settings that only make sense for a service (`domain-mappings`, `path-mappings`, `traffic`, `canary`,
    `scaling`, `security`, `cloud-armor`) fail validation with `<setting> is not supported for cloudrun-job`.
    A missing required field and an invalid `schedule.cron` fail validation and name the field.
  * If the job deploy, the Service Manager registration or the Cloud Scheduler call fails, the pipeline fails with
    an error that names the step.
  * `cloud-deploy-plan` shows the job in the plan comment, without traffic or canary notices.

Prerequisites (tf-infra-gcp): create a service account named after the job with permission to run Cloud Run jobs
(for example `roles/run.invoker`). The job runs as this account and Cloud Scheduler uses it to trigger the job.

### Sidecars

#### Evaluation sidecar

The `sidecars.evaluation` section adds the entity conditions evaluation sidecar to the service. It is
supported on both Cloud Run and Kubernetes and applies regardless of which one is configured.

```yaml
cloud-run:
  service: my-service
  resources:
    cpu: 1
    memory: 512Mi
  protocol: http
  scaling:
    concurrency: 80
  traffic:
    static-egress-ip: false

security: none

sidecars:
  evaluation:
    enabled: true

labels:
  product: my-product
  component: my-component

environments:
  production:
    min-instances: 1
```

**Configuration options:**
- `enabled`: Set to `true` to add the sidecar (required)
- `version`: Use a specific image tag of the sidecar (e.g. a build's git commit SHA). The image is
  not semantically versioned; if not set, the `stable` tag is used
- `env`: Override the sidecar's default environment variables (see below)

**Default environment variables:**
- `OCMS_CLIENT_ID` and `OCMS_CLIENT_SECRET` default to the `ecs-api-ocms-client-id` and
  `ecs-api-ocms-client-secret` secrets in the shared `extenda` Secret Manager project. Cloud Run
  resolves these natively as cross-project secret references; GKE relies on Berglas to resolve them
  at container startup. Either way, the deploying service's runtime service account needs
  `roles/secretmanager.secretAccessor` on both secrets in the `extenda` project
- `REQUEST_ALL_BUNDLE` defaults to `false`
- `RULES_CHANNEL` selects the rules release the sidecar loads: `stable` (default), `pre-release` to
  preview the next rules, or `v<N>` (e.g. `v3`) to pin a release

Use `env` to override the defaults, for example to request the full bundle and pin a rules release:

```yaml
sidecars:
  evaluation:
    enabled: true
    version: <tag>
    env:
      REQUEST_ALL_BUNDLE: 'true'
      RULES_CHANNEL: v3
```

**Bundle readiness:** the evaluation container gets an HTTP probe on `/health?bundles=true` (port
`8282`): a readiness probe on GKE and a startup probe on Cloud Run, where the user-container also
depends on the `evaluation` container. A pod or instance receives traffic only once both the rules and
the conditions bundles are active, so an unknown `RULES_CHANNEL` fails the deploy.

If the sidecar needs to call into Customer Registry with the tenant's own identity rather than the
shared `ecs-api` one, override `OCMS_CLIENT_ID`/`OCMS_CLIENT_SECRET` with an `sm://` reference, same
as any other secret-backed env var. Use `sm://*/<name>` to read from the deploying service's own
project:

```yaml
sidecars:
  evaluation:
    enabled: true
    env:
      OCMS_CLIENT_ID: sm://*/ocms-client-id
      OCMS_CLIENT_SECRET: sm://*/ocms-client-secret
```

As with any other `sidecars.evaluation.env` secret reference, this only supports the deploying
project or the shared `extenda` project - an `sm://` reference to a third project is rejected.

## Best Practices and Tips

### Environment Variables and Secrets

Use Secret Manager references for sensitive configuration:

```yaml
environments:
  production:
    env:
      DATABASE_URL: sm://*/database-url
      API_KEY: sm://*/api-key
      PUBLIC_URL: https://my-service.retailsvc.com
```

The `sm://*/secret-name` syntax automatically retrieves secrets from Google Secret Manager.

### Resource Sizing

Start with conservative resource allocations and monitor usage:

**Cloud Run:**
- Start with `cpu: 1` and `memory: 512Mi`
- Enable `startup-cpu-boost: true` if cold starts are slow
- Use `cpu-throttling: false` only for background tasks that need continuous CPU

**Kubernetes:**
- Start with `cpu: 1` and `memory: 512Mi`
- Set `scaling.cpu: 50` for moderate autoscaling responsiveness
- Consider vertical scaling for workloads with unpredictable resource needs

### Scaling Configuration

**For Cloud Run:**
- Set `min-instances: 0` in staging to save costs
- Set `min-instances: 1-3` in production to avoid cold starts
- Use scheduled scaling for predictable traffic patterns
- Set appropriate `concurrency` based on your application (50-100 for I/O bound, lower for CPU bound)

**For Kubernetes:**
- Set `min-instances` based on required availability (1-3 for production)
- Configure `max-instances` based on expected peak load
- Use `availability: high` for critical services

### Monitoring and Observability

- Enable Prometheus for application metrics
- Enable Open Telemetry for distributed tracing
- Use `request-logs.cloud-run: false` in high-traffic services to reduce log costs
- Always monitor error logs (429 and 5xx are logged regardless of settings)

### Security

- Always use the `permission-prefix` for IAM-based authentication
- Use Cloud Armor for DDoS protection on public-facing services
- Enable CORS only when needed for browser-based clients
- Keep `internal-traffic: true` (default) to enable service-to-service communication within your VPC
- Use IAM bindings (`consumers.service-accounts`) for service-to-service authentication

### Multi-Region Deployments

- Deploy to multiple regions for high availability
- Use `europe-west1` as the primary region for European services
- Add `us-central1` and `asia-northeast1` for global services
- Global load balancing is automatically configured

### Domain Mappings and DNS

- Use `update-dns: if-missing` (default) to avoid accidental DNS changes
- Use `update-dns: always` only when migrating DNS entries
- Configure path-mappings for API versioning and routing

## Development

The `cloud-deploy` JSON schema documentation is generated with [json-schema-for-humans](https://github.com/coveooss/json-schema-for-humans).

Install it with pip

```bash
pip3 install json-schema-for-humans
```

And use the command below to update the generated documentation.

```bash
generate-schema-doc --config template_name=md cloud-deploy/src/utils/cloud-deploy.schema.json cloud-deploy/schema_doc.md
```
