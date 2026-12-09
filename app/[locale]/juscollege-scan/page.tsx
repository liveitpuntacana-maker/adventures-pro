import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import LegConfirm from "@/components/juscollege/LegConfirm";
import StaffPinForm from "@/components/juscollege/StaffPinForm";
import type { AppLocale } from "@/i18n/routing";
import { dbConfigured, findRegistrationByQr, looksLikeToken } from "@/lib/juscollege/db";
import { isStaffCookie, STAFF_COOKIE } from "@/lib/juscollege/staff";

/**
 * Where the QR in the confirmation email points.
 *
 * For anyone without the staff cookie it shows a neutral message and nothing
 * else, and opening it never uses up the code. Only the airport team, after
 * entering the PIN, sees the student and can confirm a pickup.
 */

type PageProps = {
  params: Promise<{ locale: AppLocale }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export const metadata: Metadata = {
  title: "JusCollege",
  robots: { index: false, follow: false },
};

const TIME_ZONE = "America/Santo_Domingo";
const LOCALES: AppLocale[] = ["en", "es", "fr-ca"];
const INTL: Record<string, string> = { en: "en-US", es: "es-DO", "fr-ca": "fr-FR" };

function todayInResort() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

export default async function JusCollegeScanPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const code = (await searchParams).c;
  const token = Array.isArray(code) ? code[0] : code;

  const cookieStore = await cookies();
  const isStaff = isStaffCookie(cookieStore.get(STAFF_COOKIE)?.value);

  // Visitors: the same short message in the three languages, no data.
  if (!isStaff) {
    const messages = await Promise.all(
      LOCALES.map((l) => getTranslations({ locale: l, namespace: "JusCollegeStaff" })),
    );
    const t = await getTranslations({ locale, namespace: "JusCollegeStaff" });
    return (
      <div className="mx-auto max-w-md px-5 py-14 text-center">
        <div className="space-y-6">
          {messages.map((m, i) => (
            <div key={LOCALES[i]}>
              <h1 className="text-xl font-bold text-[#0a192f]">{m("neutralTitle")}</h1>
              <p className="mt-1 text-sm text-slate-600">{m("neutralText")}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 border-t border-slate-200 pt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{t("staffAccess")}</h2>
          <StaffPinForm />
        </div>
      </div>
    );
  }

  const t = await getTranslations({ locale, namespace: "JusCollegeStaff" });

  const found =
    looksLikeToken(token) && dbConfigured()
      ? await findRegistrationByQr(token).catch(() => "error" as const)
      : null;

  if (found === "error" || (looksLikeToken(token) && !dbConfigured())) {
    return (
      <div className="mx-auto max-w-md px-5 py-14 text-center">
        <p role="alert" className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-6 text-base font-semibold text-amber-900">
          {t("unavailable")}
        </p>
      </div>
    );
  }

  if (!found) {
    return (
      <div className="mx-auto max-w-md px-5 py-14 text-center">
        <div role="alert" className="rounded-2xl border-2 border-red-300 bg-red-50 p-6">
          <h1 className="text-2xl font-extrabold text-red-700">{t("invalidTitle")}</h1>
          <p className="mt-2 text-base text-red-900">{t("invalidText")}</p>
        </div>
      </div>
    );
  }

  const { registration: r, ref, scans } = found;
  const intl = INTL[locale] ?? "es-DO";
  const day = (iso: string) =>
    new Intl.DateTimeFormat(intl, { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
      new Date(`${iso}T12:00:00Z`),
    );
  const stamp = (iso: string) =>
    new Date(iso).toLocaleString(intl, { timeZone: TIME_ZONE, dateStyle: "medium", timeStyle: "short" });
  const today = todayInResort();
  const used = (leg: "arrival" | "departure") => scans.find((s) => s.leg === leg)?.scanned_at ?? null;
  const usedBy = (leg: "arrival" | "departure") => scans.find((s) => s.leg === leg)?.scanned_by ?? null;

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <header className="text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">{t("student")}</p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#0a192f]">
          {r.first_name} {r.last_name}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("reference")} {ref}
        </p>
      </header>

      <dl className="mt-6 space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="font-semibold text-slate-600">{t("hotel")}</dt>
          <dd className="text-right text-[#0a192f]">{r.hotel}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="font-semibold text-slate-600">{t("college")}</dt>
          <dd className="text-right text-[#0a192f]">{r.college}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="font-semibold text-slate-600">{t("phone")}</dt>
          <dd className="text-right text-[#0a192f]">{r.phone}</dd>
        </div>
      </dl>

      <div className="mt-6 space-y-4">
        <LegConfirm
          token={token as string}
          leg="arrival"
          title={t("arrival")}
          detail={`${day(r.arrival_date)}, ${r.arrival_time}, ${r.arrival_airline} ${r.arrival_flight}`}
          isToday={r.arrival_date === today}
          usedAt={used("arrival") ? stamp(used("arrival") as string) : null}
          usedBy={usedBy("arrival")}
          studentName={`${r.first_name} ${r.last_name}`}
          legDay={day(r.arrival_date)}
          todayDay={day(today)}
        />
        <LegConfirm
          token={token as string}
          leg="departure"
          title={t("departure")}
          detail={`${day(r.departure_date)}, ${r.departure_time}, ${r.departure_airline} ${r.departure_flight}`}
          isToday={r.departure_date === today}
          usedAt={used("departure") ? stamp(used("departure") as string) : null}
          usedBy={usedBy("departure")}
          studentName={`${r.first_name} ${r.last_name}`}
          legDay={day(r.departure_date)}
          todayDay={day(today)}
        />
      </div>
    </div>
  );
}
