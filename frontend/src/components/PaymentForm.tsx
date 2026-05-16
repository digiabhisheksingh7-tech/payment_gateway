"use client";

import { useState } from "react";
import { PaymentFormData, ValidationErrors, Transaction } from "../types";

interface Props {
  onPaymentComplete: (transaction: Transaction) => void;
}

function validate(data: PaymentFormData): ValidationErrors {
  const errors: ValidationErrors = {};
  const amount = parseFloat(data.amount);
  if (!data.amount || isNaN(amount) || amount <= 0) {
    errors.amount = "Enter a valid amount greater than 0";
  }
  if (!data.currency) {
    errors.currency = "Select a currency";
  }
  const digits = data.cardNumber.replace(/\s/g, "");
  if (!digits || digits.length < 13 || digits.length > 19 || !/^\d+$/.test(digits)) {
    errors.cardNumber = "Enter a valid card number (13-19 digits)";
  }
  return errors;
}

function formatCardInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}

const CURRENCY_SYMBOL: Record<string, string> = {
  USD: "$", EUR: "€", GBP: "£", INR: "₹",
};

export default function PaymentForm({ onPaymentComplete }: Props) {
  const [form, setForm] = useState<PaymentFormData>({ amount: "", currency: "USD", cardNumber: "" });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitStatus, setSubmitStatus] = useState<"idle" | "pending" | "success" | "failed">("idle");
  const [statusMessage, setStatusMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setSubmitStatus("pending");
    setStatusMessage("Processing - retries may take a few seconds...");

    try {
      const res = await fetch("http://localhost:3001/api/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parseFloat(form.amount),
          currency: form.currency,
          cardNumber: form.cardNumber.replace(/\s/g, ""),
        }),
      });

      const txn: Transaction = await res.json();

      if (res.ok && txn.status === "success") {
        setSubmitStatus("success");
        setStatusMessage(
          txn.idempotent
            ? `Duplicate detected - returned existing transaction ${txn.id.slice(0, 8)}...`
            : `Approved after ${txn.attempts} attempt${txn.attempts > 1 ? "s" : ""}. ID: ${txn.id.slice(0, 8)}...`
        );
      } else {
        setSubmitStatus("failed");
        setStatusMessage(txn.errorMessage ?? "Payment failed after 3 attempts");
      }

      onPaymentComplete(txn);
    } catch {
      setSubmitStatus("failed");
      setStatusMessage("Network error - could not reach the payment server");
    }
  }

  const statusStyle = {
    idle: "",
    pending: "bg-yellow-50 border border-yellow-300 text-yellow-800",
    success: "bg-green-50 border border-green-300 text-green-800",
    failed: "bg-red-50 border border-red-300 text-red-800",
  };
  const statusIcon = { idle: "", pending: "...", success: "OK", failed: "FAIL" };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-5">Make a Payment</h2>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 select-none">
              {CURRENCY_SYMBOL[form.currency] ?? "$"}
            </span>
            <input
              type="number" min="0.01" step="0.01"
              value={form.amount}
              onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
              className={`w-full pl-8 pr-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.amount ? "border-red-400" : "border-gray-300"}`}
              placeholder="0.00"
            />
          </div>
          {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
          <select
            value={form.currency}
            onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="USD">USD - US Dollar</option>
            <option value="EUR">EUR - Euro</option>
            <option value="GBP">GBP - British Pound</option>
            <option value="INR">INR - Indian Rupee</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Card Number</label>
          <input
            type="text" inputMode="numeric"
            value={form.cardNumber}
            onChange={e => setForm(f => ({ ...f, cardNumber: formatCardInput(e.target.value) }))}
            className={`w-full px-3 py-2.5 border rounded-lg text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.cardNumber ? "border-red-400" : "border-gray-300"}`}
            placeholder="4242 4242 4242 4242"
            maxLength={19}
          />
          {errors.cardNumber && <p className="text-red-500 text-xs mt-1">{errors.cardNumber}</p>}
          <p className="text-xs text-gray-400 mt-1">Any 13-19 digit number works for testing</p>
        </div>

        <button
          type="submit"
          disabled={submitStatus === "pending"}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          {submitStatus === "pending" ? "Processing..." : "Pay Now"}
        </button>
      </form>

      {submitStatus !== "idle" && (
        <div className={`mt-4 px-3 py-2.5 rounded-lg text-sm ${statusStyle[submitStatus]}`}>
          <span className="font-mono text-xs mr-2 font-bold">[{statusIcon[submitStatus]}]</span>
          {statusMessage}
        </div>
      )}
    </div>
  );
}
