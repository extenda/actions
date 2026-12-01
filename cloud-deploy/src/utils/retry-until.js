let retryDelayMillis = 10000;
let defaultTimeoutMillis = 900000; // Default timeout is 15m.

const timer = (ms) =>
  new Promise((res) => {
    setTimeout(res, ms);
  });

const setRetryDelay = (delayMillis, timeoutMillis) => {
  retryDelayMillis = delayMillis;
  defaultTimeoutMillis = timeoutMillis;
};

/**
 * Wait until a condition is successful or the timout is reached.
 * @param queryFn the async function that returns the output to verify
 * @param checkFn a function to check the output from queryFn. If the function returns true,
 *                the retry loop will exit
 * @param timeoutMillis the maximum wait time in milliseconds or -1 to use the default timeout
 * @param delayMillis the wait between attempts in milliseconds or -1 to use the default delay
 * @returns {Promise<any>} a promise that completes with the last output from queryFn
 */
const retryUntil = async (
  queryFn,
  checkFn,
  timeoutMillis = -1,
  delayMillis = -1,
) => {
  const t0 = Date.now();
  let output;

  const timeout = timeoutMillis > 0 ? timeoutMillis : defaultTimeoutMillis;
  const delay = delayMillis > 0 ? delayMillis : retryDelayMillis;
  do {
    if (Date.now() - t0 > timeout) {
      throw new Error('Timed out waiting for condition');
    }

    output = await timer(delay).then(() => queryFn());
  } while (!checkFn(output));
  return output;
};

export { retryUntil, setRetryDelay };
