import { groq } from "next-sanity";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FlowProvider, HideWhenDone } from "@/components/juscollege/FlowGate";
import RegistrationForm, { EMPTY_VALUES, type FormValues } from "@/components/juscollege/RegistrationForm";
import { client } from "@/sanity/lib/client";
import { urlFor } from "@/sanity/lib/image";
import { SANITY_TAGS, sanityCache } from "@/lib/sanityCache";
import { resolveTitle } from "@/lib/seo";
import type { AppLocale } from "@/i18n/routing";
import { editCookieName } from "@/lib/juscollege/cookie";
import {
  dbConfigured,
  findInvite,
  findRegistration,
  hashSecret,
  looksLikeToken,
  sameHash,
} from "@/lib/juscollege/db";
import { editWindowOpen } from "@/lib/juscollege/validate";

/**
 * Registration page for JusCollege students whose transfer is already paid.
 * Same content as /juscollege, but with only the shared transfer at a price of
 * zero and a form in place of the Peek button. It opens only with a personal,
 * single-use link (?t=...) that JusCollege hands out.
 */

type PageProps = {
  params: Promise<{ locale: AppLocale }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const localized = (field: string) =>
  `coalesce(select($locale == "fr-ca" => ${field}.frCA, ${field}[$locale]), ${field}.en, ${field}.es, ${field}.frCA)`;

const landingQuery = groq`*[_type == "partnerTransferLandingPage" && slug.current == "juscollege"][0]{
  logo,
  "pageTitle": ${localized("pageTitle")},
  "heroTitle": ${localized("heroTitle")},
  "introText": ${localized("introText")},
  options[]{
    "title": ${localized("title")},
    "description": ${localized("description")},
    image
  },
  "noticeTitle": ${localized("noticeTitle")},
  "noticeItems": noticeItems[]{
    "text": coalesce(select($locale == "fr-ca" => @.frCA, @[$locale]), @.en, @.es, @.frCA)
  },
  "closingText": ${localized("closingText")},
  supportPhone,
  supportEmail
}`;

const hotelsQuery = groq`*[_type == "transferHotel"] | order(title asc).title`;

type Landing = {
  logo?: unknown;
  pageTitle?: string;
  heroTitle?: string;
  introText?: string;
  options?: { title?: string; description?: string; image?: unknown }[];
  noticeTitle?: string;
  noticeItems?: { text?: string }[];
  closingText?: string;
  supportPhone?: string;
  supportEmail?: string;
};

/**
 * Notice items kept from the /juscollege list: the departure pickup time (4th)
 * and the support contact (3rd). The others talk about the Peek confirmation
 * email and the 48 hour sales close, which do not apply to this page.
 */
const KEPT_NOTICE_ITEMS = [2, 3];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const data = await client
    .fetch<Landing | null>(landingQuery, { locale }, sanityCache([SANITY_TAGS.partnerTransferLandingPage]))
    .catch(() => null);
  return {
    title: resolveTitle(data?.pageTitle ?? "Adventures Finder"),
    robots: { index: false, follow: false },
  };
}

type View =
  | { kind: "invalid" }
  | { kind: "used" }
  | { kind: "locked" }
  | { kind: "unavailable" }
  | { kind: "form"; token: string; initial?: FormValues };

async function resolveView(tokenParam: string | string[] | undefined): Promise<View> {
  const token = Array.isArray(tokenParam) ? tokenParam[0] : tokenParam;
  if (!looksLikeToken(token)) return { kind: "invalid" };
  if (!dbConfigured()) return { kind: "unavailable" };

  try {
    const invite = await findInvite(token);
    if (!invite) return { kind: "invalid" };

    const existing = await findRegistration(invite.id);
    if (!existing) return { kind: "form", token };

    const cookieStore = await cookies();
    const key = cookieStore.get(editCookieName(invite.ref))?.value;
    if (!key || !sameHash(hashSecret(key), existing.edit_key_hash)) return { kind: "used" };
    if (!editWindowOpen(existing.arrival_date)) return { kind: "locked" };

    return {
      kind: "form",
      token,
      initial: {
        ...EMPTY_VALUES,
        ...Object.fromEntries(
          Object.keys(EMPTY_VALUES).map((k) => [k, String((existing as unknown as Record<string, unknown>)[k] ?? "")]),
        ),
      } as FormValues,
    };
  } catch {
    return { kind: "unavailable" };
  }
}

