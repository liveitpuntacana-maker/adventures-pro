import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import FaqAccordion from "@/components/FaqAccordion";
import JsonLd from "@/components/JsonLd";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  faqAnswerText,
  faqLinkLabel,
  getFaqSections,
  getFaqs,
  type FaqItem,
  type FaqLinkKey,
} from "@/lib/content/faqs";
import { getDefaultOgImage } from "@/lib/ogImage";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import {
  ADVENTURES_WHATSAPP_PHONE,
  getUniversalWhatsAppUrl,
} from "@/lib/utils/whatsapp";

export const revalidate = 86400;

type FaqsPageProps = {
  params: Promise<{ locale: AppLocale }>;
};

const WHATSAPP_MESSAGES: Record<AppLocale, string> = {
  en: "Hello, I would like information about an excursion or transfer",
  es: "Hola, deseo información sobre una excursión o traslado",
  "fr-ca": "Bonjour, je souhaite des informations sur une excursion ou un transfert",
};

function faqWhatsAppUrl(locale: AppLocale) {
  return getUniversalWhatsAppUrl(
    ADVENTURES_WHATSAPP_PHONE,
    WHATSAPP_MESSAGES[locale] ?? WHATSAPP_MESSAGES.en,
  );
}

function FaqLinkedText({
  text,
  locale,
}: {
  text: string;
  locale: AppLocale;
}) {
  const parts = text.split(
    /(\{whatsapp\}|\{email\}|\{privateExcursion\}|\{destinations\}|\{cancellationPolicy\})/g,
  );

  return (
    <>
      {parts.map((part, index) => {
        const key = part.slice(1, -1) as FaqLinkKey;
        if (part === "{whatsapp}") {
          return (
            <a
              key={index}
              href={faqWhatsAppUrl(locale)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-800 underline"
            >
              {faqLinkLabel(locale, "whatsapp")}
            </a>
          );
        }
        if (part === "{email}") {
          return (
            <a
              key={index}
              href="mailto:reservations@adventuresfinder.com"
              className="font-medium text-blue-800 underline"
            >
              {faqLinkLabel(locale, "email")}
            </a>
          );
        }
        if (part === "{privateExcursion}") {
          return (
            <Link
              key={index}
              href="/excursions/categoria/private-tours"
              className="font-medium text-blue-800 underline"
            >
              {faqLinkLabel(locale, "privateExcursion")}
            </Link>
          );
        }
        if (part === "{destinations}") {
          return (
            <Link
              key={index}
              href="/#destinations"
              className="font-medium text-blue-800 underline"
            >
              {faqLinkLabel(locale, "destinations")}
            </Link>
          );
        }
        if (part === "{cancellationPolicy}") {
          return (
            <Link
              key={index}
              href="/cancellation-policy"
              className="font-medium text-blue-800 underline"
            >
              {faqLinkLabel(locale, key)}
            </Link>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

function FaqQuestion({ item, locale }: { item: FaqItem; locale: AppLocale }) {
  if (!item.questionLink) return item.question;
  const { label, key } = item.questionLink;
  const [before, after] = item.question.split(label);
  if (after === undefined) return item.question;
  const href =
    key === "privateExcursion" ? "/excursions/categoria/private-tours" : "/faqs";
  return (
    <>
      {before}
      <Link href={href} className="underline">
        {label}
      </Link>
      {after}
    </>
  );
}

export async function generateMetadata({
  params,
}: FaqsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Seo" });

  return buildPageMetadata({
    locale,
    pathname: "/faqs",
    title: t("faqs.title"),
    description: t("faqs.description"),
    image: await getDefaultOgImage(),
    imageAlt: t("faqs.title"),
  });
}

export default async function FaqsPage({ params }: FaqsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Seo" });
  const sections = getFaqSections(locale);
  const faqs = getFaqs(locale);

  const jsonLd = [
    buildFaqJsonLd(
      faqs.map((faq) => ({
        question: faq.question,
        answer: faqAnswerText(faq, locale),
      })),
    ),
    buildBreadcrumbJsonLd(locale, [
      { name: t("breadcrumbHome"), path: "/" },
      { name: t("faqs.title") },
    ]),
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <JsonLd data={jsonLd} />
      <main className="mx-auto max-w-4xl px-4 py-16 md:px-6 md:py-20">
        <article className="space-y-10">
          <header className="border-b border-slate-200 pb-8">
            <h1 className="text-3xl font-bold tracking-tight text-[#0a192f] md:text-4xl">
              {t("faqs.title")}
            </h1>
          </header>

          {sections.map((section) => (
            <section key={section.title} className="space-y-4">
              <h2 className="text-xl font-semibold text-slate-800 md:text-2xl">
                {section.title}
              </h2>
              <FaqAccordion
                questionTag="h3"
                items={section.items.map((faq) => ({
                  question: faq.question,
                  questionNode: <FaqQuestion item={faq} locale={locale} />,
                  answer: (
                    <div className="space-y-3">
                      {faq.answer.map((paragraph) => (
                        <p key={paragraph}>
                          <FaqLinkedText text={paragraph} locale={locale} />
                        </p>
                      ))}
                    </div>
                  ),
                }))}
              />
            </section>
          ))}
        </article>
      </main>
    </div>
  );
}
