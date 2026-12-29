import * as helium from "./helium";
import * as terra from "./terra";

// Select once on the server. No automatic cross-provider retries or billing.
const useTerra = process.env.CHAT_PROVIDER === "terra";
const provider = useTerra ? terra : helium;
export const MODEL = provider.MODEL;
export const structured = provider.structured;
export const streamReply = provider.streamReply;
export function hasChatKey() {
  return Boolean(useTerra ? process.env.OPENAI_API_KEY : helium.apiKey());
}
