"use client";

import { Transaction } from "../types";

interface Props {
  transactions: Transaction[];
  loading: boolean;
}

function StatusBadge({ status }: { status: Transaction["status"] }) {
  const styles: Record<Transaction["status"], string> = {
    pending: "bg-yellow-100 text-yellow-800",
    success: "bg-green-100 text-green-800",
    failed: "bg-red-100 text-red-800",
  };
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export default function TransactionHistory({ transactions, loading }: Props) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-5">
        Transaction History
        <span className="ml-2 text-sm font-normal text-gray-400">(last 10)</span>
      </h2>

      {loading ? (
        <p className="text-gray-400 text-sm">Loading...</p>
      ) : transactions.length === 0 ? (
        <div className="text-center py-10 text-gray-400 text-sm">
          <p className="mb-2 text-2xl">&#128179;</p>
          <p>No transactions yet. Make your first payment!</p>
        </div>
      ) : (
        <div className="overflow-x-auto -mx-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="pb-2 px-2 font-medium">ID</th>
                <th className="pb-2 px-2 font-medium">Amount</th>
                <th className="pb-2 px-2 font-medium">Card</th>
                <th className="pb-2 px-2 font-medium">Status</th>
                <th className="pb-2 px-2 font-medium text-center">Tries</th>
                <th className="pb-2 px-2 font-medium">Time</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(t => (
                <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-2.5 px-2 font-mono text-xs text-gray-400" title={t.id}>
                    {t.id.slice(0, 8)}...
                  </td>
                  <td className="py-2.5 px-2 font-semibold text-gray-800">
                    {t.currency} {t.amount.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-2 font-mono text-gray-600">....{t.cardLast4}</td>
                  <td className="py-2.5 px-2">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="py-2.5 px-2 text-center text-gray-500">{t.attempts}</td>
                  <td className="py-2.5 px-2 text-gray-400 text-xs whitespace-nowrap">
                    {new Date(t.createdAt).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
