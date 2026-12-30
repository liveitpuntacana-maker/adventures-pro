import { setTimeout as pause } from "node:timers/promises";
import { reserve } from "./budget";

export const MODEL = "gemini-helium";
export function apiKey() {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY
  );
}

type Fields = Record<
  string,
  { type: "string" | "array"; items?: { type: string } }
>;
type Chunk = {
  candidates?: {
    finishReason?: string;
    content?: { parts?: { thought?: boolean; text?: string }[] };
  }[];
  usageMetadata?: { promptTokenCount?: number; totalTokenCount?: number };
};

function content(chunk: Chunk) {
  return (
    chunk.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join("") ?? ""
  );
}

async function request(
  instructions: string,
  input: string,
  signal: AbortSignal,
  fields?: Fields,
  report = false,
) {
  const key = apiKey();
  if (!key) throw new Error("missing_gemini_key");
  const maxOutputTokens = report ? 6000 : fields ? 2048 : 8192;
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: instructions }] },
    contents: [{ role: "user", parts: [{ text: input }] }],
    generationConfig: {
      // Routing and reporting only extract data. Spend reasoning time on the answer.
      thinkingConfig: { thinkingLevel: fields ? "MINIMAL" : "MEDIUM" },
      maxOutputTokens,
      ...(fields
        ? {
            responseMimeType: "application/json",
            responseJsonSchema: {
              type: "object",
              properties: fields,
              required: Object.keys(fields),
              additionalProperties: false,
            },
          }
        : {}),
    },
  });
  const method = fields ? "generateContent" : "streamGenerateContent?alt=sse";
  signal.throwIfAborted();
  const settle = await reserve(body, maxOutputTokens, report, "helium");
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/" +
    MODEL +
    ":" +
    method;
  const run = () =>
    fetch(url, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      body,
      signal,
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    });
  let response = await run();
  // Retry only explicit service unavailability, before any output. Never replay a partial reply.
  if (response.status === 503) {
    await response.body?.cancel();
    await pause(650, undefined, { signal });
    response = await run();
  }
  if (!response.ok) {
    // Billing, authentication and quota refusals never started generation.
    if ([401, 402, 403, 429].includes(response.status)) {
      await settle({ input_tokens: 0, output_tokens: 0 });
    }
    console.warn("[chat] Helium HTTP", response.status);
    throw new Error("Gemini HTTP " + response.status);
  }
  return {
    response,
    async finish(chunk: Chunk) {
      const input = chunk.usageMetadata?.promptTokenCount;
      const total = chunk.usageMetadata?.totalTokenCount;
      if (input && total && total >= input) {
        await settle({ input_tokens: input, output_tokens: total - input });
      }
      if (chunk.candidates?.[0]?.finishReason !== "STOP")
        throw new Error("incomplete_generation");
    },
  };
}

export async function structured<T>(
  instructions: string,
  input: string,
  fields: Fields,
  signal: AbortSignal,
  report = false,
): Promise<T> {
  const { response, finish } = await request(
    instructions,
    input,
    signal,
    fields,
    report,
  );
  const chunk: Chunk = await response.json();
  await finish(chunk);
  const result = JSON.parse(content(chunk));
  for (const [field, spec] of Object.entries(fields)) {
    const value = result?.[field];
    if (
      spec.type === "string"
        ? typeof value !== "string"
        : !Array.isArray(value) ||
          !value.every((v) =>
            spec.items?.type === "integer"
              ? Number.isInteger(v)
              : typeof v === "string",
          )
    ) {
      throw new Error("invalid_gemini_structure");
    }
  }
  return result as T;
}

export async function streamReply(
  instructions: string,
  input: string,
  signal: AbortSignal,
  emit: (delta: string) => void,
) {
  const { response, finish } = await request(instructions, input, signal);
  if (!response.body) throw new Error("missing_stream");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "",
    reply = "";
  let last: Chunk | undefined;
  let usage: Chunk["usageMetadata"];
  try {
    while (true) {
      const { value, done } = await reader.read();
      const lines = (buffer + (value ?? "")).split("\n");
      buffer = done ? "" : (lines.pop() ?? "");
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const raw = line.slice(5).trim();
        if (!raw || raw === "[DONE]") continue;
        const chunk: Chunk = JSON.parse(raw);
        if ("error" in chunk) throw new Error("gemini_stream_error");
        if (chunk.usageMetadata) usage = chunk.usageMetadata;
        if (chunk.candidates?.length) last = chunk;
        const delta = content(chunk);
        if (delta) {
          reply += delta;
          emit(delta);
        }
      }
      if (done) break;
    }
    await finish({ ...last, usageMetadata: usage });
    if (!reply.trim()) throw new Error("empty_response");
    return reply.trim();
  } finally {
    await reader.cancel().catch(() => {});
  }
}
