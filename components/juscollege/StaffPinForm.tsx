"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

/** PIN box for the airport team. On success the page reloads with the staff view. */
export default function StaffPinForm() {
  const t = useTranslations("JusCollegeStaff");
  const router = useRouter();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !pin || name.trim().length < 2) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/juscollege/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, name }),
      });
      if (response.ok) {
        router.refresh();
        return;
      }
      setError(response.status === 429 ? t("pinRate") : response.status === 503 ? t("pinUnavailable") : t("pinWrong"));
    } catch {
      setError(t("unavailable"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-8 max-w-xs text-left">
      <label htmlFor="jc-name" className="block text-sm font-semibold text-[#0a192f]">
        {t("nameLabel")}
      </label>
      <input
        id="jc-name"
        type="text"
        autoComplete="name"
        maxLength={40}
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="mt-1.5 mb-4 block h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-[#0a192f] focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
      />
      <label htmlFor="jc-pin" className="block text-sm font-semibold text-[#0a192f]">
        {t("pinLabel")}
      </label>
      <input
        id="jc-pin"
        type="password"
        inputMode="text"
        autoComplete="off"
        value={pin}
        onChange={(event) => setPin(event.target.value)}
        className="mt-1.5 block h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-[#0a192f] focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
      />
      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#0a192f] px-6 text-base font-semibold text-white disabled:opacity-60"
      >
        {t("pinButton")}
      </button>
    </form>
  );
}
