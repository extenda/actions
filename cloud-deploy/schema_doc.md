# CloudDeploy

- [1. Property `CloudDeploy > oneOf > CloudRun`](#oneOf_i0)
  - [1.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run`](#oneOf_i0_cloud-run)
    - [1.1.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > service`](#oneOf_i0_cloud-run_service)
    - [1.1.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > resources`](#oneOf_i0_cloud-run_resources)
    - [1.1.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > protocol`](#oneOf_i0_cloud-run_protocol)
    - [1.1.4. Property `CloudDeploy > oneOf > CloudRun > cloud-run > timeout`](#oneOf_i0_cloud-run_timeout)
    - [1.1.5. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling`](#oneOf_i0_cloud-run_scaling)
      - [1.1.5.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling > concurrency`](#oneOf_i0_cloud-run_scaling_concurrency)
      - [1.1.5.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling > schedule`](#oneOf_i0_cloud-run_scaling_schedule)
        - [1.1.5.2.1. CloudDeploy > oneOf > CloudRun > cloud-run > scaling > schedule > ScheduledScaling](#oneOf_i0_cloud-run_scaling_schedule_items)
          - [1.1.5.2.1.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling > schedule > ScheduledScaling > scale-hours`](#oneOf_i0_cloud-run_scaling_schedule_items_scale-hours)
          - [1.1.5.2.1.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling > schedule > ScheduledScaling > region`](#oneOf_i0_cloud-run_scaling_schedule_items_region)
    - [1.1.6. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic`](#oneOf_i0_cloud-run_traffic)
      - [1.1.6.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > serve-traffic`](#oneOf_i0_cloud-run_traffic_serve-traffic)
      - [1.1.6.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary`](#oneOf_i0_cloud-run_traffic_canary)
        - [1.1.6.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 0`](#oneOf_i0_cloud-run_traffic_canary_oneOf_i0)
        - [1.1.6.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1`](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1)
          - [1.1.6.2.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1 > enabled`](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1_enabled)
          - [1.1.6.2.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1 > steps`](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1_steps)
            - [1.1.6.2.2.2.1. CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1 > steps > steps items](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1_steps_items)
          - [1.1.6.2.2.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1 > slack-channel`](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1_slack-channel)
      - [1.1.6.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > static-egress-ip`](#oneOf_i0_cloud-run_traffic_static-egress-ip)
      - [1.1.6.4. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > direct-vpc-connection`](#oneOf_i0_cloud-run_traffic_direct-vpc-connection)
    - [1.1.7. Property `CloudDeploy > oneOf > CloudRun > cloud-run > startup-cpu-boost`](#oneOf_i0_cloud-run_startup-cpu-boost)
    - [1.1.8. Property `CloudDeploy > oneOf > CloudRun > cloud-run > cpu-throttling`](#oneOf_i0_cloud-run_cpu-throttling)
    - [1.1.9. Property `CloudDeploy > oneOf > CloudRun > cloud-run > session-affinity`](#oneOf_i0_cloud-run_session-affinity)
    - [1.1.10. Property `CloudDeploy > oneOf > CloudRun > cloud-run > internal-traffic`](#oneOf_i0_cloud-run_internal-traffic)
    - [1.1.11. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring`](#oneOf_i0_cloud-run_monitoring)
      - [1.1.11.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > prometheus`](#oneOf_i0_cloud-run_monitoring_prometheus)
        - [1.1.11.1.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > prometheus > interval`](#oneOf_i0_cloud-run_monitoring_prometheus_interval)
        - [1.1.11.1.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > prometheus > path`](#oneOf_i0_cloud-run_monitoring_prometheus_path)
        - [1.1.11.1.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > prometheus > port`](#oneOf_i0_cloud-run_monitoring_prometheus_port)
      - [1.1.11.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry`](#oneOf_i0_cloud-run_monitoring_open-telemetry)
        - [1.1.11.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > set-environment-variables`](#oneOf_i0_cloud-run_monitoring_open-telemetry_set-environment-variables)
        - [1.1.11.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config`](#oneOf_i0_cloud-run_monitoring_open-telemetry_config)
          - [1.1.11.2.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 0`](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i0)
          - [1.1.11.2.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1`](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1)
            - [1.1.11.2.2.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > sampler`](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_sampler)
            - [1.1.11.2.2.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > sampler-ratio`](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_sampler-ratio)
            - [1.1.11.2.2.2.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > propagators`](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_propagators)
            - [1.1.11.2.2.2.4. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > otlp-exporter-protocol`](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_otlp-exporter-protocol)
            - [1.1.11.2.2.2.5. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > collect`](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_collect)
              - [1.1.11.2.2.2.5.1. CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > collect > collect items](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_collect_items)
      - [1.1.11.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > preview-tag`](#oneOf_i0_cloud-run_monitoring_preview-tag)
    - [1.1.12. Property `CloudDeploy > oneOf > CloudRun > cloud-run > request-logs`](#oneOf_i0_cloud-run_request-logs)
      - [1.1.12.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > request-logs > cloud-run`](#oneOf_i0_cloud-run_request-logs_cloud-run)
      - [1.1.12.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > request-logs > load-balancer`](#oneOf_i0_cloud-run_request-logs_load-balancer)
- [2. Property `CloudDeploy > oneOf > Kubernetes`](#oneOf_i1)
  - [2.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes`](#oneOf_i1_kubernetes)
    - [2.1.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > service`](#oneOf_i1_kubernetes_service)
    - [2.1.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > type`](#oneOf_i1_kubernetes_type)
    - [2.1.3. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > resources`](#oneOf_i1_kubernetes_resources)
      - [2.1.3.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > resources > allOf > Resources`](#oneOf_i1_kubernetes_resources_allOf_i0)
      - [2.1.3.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > resources > allOf > item 1`](#oneOf_i1_kubernetes_resources_allOf_i1)
        - [2.1.3.2.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > resources > allOf > item 1 > ephemeral-storage`](#oneOf_i1_kubernetes_resources_allOf_i1_ephemeral-storage)
    - [2.1.4. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > protocol`](#oneOf_i1_kubernetes_protocol)
    - [2.1.5. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > timeout`](#oneOf_i1_kubernetes_timeout)
    - [2.1.6. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > availability`](#oneOf_i1_kubernetes_availability)
    - [2.1.7. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > termination-grace-period`](#oneOf_i1_kubernetes_termination-grace-period)
    - [2.1.8. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling`](#oneOf_i1_kubernetes_scaling)
      - [2.1.8.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > cpu`](#oneOf_i1_kubernetes_scaling_cpu)
      - [2.1.8.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical`](#oneOf_i1_kubernetes_scaling_vertical)
        - [2.1.8.2.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > threshold`](#oneOf_i1_kubernetes_scaling_vertical_threshold)
        - [2.1.8.2.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > kafka-lag-threshold`](#oneOf_i1_kubernetes_scaling_vertical_kafka-lag-threshold)
        - [2.1.8.2.3. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > increments-cpu`](#oneOf_i1_kubernetes_scaling_vertical_increments-cpu)
        - [2.1.8.2.4. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > max-cpu`](#oneOf_i1_kubernetes_scaling_vertical_max-cpu)
        - [2.1.8.2.5. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > max-memory`](#oneOf_i1_kubernetes_scaling_vertical_max-memory)
        - [2.1.8.2.6. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > scale-up-interval`](#oneOf_i1_kubernetes_scaling_vertical_scale-up-interval)
        - [2.1.8.2.7. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > scale-up-threshold`](#oneOf_i1_kubernetes_scaling_vertical_scale-up-threshold)
    - [2.1.9. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > volumes`](#oneOf_i1_kubernetes_volumes)
      - [2.1.9.1. CloudDeploy > oneOf > Kubernetes > kubernetes > volumes > Volume](#oneOf_i1_kubernetes_volumes_items)
        - [2.1.9.1.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > volumes > Volume > disk-type`](#oneOf_i1_kubernetes_volumes_items_disk-type)
        - [2.1.9.1.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > volumes > Volume > size`](#oneOf_i1_kubernetes_volumes_items_size)
        - [2.1.9.1.3. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > volumes > Volume > mount-path`](#oneOf_i1_kubernetes_volumes_items_mount-path)
    - [2.1.10. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > monitoring`](#oneOf_i1_kubernetes_monitoring)
    - [2.1.11. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > request-logs`](#oneOf_i1_kubernetes_request-logs)
      - [2.1.11.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > request-logs > load-balancer`](#oneOf_i1_kubernetes_request-logs_load-balancer)
- [3. Property `CloudDeploy > labels`](#labels)
  - [3.1. Property `CloudDeploy > labels > component`](#labels_component)
  - [3.2. Property `CloudDeploy > labels > product`](#labels_product)
  - [3.3. Property `CloudDeploy > labels > iso-country`](#labels_iso-country)
  - [3.4. Property `CloudDeploy > labels > tenant-alias`](#labels_tenant-alias)
  - [3.5. Pattern Property `CloudDeploy > labels > Label`](#labels_pattern1)
- [4. Property `CloudDeploy > security`](#security)
  - [4.1. Property `CloudDeploy > security > oneOf > SecurityNone`](#security_oneOf_i0)
  - [4.2. Property `CloudDeploy > security > oneOf > IAMSettings`](#security_oneOf_i1)
    - [4.2.1. Property `CloudDeploy > security > oneOf > IAMSettings > permission-prefix`](#security_oneOf_i1_permission-prefix)
    - [4.2.2. Property `CloudDeploy > security > oneOf > IAMSettings > auth-proxy`](#security_oneOf_i1_auth-proxy)
    - [4.2.3. Property `CloudDeploy > security > oneOf > IAMSettings > system-name`](#security_oneOf_i1_system-name)
    - [4.2.4. Property `CloudDeploy > security > oneOf > IAMSettings > resources`](#security_oneOf_i1_resources)
      - [4.2.4.1. Property `CloudDeploy > security > oneOf > IAMSettings > resources > cpu`](#security_oneOf_i1_resources_cpu)
      - [4.2.4.2. Property `CloudDeploy > security > oneOf > IAMSettings > resources > memory`](#security_oneOf_i1_resources_memory)
    - [4.2.5. Property `CloudDeploy > security > oneOf > IAMSettings > preview-tag`](#security_oneOf_i1_preview-tag)
    - [4.2.6. Property `CloudDeploy > security > oneOf > IAMSettings > cloud-armor`](#security_oneOf_i1_cloud-armor)
      - [4.2.6.1. Property `CloudDeploy > security > oneOf > IAMSettings > cloud-armor > policy-name`](#security_oneOf_i1_cloud-armor_policy-name)
    - [4.2.7. Property `CloudDeploy > security > oneOf > IAMSettings > cors`](#security_oneOf_i1_cors)
      - [4.2.7.1. Property `CloudDeploy > security > oneOf > IAMSettings > cors > enabled`](#security_oneOf_i1_cors_enabled)
      - [4.2.7.2. Property `CloudDeploy > security > oneOf > IAMSettings > cors > additional-allow-origins`](#security_oneOf_i1_cors_additional-allow-origins)
        - [4.2.7.2.1. CloudDeploy > security > oneOf > IAMSettings > cors > additional-allow-origins > additional-allow-origins items](#security_oneOf_i1_cors_additional-allow-origins_items)
      - [4.2.7.3. Property `CloudDeploy > security > oneOf > IAMSettings > cors > additional-allow-headers`](#security_oneOf_i1_cors_additional-allow-headers)
        - [4.2.7.3.1. CloudDeploy > security > oneOf > IAMSettings > cors > additional-allow-headers > additional-allow-headers items](#security_oneOf_i1_cors_additional-allow-headers_items)
      - [4.2.7.4. Property `CloudDeploy > security > oneOf > IAMSettings > cors > additional-expose-headers`](#security_oneOf_i1_cors_additional-expose-headers)
        - [4.2.7.4.1. CloudDeploy > security > oneOf > IAMSettings > cors > additional-expose-headers > additional-expose-headers items](#security_oneOf_i1_cors_additional-expose-headers_items)
  - [4.3. Property `CloudDeploy > security > oneOf > IAMBindingSettings`](#security_oneOf_i2)
    - [4.3.1. Property `CloudDeploy > security > oneOf > IAMBindingSettings > cloud-armor`](#security_oneOf_i2_cloud-armor)
    - [4.3.2. Property `CloudDeploy > security > oneOf > IAMBindingSettings > consumers`](#security_oneOf_i2_consumers)
      - [4.3.2.1. Property `CloudDeploy > security > oneOf > IAMBindingSettings > consumers > service-accounts`](#security_oneOf_i2_consumers_service-accounts)
        - [4.3.2.1.1. CloudDeploy > security > oneOf > IAMBindingSettings > consumers > service-accounts > ConsumerAccount](#security_oneOf_i2_consumers_service-accounts_items)
      - [4.3.2.2. Property `CloudDeploy > security > oneOf > IAMBindingSettings > consumers > audiences`](#security_oneOf_i2_consumers_audiences)
        - [4.3.2.2.1. CloudDeploy > security > oneOf > IAMBindingSettings > consumers > audiences > ConsumerAudience](#security_oneOf_i2_consumers_audiences_items)
  - [4.4. Property `CloudDeploy > security > oneOf > CloudArmor`](#security_oneOf_i3)
    - [4.4.1. Property `CloudDeploy > security > oneOf > CloudArmor > cloud-armor`](#security_oneOf_i3_cloud-armor)
- [5. Property `CloudDeploy > sidecars`](#sidecars)
  - [5.1. Property `CloudDeploy > sidecars > evaluation`](#sidecars_evaluation)
    - [5.1.1. Property `CloudDeploy > sidecars > evaluation > enabled`](#sidecars_evaluation_enabled)
    - [5.1.2. Property `CloudDeploy > sidecars > evaluation > version`](#sidecars_evaluation_version)
    - [5.1.3. Property `CloudDeploy > sidecars > evaluation > env`](#sidecars_evaluation_env)
      - [5.1.3.1. Pattern Property `CloudDeploy > sidecars > evaluation > env > EnvVar`](#sidecars_evaluation_env_pattern1)
- [6. Property `CloudDeploy > environments`](#environments)
  - [6.1. Property `CloudDeploy > environments > production`](#environments_production)
    - [6.1.1. Property `CloudDeploy > environments > production > min-instances`](#environments_production_min-instances)
    - [6.1.2. Property `CloudDeploy > environments > production > max-instances`](#environments_production_max-instances)
    - [6.1.3. Property `CloudDeploy > environments > production > domain-mappings`](#environments_production_domain-mappings)
      - [6.1.3.1. CloudDeploy > environments > production > domain-mappings > Domain](#environments_production_domain-mappings_items)
    - [6.1.4. Property `CloudDeploy > environments > production > path-mappings`](#environments_production_path-mappings)
      - [6.1.4.1. CloudDeploy > environments > production > path-mappings > PathRule](#environments_production_path-mappings_items)
        - [6.1.4.1.1. Property `CloudDeploy > environments > production > path-mappings > PathRule > oneOf`](#environments_production_path-mappings_items_oneOf)
        - [6.1.4.1.2. Property `CloudDeploy > environments > production > path-mappings > PathRule > paths`](#environments_production_path-mappings_items_paths)
          - [6.1.4.1.2.1. CloudDeploy > environments > production > path-mappings > PathRule > paths > path](#environments_production_path-mappings_items_paths_items)
        - [6.1.4.1.3. Property `CloudDeploy > environments > production > path-mappings > PathRule > path-rewrite`](#environments_production_path-mappings_items_path-rewrite)
    - [6.1.5. Property `CloudDeploy > environments > production > env`](#environments_production_env)
      - [6.1.5.1. Pattern Property `CloudDeploy > environments > production > env > EnvVar`](#environments_production_env_pattern1)
    - [6.1.6. Property `CloudDeploy > environments > production > regions`](#environments_production_regions)
      - [6.1.6.1. CloudDeploy > environments > production > regions > GoogleRegion](#environments_production_regions_items)
  - [6.2. Property `CloudDeploy > environments > staging`](#environments_staging)
    - [6.2.1. Property `CloudDeploy > environments > staging > oneOf > StagingNone`](#environments_staging_oneOf_i0)
    - [6.2.2. Property `CloudDeploy > environments > staging > oneOf > Environment`](#environments_staging_oneOf_i1)

**Title:** CloudDeploy

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `combining`      |
| **Required**              | No               |
| **Additional properties** | Any type allowed |

| Property                         | Pattern | Type   | Deprecated | Definition                    | Title/Description |
| -------------------------------- | ------- | ------ | ---------- | ----------------------------- | ----------------- |
| + [labels](#labels )             | No      | object | No         | In #/definitions/Labels       | Labels            |
| + [security](#security )         | No      | object | No         | In #/definitions/Security     | Security          |
| - [sidecars](#sidecars )         | No      | object | No         | In #/definitions/Sidecars     | Sidecars          |
| + [environments](#environments ) | No      | object | No         | In #/definitions/Environments | Environments      |

| One of(Option)          |
| ----------------------- |
| [CloudRun](#oneOf_i0)   |
| [Kubernetes](#oneOf_i1) |

## <a name="oneOf_i0"></a>1. Property `CloudDeploy > oneOf > CloudRun`

**Title:** CloudRun

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `object`         |
| **Required**              | No               |
| **Additional properties** | Any type allowed |

| Property                            | Pattern | Type   | Deprecated | Definition                | Title/Description |
| ----------------------------------- | ------- | ------ | ---------- | ------------------------- | ----------------- |
| + [cloud-run](#oneOf_i0_cloud-run ) | No      | object | No         | In #/definitions/CloudRun | CloudRun          |

### <a name="oneOf_i0_cloud-run"></a>1.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run`

**Title:** CloudRun

|                           |                        |
| ------------------------- | ---------------------- |
| **Type**                  | `object`               |
| **Required**              | Yes                    |
| **Additional properties** | Not allowed            |
| **Defined in**            | #/definitions/CloudRun |

**Description:** Managed Cloud Run service

| Property                                                      | Pattern | Type             | Deprecated | Definition                                         | Title/Description                                                                |
| ------------------------------------------------------------- | ------- | ---------------- | ---------- | -------------------------------------------------- | -------------------------------------------------------------------------------- |
| + [service](#oneOf_i0_cloud-run_service )                     | No      | string           | No         | In #/definitions/ServiceName                       | ServiceName                                                                      |
| + [resources](#oneOf_i0_cloud-run_resources )                 | No      | object           | No         | Same as [resources](#security_oneOf_i1_resources ) | Resources                                                                        |
| + [protocol](#oneOf_i0_cloud-run_protocol )                   | No      | enum (of string) | No         | In #/definitions/Protocol                          | Protocol                                                                         |
| - [timeout](#oneOf_i0_cloud-run_timeout )                     | No      | integer          | No         | In #/definitions/RequestTimeout                    | RequestTimeout                                                                   |
| + [scaling](#oneOf_i0_cloud-run_scaling )                     | No      | object           | No         | -                                                  | ScalingCloudRun                                                                  |
| + [traffic](#oneOf_i0_cloud-run_traffic )                     | No      | object           | No         | -                                                  | TrafficCloudRun                                                                  |
| - [startup-cpu-boost](#oneOf_i0_cloud-run_startup-cpu-boost ) | No      | boolean          | No         | -                                                  | Whether to allocate extra CPU to containers on startup.                          |
| - [cpu-throttling](#oneOf_i0_cloud-run_cpu-throttling )       | No      | boolean          | No         | -                                                  | Whether to throttle the CPU when the container is not actively serving requests. |
| - [session-affinity](#oneOf_i0_cloud-run_session-affinity )   | No      | boolean          | No         | -                                                  | Whether to enable session affinity for connections to the service.               |
| - [internal-traffic](#oneOf_i0_cloud-run_internal-traffic )   | No      | boolean          | No         | -                                                  | Whether to setup internal traffic or not                                         |
| - [monitoring](#oneOf_i0_cloud-run_monitoring )               | No      | object           | No         | In #/definitions/Monitoring                        | Monitoring                                                                       |
| - [request-logs](#oneOf_i0_cloud-run_request-logs )           | No      | object           | No         | -                                                  | Configure which request logs to use (if any).                                    |

#### <a name="oneOf_i0_cloud-run_service"></a>1.1.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > service`

**Title:** ServiceName

|                |                           |
| -------------- | ------------------------- |
| **Type**       | `string`                  |
| **Required**   | Yes                       |
| **Defined in** | #/definitions/ServiceName |

**Description:** Service name

#### <a name="oneOf_i0_cloud-run_resources"></a>1.1.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > resources`

**Title:** Resources

|                           |                                           |
| ------------------------- | ----------------------------------------- |
| **Type**                  | `object`                                  |
| **Required**              | Yes                                       |
| **Additional properties** | Any type allowed                          |
| **Same definition as**    | [resources](#security_oneOf_i1_resources) |

**Description:** The requested resources

#### <a name="oneOf_i0_cloud-run_protocol"></a>1.1.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > protocol`

**Title:** Protocol

|                |                        |
| -------------- | ---------------------- |
| **Type**       | `enum (of string)`     |
| **Required**   | Yes                    |
| **Defined in** | #/definitions/Protocol |

**Description:** The type of protocol. Make sure to set http2 if this service is using gRPC or WebSockets

Must be one of:
* "http"
* "http2"

#### <a name="oneOf_i0_cloud-run_timeout"></a>1.1.4. Property `CloudDeploy > oneOf > CloudRun > cloud-run > timeout`

**Title:** RequestTimeout

|                |                              |
| -------------- | ---------------------------- |
| **Type**       | `integer`                    |
| **Required**   | No                           |
| **Default**    | `300`                        |
| **Defined in** | #/definitions/RequestTimeout |

**Description:** The request timeout in seconds

| Restrictions |           |
| ------------ | --------- |
| **Minimum**  | &ge; 1    |
| **Maximum**  | &le; 3600 |

#### <a name="oneOf_i0_cloud-run_scaling"></a>1.1.5. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling`

**Title:** ScalingCloudRun

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | Yes         |
| **Additional properties** | Not allowed |

**Description:** Scaling settings for Cloud Run

| Property                                                  | Pattern | Type    | Deprecated | Definition | Title/Description                                          |
| --------------------------------------------------------- | ------- | ------- | ---------- | ---------- | ---------------------------------------------------------- |
| + [concurrency](#oneOf_i0_cloud-run_scaling_concurrency ) | No      | integer | No         | -          | Concurrent number of requests that an instance can handle. |
| - [schedule](#oneOf_i0_cloud-run_scaling_schedule )       | No      | array   | No         | -          | -                                                          |

##### <a name="oneOf_i0_cloud-run_scaling_concurrency"></a>1.1.5.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling > concurrency`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | Yes       |

**Description:** Concurrent number of requests that an instance can handle.

| Restrictions |           |
| ------------ | --------- |
| **Minimum**  | &ge; 1    |
| **Maximum**  | &le; 1000 |

##### <a name="oneOf_i0_cloud-run_scaling_schedule"></a>1.1.5.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling > schedule`

|              |         |
| ------------ | ------- |
| **Type**     | `array` |
| **Required** | No      |

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                                | Description                |
| -------------------------------------------------------------- | -------------------------- |
| [ScheduledScaling](#oneOf_i0_cloud-run_scaling_schedule_items) | Scale in and out on demand |

###### <a name="oneOf_i0_cloud-run_scaling_schedule_items"></a>1.1.5.2.1. CloudDeploy > oneOf > CloudRun > cloud-run > scaling > schedule > ScheduledScaling

**Title:** ScheduledScaling

|                           |                                |
| ------------------------- | ------------------------------ |
| **Type**                  | `object`                       |
| **Required**              | No                             |
| **Additional properties** | Not allowed                    |
| **Defined in**            | #/definitions/ScheduledScaling |

**Description:** Scale in and out on demand

| Property                                                                 | Pattern | Type   | Deprecated | Definition | Title/Description                                |
| ------------------------------------------------------------------------ | ------- | ------ | ---------- | ---------- | ------------------------------------------------ |
| + [scale-hours](#oneOf_i0_cloud-run_scaling_schedule_items_scale-hours ) | No      | string | No         | -          | A string representing the hours to be scaled out |
| - [region](#oneOf_i0_cloud-run_scaling_schedule_items_region )           | No      | string | No         | -          | The region to target                             |

###### <a name="oneOf_i0_cloud-run_scaling_schedule_items_scale-hours"></a>1.1.5.2.1.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling > schedule > ScheduledScaling > scale-hours`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | Yes      |

**Description:** A string representing the hours to be scaled out

| Restrictions                      |                                                                                                                                                                                                                                                           |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Must match regular expression** | ```^[0-2]{1}[0-9]{1}:[0-5]{1}[0-9]{1}-[0-2]{1}[0-9]{1}:[0-5]{1}[0-9]{1}``` [Test](https://regex101.com/?regex=%5E%5B0-2%5D%7B1%7D%5B0-9%5D%7B1%7D%3A%5B0-5%5D%7B1%7D%5B0-9%5D%7B1%7D-%5B0-2%5D%7B1%7D%5B0-9%5D%7B1%7D%3A%5B0-5%5D%7B1%7D%5B0-9%5D%7B1%7D) |

###### <a name="oneOf_i0_cloud-run_scaling_schedule_items_region"></a>1.1.5.2.1.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > scaling > schedule > ScheduledScaling > region`

|              |                  |
| ------------ | ---------------- |
| **Type**     | `string`         |
| **Required** | No               |
| **Default**  | `"europe-west1"` |

**Description:** The region to target

#### <a name="oneOf_i0_cloud-run_traffic"></a>1.1.6. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic`

**Title:** TrafficCloudRun

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | Yes         |
| **Additional properties** | Not allowed |

**Description:** Traffic settings for Cloud Run

| Property                                                                      | Pattern | Type        | Deprecated | Definition | Title/Description                                                |
| ----------------------------------------------------------------------------- | ------- | ----------- | ---------- | ---------- | ---------------------------------------------------------------- |
| - [serve-traffic](#oneOf_i0_cloud-run_traffic_serve-traffic )                 | No      | boolean     | No         | -          | Deploy revision with or without traffic                          |
| - [canary](#oneOf_i0_cloud-run_traffic_canary )                               | No      | Combination | No         | -          | Automatic canary rollout configuration                           |
| + [static-egress-ip](#oneOf_i0_cloud-run_traffic_static-egress-ip )           | No      | boolean     | No         | -          | Use the NAT router when making external requests                 |
| - [direct-vpc-connection](#oneOf_i0_cloud-run_traffic_direct-vpc-connection ) | No      | boolean     | No         | -          | Whether to use the vpc connector or direct connection to the vpc |

##### <a name="oneOf_i0_cloud-run_traffic_serve-traffic"></a>1.1.6.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > serve-traffic`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |
| **Default**  | `true`    |

**Description:** Deploy revision with or without traffic

##### <a name="oneOf_i0_cloud-run_traffic_canary"></a>1.1.6.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary`

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `combining`      |
| **Required**              | No               |
| **Additional properties** | Any type allowed |

**Description:** Automatic canary rollout configuration

| One of(Option)                                        |
| ----------------------------------------------------- |
| [item 0](#oneOf_i0_cloud-run_traffic_canary_oneOf_i0) |
| [item 1](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1) |

###### <a name="oneOf_i0_cloud-run_traffic_canary_oneOf_i0"></a>1.1.6.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 0`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |

###### <a name="oneOf_i0_cloud-run_traffic_canary_oneOf_i1"></a>1.1.6.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1`

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

| Property                                                                      | Pattern | Type             | Deprecated | Definition | Title/Description                                                                                           |
| ----------------------------------------------------------------------------- | ------- | ---------------- | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------- |
| - [enabled](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1_enabled )             | No      | boolean          | No         | -          | Enable or disable canary without removing the configuration                                                 |
| - [steps](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1_steps )                 | No      | array of integer | No         | -          | Ordered traffic percentages to progress through; 100 is appended automatically if not already the last step |
| - [slack-channel](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1_slack-channel ) | No      | string           | No         | -          | Slack channel for canary notifications                                                                      |

###### <a name="oneOf_i0_cloud-run_traffic_canary_oneOf_i1_enabled"></a>1.1.6.2.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1 > enabled`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |
| **Default**  | `true`    |

**Description:** Enable or disable canary without removing the configuration

###### <a name="oneOf_i0_cloud-run_traffic_canary_oneOf_i1_steps"></a>1.1.6.2.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1 > steps`

|              |                    |
| ------------ | ------------------ |
| **Type**     | `array of integer` |
| **Required** | No                 |

**Description:** Ordered traffic percentages to progress through; 100 is appended automatically if not already the last step

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | 2                  |
| **Max items**        | 7                  |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                                        | Description |
| ---------------------------------------------------------------------- | ----------- |
| [steps items](#oneOf_i0_cloud-run_traffic_canary_oneOf_i1_steps_items) | -           |

###### <a name="oneOf_i0_cloud-run_traffic_canary_oneOf_i1_steps_items"></a>1.1.6.2.2.2.1. CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1 > steps > steps items

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | No        |

| Restrictions |          |
| ------------ | -------- |
| **Minimum**  | &ge; 1   |
| **Maximum**  | &le; 100 |

###### <a name="oneOf_i0_cloud-run_traffic_canary_oneOf_i1_slack-channel"></a>1.1.6.2.2.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > canary > oneOf > item 1 > slack-channel`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Slack channel for canary notifications

##### <a name="oneOf_i0_cloud-run_traffic_static-egress-ip"></a>1.1.6.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > static-egress-ip`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | Yes       |
| **Default**  | `true`    |

**Description:** Use the NAT router when making external requests

##### <a name="oneOf_i0_cloud-run_traffic_direct-vpc-connection"></a>1.1.6.4. Property `CloudDeploy > oneOf > CloudRun > cloud-run > traffic > direct-vpc-connection`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |
| **Default**  | `true`    |

**Description:** Whether to use the vpc connector or direct connection to the vpc

#### <a name="oneOf_i0_cloud-run_startup-cpu-boost"></a>1.1.7. Property `CloudDeploy > oneOf > CloudRun > cloud-run > startup-cpu-boost`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |
| **Default**  | `false`   |

**Description:** Whether to allocate extra CPU to containers on startup.

#### <a name="oneOf_i0_cloud-run_cpu-throttling"></a>1.1.8. Property `CloudDeploy > oneOf > CloudRun > cloud-run > cpu-throttling`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |
| **Default**  | `true`    |

**Description:** Whether to throttle the CPU when the container is not actively serving requests.

#### <a name="oneOf_i0_cloud-run_session-affinity"></a>1.1.9. Property `CloudDeploy > oneOf > CloudRun > cloud-run > session-affinity`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |
| **Default**  | `false`   |

**Description:** Whether to enable session affinity for connections to the service.

#### <a name="oneOf_i0_cloud-run_internal-traffic"></a>1.1.10. Property `CloudDeploy > oneOf > CloudRun > cloud-run > internal-traffic`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |
| **Default**  | `true`    |

**Description:** Whether to setup internal traffic or not

#### <a name="oneOf_i0_cloud-run_monitoring"></a>1.1.11. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring`

**Title:** Monitoring

|                           |                          |
| ------------------------- | ------------------------ |
| **Type**                  | `object`                 |
| **Required**              | No                       |
| **Additional properties** | Not allowed              |
| **Defined in**            | #/definitions/Monitoring |

| Property                                                           | Pattern | Type   | Deprecated | Definition | Title/Description                                                                                          |
| ------------------------------------------------------------------ | ------- | ------ | ---------- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| - [prometheus](#oneOf_i0_cloud-run_monitoring_prometheus )         | No      | object | No         | -          | -                                                                                                          |
| - [open-telemetry](#oneOf_i0_cloud-run_monitoring_open-telemetry ) | No      | object | No         | -          | -                                                                                                          |
| - [preview-tag](#oneOf_i0_cloud-run_monitoring_preview-tag )       | No      | string | No         | -          | Use a preview build of the OTEL collector. If not set, the generally available and stable release is used. |

##### <a name="oneOf_i0_cloud-run_monitoring_prometheus"></a>1.1.11.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > prometheus`

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

| Property                                                          | Pattern | Type    | Deprecated | Definition | Title/Description              |
| ----------------------------------------------------------------- | ------- | ------- | ---------- | ---------- | ------------------------------ |
| + [interval](#oneOf_i0_cloud-run_monitoring_prometheus_interval ) | No      | integer | No         | -          | The scrape interval in seconds |
| - [path](#oneOf_i0_cloud-run_monitoring_prometheus_path )         | No      | string  | No         | -          | The scrape path                |
| - [port](#oneOf_i0_cloud-run_monitoring_prometheus_port )         | No      | integer | No         | -          | The scrape port                |

###### <a name="oneOf_i0_cloud-run_monitoring_prometheus_interval"></a>1.1.11.1.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > prometheus > interval`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | Yes       |

**Description:** The scrape interval in seconds

| Restrictions |         |
| ------------ | ------- |
| **Minimum**  | &ge; 10 |

###### <a name="oneOf_i0_cloud-run_monitoring_prometheus_path"></a>1.1.11.1.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > prometheus > path`

|              |              |
| ------------ | ------------ |
| **Type**     | `string`     |
| **Required** | No           |
| **Default**  | `"/metrics"` |

**Description:** The scrape path

###### <a name="oneOf_i0_cloud-run_monitoring_prometheus_port"></a>1.1.11.1.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > prometheus > port`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | No        |
| **Default**  | `8080`    |

**Description:** The scrape port

##### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry"></a>1.1.11.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry`

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

| Property                                                                                                | Pattern | Type        | Deprecated | Definition | Title/Description                                              |
| ------------------------------------------------------------------------------------------------------- | ------- | ----------- | ---------- | ---------- | -------------------------------------------------------------- |
| - [set-environment-variables](#oneOf_i0_cloud-run_monitoring_open-telemetry_set-environment-variables ) | No      | boolean     | No         | -          | Set the Open Telemetry configuration as environment variables. |
| + [config](#oneOf_i0_cloud-run_monitoring_open-telemetry_config )                                       | No      | Combination | No         | -          | -                                                              |

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_set-environment-variables"></a>1.1.11.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > set-environment-variables`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |
| **Default**  | `true`    |

**Description:** Set the Open Telemetry configuration as environment variables.

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_config"></a>1.1.11.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config`

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `combining`      |
| **Required**              | Yes              |
| **Additional properties** | Any type allowed |

| One of(Option)                                                          |
| ----------------------------------------------------------------------- |
| [item 0](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i0) |
| [item 1](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1) |

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i0"></a>1.1.11.2.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 0`

|              |                    |
| ------------ | ------------------ |
| **Type**     | `enum (of string)` |
| **Required** | No                 |

**Description:** Auto configure OTEL with default values.

Must be one of:
* "auto"

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1"></a>1.1.11.2.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1`

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

**Description:** OTEL configuration with custom settings.

| Property                                                                                                          | Pattern | Type                      | Deprecated | Definition | Title/Description                                 |
| ----------------------------------------------------------------------------------------------------------------- | ------- | ------------------------- | ---------- | ---------- | ------------------------------------------------- |
| - [sampler](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_sampler )                               | No      | enum (of string)          | No         | -          | The trace sampler                                 |
| - [sampler-ratio](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_sampler-ratio )                   | No      | number                    | No         | -          | The sampler ratio for ratio-based samplers        |
| - [propagators](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_propagators )                       | No      | array                     | No         | -          | The context propagators to be used.               |
| - [otlp-exporter-protocol](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_otlp-exporter-protocol ) | No      | enum (of string)          | No         | -          | The OTLP exporter protocol to use.                |
| - [collect](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_collect )                               | No      | array of enum (of string) | No         | -          | Signals that are to be exported to the collector. |

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_sampler"></a>1.1.11.2.2.2.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > sampler`

|              |                            |
| ------------ | -------------------------- |
| **Type**     | `enum (of string)`         |
| **Required** | No                         |
| **Default**  | `"parentbased_always_off"` |

**Description:** The trace sampler

Must be one of:
* "always_on"
* "always_off"
* "traceidratio"
* "parentbased_always_on"
* "parentbased_always_off"
* "parentbased_traceidratio"

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_sampler-ratio"></a>1.1.11.2.2.2.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > sampler-ratio`

|              |          |
| ------------ | -------- |
| **Type**     | `number` |
| **Required** | No       |
| **Default**  | `1.0`    |

**Description:** The sampler ratio for ratio-based samplers

| Restrictions |     |
| ------------ | --- |
| **Minimum**  | N/A |
| **Maximum**  | N/A |

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_propagators"></a>1.1.11.2.2.2.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > propagators`

|              |                                     |
| ------------ | ----------------------------------- |
| **Type**     | `array`                             |
| **Required** | No                                  |
| **Default**  | `["b3", "tracecontext", "baggage"]` |

**Description:** The context propagators to be used.

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | N/A                |

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_otlp-exporter-protocol"></a>1.1.11.2.2.2.4. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > otlp-exporter-protocol`

|              |                    |
| ------------ | ------------------ |
| **Type**     | `enum (of string)` |
| **Required** | No                 |
| **Default**  | `"grpc"`           |

**Description:** The OTLP exporter protocol to use.

Must be one of:
* "http/protobuf"
* "grpc"

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_collect"></a>1.1.11.2.2.2.5. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > collect`

|              |                             |
| ------------ | --------------------------- |
| **Type**     | `array of enum (of string)` |
| **Required** | No                          |
| **Default**  | `["traces"]`                |

**Description:** Signals that are to be exported to the collector.

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                                                              | Description |
| -------------------------------------------------------------------------------------------- | ----------- |
| [collect items](#oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_collect_items) | -           |

###### <a name="oneOf_i0_cloud-run_monitoring_open-telemetry_config_oneOf_i1_collect_items"></a>1.1.11.2.2.2.5.1. CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > open-telemetry > config > oneOf > item 1 > collect > collect items

|              |                    |
| ------------ | ------------------ |
| **Type**     | `enum (of string)` |
| **Required** | No                 |

Must be one of:
* "metrics"
* "traces"

##### <a name="oneOf_i0_cloud-run_monitoring_preview-tag"></a>1.1.11.3. Property `CloudDeploy > oneOf > CloudRun > cloud-run > monitoring > preview-tag`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Use a preview build of the OTEL collector. If not set, the generally available and stable release is used.

| Restrictions                      |                                                                                                                                     |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Must match regular expression** | ```^v\d{1,2}\.\d{1,3}\.\d{1,2}$``` [Test](https://regex101.com/?regex=%5Ev%5Cd%7B1%2C2%7D%5C.%5Cd%7B1%2C3%7D%5C.%5Cd%7B1%2C2%7D%24) |

#### <a name="oneOf_i0_cloud-run_request-logs"></a>1.1.12. Property `CloudDeploy > oneOf > CloudRun > cloud-run > request-logs`

|                           |                                               |
| ------------------------- | --------------------------------------------- |
| **Type**                  | `object`                                      |
| **Required**              | No                                            |
| **Additional properties** | Not allowed                                   |
| **Default**               | `{"cloud-run": true, "load-balancer": false}` |

**Description:** Configure which request logs to use (if any).

| Property                                                           | Pattern | Type    | Deprecated | Definition | Title/Description                                                                                     |
| ------------------------------------------------------------------ | ------- | ------- | ---------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| + [cloud-run](#oneOf_i0_cloud-run_request-logs_cloud-run )         | No      | boolean | No         | -          | Enable cloud-run request logs. The logs for 429 and 5xx requests are always logged, even if disabled. |
| - [load-balancer](#oneOf_i0_cloud-run_request-logs_load-balancer ) | No      | boolean | No         | -          | Enable load balancer request logs. The logs will be enabled with 1.0 sample rate.                     |

##### <a name="oneOf_i0_cloud-run_request-logs_cloud-run"></a>1.1.12.1. Property `CloudDeploy > oneOf > CloudRun > cloud-run > request-logs > cloud-run`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | Yes       |
| **Default**  | `true`    |

**Description:** Enable cloud-run request logs. The logs for 429 and 5xx requests are always logged, even if disabled.

##### <a name="oneOf_i0_cloud-run_request-logs_load-balancer"></a>1.1.12.2. Property `CloudDeploy > oneOf > CloudRun > cloud-run > request-logs > load-balancer`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | No        |
| **Default**  | `false`   |

**Description:** Enable load balancer request logs. The logs will be enabled with 1.0 sample rate.

## <a name="oneOf_i1"></a>2. Property `CloudDeploy > oneOf > Kubernetes`

**Title:** Kubernetes

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `object`         |
| **Required**              | No               |
| **Additional properties** | Any type allowed |

| Property                              | Pattern | Type   | Deprecated | Definition                  | Title/Description |
| ------------------------------------- | ------- | ------ | ---------- | --------------------------- | ----------------- |
| + [kubernetes](#oneOf_i1_kubernetes ) | No      | object | No         | In #/definitions/Kubernetes | Kubernetes        |

### <a name="oneOf_i1_kubernetes"></a>2.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes`

**Title:** Kubernetes

|                           |                          |
| ------------------------- | ------------------------ |
| **Type**                  | `object`                 |
| **Required**              | Yes                      |
| **Additional properties** | Not allowed              |
| **Defined in**            | #/definitions/Kubernetes |

**Description:** A kubernetes service

| Property                                                                     | Pattern | Type             | Deprecated | Definition                                            | Title/Description                             |
| ---------------------------------------------------------------------------- | ------- | ---------------- | ---------- | ----------------------------------------------------- | --------------------------------------------- |
| + [service](#oneOf_i1_kubernetes_service )                                   | No      | string           | No         | Same as [service](#oneOf_i0_cloud-run_service )       | ServiceName                                   |
| + [type](#oneOf_i1_kubernetes_type )                                         | No      | enum (of string) | No         | -                                                     | The type of service                           |
| + [resources](#oneOf_i1_kubernetes_resources )                               | No      | Combination      | No         | -                                                     | -                                             |
| + [protocol](#oneOf_i1_kubernetes_protocol )                                 | No      | enum (of string) | No         | Same as [protocol](#oneOf_i0_cloud-run_protocol )     | Protocol                                      |
| - [timeout](#oneOf_i1_kubernetes_timeout )                                   | No      | integer          | No         | Same as [timeout](#oneOf_i0_cloud-run_timeout )       | RequestTimeout                                |
| - [availability](#oneOf_i1_kubernetes_availability )                         | No      | enum (of string) | No         | In #/definitions/Availability                         | Availability                                  |
| - [termination-grace-period](#oneOf_i1_kubernetes_termination-grace-period ) | No      | integer          | No         | -                                                     | The termination grace period in seconds       |
| + [scaling](#oneOf_i1_kubernetes_scaling )                                   | No      | object           | No         | -                                                     | ScalingKubernetes                             |
| - [volumes](#oneOf_i1_kubernetes_volumes )                                   | No      | array of object  | No         | -                                                     | Volumes                                       |
| - [monitoring](#oneOf_i1_kubernetes_monitoring )                             | No      | object           | No         | Same as [monitoring](#oneOf_i0_cloud-run_monitoring ) | Monitoring                                    |
| - [request-logs](#oneOf_i1_kubernetes_request-logs )                         | No      | object           | No         | -                                                     | Configure which request logs to use (if any). |

#### <a name="oneOf_i1_kubernetes_service"></a>2.1.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > service`

**Title:** ServiceName

|                        |                                        |
| ---------------------- | -------------------------------------- |
| **Type**               | `string`                               |
| **Required**           | Yes                                    |
| **Same definition as** | [service](#oneOf_i0_cloud-run_service) |

**Description:** Service name

#### <a name="oneOf_i1_kubernetes_type"></a>2.1.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > type`

|              |                    |
| ------------ | ------------------ |
| **Type**     | `enum (of string)` |
| **Required** | Yes                |

**Description:** The type of service

Must be one of:
* "Deployment"
* "StatefulSet"

#### <a name="oneOf_i1_kubernetes_resources"></a>2.1.3. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > resources`

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `combining`      |
| **Required**              | Yes              |
| **Additional properties** | Any type allowed |

| All of(Requirement)                                  |
| ---------------------------------------------------- |
| [Resources](#oneOf_i1_kubernetes_resources_allOf_i0) |
| [item 1](#oneOf_i1_kubernetes_resources_allOf_i1)    |

##### <a name="oneOf_i1_kubernetes_resources_allOf_i0"></a>2.1.3.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > resources > allOf > Resources`

**Title:** Resources

|                           |                                           |
| ------------------------- | ----------------------------------------- |
| **Type**                  | `object`                                  |
| **Required**              | No                                        |
| **Additional properties** | Any type allowed                          |
| **Same definition as**    | [resources](#security_oneOf_i1_resources) |

**Description:** The requested resources

##### <a name="oneOf_i1_kubernetes_resources_allOf_i1"></a>2.1.3.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > resources > allOf > item 1`

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `object`         |
| **Required**              | No               |
| **Additional properties** | Any type allowed |

| Property                                                                          | Pattern | Type   | Deprecated | Definition | Title/Description                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------- | ------- | ------ | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| - [ephemeral-storage](#oneOf_i1_kubernetes_resources_allOf_i1_ephemeral-storage ) | No      | string | No         | -          | Opt-in ephemeral storage for the user container. When omitted, the GKE default (1Gi) applies. Max 7Gi to leave room for up to 3 sidecars (security, collector, evaluation) at about 1Gi each within the 10Gi pod limit. |

###### <a name="oneOf_i1_kubernetes_resources_allOf_i1_ephemeral-storage"></a>2.1.3.2.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > resources > allOf > item 1 > ephemeral-storage`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Opt-in ephemeral storage for the user container. When omitted, the GKE default (1Gi) applies. Max 7Gi to leave room for up to 3 sidecars (security, collector, evaluation) at about 1Gi each within the 10Gi pod limit.

| Restrictions                      |                                                                       |
| --------------------------------- | --------------------------------------------------------------------- |
| **Must match regular expression** | ```^[1-7]Gi$``` [Test](https://regex101.com/?regex=%5E%5B1-7%5DGi%24) |

#### <a name="oneOf_i1_kubernetes_protocol"></a>2.1.4. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > protocol`

**Title:** Protocol

|                        |                                          |
| ---------------------- | ---------------------------------------- |
| **Type**               | `enum (of string)`                       |
| **Required**           | Yes                                      |
| **Same definition as** | [protocol](#oneOf_i0_cloud-run_protocol) |

**Description:** The type of protocol. Make sure to set http2 if this service is using gRPC or WebSockets

#### <a name="oneOf_i1_kubernetes_timeout"></a>2.1.5. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > timeout`

**Title:** RequestTimeout

|                        |                                        |
| ---------------------- | -------------------------------------- |
| **Type**               | `integer`                              |
| **Required**           | No                                     |
| **Default**            | `300`                                  |
| **Same definition as** | [timeout](#oneOf_i0_cloud-run_timeout) |

**Description:** The request timeout in seconds

#### <a name="oneOf_i1_kubernetes_availability"></a>2.1.6. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > availability`

**Title:** Availability

|                |                            |
| -------------- | -------------------------- |
| **Type**       | `enum (of string)`         |
| **Required**   | No                         |
| **Defined in** | #/definitions/Availability |

**Description:** Availability to configure priority on autoscaling

Must be one of:
* "low"
* "high"

#### <a name="oneOf_i1_kubernetes_termination-grace-period"></a>2.1.7. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > termination-grace-period`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | No        |
| **Default**  | `90`      |

**Description:** The termination grace period in seconds

| Restrictions |          |
| ------------ | -------- |
| **Minimum**  | &ge; 30  |
| **Maximum**  | &le; 600 |

#### <a name="oneOf_i1_kubernetes_scaling"></a>2.1.8. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling`

**Title:** ScalingKubernetes

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | Yes         |
| **Additional properties** | Not allowed |

**Description:** Scaling settings for Kubernetes

| Property                                             | Pattern | Type    | Deprecated | Definition | Title/Description                               |
| ---------------------------------------------------- | ------- | ------- | ---------- | ---------- | ----------------------------------------------- |
| - [cpu](#oneOf_i1_kubernetes_scaling_cpu )           | No      | integer | No         | -          | Average CPU percentage utilization for scaling. |
| - [vertical](#oneOf_i1_kubernetes_scaling_vertical ) | No      | object  | No         | -          | Config for vertical scaling                     |

##### <a name="oneOf_i1_kubernetes_scaling_cpu"></a>2.1.8.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > cpu`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | No        |

**Description:** Average CPU percentage utilization for scaling.

| Restrictions |          |
| ------------ | -------- |
| **Minimum**  | &ge; 0   |
| **Maximum**  | &le; 100 |

##### <a name="oneOf_i1_kubernetes_scaling_vertical"></a>2.1.8.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical`

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `object`         |
| **Required**              | No               |
| **Additional properties** | Any type allowed |

**Description:** Config for vertical scaling

| Property                                                                            | Pattern | Type    | Deprecated | Definition | Title/Description                                                                 |
| ----------------------------------------------------------------------------------- | ------- | ------- | ---------- | ---------- | --------------------------------------------------------------------------------- |
| - [threshold](#oneOf_i1_kubernetes_scaling_vertical_threshold )                     | No      | integer | No         | -          | CPU percentage utilization for 1 pod to trigger vertical scaling.                 |
| - [kafka-lag-threshold](#oneOf_i1_kubernetes_scaling_vertical_kafka-lag-threshold ) | No      | integer | No         | -          | Kafka lag threshold for vertical scaling.                                         |
| - [increments-cpu](#oneOf_i1_kubernetes_scaling_vertical_increments-cpu )           | No      | number  | No         | -          | CPU request increase on scale out trigger                                         |
| - [max-cpu](#oneOf_i1_kubernetes_scaling_vertical_max-cpu )                         | No      | number  | No         | -          | Max CPU allowed on scale out                                                      |
| - [max-memory](#oneOf_i1_kubernetes_scaling_vertical_max-memory )                   | No      | string  | No         | -          | Max memory allowed on scale out in (Mi)                                           |
| - [scale-up-interval](#oneOf_i1_kubernetes_scaling_vertical_scale-up-interval )     | No      | integer | No         | -          | interval between scale ups                                                        |
| - [scale-up-threshold](#oneOf_i1_kubernetes_scaling_vertical_scale-up-threshold )   | No      | integer | No         | -          | the number of successfull scale up checks(minutes) before a scale up is triggered |

###### <a name="oneOf_i1_kubernetes_scaling_vertical_threshold"></a>2.1.8.2.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > threshold`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | No        |

**Description:** CPU percentage utilization for 1 pod to trigger vertical scaling.

| Restrictions |          |
| ------------ | -------- |
| **Minimum**  | &ge; 10  |
| **Maximum**  | &le; 100 |

###### <a name="oneOf_i1_kubernetes_scaling_vertical_kafka-lag-threshold"></a>2.1.8.2.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > kafka-lag-threshold`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | No        |

**Description:** Kafka lag threshold for vertical scaling.

| Restrictions |        |
| ------------ | ------ |
| **Minimum**  | &ge; 0 |

###### <a name="oneOf_i1_kubernetes_scaling_vertical_increments-cpu"></a>2.1.8.2.3. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > increments-cpu`

|              |          |
| ------------ | -------- |
| **Type**     | `number` |
| **Required** | No       |

**Description:** CPU request increase on scale out trigger

| Restrictions |        |
| ------------ | ------ |
| **Minimum**  | N/A    |
| **Maximum**  | &le; 8 |

###### <a name="oneOf_i1_kubernetes_scaling_vertical_max-cpu"></a>2.1.8.2.4. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > max-cpu`

|              |          |
| ------------ | -------- |
| **Type**     | `number` |
| **Required** | No       |

**Description:** Max CPU allowed on scale out

| Restrictions |         |
| ------------ | ------- |
| **Minimum**  | N/A     |
| **Maximum**  | &le; 10 |

###### <a name="oneOf_i1_kubernetes_scaling_vertical_max-memory"></a>2.1.8.2.5. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > max-memory`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Max memory allowed on scale out in (Mi)

| Restrictions                      |                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| **Must match regular expression** | ```^[0-9]+(M\|G)i``` [Test](https://regex101.com/?regex=%5E%5B0-9%5D%2B%28M%7CG%29i) |

###### <a name="oneOf_i1_kubernetes_scaling_vertical_scale-up-interval"></a>2.1.8.2.6. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > scale-up-interval`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | No        |

**Description:** interval between scale ups

| Restrictions |         |
| ------------ | ------- |
| **Minimum**  | &ge; 1  |
| **Maximum**  | &le; 15 |

###### <a name="oneOf_i1_kubernetes_scaling_vertical_scale-up-threshold"></a>2.1.8.2.7. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > scaling > vertical > scale-up-threshold`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | No        |
| **Default**  | `1`       |

**Description:** the number of successfull scale up checks(minutes) before a scale up is triggered

| Restrictions |         |
| ------------ | ------- |
| **Minimum**  | &ge; 1  |
| **Maximum**  | &le; 10 |

#### <a name="oneOf_i1_kubernetes_volumes"></a>2.1.9. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > volumes`

**Title:** Volumes

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of object` |
| **Required** | No                |

**Description:** Volumes to mount. Volumes are only supported with StatefulSet.

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be              | Description    |
| -------------------------------------------- | -------------- |
| [Volume](#oneOf_i1_kubernetes_volumes_items) | A volume mount |

##### <a name="oneOf_i1_kubernetes_volumes_items"></a>2.1.9.1. CloudDeploy > oneOf > Kubernetes > kubernetes > volumes > Volume

**Title:** Volume

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

**Description:** A volume mount

| Property                                                       | Pattern | Type             | Deprecated | Definition | Title/Description |
| -------------------------------------------------------------- | ------- | ---------------- | ---------- | ---------- | ----------------- |
| - [disk-type](#oneOf_i1_kubernetes_volumes_items_disk-type )   | No      | enum (of string) | No         | -          | The disk type     |
| + [size](#oneOf_i1_kubernetes_volumes_items_size )             | No      | string           | No         | -          | The disk size     |
| + [mount-path](#oneOf_i1_kubernetes_volumes_items_mount-path ) | No      | string           | No         | -          | The mount path    |

###### <a name="oneOf_i1_kubernetes_volumes_items_disk-type"></a>2.1.9.1.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > volumes > Volume > disk-type`

|              |                    |
| ------------ | ------------------ |
| **Type**     | `enum (of string)` |
| **Required** | No                 |
| **Default**  | `"ssd"`            |

**Description:** The disk type

Must be one of:
* "hdd"
* "ssd-balanced"
* "ssd"

###### <a name="oneOf_i1_kubernetes_volumes_items_size"></a>2.1.9.1.2. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > volumes > Volume > size`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | Yes      |

**Description:** The disk size

| Restrictions                      |                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| **Must match regular expression** | ```^[0-9]+(M\|G)i``` [Test](https://regex101.com/?regex=%5E%5B0-9%5D%2B%28M%7CG%29i) |

###### <a name="oneOf_i1_kubernetes_volumes_items_mount-path"></a>2.1.9.1.3. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > volumes > Volume > mount-path`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | Yes      |

**Description:** The mount path

#### <a name="oneOf_i1_kubernetes_monitoring"></a>2.1.10. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > monitoring`

**Title:** Monitoring

|                           |                                              |
| ------------------------- | -------------------------------------------- |
| **Type**                  | `object`                                     |
| **Required**              | No                                           |
| **Additional properties** | Not allowed                                  |
| **Same definition as**    | [monitoring](#oneOf_i0_cloud-run_monitoring) |

#### <a name="oneOf_i1_kubernetes_request-logs"></a>2.1.11. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > request-logs`

|                           |                            |
| ------------------------- | -------------------------- |
| **Type**                  | `object`                   |
| **Required**              | No                         |
| **Additional properties** | Not allowed                |
| **Default**               | `{"load-balancer": false}` |

**Description:** Configure which request logs to use (if any).

| Property                                                            | Pattern | Type    | Deprecated | Definition | Title/Description                                                                 |
| ------------------------------------------------------------------- | ------- | ------- | ---------- | ---------- | --------------------------------------------------------------------------------- |
| + [load-balancer](#oneOf_i1_kubernetes_request-logs_load-balancer ) | No      | boolean | No         | -          | Enable load balancer request logs. The logs will be enabled with 1.0 sample rate. |

##### <a name="oneOf_i1_kubernetes_request-logs_load-balancer"></a>2.1.11.1. Property `CloudDeploy > oneOf > Kubernetes > kubernetes > request-logs > load-balancer`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | Yes       |
| **Default**  | `false`   |

**Description:** Enable load balancer request logs. The logs will be enabled with 1.0 sample rate.

## <a name="labels"></a>3. Property `CloudDeploy > labels`

**Title:** Labels

|                           |                      |
| ------------------------- | -------------------- |
| **Type**                  | `object`             |
| **Required**              | Yes                  |
| **Additional properties** | Not allowed          |
| **Defined in**            | #/definitions/Labels |

| Property                                | Pattern | Type   | Deprecated | Definition                              | Title/Description |
| --------------------------------------- | ------- | ------ | ---------- | --------------------------------------- | ----------------- |
| + [component](#labels_component )       | No      | string | No         | In #/definitions/Label                  | Label             |
| + [product](#labels_product )           | No      | string | No         | Same as [component](#labels_component ) | Label             |
| - [iso-country](#labels_iso-country )   | No      | string | No         | In #/definitions/Label                  | Label             |
| - [tenant-alias](#labels_tenant-alias ) | No      | string | No         | In #/definitions/Label                  | Label             |
| - [^[a-z-]+$](#labels_pattern1 )        | Yes     | string | No         | Same as [component](#labels_component ) | Label             |

### <a name="labels_component"></a>3.1. Property `CloudDeploy > labels > component`

**Title:** Label

|                |                     |
| -------------- | ------------------- |
| **Type**       | `string`            |
| **Required**   | Yes                 |
| **Defined in** | #/definitions/Label |

**Description:** A label value

| Restrictions                      |                                                                         |
| --------------------------------- | ----------------------------------------------------------------------- |
| **Must match regular expression** | ```^[a-z-]+$``` [Test](https://regex101.com/?regex=%5E%5Ba-z-%5D%2B%24) |

### <a name="labels_product"></a>3.2. Property `CloudDeploy > labels > product`

**Title:** Label

|                        |                                |
| ---------------------- | ------------------------------ |
| **Type**               | `string`                       |
| **Required**           | Yes                            |
| **Same definition as** | [component](#labels_component) |

**Description:** A label value

### <a name="labels_iso-country"></a>3.3. Property `CloudDeploy > labels > iso-country`

**Title:** Label

|                |                     |
| -------------- | ------------------- |
| **Type**       | `string`            |
| **Required**   | No                  |
| **Default**    | `"global"`          |
| **Defined in** | #/definitions/Label |

**Description:** A label value

| Restrictions                      |                                                                         |
| --------------------------------- | ----------------------------------------------------------------------- |
| **Must match regular expression** | ```^[a-z-]+$``` [Test](https://regex101.com/?regex=%5E%5Ba-z-%5D%2B%24) |

### <a name="labels_tenant-alias"></a>3.4. Property `CloudDeploy > labels > tenant-alias`

**Title:** Label

|                |                     |
| -------------- | ------------------- |
| **Type**       | `string`            |
| **Required**   | No                  |
| **Default**    | `"multi-tenant"`    |
| **Defined in** | #/definitions/Label |

**Description:** A label value

| Restrictions                      |                                                                         |
| --------------------------------- | ----------------------------------------------------------------------- |
| **Must match regular expression** | ```^[a-z-]+$``` [Test](https://regex101.com/?regex=%5E%5Ba-z-%5D%2B%24) |

### <a name="labels_pattern1"></a>3.5. Pattern Property `CloudDeploy > labels > Label`
> All properties whose name matches the regular expression
```^[a-z-]+$``` ([Test](https://regex101.com/?regex=%5E%5Ba-z-%5D%2B%24))
must respect the following conditions

**Title:** Label

|                        |                                |
| ---------------------- | ------------------------------ |
| **Type**               | `string`                       |
| **Required**           | No                             |
| **Same definition as** | [component](#labels_component) |

**Description:** A label value

## <a name="security"></a>4. Property `CloudDeploy > security`

**Title:** Security

|                           |                        |
| ------------------------- | ---------------------- |
| **Type**                  | `combining`            |
| **Required**              | Yes                    |
| **Additional properties** | Any type allowed       |
| **Defined in**            | #/definitions/Security |

| One of(Option)                           |
| ---------------------------------------- |
| [SecurityNone](#security_oneOf_i0)       |
| [IAMSettings](#security_oneOf_i1)        |
| [IAMBindingSettings](#security_oneOf_i2) |
| [CloudArmor](#security_oneOf_i3)         |

### <a name="security_oneOf_i0"></a>4.1. Property `CloudDeploy > security > oneOf > SecurityNone`

**Title:** SecurityNone

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Do not use platform security features

### <a name="security_oneOf_i1"></a>4.2. Property `CloudDeploy > security > oneOf > IAMSettings`

**Title:** IAMSettings

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

**Description:** IAM Security settings

| Property                                                     | Pattern | Type             | Deprecated | Definition                    | Title/Description                                                                                           |
| ------------------------------------------------------------ | ------- | ---------------- | ---------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------- |
| + [permission-prefix](#security_oneOf_i1_permission-prefix ) | No      | string           | No         | -                             | IAM permission prefix                                                                                       |
| - [auth-proxy](#security_oneOf_i1_auth-proxy )               | No      | enum (of string) | No         | -                             | Auth proxy to use                                                                                           |
| - [system-name](#security_oneOf_i1_system-name )             | No      | string           | No         | -                             | IAM system name defaults to service name                                                                    |
| - [resources](#security_oneOf_i1_resources )                 | No      | object           | No         | In #/definitions/Resources    | Resources                                                                                                   |
| - [preview-tag](#security_oneOf_i1_preview-tag )             | No      | string           | No         | -                             | Use a preview build of the envoy-opa proxy. If not set, the generally available and stable release is used. |
| - [cloud-armor](#security_oneOf_i1_cloud-armor )             | No      | object           | No         | In #/definitions/CloudArmor   | CloudArmor                                                                                                  |
| - [cors](#security_oneOf_i1_cors )                           | No      | object           | No         | In #/definitions/CorsSettings | CorsSettings                                                                                                |

#### <a name="security_oneOf_i1_permission-prefix"></a>4.2.1. Property `CloudDeploy > security > oneOf > IAMSettings > permission-prefix`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | Yes      |

**Description:** IAM permission prefix

| Restrictions                      |                                                                             |
| --------------------------------- | --------------------------------------------------------------------------- |
| **Must match regular expression** | ```^[a-z]{3}$``` [Test](https://regex101.com/?regex=%5E%5Ba-z%5D%7B3%7D%24) |

#### <a name="security_oneOf_i1_auth-proxy"></a>4.2.2. Property `CloudDeploy > security > oneOf > IAMSettings > auth-proxy`

|              |                    |
| ------------ | ------------------ |
| **Type**     | `enum (of string)` |
| **Required** | No                 |
| **Default**  | `"envoy-opa"`      |

**Description:** Auth proxy to use

Must be one of:
* "envoy-opa"
* "none"

#### <a name="security_oneOf_i1_system-name"></a>4.2.3. Property `CloudDeploy > security > oneOf > IAMSettings > system-name`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** IAM system name defaults to service name

| Restrictions                      |                                                                               |
| --------------------------------- | ----------------------------------------------------------------------------- |
| **Must match regular expression** | ```^[a-z0-9-]+$``` [Test](https://regex101.com/?regex=%5E%5Ba-z0-9-%5D%2B%24) |

#### <a name="security_oneOf_i1_resources"></a>4.2.4. Property `CloudDeploy > security > oneOf > IAMSettings > resources`

**Title:** Resources

|                           |                                   |
| ------------------------- | --------------------------------- |
| **Type**                  | `object`                          |
| **Required**              | No                                |
| **Additional properties** | Any type allowed                  |
| **Default**               | `{"cpu": 0.5, "memory": "512Mi"}` |
| **Defined in**            | #/definitions/Resources           |

**Description:** The requested resources

| Property                                         | Pattern | Type   | Deprecated | Definition | Title/Description             |
| ------------------------------------------------ | ------- | ------ | ---------- | ---------- | ----------------------------- |
| - [cpu](#security_oneOf_i1_resources_cpu )       | No      | number | No         | -          | Number of requested CPU cores |
| - [memory](#security_oneOf_i1_resources_memory ) | No      | string | No         | -          | Amount of memory to request   |

##### <a name="security_oneOf_i1_resources_cpu"></a>4.2.4.1. Property `CloudDeploy > security > oneOf > IAMSettings > resources > cpu`

|              |          |
| ------------ | -------- |
| **Type**     | `number` |
| **Required** | No       |

**Description:** Number of requested CPU cores

| Restrictions |        |
| ------------ | ------ |
| **Minimum**  | N/A    |
| **Maximum**  | &le; 8 |

##### <a name="security_oneOf_i1_resources_memory"></a>4.2.4.2. Property `CloudDeploy > security > oneOf > IAMSettings > resources > memory`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Amount of memory to request

| Restrictions                      |                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| **Must match regular expression** | ```^[0-9]+(M\|G)i``` [Test](https://regex101.com/?regex=%5E%5B0-9%5D%2B%28M%7CG%29i) |

#### <a name="security_oneOf_i1_preview-tag"></a>4.2.5. Property `CloudDeploy > security > oneOf > IAMSettings > preview-tag`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Use a preview build of the envoy-opa proxy. If not set, the generally available and stable release is used.

| Restrictions                      |                                                                                                                                     |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Must match regular expression** | ```^v\d{1,2}\.\d{1,3}\.\d{1,2}$``` [Test](https://regex101.com/?regex=%5Ev%5Cd%7B1%2C2%7D%5C.%5Cd%7B1%2C3%7D%5C.%5Cd%7B1%2C2%7D%24) |

#### <a name="security_oneOf_i1_cloud-armor"></a>4.2.6. Property `CloudDeploy > security > oneOf > IAMSettings > cloud-armor`

**Title:** CloudArmor

|                           |                          |
| ------------------------- | ------------------------ |
| **Type**                  | `object`                 |
| **Required**              | No                       |
| **Additional properties** | Not allowed              |
| **Defined in**            | #/definitions/CloudArmor |

**Description:** Use cloud armor policy

| Property                                                     | Pattern | Type   | Deprecated | Definition | Title/Description       |
| ------------------------------------------------------------ | ------- | ------ | ---------- | ---------- | ----------------------- |
| + [policy-name](#security_oneOf_i1_cloud-armor_policy-name ) | No      | string | No         | -          | Cloud armor policy name |

##### <a name="security_oneOf_i1_cloud-armor_policy-name"></a>4.2.6.1. Property `CloudDeploy > security > oneOf > IAMSettings > cloud-armor > policy-name`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | Yes      |

**Description:** Cloud armor policy name

#### <a name="security_oneOf_i1_cors"></a>4.2.7. Property `CloudDeploy > security > oneOf > IAMSettings > cors`

**Title:** CorsSettings

|                           |                            |
| ------------------------- | -------------------------- |
| **Type**                  | `object`                   |
| **Required**              | No                         |
| **Additional properties** | Not allowed                |
| **Default**               | `{"enabled": false}`       |
| **Defined in**            | #/definitions/CorsSettings |

**Description:** CORS settings to apply on the security proxy. This settings only work with an auth-proxy

| Property                                                                          | Pattern | Type            | Deprecated | Definition | Title/Description                                                                                                                                                       |
| --------------------------------------------------------------------------------- | ------- | --------------- | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| + [enabled](#security_oneOf_i1_cors_enabled )                                     | No      | boolean         | No         | -          | Enables CORS preflight requests in the auth proxy                                                                                                                       |
| - [additional-allow-origins](#security_oneOf_i1_cors_additional-allow-origins )   | No      | array of string | No         | -          | Additional allowed origins for CORS requests. Use full URI (e.g. \`https://example.com\`) for exact match or a leading \`.\` (e.g., \`.example.com\`) for suffix match. |
| - [additional-allow-headers](#security_oneOf_i1_cors_additional-allow-headers )   | No      | array of string | No         | -          | Additional allowed headers for CORS requests. These are request headers the browser is allowed to send. It's not possible to allow the \`Tenant-Id\` header.            |
| - [additional-expose-headers](#security_oneOf_i1_cors_additional-expose-headers ) | No      | array of string | No         | -          | Additional exposed headers for CORS requests. These are response headers accessible to the browser. It's not possible to expose the \`Tenant-Id\` header.               |

##### <a name="security_oneOf_i1_cors_enabled"></a>4.2.7.1. Property `CloudDeploy > security > oneOf > IAMSettings > cors > enabled`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | Yes       |
| **Default**  | `false`   |

**Description:** Enables CORS preflight requests in the auth proxy

##### <a name="security_oneOf_i1_cors_additional-allow-origins"></a>4.2.7.2. Property `CloudDeploy > security > oneOf > IAMSettings > cors > additional-allow-origins`

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of string` |
| **Required** | No                |

**Description:** Additional allowed origins for CORS requests. Use full URI (e.g. `https://example.com`) for exact match or a leading `.` (e.g., `.example.com`) for suffix match.

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                                                          | Description |
| ---------------------------------------------------------------------------------------- | ----------- |
| [additional-allow-origins items](#security_oneOf_i1_cors_additional-allow-origins_items) | -           |

###### <a name="security_oneOf_i1_cors_additional-allow-origins_items"></a>4.2.7.2.1. CloudDeploy > security > oneOf > IAMSettings > cors > additional-allow-origins > additional-allow-origins items

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

##### <a name="security_oneOf_i1_cors_additional-allow-headers"></a>4.2.7.3. Property `CloudDeploy > security > oneOf > IAMSettings > cors > additional-allow-headers`

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of string` |
| **Required** | No                |

**Description:** Additional allowed headers for CORS requests. These are request headers the browser is allowed to send. It's not possible to allow the `Tenant-Id` header.

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                                                          | Description |
| ---------------------------------------------------------------------------------------- | ----------- |
| [additional-allow-headers items](#security_oneOf_i1_cors_additional-allow-headers_items) | -           |

###### <a name="security_oneOf_i1_cors_additional-allow-headers_items"></a>4.2.7.3.1. CloudDeploy > security > oneOf > IAMSettings > cors > additional-allow-headers > additional-allow-headers items

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

| Restrictions                      |                                                                                                                                                                                                                |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Must match regular expression** | ```^(?!(?:tenant-id\|Tenant-Id\|Tenant-ID\|TENANT-ID)$)[a-zA-Z0-9-]+$``` [Test](https://regex101.com/?regex=%5E%28%3F%21%28%3F%3Atenant-id%7CTenant-Id%7CTenant-ID%7CTENANT-ID%29%24%29%5Ba-zA-Z0-9-%5D%2B%24) |

##### <a name="security_oneOf_i1_cors_additional-expose-headers"></a>4.2.7.4. Property `CloudDeploy > security > oneOf > IAMSettings > cors > additional-expose-headers`

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of string` |
| **Required** | No                |

**Description:** Additional exposed headers for CORS requests. These are response headers accessible to the browser. It's not possible to expose the `Tenant-Id` header.

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                                                            | Description |
| ------------------------------------------------------------------------------------------ | ----------- |
| [additional-expose-headers items](#security_oneOf_i1_cors_additional-expose-headers_items) | -           |

###### <a name="security_oneOf_i1_cors_additional-expose-headers_items"></a>4.2.7.4.1. CloudDeploy > security > oneOf > IAMSettings > cors > additional-expose-headers > additional-expose-headers items

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

| Restrictions                      |                                                                                                                                                                                                                |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Must match regular expression** | ```^(?!(?:tenant-id\|Tenant-Id\|Tenant-ID\|TENANT-ID)$)[a-zA-Z0-9-]+$``` [Test](https://regex101.com/?regex=%5E%28%3F%21%28%3F%3Atenant-id%7CTenant-Id%7CTenant-ID%7CTENANT-ID%29%24%29%5Ba-zA-Z0-9-%5D%2B%24) |

### <a name="security_oneOf_i2"></a>4.3. Property `CloudDeploy > security > oneOf > IAMBindingSettings`

**Title:** IAMBindingSettings

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

**Description:** IAM binding Security settings

| Property                                         | Pattern | Type   | Deprecated | Definition                                             | Title/Description     |
| ------------------------------------------------ | ------- | ------ | ---------- | ------------------------------------------------------ | --------------------- |
| - [cloud-armor](#security_oneOf_i2_cloud-armor ) | No      | object | No         | Same as [cloud-armor](#security_oneOf_i1_cloud-armor ) | CloudArmor            |
| + [consumers](#security_oneOf_i2_consumers )     | No      | object | No         | -                                                      | IAM service Consumers |

#### <a name="security_oneOf_i2_cloud-armor"></a>4.3.1. Property `CloudDeploy > security > oneOf > IAMBindingSettings > cloud-armor`

**Title:** CloudArmor

|                           |                                               |
| ------------------------- | --------------------------------------------- |
| **Type**                  | `object`                                      |
| **Required**              | No                                            |
| **Additional properties** | Not allowed                                   |
| **Same definition as**    | [cloud-armor](#security_oneOf_i1_cloud-armor) |

**Description:** Use cloud armor policy

#### <a name="security_oneOf_i2_consumers"></a>4.3.2. Property `CloudDeploy > security > oneOf > IAMBindingSettings > consumers`

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | Yes         |
| **Additional properties** | Not allowed |

**Description:** IAM service Consumers

| Property                                                             | Pattern | Type            | Deprecated | Definition | Title/Description                    |
| -------------------------------------------------------------------- | ------- | --------------- | ---------- | ---------- | ------------------------------------ |
| + [service-accounts](#security_oneOf_i2_consumers_service-accounts ) | No      | array of string | No         | -          | IAM Service, user and group accounts |
| - [audiences](#security_oneOf_i2_consumers_audiences )               | No      | array of string | No         | -          | IAM service custom audiences allowed |

##### <a name="security_oneOf_i2_consumers_service-accounts"></a>4.3.2.1. Property `CloudDeploy > security > oneOf > IAMBindingSettings > consumers > service-accounts`

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of string` |
| **Required** | Yes               |

**Description:** IAM Service, user and group accounts

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                                        | Description                             |
| ---------------------------------------------------------------------- | --------------------------------------- |
| [ConsumerAccount](#security_oneOf_i2_consumers_service-accounts_items) | A google user, service or group account |

###### <a name="security_oneOf_i2_consumers_service-accounts_items"></a>4.3.2.1.1. CloudDeploy > security > oneOf > IAMBindingSettings > consumers > service-accounts > ConsumerAccount

**Title:** ConsumerAccount

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** A google user, service or group account

##### <a name="security_oneOf_i2_consumers_audiences"></a>4.3.2.2. Property `CloudDeploy > security > oneOf > IAMBindingSettings > consumers > audiences`

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of string` |
| **Required** | No                |

**Description:** IAM service custom audiences allowed

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                                  | Description                             |
| ---------------------------------------------------------------- | --------------------------------------- |
| [ConsumerAudience](#security_oneOf_i2_consumers_audiences_items) | An audience allowed through the service |

###### <a name="security_oneOf_i2_consumers_audiences_items"></a>4.3.2.2.1. CloudDeploy > security > oneOf > IAMBindingSettings > consumers > audiences > ConsumerAudience

**Title:** ConsumerAudience

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** An audience allowed through the service

### <a name="security_oneOf_i3"></a>4.4. Property `CloudDeploy > security > oneOf > CloudArmor`

**Title:** CloudArmor

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

**Description:** Use cloud armor policy

| Property                                         | Pattern | Type   | Deprecated | Definition                                             | Title/Description |
| ------------------------------------------------ | ------- | ------ | ---------- | ------------------------------------------------------ | ----------------- |
| + [cloud-armor](#security_oneOf_i3_cloud-armor ) | No      | object | No         | Same as [cloud-armor](#security_oneOf_i1_cloud-armor ) | CloudArmor        |

#### <a name="security_oneOf_i3_cloud-armor"></a>4.4.1. Property `CloudDeploy > security > oneOf > CloudArmor > cloud-armor`

**Title:** CloudArmor

|                           |                                               |
| ------------------------- | --------------------------------------------- |
| **Type**                  | `object`                                      |
| **Required**              | Yes                                           |
| **Additional properties** | Not allowed                                   |
| **Same definition as**    | [cloud-armor](#security_oneOf_i1_cloud-armor) |

**Description:** Use cloud armor policy

## <a name="sidecars"></a>5. Property `CloudDeploy > sidecars`

**Title:** Sidecars

|                           |                        |
| ------------------------- | ---------------------- |
| **Type**                  | `object`               |
| **Required**              | No                     |
| **Additional properties** | Not allowed            |
| **Defined in**            | #/definitions/Sidecars |

**Description:** Additional sidecar containers

| Property                              | Pattern | Type   | Deprecated | Definition                         | Title/Description |
| ------------------------------------- | ------- | ------ | ---------- | ---------------------------------- | ----------------- |
| - [evaluation](#sidecars_evaluation ) | No      | object | No         | In #/definitions/EvaluationSidecar | EvaluationSidecar |

### <a name="sidecars_evaluation"></a>5.1. Property `CloudDeploy > sidecars > evaluation`

**Title:** EvaluationSidecar

|                           |                                 |
| ------------------------- | ------------------------------- |
| **Type**                  | `object`                        |
| **Required**              | No                              |
| **Additional properties** | Not allowed                     |
| **Defined in**            | #/definitions/EvaluationSidecar |

**Description:** Entity conditions evaluation sidecar

| Property                                   | Pattern | Type    | Deprecated | Definition | Title/Description                                                                                                                               |
| ------------------------------------------ | ------- | ------- | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| + [enabled](#sidecars_evaluation_enabled ) | No      | boolean | No         | -          | Enable the evaluation sidecar                                                                                                                   |
| - [version](#sidecars_evaluation_version ) | No      | string  | No         | -          | Use a specific image tag of the evaluation sidecar (e.g. a build's git commit SHA). If not set, the generally available \`stable\` tag is used. |
| - [env](#sidecars_evaluation_env )         | No      | object  | No         | -          | EvaluationSidecarEnvVars                                                                                                                        |

#### <a name="sidecars_evaluation_enabled"></a>5.1.1. Property `CloudDeploy > sidecars > evaluation > enabled`

|              |           |
| ------------ | --------- |
| **Type**     | `boolean` |
| **Required** | Yes       |

**Description:** Enable the evaluation sidecar

#### <a name="sidecars_evaluation_version"></a>5.1.2. Property `CloudDeploy > sidecars > evaluation > version`

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Use a specific image tag of the evaluation sidecar (e.g. a build's git commit SHA). If not set, the generally available `stable` tag is used.

| Restrictions                      |                                                                                         |
| --------------------------------- | --------------------------------------------------------------------------------------- |
| **Must match regular expression** | ```^[a-zA-Z0-9._-]+$``` [Test](https://regex101.com/?regex=%5E%5Ba-zA-Z0-9._-%5D%2B%24) |

#### <a name="sidecars_evaluation_env"></a>5.1.3. Property `CloudDeploy > sidecars > evaluation > env`

**Title:** EvaluationSidecarEnvVars

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

**Description:** Environment variables for the evaluation sidecar, e.g. REQUEST_ALL_BUNDLE or RULES_CHANNEL (stable, pre-release or v<N>; defaults to stable). OCMS_CLIENT_ID and OCMS_CLIENT_SECRET default to the extenda Secret Manager project's ecs-api secrets, but can be overridden here with an sm:// reference, e.g. to the deploying project's own OCMS client (sm://*/<name>).

| Property                                             | Pattern | Type   | Deprecated | Definition | Title/Description |
| ---------------------------------------------------- | ------- | ------ | ---------- | ---------- | ----------------- |
| - [^[A-Z0-9_]+$](#sidecars_evaluation_env_pattern1 ) | Yes     | string | No         | -          | EnvVar            |

##### <a name="sidecars_evaluation_env_pattern1"></a>5.1.3.1. Pattern Property `CloudDeploy > sidecars > evaluation > env > EnvVar`
> All properties whose name matches the regular expression
```^[A-Z0-9_]+$``` ([Test](https://regex101.com/?regex=%5E%5BA-Z0-9_%5D%2B%24))
must respect the following conditions

**Title:** EnvVar

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

## <a name="environments"></a>6. Property `CloudDeploy > environments`

**Title:** Environments

|                           |                            |
| ------------------------- | -------------------------- |
| **Type**                  | `object`                   |
| **Required**              | Yes                        |
| **Additional properties** | Not allowed                |
| **Defined in**            | #/definitions/Environments |

**Description:** Deploy environments

| Property                                  | Pattern | Type        | Deprecated | Definition                   | Title/Description   |
| ----------------------------------------- | ------- | ----------- | ---------- | ---------------------------- | ------------------- |
| - [production](#environments_production ) | No      | object      | No         | In #/definitions/Environment | Environment         |
| - [staging](#environments_staging )       | No      | Combination | No         | -                            | Staging environment |

### <a name="environments_production"></a>6.1. Property `CloudDeploy > environments > production`

**Title:** Environment

|                           |                           |
| ------------------------- | ------------------------- |
| **Type**                  | `object`                  |
| **Required**              | No                        |
| **Additional properties** | Not allowed               |
| **Defined in**            | #/definitions/Environment |

**Description:** Production environment

| Property                                                       | Pattern | Type            | Deprecated | Definition | Title/Description           |
| -------------------------------------------------------------- | ------- | --------------- | ---------- | ---------- | --------------------------- |
| + [min-instances](#environments_production_min-instances )     | No      | integer         | No         | -          | Minimum number of instances |
| - [max-instances](#environments_production_max-instances )     | No      | integer         | No         | -          | Maximum number of instances |
| - [domain-mappings](#environments_production_domain-mappings ) | No      | array of string | No         | -          | DomainMappings              |
| - [path-mappings](#environments_production_path-mappings )     | No      | array of object | No         | -          | PathMappings                |
| - [env](#environments_production_env )                         | No      | object          | No         | -          | EnvVars                     |
| - [regions](#environments_production_regions )                 | No      | array of string | No         | -          | Regions                     |

#### <a name="environments_production_min-instances"></a>6.1.1. Property `CloudDeploy > environments > production > min-instances`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | Yes       |

**Description:** Minimum number of instances

| Restrictions |           |
| ------------ | --------- |
| **Minimum**  | &ge; 0    |
| **Maximum**  | &le; 1000 |

#### <a name="environments_production_max-instances"></a>6.1.2. Property `CloudDeploy > environments > production > max-instances`

|              |           |
| ------------ | --------- |
| **Type**     | `integer` |
| **Required** | No        |
| **Default**  | `100`     |

**Description:** Maximum number of instances

| Restrictions |           |
| ------------ | --------- |
| **Minimum**  | &ge; 0    |
| **Maximum**  | &le; 1000 |

#### <a name="environments_production_domain-mappings"></a>6.1.3. Property `CloudDeploy > environments > production > domain-mappings`

**Title:** DomainMappings

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of string` |
| **Required** | No                |

**Description:** Service domain mappings

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                          | Description                 |
| -------------------------------------------------------- | --------------------------- |
| [Domain](#environments_production_domain-mappings_items) | Fully qualified domain name |

##### <a name="environments_production_domain-mappings_items"></a>6.1.3.1. CloudDeploy > environments > production > domain-mappings > Domain

**Title:** Domain

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Fully qualified domain name

#### <a name="environments_production_path-mappings"></a>6.1.4. Property `CloudDeploy > environments > production > path-mappings`

**Title:** PathMappings

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of object` |
| **Required** | No                |

**Description:** Service path mappings

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                          | Description |
| -------------------------------------------------------- | ----------- |
| [PathRule](#environments_production_path-mappings_items) | PathRules   |

##### <a name="environments_production_path-mappings_items"></a>6.1.4.1. CloudDeploy > environments > production > path-mappings > PathRule

**Title:** PathRule

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `object`         |
| **Required**              | No               |
| **Additional properties** | Any type allowed |

**Description:** PathRules

| Property                                                                     | Pattern | Type            | Deprecated | Definition | Title/Description |
| ---------------------------------------------------------------------------- | ------- | --------------- | ---------- | ---------- | ----------------- |
| - [oneOf](#environments_production_path-mappings_items_oneOf )               | No      | object          | No         | -          | -                 |
| - [paths](#environments_production_path-mappings_items_paths )               | No      | array of string | No         | -          | Paths             |
| - [path-rewrite](#environments_production_path-mappings_items_path-rewrite ) | No      | string          | No         | -          | Path rewrite      |

###### <a name="environments_production_path-mappings_items_oneOf"></a>6.1.4.1.1. Property `CloudDeploy > environments > production > path-mappings > PathRule > oneOf`

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `object`         |
| **Required**              | No               |
| **Additional properties** | Any type allowed |

###### <a name="environments_production_path-mappings_items_paths"></a>6.1.4.1.2. Property `CloudDeploy > environments > production > path-mappings > PathRule > paths`

**Title:** Paths

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of string` |
| **Required** | No                |

**Description:** Target paths

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                                  | Description          |
| ---------------------------------------------------------------- | -------------------- |
| [path](#environments_production_path-mappings_items_paths_items) | Fully qualified path |

###### <a name="environments_production_path-mappings_items_paths_items"></a>6.1.4.1.2.1. CloudDeploy > environments > production > path-mappings > PathRule > paths > path

**Title:** path

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Fully qualified path

| Restrictions                      |                                                                       |
| --------------------------------- | --------------------------------------------------------------------- |
| **Must match regular expression** | ```^/(.*)$``` [Test](https://regex101.com/?regex=%5E%2F%28.%2A%29%24) |

###### <a name="environments_production_path-mappings_items_path-rewrite"></a>6.1.4.1.3. Property `CloudDeploy > environments > production > path-mappings > PathRule > path-rewrite`

**Title:** Path rewrite

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** The path prefix that will be used on the target service

#### <a name="environments_production_env"></a>6.1.5. Property `CloudDeploy > environments > production > env`

**Title:** EnvVars

|                           |             |
| ------------------------- | ----------- |
| **Type**                  | `object`    |
| **Required**              | No          |
| **Additional properties** | Not allowed |

**Description:** Environment variables and secrets

| Property                                                 | Pattern | Type   | Deprecated | Definition | Title/Description |
| -------------------------------------------------------- | ------- | ------ | ---------- | ---------- | ----------------- |
| - [^[A-Z0-9_]+$](#environments_production_env_pattern1 ) | Yes     | string | No         | -          | EnvVar            |

##### <a name="environments_production_env_pattern1"></a>6.1.5.1. Pattern Property `CloudDeploy > environments > production > env > EnvVar`
> All properties whose name matches the regular expression
```^[A-Z0-9_]+$``` ([Test](https://regex101.com/?regex=%5E%5BA-Z0-9_%5D%2B%24))
must respect the following conditions

**Title:** EnvVar

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

#### <a name="environments_production_regions"></a>6.1.6. Property `CloudDeploy > environments > production > regions`

**Title:** Regions

|              |                   |
| ------------ | ----------------- |
| **Type**     | `array of string` |
| **Required** | No                |

**Description:** A list of regions in case of multi-regional deploy

|                      | Array restrictions |
| -------------------- | ------------------ |
| **Min items**        | N/A                |
| **Max items**        | N/A                |
| **Items unicity**    | False              |
| **Additional items** | False              |
| **Tuple validation** | See below          |

| Each item of this array must be                        | Description                              |
| ------------------------------------------------------ | ---------------------------------------- |
| [GoogleRegion](#environments_production_regions_items) | A Google Cloud region, e.g. europe-west1 |

##### <a name="environments_production_regions_items"></a>6.1.6.1. CloudDeploy > environments > production > regions > GoogleRegion

**Title:** GoogleRegion

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** A Google Cloud region, e.g. europe-west1

### <a name="environments_staging"></a>6.2. Property `CloudDeploy > environments > staging`

|                           |                  |
| ------------------------- | ---------------- |
| **Type**                  | `combining`      |
| **Required**              | No               |
| **Additional properties** | Any type allowed |

**Description:** Staging environment

| One of(Option)                                |
| --------------------------------------------- |
| [StagingNone](#environments_staging_oneOf_i0) |
| [Environment](#environments_staging_oneOf_i1) |

#### <a name="environments_staging_oneOf_i0"></a>6.2.1. Property `CloudDeploy > environments > staging > oneOf > StagingNone`

**Title:** StagingNone

|              |          |
| ------------ | -------- |
| **Type**     | `string` |
| **Required** | No       |

**Description:** Do not use a staging environment

#### <a name="environments_staging_oneOf_i1"></a>6.2.2. Property `CloudDeploy > environments > staging > oneOf > Environment`

**Title:** Environment

|                           |                                        |
| ------------------------- | -------------------------------------- |
| **Type**                  | `object`                               |
| **Required**              | No                                     |
| **Additional properties** | Not allowed                            |
| **Same definition as**    | [production](#environments_production) |

**Description:** A deploy environment

## Cloud Run job

A top-level `cloudrun-job` block (`CloudDeploy > oneOf > CloudRunJob`) deploys a Cloud Run job.
It is an alternative to `cloud-run` and `kubernetes`. `security` and `environments` are not required, and
settings that only apply to services are rejected with `<setting> is not supported for cloudrun-job`.

| Property | Type | Required | Description |
|---|---|---|---|
| `job` | string | Yes | Job name. The job runs as `<job>@<project>.iam.gserviceaccount.com` |
| `cpu` | number (0.25 to 8) | Yes | CPU cores per task |
| `memory` | string (`512Mi`, `1Gi`) | Yes | Memory per task |
| `timeout` | integer (1 to 86400) | No | Task timeout in seconds. Default 600 |
| `max-retries` | integer (0 to 10) | No | Retries per failed task. Default 3 |
| `parallelism` | integer (1 to 1000) | No | Tasks running in parallel |
| `tasks` | integer (1 to 10000) | No | Tasks per execution. Default 1 |
| `env` | object | No | Environment variables. `sm://*/name` values are read from Secret Manager |
| `secrets` | object | No | Environment variable name to secret name |
| `schedule.cron` | string | Yes, with `schedule` | Cron expression with five fields |
| `schedule.time-zone` | string | No | IANA time zone. Default UTC |

----------------------------------------------------------------------------------------------------------------------------
Generated using [json-schema-for-humans](https://github.com/coveooss/json-schema-for-humans) on 2026-10-19 at 08:47:12 +0200
