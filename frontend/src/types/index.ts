export interface Transaction {
  id: string;
  amount: number;
  currency: string;
  cardLast4: string;
  status: "pending" | "success" | "failed";
  createdAt: string;
  attempts: number;
  errorMessage?: string;
  idempotent?: boolean;
}

export interface PaymentFormData {
  amount: string;
  currency: string;
  cardNumber: string;
}

export interface ValidationErrors {
  amount?: string;
  currency?: string;
  cardNumber?: string;
}
