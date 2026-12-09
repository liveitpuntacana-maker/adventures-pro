import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import JsonLd from "@/components/JsonLd";
import TrackedWhatsAppLink from "@/components/meta/TrackedWhatsAppLink";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getDefaultOgImage } from "@/lib/ogImage";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import {
  ADVENTURES_WHATSAPP_PHONE,
  getUniversalWhatsAppUrl,
} from "@/lib/utils/whatsapp";
import { projectId } from "@/sanity/env";

export const revalidate = 86400;

type ArrivePageProps = {
  params: Promise<{ locale: AppLocale }>;
};

const PAGE_TITLE = "Arrive Before You Arrive";
const PAGE_DESCRIPTION =
  "New to the Dominican Republic? Adventures Finder helps couples, families and private groups plan the trip: itinerary, arrival coordination and a real person on call during your stay.";

// The copy is final and exists in English only, so the other languages stay
// readable but out of the index, like the legal pages (see sitemap.ts).
export async function generateMetadata({
  params,
}: ArrivePageProps): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata({
    locale,
    pathname: "/arrive-before-you-arrive",
    title: `${PAGE_TITLE} | Trips Tailored for Couples and Groups`,
    description: PAGE_DESCRIPTION,
    image: await getDefaultOgImage(),
    imageAlt: PAGE_TITLE,
    availableLocales: ["en"],
    noIndex: locale !== "en",
  });
}

// Brand guide colours used below, taken from the approved PDF: navy #081031,
// orange #f58220, pink #f57b8b, turquoise #28c6e6, cream #f6f1e8.

const PLAN_WHATSAPP_URL = getUniversalWhatsAppUrl(
  ADVENTURES_WHATSAPP_PHONE,
  "Hi! I'm writing from adventuresfinder.com and I'd like help planning a trip to the Dominican Republic.",
);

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

const STEPS: { n: string; title: string; text: string }[] = [
  {
    n: "01",
    title: "Discover",
    text: "You tell us who is traveling, why, and what a great trip looks like for you and your group.",
  },
  {
    n: "02",
    title: "Prepare",
    text: "We propose the itinerary, showing what is confirmed, what is flexible and the backup options.",
  },
  {
    n: "03",
    title: "Arrive",
    text: "We coordinate arrival and local arrangements so the vacation starts smoothly.",
  },
  {
    n: "04",
    title: "Enjoy",
    text: "A real person from our team is a message away during your stay, to help with changes and confirm your departure plans.",
  },
  {
    n: "05",
    title: "Welcome back",
    text: "We’ll stay in touch, remember what you loved, and make your next trip even more yours.",
  },
];

const INTERESTS: { title: string; text: string; src: string; alt: string }[] = [
  {
    title: "Golf",
    text: "Rounds in Punta Cana and Cap Cana, with transfers and stay.",
    src: PHOTOS.golf,
    alt: "Golf course beside the Caribbean coast in Punta Cana",
  },
  {
    title: "Wellness and spa",
    text: "Rest, movement and spa time at your pace.",
    src: PHOTOS.wellness,
    alt: "Yoga pose on a wooden deck at sunset over the water",
  },
  {
    title: "Nature and birding",
    text: "Routes planned around season and guide availability.",
    src: PHOTOS.nature,
    alt: "Green hills and a lagoon seen from above in the Dominican Republic",
  },
  {
    title: "Adventure and water",
    text: "Excursions, riding, snorkeling and time on a private yacht.",
    src: PHOTOS.water,
    alt: "Catamaran on turquoise water seen from above",
  },
];

const REGIONS: { title: string; text: string }[] = [
  {
    title: "Coast",
    text: "Punta Cana, Cap Cana, La Romana, Bayahibe and Miches.",
  },
  {
    title: "Highlands",
    text: "Jarabacoa and the central mountains, for a cooler pace.",
  },
  {
    title: "Combined route",
    text: "Multi-stop trips when timing, routes and availability allow.",
  },
];

function PlanButton({ source, className = "" }: { source: string; className?: string }) {
  return (
    <TrackedWhatsAppLink
      href={PLAN_WHATSAPP_URL}
      source={source}
      className={`inline-flex min-h-12 items-center justify-center rounded-full bg-[#f58220] px-8 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-orange-900/20 transition hover:bg-[#e0730f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${className}`}
    >
      Let’s plan your trip
    </TrackedWhatsAppLink>
  );
}

