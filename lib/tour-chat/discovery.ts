import type { ChatKnowledgeTour } from "@/lib/sanity/queries/chatKnowledge";
import type { NavCategory } from "@/lib/sanityCategories";
import type { TourChatMessage, TourSearch } from "./types";

export type Discovery = {
  intent?: string;
  pets?: string;
  zone?: string;
  category?: string;
  reject?: number[];
  avoid?: string[];
  avoidedActivities?: string[];
  rejectLast?: string;
  language: string;
  tours: number[];
};

const copy = {
  English: [
    "What kind of tour interests you?",
    "Where are you staying or leaving from?",
    "I don’t have another match there. Want to try a different type of tour?",
  ],
  Spanish: [
    "¿Qué tipo de tour te interesa?",
    "¿Dónde te hospedas o desde dónde quieres salir?",
    "No encuentro más opciones que encajen en esa zona. ¿Te interesa otro tipo de tour?",
  ],
  French: [
    "Quel type d’excursion vous intéresse ?",
    "Où séjournez-vous ou d’où souhaitez-vous partir ?",
    "Je ne trouve pas d’autre option dans cette zone. Un autre type d’excursion vous intéresse ?",
  ],
  Portuguese: [
    "Que tipo de passeio você prefere?",
    "Onde você está hospedado ou de onde quer sair?",
    "Não encontrei outras opções nessa região. Quer tentar outro tipo de passeio?",
  ],
};

// Use the slug for matching so a Spanish choice on an English page keeps its meaning.
const labels: Record<string, string[]> = {
  "water-tours": ["Water tours", "Acuáticos", "En mer", "Aquáticos"],
  "land-tours": ["Land tours", "Terrestres", "Sur terre", "Terrestres"],
  "combo-tours": ["Combo tours", "Combinados", "Combinés", "Combinados"],
  "private-tours": ["Private tours", "Privados", "Privés", "Privativos"],
  "golf-tours": ["Golf tours", "Golf", "Golf", "Golfe"],
  "multidays-tours": [
    "Multi-day tours",
    "Varios días",
    "Plusieurs jours",
    "Vários dias",
  ],
  packages: ["Packages", "Paquetes", "Forfaits", "Pacotes"],
};

function normalized(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[¿?¡!.]+/g, "")
    .trim();
}

export function locations(tours: ChatKnowledgeTour[]) {
  return [
    ...new Set(
      tours.map((t) => t.departure).filter((name): name is string => !!name),
    ),
  ];
}

// Compare plain activity names against the catalogue, never model-supplied patterns.
function activities(values: string[] | undefined) {
  if (!Array.isArray(values)) return [];
  return [
    ...new Set(
      values
        .slice(0, 12)
        .filter((item) => typeof item === "string")
        .map((item) =>
          normalized(item)
            .replace(/monkeyland|monkeys?/g, "monkey")
            .replace(/buggies/g, "buggy")
            .replace(/ziplines?/g, "zipline"),
        )
        .filter((item) => item.length >= 3 && item.length <= 35),
    ),
  ];
}

export function conflictsWithInterests(text: string, search: TourSearch) {
  if (!search.avoidedActivities.length) return false;
  const value = normalized(text)
    .replace(/buggies|buggys|boogies/g, "buggy")
    .replace(/\b(monos?|singes?|macacos?)\b/g, "monkey")
    .replace(/tirolesas?|tyroliennes?|zip[- ]lines?/g, "zipline");
  return search.avoidedActivities.some((term) => value.includes(term));
}

export function readSearch(
  raw: TourSearch | undefined,
  tours: ChatKnowledgeTour[],
  categories: NavCategory[],
): TourSearch {
  const ids = categories.map((c) => c.slug);
  return {
    zone: locations(tours).find((z) => z === raw?.zone),
    withPets: raw?.withPets === true,
    category: ids.find((id) => id === raw?.category),
    excluded: tours
      .filter(
        (t) => Array.isArray(raw?.excluded) && raw.excluded.includes(t.slug),
      )
      .map((t) => t.slug),
    excludedCategories: ids.filter(
      (id) =>
        Array.isArray(raw?.excludedCategories) &&
        raw.excludedCategories.includes(id),
    ),
    avoidedActivities: activities(raw?.avoidedActivities),
    language:
      typeof raw?.language === "string" ? raw.language.slice(0, 60) : "",
  };
}

