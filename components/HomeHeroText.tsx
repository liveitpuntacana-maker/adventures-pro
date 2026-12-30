"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import TrackedWhatsAppLink from "@/components/meta/TrackedWhatsAppLink";
import {
  ADVENTURES_WHATSAPP_PHONE,
  getUniversalWhatsAppUrl,
} from "@/lib/utils/whatsapp";

const WHATSAPP_MESSAGES: Record<string, string> = {
  en: "Hello, I would like information about an excursion or transfer",
  es: "Hola, deseo información sobre una excursión o traslado",
  "fr-ca": "Bonjour, je souhaite des informations sur une excursion ou un transfert",
};

/** SEO hero copy from i18n only (locale from route via next-intl). */
export default function HomeHeroText() {
  const t = useTranslations("Home");
  const locale = useLocale();
  const whatsappUrl = getUniversalWhatsAppUrl(
    ADVENTURES_WHATSAPP_PHONE,
    WHATSAPP_MESSAGES[locale] ?? WHATSAPP_MESSAGES.en,
  );

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center">
      <h1 className="text-balance text-[1.75rem] font-semibold leading-[1.15] tracking-tight [text-shadow:0_2px_16px_rgba(0,0,0,0.5)] sm:text-4xl md:text-5xl lg:text-6xl">
        {t("defaultTitle")}
      </h1>
      <p className="mt-4 max-w-3xl text-pretty text-sm leading-relaxed text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.55)] sm:text-base md:text-lg">
        {t("heroIntro")}
      </p>
      <div className="mt-5 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Link
          href="/excursions"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-orange-500 px-5 text-sm font-semibold text-[#0a192f] transition hover:bg-orange-600"
        >
          {t("exploreExcursions")}
        </Link>
        <TrackedWhatsAppLink
          href={whatsappUrl}
          source="home_hero_whatsapp"
          className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/80 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
        >
          {t("chatLocalTeam")}
        </TrackedWhatsAppLink>
      </div>
    </div>
  );
}
