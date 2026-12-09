"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

type Props = {
  token: string;
  leg: "arrival" | "departure";
  title: string;
  detail: string;
  isToday: boolean;
  /** Already confirmed: when, formatted on the server. */
  usedAt: string | null;
  usedBy: string | null;
};

/** One pickup leg of a QR: a big confirm button, or a red "already used" block. */
export default function LegConfirm({ token, leg, title, detail, isToday, usedAt, usedBy }: Props) {
  const t = useTranslations("JusCollegeStaff");
  const [state, setState] = useState<"idle" | "busy" | "done" | "used" | "error">(usedAt ? "used" : "idle");
  const [when, setWhen] = useState<string | null>(usedAt);
  const [who, setWho] = useState<string | null>(usedBy);

  async function confirm() {
    if (state === "busy") return;
    setState("busy");
    try {
      const response = await fetch("/api/juscollege/staff/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ c: token, leg }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; scannedAt?: string | null; scannedBy?: string | null };
      if (response.ok && result.ok) {
        setState("done");
        return;
      }
      if (result.error === "already_used") {
        setWhen(result.scannedAt ? new Date(result.scannedAt).toLocaleString("es-DO", { timeZone: "America/Santo_Domingo", dateStyle: "medium", timeStyle: "short" }) : null);
        setWho(result.scannedBy ?? null);
        setState("used");
        return;
      }
      setState("error");
    } catch {
      setState("error");
    }
  }

  const frame =
    state === "used"
      ? "border-red-300 bg-red-50"
      : state === "done"
        ? "border-emerald-300 bg-emerald-50"
        : isToday
          ? "border-orange-300 bg-orange-50"
          : "border-slate-200 bg-white";

  return (
    <section className={`rounded-2xl border-2 p-5 ${frame}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold text-[#0a192f]">{title}</h2>
        {isToday && state === "idle" ? (
          <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white">{t("today")}</span>
        ) : null}
      </div>
      <p className="mt-1 text-base text-slate-700">{detail}</p>
      {!isToday && state === "idle" ? <p className="mt-1 text-sm font-medium text-amber-700">{t("notToday")}</p> : null}

      {state === "used" ? (
        <div role="status" className="mt-4">
          <p className="text-2xl font-extrabold text-red-700">{t("alreadyUsed")}</p>
          {when ? <p className="mt-1 text-sm text-red-800">{who ? t("usedAtBy", { when, who }) : t("usedAt", { when })}</p> : null}
        </div>
      ) : state === "done" ? (
        <p role="status" className="mt-4 text-2xl font-extrabold text-emerald-700">
          {t("confirmed")}. {t("justNow")}
        </p>
      ) : (
        <>
          <button
            type="button"
            onClick={confirm}
            disabled={state === "busy"}
            className="mt-4 inline-flex h-14 w-full items-center justify-center rounded-xl bg-orange-500 px-6 text-lg font-bold text-white shadow-md transition hover:bg-orange-600 disabled:opacity-60"
          >
            {state === "busy" ? t("confirming") : leg === "arrival" ? t("confirmArrival") : t("confirmDeparture")}
          </button>
          {state === "error" ? (
            <p role="alert" className="mt-2 text-sm font-medium text-red-700">
              {t("error")}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
