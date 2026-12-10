import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import JsonLd from "@/components/JsonLd";
import TrackedWhatsAppLink from "@/components/meta/TrackedWhatsAppLink";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getDefaultOgImage } from "@/lib/ogImage";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getUniversalWhatsAppUrl } from "@/lib/utils/whatsapp";
import { projectId } from "@/sanity/env";

export const revalidate = 86400;

type ArrivePageProps = {
  params: Promise<{ locale: AppLocale }>;
};

export async function generateMetadata({
  params,
}: ArrivePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ArriveLanding" });

  return buildPageMetadata({
    locale,
    pathname: "/arrive-before-you-arrive",
    title: t("metaTitle"),
    description: t("metaDescription"),
    image: await getDefaultOgImage(),
    imageAlt: t("breadcrumb"),
  });
}

// Brand guide colours used below, taken from the approved PDF: navy #081031,
// orange #f58220, pink #f57b8b, turquoise #28c6e6, cream #f6f1e8.

/** This landing only. The rest of the site keeps its own WhatsApp number. */
const ARRIVE_WHATSAPP_PHONE = "18498696974";
const BUSINESS_LANDING_URL = "https://www.afdmctravel.com/en/arrive-before-you-arrive";

/** Photos come from the tour galleries already in Sanity. */
function photo(file: string, width: number, height: number) {
  return `https://cdn.sanity.io/images/${projectId}/production/${file}?w=${width}&h=${height}&fit=crop&auto=format`;
}

const PHOTOS = {
  hero: photo("ad7985288ea5c5c5f928d827f29de18ed7b5f597-4752x3168.jpg", 1800, 1100),
  golf: photo("12e32d71a9ca9379249ff60f273bcbbb37b32f56-1920x1440.jpg", 800, 600),
  wellness: photo("a97b3966b7cce42f14804941a1277c3ca6acddb8-600x400.webp", 600, 450),
  nature: photo("0943711e1973e5cf1f6f4b6e0597a838dcf83329-1200x800.jpg", 800, 600),
  water: photo("9458008247c690d0bbc66a3bb7fb85a05ebb3fde-1280x1200.jpg", 800, 600),
  group: photo("4bc9c838723bfa785ef968257a797b3fb503ef14-1920x1080.jpg", 1600, 700),
};

function PlanButton({
  href,
  label,
  source,
  className = "",
}: {
  href: string;
  label: string;
  source: string;
  className?: string;
}) {
  return (
    <TrackedWhatsAppLink
      href={href}
      source={source}
      className={`inline-flex min-h-12 items-center justify-center rounded-full bg-[#f58220] px-8 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-orange-900/20 transition hover:bg-[#e0730f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${className}`}
    >
      {label}
    </TrackedWhatsAppLink>
  );
}

