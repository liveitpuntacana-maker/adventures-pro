"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type { PanelRow } from "@/lib/juscollege/db";

type SortKey =
  | "ref"
  | "student"
  | "college"
  | "hotel"
  | "phone"
  | "email"
  | "arrival"
  | "arrivalFlight"
  | "departure"
  | "departureFlight"
  | "arrivalPickup"
  | "departurePickup";

type Filters = {
  search: string;
  arrivalDate: string;
  departureDate: string;
  hotel: string;
  college: string;
  airline: string;
  status: "" | "arrPending" | "arrDone" | "depPending" | "depDone";
};

const NO_FILTERS: Filters = { search: "", arrivalDate: "", departureDate: "", hotel: "", college: "", airline: "", status: "" };
const TIME_ZONE = "America/Santo_Domingo";
const INTL: Record<string, string> = { en: "en-US", es: "es-DO", "fr-ca": "fr-FR" };
const REFRESH_MS = 30_000;

const SORT_VALUE: Record<SortKey, (r: PanelRow) => string> = {
  ref: (r) => r.ref,
  student: (r) => `${r.last_name} ${r.first_name}`,
  college: (r) => r.college,
  hotel: (r) => r.hotel,
  phone: (r) => r.phone,
  email: (r) => r.email,
  arrival: (r) => `${r.arrival_date} ${r.arrival_time}`,
  arrivalFlight: (r) => `${r.arrival_airline} ${r.arrival_flight}`,
  departure: (r) => `${r.departure_date} ${r.departure_time}`,
  departureFlight: (r) => `${r.departure_airline} ${r.departure_flight}`,
  arrivalPickup: (r) => r.arrival_picked_at ?? "",
  departurePickup: (r) => r.departure_picked_at ?? "",
};

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "ref", label: "colRef" },
  { key: "student", label: "colStudent" },
  { key: "college", label: "colCollege" },
  { key: "hotel", label: "colHotel" },
  { key: "phone", label: "colPhone" },
  { key: "email", label: "colEmail" },
  { key: "arrival", label: "colArrival" },
  { key: "arrivalFlight", label: "colArrivalFlight" },
  { key: "departure", label: "colDeparture" },
  { key: "departureFlight", label: "colDepartureFlight" },
  { key: "arrivalPickup", label: "colArrivalPickup" },
  { key: "departurePickup", label: "colDeparturePickup" },
];

type PanelPayload = { ok: boolean; rows?: PanelRow[]; invitesTotal?: number };

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

