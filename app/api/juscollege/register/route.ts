import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { escapeHtml, oneLine } from "@/lib/emailSafe";
import {
  createRegistration,
  dbConfigured,
  findInvite,
  findRegistration,
  hashSecret,
  looksLikeToken,
  newSecret,
  sameHash,
  updateRegistration,
} from "@/lib/juscollege/db";
import { editCookieName } from "@/lib/juscollege/cookie";
import { editWindowOpen, parseRegistration } from "@/lib/juscollege/validate";
import { clientIp, rateLimit } from "@/lib/rateLimit";

/** Ten attempts per ten minutes per address. A real student needs one or two. */
const ATTEMPTS = 10;
const WINDOW_MS = 10 * 60_000;
const LOCALES = new Set(["en", "es", "fr-ca"]);
const COOKIE_MAX_AGE = 60 * 60 * 24 * 120;

type Payload = Record<string, unknown> & { token?: string; locale?: string; botField?: string };

function fail(error: string, status: number, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error, ...extra }, { status });
}

async function notify(ref: string, mode: "new" | "updated", d: Record<string, unknown>) {
  const to = process.env.JUSCOLLEGE_NOTIFY_EMAIL;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!to || !apiKey || !from) return;

  const rows: [string, unknown][] = [
    ["Reference", ref],
    ["Name", `${d.first_name} ${d.last_name}`],
    ["Email", d.email],
    ["Phone", d.phone],
    ["College", d.college],
    ["Hotel", d.hotel],
    ["Arrival", `${d.arrival_date} ${d.arrival_time} | ${d.arrival_airline} ${d.arrival_flight}`],
    ["Departure", `${d.departure_date} ${d.departure_time} | ${d.departure_airline} ${d.departure_flight}`],
    ["Notes", d.notes ?? ""],
  ];
  const title = mode === "new" ? "New JusCollege registration" : "JusCollege registration updated";
  const html =
    `<h2>${title}</h2>` +
    rows.map(([k, v]) => `<p><strong>${k}:</strong> ${escapeHtml(String(v ?? ""))}</p>`).join("");
  const text = [title, ...rows.map(([k, v]) => `${k}: ${v ?? ""}`)].join("\n");

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        subject: oneLine(`${title}: ${d.first_name} ${d.last_name} (${ref})`, 200),
        html,
        text,
      }),
    });
  } catch {
    // The registration is already saved. A failed notice must not undo it.
  }
}

export async function POST(request: Request) {
  const limit = rateLimit({ key: `jc2:${clientIp(request)}`, limit: ATTEMPTS, windowMs: WINDOW_MS });
  if (!limit.ok) {
    return fail("rate_limited", 429);
  }

  let body: Payload;
  try {
    body = (await request.json()) as Payload;
  } catch {
    return fail("invalid", 400);
  }

  // Hidden field only a script fills in.
  if (String(body.botField ?? "").trim()) return NextResponse.json({ ok: true });

  if (!looksLikeToken(body.token)) return fail("invalid_link", 403);
  if (!dbConfigured()) return fail("unavailable", 503);

  const parsed = parseRegistration(body);
  if (!parsed.ok) return fail("invalid", 400, { fields: parsed.fields });

  const locale = LOCALES.has(String(body.locale)) ? String(body.locale) : "en";

  try {
    const invite = await findInvite(body.token);
    if (!invite) return fail("invalid_link", 403);

    const cookieStore = await cookies();
    const cookieName = editCookieName(invite.ref);
    const existing = await findRegistration(invite.id);

    if (existing) {
      // Link already used. Only the browser that submitted it may correct the data.
      const key = cookieStore.get(cookieName)?.value;
      if (!key || !sameHash(hashSecret(key), existing.edit_key_hash)) return fail("used", 409);
      if (!editWindowOpen(existing.arrival_date)) return fail("locked", 409);
      await updateRegistration(invite.id, parsed.data);
      await notify(invite.ref, "updated", parsed.data);
      return NextResponse.json({ ok: true, updated: true });
    }

    const editKey = newSecret();
    const created = await createRegistration(invite.id, hashSecret(editKey), locale, parsed.data);
    if (!created) return fail("used", 409);

    cookieStore.set(cookieName, editKey, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_MAX_AGE,
    });
    await notify(invite.ref, "new", parsed.data);
    return NextResponse.json({ ok: true });
  } catch {
    return fail("unavailable", 503);
  }
}
