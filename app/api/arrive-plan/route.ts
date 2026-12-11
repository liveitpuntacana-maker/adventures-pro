import { NextResponse } from "next/server";
import { arriveBudgetLabel, arriveHotelLabel, arriveServiceLabel, arriveSourceLabel } from "@/lib/arrivePlan";
import { escapeHtml, oneLine } from "@/lib/emailSafe";
import { clientIp, rateLimit } from "@/lib/rateLimit";

const RECIPIENT = "terry@adventuresfinder.com";
const LOCALES = ["en", "es", "fr-ca"] as const;

type ArrivePlanPayload = {
  name?: string;
  email?: string;
  phone?: string;
  country?: string;
  travelDate?: string;
  hotel?: string;
  budget?: string;
  foundUs?: string;
  services?: string[];
  requirements?: string;
  locale?: string;
  botField?: string;
};

type ArrivePlanData = {
  name: string;
  email: string;
  phone: string;
  country: string;
  travelDate: string;
  hotel: string;
  budget: string;
  foundUs: string;
  services: string[];
  requirements: string;
  locale: string;
};

function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function buildMailContent(plan: ArrivePlanData) {
  const submittedAt = new Date().toISOString();
  const services = plan.services.length > 0 ? plan.services.join(", ") : "—";
  const requirements = escapeHtml(plan.requirements).replace(/\n/g, "<br />") || "—";

  const html = `
    <h2>New trip request from Arrive Before You Arrive</h2>
    <p><strong>Name:</strong> ${escapeHtml(plan.name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(plan.email)}</p>
    <p><strong>WhatsApp or phone:</strong> ${escapeHtml(plan.phone)}</p>
    <p><strong>Country of origin:</strong> ${escapeHtml(plan.country)}</p>
    <p><strong>Travel date:</strong> ${escapeHtml(plan.travelDate)}</p>
    <p><strong>Hotel preference:</strong> ${escapeHtml(plan.hotel || "—")}</p>
    <p><strong>Budget per person:</strong> ${escapeHtml(plan.budget || "—")}</p>
    <p><strong>How they found us:</strong> ${escapeHtml(plan.foundUs || "—")}</p>
    <p><strong>Services:</strong> ${escapeHtml(services)}</p>
    <p><strong>Special requirements:</strong><br />${requirements}</p>
    <p><strong>Page language:</strong> ${escapeHtml(plan.locale)}</p>
    <p><strong>Submitted at:</strong> ${submittedAt}</p>
  `;

  const text = [
    "New trip request from Arrive Before You Arrive",
    `Name: ${plan.name}`,
    `Email: ${plan.email}`,
    `WhatsApp or phone: ${plan.phone}`,
    `Country of origin: ${plan.country}`,
    `Travel date: ${plan.travelDate}`,
    `Hotel preference: ${plan.hotel || "—"}`,
    `Budget per person: ${plan.budget || "—"}`,
    `How they found us: ${plan.foundUs || "—"}`,
    `Services: ${services}`,
    `Special requirements: ${plan.requirements || "—"}`,
    `Page language: ${plan.locale}`,
    `Submitted at: ${submittedAt}`,
  ].join("\n");

  return {
    subject: `Trip request: ${plan.name}`,
    html,
    text,
  };
}

const PLANS_PER_WINDOW = 5;
const PLAN_WINDOW_MS = 10 * 60_000;

export async function POST(request: Request) {
  const limit = rateLimit({
    key: `arrive-plan:${clientIp(request)}`,
    limit: PLANS_PER_WINDOW,
    windowMs: PLAN_WINDOW_MS,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  try {
    const body = (await request.json()) as ArrivePlanPayload;

    if (String(body.botField ?? "").trim().length > 0) {
      return NextResponse.json({ ok: true });
    }

    const travelDate = oneLine(String(body.travelDate ?? ""), 10);
    const hotel = body.hotel ? arriveHotelLabel(oneLine(String(body.hotel), 40)) : "";
    const budget = body.budget ? arriveBudgetLabel(oneLine(String(body.budget), 40)) : "";
    const foundUs = body.foundUs ? arriveSourceLabel(oneLine(String(body.foundUs), 40)) : "";
    const locale = oneLine(String(body.locale ?? "en"), 10);
    const services = Array.isArray(body.services)
      ? body.services
          .map((service) => arriveServiceLabel(oneLine(String(service), 40)))
          .filter((service): service is string => Boolean(service))
      : [];

    if ((body.hotel && !hotel) || (body.budget && !budget) || (body.foundUs && !foundUs)) {
      return NextResponse.json({ error: "Invalid trip request." }, { status: 400 });
    }

    const plan: ArrivePlanData = {
      name: oneLine(String(body.name ?? ""), 120),
      email: oneLine(String(body.email ?? ""), 254),
      phone: oneLine(String(body.phone ?? ""), 40),
      country: oneLine(String(body.country ?? ""), 80),
      travelDate,
      hotel: hotel ?? "",
      budget: budget ?? "",
      foundUs: foundUs ?? "",
      services,
      requirements: String(body.requirements ?? "").trim().slice(0, 5000),
      locale: (LOCALES as readonly string[]).includes(locale) ? locale : "en",
    };

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(plan.email);
    if (!plan.name || !emailOk || !plan.phone || !plan.country || !isIsoDate(plan.travelDate)) {
      return NextResponse.json({ error: "Invalid trip request." }, { status: 400 });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM;
    if (!apiKey || !from) {
      return NextResponse.json({ error: "Unable to send request." }, { status: 500 });
    }

    const content = buildMailContent(plan);
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [RECIPIENT],
        reply_to: plan.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Unable to send request." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to send request." }, { status: 500 });
  }
}
