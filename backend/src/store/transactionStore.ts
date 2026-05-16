import fs from "fs";
import path from "path";
import { Transaction } from "../types";

const DATA_FILE = path.join(__dirname, "../../data/transactions.json");
const MAX_RECORDS = 100;

function ensureDir(): void {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function loadTransactions(): Transaction[] {
  ensureDir();
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8")) as Transaction[];
  } catch {
    return [];
  }
}

export function saveTransaction(transaction: Transaction): void {
  const records = loadTransactions();
  const idx = records.findIndex(t => t.id === transaction.id);

  if (idx !== -1) {
    records[idx] = transaction;
  } else {
    records.unshift(transaction);
  }

  ensureDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(records.slice(0, MAX_RECORDS), null, 2));
}

export function getRecentTransactions(limit = 10): Transaction[] {
  return loadTransactions().slice(0, limit);
}
