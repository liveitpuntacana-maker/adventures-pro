import HeroSearch from "@/components/HeroSearch";
import HomeHeroText from "@/components/HomeHeroText";
import HeroTrustLine from "@/components/HeroTrustLine";
import BrandBand from "@/components/BrandBand";
import HomeHeroSlider from "@/components/HomeHeroSlider";
import FeaturedAdventures, { type FeaturedTour } from "@/components/FeaturedAdventures";
import InteractiveMap from "@/components/InteractiveMap";
import { mapDestinationsQuery, type MapDestination } from "@/lib/sanityDestinations";
import ReviewsSection from "@/components/ReviewsSection";
import InstagramCarousel from "@/components/InstagramCarousel";
import OurBrands from "@/components/OurBrands";
import BoutiqueBanner from "@/components/BoutiqueBanner";
import AllianceLogos from "@/components/AllianceLogos";
import LiveItBanner from "@/components/LiveItBanner";
import BlogSection from "@/components/BlogSection";
import CategoryBanners, { type CategoryBanner } from "@/components/CategoryBanners";
import LeadForm from "@/components/LeadForm";
import { client } from "@/sanity/lib/client";
import { groq } from "next-sanity";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import JsonLd from "@/components/JsonLd";
import { tourRatingProjection } from "@/lib/tourRating";
import {
  buildItemListJsonLd,
  buildPageMetadata,
  toItemListEntries,
} from "@/lib/seo";
import { getDefaultOgImage } from "@/lib/ogImage";
import { tourExcursionPath } from "@/lib/tourSlug";
import { REVALIDATE, SANITY_TAGS, sanityCache } from "@/lib/sanityCache";
import type { AppLocale } from "@/i18n/routing";

export const revalidate = 3600;

type HomePageProps = {
  params: Promise<{ locale: AppLocale }>;
};

export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Seo" });

  return buildPageMetadata({
    locale,
    pathname: "/",
    title: t("home.title"),
    description: t("home.description"),
    image: await getDefaultOgImage(),
    imageAlt: t("home.title"),
    includeBrand: true,
  });
}

type LandingPageData = {
  sliderImages?: Array<{
    url?: string;
    alt?: string | null;
    focus?: { x: number; y: number } | null;
  }>;
};

const featuredToursQuery = groq`*[_type == "tour" && isFeatured == true] {
  _id,
  "title": coalesce(select($locale == "fr-ca" => title.frCA, title[$locale]), title.en, title),
  "slug": slug.current,
  "listingImage": coalesce(listingImage, mainTour->listingImage),
  highlightBadge,
  peekProId,
  "priceTag": coalesce(priceTag, mainTour->priceTag),
  "currency": coalesce(currency, mainTour->currency, "USD"),
  "duration": coalesce(
    select(isCombo == true => coalesce(
      select($locale == "fr-ca" => mainTour->duration.frCA, mainTour->duration[$locale]),
      mainTour->duration.en,
      mainTour->duration.es,
      mainTour->duration.frCA
    ), null),
    coalesce(select($locale == "fr-ca" => duration.frCA, duration[$locale]), duration.en, duration.es, duration.frCA)
  ),
  pricing[]{price},
  "price": coalesce(pricing[0].price, mainTour->pricing[0].price, 0),
  ${tourRatingProjection}
} | order(price asc)`;

// Same query the Google reviews section uses, so the number under the search box
// always matches the summary lower on the page.
const allRatingsQuery = groq`*[_type == "review" && defined(rating)].rating`;

const categoriesQuery = groq`*[_type == "category"] {
  "slug": slug.current,
  mainImage,
  title
}`;

