// Motor: renderer, bemenet, tweenek, ikonok, felület
import { THREE, lights, loadTextures, item, C, clamp } from './kit.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as snd from './audio.js';
export { snd };
export const $ = (s, r = document) => r.querySelector(s);
export const store = { get(k, d) { try { const v = localStorage.getItem('hj-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('hj-' + k, JSON.stringify(v)); } catch (e) {} } };
export const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = { out: t => 1 - Math.pow(1 - t, 3), inout: t => t * t * (3 - 2 * t), back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), in: t => t * t, lin: t => t };

class App {
  async init(el, onP) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
    this.dpr = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(this.dpr); this.el = el; this.tw = []; this.ic = {};
    const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    await loadTextures(Math.min(8, r.capabilities.getMaxAnisotropy())); onP && onP();
    this.size(); addEventListener('resize', () => this.size()); this.input();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { snd.hush(true); this.cur && this.cur.hide && this.cur.hide(); } else snd.hush(false); });
  }
  scene(bg = C.cream) { const s = new THREE.Scene(); s.background = new THREE.Color(bg); s.environment = this.env; s.environmentIntensity = .55; return s; }
  size() { this.w = innerWidth; this.h = innerHeight; this.r.setSize(this.w, this.h, false); this.asp = this.w / this.h; const c = this.cur; if (c) { c.cam.aspect = this.asp; c.size && c.size(this.asp); c.cam.updateProjectionMatrix(); } }
  show(g) { const o = this.cur; this.tw.length = 0; this.cur = g; this.size(); if (o) { o.dead = true; o.end && o.end(); o.s.traverse(m => { if (m.isInstancedMesh) m.dispose(); if (m.isLight && m.shadow && m.shadow.map) m.shadow.map.dispose(); }); } }
  start() { let last = performance.now(), slow = 0; const f = now => { this.raf = requestAnimationFrame(f); const d = (now - last) / 1000; last = now; if (document.hidden) return; if (d < .2) { slow = slow * .97 + (d > .026 ? 1 : 0) * .03; if (slow > .7 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - .35); this.r.setPixelRatio(this.dpr); this.size(); slow = 0; } } this.step(Math.min(d, .05)); this.draw(); }; this.raf = requestAnimationFrame(f); }
  stop() { cancelAnimationFrame(this.raf); }
  step(dt) { for (const t of [...this.tw]) { t.t += dt; const k = clamp((t.t - t.d) / t.n, 0, 1); if (t.t >= t.d) t.f(t.e(k), k); if (k >= 1) { this.tw.splice(this.tw.indexOf(t), 1); t.r(); } } this.cur && this.cur.update(dt); }
  draw() { this.cur && this.r.render(this.cur.s, this.cur.cam); }
  tween(n, f, e = 'out', d = 0) { return new Promise(r => this.tw.push({ t: 0, n, f, e: EASE[e], d, r })); }
  wait(n) { return this.tween(n, () => {}); }
  input() {
    const e = this.el; let s = null; const c = (n, ...a) => this.cur && !this.cur.off && this.cur[n] && this.cur[n](...a);
    e.addEventListener('pointerdown', p => { snd.wake(); s = { x: p.clientX, y: p.clientY, id: p.pointerId, sw: false }; try { e.setPointerCapture(p.pointerId); } catch (_) {} c('down', p.clientX, p.clientY); });
    e.addEventListener('pointermove', p => { if (!s || p.pointerId !== s.id) return; const dx = p.clientX - s.x, dy = p.clientY - s.y; c('move', p.clientX, p.clientY, dx, dy); if (!s.sw && Math.max(Math.abs(dx), Math.abs(dy)) > 26) { s.sw = true; c('swipe', Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); } });
    const up = p => { if (!s) return; const a = s; s = null; c('up', p.clientX, p.clientY); if (!a.sw) c('tap', p.clientX, p.clientY); }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', () => { s = null; c('up'); });
    addEventListener('keydown', k => { const m = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ' ': 'up', ArrowDown: 'down', s: 'down' }[k.key]; if (k.key === 'Escape' && this.cur && this.cur.hide) return this.cur.hide(); if (m && !(k.key === ' ' && k.target.closest && k.target.closest('button'))) { if (this.cur && this.cur.isGame) k.preventDefault(); snd.wake(); c('key', m, true, k.repeat); if (!k.repeat) c('swipe', m); } });
    addEventListener('keyup', k => { const m = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' }[k.key]; m && c('key', m, false); });
  }
  ray(x, y, list) { this.rc ||= new THREE.Raycaster(); this.rc.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cur.cam); return list ? this.rc.intersectObjects(list, true) : this.rc.ray; }
  /** háromdimenziós tárgyból kis kép a felülethez */
  icon(n) {
    if (this.ic[n]) return this.ic[n]; const z = 144;
    if (!this.is) { this.is = new THREE.Scene(); this.is.environment = this.env; this.is.environmentIntensity = .6; lights(this.is, { size: 2, map: 256 }); this.icam = new THREE.PerspectiveCamera(24, 1, .1, 20); this.icam.position.set(.7, .5, 4); this.icam.lookAt(0, 0, 0); this.rt = new THREE.WebGLRenderTarget(z, z, { samples: 4 }); }
    const o = item(n), b = new THREE.Box3().setFromObject(o), v = b.getSize(new THREE.Vector3()), k = 1.42 / Math.max(v.x, v.y); o.scale.setScalar(k); b.getCenter(o.position).multiplyScalar(-k); this.is.add(o);
    const r = this.r, px = new Uint8Array(z * z * 4), a = r.getClearAlpha(); r.setClearAlpha(0); r.setRenderTarget(this.rt); r.clear(); r.render(this.is, this.icam); r.readRenderTargetPixels(this.rt, 0, 0, z, z, px); r.setRenderTarget(null); r.setClearAlpha(a); this.is.remove(o);
    const c = document.createElement('canvas'); c.width = c.height = z; const x = c.getContext('2d'), im = x.createImageData(z, z); for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) { const q = (j * z + i) * 4, w = ((z - 1 - j) * z + i) * 4, al = px[q + 3] / 255 || 1; for (let m = 0; m < 3; m++) { const l = px[q + m] / 255 / al; im.data[w + m] = 255 * (l <= .0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - .055); } im.data[w + 3] = px[q + 3]; } x.putImageData(im, 0, 0);
    return this.ic[n] = c.toDataURL();
  }
}
export const app = new App();

