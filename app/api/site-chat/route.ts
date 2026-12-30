import { NextResponse, after } from "next/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { contextFor } from "@/lib/tour-chat/catalog";
import { MODEL, streamReply, hasChatKey } from "@/lib/tour-chat/provider";
import { checkTransferLinks, SALES_INSTRUCTIONS } from "@/lib/tour-chat/systemPrompt";
import { parseQuickReplies, tourChoiceLinks, visibleDeltas } from "@/lib/tour-chat/quickReplies";
import type {
  SiteChatRequestBody,
  TourChatMessage,
  TourChatResponse,
} from "@/lib/tour-chat/types";
import { logChatSession } from "@/lib/tour-chat/chatLog";
import { clientIp, rateLimit } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_MESSAGES = 100;
const MAX_VISITOR_CHARS = 2000;
const MAX_ASSISTANT_HISTORY_CHARS = 4000;
const MAX_PATH_CHARS = 300;

/** Generous for a person typing, far below what a script would send. */
const CHAT_REQUESTS_PER_MINUTE = 10;

function isAppLocale(value: unknown): value is AppLocale {
  return (
    typeof value === "string" && routing.locales.includes(value as AppLocale)
  );
}

function sanitizeMessages(raw: unknown): TourChatMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_MESSAGES) {
    return null;
  }

  const messages: TourChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    const trimmed = content.trim();
    if (!trimmed || (role === "user" && trimmed.length > MAX_VISITOR_CHARS)) return null;
    // A long answer is replayed on every turn. Bound its history copy without
    // rejecting this question and every future one in the session.
    messages.push({ role, content: trimmed.slice(0, MAX_ASSISTANT_HISTORY_CHARS) });
  }

  if (messages[messages.length - 1]?.role !== "user") return null;
  return messages;
}

function sanitizeOptionalString(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function errorResponse(
  error: "invalid_payload" | "unavailable" | "timeout" | "model_failed",
  status: number,
) {
  const body: TourChatResponse = { ok: false, error, fallback: "whatsapp" };
  return NextResponse.json(body, { status });
}

export async function POST(request: Request) {
  try {
    const limit = rateLimit({
      key: `site-chat:${clientIp(request)}`,
      limit: CHAT_REQUESTS_PER_MINUTE,
      windowMs: 60_000,
    });

    if (!limit.ok) {
      const response = errorResponse("unavailable", 429);
      response.headers.set("Retry-After", String(limit.retryAfter));
      return response;
    }

    if (!hasChatKey() || !process.env.SANITY_WRITE_TOKEN) {
      return errorResponse("unavailable", 503);
    }

    const body = (await request.json()) as SiteChatRequestBody;
    const locale = isAppLocale(body.locale) ? body.locale : null;
    const messages = sanitizeMessages(body.messages);
    const currentPath = sanitizeOptionalString(
      body.currentPath,
      MAX_PATH_CHARS,
    );
    const pageTourSlug = sanitizeOptionalString(body.pageTourSlug, 160);
    const sessionId = sanitizeOptionalString(body.sessionId, 64);
    const visitorName = sanitizeOptionalString(body.visitorName, 120);
    const visitorEmail = sanitizeOptionalString(body.visitorEmail, 200);

    if (!locale || !messages) {
      return errorResponse("invalid_payload", 400);
    }

    if (!sessionId || !/^[a-zA-Z0-9_-]+$/.test(sessionId)) {
      return errorResponse("invalid_payload", 400);
    }
    const signal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(24000),
    ]);
    const context = await contextFor(locale, messages, pageTourSlug, signal, body.search);
    const encoder = new TextEncoder();
    const streaming = request.headers.get("accept") === "application/x-ndjson";
    let reply = "";
    const answer = async (emit: (delta: string) => void) => {
      const parsed = context.menu ?? parseQuickReplies(
        await streamReply(SALES_INSTRUCTIONS, context.input, signal, visibleDeltas(emit)),
        context.isMenu,
      );
      reply = checkTransferLinks(parsed.reply, context.airport);
      if (!reply) throw new Error("empty_response");
      return {
        ok: true, reply, quickReplies: parsed.quickReplies,
        choiceLinks: tourChoiceLinks(parsed.quickReplies, context.products, reply),
        search: context.search, model: MODEL,
      };
    };
    after(async () => {
      if (reply)
        await logChatSession({
          sessionId,
          locale,
          messages,
          reply,
          currentPath,
          pageTourTitle: context.page?.title,
          visitorName,
          visitorEmail,
          language: context.language,
        });
    });

    // Cached widgets still expect one JSON response until the next page reload.
    if (!streaming) {
      return NextResponse.json(await answer(() => {}));
    }

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (data: object) =>
          controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
        try {
          send(await answer((delta) => send({ delta })));
        } catch {
          if (!request.signal.aborted)
            send({ ok: false, error: "model_failed", fallback: "whatsapp" });
        } finally {
          if (!request.signal.aborted) controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return errorResponse("unavailable", 503);
  }
}
