import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Access for the airport team.
 *
 * One shared PIN (JUSCOLLEGE_STAFF_PIN). Entering it sets a signed cookie that
 * lasts two weeks, so staff type it once per phone. The cookie is signed with a
 * key made from the PIN and the database key, so changing the PIN logs everyone
 * out. Without a valid cookie the QR page shows nothing about the student and
 * cannot mark anything as used.
 */

export const STAFF_COOKIE = "jc_staff";
export const STAFF_COOKIE_MAX_AGE = 60 * 60 * 24 * 14;

function signingKey(): Buffer | null {
  const pin = process.env.JUSCOLLEGE_STAFF_PIN;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!pin || !secret) return null;
  return createHash("sha256").update(`${pin}|${secret}`).digest();
}

export function staffConfigured() {
  return signingKey() !== null;
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function checkPin(input: string): boolean {
  const pin = process.env.JUSCOLLEGE_STAFF_PIN;
  if (!pin) return false;
  return timingSafeEqual(digest(input.trim()), digest(pin.trim()));
}

function sign(payload: string, key: Buffer) {
  return createHmac("sha256", key).update(payload).digest("hex");
}

/** A name as typed by a staff member: one line, no markup characters, short. */
export function cleanStaffName(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f<>&"'`]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}

/** The cookie carries the expiry and the name, both covered by the signature. */
export function makeStaffCookie(name: string, now = Date.now()): string | null {
  const key = signingKey();
  const clean = cleanStaffName(name);
  if (!key || clean.length < 2) return null;
  const expires = String(now + STAFF_COOKIE_MAX_AGE * 1000);
  const encoded = Buffer.from(clean, "utf8").toString("base64url");
  const payload = `${expires}.${encoded}`;
  return `${payload}.${sign(payload, key)}`;
}

/** Returns the staff member's name when the cookie is valid, otherwise null. */
export function staffNameFromCookie(value: string | undefined, now = Date.now()): string | null {
  const key = signingKey();
  if (!key || !value) return null;
  const [expires, encoded, signature] = value.split(".");
  if (!expires || !encoded || !signature || !/^\d+$/.test(expires)) return null;
  if (Number(expires) < now) return null;
  const expected = Buffer.from(sign(`${expires}.${encoded}`, key));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const name = cleanStaffName(Buffer.from(encoded, "base64url").toString("utf8"));
  return name.length >= 2 ? name : null;
}

export function isStaffCookie(value: string | undefined, now = Date.now()): boolean {
  return staffNameFromCookie(value, now) !== null;
}
