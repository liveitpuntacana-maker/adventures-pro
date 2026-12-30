import type { ChatKnowledgeTour } from "@/lib/sanity/queries/chatKnowledge";
import type { AppLocale } from "@/i18n/routing";
import { tourPublicPath } from "./paths";

function plain(text: string) {
  return (
    " " +
    text
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim() +
    " "
  );
}

// Keep negatives, conditions and FAQ answers attached to the matched text.
function passages(key: string, text: string) {
  const chunks =
    key === "faq" ? text.split(/\n+(?=\s*Q:)/i) : text.split(/\n\s*\n/);
  return chunks.map((s) => s.trim()).filter(Boolean);
}

const size = (value: unknown) => Buffer.byteLength(JSON.stringify(value));

// Budget the text sent to the provider, not the number of searchable tours.
// Keep every candidate's identity, then share space across the relevant facts.
export function catalogEvidence(
  tours: ChatKnowledgeTour[],
  locale: AppLocale,
  terms: string[],
  fields: string[],
  availableBytes: number,
) {
  const queries = [...new Set(terms.map(plain).filter((q) => q.length > 3))];
  const matches = (text: string) => {
    const value = plain(text);
    return queries.filter((q) => value.includes(q));
  };
  const frequency = new Map<string, number>();
  const rows = tours.map((t) => {
    const product = {
      title: t.title,
      url: tourPublicPath(locale, t.slug),
      destination: t.departure,
      currency: t.currency,
      priceFrom: t.priceFrom,
      priceTag: t.priceTag || undefined,
      ages: t.details.ages,
      duration: t.details.duration,
    };
    const name = matches(t.title + " " + t.slug);
    const found = new Set(name);
    const excerpts: { field: string; text: string; hits: string[] }[] = [];
    for (const [field, value] of Object.entries(t.details)) {
      if (!value) continue;
      if (typeof value !== "string") {
        for (const q of matches(JSON.stringify(value))) found.add(q);
        continue;
      }
      for (const text of passages(field, value)) {
        const hits = matches(text);
        if (!hits.length) continue;
        for (const q of hits) found.add(q);
        excerpts.push({ field, text, hits });
      }
    }
    for (const q of found) frequency.set(q, (frequency.get(q) ?? 0) + 1);
    return { product, details: t.details, found, name, excerpts };
  });
  // A rare term in a safety note should outrank generic words in many titles.
  const weight = (hits: string[]) =>
    hits.reduce(
      (sum, q) => sum + Math.log(1 + tours.length / (frequency.get(q) ?? 1)),
      0,
    );
  const ranked = rows
    .map((row) => ({
      ...row,
      score: weight([...row.found]) + weight(row.name),
    }))
    .sort((a, b) => b.score - a.score);
  const full = ranked.map((r) => ({ ...r.product, ...r.details }));
  const target = Math.min(availableBytes, 24000);
  if (size(full) <= target) return full;

  // Include the requested structured columns for the entire comparison first.
  const products = ranked.map(({ product, details }) => ({
    ...product,
    ...Object.fromEntries(
      Object.entries(details).filter(
        ([key, value]) =>
          value != null &&
          fields.includes(key) &&
          ["starts", "days", "prices"].includes(key),
      ),
    ),
    excerpts: [] as string[],
  }));
  let remaining =
    Math.min(availableBytes, Math.max(target, size(products) + 10000)) -
    size(products);
  const queues = ranked.map(({ excerpts, details, score }) => {
    const highlighted = excerpts
      .filter((e) => !["ages", "duration"].includes(e.field))
      .sort((a, b) => weight(b.hits) - weight(a.hits))
      .map((e) => e.field + ": " + e.text);
    // Avoid sending unrelated paragraphs when a precise term appears in only
    // a few records, or the question only needs structured columns.
    if (queries.length && !score && frequency.size) return [];
    if (
      fields.length &&
      fields.every((f) => ["prices", "starts", "days"].includes(f))
    )
      return highlighted.filter((line) => line.startsWith("notes:"));
    for (const [key, value] of Object.entries(details)) {
      if (!value || ["ages", "duration"].includes(key)) continue;
      if (fields.includes(key) && ["starts", "days", "prices"].includes(key))
        continue;
      if (!fields.includes(key) && key !== "notes" && key !== "description")
        continue;

      const lines =
        typeof value === "string"
          ? passages(key, value)
          : [JSON.stringify(value)];
      for (const line of lines) highlighted.push(key + ": " + line);
    }
    return [...new Set(highlighted)];
  });
  // Round robin prevents one long itinerary from crowding out other tours.
  for (
    let depth = 0;
    remaining > 0 && queues.some((q) => depth < q.length);
    depth++
  ) {
    queues.forEach((queue, i) => {
      const line = queue[depth];
      if (!line) return;
      const bytes = size(line) + 1;
      if (bytes > remaining) return;
      products[i].excerpts.push(line);
      remaining -= bytes;
    });
  }
  return products;
}
