import { defineQuery } from "next-sanity";
import { client } from "@/sanity/lib/client";
import { SANITY_TAGS, REVALIDATE, sanityCache } from "@/lib/sanityCache";
import { routing, type AppLocale } from "@/i18n/routing";
import { cancellationPolicyPlainText } from "@/lib/content/cancellationPolicy";
import { faqAnswerText, getFaqs } from "@/lib/content/faqs";
import { navCategoriesQuery, type NavCategory } from "@/lib/sanityCategories";

export type ChatKnowledgeTour = {
  title: string;
  slug: string;
  priceFrom: number | null;
  priceTag: string | null;
  currency: string;
  category: string | null;
  categories: string[];
  departure: string | null;
  petsWelcome: boolean;
};

export type ChatKnowledgeFaq = {
  question: string;
  answer: string;
};

export type ChatKnowledge = {
  locale: AppLocale;
  tours: ChatKnowledgeTour[];
  categories: NavCategory[];
  faqs: ChatKnowledgeFaq[];
  supplements: ChatKnowledgeFaq[];
  office: string;
  contactHours: string;
  policies: {
    cancellation: string;
    pickup: string;
  };
  /** Public path prefix for tour detail links (production routes). */
  tourPathPrefix: "/excursions";
  transfersPath: "/transfers";
};

/**
 * Compact catalogue for routing. Details are fetched only for selected tours.
 */
export const CHAT_TOURS_QUERY = defineQuery(/* groq */ `
  *[_type == "tour" && defined(slug.current)]
  | order(
      coalesce(pricing[0].price, mainTour->pricing[0].price, 999999) asc
    ){
    "title": coalesce(
      select($locale == "fr-ca" => title.frCA, title[$locale]),
      title.en,
      title.es,
      title.frCA
    ),
    "slug": slug.current,
    "priceFrom": coalesce(pricing[price > 0][0].price, mainTour->pricing[price > 0][0].price),
    "priceTag": coalesce(priceTag, mainTour->priceTag),
    "currency": coalesce(currency, mainTour->currency, "USD"),
    "departure": coalesce(destination->title.en, mainTour->destination->title.en),
    "petNotes": select(goodToKnow.en match "pet" || goodToKnow.es match "mascotas"
      => [goodToKnow.en, goodToKnow.es]),
    "categories": array::compact([category->slug.current, ...categories[]->slug.current]),
    "category": coalesce(
      select(
        isCombo == true => mainTour->category->slug.current,
        category->slug.current
      ),
      coalesce(comboDays, comboItems)[0].tour->category->slug.current
    )
  }
`);

/**
 * Official company FAQs / policies (same content as /faqs + /cancellation-policy).
 * Not stored as Sanity documents today — kept here so the model stays conversion-focused
 * without pulling blog or long CMS blobs.
 */
function officialFaqs(locale: AppLocale): ChatKnowledgeFaq[] {
  return getFaqs(locale).map((faq) => ({
    question: faq.question,
    answer: faqAnswerText(faq, locale),
  }));
}

// The same source as the visitor-facing FAQs. Keep office and pickup facts
// available even on the fast path, where we skip model-based FAQ selection.
const essentials = officialFaqs("en");

function normalizeLocale(locale: string): AppLocale {
  return routing.locales.includes(locale as AppLocale)
    ? (locale as AppLocale)
    : routing.defaultLocale;
}

type RawChatTour = {
  title?: string | null;
  slug?: string | null;
  priceFrom?: number | null;
  priceTag?: string | null;
  currency?: string | null;
  category?: string | null;
  categories?: string[] | null;
  departure?: string | null;
  petNotes?: (string | null)[] | null;
};

// A new singleton, separate from the retired multilingual document. No
// fallback to the old copy when the editors haven't published any topics.
const SUPPLEMENTS_QUERY = defineQuery(/* groq */ `
  *[_id == "chatKnowledgeEnglish" && _type == "chatKnowledgeEnglish"][0]
    .entries[defined(topic) && defined(answer)]{"question":topic, answer}
`);

export async function getChatKnowledge(locale: string): Promise<ChatKnowledge> {
  const activeLocale = normalizeLocale(locale);

  const [rawTours, extra, categories] = await Promise.all([
    client.fetch<RawChatTour[]>(
      CHAT_TOURS_QUERY,
      { locale: activeLocale },
      sanityCache([SANITY_TAGS.tour, SANITY_TAGS.category, SANITY_TAGS.destination], REVALIDATE.tourDetail),
    ),
    client
      .fetch<ChatKnowledgeFaq[] | null>(
        SUPPLEMENTS_QUERY,
        {},
        sanityCache([SANITY_TAGS.chatKnowledgeEnglish]),
      )
      .catch(() => null),
    // Share the cached navigation query, including categories added in Studio.
    client.fetch<NavCategory[]>(navCategoriesQuery, { locale: activeLocale },
      sanityCache([SANITY_TAGS.category])).catch(() => []),
  ]);

  const tours: ChatKnowledgeTour[] = (rawTours ?? [])
    .filter((tour): tour is RawChatTour & { title: string; slug: string } =>
      Boolean(tour?.title?.trim() && tour?.slug?.trim()),
    )
    .map((tour) => ({
      title: tour.title.trim(),
      slug: tour.slug.replace(/^\/+|\/+$/g, ""),
      priceFrom:
        typeof tour.priceFrom === "number" && Number.isFinite(tour.priceFrom)
          ? tour.priceFrom
          : null,
      priceTag: tour.priceTag?.trim() || null,
      currency: (tour.currency || "USD").trim() || "USD",
      category: tour.category?.trim() || null,
      categories: [...new Set([...(tour.categories ?? []), ...(tour.category ? [tour.category] : [])])],
      departure: tour.departure?.trim() || null,
      // Only an affirmative line in the published notes counts as evidence.
      petsWelcome: (tour.petNotes ?? []).some(note =>
        note?.split(/\r?\n/).some(line =>
          /^[\s🐾•*-]*(?:pet[- ]friendly|apto para mascotas|se admiten mascotas)[.! ]*$/iu.test(line),
        ),
      ),
    }));

  return {
    locale: activeLocale,
    tours,
    categories,
    faqs: officialFaqs(activeLocale),
    supplements: (extra ?? []).filter(item => item?.question?.trim() && item?.answer?.trim()),
    office: essentials.find(faq => /visit your office/i.test(faq.question))?.answer ?? "",
    contactHours: essentials.find(faq => /reach the team/i.test(faq.question))?.answer ?? "",
    policies: {
      cancellation: cancellationPolicyPlainText(activeLocale),
      pickup: essentials.filter(faq => /exact pickup time|driver wait/i.test(faq.question))
        .map(faq => faq.answer).join(" "),
    },
    tourPathPrefix: "/excursions",
    transfersPath: "/transfers",
  };
}

// Re-exported so existing imports keep working; the definitions live in a module
// that does not pull the Sanity client into browser bundles.
export { tourPublicPath, transfersPublicPath } from "@/lib/tour-chat/paths";
