import { getSanityWriteClient } from "@/lib/soro/sanityWriteClient";
import type { AppLocale } from "@/i18n/routing";
import type { TourChatMessage } from "@/lib/tour-chat/types";

/** How long a conversation is kept before the cron deletes it. */
export const CHAT_LOG_RETENTION_DAYS = 90;

const MAX_STORED_CONTENT = 4000;

/**
 * Passes the Luhn checksum, which is what a real card number does and a phone
 * number almost never does by accident.
 */
function looksLikeCardNumber(digits: string): boolean {
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let double = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let value = Number(digits[i]);
    if (double) {
      value *= 2;
      if (value > 9) value -= 9;
    }
    sum += value;
    double = !double;
  }

  return sum % 10 === 0;
}

/**
 * Removes payment card numbers, and nothing else.
 *
 * Names, phones and emails are the point of the conversation: someone writing
 * "call me at +1 809..." is a lead, and the team needs it. Card numbers are the
 * opposite -- nobody should be typing one into a tour chat, but if they do it
 * must not end up archived in two mailboxes and in the CMS.
 *
 * The Luhn check is what separates the two: a card number satisfies it by
 * construction, a phone number essentially never does.
 */
export function redactContactDetails(text: string): string {
  return text.replace(/\d[\d\s.-]{11,}\d/g, (match) => {
    const digits = match.replace(/\D/g, "");
    return looksLikeCardNumber(digits) ? "[número de tarjeta]" : match;
  });
}

/** Tour slugs the assistant linked to, so we can see what it recommended. */
function extractRecommendedTours(text: string): string[] {
  const slugs = [...text.matchAll(/\/(?:en|es|fr-ca)\/excursions\/([a-z0-9-]+)/g)].map(
    (match) => match[1],
  );
  return [...new Set(slugs)].filter(
    (slug) => slug !== "categoria" && slug !== "destino",
  );
}

export type ChatLogInput = {
  language: string;
  sessionId: string;
  locale: AppLocale;
  messages: TourChatMessage[];
  reply: string;
  currentPath?: string | null;
  pageTourTitle?: string | null;
  /** From the pre-chat form. The visitor may have skipped it. */
  visitorName?: string | null;
  visitorEmail?: string | null;
};

/**
 * Saves the conversation so far, replacing the previous snapshot of the
 * same session.
 *
 * A late write from another tab must not replace a newer conversation.
 * Logging failures must never cost the visitor their answer.
 */
export async function logChatSession(input: ChatLogInput): Promise<void> {
  if (!process.env.SANITY_WRITE_TOKEN) return;

  try {
    const now = new Date().toISOString();

    const turns = [...input.messages, { role: "assistant" as const, content: input.reply }]
      .map((message) => ({
        _key: `${message.role}-${Math.random().toString(36).slice(2, 10)}`,
        role: message.role,
        content: redactContactDetails(message.content).slice(0, MAX_STORED_CONTENT),
      }));

    // La transcripcion existe para poder leer la conversacion de corrido en el
    // Studio: el array de mensajes se pinta como filas plegadas y habria que
    // abrirlas una a una.
    const contactLine = [input.visitorName?.trim(), input.visitorEmail?.trim()]
      .filter(Boolean)
      .join(" · ");
    const transcript =
      (contactLine ? `Contacto: ${contactLine}\n\n` : "") +
      turns.map((turn) => `${turn.role === "user" ? "Cliente" : "Asistente"}: ${turn.content}`).join("\n\n");

    const recommended = extractRecommendedTours(
      turns.filter(turn => turn.role === "assistant").map(turn => turn.content).join("\n"),
    );

    const client = getSanityWriteClient();
    const id = `chatSession.${input.sessionId}`;

    const snapshot = {
      sessionId: input.sessionId,
      transcript,
      locale: input.locale,
      conversationLanguage: input.language || undefined,
      lastMessageAt: now,
      currentPath: input.currentPath ?? undefined,
      pageTourTitle: input.pageTourTitle ?? undefined,
      visitorName: input.visitorName?.trim() || undefined,
      visitorEmail: input.visitorEmail?.trim() || undefined,
      messageCount: turns.length,
      recommendedTours: recommended.length > 0 ? recommended : undefined,
      messages: turns,
    };
    for (let attempt = 0; attempt < 3; attempt++) {
      const existing = await client.getDocument(id);
      if (existing && (existing.messageCount ?? 0) >= turns.length) return;
      try {
        if (!existing) {
          await client.create({ _id: id, _type: "chatSession", startedAt: now, ...snapshot });
        } else {
          const missing = Object.entries(snapshot)
            .filter(([, value]) => value === undefined)
            .map(([key]) => key);
          await client.patch(id).ifRevisionId(existing._rev)
            .unset(["notifiedAt", ...missing]).set(snapshot).commit();
        }
        return;
      } catch (error) {
        if ((error as { statusCode?: number }).statusCode !== 409 || attempt === 2) throw error;
      }
    }
  } catch (error) {
    console.error("[chat-log] could not store session", error);
  }
}
