"use client";

import { CornerUpLeft, MessageCircle, Send, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createChatSession } from "./chatSession";
import { usePathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  looksTruncatedMarkdown,
  renderAssistantMarkdown,
  streamingPreview,
  TourLink,
} from "@/components/chat/renderAssistantMarkdown";
import { getAnalyticsDevice, trackGAEvent } from "@/lib/utils/analytics";
import { whatsAppUrl } from "@/lib/tour-chat/systemPrompt";
import { isTestChat } from "@/lib/tour-chat/testMode";
import type { TourChatMessage, TourChatResponse, TourSearch } from "@/lib/tour-chat/types";

const CLIENT_TIMEOUT_MS = 28_000;
const TEASER_DELAY_MS = 20_000;
const TEASER_VISIBLE_MS = 9_000;
const TEASER_SEEN_KEY = "af-chat-teaser-seen";

/**
 * The tip bubble shows once per tab session. It used to come back every time
 * the chat was closed, and on a phone it sat over the Search button.
 */
function teaserAlreadySeen(): boolean {
  try {
    return window.sessionStorage.getItem(TEASER_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markTeaserSeen(): void {
  try {
    window.sessionStorage.setItem(TEASER_SEEN_KEY, "1");
  } catch {
    /* Storage disabled: teaserDismissed in state still stops it for this page view. */
  }
}

type SiteWideAIChatProps = {
  locale: AppLocale;
};

type UiCopy = {
  launcher: string;
  title: string;
  subtitle: string;
  placeholder: string;
  send: string;
  thinking: string;
  welcome: string;
  whatsappCta: string;
  whatsappHint: string;
  close: string;
  teaser: string;
  teaserGeneral: string;
  dismissTeaser: string;
  /** {name} is replaced with what the visitor just typed. */
  leadAskName: string;
  leadAskEmail: string;
  leadEmailRetry: string;
  leadEmailGiveUp: string;
  namePlaceholder: string;
  emailPlaceholder: string;
  /** {name} is replaced with the text the visitor typed as their name. */
  leadConfirmName: string;
  leadConfirmYes: string;
  leadConfirmRetype: string;
  leadAskNameAgain: string;
  /** Closes the name/email intro without repeating the self-introduction already given. */
  leadReadyToHelp: string;
};

function copyForLocale(locale: AppLocale): UiCopy {
  switch (locale) {
    case "es":
      return {
        launcher: "Pregúntame",
        title: "Asistente de Reservas",
        subtitle: "Catálogo, precios y reservas",
        placeholder: "Escribe tu pregunta…",
        send: "Enviar",
        thinking: "Pensando…",
        welcome:
          "¡Hola! Soy el Asistente de Reservas de Adventures Finder. ¿Buscas un tour, un traslado o ayuda para reservar?",
        whatsappCta: "Continuar por WhatsApp",
        whatsappHint:
          "Nuestro equipo te responde por WhatsApp al +1 849 570 0202.",
        close: "Cerrar chat",
        teaser: "👋 ¿Dudas sobre este tour? ¡Pregúntame!",
        teaserGeneral: "👋 ¿Buscas el tour perfecto? ¡Pregúntame!",
        dismissTeaser: "Cerrar sugerencia",
        leadAskName:
          "¡Hola! Soy el Asistente de Reservas de Adventures Finder 👋 Antes de empezar, ¿cómo te llamas?",
        leadAskEmail: "¡Gracias, {name}! ¿Y tu correo, por si la conversación se corta?",
        leadEmailRetry: "Ese correo no parece válido. ¿Lo escribes de nuevo?",
        leadEmailGiveUp: "Sin problema, sigamos sin correo. ¿En qué te ayudo?",
        namePlaceholder: "Tu nombre",
        emailPlaceholder: "Tu correo",
        leadConfirmName: "¿\"{name}\" es tu nombre, o prefieres escribirlo de nuevo?",
        leadConfirmYes: "Sí, es mi nombre",
        leadConfirmRetype: "Escribirlo de nuevo",
        leadAskNameAgain: "Claro, adelante.",
        leadReadyToHelp: "¡Genial, gracias! ¿Buscas un tour, un traslado o ayuda para reservar?",
      };
    case "fr-ca":
      return {
        launcher: "Posez-moi une question",
        title: "Assistant de Réservation",
        subtitle: "Catalogue, prix et réservations",
        placeholder: "Écrivez votre question…",
        send: "Envoyer",
        thinking: "Réflexion…",
        welcome:
          "Bonjour! Je suis l'Assistant de Réservation d'Adventures Finder. Excursion, transfert ou réservation? Comment puis-je vous aider?",
        whatsappCta: "Continuer sur WhatsApp",
        whatsappHint:
          "Notre équipe vous répond sur WhatsApp au +1 849 570 0202.",
        close: "Fermer le chat",
        teaser: "👋 Des questions sur cette excursion? Demandez-moi!",
        teaserGeneral: "👋 Besoin d'aide pour choisir? Demandez-moi!",
        dismissTeaser: "Fermer la suggestion",
        leadAskName:
          "Bonjour! Je suis l'Assistant de Réservation d'Adventures Finder 👋 Avant de commencer, quel est votre nom?",
        leadAskEmail: "Merci, {name}! Et votre courriel, au cas où la conversation serait interrompue?",
        leadEmailRetry: "Ce courriel ne semble pas valide. Pouvez-vous le réécrire?",
        leadEmailGiveUp: "Pas de problème, continuons sans courriel. Comment puis-je vous aider?",
        namePlaceholder: "Votre nom",
        emailPlaceholder: "Votre courriel",
        leadConfirmName: "« {name} » est-il votre nom, ou préférez-vous le réécrire?",
        leadConfirmYes: "Oui, c'est mon nom",
        leadConfirmRetype: "Le réécrire",
        leadAskNameAgain: "Bien sûr, allez-y.",
        leadReadyToHelp: "Parfait, merci! Excursion, transfert ou réservation? Comment puis-je vous aider?",
      };
    case "en":
    default:
      return {
        launcher: "Ask me",
        title: "Booking Assistant",
        subtitle: "Catalog, prices & bookings",
        placeholder: "Type your question…",
        send: "Send",
        thinking: "Thinking…",
        welcome:
          "Hi! I'm the Adventures Finder Booking Assistant. Looking for a tour, a transfer, or help booking?",
        whatsappCta: "Continue on WhatsApp",
        whatsappHint: "Our team will reply on WhatsApp at +1 849 570 0202.",
        close: "Close chat",
        teaser: "👋 Questions about this tour? Ask me!",
        teaserGeneral: "👋 Looking for the perfect tour? Ask me!",
        dismissTeaser: "Dismiss tip",
        leadAskName:
          "Hi! I'm the Adventures Finder Booking Assistant 👋 Before we start, what's your name?",
        leadAskEmail: "Thanks, {name}! And your email, in case we get disconnected?",
        leadEmailRetry: "That email doesn't look right. Mind typing it again?",
        leadEmailGiveUp: "No problem, let's continue without it. How can I help?",
        namePlaceholder: "Your name",
        leadConfirmName: "Is \"{name}\" your name, or would you rather type it again?",
        leadConfirmYes: "Yes, that's my name",
        leadConfirmRetype: "Type it again",
        leadAskNameAgain: "Sure, go ahead.",
        leadReadyToHelp: "Great, thanks! Looking for a tour, a transfer, or help booking?",
        emailPlaceholder: "Your email",
      };
  }
}

function pageTourSlugFromPath(pathname: string): string | null {
  const match = pathname.match(/\/excursions\/(?!categoria\/|destino\/)([^/?#]+)/i);
  if (!match?.[1]) return null;
  return decodeURIComponent(match[1]).replace(/^\/+|\/+$/g, "");
}

/** Loose on purpose: this gates a lead field, not a signup form. */
function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/**
 * Catches the case a real visitor hit: typing their actual question ("quiero
 * saber los precios de saona") into the name field instead of a name. There is
 * no strict format for a name to check against, so this only flags what a
 * name essentially never is — a question, or a full sentence — rather than
 * policing short or unusual names, which would misfire constantly.
 */
function looksLikeAQuestionNotAName(value: string): boolean {
  if (value.includes("?") || value.includes("¿")) return true;
  if (value.length > 45) return true;
  // A real name is rarely more than four words (two given names, two
  // surnames); "quiero saber los precios de saona" is six.
  if (value.trim().split(/\s+/).length > 4) return true;
  return false;
}

/** After this many bad emails, being right stops mattering more than not losing the visitor. */
const MAX_EMAIL_ATTEMPTS = 2;

async function fetchSiteChat(
  payload: {
    messages: TourChatMessage[];
    search?: TourSearch;
    locale: AppLocale;
    currentPath: string;
    pageTourSlug?: string | null;
    sessionId: string;
    visitorName?: string;
    visitorEmail?: string;
  },
  signal: AbortSignal,
  onProgress: (text: string) => void,
): Promise<TourChatResponse> {
  const response = await fetch("/api/site-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
    body: JSON.stringify(payload),
    signal,
  });

  try {
    if (response.body && response.headers.get("content-type")?.includes("application/x-ndjson")) {
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "";
      let partial = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) throw new Error("Interrupted response");
        const lines = (pending + value).split("\n");
        pending = lines.pop() ?? "";
        for (const line of lines) {
          const event = JSON.parse(line);
          if (typeof event.ok === "boolean") return event as TourChatResponse;
          if (typeof event.delta === "string") {
            partial += event.delta;
            onProgress(partial);
          }
        }
      }
    }
    return (await response.json()) as TourChatResponse;
  } catch {
    return { ok: false, error: "model_failed", fallback: "whatsapp" };
  }
}

function handleRecommendationClick(destinationUrl: string) {
  trackGAEvent("click_assistant_recommendation", {
    destination_url: destinationUrl,
  });
}

function AssistantReply({ text, thinking }: { text: string; thinking?: string }) {
  const visible = thinking ? streamingPreview(text) || thinking : text;
  return renderAssistantMarkdown(visible, { onLinkClick: handleRecommendationClick });
}

export default function SiteWideAIChat({ locale }: SiteWideAIChatProps) {
  const copy = copyForLocale(locale);
  const pathname = usePathname();
  const currentPath = useMemo(() => {
    const path = pathname?.startsWith("/") ? pathname : `/${pathname || ""}`;
    // next-intl usePathname omits the locale prefix — restore it for the API/prompt.
    if (path === "/" || path === "") return `/${locale}`;
    return `/${locale}${path}`;
  }, [locale, pathname]);

  const pageTourSlug = useMemo(
    () => pageTourSlugFromPath(currentPath),
    [currentPath],
  );

  const [session] = useState(createChatSession);
  const { visit, partial } = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const {
    open, messages, leadStep, leadTurns, leadName, leadEmail, emailAttempts,
    pendingName, fallback: showWhatsAppFallback,
  } = visit;
  const isPending = !!visit.busyUntil;
  const showMenu = (visit.quickReplies?.length ?? 0) > 3;
  const [input, setInput] = useState("");
  const [showTeaser, setShowTeaser] = useState(false);
  const [teaserDismissed, setTeaserDismissed] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const waHref = whatsAppUrl(locale, pageTourSlug);
  const activeInputPlaceholder =
    leadStep === "askName"
      ? copy.namePlaceholder
      : leadStep === "askEmail"
        ? copy.emailPlaceholder
        : copy.placeholder;

  useEffect(() => {
    if (visit.id || open || teaserDismissed || teaserAlreadySeen()) return;
    const timer = window.setTimeout(() => {
      setShowTeaser(true);
      markTeaserSeen();
    }, TEASER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [visit.id, open, teaserDismissed]);

  useEffect(() => {
    if (!showTeaser) return;
    const timer = window.setTimeout(() => {
      setShowTeaser(false);
      setTeaserDismissed(true);
    }, TEASER_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [showTeaser]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, leadTurns, messages, showWhatsAppFallback, isPending, partial]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  function openChat() {
    session.update(leadStep ? { open: true } : {
      open: true,
      leadStep: "askName",
      leadTurns: [{ role: "assistant", content: copy.leadAskName }],
    });
    setShowTeaser(false);
    setTeaserDismissed(true);
    markTeaserSeen();
    trackGAEvent("open_booking_assistant", {
      locale,
      device: getAnalyticsDevice(),
      page_path: currentPath,
    });
  }

  /** Routes what's in the input box to the name/email intro or to the real assistant. */
  function handlePrimarySubmit() {
    if (leadStep === "askName" || leadStep === "askEmail") {
      handleLeadStepSubmit();
      return;
    }
    handleSend();
  }

  function advanceToEmailStep(name: string) {
    session.update({
      leadName: name, leadStep: "askEmail", pendingName: "",
      leadTurns: [...leadTurns, { role: "user", content: name },
        { role: "assistant", content: copy.leadAskEmail.replace("{name}", name) }],
    });
  }

  function handleLeadStepSubmit() {
    const text = input.trim();
    if (!text) return;
    setInput("");
    const turns: TourChatMessage[] = [...leadTurns, { role: "user", content: text }];
    if (leadStep === "askName") {
      if (looksLikeAQuestionNotAName(text)) {
        session.update({
          pendingName: text, leadStep: "confirmName",
          leadTurns: [...turns, { role: "assistant", content: copy.leadConfirmName.replace("{name}", text) }],
        });
      } else advanceToEmailStep(text);
      return;
    }

    const valid = looksLikeEmail(text);
    if (!valid && emailAttempts + 1 < MAX_EMAIL_ATTEMPTS) {
      session.update({
        emailAttempts: emailAttempts + 1,
        leadTurns: [...turns, { role: "assistant", content: copy.leadEmailRetry }],
      });
      return;
    }

    session.update({
      leadStep: "done", leadEmail: valid ? text : "",
      leadTurns: [...turns, { role: "assistant", content: valid ? copy.leadReadyToHelp : copy.leadEmailGiveUp }],
    });
    trackGAEvent("submit_chat_lead", { locale, has_name: leadName.length > 0, gave_up_on_email: !valid });
  }

  function confirmPendingName() {
    session.update({
      leadName: pendingName, pendingName: "", leadStep: "askEmail",
      leadTurns: [...leadTurns, { role: "user", content: copy.leadConfirmYes },
        { role: "assistant", content: copy.leadAskEmail.replace("{name}", pendingName) }],
    });
  }

  function retypeName() {
    session.update({
      leadStep: "askName", pendingName: "",
      leadTurns: [...leadTurns, { role: "user", content: copy.leadConfirmRetype },
        { role: "assistant", content: copy.leadAskNameAgain }],
    });
  }

  function dismissTeaser() {
    setShowTeaser(false);
    setTeaserDismissed(true);
    markTeaserSeen();
  }

  function handleWhatsAppFallbackClick() {
    trackGAEvent("click_whatsapp_fallback", {
      locale,
      page_path: currentPath,
    });
  }

  function handleSend(choice?: string) {
    const text = (choice ?? input).trim();
    if (!text || isPending || leadStep !== "done") return;

    const nextMessages: TourChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    void session.send(visit, async () => {
      session.update({
        messages: nextMessages,
        quickReplies: undefined,
        choiceLinks: undefined,
        busyUntil: Date.now() + CLIENT_TIMEOUT_MS + 2000,
        fallback: false,
      });
      if (!choice) setInput("");
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const timeoutId = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

      try {
        const result = await fetchSiteChat(
          {
            messages: nextMessages,
            search: visit.search,
            locale,
            currentPath,
            pageTourSlug,
            sessionId: visit.id,
            visitorName: leadName || undefined,
            visitorEmail: leadEmail || undefined,
          },
          controller.signal,
          session.progress,
        );

        if (!result.ok || looksTruncatedMarkdown(result.reply)) {
          session.update({ busyUntil: 0, fallback: true });
          return;
        }

        session.update({
          busyUntil: 0,
          quickReplies: result.quickReplies,
          choiceLinks: result.choiceLinks,
          search: result.search,
          messages: [...nextMessages, { role: "assistant", content: result.reply }],
        });
      } catch {
        session.update({ busyUntil: 0, fallback: true });
      } finally {
        window.clearTimeout(timeoutId);
      }
    });
  }

  return (
    // On a tour page a sticky booking bar owns the bottom of the phone screen, so the launcher rides above it.
    <div
      className={`pointer-events-none fixed right-4 z-50 transition-[bottom,right] duration-300 ease-out md:bottom-6 md:right-6 ${
        pageTourSlug ? "bottom-24" : "bottom-4"
      }`}
    >
      {!open ? (
        <div className="pointer-events-auto relative flex flex-col items-end gap-2">
          {showTeaser && !visit.id ? (
            <div
              role="status"
              className="max-w-[16rem] rounded-2xl border border-orange-200 bg-white px-3 py-2 text-sm leading-snug text-slate-800 shadow-lg shadow-orange-500/20"
            >
              <div className="flex items-start gap-2">
                <p className="flex-1">
                  {pageTourSlug ? copy.teaser : copy.teaserGeneral}
                </p>
                <button
                  type="button"
                  onClick={dismissTeaser}
                  className="rounded-md p-0.5 text-slate-400 transition hover:bg-orange-50 hover:text-slate-700"
                  aria-label={copy.dismissTeaser}
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>
            </div>
          ) : null}
          <button
            type="button"
            onClick={openChat}
            className="relative inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-4 py-3 text-sm font-semibold text-[#0a192f] shadow-lg shadow-orange-500/40 transition hover:bg-orange-600"
            aria-label={copy.launcher}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 animate-ping rounded-2xl bg-orange-400/40"
            />
            <MessageCircle className="relative h-5 w-5 shrink-0 animate-pulse" strokeWidth={1.75} />
            <span className="relative max-w-[11rem] truncate sm:max-w-none">{copy.launcher}</span>
          </button>
        </div>
      ) : (
        <section
          className="pointer-events-auto flex h-[min(28rem,70vh)] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-orange-200/80 bg-white shadow-2xl md:shadow-orange-500/20 max-md:border-white max-md:shadow-[0_12px_40px_rgba(10,25,47,0.36),0_0_0_100vmax_rgba(10,25,47,0.28)] max-[460px]:mb-16 max-[460px]:max-h-[calc(100dvh-11rem)]"
          aria-label={copy.title}
          data-clarity-mask="True"
        >
          <header className="flex items-start justify-between gap-3 border-b border-orange-200/80 bg-orange-500 px-4 py-3 text-white max-md:bg-linear-to-br max-md:from-[#ad3508] max-md:via-[#c74306] max-md:to-[#ff780a]">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight">{copy.title}</p>
              <p className="truncate text-xs text-orange-50/95" role="status">
                {isTestChat(leadEmail) ? "Modo prueba · Sin correo" : copy.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => session.update({ open: false })}
              className="rounded-lg p-1.5 text-orange-50 transition hover:bg-white/15 hover:text-white"
              aria-label={copy.close}
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-3 py-3">
            {leadTurns.map((turn, index) => (
              <div
                key={`lead-${index}-${turn.content.slice(0, 24)}`}
                className={
                  turn.role === "user"
                    ? "ml-6 rounded-2xl rounded-tr-md bg-orange-500 px-3 py-2 text-sm leading-relaxed text-white"
                    : "mr-6 rounded-2xl rounded-tl-md bg-white px-3 py-2 text-sm leading-relaxed text-slate-700 shadow-sm"
                }
              >
                {turn.content}
              </div>
            ))}

            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}-${message.content.slice(0, 24)}`}
                className={
                  message.role === "user"
                    ? "ml-6 rounded-2xl rounded-tr-md bg-orange-500 px-3 py-2 text-sm leading-relaxed text-white"
                    : "mr-6 rounded-2xl rounded-tl-md bg-white px-3 py-2 text-sm leading-relaxed text-slate-700 shadow-sm whitespace-pre-wrap"
                }
              >
                {message.role === "assistant"
                  ? <AssistantReply text={message.content} />
                  : message.content}
              </div>
            ))}

            {!isPending && visit.quickReplies?.length && messages.at(-1)?.role === "assistant" ? (
              <div className={showMenu ? "grid grid-cols-2 gap-1.5 [&>button]:justify-center [&>button]:text-center [&>button:last-child:nth-child(odd)]:col-span-2" : "flex flex-wrap gap-2 [&>a]:my-0 [&>a]:text-sm"}>
                {visit.quickReplies.map((label, index) => {
                  const href = visit.choiceLinks?.[index];
                  if (href) return (
                    <TourLink key={label} label={label} href={href} onLinkClick={handleRecommendationClick} />
                  );
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => handleSend(label)}
                      className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-2xl border border-orange-400 bg-white px-3 py-2 text-left text-sm font-semibold leading-snug text-orange-800 transition-colors hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 active:bg-orange-100"
                    >
                      {!showMenu && <CornerUpLeft aria-hidden="true" className="size-4 shrink-0 text-orange-600" />}
                      <span className="min-w-0 break-words">{label}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {isPending ? (
              <div className="mr-6 rounded-2xl rounded-tl-md bg-white px-3 py-2 text-sm leading-relaxed text-slate-700 shadow-sm whitespace-pre-wrap">
                <AssistantReply text={partial} thinking={copy.thinking} />
              </div>
            ) : null}

            {showWhatsAppFallback ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-950">
                <p className="leading-relaxed">{copy.whatsappHint}</p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppFallbackClick}
                  className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[#25D366] px-3 py-2.5 text-sm font-semibold text-white transition hover:brightness-95"
                >
                  {copy.whatsappCta}
                </a>
              </div>
            ) : null}
          </div>

          {leadStep === "confirmName" ? (
            <div className="flex items-center gap-2 border-t border-slate-200 bg-white p-3">
              <button
                type="button"
                onClick={confirmPendingName}
                className="flex-1 rounded-xl bg-orange-500 px-3 py-2.5 text-sm font-semibold text-[#0a192f] transition hover:bg-orange-600"
              >
                {copy.leadConfirmYes}
              </button>
              <button
                type="button"
                onClick={retypeName}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                {copy.leadConfirmRetype}
              </button>
            </div>
          ) : (
            <form
              className="flex items-end gap-2 border-t border-slate-200 bg-white p-3"
              onSubmit={(event) => {
                event.preventDefault();
                handlePrimarySubmit();
              }}
            >
              <label className="sr-only" htmlFor="site-ai-chat-input">
                {activeInputPlaceholder}
              </label>
              <textarea
                id="site-ai-chat-input"
                maxLength={2000}
                rows={2}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={activeInputPlaceholder}
                autoComplete={leadStep === "askName" ? "name" : leadStep === "askEmail" ? "email" : "off"}
                className="max-h-24 min-h-[2.75rem] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none ring-orange-500/25 placeholder:text-slate-400 focus:ring-2"
                disabled={isPending}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    handlePrimarySubmit();
                  }
                }}
              />
              <button
                type="submit"
                disabled={isPending || !input.trim()}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-[#0a192f] transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label={copy.send}
              >
                <Send className="h-4 w-4" strokeWidth={2} />
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
