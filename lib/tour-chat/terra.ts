import { reserve } from "./budget";

export const MODEL = "gpt-6.1-terra";
type Fields = Record<
  string,
  { type: "string" | "array"; items?: { type: string } }
>;

async function request(
  options: Record<string, unknown>,
  output: number,
  signal: AbortSignal,
  report = false,
) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("missing_openai_key");
  const body = JSON.stringify({
    model: MODEL,
    store: false,
    reasoning: { effort: "none" },
    max_output_tokens: output,
    ...options,
  });
  signal.throwIfAborted();
  const settle = await reserve(body, output, report, "terra");
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    cache: "no-store",
    body,
    signal,
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) throw new Error("OpenAI HTTP " + response.status);
  return { response, settle };
}

export async function structured<T>(
  instructions: string,
  input: string,
  fields: Fields,
  signal: AbortSignal,
  report = false,
): Promise<T> {
  const { response, settle } = await request(
    {
      instructions,
      input,
      text: {
        format: {
          type: "json_schema",
          name: report ? "report" : "selection",
          strict: true,
          schema: {
            type: "object",
            properties: fields,
            required: Object.keys(fields),
            additionalProperties: false,
          },
        },
      },
    },
    report ? 6000 : 300,
    signal,
    report,
  );
  const result = await response.json();
  await settle(result.usage);
  const message = result.output?.find(
    (item: { type: string }) => item.type === "message",
  );
  const text = message?.content?.find(
    (item: { type: string }) => item.type === "output_text",
  )?.text;
  if (result.status !== "completed" || !text)
    throw new Error("incomplete_structured_response");
  return JSON.parse(text) as T;
}

export async function streamReply(
  instructions: string,
  input: string,
  signal: AbortSignal,
  emit: (delta: string) => void,
) {
  const { response, settle } = await request(
    { instructions, input, stream: true },
    650,
    signal,
  );
  if (!response.body) throw new Error("missing_stream");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let reply = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const lines = (buffer + value).split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        const event = JSON.parse(data);
        if (event.type === "response.output_text.delta") {
          reply += event.delta;
          emit(event.delta);
        } else if (event.type === "response.completed") {
          await settle(event.response?.usage);
          if (!reply.trim()) throw new Error("empty_response");
          return reply.trim();
        } else if (
          ["response.failed", "response.incomplete", "error"].includes(
            event.type,
          )
        ) {
          await settle(event.response?.usage);
          throw new Error("generation_failed");
        }
      }
    }
    throw new Error("interrupted_stream");
  } finally {
    await reader.cancel().catch(() => {});
  }
}