export default async function ArriveBeforeYouArrivePage({ params }: ArrivePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "ArriveLanding" });
  const tSeo = await getTranslations({ locale, namespace: "Seo" });

  const planUrl = getUniversalWhatsAppUrl(ARRIVE_WHATSAPP_PHONE, t("whatsapp"));

  const steps = [1, 2, 3, 4, 5].map((n) => ({
    n: `0${n}`,
    title: t(`step${n}Title`),
    text: t(`step${n}Text`),
  }));

  const interests = [
    { title: t("golfTitle"), text: t("golfText"), src: PHOTOS.golf, alt: t("altGolf") },
    { title: t("wellnessTitle"), text: t("wellnessText"), src: PHOTOS.wellness, alt: t("altWellness") },
    { title: t("natureTitle"), text: t("natureText"), src: PHOTOS.nature, alt: t("altNature") },
    { title: t("waterTitle"), text: t("waterText"), src: PHOTOS.water, alt: t("altWater") },
  ];

  const regions = [
    { title: t("coastTitle"), text: t("coastText") },
    { title: t("highlandsTitle"), text: t("highlandsText") },
    { title: t("comboTitle"), text: t("comboText") },
  ];

  return (
    <div className="bg-[#f6f1e8] text-[#2a2f45]">
      <JsonLd
        data={buildBreadcrumbJsonLd(locale, [
          { name: tSeo("breadcrumbHome"), path: "/" },
          { name: t("breadcrumb") },
        ])}
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#081031]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 z-10 h-1.5 bg-gradient-to-r from-[#f58220] via-[#fb4f6f] to-[#28c6e6]"
        />
        <Image
          src={PHOTOS.hero}
          alt={t("altHero")}
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#081031] via-[#081031]/90 to-[#081031]/30 max-md:bg-[#081031]/90" />
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24 lg:py-28">
          <div className="max-w-2xl">
            <p className="inline-block rounded-xl border border-[#f58220]/60 bg-[#f58220]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffb36b] sm:text-xs">
              {t("eyebrow")}
            </p>
            <h1 className="mt-6 text-balance text-4xl font-extrabold uppercase leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t("title")}
            </h1>
            <p className="mt-4 bg-gradient-to-r from-[#f58220] via-[#fb4f6f] to-[#f57b8b] bg-clip-text text-xl font-bold uppercase tracking-wide text-transparent sm:text-2xl">
              {t("subtitle")}
            </p>
            <div aria-hidden="true" className="mt-7 h-1 w-20 rounded-full bg-gradient-to-r from-[#f58220] to-[#f57b8b]" />
            <p className="mt-7 text-xl font-semibold leading-snug text-white sm:text-2xl">
              {t("intro1")}
            </p>
            <div className="mt-5 space-y-3 border-l-2 border-white/25 pl-5 text-base leading-relaxed text-white/80">
              <p>{t("intro2")}</p>
              <p>{t("intro3")}</p>
            </div>
            <div className="mt-9">
              <PlanButton href={planUrl} label={t("cta")} source="arrive_hero_plan" />
            </div>
            <p className="mt-8 border-t border-white/15 pt-5 text-sm leading-relaxed text-white/70">
              {t("businessPrompt")}{" "}
              <a
                href={BUSINESS_LANDING_URL}
                className="font-semibold text-white underline decoration-[#f58220] decoration-2 underline-offset-4 hover:text-[#f58220]"
              >
                {t("businessLink")}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-20">
        <h2 className="text-3xl font-bold tracking-tight text-[#081031] md:text-4xl">
          {t("howTitle")}
        </h2>
        <ol className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((step) => (
            <li
              key={step.n}
              className="group relative origin-center rounded-2xl border-t border-[#081031]/15 px-3 pb-5 pt-6 transition duration-300 ease-out hover:z-10 hover:-translate-y-2 hover:scale-105 hover:bg-white hover:shadow-xl hover:shadow-[#081031]/10 motion-reduce:transform-none motion-reduce:transition-none"
            >
              <span
                aria-hidden="true"
                className="absolute -top-[2px] left-3 h-[3px] w-14 rounded-full bg-gradient-to-r from-[#f58220] to-[#f57b8b] transition-all duration-500 group-hover:w-[calc(100%-1.5rem)]"
              />
              <span className="block origin-left bg-gradient-to-br from-[#f58220] via-[#fb4f6f] to-[#f57b8b] bg-clip-text text-6xl font-extrabold leading-none tracking-tight text-transparent transition-transform duration-300 group-hover:scale-110 md:text-7xl">
                {step.n}
              </span>
              <h3 className="mt-5 text-xl font-bold text-[#081031]">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#2a2f45] sm:text-base lg:text-sm">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Interests */}
      <section className="bg-white py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-[#081031] md:text-4xl">
            {t("interestsTitle")}
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {interests.map((item) => (
              <article
                key={item.title}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="relative aspect-[4/3] w-full">
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    className="object-cover"
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  />
                </div>
                <div className="border-t-4 border-[#f57b8b] p-5">
                  <h3 className="text-lg font-bold text-[#081031]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#2a2f45]">{item.text}</p>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-6 text-xs leading-relaxed text-[#5b6075] sm:text-sm">
            {t("interestsNote")}
          </p>
        </div>
      </section>

      {/* Regions */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-20">
        <h2 className="text-3xl font-bold tracking-tight text-[#081031] md:text-4xl">
          {t("regionsTitle")}
        </h2>
        <div className="mt-10 grid gap-x-6 gap-y-8 md:grid-cols-3">
          {regions.map((region) => (
            <article
              key={region.title}
              className="group relative origin-center rounded-2xl border-t border-[#081031]/15 px-3 pb-5 pt-6 transition duration-300 ease-out hover:z-10 hover:-translate-y-2 hover:scale-105 hover:bg-white hover:shadow-xl hover:shadow-[#081031]/10 motion-reduce:transform-none motion-reduce:transition-none"
            >
              <span
                aria-hidden="true"
                className="absolute -top-[2px] left-3 h-[3px] w-14 rounded-full bg-gradient-to-r from-[#28c6e6] to-[#0b86a3] transition-all duration-500 group-hover:w-[calc(100%-1.5rem)]"
              />
              <h3 className="text-xl font-bold text-[#081031]">{region.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-[#2a2f45]">{region.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Group banner */}
      <section className="px-5 sm:px-8">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#081031]">
          <Image
            src={PHOTOS.group}
            alt={t("altGroup")}
            fill
            className="object-cover object-center"
            sizes="(min-width: 1152px) 1152px, 100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#081031]/95 via-[#081031]/85 to-[#081031]/65" />
          <div className="relative px-6 py-12 sm:px-10 md:py-16">
            <h2 className="max-w-xl text-balance text-3xl font-bold tracking-tight text-white md:text-4xl">
              {t("groupTitle")}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              {t("groupText")}
            </p>
            <PlanButton
              href={planUrl}
              label={t("cta")}
              source="arrive_group_plan"
              className="mt-7 w-full sm:w-auto"
            />
          </div>
        </div>
      </section>

      {/* On your own */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 md:pb-24">
        <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between md:p-8">
          <div>
            <h2 className="text-lg font-bold text-[#081031]">{t("ownTitle")}</h2>
            <p className="mt-1.5 max-w-xl text-base leading-relaxed text-[#2a2f45]">
              {t("ownText")}
            </p>
          </div>
          <Link
            href="/excursions"
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full border-2 border-[#081031] px-7 py-3 text-sm font-bold text-[#081031] transition hover:bg-[#081031] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#081031]"
          >
            {t("ownButton")}
          </Link>
        </div>
        <p className="mt-6 text-center text-sm leading-relaxed text-[#2a2f45] sm:text-base">
          <span className="font-bold text-[#081031]">{t("directContactLabel")}:</span> Terry Wheat{" "}
          <a
            href="tel:+18498696974"
            className="whitespace-nowrap font-semibold text-[#081031] underline-offset-2 hover:underline"
          >
            +1 (849) 869-6974
          </a>{" "}
          <span className="text-[#2a2f45]">{t("directContactEmailLabel")}:</span>{" "}
          <a
            href="mailto:terry@afdmctravel.com"
            className="font-semibold text-[#081031] underline-offset-2 hover:underline"
          >
            terry@afdmctravel.com
          </a>
        </p>
      </section>
    </div>
  );
}
