// Összerakja a játékot és jelszóval titkosítva a site/jatek mappába teszi.
// Használat: HJ_PASSWORD='…' node tools/jatek/build.mjs     (fejlesztéshez: node build.mjs --dev → dev/)
import { build } from 'esbuild'; import { readdirSync, writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib'; import { webcrypto as wc } from 'node:crypto'; import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const f = readdirSync('tex').filter(x => x.endsWith('.webp')).map(x => x.slice(0, -5));
writeFileSync('src/tex.gen.js', f.map((n, i) => `import t${i} from '../tex/${n}.webp';`).join('\n') + `\nexport const TEX = {${f.map((n, i) => `${n}: t${i}`).join(',')}};\n`);
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2021', loader: { '.webp': 'dataurl', '.svg': 'text', '.css': 'text' }, legalComments: 'none' });
const js = r.outputFiles[0].contents; console.log('js', (js.length / 1024 | 0) + ' kB');
if (process.argv.includes('--dev')) { mkdirSync('dev', { recursive: true }); writeFileSync('dev/a.js', js); writeFileSync('dev/index.html', '<!DOCTYPE html><html lang="hu"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><script src="a.js"></script>'); process.exit(); }
const pw = process.env.HJ_PASSWORD; if (!pw) throw Error("Add meg: HJ_PASSWORD='…'");
const norm = pw.trim().toLowerCase(), it = 600000, salt = wc.getRandomValues(new Uint8Array(16)), iv = wc.getRandomValues(new Uint8Array(12));
const k = await wc.subtle.importKey('raw', new TextEncoder().encode(norm), 'PBKDF2', false, ['deriveKey']);
const key = await wc.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const enc = new Uint8Array(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, gzipSync(js, { level: 9 })));
const O = '../../site/jatek/'; mkdirSync(O, { recursive: true });
writeFileSync(O + 'jatek.bin', Buffer.concat([salt, iv, enc])); const v = Buffer.from(iv).toString('hex').slice(0, 8);
writeFileSync(O + 'index.html', readFileSync('gate.html', 'utf8').replaceAll('%V%', v)); console.log('bin', (enc.length / 1024 | 0) + ' kB');
