import { NextResponse } from "next/server";
import {
  checkPin,
  makeStaffCookie,
  STAFF_COOKIE,
  STAFF_COOKIE_MAX_AGE,
  staffConfigured,
} from "@/lib/juscollege/staff";
import { clientIp, rateLimit } from "@/lib/rateLimit";

/** Eight PIN attempts per ten minutes per address. */
const ATTEMPTS = 8;
const WINDOW_MS = 10 * 60_000;

export async function POST(request: Request) {
  const limit = rateLimit({ key: `jc2-pin:${clientIp(request)}`, limit: ATTEMPTS, windowMs: WINDOW_MS });
  if (!limit.ok) return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  if (!staffConfigured()) return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });

  let pin = "";
  try {
    pin = String(((await request.json()) as { pin?: unknown }).pin ?? "");
  } catch {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }
  if (!pin || pin.length > 64 || !checkPin(pin)) {
    return NextResponse.json({ ok: false, error: "wrong_pin" }, { status: 401 });
  }

  const cookie = makeStaffCookie();
  if (!cookie) return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(STAFF_COOKIE, cookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: STAFF_COOKIE_MAX_AGE,
  });
  return response;
}