export default async function Home({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Seo" });
  const tHome = await getTranslations({ locale, namespace: "Home" });

  const landingPage = await client
    .fetch<LandingPageData | null>(
      groq`*[_type == "landingPage"][0]{
        "sliderImages": sliderImages[]{
          "url": asset->url,
          "alt": coalesce(alt, asset->altText, asset->title),
          "focus": hotspot{x, y}
        }
      }`,
      { locale },
      sanityCache([SANITY_TAGS.landingPage], REVALIDATE.catalog),
    )
    .catch(() => null);

  const [featuredTours, categories, mapDestinations, reviewRatings] = await Promise.all([
    client
      .fetch<FeaturedTour[]>(
        featuredToursQuery,
        { locale },
        sanityCache([SANITY_TAGS.tour]),
      )
      .catch(() => []),
    client
      .fetch<CategoryBanner[]>(categoriesQuery, {}, sanityCache([SANITY_TAGS.category]))
      .catch(() => []),
    client
      .fetch<MapDestination[]>(
        mapDestinationsQuery,
        { locale },
        sanityCache([SANITY_TAGS.destination]),
      )
      .catch(() => []),
    client
      .fetch<number[]>(allRatingsQuery, {}, sanityCache([SANITY_TAGS.review]))
      .catch(() => [] as number[]),
  ]);

  const reviewCount = reviewRatings.length;
  const reviewAverage =
    reviewCount > 0 ? reviewRatings.reduce((sum, r) => sum + r, 0) / reviewCount : 0;

  const featuredItemList = buildItemListJsonLd(
    locale,
    t("home.title"),
    toItemListEntries(featuredTours, tourExcursionPath),
  );

  // Alt text comes from Sanity when the editor set one; otherwise it describes
  // what the slide actually shows instead of "Hero slide 1".
  // What each slide shows, found by the asset hash in its URL so it still matches if
  // the editor reorders the slides. Used when Sanity has no alt text of its own.
  const heroAltByHash: Record<string, string> = {
    "60faf7d2": tHome("heroAltBeach"),
    "8468b4c4": tHome("heroAltZipline"),
    "797058cd": tHome("heroAltMonkeys"),
  };
  const describedAlt = (url: string) =>
    Object.entries(heroAltByHash).find(([hash]) => url.includes(hash))?.[1];

  const heroSlides =
    landingPage?.sliderImages
      ?.filter((image) => image?.url?.trim())
      .map((image, index) => ({
        src: image.url!.trim(),
        focus: image.focus ?? null,
        alt:
          image.alt?.trim() ||
          describedAlt(image.url!) ||
          (index === 0
            ? `${t("home.title")}, Adventures Finder`
            : `${t("home.title")} (${index + 1})`),
      })) ?? [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <JsonLd data={featuredItemList} />
      <main>
        <section className="w-full">
          {/* The photo keeps its own band with the title and the three promises on it; the search box sits below, on a blue band so the white card stands out, and never hides the picture. */}
          <div className="relative min-h-[300px] w-full sm:min-h-[360px] lg:min-h-[440px]">
            <HomeHeroSlider slides={heroSlides} />
            <div className="relative z-10 flex items-center justify-center px-4 py-8 text-white md:px-10 lg:px-12">
              <div className="w-full max-w-4xl text-center">
                <HomeHeroText />
                <HeroTrustLine rating={reviewAverage} reviewCount={reviewCount} />
              </div>
            </div>
          </div>
          <BrandBand allowOverflow>
            <HeroSearch />
          </BrandBand>
        </section>

        {/* Real tours with photo and price come first, so the page shows what is for sale without scrolling past maps and banners. */}
        <section className="mx-auto max-w-7xl px-6 pb-14 pt-12 md:px-10 md:pb-20 md:pt-16 lg:px-12">
          <FeaturedAdventures tours={featuredTours} />
        </section>

        <section id="destinations" className="mx-auto max-w-7xl px-6 pt-14 md:px-10 md:pt-16 lg:px-12">
          <InteractiveMap destinations={mapDestinations} />
        </section>

        <section className="mx-auto max-w-7xl px-6 pb-20 pt-14 md:px-10 md:pb-24 md:pt-16 lg:px-12">
          <CategoryBanners categories={categories} locale={locale} />
        </section>

        <BrandBand paddingClassName="py-12 md:py-16">
          <LeadForm />
        </BrandBand>

        <ReviewsSection />

        <InstagramCarousel locale={locale} />

        <OurBrands locale={locale} />

        <LiveItBanner />

        <BlogSection locale={locale} />

        <BoutiqueBanner />

        <AllianceLogos />

        <p className="mx-auto max-w-3xl px-6 pb-12 text-center text-sm leading-relaxed text-slate-500">
          {tHome("seoIntro")}
        </p>
      </main>
    </div>
  );
}
