import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Domains the assistant is allowed to send a visitor to. */
const ALLOWED_HOSTS = [
  "www.adventuresfinder.com",
  "adventuresfinder.com",
  "www.afdmctravel.com",
  "afdmctravel.com",
  "api.whatsapp.com",
  "wa.me",
];

/**
 * Only our own pages and WhatsApp.
 *
 * The href comes from the model, and the model reads whatever the visitor
 * typed. Anyone who talks it into emitting a link would otherwise get a
 * clickable link to their site, rendered on our domain, under our branding —
 * a phishing page with our reputation behind it. An allowlist is the only
 * version of this check that cannot be talked around.
 *
 * Two shapes that look internal but are not: "//evil.com", which browsers read
 * as a full URL, and "/\evil.com", which some normalise the same way.
 */
function isSafeHref(href: string): boolean {
  const value = href.trim();

  if (/\s/.test(value)) return false;
  if (value.startsWith("//") || value.startsWith("/\\")) return false;
  if (value.startsWith("/")) return true;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    return ALLOWED_HOSTS.includes(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

type TourLinkProps = {
  href: string;
  label: string;
  onLinkClick?: (destinationUrl: string) => void;
};

export function TourLink({ href, label, onLinkClick }: TourLinkProps) {
  // A rejected link becomes plain text: a dead "#" would still look clickable
  // and tell the visitor to try it.
  if (!isSafeHref(href)) return <>{label}</>;

  const safeHref = href.trim();
  const external = safeHref.startsWith("http");
  const isTour = /\/excursions\/[^/?#]+/.test(safeHref);
  return (
    <Link
      href={safeHref}
      prefetch={false}
      data-chat-option={isTour ? "tour" : undefined}
      className={
        isTour
          ? "group my-1.5 flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2 text-left font-bold leading-snug text-slate-800 transition-colors hover:border-orange-500 hover:bg-orange-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          : "font-bold text-orange-600 underline underline-offset-2 hover:text-orange-700"
      }
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onClick={() => onLinkClick?.(safeHref)}
    >
      <span className="min-w-0 break-words">{label}</span>
      {isTour && (
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-orange-600 text-white group-hover:bg-orange-700">
          <ArrowRight aria-hidden="true" size={16} strokeWidth={2.5} />
        </span>
      )}
    </Link>
  );
}

type RenderOptions = {
  onLinkClick?: (destinationUrl: string) => void;
};

// Keep a link or formatting token being streamed out of the visible text until
// the line is complete. Ordinary prose can still appear as each chunk arrives.
export function streamingPreview(content: string): string {
  // Wait for the server to validate airport links before making them clickable.
  const transfers = content.search(/\/transfers\b/i);
  if (transfers >= 0) content = content.slice(0, content.lastIndexOf("\n", transfers) + 1);
  const start = content.lastIndexOf("\n") + 1;
  const line = content.slice(start);
  const marker = line.search(/[[\]*/]|https?:|^\s*(?:[-•]|\d+[.)])/);
  const visible = marker < 0 ? content : content.slice(0, start + marker);
  // A title and its destination sometimes arrive on separate lines.
  return visible.replace(/(?:^|\n)[^\n]*\]\s*$/, "").trimEnd();
}

function renderText(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    i % 2 ? (
      <strong key={i} className="font-bold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}

function fallbackLabel(href: string): string {
  const path = href.split(/[?#]/)[0];
  if (/^https?:\/\/(?:wa\.me|api\.whatsapp\.com)\//i.test(path))
    return "WhatsApp";
  const slug = path.replace(/\/+$/, "").split("/").pop() ?? "";
  return slug && !slug.includes(".")
    ? slug.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "Adventures Finder";
}

// Parse links BEFORE emphasis. The model can bold just the title, the whole
// link or the link with a trailing colon. Each tour gets its own row.
export function renderAssistantMarkdown(
  content: string,
  options?: RenderOptions,
): ReactNode {
  const links =
    /\[([^\]\n]+)\](?:\*\*)?\s*\(\s*([^\s)]+)\s*\)|(?:https?:\/\/|\/(?:en|es|fr-ca)\/)[^\s)*\]]+/gi;
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of content.matchAll(links)) {
    const [token, title, destination] = match;
    const href = destination ?? token.replace(/[.,:;!?]+$/, "");
    const name = title?.replace(/\*\*/g, "").trim();
    const label =
      name && !/^(https?:\/\/|\/)/i.test(name) ? name : fallbackLabel(href);
    const tour = /\/excursions\/[^/?#]+/.test(href);
    let before = content.slice(cursor, match.index);
    cursor = match.index + (destination ? token.length : href.length);
    const after = content.slice(cursor);
    if (before.endsWith("**")) {
      before = before.slice(0, -2);
      if (after.startsWith(":**")) cursor += 3;
      else if (after.startsWith("**")) cursor += 2;
    }
    if (tour) {
      before = before
        .replace(/(^|\n)[ \t]*(?:[*•-]|\d+[.)])?[ \t]*$/, "")
        .trimEnd();
      cursor +=
        content.slice(cursor).match(/^[ \t]*[:：]?\s*/)?.[0].length ?? 0;
    }
    if (before) nodes.push(<span key={match.index}>{renderText(before)}</span>);
    nodes.push(
      <TourLink
        key={`link-${match.index}`}
        label={label}
        href={href}
        onLinkClick={options?.onLinkClick}
      />,
    );
  }
  nodes.push(<span key="end">{renderText(content.slice(cursor))}</span>);
  return nodes;
}

/** True when a reply looks cut mid-markdown (unclosed tour link). */
export function looksTruncatedMarkdown(content: string): boolean {
  const openBrackets = (content.match(/\[/g) ?? []).length;
  const closeBrackets = (content.match(/\]/g) ?? []).length;
  const openParensLinks = (content.match(/\]\(/g) ?? []).length;
  const closeParens = (content.match(/\)/g) ?? []).length;
  if (openBrackets !== closeBrackets) return true;
  if (openParensLinks > closeParens) return true;
  if (/\*\*\[[^\]]*$/.test(content)) return true;
  if (/\[[^\]]*$/.test(content)) return true;
  if (/\]\([^)]*$/.test(content)) return true;
  return false;
}
