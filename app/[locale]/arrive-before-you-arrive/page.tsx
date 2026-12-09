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

type IconName =
  | "compass"
  | "clipboard"
  | "plane"
  | "sun"
  | "heart"
  | "waves"
  | "mountain"
  | "route";

function Icon({ name, className }: { name: IconName; className?: string }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className,
  };

  switch (name) {
    case "compass":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
      );
    case "clipboard":
      return (
        <svg {...common}>
          <rect x="8" y="2" width="8" height="4" rx="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <path d="m9 14 2 2 4-4" />
        </svg>
      );
    case "plane":
      return (
        <svg {...common}>
          <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
        </svg>
      );
    case "sun":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      );
    case "heart":
      return (
        <svg {...common}>
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      );
    case "waves":
      return (
        <svg {...common}>
          <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
          <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
          <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
        </svg>
      );
    case "mountain":
      return (
        <svg {...common}>
          <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
        </svg>
      );
    case "route":
      return (
        <svg {...common}>
          <circle cx="6" cy="19" r="3" />
          <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
          <circle cx="18" cy="5" r="3" />
        </svg>
      );
  }
}

const STEPS: { n: string; title: string; text: string; icon: IconName }[] = [
  {
    n: "01",
    title: "Discover",
    icon: "compass",
    text: "You tell us who is traveling, why, and what a great trip looks like for you and your group.",
  },
  {
    n: "02",
    title: "Prepare",
    icon: "clipboard",
    text: "We propose the itinerary, showing what is confirmed, what is flexible and the backup options.",
  },
  {
    n: "03",
    title: "Arrive",
    icon: "plane",
    text: "We coordinate arrival and local arrangements so the vacation starts smoothly.",
  },
  {
    n: "04",
    title: "Enjoy",
    icon: "sun",
    text: "A real person from our team is a message away during your stay, to help with changes and confirm your departure plans.",
  },
  {
    n: "05",
    title: "Welcome back",
    icon: "heart",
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

const REGIONS: { title: string; text: string; icon: IconName }[] = [
  {
    title: "Coast",
    text: "Punta Cana, Cap Cana, La Romana, Bayahibe and Miches.",
    icon: "waves",
  },
  {
    title: "Highlands",
    text: "Jarabacoa and the central mountains, for a cooler pace.",
    icon: "mountain",
  },
  {
    title: "Combined route",
    text: "Multi-stop trips when timing, routes and availability allow.",
    icon: "route",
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
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step) => (
            <li
              key={step.n}
              className="flex flex-col rounded-2xl border-t-4 border-[#f58220] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold tracking-wider text-[#f58220]">
                  {step.n}
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f58220]/10 text-[#f58220]">
                  <Icon name={step.icon} className="h-5 w-5" />
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#081031]">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#2a2f45]">{step.text}</p>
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
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {REGIONS.map((region) => (
            <article
              key={region.title}
              className="flex gap-4 rounded-2xl border-t-4 border-[#28c6e6] bg-white p-5 shadow-sm md:flex-col"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#28c6e6]/15 text-[#0b86a3]">
                <Icon name={region.icon} className="h-6 w-6" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#081031]">{region.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2a2f45]">{region.text}</p>
              </div>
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
