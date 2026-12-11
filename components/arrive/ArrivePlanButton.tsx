"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ARRIVE_BUDGETS,
  ARRIVE_HOTELS,
  ARRIVE_PROGRAMS,
  ARRIVE_SERVICES,
  ARRIVE_SOURCES,
} from "@/lib/arrivePlan";

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-[#081031] outline-none transition focus:border-[#081031]";

export default function ArrivePlanButton({ label }: { label: string }) {
  const t = useTranslations("ArrivePlan");
  const locale = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [services, setServices] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => {
    setOpen(false);
    if (status === "success") {
      setStatus("idle");
      setServices([]);
    }
  };

  const toggleService = (service: string) => {
    setServices((current) =>
      current.includes(service) ? current.filter((item) => item !== service) : [...current, service],
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "loading") return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const arrival = String(data.get("arrival") ?? "");
    const departure = String(data.get("departure") ?? "");
    if (departure && arrival && departure < arrival) {
      setStatus("error");
      setErrorMessage(t("errorDates"));
      return;
    }

    setStatus("loading");
    setErrorMessage("");

    try {
      const response = await fetch("/api/arrive-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          phone: data.get("phone"),
          country: data.get("country"),
          arrival,
          departure,
          program: data.get("program"),
          hotel: data.get("hotel"),
          budget: data.get("budget"),
          foundUs: data.get("foundUs"),
          services,
          requirements: data.get("requirements"),
          locale,
          botField: data.get("companyWebsite"),
        }),
      });

      if (!response.ok) {
        setStatus("error");
        setErrorMessage(t("errorGeneric"));
        return;
      }

      setStatus("success");
      form.reset();
      setServices([]);
    } catch {
      setStatus("error");
      setErrorMessage(t("errorGeneric"));
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#f58220] px-8 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-orange-900/20 transition hover:bg-[#e0730f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        {label}
      </button>

      <dialog
        ref={dialogRef}
        onClose={close}
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="inset-auto m-auto h-fit max-h-[min(920px,calc(100%-1.5rem))] w-[min(920px,calc(100%-1.5rem))] overflow-y-auto rounded-2xl border-0 bg-white p-0 text-[#081031] shadow-2xl backdrop:bg-[#081031]/60"
      >
        <div className="relative p-5 sm:p-8">
          <button
            type="button"
            onClick={close}
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none text-[#081031] hover:bg-slate-100"
            aria-label={t("close")}
          >
            ×
          </button>

          {status === "success" ? (
            <p className="py-16 text-center text-lg font-semibold">{t("success")}</p>
          ) : (
            <form className="mt-2" onSubmit={handleSubmit}>
              <h2 className="pr-10 text-2xl font-bold">{t("title")}</h2>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">
                  {t("fullName")}
                  <input name="name" required autoComplete="name" className={fieldClass} />
                </label>
                <label className="block text-sm font-medium">
                  {t("email")}
                  <input name="email" type="email" required autoComplete="email" className={fieldClass} />
                </label>
                <label className="block text-sm font-medium">
                  {t("phone")}
                  <input name="phone" type="tel" required autoComplete="tel" className={fieldClass} />
                </label>
                <label className="block text-sm font-medium">
                  {t("country")}
                  <input name="country" required autoComplete="country-name" className={fieldClass} />
                </label>
                <fieldset className="sm:col-span-2">
                  <legend className="text-sm font-medium">{t("travelDates")}</legend>
                  <div className="mt-1.5 grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium">
                      {t("arrival")}
                      <input name="arrival" type="date" required className={fieldClass} />
                    </label>
                    <label className="block text-sm font-medium">
                      {t("departure")}
                      <input name="departure" type="date" className={fieldClass} />
                    </label>
                  </div>
                </fieldset>
                <label className="block text-sm font-medium">
                  {t("programType")}
                  <select name="program" defaultValue="" className={fieldClass}>
                    <option value="">{t("choose")}</option>
                    {ARRIVE_PROGRAMS.map((program) => (
                      <option key={program} value={program}>
                        {t(`program_${program}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  {t("hotelPreference")}
                  <select name="hotel" defaultValue="" className={fieldClass}>
                    <option value="">{t("choose")}</option>
                    {ARRIVE_HOTELS.map((hotel) => (
                      <option key={hotel} value={hotel}>
                        {t(`hotel_${hotel}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  {t("budget")}
                  <select name="budget" defaultValue="" className={fieldClass}>
                    <option value="">{t("choose")}</option>
                    {ARRIVE_BUDGETS.map((budget) => (
                      <option key={budget} value={budget}>
                        {t(`budget_${budget}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  {t("foundUs")}
                  <select name="foundUs" defaultValue="" className={fieldClass}>
                    <option value="">{t("choose")}</option>
                    {ARRIVE_SOURCES.map((source) => (
                      <option key={source} value={source}>
                        {t(`source_${source}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <fieldset className="mt-6">
                <legend className="text-sm font-medium">{t("services")}</legend>
                <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {ARRIVE_SERVICES.map((service) => (
                    <label
                      key={service}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={services.includes(service)}
                        onChange={() => toggleService(service)}
                        className="h-4 w-4 accent-[#081031]"
                      />
                      {t(`service_${service}`)}
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="mt-6 block text-sm font-medium">
                {t("requirements")}
                <textarea name="requirements" rows={4} className={`${fieldClass} resize-y`} />
              </label>

              <input
                name="companyWebsite"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              {status === "error" ? <p className="mt-4 text-sm text-red-700">{errorMessage}</p> : null}

              <button
                type="submit"
                disabled={status === "loading"}
                className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#081031] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#12204f] disabled:opacity-60"
              >
                {status === "loading" ? t("submitting") : t("submit")}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
