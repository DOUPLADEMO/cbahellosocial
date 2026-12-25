import css from './style.css';
import { THREE, C, Figure, Bits, lights, mesh, logo3d, V, rnd, lerp, damp, item, blob, flat } from './kit.js';
import { app, $, snd, store, SND, GL, hud, closeModal, buzz } from './app.js';
import { Polc } from './polc.js'; import { Harmas } from './harmas.js'; import { Tal } from './tal.js';
const GAMES = [{ id: 'polc', n: 'Polcfutam', t: 'Háttal görkorizik a polcok között, és közben téged néz.', K: Polc, k: 'eper', g: 'roller' }, { id: 'harmas', n: 'Hármasával', t: 'Húzz össze három egyformát. Négyből napszemüveges lesz.', K: Harmas, k: 'keksz' }, { id: 'tal', n: 'Egy tálba', t: 'Kapd el a hozzávalókat, és kész a palacsinta.', K: Tal, k: 'tal' }];
let at = store.get('at', 0);
class Hub {
  constructor() {
    const s = this.s = app.scene(); this.cam = new THREE.PerspectiveCamera(32, 1, .1, 80); lights(s, { pos: [3.5, 9, 7], size: 7, sun: 2, amb: 1.2 }); const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .13 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
    this.logo = logo3d(); s.add(this.logo); this.bits = new Bits(s, 160); this.a = at; this.t = 0; this.ring = new THREE.Group(); s.add(this.ring);
    this.f = GAMES.map((g, i) => { const f = new Figure(g.k, g.g), h = new THREE.Group(); h.add(f, blob(2.5, 1.6)); if (g.id === 'harmas') { const o = [['eper', -1.25, .42, .5], ['kukorica', 1.2, .42, .45], ['korte', 1.55, .45, -.45], ['hagyma', -1.6, .42, -.4]].map(([k, x, y, z]) => { const m = item(k); m.scale.setScalar(.82); m.position.set(x, y, z); h.add(m); return m; }); h.items = o; } if (g.id === 'tal') { h.items = ['tojas', 'eper', 'tej', 'csoki'].map((k, j) => { const m = item(k); m.scale.setScalar(.62); h.add(m); m.fall = j / 4; return m; }); } h.f = f; this.ring.add(h); return h; }); this.pick(at, true);
  }
  size(a) { const p = a < .85, l = a > 1.6 && app.h < 520; this.l = l; this.cam.position.set(l ? 2.5 : 0, 2.4, p ? Math.max(13.4, 6.2 / a) : l ? 11.5 : 15.5); this.look = p ? .8 : l ? 1.5 : .75; this.cam.lookAt(l ? 2.5 : 0, this.look, 0); this.logo.scale.setScalar(p ? 2.65 : l ? 2.5 : 2.7); this.ly = p ? 3.72 : l ? 3.35 : 3.45; if (!p && !l) this.cam.lookAt(0, this.look = .3, 0); }
  pick(i, q) { at = (i + 3) % 3; store.set('at', at); const g = GAMES[at], h = $('#hub'); $('h1', h).textContent = g.n; $('p', h).textContent = g.t; const b = store.get('best-' + g.id, 0); $('.best', h).textContent = b ? `Rekord: ${b.toLocaleString('hu-HU')}` : ''; h.querySelectorAll('.dots button').forEach((d, j) => d.setAttribute('aria-current', j === at)); this.f.forEach((o, j) => { o.f.set(j === at ? (g.k === 'tal' ? 'carry' : 'wave') : 'idle'); o.f.mouth(j === at ? 'open' : 'smile'); }); if (!q) snd.sfx.move(); }
  swipe(d) { if (d === 'left') this.pick(at + 1); if (d === 'right') this.pick(at + 2); }
  tap(x, y) { const h = app.ray(x, y, this.f); if (!h.length) return; let o = h[0].object; while (o && !this.f.includes(o)) o = o.parent; const i = this.f.indexOf(o); if (i !== at) return this.pick(i); o.f.set('cheer'); snd.sfx.good(4); buzz(20); this.bits.burst(V(0, 2.4, .8), [C.red, C.ink, 0xffffff], 22, 5, .15); clearTimeout(this.ct); this.ct = setTimeout(() => o.f.set(GAMES[at].k === 'tal' ? 'carry' : 'wave'), 1500); }
  update(dt) {
    this.t += dt; const t = this.t; let d = at - this.a; d -= Math.round(d / 3) * 3; this.a += d * (1 - Math.exp(-7 * dt)); this.logo.position.set(this.l ? -.0 : 0, this.ly + .06 * Math.sin(t * 1.5), -1.6); this.logo.rotation.set(-.06 + .03 * Math.sin(t * 1.1), .16 * Math.sin(t * .8), -.03); this.bits.update(dt);
    this.f.forEach((h, i) => { let k = i - this.a; k -= Math.round(k / 3) * 3; const an = k * 2.0944, R = 2.7; h.position.set(Math.sin(an) * R * (app.asp < .85 ? .92 : 1.25), 0, (Math.cos(an) - 1) * R * 1.15); h.rotation.y = -an * .12 + (i === at ? .18 * Math.sin(t * .9) : 0); const z = 1 - Math.min(1, Math.abs(k)) * .22; h.scale.setScalar(z * 1.1); if (GAMES[i].k === 'tal') h.f.vx = i === at ? Math.sin(t * 2.2) * .5 : 0; h.f.update(dt);
      if (h.items) h.items.forEach((m, j) => { if (m.fall !== undefined) { const q = (m.fall + t * .22) % 1; m.visible = i === at; m.position.set((j - 1.5) * .34, 4.6 - q * 3, .1); m.rotation.set(0, t + j, t * .8 + j); m.scale.setScalar(.62 * Math.min(1, (1 - q) * 5, q * 6)); } else { m.rotation.y = Math.sin(t * 1.3 + j) * .4; m.position.y = .42 + (i === at ? .16 * Math.abs(Math.sin(t * 3 + j)) : 0); } }); });
  }
  end() { clearTimeout(this.ct); }
}
function home() { closeModal(); hud().innerHTML = ''; hud().style.display = 'none'; $('#hub').classList.add('on'); app.show(new Hub()); snd.music(0, 100); snd.speed(100); history.replaceState(null, '', location.pathname); }
function play(i) { $('#hub').classList.remove('on'); hud().style.display = ''; hud().innerHTML = ''; const g = new GAMES[i].K(home); app.show(g); g.begin(); history.replaceState(null, '', '#' + GAMES[i].id); }
(async () => {
  const st = document.createElement('style'); st.textContent = css; document.head.append(st); if (!$('link[data-f]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.f = 1; l.href = 'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@500;700;800;900&display=swap'; document.head.append(l); }
  document.body.innerHTML = `<canvas id="c" tabindex="-1" aria-label="Játéktér"></canvas><div id="hud"></div><main id="hub"><div class="top">${SND()}</div><div class="sel"><h1></h1><p></p><button class="btn" id="play">Játék</button><div class="sub best"></div><div class="dots">${GAMES.map((g, i) => `<button data-i="${i}" aria-label="${g.n}">${GL}</button>`).join('')}</div><div class="ai">AI-val készült képekkel · DOUPLA, belső bemutató</div></div></main><div id="modal"></div>`;
  $('#play').onclick = () => { snd.wake(); snd.sfx.tap(); play(at); }; document.querySelectorAll('.dots button').forEach(b => b.onclick = () => { snd.wake(); app.cur.pick(+b.dataset.i); });
  try { await Promise.race([document.fonts.load('900 40px "Fira Sans"'), new Promise(r => setTimeout(r, 1800))]); } catch (e) {}
  try { await app.init($('#c')); } catch (e) { console.error(e); document.body.innerHTML = '<p style="padding:40px;font-size:20px">Ehhez a játékhoz WebGL kell, és ez a böngésző most nem adja. Próbáld meg Chrome-ban vagy Safariban.</p>'; return; }
  window.__hj = { app, play, home, THREE }; const i = GAMES.findIndex(g => '#' + g.id === location.hash); i >= 0 ? play(i) : home(); if (!window.__still) app.start();
})();
