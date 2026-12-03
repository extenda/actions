import { expect, test } from 'vitest';

import { getCanaryConfig } from '../../src/utils/canary-config.js';

test.each([undefined, null, false, { enabled: false }])(
  'Canary is disabled for %j',
  (value) => {
    expect(getCanaryConfig(value).enabled).toEqual(false);
    expect(getCanaryConfig(value).slackChannel).toBeUndefined();
  },
);

test('Canary true uses default steps', () => {
  expect(getCanaryConfig(true)).toEqual({
    enabled: true,
    steps: [10, 25, 50, 75, 100],
    configuredSteps: undefined,
    slackChannel: undefined,
  });
});

test('Canary object without steps uses defaults', () => {
  const config = getCanaryConfig({ enabled: true });
  expect(config.steps).toEqual([10, 25, 50, 75, 100]);
});

test('Custom steps get 100 appended', () => {
  const config = getCanaryConfig({
    steps: [20, 60],
    'slack-channel': 'alerts',
  });
  expect(config.steps).toEqual([20, 60, 100]);
  expect(config.configuredSteps).toEqual([20, 60]);
  expect(config.slackChannel).toEqual('alerts');
});

test('Custom steps ending with 100 are kept', () => {
  expect(getCanaryConfig({ steps: [50, 100] }).steps).toEqual([50, 100]);
});
