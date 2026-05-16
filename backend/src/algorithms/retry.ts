const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Retries an async operation with exponential backoff.
 *
 * Delay formula: baseDelayMs * 2^(attempt - 1)
 *   attempt 1 fails -> wait baseDelayMs * 1  (e.g. 1 000 ms)
 *   attempt 2 fails -> wait baseDelayMs * 2  (e.g. 2 000 ms)
 *   attempt 3 fails -> wait baseDelayMs * 4  (e.g. 4 000 ms)
 *
 * Stops after maxAttempts and re-throws the last error.
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxAttempts = 3,
  baseDelayMs = 1000
): Promise<{ result: T; attempts: number }> {
  let lastError: Error = new Error("No attempts made");

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await fn();
      return { result, attempts: attempt };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      if (attempt < maxAttempts) {
        await sleep(baseDelayMs * Math.pow(2, attempt - 1));
      }
    }
  }

  throw lastError;
}
