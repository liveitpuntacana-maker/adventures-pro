import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  DbError,
  dbConfigured,
  findRegistrationByQr,
  findScan,
  looksLikeToken,
  recordScan,
  type Leg,
} from "@/lib/juscollege/db";
import { isStaffCookie, STAFF_COOKIE } from "@/lib/juscollege/staff";

/**
 * The airport team confirms a pickup. Only a valid staff cookie gets through,
 * and the database lets each leg of each QR be confirmed exactly once.
 */
export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!isStaffCookie(cookieStore.get(STAFF_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }
  if (!dbConfigured()) return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });

  let body: { c?: unknown; leg?: unknown };
  try {
    body = (await request.json()) as { c?: unknown; leg?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }
  const leg = body.leg === "arrival" || body.leg === "departure" ? (body.leg as Leg) : null;
  if (!looksLikeToken(body.c) || !leg) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  try {
    const found = await findRegistrationByQr(body.c);
    if (!found) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

    const scan = await recordScan(found.registration.id, leg);
    if (scan) return NextResponse.json({ ok: true, scannedAt: scan.scanned_at });

    // Someone confirmed this leg first. Say when.
    const earlier = await findScan(found.registration.id, leg);
    return NextResponse.json(
      { ok: false, error: "already_used", scannedAt: earlier?.scanned_at ?? null },
      { status: 409 },
    );
  } catch (error) {
    const status = error instanceof DbError ? 503 : 500;
    return NextResponse.json({ ok: false, error: "unavailable" }, { status });
  }
}
