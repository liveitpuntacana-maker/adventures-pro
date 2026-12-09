import { getTranslations } from "next-intl/server";
import { escapeHtml, oneLine } from "@/lib/emailSafe";
import { SITE_URL } from "@/lib/seo";
import type { Registration } from "./db";

/** Where the QR points. English first, because the students are from the US; the page has the usual language switcher. */
export function scanUrl(qrToken: string) {
  return `${SITE_URL}/en/juscollege-scan?c=${qrToken}`;
}

export function qrImageUrl(qrToken: string) {
  return `${SITE_URL}/api/juscollege/qr/${qrToken}.png`;
}

type Locale = "en" | "es" | "fr-ca";

const DATE_LOCALE: Record<Locale, string> = { en: "en-US", es: "es-DO", "fr-ca": "fr-FR" };

function formatDate(isoDate: string, locale: Locale) {
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T12:00:00Z`));
}

/** English readers expect AM/PM, the others the 24 hour clock. */
function formatTime(time: string, locale: Locale) {
  if (locale !== "en") return time;
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export async function buildStudentEmail(input: {
  locale: string;
  data: Registration;
  ref: string;
  qrToken: string;
  updated: boolean;
}) {
  const locale: Locale = input.locale === "es" || input.locale === "fr-ca" ? input.locale : "en";
  const t = await getTranslations({ locale, namespace: "JusCollegeEmail" });
  const d = input.data;

  const name = oneLine(d.first_name, 80);
  const arrival = `${formatDate(d.arrival_date, locale)}, ${formatTime(d.arrival_time, locale)}, ${d.arrival_airline} ${d.arrival_flight}`;
  const departure = `${formatDate(d.departure_date, locale)}, ${formatTime(d.departure_time, locale)}, ${d.departure_airline} ${d.departure_flight}`;

  const rows: [string, string][] = [
    [t("reference"), input.ref],
    [t("arrival"), arrival],
    [t("departure"), departure],
    [t("hotel"), d.hotel],
    [t("college"), d.college],
  ];

  const termsUrl = "https://adventuresfinder.com/terms-and-conditions/";
  const link = scanUrl(input.qrToken);
  const hi = t("hi", { name });
  const intro = input.updated ? t("updated") : t("thanks");

  const p = (value: string, extra = "") =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#1f2937;${extra}">${escapeHtml(value)}</p>`;

  const html = `<!doctype html>
<html lang="${locale === "fr-ca" ? "fr" : locale}">
<body style="margin:0;padding:0;background:#f3f4f6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;font-family:Arial,Helvetica,sans-serif;">
        <tr><td style="padding:20px 24px 8px;" align="center">
          <img src="${SITE_URL}/images/email/juscollege-header.png" width="440" alt="Adventures Finder, JusCollege" style="display:block;max-width:100%;height:auto;border:0;">
        </td></tr>
        <tr><td style="padding:16px 32px 8px;">
          ${p(hi)}
          ${p(intro)}
          ${p(t("detailsIntro"))}
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;width:100%;font-size:15px;line-height:1.5;color:#1f2937;">
            ${rows
              .map(
                ([k, v]) =>
                  `<tr><td style="padding:3px 12px 3px 0;vertical-align:top;white-space:nowrap;"><strong>${escapeHtml(k)}</strong></td><td style="padding:3px 0;">${escapeHtml(v)}</td></tr>`,
              )
              .join("")}
          </table>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.55;color:#1f2937;">${escapeHtml(t("cancelLabel"))}<br><a href="${termsUrl}" style="color:#2563eb;">${termsUrl}</a></p>
          <p style="margin:24px 0 8px;font-size:17px;font-weight:bold;color:#111827;">${escapeHtml(t("meetTitle"))}</p>
          ${p(t("meet1"))}
          ${p(t("meet2"))}
          ${p(t("help"))}
          ${p(t("pickup"), "font-weight:bold;")}
          ${p(t("enjoy"))}
        </td></tr>
        <tr><td style="padding:8px 32px 32px;border-top:1px solid #f3f4f6;" align="center">
          <p style="margin:16px 0;font-size:15px;line-height:1.55;color:#1f2937;">${escapeHtml(t("qrIntro"))}</p>
          <img src="${qrImageUrl(input.qrToken)}" width="220" height="220" alt="${escapeHtml(t("qrAlt"))}" style="display:block;border:0;margin:0 auto;">
          <p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#6b7280;">${escapeHtml(t("qrFallback"))}<br><a href="${link}" style="color:#6b7280;word-break:break-all;">${link}</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    hi,
    "",
    intro,
    t("detailsIntro"),
    ...rows.map(([k, v]) => `- ${k}: ${v}`),
    "",
    `${t("cancelLabel")} ${termsUrl}`,
    "",
    t("meetTitle"),
    t("meet1"),
    t("meet2"),
    t("help"),
    t("pickup"),
    t("enjoy"),
    "",
    t("qrIntro"),
    link,
  ].join("\n");

  return {
    subject: input.updated ? t("subjectUpdated") : t("subject"),
    html,
    text,
  };
}

/** Internal notice for the company when a student registers or corrects their data. */
export function buildCompanyEmail(input: { ref: string; updated: boolean; data: Registration }) {
  const d = input.data;
  const title = input.updated ? "Registro actualizado" : "Nuevo registro";
  const when = (date: string, time: string, airline: string, flight: string) =>
    `${formatDate(date, "es")}, ${time}, ${airline} ${flight}`;

  const rows: [string, string][] = [
    ["Referencia", input.ref],
    ["Nombre", `${d.first_name} ${d.last_name}`],
    ["Correo", d.email],
    ["Teléfono", d.phone],
    ["Universidad", d.college],
    ["Hotel", d.hotel],
    ["Llegada", when(d.arrival_date, d.arrival_time, d.arrival_airline, d.arrival_flight)],
    ["Salida", when(d.departure_date, d.departure_time, d.departure_airline, d.departure_flight)],
    ["Notas", d.notes ?? ""],
  ];

  const html = `<!doctype html>
<html lang="es">
<body style="margin:0;padding:0;background:#f3f4f6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;font-family:Arial,Helvetica,sans-serif;">
        <tr><td style="padding:20px 24px 8px;" align="center">
          <img src="${SITE_URL}/images/email/juscollege-header.png" width="440" alt="Adventures Finder, JusCollege" style="display:block;max-width:100%;height:auto;border:0;">
        </td></tr>
        <tr><td style="padding:16px 32px 8px;">
          <p style="margin:0 0 4px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#6b7280;">Traslado JusCollege</p>
          <p style="margin:0 0 16px;font-size:22px;font-weight:bold;color:#111827;">${escapeHtml(title)}: ${escapeHtml(d.first_name)} ${escapeHtml(d.last_name)}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;font-size:15px;line-height:1.5;color:#1f2937;border-top:1px solid #e5e7eb;">
            ${rows
              .map(
                ([k, v]) =>
                  `<tr><td style="padding:9px 14px 9px 0;vertical-align:top;white-space:nowrap;border-bottom:1px solid #f3f4f6;color:#6b7280;">${escapeHtml(k)}</td><td style="padding:9px 0;border-bottom:1px solid #f3f4f6;"><strong>${escapeHtml(v)}</strong></td></tr>`,
              )
              .join("")}
          </table>
        </td></tr>
        <tr><td style="padding:16px 32px 28px;font-size:13px;line-height:1.5;color:#6b7280;">
          Los datos completos y las listas por llegada y salida están en el panel de JusCollege.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [`${title}: ${d.first_name} ${d.last_name}`, "", ...rows.map(([k, v]) => `${k}: ${v}`)].join("\n");

  return {
    subject: oneLine(`${title} JusCollege: ${d.first_name} ${d.last_name} (${input.ref})`, 200),
    html,
    text,
  };
}
