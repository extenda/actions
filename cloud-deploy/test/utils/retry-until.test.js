import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { retryUntil, setRetryDelay } from '../../src/utils/retry-until.js';

describe('utils/retry-until', () => {
  beforeEach(() => {
    setRetryDelay(100, 300);
  });

  test('It retries until success', async () => {
    let i = 0;
    const output = await retryUntil(
      () => {
        i += 1;
        return i;
      },
      (n) => n >= 4,
      500,
    );
    expect(output).toEqual(4);
  });

  test('It throws on timeout', async () => {
    let i = 0;
    await expect(() =>
      retryUntil(
        () => {
          i += 1;
          return i;
        },
        (n) => n > 10,
      ),
    ).rejects.toThrow(new Error('Timed out waiting for condition'));
  });

  describe('with a delay per call', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    test('It waits the given delay between attempts', async () => {
      let i = 0;
      const result = retryUntil(
        () => {
          i += 1;
          return i;
        },
        (n) => n >= 3,
        60000,
        5000,
      );
      await vi.advanceTimersByTimeAsync(4999);
      expect(i).toBe(0);
      await vi.advanceTimersByTimeAsync(1);
      expect(i).toBe(1);
      await vi.advanceTimersByTimeAsync(10000);
      expect(await result).toBe(3);
    });
  });
});