export function shownTours(
  messages: TourChatMessage[],
  tours: ChatKnowledgeTour[],
) {
  const groups = messages
    .filter((m) => m.role === "assistant")
    .map((m) =>
      [...m.content.matchAll(/\/excursions\/([a-z0-9-]+)/gi)]
        .map((match) => tours.findIndex((t) => t.slug === match[1]))
        .filter((i) => i >= 0),
    )
    .filter((group) => group.length);
  return { shown: [...new Set(groups.flat())], last: groups.at(-1) ?? [] };
}

export function planDiscovery(
  tours: ChatKnowledgeTour[],
  categories: NavCategory[],
  previous: TourSearch,
  selection: Discovery,
  question: string,
  seen: ReturnType<typeof shownTours>,
) {
  const zones = locations(tours);
  const q = normalized(question);
  const exactZone = zones.find(
    (z) =>
      z.split(" / ").some((name) => normalized(name) === q) ||
      normalized(z) === q,
  );
  const exactCategory = categories.find((c) =>
    [c.title, ...(labels[c.slug] ?? [])].some(
      (label) => label && normalized(label) === q,
    ),
  );
  const newPetSearch = selection.pets === "any";
  const intent = exactCategory || exactZone || newPetSearch ? "explore" : selection.intent;
  const exploring = intent === "explore" || intent === "more";
  const zone =
    exactZone ??
    zones.find((z) => normalized(z) === normalized(selection.zone ?? "")) ??
    (selection.zone === "clear" ? undefined : previous.zone);
  const category =
    exactCategory?.slug ??
    (newPetSearch || intent === "types" || selection.category === "clear"
      ? undefined
      : (categories.find((c) => c.slug === selection.category)?.slug ??
        previous.category));
  const excluded = new Set(previous.excluded);
  const excludedCategories = new Set(previous.excludedCategories);
  if (selection.rejectLast === "yes") {
    for (const index of seen.last) excluded.add(tours[index].slug);
  }
  for (const index of selection.reject ?? []) {
    if (Number.isInteger(index) && tours[index])
      excluded.add(tours[index].slug);
  }
  for (const slug of selection.avoid ?? []) {
    if (categories.some((c) => c.slug === slug)) excludedCategories.add(slug);
  }
  if (
    category &&
    (exactCategory ||
      (selection.category === category && !selection.avoid?.includes(category)))
  ) {
    excludedCategories.delete(category);
  }
  const search: TourSearch = {
    zone,
    withPets: newPetSearch || selection.pets === "yes" ||
      (selection.pets !== "no" && previous.withPets === true),
    category:
      category && !excludedCategories.has(category) ? category : undefined,
    excluded: [...excluded],
    excludedCategories: [...excludedCategories],
    avoidedActivities: activities([
      ...previous.avoidedActivities,
      ...(selection.avoidedActivities ?? []),
    ]),
    language: selection.language || previous.language,
  };
  const eligible = (t: ChatKnowledgeTour) =>
    (!zone || t.departure === zone) &&
    (!exploring || !search.withPets || t.petsWelcome) &&
    !excluded.has(t.slug) &&
    !t.categories.some((c) => excludedCategories.has(c)) &&
    !conflictsWithInterests(t.slug + " " + t.title, search);
  const candidates = tours.filter(
    (t, i) => eligible(t) && !(exploring && seen.shown.includes(i)),
  );
  const available = categories.filter((c) =>
    candidates.some((t) => t.categories.includes(c.slug)),
  );
  const language = Object.keys(copy).find((key) =>
    search.language.toLowerCase().includes(key.toLowerCase()),
  ) as keyof typeof copy | undefined;
  const index = language ? Object.keys(copy).indexOf(language) : 0;
  const categoryNames = available
    .map((c) => labels[c.slug]?.[index] || c.title)
    .filter(Boolean);
  const indices = newPetSearch ? tours.map((_, i) => i) : selection.tours;
  const picks = [...new Set(indices)]
    .filter((i) => {
      const t = tours[i];
      if (!Number.isInteger(i) || !t || !eligible(t)) return false;
      if (!exploring) return intent !== "other";
      return (
        (!search.category || t.categories.includes(search.category)) &&
        !seen.shown.includes(i)
      );
    })
    .slice(0, 3);

  let menu: { reply: string; quickReplies: string[] } | undefined;
  const kind =
    intent === "types"
      ? "types"
      : exploring && !zone
        ? "location"
        : exploring && !picks.length && !search.withPets
          ? "alternatives"
          : undefined;
  const choices = kind === "location" ? zones : categoryNames;
  if (kind && language && choices.length) {
    menu = {
      reply: copy[language][kind === "types" ? 0 : kind === "location" ? 1 : 2],
      quickReplies: choices.slice(0, 8),
    };
  }
  return { search, picks, menu, kind, choices, exploring };
}