/* ---- felület ---- */
export const GL = '<svg viewBox="-12 -10 124 46" aria-hidden="true"><path d="M-3.5-3H47.5C47.5 11 45.5 23 37 27 29 30 17 30 10.500 26.500 3 22.500-2 10-3.500-3ZM103.500-3H52.500C52.500 11 54.500 23 63 27 71 30 83 30 89.500 26.500 97 22.500 102 10 103.500-3Z"/><path d="M-4.500-7.500C5-5 30-4.500 50-4.500S95-5 104.500-7.500L103.400-2 56 5.200H44L-3.400-2Z"/><path d="M-3-1-10 2M103-1 110 2" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/></svg>';
const I = { pause: '<svg viewBox="0 0 24 24"><path d="M7 5v14M17 5v14"/></svg>', on: '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>', no: '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>' };
export const hud = () => $('#hud');
export function hudBar(left = '', mid = '', under = '') { hud().innerHTML = `<div class="bar"><div class="l">${left}</div><div class="m">${mid}</div><div class="r"><button class="ico" data-a="snd" aria-label="Hang">${snd.isOn() ? I.on : I.no}</button><button class="ico" data-a="pause" aria-label="Szünet">${I.pause}</button></div></div>${under}<div id="say" aria-live="polite"></div>`; }
export const lives = n => `<span class="lives" role="img" aria-label="${n} élet">${[0, 1, 2].map(i => `<i class="${i < n ? '' : 'no'}">${GL}</i>`).join('')}</span>`;
let sayT; export function say(t, big = false) { const e = $('#say'); if (!e) return; e.innerHTML = `<b class="${big ? 'big' : ''}">${t}</b>`; clearTimeout(sayT); sayT = setTimeout(() => { e.innerHTML = ''; }, big ? 1500 : 1000); }
export function modal(html, acts = {}) {
  const m = $('#modal'); m.innerHTML = `<div class="card">${html}</div>`; m.classList.add('on'); hud().inert = true; const b = $('button', m); b && b.focus({ preventScroll: true });
  return new Promise(r => { m.onclick = e => { const a = e.target.closest('[data-m]'); if (!a) return; snd.wake(); snd.sfx.tap(); if (a.dataset.keep !== undefined) { acts[a.dataset.m] && acts[a.dataset.m](a); return; } closeModal(); r(a.dataset.m); }; });
}
export function closeModal() { const m = $('#modal'); m.classList.remove('on'); m.innerHTML = ''; hud().inert = false; }
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return; snd.wake(); if (a.dataset.a === 'snd') { const o = snd.toggle(); document.querySelectorAll('[data-a=snd]').forEach(b => b.innerHTML = o ? I.on : I.no); } else if (a.dataset.a === 'pause') app.cur && app.cur.hide && app.cur.hide(); });
export const SND = () => `<button class="ico" data-a="snd" aria-label="Hang">${snd.isOn() ? I.on : I.no}</button>`;
/** közös alap a játékokhoz */
export class Game {
  constructor(id) { this.id = id; this.isGame = true; this.best = store.get('best-' + id, 0); this.off = true; }
  async hide() { if (this.off || this.over) return; this.off = true; const a = await modal(`<h2>Szünet</h2><p>Itt megvárunk.</p><button class="btn" data-m="go">Folytatom</button><button class="btn ghost" data-m="re">Újrakezdem</button><button class="btn ghost" data-m="home">Játékok</button>`); if (a === 'go') this.off = false; else this.nav(a); }
  nav(a) { a === 're' ? this.again() : this.home(); }
  async finish({ title, text, score, extra = '', next }) { this.over = true; this.off = true; const rec = score > this.best; if (rec) store.set('best-' + this.id, score); const a = await modal(`<h2>${title}</h2>${text ? `<p>${text}</p>` : ''}<div class="score"><b>${score.toLocaleString('hu-HU')}</b><span>${rec ? 'Új rekord!' : 'Rekord: ' + this.best.toLocaleString('hu-HU')}</span></div>${extra}${next ? `<button class="btn" data-m="next">${next}</button>` : ''}<button class="btn ${next ? 'ghost' : ''}" data-m="re">Még egyszer</button><button class="btn ghost" data-m="home">Játékok</button>`); a === 'next' ? this.next() : this.nav(a); }
}
