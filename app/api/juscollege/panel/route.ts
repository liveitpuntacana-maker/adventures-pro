import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { dbConfigured, loadPanel } from "@/lib/juscollege/db";
import { isStaffCookie, STAFF_COOKIE } from "@/lib/juscollege/staff";

/** Data for the office panel. Same PIN session as the airport screen; nothing is cached. */
export async function GET() {
  const cookieStore = await cookies();
  if (!isStaffCookie(cookieStore.get(STAFF_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }
  if (!dbConfigured()) return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });

  try {
    const { rows, invitesTotal } = await loadPanel();
    return NextResponse.json(
      { ok: true, rows, invitesTotal, generatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });
  }
}
