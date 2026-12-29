import { defineArrayMember, defineField, defineType } from "sanity";

export const chatKnowledgeEnglishType = defineType({
  name: "chatKnowledgeEnglish",
  title: "Conocimiento del chat",
  type: "document",
  fields: [
    defineField({
      name: "entries",
      title: "Información del chat",
      description:
        "Añade un título y el contenido en inglés. El asistente lo traduce al idioma del visitante.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "chatTopic",
          fields: [
            defineField({
              name: "topic",
              type: "string",
              title: "Título",
              validation: (rule) => rule.required().max(160),
            }),
            defineField({
              name: "answer",
              type: "text",
              rows: 5,
              title: "Contenido",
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
      subtitle: "Contenido en inglés",
    }),
  },
});
