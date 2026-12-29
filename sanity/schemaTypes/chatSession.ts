import { defineArrayMember, defineField, defineType } from "sanity";
import { isTestChat } from "../../lib/tour-chat/testMode";

/**
 * A conversation held with the site assistant.
 *
 * Stored so the team can see what visitors actually ask for — including tours
 * we do not offer yet — and whether the assistant is doing its job. Written by
 * /api/site-chat; never edited by hand.
 */
export const chatSessionType = defineType({
  name: "chatSession",
  title: "Conversación del chat",
  type: "document",
  readOnly: true,
  fields: [
    defineField({
      name: "transcript",
      title: "Conversación completa",
      type: "text",
      rows: 20,
      description:
        "La conversación entera, para leerla de corrido. Se genera sola desde los mensajes.",
    }),
    defineField({
      name: "sessionId",
      title: "ID de sesión",
      type: "string",
    }),
    defineField({
      name: "locale",
      title: "Idioma de la página",
      type: "string",
    }),
    defineField({
      name: "conversationLanguage",
      title: "Idioma de conversación",
      type: "string",
    }),
    defineField({
      name: "startedAt",
      title: "Inicio",
      type: "datetime",
    }),
    defineField({
      name: "lastMessageAt",
      title: "Último mensaje",
      type: "datetime",
    }),
    defineField({
      name: "currentPath",
      title: "Página donde se abrió",
      type: "string",
    }),
    defineField({
      name: "pageTourTitle",
      title: "Tour de esa página",
      type: "string",
    }),
    defineField({
      name: "visitorName",
      title: "Nombre",
      type: "string",
      description: "El asistente lo pregunta antes de la primera respuesta real. Obligatorio para chatear.",
    }),
    defineField({
      name: "visitorEmail",
      title: "Correo",
      type: "string",
      description: "El asistente lo pregunta justo después del nombre. Obligatorio para chatear.",
    }),
    defineField({
      name: "notifiedAt",
      title: "Avisado a reservas",
      type: "datetime",
      description:
        "Cuando se envio el correo con esta conversacion. Si esta vacio, aun no se ha enviado.",
    }),
    defineField({
      name: "messageCount",
      title: "Nº de mensajes",
      type: "number",
    }),
    defineField({
      name: "recommendedTours",
      title: "Tours recomendados por el asistente",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      description:
        "Slugs extraídos de los enlaces que el asistente incluyó en sus respuestas.",
    }),
    defineField({
      name: "messages",
      title: "Mensajes por separado",
      type: "array",
      description: "El mismo hilo, turno a turno. Normalmente basta con la transcripción de arriba.",
      of: [
        defineArrayMember({
          type: "object",
          name: "chatTurn",
          fields: [
            defineField({ name: "role", title: "Quién", type: "string" }),
            defineField({ name: "content", title: "Mensaje", type: "text", rows: 4 }),
          ],
          preview: {
            select: { role: "role", content: "content" },
            prepare({ role, content }) {
              return {
                title: role === "user" ? "👤 Visitante" : "🤖 Asistente",
                subtitle: content,
              };
            },
          },
        }),
      ],
    }),
  ],
  orderings: [
    {
      title: "Más recientes primero",
      name: "recent",
      by: [{ field: "lastMessageAt", direction: "desc" }],
    },
  ],
  preview: {
    select: {
      messages: "messages",
      locale: "locale",
      lastMessageAt: "lastMessageAt",
      count: "messageCount",
      visitorName: "visitorName",
      visitorEmail: "visitorEmail",
    },
    prepare({ messages, locale, lastMessageAt, count, visitorName, visitorEmail }) {
      const firstQuestion =
        (messages as Array<{ role?: string; content?: string }> | undefined)?.find(
          (turn) => turn.role === "user",
        )?.content ?? "Sin mensajes";
      const date = lastMessageAt
        ? new Date(lastMessageAt).toLocaleString("es-ES", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "";
      const title = visitorName ? `${visitorName} — ${firstQuestion}` : firstQuestion;
      return {
        title: isTestChat(visitorEmail) ? `[Prueba] ${title}` : title,
        subtitle: `${date} · ${String(locale ?? "").toUpperCase()} · ${count ?? 0} mensajes`,
      };
    },
  },
});
