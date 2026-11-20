import { randomUUID } from "node:crypto";
import { portraitTestCreditPacks } from "./portrait-test-payments";

export const PORTRAIT_CREDIT_COST = { preview: 1, hd: 5, signup: 3 } as const;
const creemTestUrl = "https://test-api.creem.io/v1";

export class PortraitCreditsError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

export function portraitCreditsEnabled() {
  return process.env.PORTRAIT_CREDITS_ENABLED !== "false" &&
    process.env.PORTRAIT_PREVIEW_ENABLED === "true" &&
    Boolean(portraitTestCreditPacks());
}

function creditsKey() {
  const key = process.env.CREEM_PORTRAIT_TEST_API_KEY?.trim();
  if (!key?.startsWith("creem_test_")) throw new PortraitCreditsError("Credits are not configured for testing.", 503);
  return key;
}

async function request(path: string, body?: Record<string, string>) {
  const response = await fetch(`${creemTestUrl}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "x-api-key": creditsKey(), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    if (data?.code === "insufficient_balance" || data?.error?.code === "insufficient_balance") {
      throw new PortraitCreditsError("Not enough credits for this generation.", 402);
    }
    throw new PortraitCreditsError("Creem credits are temporarily unavailable.", response.status === 404 ? 404 : 503);
  }
  return data as Record<string, unknown>;
}

function requiredId(result: Record<string, unknown>, prefix: string) {
  if (typeof result.id !== "string" || !new RegExp(`^${prefix}_[a-zA-Z0-9]+$`).test(result.id)) {
    throw new PortraitCreditsError("Creem returned an invalid identifier.", 503);
  }
  return result.id;
}

export async function createPortraitCustomer(userId: string, email: string) {
  const find = async () => {
    try {
      return await request(`/customers?email=${encodeURIComponent(email)}`);
    } catch (error) {
      if (error instanceof PortraitCreditsError && error.status === 404) return null;
      throw error;
    }
  };
  const existing = await find();
  const customer = existing || await request("/customers", { email, external_id: userId }).catch(async (error) => {
    const match = await find();
    if (match) return match;
    throw error;
  });
  if ((existing || customer.external_id !== undefined) && customer.external_id !== userId) {
    throw new PortraitCreditsError("This email is already linked to another billing profile. Contact support.", 409);
  }
  return requiredId(customer, "cust");
}

export async function createPortraitWallet(customerId: string) {
  const find = async () => {
    const result = await request(`/customer-credits/accounts?customer_id=${encodeURIComponent(customerId)}`);
    if (!Array.isArray(result.data)) throw new PortraitCreditsError("Creem returned an invalid account list.", 503);
    return result.data.find((account) => account?.name === "generation" && account.customer_id === customerId) as Record<string, unknown> | undefined;
  };
  const existing = await find();
  const account = existing || await request("/customer-credits/accounts", {
    customer_id: customerId, name: "generation", unit_label: "credits",
    initial_balance: String(PORTRAIT_CREDIT_COST.signup),
  }).catch(async (error) => {
    const match = await find();
    if (match) return match;
    throw error;
  });
  return requiredId(account, "cca");
}

function accountPath(accountId: string) {
  return `/customer-credits/accounts/${encodeURIComponent(accountId)}`;
}

export async function readPortraitBalance(accountId: string) {
  const result = await request(`${accountPath(accountId)}/balance`);
  const balance = typeof result.balance === "string" && /^\d+(?:\.\d+)?$/.test(result.balance) ? Number(result.balance) : NaN;
  if (!Number.isFinite(balance)) throw new PortraitCreditsError("Creem returned an invalid credit balance.", 503);
  return balance;
}

export async function requirePortraitCredits(accountId: string, cost: number) {
  if (await readPortraitBalance(accountId) < cost) throw new PortraitCreditsError("Not enough credits for this generation.", 402);
}

export async function withPortraitCredit<T>(input: {
  accountId: string;
  userId: string;
  prompt: string;
  cost: number;
  run: () => Promise<T>;
  reference?: string;
  onDebit?: (transactionId: string) => void;
}) {
  const generationId = input.reference || randomUUID();
  await requirePortraitCredits(input.accountId, input.cost);
  const moderation = await request("/moderation/prompt", {
    prompt: input.prompt, external_id: `user_${input.userId}:gen_${generationId}`,
  });
  if (moderation.decision !== "allow") throw new PortraitCreditsError("This portrait could not pass the safety check. Try a different photo or style.", 422);
  if (typeof moderation.id !== "string" || !moderation.id.trim()) throw new PortraitCreditsError("The safety check did not return an approval ID.", 503);
  const debit = await request(`${accountPath(input.accountId)}/debit`, {
    amount: String(input.cost), reference: `gen:${generationId}`,
    idempotency_key: `debit_${generationId}`, moderation_id: moderation.id,
  });
  const transactionId = requiredId(debit, "cct");
  if (input.onDebit) {
    input.onDebit(transactionId);
    return input.run();
  }
  try {
    return await input.run();
  } catch (error) {
    await reversePortraitCredit(input.accountId, transactionId);
    throw error;
  }
}

export async function reversePortraitCredit(accountId: string, transactionId: string) {
  try {
    await request(`${accountPath(accountId)}/reverse`, { transaction_id: transactionId });
  } catch {
    console.error("Portrait credit reversal requires reconciliation.", { accountId, transactionId });
    throw new PortraitCreditsError("Generation failed and the credit reversal still needs confirmation.", 503);
  }
}
