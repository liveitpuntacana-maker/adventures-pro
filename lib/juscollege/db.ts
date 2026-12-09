import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Storage for the JusCollege registration page, on Supabase.
 *
 * Talks to Supabase's REST interface with plain fetch, so there is no extra
 * dependency. The service role key lives only on the server (never in a
 * NEXT_PUBLIC variable) and the tables have no public policies, see
 * supabase/juscollege.sql.
 */

export type Registration = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  college: string;
  hotel: string;
  arrival_date: string;
  arrival_airline: string;
  arrival_flight: string;
  arrival_time: string;
  departure_date: string;
  departure_airline: string;
  departure_flight: string;
  departure_time: string;
  notes: string | null;
};

export type StoredRegistration = Registration & {
  id: number;
  invite_id: number;
  edit_key_hash: string;
  locale: string;
};

export type Invite = { id: number; ref: string };

function config() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return url && key ? { url, key } : null;
}

export function dbConfigured() {
  return config() !== null;
}

export class DbError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function rest<T>(path: string, init: RequestInit & { prefer?: string } = {}): Promise<T> {
  const cfg = config();
  if (!cfg) throw new DbError("Database is not configured.", 503);

  const headers: Record<string, string> = {
    apikey: cfg.key,
    "Content-Type": "application/json",
  };
  // Legacy service role keys are JWTs and go in Authorization too; the newer
  // sb_secret_ keys are accepted through apikey alone.
  if (cfg.key.startsWith("eyJ")) headers.Authorization = `Bearer ${cfg.key}`;
  if (init.prefer) headers.Prefer = init.prefer;

  const response = await fetch(`${cfg.url}/rest/v1/${path}`, {
    method: init.method,
    body: init.body,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let code: string | undefined;
    try {
      code = ((await response.json()) as { code?: string }).code;
    } catch {
      /* body was not JSON */
    }
    throw new DbError(`Supabase request failed (${response.status}).`, response.status, code);
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}

export function hashSecret(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}

export function newSecret(bytes = 18) {
  return randomBytes(bytes).toString("base64url");
}

/** Constant-time comparison of two hex digests. */
export function sameHash(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Tokens are url-safe base64; anything else cannot be a real link. */
export function looksLikeToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{20,64}$/.test(value);
}

export async function findInvite(token: string): Promise<Invite | null> {
  const rows = await rest<Invite[]>(
    `jc_invites?token_hash=eq.${hashSecret(token)}&select=id,ref&limit=1`,
  );
  return rows[0] ?? null;
}

export async function findRegistration(inviteId: number): Promise<StoredRegistration | null> {
  const rows = await rest<StoredRegistration[]>(
    `jc_registrations?invite_id=eq.${inviteId}&select=*&limit=1`,
  );
  return rows[0] ?? null;
}

/**
 * Inserts the registration. The table's UNIQUE(invite_id) makes this the
 * single-use gate: if two people submit the same link at once, the database lets
 * exactly one through and the other gets `false`.
 */
export async function createRegistration(
  inviteId: number,
  editKeyHash: string,
  locale: string,
  data: Registration,
): Promise<boolean> {
  try {
    await rest("jc_registrations", {
      method: "POST",
      prefer: "return=minimal",
      body: JSON.stringify({ invite_id: inviteId, edit_key_hash: editKeyHash, locale, ...data }),
    });
    return true;
  } catch (error) {
    if (error instanceof DbError && (error.code === "23505" || error.status === 409)) return false;
    throw error;
  }
}

export async function updateRegistration(inviteId: number, data: Registration): Promise<void> {
  await rest(`jc_registrations?invite_id=eq.${inviteId}`, {
    method: "PATCH",
    prefer: "return=minimal",
    body: JSON.stringify({ ...data, updated_at: new Date().toISOString() }),
  });
}
