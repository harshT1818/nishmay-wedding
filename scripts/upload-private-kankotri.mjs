// One-off: copy private/kankotri/page-{4,5,6}.webp into the private "kankotri-private"
// Supabase Storage bucket, which the card route reads from in production.
// Uses the Storage REST API directly (supabase-js needs Node 22+ for WebSocket).
// Run from the repo root: node scripts/upload-private-kankotri.mjs
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);

const base = `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1`;
const key = env.SUPABASE_SECRET_KEY;
const auth = { apikey: key, Authorization: `Bearer ${key}` };
const bucket = "kankotri-private";

const created = await fetch(`${base}/bucket`, {
  method: "POST",
  headers: { ...auth, "Content-Type": "application/json" },
  body: JSON.stringify({ id: bucket, name: bucket, public: false }),
});
console.log("bucket:", created.status, await created.text());

for (const p of [4, 5, 6]) {
  const res = await fetch(`${base}/object/${bucket}/page-${p}.webp`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "image/webp", "x-upsert": "true" },
    body: readFileSync(`private/kankotri/page-${p}.webp`),
  });
  console.log(`page-${p}.webp:`, res.status, await res.text());
}

const check = await fetch(`${base}/bucket/${bucket}`, { headers: auth });
console.log("bucket is public:", (await check.json()).public);
