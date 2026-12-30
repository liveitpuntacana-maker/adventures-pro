"use client";

import { FormEvent, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useFlow } from "@/components/juscollege/FlowGate";
import { AIRLINES } from "@/lib/juscollege/airlines";

export type FormValues = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  college: string;
  hotel: string;
  arrival_date: string;
  arrival_airline: string;
  arrival_flight: string;
  arrival_time: string;
  departure_date: string;
  departure_airline: string;
  departure_flight: string;
  departure_time: string;
  notes: string;
};

export const EMPTY_VALUES: FormValues = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  college: "",
  hotel: "",
  arrival_date: "",
  arrival_airline: "",
  arrival_flight: "",
  arrival_time: "",
  departure_date: "",
  departure_airline: "",
  departure_flight: "",
  departure_time: "",
  notes: "",
};

type Props = {
  heading: string;
  intro: string;
  token: string;
  hotels: string[];
  initial?: FormValues;
  editing?: boolean;
};

const INPUT =
  "mt-1.5 block h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-[#0a192f] shadow-sm placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30";
const INPUT_ERROR = "border-red-500 focus:border-red-500 focus:ring-red-500/30";

export default function RegistrationForm({ heading, intro, token, hotels, initial, editing = false }: Props) {
  const t = useTranslations("JusCollegeRegister");
  const locale = useLocale();
  const [values, setValues] = useState<FormValues>(initial ?? EMPTY_VALUES);
  const [botField, setBotField] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "updated">("idle");
  const [error, setError] = useState("");
  const [badFields, setBadFields] = useState<string[]>([]);
  const [sentTo, setSentTo] = useState("");
  const { setDone } = useFlow();

  const set = (key: keyof FormValues) => (value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setError("");
    setBadFields([]);

    try {
      const response = await fetch("/api/juscollege/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, token, locale, botField }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        fields?: string[];
        updated?: boolean;
      };

      if (response.ok && result.ok) {
        setSentTo(values.email.trim());
        setStatus(result.updated ? "updated" : "done");
        setDone(true);
        window.scrollTo({ top: 0 });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      setStatus("idle");
      if (result.error === "invalid") {
        setBadFields(result.fields ?? []);
        setError(t("errorFields"));
      } else if (result.error === "used" || result.error === "locked") {
        setError(t("errorUsed"));
      } else if (response.status === 429) {
        setError(t("errorRate"));
      } else {
        setError(t("errorGeneric"));
      }
    } catch {
      setStatus("idle");
      setError(t("errorGeneric"));
    }
  }

  if (status === "done" || status === "updated") {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center md:p-10">
        <h2 className="text-2xl font-bold text-[#0a192f]">{t("successTitle")}</h2>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-slate-700">
          {status === "updated" ? t("successUpdated") : t("successText", { email: sentTo })}
        </p>
      </div>
    );
  }

  const field = (
    key: keyof FormValues,
    label: string,
    options: {
      type?: string;
      autoComplete?: string;
      hint?: string;
      list?: string;
      placeholder?: string;
      required?: boolean;
      maxLength?: number;
      inputMode?: "text" | "tel" | "email";
    } = {},
  ) => {
    const id = `jc-${key}`;
    const invalid = badFields.includes(key);
    return (
      <div>
        <label htmlFor={id} className="block text-sm font-semibold text-[#0a192f]">
          {label}
        </label>
        <input
          id={id}
          name={key}
          type={options.type ?? "text"}
          value={values[key]}
          onChange={(event) => set(key)(event.target.value)}
          required={options.required ?? true}
          autoComplete={options.autoComplete}
          list={options.list}
          placeholder={options.placeholder}
          maxLength={options.maxLength}
          inputMode={options.inputMode}
          aria-invalid={invalid || undefined}
          aria-describedby={options.hint ? `${id}-hint` : undefined}
          className={`${INPUT} ${invalid ? INPUT_ERROR : ""}`}
        />
        {options.hint ? (
          <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">
            {options.hint}
          </p>
        ) : null}
      </div>
    );
  };

  const section = (title: string) => (
    <h3 className="border-b border-slate-200 pb-2 text-lg font-bold text-[#0a192f]">{title}</h3>
  );

  return (
    <>
      <h2 className="text-2xl font-bold text-[#0a192f]">{heading}</h2>
      <p className="mt-2 mb-8 max-w-2xl text-base leading-relaxed text-slate-600">{intro}</p>
    <form onSubmit={onSubmit} noValidate={false} className="space-y-10">
      {editing ? (
        <p className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-slate-700">
          {t("editing")}
        </p>
      ) : null}

      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input
            tabIndex={-1}
            autoComplete="off"
            value={botField}
            onChange={(event) => setBotField(event.target.value)}
          />
        </label>
      </div>

      <section className="space-y-5">
        {section(t("personalTitle"))}
        <div className="grid gap-5 sm:grid-cols-2">
          {field("first_name", t("firstName"), { autoComplete: "given-name", maxLength: 80 })}
          {field("last_name", t("lastName"), { autoComplete: "family-name", maxLength: 80 })}
          {field("email", t("email"), { type: "email", autoComplete: "email", inputMode: "email", maxLength: 254 })}
          {field("phone", t("phone"), { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "+1 302 555 0123", maxLength: 40 })}
          {field("college", t("college"), { maxLength: 120 })}
          {field("hotel", t("hotel"), { list: "jc-hotels", hint: t("hotelHint"), maxLength: 120 })}
        </div>
        <datalist id="jc-hotels">
          {hotels.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </section>

      <section className="space-y-5">
        {section(t("arrivalTitle"))}
        <div className="grid gap-5 sm:grid-cols-2">
          {field("arrival_date", t("arrivalDate"), { type: "date" })}
          {field("arrival_time", t("time"), { type: "time", hint: t("timeHint") })}
          {field("arrival_airline", t("airline"), { list: "jc-airlines", hint: t("airlineHint"), maxLength: 80 })}
          {field("arrival_flight", t("flight"), { hint: t("flightHint"), maxLength: 12, placeholder: "AA1234" })}
        </div>
      </section>

      <section className="space-y-5">
        {section(t("departureTitle"))}
        <div className="grid gap-5 sm:grid-cols-2">
          {field("departure_date", t("departureDate"), { type: "date" })}
          {field("departure_time", t("time"), { type: "time", hint: t("timeHint") })}
          {field("departure_airline", t("airline"), { list: "jc-airlines", hint: t("airlineHint"), maxLength: 80 })}
          {field("departure_flight", t("flight"), { hint: t("flightHint"), maxLength: 12, placeholder: "AA1234" })}
        </div>
        <datalist id="jc-airlines">
          {AIRLINES.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </section>

      <div>
        <label htmlFor="jc-notes" className="block text-sm font-semibold text-[#0a192f]">
          {t("notes")}
        </label>
        <textarea
          id="jc-notes"
          name="notes"
          rows={3}
          maxLength={500}
          value={values.notes}
          onChange={(event) => set("notes")(event.target.value)}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-[#0a192f] shadow-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
        />
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={status === "sending"}
        className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-orange-500 px-8 text-base font-semibold text-[#0a192f] shadow-md shadow-orange-500/25 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {status === "sending" ? t("sending") : editing ? t("submitUpdate") : t("submit")}
      </button>
    </form>
    </>
  );
}
