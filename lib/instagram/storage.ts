import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { getSanityWriteClient } from "@/lib/soro/sanityWriteClient";
import { accountId, configId } from "./config";

// A private singleton, outside the published perspective and publication webhooks.
// Only an encrypted credential is persisted. Thumbnails live in the Next data cache.
const id = "drafts.afInstagramConnection";
type Connection = { token: string; businessId: string; accountId: string; configId: string };

export function configured() {
  return !!(process.env.INSTAGRAM_APP_SECRET?.trim() && process.env.SANITY_WRITE_TOKEN);
}

function key() {
  const secret = process.env.INSTAGRAM_APP_SECRET?.trim();
  if (!secret) throw new Error("Missing app secret");
  return Buffer.from(hkdfSync("sha256", secret, id, "af-instagram/v1", 32));
}

export async function saveConnection(token: string, businessId: string) {
  const value: Connection = { token, businessId, accountId, configId };
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
  const packed = Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
  await getSanityWriteClient().createOrReplace({ _type: "afInstagramConnection", _id: id, packed });
}

export async function readConnection() {
  if (!configured()) return null;
  const doc = await getSanityWriteClient().getDocument<{ packed: string }>(id, { signal: AbortSignal.timeout(6000) });
  if (!doc?.packed) return null;
  const packed = Buffer.from(doc.packed, "base64");
  const cipher = createDecipheriv("aes-256-gcm", key(), packed.subarray(0, 12));
  cipher.setAuthTag(packed.subarray(12, 28));
  const plain = Buffer.concat([cipher.update(packed.subarray(28)), cipher.final()]);
  const connection: Connection = JSON.parse(plain.toString("utf8"));
  if (connection.accountId !== accountId || connection.configId !== configId) return null;
  return { token: connection.token, rev: doc._rev };
}

// Do not overwrite a newer authorization if it raced with this refresh.
export async function markRevoked(rev: string) {
  await getSanityWriteClient().patch(id).ifRevisionId(rev).unset(["packed"]).commit();
}