export default async function ArriveBeforeYouArrivePage({ params }: ArrivePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tSeo = await getTranslations({ locale, namespace: "Seo" });

  return (
    <div className="bg-[#f6f1e8] text-[#2a2f45]">
      <JsonLd
        data={buildBreadcrumbJsonLd(locale, [
          { name: tSeo("breadcrumbHome"), path: "/" },
          { name: PAGE_TITLE },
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
          alt="White sand beach with palm trees and turquoise water in the Dominican Republic"
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#081031]/95 via-[#081031]/80 to-[#081031]/55" />
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24 lg:py-28">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#f58220] sm:text-sm">
            For individuals, planners and travel agencies
          </p>
          <h1 className="mt-4 max-w-3xl text-balance text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            {PAGE_TITLE}
            <span className="mt-2 block text-2xl font-semibold text-white/90 sm:text-3xl lg:text-4xl">
              Tailored for Couples and Group Planning
            </span>
          </h1>
          <div className="mt-7 max-w-2xl space-y-4 text-base leading-relaxed text-white/90 sm:text-lg">
            <p className="font-semibold text-white">
              New to the Dominican Republic? We’ll help you feel at home before you arrive.
            </p>
            <p>
              Whether you’re planning a couples’ escape, a family holiday, or a private group trip,
              we shape the experience around your interests, comfort, and pace.
            </p>
            <p>
              We help you understand your options, coordinate the details, and plan for changes—so
              you can spend less time figuring it out and more time looking forward to the trip.
            </p>
          </div>
          <div className="mt-9 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
            <PlanButton source="arrive_hero_plan" />
            <p className="text-sm leading-relaxed text-white/80 sm:max-w-xs">
              Planning travel for a business or organization?{" "}
              <Link
                href="/contact"
                className="font-semibold text-white underline decoration-[#f58220] decoration-2 underline-offset-4 hover:text-[#f58220]"
              >
                Explore our services for businesses and organizations.
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-20">
        <h2 className="text-3xl font-bold tracking-tight text-[#081031] md:text-4xl">
          How it works – from start to finish
        </h2>
        <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step) => (
            <li key={step.n} className="relative border-t border-[#081031]/15 pt-6">
              <span
                aria-hidden="true"
                className="absolute -top-[2px] left-0 h-[3px] w-14 rounded-full bg-gradient-to-r from-[#f58220] to-[#f57b8b]"
              />
              <span className="block bg-gradient-to-br from-[#f58220] via-[#fb4f6f] to-[#f57b8b] bg-clip-text text-6xl font-extrabold leading-none tracking-tight text-transparent md:text-7xl">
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
            Your interests shape the journey
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {INTERESTS.map((item) => (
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
            Subject to season, supplier availability and your group&apos;s needs and fitness level.
            Inclusions and pricing are confirmed in each proposal.
          </p>
        </div>
      </section>

      {/* Regions */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-20">
        <h2 className="text-3xl font-bold tracking-tight text-[#081031] md:text-4xl">
          Beach, mountains, or both
        </h2>
        <div className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-3">
          {REGIONS.map((region) => (
            <article key={region.title} className="relative border-t border-[#081031]/15 pt-6">
              <span
                aria-hidden="true"
                className="absolute -top-[2px] left-0 h-[3px] w-14 rounded-full bg-gradient-to-r from-[#28c6e6] to-[#0b86a3]"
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
            alt="Friends celebrating together on a boat in the Caribbean"
            fill
            className="object-cover object-center"
            sizes="(min-width: 1152px) 1152px, 100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#081031]/95 via-[#081031]/85 to-[#081031]/65" />
          <div className="relative px-6 py-12 sm:px-10 md:py-16">
            <h2 className="max-w-xl text-balance text-3xl font-bold tracking-tight text-white md:text-4xl">
              Planning a trip for a group of friends?
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              Share dates, group size and interests with our team.
            </p>
            <PlanButton source="arrive_group_plan" className="mt-7 w-full sm:w-auto" />
          </div>
        </div>
      </section>

      {/* On your own */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 md:pb-24">
        <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between md:p-8">
          <div>
            <h2 className="text-lg font-bold text-[#081031]">Traveling on your own?</h2>
            <p className="mt-1.5 max-w-xl text-base leading-relaxed text-[#2a2f45]">
              Exploring on your own? Browse and book tours with Adventures Finder.
            </p>
          </div>
          <Link
            href="/excursions"
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full border-2 border-[#081031] px-7 py-3 text-sm font-bold text-[#081031] transition hover:bg-[#081031] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#081031]"
          >
            Explore Adventures Finder tours
          </Link>
        </div>
      </section>
    </div>
  );
}
