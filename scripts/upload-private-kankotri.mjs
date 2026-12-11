// One-off: copy private/kankotri/page-{4,5,6}.webp into the private "kankotri-private"
// Supabase Storage bucket, which the card route reads from in production.
// Run from the repo root: node scripts/upload-private-kankotri.mjs
import { createClient } from "@supabase/supabase-js";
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

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});
const bucket = "kankotri-private";

const { error: bucketError } = await sb.storage.createBucket(bucket, { public: false });
console.log("bucket:", bucketError ? bucketError.message : "created (private)");

for (const p of [4, 5, 6]) {
  const { error } = await sb.storage
    .from(bucket)
    .upload(`page-${p}.webp`, readFileSync(`private/kankotri/page-${p}.webp`), {
      contentType: "image/webp",
      upsert: true,
    });
  console.log(`page-${p}.webp:`, error ? error.message : "uploaded");
}
