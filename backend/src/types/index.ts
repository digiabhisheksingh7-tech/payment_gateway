export interface Transaction {
  id: string;
  amount: number;
  currency: string;
  cardLast4: string;
  status: "pending" | "success" | "failed";
  idempotencyKey: string;
  createdAt: string;
  attempts: number;
  errorMessage?: string;
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  cardNumber: string;
  idempotencyKey?: string;
}

export interface ProcessorRecord {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

export interface ReconciliationResult {
  missingFromProcessor: string[];
  missingFromDb: string[];
  amountMismatches: Array<{
    id: string;
    dbAmount: number;
    processorAmount: number;
  }>;
}
