import type { StructureResolver } from "sanity/structure";

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.listItem()
        .title("Tours")
        .schemaType("tour")
        .child(
          S.documentTypeList("tour")
            .title("Tours")
            .filter('_type == "tour" && slug.current != "water-tours"'),
        ),
      S.documentTypeListItem("category").title("Categories"),
      S.listItem()
        .title("Conocimiento del chat")
        .id("chatKnowledgeEnglish")
        .child(
          S.document()
            .schemaType("chatKnowledgeEnglish")
            .documentId("chatKnowledgeEnglish"),
        ),
      ...S.documentTypeListItems().filter(
        (item) => !["tour", "category", "chatKnowledgeBase", "chatKnowledgeEnglish"].includes(item.getId() ?? ""),
      ),
    ]);
