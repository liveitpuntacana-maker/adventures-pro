import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import PanelClient from "@/components/juscollege/PanelClient";
import StaffPinForm from "@/components/juscollege/StaffPinForm";
import type { AppLocale } from "@/i18n/routing";
import { isStaffCookie, STAFF_COOKIE } from "@/lib/juscollege/staff";

/** Office panel for JusCollege: same PIN as the airport screen, live list with PDF and Excel downloads. */

type PageProps = { params: Promise<{ locale: AppLocale }> };

export const metadata: Metadata = {
  title: "JusCollege",
  robots: { index: false, follow: false },
};

export default async function JusCollegePanelPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const cookieStore = await cookies();
  if (isStaffCookie(cookieStore.get(STAFF_COOKIE)?.value)) return <PanelClient />;

  const t = await getTranslations({ locale, namespace: "JusCollegePanel" });
  const staff = await getTranslations({ locale, namespace: "JusCollegeStaff" });
  return (
    <div className="mx-auto max-w-md px-5 py-14 text-center">
      <h1 className="text-2xl font-bold text-[#0a192f]">{t("title")}</h1>
      <p className="mt-2 text-sm text-slate-600">{t("loginText")}</p>
      <div className="mt-8 border-t border-slate-200 pt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{staff("staffAccess")}</h2>
        <StaffPinForm />
      </div>
    </div>
  );
}
