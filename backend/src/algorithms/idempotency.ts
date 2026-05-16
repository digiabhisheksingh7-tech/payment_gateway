import crypto from "crypto";
import { Transaction } from "../types";

// In-memory store keyed by idempotency hash.
// Single-server limitation: a second instance will not share this store.
// Fix for distributed systems: replace with Redis SETNX + TTL so only one
// instance processes a given key and all others wait for the result.
const store = new Map<string, Transaction>();

/**
 * Produces a deterministic SHA-256 key from payment parameters.
 *
 * We use only the last 4 digits of the card (not the full PAN) to stay
 * PCI-DSS compliant while still differentiating cards within a session.
 * Currency is normalised to uppercase so "usd" and "USD" collide correctly.
 */
export function generateIdempotencyKey(
  amount: number,
  currency: string,
  cardNumber: string
): string {
  const last4 = cardNumber.replace(/\s/g, "").slice(-4);
  const raw = `${amount}:${currency.toUpperCase()}:${last4}`;
  return crypto.createHash("sha256").update(raw).digest("hex");
}

/** Returns the cached transaction for this key, or null if unseen. */
export function checkIdempotency(key: string): Transaction | null {
  return store.get(key) ?? null;
}

/** Persists the result so duplicate requests get the same response. */
export function storeIdempotencyResult(key: string, transaction: Transaction): void {
  store.set(key, transaction);
}

/** Resets the store - used in tests and for manual cache invalidation. */
export function clearIdempotencyStore(): void {
  store.clear();
}
