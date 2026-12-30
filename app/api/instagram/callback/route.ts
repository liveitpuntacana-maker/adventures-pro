import { NextRequest, NextResponse } from "next/server";
import { origin } from "@/lib/instagram/config";
import { configured } from "@/lib/instagram/storage";
import { AccessDenied, connect } from "@/lib/instagram/sync";

export const maxDuration = 60;

function finish(status: string) {
  const response = NextResponse.redirect(origin + "/api/instagram/connect?status=" + status, {
    status: 303, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
  response.cookies.set("__Host-af-instagram", "", {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0,
  });
  return response;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const expected = request.cookies.get("__Host-af-instagram")?.value;
  if (!configured() || !expected || params.get("state") !== expected) return finish("expired");
  const code = params.get("code");
  if (params.has("error") || !code) return finish("canceled");
  try {
    return finish(await connect(code) ? "success" : "empty");
  } catch (error) {
    return finish(error instanceof AccessDenied ? "denied" : "failed");
  }
}
