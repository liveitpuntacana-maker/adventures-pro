import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { appId, configId, origin, redirectUri } from "@/lib/instagram/config";
import { configured } from "@/lib/instagram/storage";

const headers = {
  "Cache-Control": "private, no-store",
  // Keep the Origin on our own form POST, without sending a referer to Meta.
  "Referrer-Policy": "same-origin",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  "Content-Type": "text/html; charset=utf-8",
};

const messages = {
  success: "Instagram conectado. Las publicaciones aparecerán en la portada en unos minutos.",
  empty: "Instagram conectado. La sección aparecerá cuando haya publicaciones.",
  denied: "Meta no confirmó el acceso a @adventuresfinder1. Revisa la cuenta seleccionada.",
  canceled: "Autorización cancelada. Puedes volver a intentarlo.",
  expired: "La sesión de conexión no es válida o ha caducado. Empieza de nuevo desde aquí.",
  failed: "No se pudo completar la conexión. Revisa la configuración de Meta y del servidor.",
};

export function GET(request: Request) {
  const status = new URL(request.url).searchParams.get("status");
  const message = status && Object.hasOwn(messages, status) ? messages[status as keyof typeof messages] : "";
  const ready = configured();
  const action = !ready ? "<p>Falta completar la configuración privada en Vercel.</p>"
    : status === "success" || status === "empty" ? '<a href="/es#instagram">Ver portada</a>'
    : `<p>Solo para administradores de Adventures Finder. Elige la cuenta de Instagram @adventuresfinder1 y deja las cuentas publicitarias sin seleccionar.</p>
       <p>Usaremos el perfil y las publicaciones para el carrusel. Meta incluye permiso para gestionar mensajes en esta configuración, pero la web no lo utiliza.</p>
       <form method="post" action="/api/instagram/connect"><button>Conectar con Meta</button></form>`;
  return new Response(`<!doctype html><html lang="es"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Instagram · Adventures Finder</title>
    <style>body{font:17px/1.55 system-ui;color:#0a192f;background:#f5f8fc;margin:0;padding:5vw}
    main{max-width:32rem;margin:7vh auto;background:white;border:1px solid #dae1ea;border-radius:20px;padding:clamp(20px,5vw,40px)}
    h1{font-size:1.55rem}button,a{display:inline-block;background:#ff8200;color:#0a192f;border:none;padding:14px 22px;border-radius:14px;font:inherit;font-weight:700;cursor:pointer}</style>
    <main><strong>Adventures Finder</strong><h1>Conexión con Instagram</h1><p>${message}</p>${action}</main></html>`,
    { headers, status: ready ? 200 : 503 });
}

export function POST(request: Request) {
  if (request.headers.get("origin") !== origin || !configured()) {
    return new Response(null, { status: 403, headers });
  }
  const state = randomBytes(32).toString("hex");
  const url = new URL("https://www.facebook.com/dialog/oauth");
  url.search = new URLSearchParams({
    client_id: appId, config_id: configId, redirect_uri: redirectUri,
    response_type: "code", prompt: "login", state,
  }).toString();
  const response = NextResponse.redirect(url, { status: 303, headers });
  response.cookies.set("__Host-af-instagram", state, {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600,
  });
  return response;
}
