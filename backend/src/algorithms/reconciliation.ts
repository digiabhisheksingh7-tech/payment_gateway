import { Transaction, ProcessorRecord, ReconciliationResult } from "../types";

/**
 * Reconciles our database records against the payment processor report.
 *
 * Algorithm - O(n + m) using two hash maps:
 *   1. Build a Map from each list keyed by transaction ID.
 *   2. Walk the DB map  -> find records missing from processor or with wrong amounts.
 *   3. Walk the processor map -> find records not in our DB.
 *
 * Nested loops would be O(n * m) - fine for 100 rows, catastrophic at 1M.
 *
 * Scaling to 1M records:
 *   Loading everything into memory would exhaust RAM. Instead, sort both datasets
 *   by ID, then stream them with a two-pointer merge (like merge-sort merge step).
 *   Memory stays O(1), time is O(n log n) for the sort + O(n) for the scan.
 *
 * Only "success" transactions are included from the DB - pending/failed payments
 * were never sent to the processor so they should not appear in its report.
 */
export function reconcileTransactions(
  dbRecords: Transaction[],
  processorRecords: ProcessorRecord[]
): ReconciliationResult {
  const dbMap = new Map(
    dbRecords
      .filter(t => t.status === "success")
      .map(t => [t.id, t])
  );

  const processorMap = new Map(
    processorRecords.map(r => [r.id, r])
  );

  const missingFromProcessor: string[] = [];
  const missingFromDb: string[] = [];
  const amountMismatches: ReconciliationResult["amountMismatches"] = [];

  for (const [id, dbRecord] of dbMap) {
    const processorRecord = processorMap.get(id);
    if (!processorRecord) {
      missingFromProcessor.push(id);
    } else if (dbRecord.amount !== processorRecord.amount) {
      amountMismatches.push({
        id,
        dbAmount: dbRecord.amount,
        processorAmount: processorRecord.amount,
      });
    }
  }

  for (const [id] of processorMap) {
    if (!dbMap.has(id)) {
      missingFromDb.push(id);
    }
  }

  return { missingFromProcessor, missingFromDb, amountMismatches };
}
