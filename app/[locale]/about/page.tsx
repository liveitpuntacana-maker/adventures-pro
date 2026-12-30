import Image from "next/image";
import { Plane, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import TeamGrid from "@/components/TeamGrid";
import JsonLd from "@/components/JsonLd";
import { client } from "@/sanity/lib/client";
import { SANITY_TAGS, sanityCache } from "@/lib/sanityCache";
import { urlFor } from "@/sanity/lib/image";
import { groq } from "next-sanity";
import type { AppLocale } from "@/i18n/routing";
import { MITUR_LICENSE } from "@/lib/license";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getDefaultOgImage, sanityOgImage } from "@/lib/ogImage";

export const revalidate = 86400;

type AboutPageProps = {
  params: Promise<{ locale: AppLocale }>;
};

export async function generateMetadata({
  params,
}: AboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Seo" });

  const page = await client
    .fetch<{ heroImage?: unknown } | null>(
      groq`*[_type == "aboutPage"][0]{ heroImage }`,
      {},
      sanityCache([SANITY_TAGS.aboutPage]),
    )
    .catch(() => null);

  return buildPageMetadata({
    locale,
    pathname: "/about",
    title: t("about.title"),
    description: t("about.description"),
    image: sanityOgImage(page?.heroImage) ?? (await getDefaultOgImage()),
    imageAlt: t("about.title"),
  });
}

type AboutPageData = {
  heroImage?: unknown;
  destinationImage?: unknown;
  whoWeAreTitle?: string | null;
  whoWeAreSubtitle?: string | null;
  whoWeAreBody?: string | null;
  sectionSubtitle?: string | null;
  teamTagline?: string | null;
};

const ABOUT_PAGE_QUERY = groq`*[_type == "aboutPage"][0]{
  heroImage,
  "destinationImage": *[_type == "destination" && slug.current == "punta-cana"][0].mainImage,
  "whoWeAreTitle": coalesce(select($locale == "fr-ca" => whoWeAreTitle.frCA, whoWeAreTitle[$locale]), whoWeAreTitle.en, whoWeAreTitle),
  "whoWeAreSubtitle": coalesce(select($locale == "fr-ca" => whoWeAreSubtitle.frCA, whoWeAreSubtitle[$locale]), whoWeAreSubtitle.en, whoWeAreSubtitle),
  "whoWeAreBody": coalesce(select($locale == "fr-ca" => whoWeAreBody.frCA, whoWeAreBody[$locale]), whoWeAreBody.en, whoWeAreBody),
  "sectionSubtitle": coalesce(select($locale == "fr-ca" => sectionSubtitle.frCA, sectionSubtitle[$locale]), sectionSubtitle.en, sectionSubtitle),
  "teamTagline": coalesce(select($locale == "fr-ca" => teamTagline.frCA, teamTagline[$locale]), teamTagline.en, teamTagline)
}`;

