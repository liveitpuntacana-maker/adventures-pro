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
