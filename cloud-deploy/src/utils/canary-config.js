const DEFAULT_CANARY_STEPS = [10, 25, 50, 75];

/**
 * Resolve the automatic canary configuration from `traffic.canary`.
 * Canary is enabled when it is `true`, or an object where `enabled` is not false.
 * @param {boolean|object|null|undefined} canary the traffic.canary value
 * @returns {{enabled: boolean, steps: number[], configuredSteps: number[]|undefined, slackChannel: string|undefined}}
 */
export const getCanaryConfig = (canary) => {
  const isObject = typeof canary === 'object' && canary !== null;
  const enabled = canary === true || (isObject && canary.enabled !== false);
  const configuredSteps =
    enabled && isObject && canary.steps ? canary.steps : undefined;
  const baseSteps = configuredSteps || DEFAULT_CANARY_STEPS;
  const steps =
    baseSteps[baseSteps.length - 1] === 100 ? baseSteps : [...baseSteps, 100];
  const slackChannel =
    enabled && isObject ? canary['slack-channel'] : undefined;
  return { enabled, steps, configuredSteps, slackChannel };
};

export default getCanaryConfig;