/** The office panel: live list, sortable by any column, filterable, downloadable as PDF or Excel. */
export default function PanelClient() {
  const t = useTranslations("JusCollegePanel");
  const locale = useLocale();
  const router = useRouter();
  const intl = INTL[locale] ?? "es-DO";

  const [rows, setRows] = useState<PanelRow[] | null>(null);
  const [invitesTotal, setInvitesTotal] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "departure", dir: 1 });
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [exporting, setExporting] = useState<"" | "pdf" | "xlsx">("");
  const [exportError, setExportError] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    try {
      const response = await fetch("/api/juscollege/panel", { cache: "no-store" });
      if (response.status === 403) {
        router.refresh(); // session expired: the page shows the PIN form again
        return;
      }
      const data = (await response.json()) as PanelPayload;
      if (!response.ok || !data.ok || !data.rows) throw new Error("bad response");
      setRows(data.rows);
      setInvitesTotal(data.invitesTotal ?? 0);
      setUpdatedAt(new Date());
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      busy.current = false;
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  const formatDay = useCallback(
    (iso: string) =>
      new Intl.DateTimeFormat(intl, { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
        new Date(`${iso}T12:00:00Z`),
      ),
    [intl],
  );
  const formatStamp = useCallback(
    (iso: string) => new Date(iso).toLocaleString(intl, { timeZone: TIME_ZONE, dateStyle: "short", timeStyle: "short" }),
    [intl],
  );
  const pickedLabel = useCallback(
    (who: string | null, when: string) => (who ? t("pickedBy", { who, when }) : t("pickedNoName", { when })),
    [t],
  );

  const all = useMemo(() => rows ?? [], [rows]);
  const options = useMemo(
    () => ({
      arrivalDates: unique(all.map((r) => r.arrival_date)),
      departureDates: unique(all.map((r) => r.departure_date)),
      hotels: unique(all.map((r) => r.hotel)),
      colleges: unique(all.map((r) => r.college)),
      airlines: unique(all.flatMap((r) => [r.arrival_airline, r.departure_airline])),
    }),
    [all],
  );

  const visible = useMemo(() => {
    const needle = filters.search.trim().toLowerCase();
    const filtered = all.filter((r) => {
      if (filters.arrivalDate && r.arrival_date !== filters.arrivalDate) return false;
      if (filters.departureDate && r.departure_date !== filters.departureDate) return false;
      if (filters.hotel && r.hotel !== filters.hotel) return false;
      if (filters.college && r.college !== filters.college) return false;
      if (filters.airline && r.arrival_airline !== filters.airline && r.departure_airline !== filters.airline) return false;
      if (filters.status === "arrPending" && r.arrival_picked_at) return false;
      if (filters.status === "arrDone" && !r.arrival_picked_at) return false;
      if (filters.status === "depPending" && r.departure_picked_at) return false;
      if (filters.status === "depDone" && !r.departure_picked_at) return false;
      if (needle) {
        const haystack = [
          r.ref, r.first_name, r.last_name, r.email, r.phone, r.college, r.hotel,
          r.arrival_airline, r.arrival_flight, r.departure_airline, r.departure_flight,
        ].join(" ").toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
    const value = SORT_VALUE[sort.key];
    return [...filtered].sort(
      (a, b) =>
        sort.dir * value(a).localeCompare(value(b), undefined, { numeric: true, sensitivity: "base" }) ||
        a.ref.localeCompare(b.ref, undefined, { numeric: true }),
    );
  }, [all, filters, sort]);

  const arrivalsDone = all.filter((r) => r.arrival_picked_at).length;
  const departuresDone = all.filter((r) => r.departure_picked_at).length;
  const filtersActive = Object.values(filters).some(Boolean);

  function toggleSort(key: SortKey) {
    setSort((current) => (current.key === key ? { key, dir: current.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  }
  function setFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function filterSummary() {
    const parts: string[] = [];
    if (filters.search.trim()) parts.push(`"${filters.search.trim()}"`);
    if (filters.arrivalDate) parts.push(`${t("fArrivalDate")}: ${formatDay(filters.arrivalDate)}`);
    if (filters.departureDate) parts.push(`${t("fDepartureDate")}: ${formatDay(filters.departureDate)}`);
    if (filters.hotel) parts.push(`${t("fHotel")}: ${filters.hotel}`);
    if (filters.college) parts.push(`${t("fCollege")}: ${filters.college}`);
    if (filters.airline) parts.push(`${t("fAirline")}: ${filters.airline}`);
    if (filters.status) {
      const names = { arrPending: "sArrPending", arrDone: "sArrDone", depPending: "sDepPending", depDone: "sDepDone" } as const;
      parts.push(`${t("fStatus")}: ${t(names[filters.status])}`);
    }
    return parts.length ? t("pdfFilters", { filters: parts.join("; ") }) : "";
  }

  async function exportAs(kind: "pdf" | "xlsx") {
    if (exporting) return;
    setExporting(kind);
    setExportError(false);
    try {
      const { downloadExcel, downloadPdf } = await import("@/lib/juscollege/panelExport");
      const now = new Date();
      await (kind === "pdf" ? downloadPdf : downloadExcel)({
        rows: visible,
        columns: COLUMNS.map((c) => t(c.label)),
        notesColumn: t("colNotes"),
        title: t("pdfTitle"),
        generated: t("pdfGenerated", { when: now.toLocaleString(intl, { timeZone: TIME_ZONE, dateStyle: "medium", timeStyle: "short" }) }),
        count: t("pdfCount", { count: visible.length }),
        filters: filterSummary(),
        sheet: t("sheet"),
        pendingArrival: t("pendingArrival"),
        pendingDeparture: t("pendingDeparture"),
        formatDay,
        formatStamp,
        pickedLabel,
        fileDate: new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now),
      });
    } catch {
      setExportError(true);
    } finally {
      setExporting("");
    }
  }

  const selectClass =
    "h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-[#0a192f] focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30";

  const counters: [string, number][] = [
    [t("invites"), invitesTotal],
    [t("registered"), all.length],
    [t("missing"), Math.max(invitesTotal - all.length, 0)],
    [t("arrivalsDone"), arrivalsDone],
    [t("departuresDone"), departuresDone],
  ];

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0a192f]">{t("heading")}</h1>
          <p className="mt-1 text-sm text-slate-500" aria-live="polite">
            {updatedAt ? t("updated", { time: updatedAt.toLocaleTimeString(intl, { timeZone: TIME_ZONE }) }) : t("updating")}
          </p>
          {loadError ? (
            <p role="alert" className="mt-1 text-sm font-semibold text-amber-700">
              {t("loadError")}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void load()} disabled={refreshing} className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 disabled:opacity-60">
            {refreshing ? t("updating") : t("refresh")}
          </button>
          <button type="button" onClick={() => void exportAs("pdf")} disabled={!rows || !!exporting} className="h-10 rounded-lg bg-[#0a192f] px-4 text-sm font-bold text-white disabled:opacity-60">
            {exporting === "pdf" ? t("preparing") : t("downloadPdf")}
          </button>
          <button type="button" onClick={() => void exportAs("xlsx")} disabled={!rows || !!exporting} className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white disabled:opacity-60">
            {exporting === "xlsx" ? t("preparing") : t("downloadExcel")}
          </button>
        </div>
      </div>
      {exportError ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
          {t("downloadError")}
        </p>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {counters.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-3xl font-extrabold text-[#0a192f]">{value}</p>
            <p className="mt-0.5 text-sm text-slate-600">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <input
          type="search"
          value={filters.search}
          onChange={(e) => setFilter("search", e.target.value)}
          placeholder={t("search")}
          aria-label={t("search")}
          className={`${selectClass} sm:col-span-2 xl:col-span-2`}
        />
        <label className="text-xs font-semibold text-slate-600">
          {t("fArrivalDate")}
          <select className={`${selectClass} mt-1 font-normal`} value={filters.arrivalDate} onChange={(e) => setFilter("arrivalDate", e.target.value)}>
            <option value="">{t("all")}</option>
            {options.arrivalDates.map((d) => (<option key={d} value={d}>{formatDay(d)}</option>))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          {t("fDepartureDate")}
          <select className={`${selectClass} mt-1 font-normal`} value={filters.departureDate} onChange={(e) => setFilter("departureDate", e.target.value)}>
            <option value="">{t("all")}</option>
            {options.departureDates.map((d) => (<option key={d} value={d}>{formatDay(d)}</option>))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          {t("fHotel")}
          <select className={`${selectClass} mt-1 font-normal`} value={filters.hotel} onChange={(e) => setFilter("hotel", e.target.value)}>
            <option value="">{t("all")}</option>
            {options.hotels.map((h) => (<option key={h} value={h}>{h}</option>))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          {t("fCollege")}
          <select className={`${selectClass} mt-1 font-normal`} value={filters.college} onChange={(e) => setFilter("college", e.target.value)}>
            <option value="">{t("all")}</option>
            {options.colleges.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          {t("fAirline")}
          <select className={`${selectClass} mt-1 font-normal`} value={filters.airline} onChange={(e) => setFilter("airline", e.target.value)}>
            <option value="">{t("all")}</option>
            {options.airlines.map((a) => (<option key={a} value={a}>{a}</option>))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          {t("fStatus")}
          <select className={`${selectClass} mt-1 font-normal`} value={filters.status} onChange={(e) => setFilter("status", e.target.value as Filters["status"])}>
            <option value="">{t("all")}</option>
            <option value="arrPending">{t("sArrPending")}</option>
            <option value="arrDone">{t("sArrDone")}</option>
            <option value="depPending">{t("sDepPending")}</option>
            <option value="depDone">{t("sDepDone")}</option>
          </select>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
        <span>{t("showing", { shown: visible.length, total: all.length })}</span>
        {filtersActive ? (
          <button type="button" onClick={() => setFilters(NO_FILTERS)} className="font-semibold text-orange-600 underline">
            {t("clear")}
          </button>
        ) : null}
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[1400px] border-collapse text-left text-sm">
          <thead className="bg-[#0a192f] text-white">
            <tr>
              {COLUMNS.map((c) => {
                const active = sort.key === c.key;
                return (
                  <th key={c.key} scope="col" aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className="whitespace-nowrap px-3 py-3 font-semibold">
                    <button type="button" onClick={() => toggleSort(c.key)} title={t("sortBy", { column: t(c.label) })} className="inline-flex items-center gap-1 hover:underline">
                      {t(c.label)}
                      <span aria-hidden="true" className={active ? "text-orange-300" : "text-white/30"}>
                        {active ? (sort.dir === 1 ? "▲" : "▼") : "▲"}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white text-[#0a192f]">
            {visible.map((r) => (
              <tr key={r.ref} className="align-top hover:bg-slate-50">
                <td className="whitespace-nowrap px-3 py-2.5 font-semibold">{r.ref}</td>
                <td className="px-3 py-2.5 font-semibold">{r.first_name} {r.last_name}</td>
                <td className="px-3 py-2.5">{r.college}</td>
                <td className="px-3 py-2.5">{r.hotel}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{r.phone}</td>
                <td className="px-3 py-2.5 break-all">{r.email}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{formatDay(r.arrival_date)}<br />{r.arrival_time}</td>
                <td className="px-3 py-2.5">{r.arrival_airline}<br />{r.arrival_flight}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{formatDay(r.departure_date)}<br />{r.departure_time}</td>
                <td className="px-3 py-2.5">{r.departure_airline}<br />{r.departure_flight}</td>
                <td className="px-3 py-2.5">
                  {r.arrival_picked_at ? (
                    <span className="font-semibold text-emerald-700">{pickedLabel(r.arrival_picked_by, formatStamp(r.arrival_picked_at))}</span>
                  ) : (
                    <span className="text-slate-500">{t("pendingArrival")}</span>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  {r.departure_picked_at ? (
                    <span className="font-semibold text-emerald-700">{pickedLabel(r.departure_picked_by, formatStamp(r.departure_picked_at))}</span>
                  ) : (
                    <span className="text-slate-500">{t("pendingDeparture")}</span>
                  )}
                </td>
              </tr>
            ))}
            {rows && visible.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-3 py-10 text-center text-slate-500">{t("empty")}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
