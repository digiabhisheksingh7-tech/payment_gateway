"use client";

import { useState, useEffect, useCallback } from "react";
import PaymentForm from "../components/PaymentForm";
import TransactionHistory from "../components/TransactionHistory";
import { Transaction } from "../types";

const API = "http://localhost:3001/api";

export default function Home() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendDown, setBackendDown] = useState(false);

  const fetchTransactions = useCallback(async () => {
    try {
      const res = await fetch(`${API}/transactions`);
      const data: Transaction[] = await res.json();
      setTransactions(data);
      setBackendDown(false);
    } catch {
      setBackendDown(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  function handlePaymentComplete(txn: Transaction) {
    setTransactions(prev => [txn, ...prev.filter(t => t.id !== txn.id)].slice(0, 10));
    setTimeout(fetchTransactions, 800);
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-3xl">&#128179;</span>
            <h1 className="text-3xl font-bold text-gray-900">Payment Gateway</h1>
          </div>
          <p className="text-gray-500 ml-12">
            Simulation with retry backoff, idempotency, and reconciliation
          </p>
        </div>

        {backendDown && (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            Backend is offline. Run{" "}
            <code className="font-mono bg-red-100 px-1 rounded">npm run dev</code>{" "}
            from the project root and refresh.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <PaymentForm onPaymentComplete={handlePaymentComplete} />
          <TransactionHistory transactions={transactions} loading={loading} />
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="font-semibold text-gray-700 mb-1">Retry Backoff</p>
            <p className="text-gray-500 text-xs">
              Delay = 1 s x 2^(attempt-1). Tries up to 3 times before returning a failure.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="font-semibold text-gray-700 mb-1">Idempotency</p>
            <p className="text-gray-500 text-xs">
              Same amount + card submitted twice returns the original result without re-charging.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="font-semibold text-gray-700 mb-1">Reconciliation</p>
            <p className="text-gray-500 text-xs">
              POST /api/reconcile with a processor report to surface amount mismatches and missing records.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
