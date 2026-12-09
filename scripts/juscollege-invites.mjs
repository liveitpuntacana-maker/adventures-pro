#!/usr/bin/env node
/**
 * Creates single-use registration links for /juscollege2.
 *
 *   node scripts/juscollege-invites.mjs 600            (shows what it would do)
 *   node scripts/juscollege-invites.mjs 600 --apply    (creates them)
 *
 * Writes informes/juscollege/enlaces-<date>.csv with one line per link
 * (reference, url). That file is the only place the secrets exist: the database
 * keeps just a hash. Treat the file like a list of keys, and do not commit it.
 *
 * Reads SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY
 * from the environment or from .env.local.
 */
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvFile() {
  const file = join(root, ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}
loadEnvFile();

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const count = Number(args.find((a) => /^\d+$/.test(a)));
const baseArg = args.find((a) => a.startsWith("--base="));
const base = (baseArg ? baseArg.slice(7) : "https://www.adventuresfinder.com").replace(/\/+$/, "");

if (!Number.isInteger(count) || count < 1 || count > 5000) {
  console.error("Usage: node scripts/juscollege-invites.mjs <how many, 1 to 5000> [--apply] [--base=https://...]");
  process.exit(1);
}

const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!url || !key) {
  console.error("Missing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (set them in .env.local or the environment).");
  process.exit(1);
}

const headers = { apikey: key, "Content-Type": "application/json" };
if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;

async function rest(path, init = {}) {
  const response = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${(await response.text()).slice(0, 300)}`);
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// Continue numbering after the last reference already issued.
const last = await rest("jc_invites?select=ref&order=id.desc&limit=1");
const start = last?.[0] ? Number(last[0].ref.replace(/\D/g, "")) + 1 : 1;

const rows = [];
const lines = ["reference,link"];
for (let i = 0; i < count; i += 1) {
  const ref = `JC-${String(start + i).padStart(4, "0")}`;
  const token = randomBytes(18).toString("base64url"); // 24 url-safe characters
  rows.push({ ref, token_hash: createHash("sha256").update(token).digest("hex") });
  lines.push(`${ref},${base}/en/juscollege2?t=${token}`);
}

console.log(`${apply ? "Creating" : "Would create"} ${count} links, ${rows[0].ref} to ${rows.at(-1).ref}, for ${base}`);
if (!apply) {
  console.log("Nothing written. Add --apply to create them.");
  process.exit(0);
}

for (let i = 0; i < rows.length; i += 200) {
  await rest("jc_invites", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(rows.slice(i, i + 200)) });
}

const date = new Date().toISOString().slice(0, 10);
const out = join(root, "informes", "juscollege", `enlaces-${date}-${rows[0].ref}-a-${rows.at(-1).ref}.csv`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, lines.join("\n") + "\n", "utf8");
console.log(`Done. Links saved to ${out}`);
