#!/usr/bin/env node
// Titkosított build: content/ -> site/vault/
// A posztadatokat és minden képet AES-256-GCM-mel titkosítja egy véletlen kulccsal.
// A site/ mappában így nincs olvasható tartalom.
//
// Használat:  HS_KEY_B64='...' node tools/build.mjs
// A kulcs a Supabase hs_content_key táblájában van (select key_b64 from hs_content_key;).
// Belépés után a böngésző onnan kéri le, ezért a két helyen ugyanannak kell lennie.
import { webcrypto as crypto } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CONTENT = path.join(ROOT, "content");
const SITE = path.join(ROOT, "site");
const VAULT = path.join(SITE, "vault");

const keyB64 = process.env.HS_KEY_B64;
if (!keyB64) {
  console.error("Hiányzik a kulcs: HS_KEY_B64='...' node tools/build.mjs (Supabase: select key_b64 from hs_content_key;)");
  process.exit(1);
}
const enc = new TextEncoder();
const hex = (buf) => Buffer.from(buf).toString("hex");
const rawKey = Buffer.from(keyB64, "base64");
if (rawKey.length !== 32) { console.error("A kulcs nem 32 bájtos."); process.exit(1); }
const key = await crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, ["encrypt"]);
const cfgPath = path.join(SITE, "config.js");
const prev = fs.existsSync(cfgPath) ? fs.readFileSync(cfgPath, "utf8") : "";
// Fájlnév-só: a titkosított képek neve ne árulja el a posztazonosítót.
const salt = Buffer.from((await crypto.subtle.digest("SHA-256", Buffer.concat([Buffer.from("hs-names:"), rawKey]))).slice(0, 16));

async function seal(bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes);
  return Buffer.concat([Buffer.from(iv), Buffer.from(ct)]);
}

// Fájlnév a tartalomból (nem árulja el a posztazonosítót)
async function vaultName(rel) {
  const h = await crypto.subtle.digest("SHA-256", enc.encode(hex(salt) + ":" + rel));
  return hex(h).slice(0, 24) + ".bin";
}

fs.rmSync(VAULT, { recursive: true, force: true });
fs.mkdirSync(path.join(VAULT, "i"), { recursive: true });

const posts = JSON.parse(fs.readFileSync(path.join(CONTENT, "posts.json"), "utf8"));
const media = {};
async function addMedia(rel) {
  if (!rel || media[rel]) return;
  const file = path.join(CONTENT, rel);
  if (!fs.existsSync(file)) { console.warn("Hiányzó kép:", rel); return; }
  const name = await vaultName(rel);
  fs.writeFileSync(path.join(VAULT, "i", name), await seal(fs.readFileSync(file)));
  const ext = path.extname(rel).toLowerCase();
  const types = { ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4" };
  media[rel] = { f: "i/" + name, t: types[ext] || "image/jpeg" };
}

for (const p of posts) {
  await addMedia(p.image);
  await addMedia(p.thumb);
  await addMedia(p.video);
  for (const c of p.compare || []) await addMedia(c);
  for (const s of p.slides || []) {
    await addMedia(s);
    await addMedia(s.replace("img/posts/", "img/thumbs/"));
  }
}
for (const f of fs.readdirSync(path.join(CONTENT, "img/brand"))) await addMedia("img/brand/" + f);

const meta = JSON.parse(fs.readFileSync(path.join(CONTENT, "meta.json"), "utf8"));
const stratPath = path.join(CONTENT, "strategy.json");
const strategy = fs.existsSync(stratPath) ? JSON.parse(fs.readFileSync(stratPath, "utf8")) : null;
const bundle = { builtAt: new Date().toISOString(), meta, posts, media, strategy };
fs.writeFileSync(path.join(VAULT, "data.bin"), await seal(enc.encode(JSON.stringify(bundle))));

// config.js: csak nyilvános beállítások (a Supabase publishable kulcs nyilvános, a jogosultságot az RLS adja).
const sbUrl = (prev.match(/supabaseUrl:\s*"([^"]*)"/) || [])[1] || "";
const sbKey = (prev.match(/supabaseAnonKey:\s*"([^"]*)"/) || [])[1] || "";
fs.writeFileSync(cfgPath, `// Generálta: tools/build.mjs (${bundle.builtAt}).
window.HS_CONFIG = {
  supabaseUrl: "${sbUrl}",
  supabaseAnonKey: "${sbKey}",
  pollSeconds: 30
};
`);

const size = fs.readdirSync(path.join(VAULT, "i")).reduce((a, f) => a + fs.statSync(path.join(VAULT, "i", f)).size, 0);
console.log(`Kész: ${posts.length} poszt, ${Object.keys(media).length} kép (${(size / 1048576).toFixed(1)} MB) titkosítva.`);
