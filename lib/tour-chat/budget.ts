import { getSanityWriteClient } from "@/lib/soro/sanityWriteClient";

// Micro-USD, UTC month. Only aggregate usage is stored, never guest data.
// Reserve before inference. A lost response retains the upper bound.
export const MONTHLY_LIMIT = 20_000_000;
type Ledger = { _id: string; _rev: string; committed: number };
type Usage = { input_tokens: number; output_tokens: number };

export function cost(
  input: number,
  output: number,
  provider: "helium" | "terra" = "helium",
) {
  if (provider === "terra") return Math.ceil(input * 1.25 + output * 5);
  // Standard Gemini Helium. Reserve for the announced 1.25x cache-write rate
  // from Jan 12, 2027, and never assume an implicit cache discount.
  const rate = Date.now() >= Date.UTC(2027, 0, 12) ? 1.875 : 1.5;
  return Math.ceil(input * rate + output * 7.5);
}

export async function reserve(
  body: string,
  maxOutput: number,
  report: boolean,
  provider: "helium" | "terra" = "helium",
) {
  const client = getSanityWriteClient().withConfig({
    maxRetries: 0,
    timeout: 3000,
  });
  const month = new Date().toISOString().slice(0, 7);
  const id = "chatBudget." + month;
  const bytes = Buffer.byteLength(body, "utf8");
  if (bytes > 120_000) throw new Error("chat_context_limit");
  // Byte fallback bounds text tokens. Leave room for the API message wrappers.
  const amount = cost(bytes + 4096, maxOutput, provider);
  const limit = report ? MONTHLY_LIMIT : MONTHLY_LIMIT - 500_000;

  for (let attempt = 0; attempt < 4; attempt++) {
    const ledger = await client.getDocument<Ledger>(id);
    if (!ledger) {
      await client.createIfNotExists({
        _id: id,
        _type: "chatBudget",
        committed: 0,
      });
      continue;
    }
    if (
      !Number.isSafeInteger(ledger.committed) ||
      ledger.committed < 0 ||
      ledger.committed + amount > limit
    )
      throw new Error("chat_budget_limit");
    try {
      await client
        .patch(id)
        .ifRevisionId(ledger._rev)
        .inc({ committed: amount })
        .commit();
    } catch (error) {
      if ((error as { statusCode?: number }).statusCode === 409) continue;
      throw error;
    }
    let settled = false;
    return async (usage?: Usage) => {
      if (
        settled ||
        !usage ||
        !Number.isSafeInteger(usage.input_tokens) ||
        !Number.isSafeInteger(usage.output_tokens) ||
        usage.input_tokens < 0 ||
        usage.output_tokens < 0
      )
        return;
      settled = true;
      const refund =
        amount - cost(usage.input_tokens, usage.output_tokens, provider);
      if (refund > 0) {
        await client
          .patch(id)
          .dec({ committed: refund })
          .commit()
          .catch(() => {
            console.warn("[chat] Reservation retained after accounting error");
          });
      }
    };
  }
  throw new Error("chat_budget_busy");
}
