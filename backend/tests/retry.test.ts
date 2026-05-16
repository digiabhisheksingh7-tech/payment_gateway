import { retryWithBackoff } from "../src/algorithms/retry";

const D = 10; // fast base delay for tests

describe("retryWithBackoff", () => {
  it("returns result immediately when fn succeeds on first attempt", async () => {
    const fn = jest.fn().mockResolvedValue("ok");
    const { result, attempts } = await retryWithBackoff(fn, 3, D);
    expect(result).toBe("ok");
    expect(attempts).toBe(1);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("retries after a failure and succeeds on the second attempt", async () => {
    const fn = jest.fn()
      .mockRejectedValueOnce(new Error("fail"))
      .mockResolvedValue("ok");
    const { result, attempts } = await retryWithBackoff(fn, 3, D);
    expect(result).toBe("ok");
    expect(attempts).toBe(2);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("succeeds on the final (boundary) attempt", async () => {
    const fn = jest.fn()
      .mockRejectedValueOnce(new Error("fail 1"))
      .mockRejectedValueOnce(new Error("fail 2"))
      .mockResolvedValue("last-chance");
    const { result, attempts } = await retryWithBackoff(fn, 3, D);
    expect(result).toBe("last-chance");
    expect(attempts).toBe(3);
  });

  it("throws the last error after exhausting all attempts", async () => {
    const fn = jest.fn().mockRejectedValue(new Error("always fails"));
    await expect(retryWithBackoff(fn, 3, D)).rejects.toThrow("always fails");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("respects a custom maxAttempts value", async () => {
    const fn = jest.fn().mockRejectedValue(new Error("fail"));
    await expect(retryWithBackoff(fn, 5, D)).rejects.toThrow();
    expect(fn).toHaveBeenCalledTimes(5);
  });

  it("does not retry when maxAttempts is 1", async () => {
    const fn = jest.fn().mockRejectedValue(new Error("fail"));
    await expect(retryWithBackoff(fn, 1, D)).rejects.toThrow();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
