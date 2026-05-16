# Payment Gateway

A full-stack payment gateway simulation built with **Next.js + TypeScript** (frontend) and **Express + TypeScript** (backend).

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- npm v9 or higher

Verify your versions:

```bash
node -v
npm -v
```

---

## Getting Started After Clone

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd "Payment assignment"
```

### 2. Install dependencies

Run this from the **root** of the project. It installs dependencies for root, backend, and frontend in one step:

```bash
npm install
```

### 3. Start the development servers

```bash
npm run dev
```

This starts both servers concurrently:

| Service  | URL                       |
|----------|---------------------------|
| Frontend | http://localhost:3000     |
| Backend  | http://localhost:3001     |

Open **http://localhost:3000** in your browser.

> **Note:** The backend and frontend are started together. Do not run `npm run dev` inside `backend/` or `frontend/` separately unless you need to run them independently.

---

## Running Tests

```bash
npm test
```

Runs the Jest test suite for all three algorithms (retry, idempotency, reconciliation) from the backend. All 23 tests should pass.

---

## Production Build

If you want to run a production build instead of dev mode:

```bash
# Build backend
cd backend
npm run build

# Build frontend
cd ../frontend
npm run build

# Start backend (from backend/)
cd ../backend
npm run start

# Start frontend (from frontend/) in a separate terminal
cd ../frontend
npm run start
```

---

## Project Structure

```
Payment assignment/
├── package.json              # Root workspace — runs both services together
├── backend/
│   ├── src/
│   │   ├── algorithms/
│   │   │   ├── retry.ts          # Retry with exponential backoff
│   │   │   ├── idempotency.ts    # Duplicate-payment detection
│   │   │   └── reconciliation.ts # DB vs processor diff
│   │   ├── processor/
│   │   │   └── mockProcessor.ts  # Simulated processor (~30% failure rate)
│   │   ├── routes/
│   │   │   └── payment.ts        # POST /pay, GET /transactions, POST /reconcile
│   │   ├── store/
│   │   │   └── transactionStore.ts  # JSON-file persistence
│   │   └── index.ts
│   └── tests/                    # Jest + ts-jest tests for all 3 algorithms
└── frontend/
    └── src/
        ├── app/
        │   └── page.tsx           # Main page
        └── components/
            ├── PaymentForm.tsx    # Form + live status
            └── TransactionHistory.tsx
```

---

## The Three Algorithms

### 1. Retry with Exponential Backoff (`backend/src/algorithms/retry.ts`)

Delay formula: `baseDelayMs * 2^(attempt - 1)`

- Attempt 1 fails → wait 1 000 ms
- Attempt 2 fails → wait 2 000 ms
- Attempt 3 fails → wait 4 000 ms (if maxAttempts = 4)

Stops after `maxAttempts` (default 3) and re-throws the last error. Base delay is a parameter so tests use `10ms` instead of `1000ms`.

### 2. Idempotency (`backend/src/algorithms/idempotency.ts`)

SHA-256 hash of `amount:CURRENCY:last4` is the key. First request processes and stores the result; duplicate requests return the cached result without hitting the processor again.

**Scaling note:** The in-memory Map is per-process. With multiple servers, use **Redis SETNX** (Set if Not Exists) with a TTL — atomic, cross-instance, and self-cleaning.

### 3. Reconciliation (`backend/src/algorithms/reconciliation.ts`)

| Category | Meaning |
|---|---|
| `missingFromProcessor` | We charged the customer but processor has no record |
| `missingFromDb` | Processor settled a charge we never recorded |
| `amountMismatches` | Both sides have the record but amounts differ |

**Scaling note:** For 1M+ records, avoid loading all into memory. Sort both datasets by ID then stream with a **two-pointer merge** — O(1) memory, O(n+m) time. In practice use DB cursors or paginated reads in batches of ~10k rows.

---

## API Reference

| Method | Path | Body |
|---|---|---|
| `POST` | `/api/pay` | `{ amount, currency, cardNumber }` |
| `GET` | `/api/transactions` | — |
| `POST` | `/api/reconcile` | `{ processorRecords: ProcessorRecord[] }` |

### Example: Submit a payment

```bash
curl -X POST http://localhost:3001/api/pay \
  -H "Content-Type: application/json" \
  -d '{ "amount": 999, "currency": "USD", "cardNumber": "4111111111111111" }'
```

### Example: Reconcile transactions

```bash
curl -X POST http://localhost:3001/api/reconcile \
  -H "Content-Type: application/json" \
  -d '{ "processorRecords": [{ "id": "<txn-id>", "amount": 999, "currency": "USD", "status": "settled" }] }'
```

### Health check

```bash
curl http://localhost:3001/health
```

---

## What Was Skipped and Why

| Area | Decision |
|---|---|
| Authentication / JWT | Out of scope for a simulation |
| Real Luhn card validation | Length + digits check sufficient for a mock |
| HTTPS / TLS | Local dev only; production terminates TLS at the load balancer |
| SQLite / real DB | JSON file removes setup friction and is sufficient for the simulation |
| Distributed idempotency | In-memory Map is correct for a single process; Redis is a one-line swap |
| Frontend tests | All 3 algorithms have unit tests; Playwright E2E is the logical next step |
| SSE / WebSocket real-time | Backend processes retries synchronously and returns the final result |
