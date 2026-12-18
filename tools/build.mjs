#!/usr/bin/env node
// Titkosított build: content/ -> site/vault/
// A posztadatokat és minden képet AES-GCM-mel titkosítja, a kulcsot a jelszóból
// PBKDF2-vel (SHA-256) származtatja. A site/ mappában így nincs olvasható tartalom.
//
// Használat:  HS_PASSWORD='...' node tools/build.mjs
import { webcrypto as crypto } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CONTENT = path.join(ROOT, "content");
const SITE = path.join(ROOT, "site");
const VAULT = path.join(SITE, "vault");
const ITER = 250000;

const password = process.env.HS_PASSWORD;
if (!password) {
  console.error("Hiányzik a jelszó: HS_PASSWORD='...' node tools/build.mjs");
  process.exit(1);
}

const enc = new TextEncoder();
const hex = (buf) => Buffer.from(buf).toString("hex");

// A só fix marad, amíg a jelszó nem változik, így a régi munkamenetek kulcsa érvényes marad.
const cfgPath = path.join(SITE, "config.js");
let salt;
const prev = fs.existsSync(cfgPath) ? fs.readFileSync(cfgPath, "utf8") : "";
const m = prev.match(/salt:\s*"([0-9a-f]{32})"/);
// Új jelszónál: HS_NEW_SALT=1 (ekkor mindenkinek újra be kell lépnie).
if (m && !process.env.HS_NEW_SALT) salt = Buffer.from(m[1], "hex");
else salt = Buffer.from(crypto.getRandomValues(new Uint8Array(16)));

const baseKey = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey(
  { name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" },
  baseKey, { name: "AES-GCM", length: 256 }, false, ["encrypt"]
);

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
  media[rel] = { f: "i/" + name, t: ext === ".png" ? "image/png" : "image/jpeg" };
}

for (const p of posts) {
  await addMedia(p.image);
  await addMedia(p.thumb);
  for (const s of p.slides || []) {
    await addMedia(s);
    await addMedia(s.replace("img/posts/", "img/thumbs/"));
  }
}
for (const f of fs.readdirSync(path.join(CONTENT, "img/brand"))) await addMedia("img/brand/" + f);

const meta = JSON.parse(fs.readFileSync(path.join(CONTENT, "meta.json"), "utf8"));
const bundle = { builtAt: new Date().toISOString(), meta, posts, media };
fs.writeFileSync(path.join(VAULT, "data.bin"), await seal(enc.encode(JSON.stringify(bundle))));

// config.js: csak a nem titkos beállítások. A Supabase-adatokat a build megtartja.
const sbUrl = (prev.match(/supabaseUrl:\s*"([^"]*)"/) || [])[1] || "";
const sbKey = (prev.match(/supabaseAnonKey:\s*"([^"]*)"/) || [])[1] || "";
fs.writeFileSync(cfgPath, `// Generálta: tools/build.mjs (${bundle.builtAt}). A Supabase-sorokat kézzel is kitöltheted.
window.HS_CONFIG = {
  salt: "${hex(salt)}",
  iterations: ${ITER},
  supabaseUrl: "${sbUrl}",
  supabaseAnonKey: "${sbKey}",
  pollSeconds: 15
};
`);

const size = fs.readdirSync(path.join(VAULT, "i")).reduce((a, f) => a + fs.statSync(path.join(VAULT, "i", f)).size, 0);
console.log(`Kész: ${posts.length} poszt, ${Object.keys(media).length} kép (${(size / 1048576).toFixed(1)} MB) titkosítva.`);
