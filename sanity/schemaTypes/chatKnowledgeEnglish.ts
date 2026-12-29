import { defineArrayMember, defineField, defineType } from "sanity";

export const chatKnowledgeEnglishType = defineType({
  name: "chatKnowledgeEnglish",
  title: "Conocimiento del chat",
  type: "document",
  fields: [
    defineField({
      name: "entries",
      title: "Información adicional en inglés",
      description:
        "Escribe solo información pública que falte en la web. El asistente la traduce al responder. Evita copiar precios, horarios y políticas. Puedes dejar esta sección vacía.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "chatTopic",
          fields: [
            defineField({
              name: "topic",
              type: "string",
              title: "Tema o pregunta en inglés",
              validation: (rule) => rule.required().max(160),
            }),
            defineField({
              name: "answer",
              type: "text",
              rows: 5,
              title: "Respuesta en inglés",
              validation: (rule) => rule.required().max(2000),
            }),
          ],
          preview: { select: { title: "topic", subtitle: "answer" } },
        }),
      ],
    }),
  ],
  preview: {
    prepare: () => ({
      title: "Conocimiento del chat",
      subtitle: "Información adicional en inglés",
    }),
  },
});
