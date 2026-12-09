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

export type StoredRegistrationWithQr = StoredRegistration & { qr_token: string };

export type Invite = { id: number; ref: string };

export type Leg = "arrival" | "departure";

export type ScanRow = { leg: Leg; scanned_at: string; scanned_by: string | null };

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

export async function findRegistration(inviteId: number): Promise<StoredRegistrationWithQr | null> {
  const rows = await rest<StoredRegistrationWithQr[]>(
    `jc_registrations?invite_id=eq.${inviteId}&select=*&limit=1`,
  );
  return rows[0] ?? null;
}

/**
 * Inserts the registration. The table's UNIQUE(invite_id) makes this the
 * single-use gate: if two people submit the same link at once, the database lets
 * exactly one through and the other gets `null`. On success returns the QR code
 * the database generated for this registration.
 */
export async function createRegistration(
  inviteId: number,
  editKeyHash: string,
  locale: string,
  data: Registration,
): Promise<{ qrToken: string } | null> {
  try {
    const rows = await rest<{ qr_token: string }[]>("jc_registrations?select=qr_token", {
      method: "POST",
      prefer: "return=representation",
      body: JSON.stringify({ invite_id: inviteId, edit_key_hash: editKeyHash, locale, ...data }),
    });
    const qrToken = rows?.[0]?.qr_token;
    if (!qrToken) throw new DbError("Registration saved without a QR code.", 500);
    return { qrToken };
  } catch (error) {
    if (error instanceof DbError && (error.code === "23505" || error.status === 409)) return null;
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

/** Airport side: look a registration up by the code in its QR. */
export async function findRegistrationByQr(
  qrToken: string,
): Promise<{ registration: StoredRegistrationWithQr; ref: string; scans: ScanRow[] } | null> {
  const rows = await rest<StoredRegistrationWithQr[]>(
    `jc_registrations?qr_token=eq.${encodeURIComponent(qrToken)}&select=*&limit=1`,
  );
  const registration = rows[0];
  if (!registration) return null;

  const [invites, scans] = await Promise.all([
    rest<{ ref: string }[]>(`jc_invites?id=eq.${registration.invite_id}&select=ref&limit=1`),
    rest<ScanRow[]>(`jc_scans?registration_id=eq.${registration.id}&select=leg,scanned_at,scanned_by`),
  ]);
  return { registration, ref: invites[0]?.ref ?? "", scans };
}

/**
 * Marks one leg (arrival or departure) as picked up. UNIQUE(registration_id, leg)
 * makes this the single-use lock: the second attempt, even a simultaneous one,
 * gets `null` and the caller reads back when the first one happened.
 */
export async function recordScan(registrationId: number, leg: Leg, scannedBy: string): Promise<ScanRow | null> {
  try {
    const rows = await rest<ScanRow[]>("jc_scans?select=leg,scanned_at,scanned_by", {
      method: "POST",
      prefer: "return=representation",
      body: JSON.stringify({ registration_id: registrationId, leg, scanned_by: scannedBy }),
    });
    return rows[0] ?? null;
  } catch (error) {
    if (error instanceof DbError && (error.code === "23505" || error.status === 409)) return null;
    throw error;
  }
}

export async function findScan(registrationId: number, leg: Leg): Promise<ScanRow | null> {
  const rows = await rest<ScanRow[]>(
    `jc_scans?registration_id=eq.${registrationId}&leg=eq.${leg}&select=leg,scanned_at,scanned_by&limit=1`,
  );
  return rows[0] ?? null;
}

/** Reads every row of a query, a page at a time (Supabase caps one response at 1000 rows). */
async function restAll<T>(path: string): Promise<T[]> {
  const pageSize = 1000;
  const out: T[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const rows = await rest<T[]>(`${path}&order=id.asc&limit=${pageSize}&offset=${offset}`);
    out.push(...rows);
    if (rows.length < pageSize) break;
  }
  return out;
}

export type PanelRow = {
  ref: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  college: string;
  hotel: string;
  arrival_date: string;
  arrival_time: string;
  arrival_airline: string;
  arrival_flight: string;
  departure_date: string;
  departure_time: string;
  departure_airline: string;
  departure_flight: string;
  notes: string | null;
  arrival_picked_at: string | null;
  arrival_picked_by: string | null;
  departure_picked_at: string | null;
  departure_picked_by: string | null;
};

/** Everything the office panel shows: one row per registered student, plus how many links exist. */
export async function loadPanel(): Promise<{ rows: PanelRow[]; invitesTotal: number }> {
  const [registrations, invites, scans] = await Promise.all([
    restAll<StoredRegistration>("jc_registrations?select=*"),
    restAll<{ id: number; ref: string }>("jc_invites?select=id,ref"),
    restAll<{ registration_id: number; leg: Leg; scanned_at: string; scanned_by: string | null }>(
      "jc_scans?select=id,registration_id,leg,scanned_at,scanned_by",
    ),
  ]);

  const refById = new Map(invites.map((i) => [i.id, i.ref]));
  const scanKey = (id: number, leg: Leg) => `${id}:${leg}`;
  const scanBy = new Map(scans.map((s) => [scanKey(s.registration_id, s.leg), s]));

  const rows = registrations.map((r): PanelRow => {
    const arrival = scanBy.get(scanKey(r.id, "arrival"));
    const departure = scanBy.get(scanKey(r.id, "departure"));
    return {
      ref: refById.get(r.invite_id) ?? "",
      first_name: r.first_name,
      last_name: r.last_name,
      email: r.email,
      phone: r.phone,
      college: r.college,
      hotel: r.hotel,
      arrival_date: r.arrival_date,
      arrival_time: r.arrival_time,
      arrival_airline: r.arrival_airline,
      arrival_flight: r.arrival_flight,
      departure_date: r.departure_date,
      departure_time: r.departure_time,
      departure_airline: r.departure_airline,
      departure_flight: r.departure_flight,
      notes: r.notes,
      arrival_picked_at: arrival?.scanned_at ?? null,
      arrival_picked_by: arrival?.scanned_by ?? null,
      departure_picked_at: departure?.scanned_at ?? null,
      departure_picked_by: departure?.scanned_by ?? null,
    };
  });

  return { rows, invitesTotal: invites.length };
}
