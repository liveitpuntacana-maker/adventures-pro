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

function sign(expires: string, key: Buffer) {
  return createHmac("sha256", key).update(expires).digest("hex");
}

export function makeStaffCookie(now = Date.now()): string | null {
  const key = signingKey();
  if (!key) return null;
  const expires = String(now + STAFF_COOKIE_MAX_AGE * 1000);
  return `${expires}.${sign(expires, key)}`;
}

export function isStaffCookie(value: string | undefined, now = Date.now()): boolean {
  const key = signingKey();
  if (!key || !value) return false;
  const [expires, signature] = value.split(".");
  if (!expires || !signature || !/^\d+$/.test(expires)) return false;
  if (Number(expires) < now) return false;
  const expected = Buffer.from(sign(expires, key));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
