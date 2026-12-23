import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getCancellationPolicy } from "@/lib/content/cancellationPolicy";
import { buildPageMetadata } from "@/lib/seo";
import { getDefaultOgImage } from "@/lib/ogImage";

export const revalidate = 86400;

type CancellationPolicyPageProps = {
  params: Promise<{ locale: AppLocale }>;
};

export async function generateMetadata({
  params,
}: CancellationPolicyPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Seo" });

  return buildPageMetadata({
    locale,
    pathname: "/cancellation-policy",
    title: t("cancellation.title"),
    description: t("cancellation.description"),
    image: await getDefaultOgImage(),
  });
}

export default async function CancellationPolicyPage({ params }: CancellationPolicyPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = getCancellationPolicy(locale);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <main className="mx-auto max-w-4xl px-4 py-16 md:px-6 md:py-20">
        <article className="space-y-10">
          <header className="border-b border-slate-200 pb-8">
            <h1 className="text-3xl font-bold tracking-tight text-[#0a192f] md:text-4xl">
              {content.pageTitle}
            </h1>
          </header>

          {content.sections.map((section) => (
            <section key={section.title} className="space-y-4">
              <h2 className="text-xl font-semibold text-slate-800 md:text-2xl">
                {section.title}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="leading-relaxed text-slate-700">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </article>
      </main>
    </div>
  );
}
