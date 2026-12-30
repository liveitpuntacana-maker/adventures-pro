// Only stream the conversational part. The model can split the marker between chunks.
export function visibleDeltas(emit: (delta: string) => void) {
  let stopped = false;
  return (delta: string) => {
    if (stopped) return;
    const start = delta.indexOf("<");
    stopped = start >= 0;
    const text = stopped ? delta.slice(0, start) : delta;
    if (text) emit(text);
  };
}

// Suggestions are optional UI data. Never include them in history or the transcript.
export function parseQuickReplies(raw: string, menu = false) {
  const [text, options] = raw.split(/<choices>/i, 2);
  const reply = text.trim();
  if (
    !options ||
    !/<\/choices>\s*$/i.test(options) ||
    !/[?？؟][^\p{L}\p{N}]*$/u.test(reply)
  )
    return { reply };

  const quickReplies = options
    .trim()
    .replace(/<\/choices>$/i, "")
    .split("|")
    .map((label) => label.trim());
  const unique = new Set(quickReplies.map((label) => label.toLowerCase()));
  if (
    quickReplies.length < 2 ||
    quickReplies.length > (menu ? 8 : 3) ||
    unique.size !== quickReplies.length ||
    quickReplies.some(
      (label) =>
        !label ||
        label.length > 60 ||
        /[\n\r<>[\]*@/\\]|https?:|www\./i.test(label),
    )
  )
    return { reply };
  return { reply, quickReplies };
}

function words(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// Match only an unambiguous name from this answer's catalogue records.
// A generic preference ("Golf", "Beach") still sends a conversational reply.
export function tourChoiceLinks(
  labels: string[] | undefined,
  products: { title: string; url: string }[],
  reply: string,
) {
  if (!labels?.length || !products?.length) return;
  const offered = products.filter(p =>
    /^\/(?:en|es|fr-ca)\/excursions\/[a-z0-9-]+$/.test(p.url) &&
    reply.includes(`${p.url})`),
  );
  return labels.map(label => {
    const name = words(label)
      .replace(/^(?:(?:yo )?(?:prefiero|elijo|me quedo con)|i (?:prefer|choose|pick)|je (?:prefere|choisis)|(?:eu )?prefiro) /, "")
      .replace(/^(?:el|la|le|les|the|o|a) /, "");
    if (name.length < 3 || /^(?:golf|beach|buggy|buggies|snorkel|catamaran|tour|private|punta cana|puerto plata)$/.test(name)) return null;
    const matches = offered.filter(product =>
      [product.title, product.url.split("/").pop()!].some(text => (" " + words(text) + " ").includes(" " + name + " ")),
    );
    return matches.length === 1 ? matches[0].url : null;
  });
}