export default async function JusCollegeRegisterPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "JusCollegeRegister" });

  const [data, view, hotels] = await Promise.all([
    client
      .fetch<Landing | null>(landingQuery, { locale }, sanityCache([SANITY_TAGS.partnerTransferLandingPage]))
      .catch(() => null),
    searchParams.then((sp) => resolveView(sp.t)),
    client.fetch<string[]>(hotelsQuery, {}, sanityCache([SANITY_TAGS.partnerTransferLandingPage])).catch(() => []),
  ]);

  if (!data) notFound();

  // Only the first option (the shared transfer). The VIP option is not offered here.
  const option = data.options?.[0];
  const notices = KEPT_NOTICE_ITEMS.map((index) => data.noticeItems?.[index]?.text).filter(Boolean);

  const message =
    view.kind === "invalid"
      ? { title: t("invalidTitle"), text: t("invalidText") }
      : view.kind === "used"
        ? { title: t("usedTitle"), text: t("usedText") }
        : view.kind === "locked"
          ? { title: t("lockedTitle"), text: t("lockedText") }
          : view.kind === "unavailable"
            ? { title: t("unavailableTitle"), text: t("unavailableText") }
            : null;

  return (
    <FlowProvider>
    <div className="bg-white">
      <HideWhenDone>
      <section className="w-full">
        <div className="mx-auto w-full max-w-5xl md:overflow-hidden md:rounded-b-3xl">
          <Image
            src="/images/banner transfers2.jpg"
            alt="Punta Cana Airport Transfer"
            width={1000}
            height={400}
            priority
            className="h-auto w-full"
            sizes="100vw"
          />
        </div>
      </section>
      </HideWhenDone>

      <div className="mx-auto max-w-4xl px-4 py-10 md:px-8 md:py-14">
        <HideWhenDone>
        {data.logo ? (
          <div className="flex justify-center border-b border-slate-100 pb-8">
            <Image
              src={urlFor(data.logo).width(220).url()}
              alt="JusCollege"
              width={220}
              height={80}
              className="h-auto w-40 object-contain md:w-52"
            />
          </div>
        ) : null}

        <section className="mt-10 text-center">
          <h1 className="text-3xl font-bold text-[#0a192f] md:text-4xl">{data.heroTitle}</h1>
          {data.introText ? (
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600">{data.introText}</p>
          ) : null}
        </section>

        {option ? (
          <section className="mx-auto mt-10 max-w-md">
            <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
              {option.image ? (
                <div className="relative aspect-[4/3] w-full">
                  <Image
                    src={urlFor(option.image).width(800).url()}
                    alt={option.title ?? ""}
                    fill
                    className="object-cover"
                    sizes="(min-width: 768px) 448px, 100vw"
                  />
                </div>
              ) : null}
              <div className="p-6">
                <h2 className="text-xl font-semibold text-[#0a192f]">{option.title}</h2>
                <p className="mt-1 text-lg font-bold text-orange-600">{t("price")}</p>
                {option.description ? (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{option.description}</p>
                ) : null}
              </div>
            </article>
          </section>
        ) : null}
        </HideWhenDone>

        <section className="mt-12">
          {message ? (
            <div role="status" className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center md:p-10">
              <h2 className="text-2xl font-bold text-[#0a192f]">{message.title}</h2>
              <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-slate-600">{message.text}</p>
            </div>
          ) : view.kind === "form" ? (
            <>
              <RegistrationForm
                heading={t("formTitle")}
                intro={t("formIntro")}
                token={view.token}
                hotels={hotels}
                initial={view.initial}
                editing={Boolean(view.initial)}
              />
            </>
          ) : null}
        </section>

        <HideWhenDone>
        {notices.length ? (
          <section className="mt-12 rounded-2xl border border-slate-200 bg-slate-50 p-6 md:p-8">
            {data.noticeTitle ? (
              <h3 className="text-sm font-bold uppercase tracking-wide text-[#0a192f]">{data.noticeTitle}</h3>
            ) : null}
            <ul className="mt-4 space-y-3">
              {notices.map((text, index) => (
                <li key={index} className="text-sm leading-relaxed text-slate-600">
                  {text}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {data.closingText ? (
          <p className="mt-10 text-center text-base font-medium text-slate-700">{data.closingText}</p>
        ) : null}

        {data.supportPhone || data.supportEmail ? (
          <p className="mt-10 text-center text-sm text-slate-500">
            {data.supportPhone}
            {data.supportPhone && data.supportEmail ? " · " : ""}
            {data.supportEmail}
          </p>
        ) : null}
        </HideWhenDone>
      </div>
    </div>
    </FlowProvider>
  );
}
