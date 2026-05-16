import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { PaymentRequest, Transaction } from "../types";
import { retryWithBackoff } from "../algorithms/retry";
import {
  generateIdempotencyKey,
  checkIdempotency,
  storeIdempotencyResult,
} from "../algorithms/idempotency";
import { reconcileTransactions } from "../algorithms/reconciliation";
import { callPaymentProcessor } from "../processor/mockProcessor";
import { saveTransaction, getRecentTransactions, loadTransactions } from "../store/transactionStore";

const router = Router();

router.post("/pay", async (req: Request, res: Response) => {
  const { amount, currency, cardNumber, idempotencyKey: clientKey }: PaymentRequest = req.body;

  if (!amount || typeof amount !== "number" || amount <= 0) {
    return res.status(400).json({ error: "Invalid amount - must be a positive number" });
  }
  if (!currency || typeof currency !== "string") {
    return res.status(400).json({ error: "Currency is required" });
  }
  const rawCard = (cardNumber ?? "").replace(/\s/g, "");
  if (rawCard.length < 13 || rawCard.length > 19 || !/^\d+$/.test(rawCard)) {
    return res.status(400).json({ error: "Invalid card number - must be 13-19 digits" });
  }

  const iKey = clientKey ?? generateIdempotencyKey(amount, currency, rawCard);
  const existing = checkIdempotency(iKey);
  if (existing) {
    return res.status(existing.status === "failed" ? 402 : 200).json({ ...existing, idempotent: true });
  }

  const cardLast4 = rawCard.slice(-4);
  const id = uuidv4();

  const pending: Transaction = {
    id,
    amount,
    currency: currency.toUpperCase(),
    cardLast4,
    status: "pending",
    idempotencyKey: iKey,
    createdAt: new Date().toISOString(),
    attempts: 0,
  };
  saveTransaction(pending);

  try {
    const { attempts } = await retryWithBackoff(
      () => callPaymentProcessor(amount, currency, cardLast4),
      3,
      1000
    );
    const success: Transaction = { ...pending, status: "success", attempts };
    saveTransaction(success);
    storeIdempotencyResult(iKey, success);
    return res.json(success);
  } catch (err) {
    const failed: Transaction = {
      ...pending,
      status: "failed",
      attempts: 3,
      errorMessage: err instanceof Error ? err.message : "Payment failed",
    };
    saveTransaction(failed);
    storeIdempotencyResult(iKey, failed);
    return res.status(402).json(failed);
  }
});

router.get("/transactions", (_req: Request, res: Response) => {
  res.json(getRecentTransactions(10));
});

router.post("/reconcile", (req: Request, res: Response) => {
  const { processorRecords } = req.body;
  if (!Array.isArray(processorRecords)) {
    return res.status(400).json({ error: "processorRecords must be an array" });
  }
  res.json(reconcileTransactions(loadTransactions(), processorRecords));
});

export default router;
