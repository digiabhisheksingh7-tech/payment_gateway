export interface ProcessorResponse {
  processorId: string;
  message: string;
}

/**
 * Simulates an external payment processor with ~30% transient failure rate.
 * High failure rate is intentional so retry logic is easy to observe in dev.
 */
export async function callPaymentProcessor(
  _amount: number,
  _currency: string,
  _cardLast4: string
): Promise<ProcessorResponse> {
  await new Promise(resolve => setTimeout(resolve, 80 + Math.random() * 120));

  if (Math.random() < 0.3) {
    throw new Error("Processor error: transient upstream failure - please retry");
  }

  return {
    processorId: `proc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    message: "Payment approved",
  };
}

/**
 * Factory for a deterministic mock used in unit tests.
 * Pass the 1-based attempt numbers on which it should throw.
 *
 *   createMockProcessor([1, 2]) -> fails attempts 1 and 2, succeeds on 3
 */
export function createMockProcessor(failOnAttempts: number[] = []) {
  let attempt = 0;
  return async (): Promise<ProcessorResponse> => {
    attempt++;
    if (failOnAttempts.includes(attempt)) {
      throw new Error(`Mock processor failure on attempt ${attempt}`);
    }
    return { processorId: `test_proc_${attempt}`, message: "Payment approved" };
  };
}
