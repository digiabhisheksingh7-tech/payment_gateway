import {
  generateIdempotencyKey,
  checkIdempotency,
  storeIdempotencyResult,
  clearIdempotencyStore,
} from "../src/algorithms/idempotency";
import { Transaction } from "../src/types";

const mockTxn: Transaction = {
  id: "txn-abc-123",
  amount: 100,
  currency: "USD",
  cardLast4: "4242",
  status: "success",
  idempotencyKey: "some-key",
  createdAt: "2024-01-01T00:00:00.000Z",
  attempts: 1,
};

beforeEach(() => clearIdempotencyStore());

describe("generateIdempotencyKey", () => {
  it("produces the same key for identical inputs", () => {
    const k1 = generateIdempotencyKey(100, "USD", "4111111111114242");
    const k2 = generateIdempotencyKey(100, "USD", "4111111111114242");
    expect(k1).toBe(k2);
  });

  it("produces different keys for different amounts", () => {
    expect(generateIdempotencyKey(100, "USD", "4242424242424242"))
      .not.toBe(generateIdempotencyKey(200, "USD", "4242424242424242"));
  });

  it("produces different keys for different currencies", () => {
    expect(generateIdempotencyKey(100, "USD", "4242424242424242"))
      .not.toBe(generateIdempotencyKey(100, "EUR", "4242424242424242"));
  });

  it("is case-insensitive for currency", () => {
    expect(generateIdempotencyKey(100, "usd", "4242424242424242"))
      .toBe(generateIdempotencyKey(100, "USD", "4242424242424242"));
  });

  it("uses only the last 4 card digits - different prefixes with same last4 collide by design", () => {
    const k1 = generateIdempotencyKey(100, "USD", "4111111111114242");
    const k2 = generateIdempotencyKey(100, "USD", "5200000000004242");
    expect(k1).toBe(k2);
  });

  it("produces a 64-char lowercase hex string (SHA-256)", () => {
    const key = generateIdempotencyKey(100, "USD", "4242424242424242");
    expect(key).toHaveLength(64);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("checkIdempotency / storeIdempotencyResult", () => {
  it("returns null for an unseen key", () => {
    expect(checkIdempotency("unknown")).toBeNull();
  });

  it("returns the stored transaction for a known key", () => {
    storeIdempotencyResult("key-1", mockTxn);
    expect(checkIdempotency("key-1")).toEqual(mockTxn);
  });

  it("prevents double-processing the same payment", () => {
    const key = generateIdempotencyKey(100, "USD", "4242424242424242");
    expect(checkIdempotency(key)).toBeNull();
    storeIdempotencyResult(key, mockTxn);
    const cached = checkIdempotency(key);
    expect(cached).not.toBeNull();
    expect(cached?.id).toBe("txn-abc-123");
  });

  it("stores different transactions under different keys independently", () => {
    const keyA = generateIdempotencyKey(100, "USD", "4242424242424242");
    const keyB = generateIdempotencyKey(200, "USD", "4242424242424242");
    storeIdempotencyResult(keyA, { ...mockTxn, id: "txn-A" });
    storeIdempotencyResult(keyB, { ...mockTxn, id: "txn-B" });
    expect(checkIdempotency(keyA)?.id).toBe("txn-A");
    expect(checkIdempotency(keyB)?.id).toBe("txn-B");
  });
});
