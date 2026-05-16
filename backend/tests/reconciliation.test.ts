import { reconcileTransactions } from "../src/algorithms/reconciliation";
import { Transaction, ProcessorRecord } from "../src/types";

function dbRow(id: string, amount: number, status: Transaction["status"] = "success"): Transaction {
  return {
    id, amount, currency: "USD", cardLast4: "4242",
    status, idempotencyKey: `key_${id}`,
    createdAt: "2024-01-01T00:00:00.000Z", attempts: 1,
  };
}

function procRow(id: string, amount: number): ProcessorRecord {
  return { id, amount, currency: "USD", status: "settled" };
}

describe("reconcileTransactions", () => {
  it("returns empty result when both lists match exactly", () => {
    const db = [dbRow("t1", 100), dbRow("t2", 200)];
    const proc = [procRow("t1", 100), procRow("t2", 200)];
    expect(reconcileTransactions(db, proc)).toEqual({
      missingFromProcessor: [],
      missingFromDb: [],
      amountMismatches: [],
    });
  });

  it("flags DB record absent from the processor report", () => {
    const db = [dbRow("t1", 100), dbRow("t2", 200)];
    const proc = [procRow("t1", 100)];
    const { missingFromProcessor } = reconcileTransactions(db, proc);
    expect(missingFromProcessor).toEqual(["t2"]);
  });

  it("flags processor record absent from DB", () => {
    const db = [dbRow("t1", 100)];
    const proc = [procRow("t1", 100), procRow("ghost", 999)];
    const { missingFromDb } = reconcileTransactions(db, proc);
    expect(missingFromDb).toEqual(["ghost"]);
  });

  it("flags amount mismatches between DB and processor", () => {
    const db = [dbRow("t1", 100)];
    const proc = [procRow("t1", 150)];
    const { amountMismatches } = reconcileTransactions(db, proc);
    expect(amountMismatches).toEqual([{ id: "t1", dbAmount: 100, processorAmount: 150 }]);
  });

  it("excludes failed and pending DB records from reconciliation", () => {
    const db = [dbRow("t1", 100), dbRow("t2", 200, "failed"), dbRow("t3", 300, "pending")];
    const proc = [procRow("t1", 100)];
    const { missingFromProcessor } = reconcileTransactions(db, proc);
    expect(missingFromProcessor).not.toContain("t2");
    expect(missingFromProcessor).not.toContain("t3");
  });

  it("handles empty DB and empty processor lists gracefully", () => {
    expect(reconcileTransactions([], [])).toEqual({
      missingFromProcessor: [],
      missingFromDb: [],
      amountMismatches: [],
    });
  });

  it("handles multiple simultaneous mismatch types in one pass", () => {
    const db = [dbRow("t1", 100), dbRow("t2", 200), dbRow("t3", 300)];
    const proc = [procRow("t1", 150), procRow("ghost", 999)];
    const result = reconcileTransactions(db, proc);
    expect(result.amountMismatches).toHaveLength(1);
    expect(result.missingFromProcessor.sort()).toEqual(["t2", "t3"]);
    expect(result.missingFromDb).toEqual(["ghost"]);
  });
});
