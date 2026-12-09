import { oneLine } from "@/lib/emailSafe";
import type { Registration } from "./db";

export type FieldName = keyof Registration;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validDate(value: string) {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/**
 * Cleans and checks the submitted form. Returns the clean data, or the list of
 * fields that failed so the form can mark them.
 */
export function parseRegistration(
  input: Record<string, unknown>,
): { ok: true; data: Registration } | { ok: false; fields: FieldName[] } {
  const text = (key: string, max: number) => oneLine(String(input[key] ?? ""), max);

  const data: Registration = {
    first_name: text("first_name", 80),
    last_name: text("last_name", 80),
    email: text("email", 254).toLowerCase(),
    phone: text("phone", 40),
    college: text("college", 120),
    hotel: text("hotel", 120),
    arrival_date: text("arrival_date", 10),
    arrival_airline: text("arrival_airline", 80),
    arrival_flight: text("arrival_flight", 12).toUpperCase().replace(/\s+/g, ""),
    arrival_time: text("arrival_time", 5),
    departure_date: text("departure_date", 10),
    departure_airline: text("departure_airline", 80),
    departure_flight: text("departure_flight", 12).toUpperCase().replace(/\s+/g, ""),
    departure_time: text("departure_time", 5),
    notes: String(input.notes ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, 500) || null,
  };

  const bad: FieldName[] = [];
  const need = (field: FieldName, ok: boolean) => {
    if (!ok) bad.push(field);
  };

  need("first_name", data.first_name.length >= 1);
  need("last_name", data.last_name.length >= 1);
  need("email", EMAIL.test(data.email));
  need("phone", data.phone.replace(/\D/g, "").length >= 7);
  need("college", data.college.length >= 2);
  need("hotel", data.hotel.length >= 2);
  need("arrival_date", validDate(data.arrival_date));
  need("arrival_airline", data.arrival_airline.length >= 2);
  need("arrival_flight", /^[A-Z0-9]{2,12}$/.test(data.arrival_flight));
  need("arrival_time", TIME_24H.test(data.arrival_time));
  need("departure_date", validDate(data.departure_date));
  need("departure_airline", data.departure_airline.length >= 2);
  need("departure_flight", /^[A-Z0-9]{2,12}$/.test(data.departure_flight));
  need("departure_time", TIME_24H.test(data.departure_time));

  if (
    validDate(data.arrival_date) &&
    validDate(data.departure_date) &&
    data.departure_date < data.arrival_date
  ) {
    bad.push("departure_date");
  }

  return bad.length ? { ok: false, fields: bad } : { ok: true, data };
}

/** Registrations stay editable until two days before arrival, the same cut-off as the transfer sales. */
export function editWindowOpen(arrivalDate: string, now = new Date()) {
  const arrival = new Date(`${arrivalDate}T00:00:00Z`).getTime();
  return now.getTime() < arrival - 2 * 24 * 60 * 60 * 1000;
}