const FALLBACK_SUBTITLE = "Your Local Travel Experts in Punta Cana";
const FALLBACK_BODY = `Adventures Finder is a tour operator, travel agency and destination management company based in Bávaro, Punta Cana. We’ve been in business for eight years. Our team brings over 20 years of travel industry experience, including more than 15 years in Punta Cana.

We plan excursions, private experiences and airport transfers throughout the Dominican Republic. Our team assists travelers in English, Spanish, French, Italian and Russian.

We operate under Dominican Ministry of Tourism license AV-AMTE-1101-04102. Our B2B division, AF DMC Travel, works with travel agencies and corporate clients.`;

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tNav = await getTranslations({ locale, namespace: "Nav" });
  const tSeo = await getTranslations({ locale, namespace: "Seo" });
  const tAbout = await getTranslations({ locale, namespace: "About" });

  const about = await client
    .fetch<AboutPageData | null>(
      ABOUT_PAGE_QUERY,
      { locale },
      sanityCache([SANITY_TAGS.aboutPage, SANITY_TAGS.teamMember, SANITY_TAGS.destination]),
    )
    .catch(() => null);

  const subtitle = about?.whoWeAreSubtitle?.trim() || FALLBACK_SUBTITLE;
  const bodyText = about?.whoWeAreBody?.trim() || FALLBACK_BODY;
  // The original copy includes the licence as the opening sentence of a paragraph.
  // Display it once, apart from the introduction, in whichever language was supplied.
  const paragraphs = bodyText.split(/\n\s*\n/).map((p) => p.trim());
  const licenseLine = paragraphs
    .map((p) => p.split(/(?<=\.)\s/)[0])
    .find((line) => line.includes(MITUR_LICENSE));
  const bodyParagraphs = paragraphs
    .map((p) => licenseLine && p.startsWith(licenseLine) ? p.slice(licenseLine.length).trim() : p)
    .filter(Boolean);
  const notice = licenseLine ?? (bodyText.includes(MITUR_LICENSE)
    ? null : tAbout("licenseNotice", { license: MITUR_LICENSE }));

  function photo(source: unknown, width: number, height: number) {
    try {
      return source ? urlFor(source).width(width).height(height).fit("crop").auto("format").url() : null;
    } catch {
      return null;
    }
  }
  const beach = photo(about?.destinationImage, 1200, 1080);
  const people = photo(about?.heroImage, 900, 640);
  const mainPhoto = beach ?? people;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <JsonLd
        data={buildBreadcrumbJsonLd(locale, [
          { name: tSeo("breadcrumbHome"), path: "/" },
          { name: tSeo("about.title") },
        ])}
      />
      <main>
        <section className="border-t border-slate-100">
          <div className={`mx-auto grid max-w-7xl items-center gap-7 px-6 py-10 md:px-10 md:py-14 lg:gap-x-16 lg:gap-y-6 lg:px-12 lg:py-20 ${mainPhoto ? "lg:grid-cols-2" : ""}`}>
            <div className="mx-auto w-full max-w-2xl">
              <p className="mb-4 flex items-center gap-3 text-xs font-bold tracking-[0.18em] text-orange-700 uppercase">
                <span aria-hidden="true" className="h-0.5 w-10 bg-orange-500" />
                {about?.whoWeAreTitle?.trim() || tNav("about")}
              </p>
              <h1 className="text-balance text-[2.1rem] font-bold leading-[1.1] tracking-tight text-[#0a192f] sm:text-5xl lg:text-[clamp(2.65rem,4vw,3.4rem)]">
                {subtitle}
              </h1>
            </div>

            {mainPhoto && (
              <div className="relative mx-auto aspect-[5/4] w-full max-w-2xl lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:aspect-square">
                <div className="absolute inset-0 bottom-[16%] left-[10%] overflow-hidden rounded-3xl bg-sky-50">
                  <Image
                    src={mainPhoto}
                    alt=""
                    fill
                    loading="eager"
                    fetchPriority="high"
                    className="object-cover"
                    sizes="(min-width: 1024px) 510px, (min-width: 768px) 610px, 86vw"
                  />
                </div>
                {beach && people && (
                  <div className="absolute bottom-0 left-0 aspect-[1.42] w-[56%] overflow-hidden rounded-3xl border-[6px] border-white bg-white shadow-[0_12px_32px_rgba(10,25,47,0.14)] sm:border-8">
                    <Image src={people} alt="" fill className="object-cover" sizes="(min-width: 768px) 375px, 55vw" />
                  </div>
                )}
                <div aria-hidden="true" className="absolute right-1 bottom-[1%] flex h-[12%] w-[38%] items-center">
                  <svg viewBox="0 0 160 48" fill="none" className="w-4/5 text-sky-700">
                    <path d="M2 31 Q46 48 79 24 C109 -1 63 -4 72 23 Q83 52 157 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="4 6" />
                  </svg>
                  <Plane className="mb-[12%] w-1/5 rotate-12 fill-orange-500 text-orange-500" size="62%" strokeWidth={1.3} />
                </div>
              </div>
            )}

            <div className="mx-auto w-full max-w-2xl">
              <div className="space-y-4 text-base leading-[1.75] text-slate-700 xl:text-[1.0625rem]">
                {bodyParagraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">{paragraph}</p>
                ))}
              </div>
              {notice && (
                <div className="mt-6 flex items-center gap-3 border-t border-slate-200 pt-5 text-sm leading-relaxed text-slate-600">
                  <ShieldCheck aria-hidden="true" className="size-7 shrink-0 text-teal-700" />
                  <p>{notice}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="border-t border-slate-100 bg-slate-50 px-6 py-12 md:px-10 md:py-16 lg:px-12">
          <div className="mx-auto max-w-7xl pb-4">
            <TeamGrid
              locale={locale}
              teamTagline={about?.teamTagline}
              sectionSubtitle={about?.sectionSubtitle}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
