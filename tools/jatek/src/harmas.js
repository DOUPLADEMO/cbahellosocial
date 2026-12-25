// Hármasával: hármas kirakó igazi 3D hozzávalókkal, recept szerinti célokkal
import { THREE, C, Figure, Bits, lights, mesh, std, INK, item, geo, mat, calyx, glasses, logo3d, RoundedBoxGeometry, V, rnd, pick, lerp, blob } from './kit.js';
import { app, Game, hudBar, say, snd, $, modal, store, buzz } from './app.js';
const W = 7, H = 8, K = ['eper', 'kukorica', 'keksz', 'korte', 'hagyma', 'tej'];
const REC = [['Epres turmix', 22, { eper: 12, tej: 10 }], ['Keksz tejjel', 22, { keksz: 14, tej: 12 }], ['Körtés turmix', 22, { korte: 16, tej: 12 }], ['Hagymakrémleves', 22, { hagyma: 17, tej: 14 }], ['Kukoricakrémleves', 21, { kukorica: 18, tej: 12, hagyma: 8 }], ['Uzsonnásdoboz', 21, { korte: 14, keksz: 14, kukorica: 14 }], ['Nagybevásárlás', 24, { eper: 11, kukorica: 11, keksz: 11, korte: 11, hagyma: 11, tej: 11 }]];
export const recipe = l => { const [n, m, g] = REC[l % REC.length], r = l / REC.length | 0; return { name: n, moves: Math.max(16, m - r), goal: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v + r * 3])) }; };
export class Harmas extends Game {
  constructor(home, level = store.get('lvl', 0)) {
    super('harmas'); this.home = home; this.lvl = level; const s = this.s = app.scene(); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 100); this.R = recipe(level);
    lights(s, { pos: [3, 7, 13], size: 7.5, map: 1024, sun: 1.9, amb: 1.1 }); this.root = new THREE.Group(); s.add(this.root); this.bits = new Bits(s, 300);
    const tr = mesh(new RoundedBoxGeometry(W + .7, H + .7, .7, 6, .34), std(C.red, .4), 0, 0, -.62); this.root.add(tr);
    const cg = new RoundedBoxGeometry(.94, .94, .2, 3, .09), cm = new THREE.InstancedMesh(cg, std(0xffffff, .55), W * H), o = new THREE.Object3D(); cm.receiveShadow = true; for (let i = 0; i < W * H; i++) { o.position.copy(this.pos(i % W, i / W | 0)).setZ(-.3); o.updateMatrix(); cm.setMatrixAt(i, o.matrix); } this.root.add(cm);
    this.f = new Figure('eper'); this.f.scale.setScalar(.92); this.f.position.set(-1.9, H / 2 + .35, -.35); this.f.set('sit'); this.g = new Figure('kukorica'); this.g.scale.setScalar(.92); this.g.position.set(1.9, H / 2 + .35, -.35); this.g.set('sit'); this.root.add(this.f, this.g);
    this.selm = mesh(new THREE.TorusGeometry(.5, .035, 8, 4), INK, 0, 0, -.12, false); this.selm.geometry = new THREE.TorusGeometry(.47, .035, 8, 40); this.selm.visible = false; this.root.add(this.selm);
    this.score = 0; this.moves = this.R.moves; this.need = { ...this.R.goal }; this.idle = 0; this.time = 0; this.fill();
  }
  size(a) { const c = this.cam, t = Math.tan(c.fov * Math.PI / 360), hw = W / 2 + .5, up = 3.9, port = a < 1; const need = port ? Math.max(hw / (t * a), (H + up + .4) / 2 / t / .86) : (H + 4) / 2 / t; c.position.set(0, -4.2, need); this.root.position.y = port ? -1.75 : -1.15; c.lookAt(0, -.1, 0); }
  pos(x, y) { return V(x - (W - 1) / 2, y - (H - 1) / 2, 0); }
  token(k) { const g = new THREE.Group(), b = new THREE.Group(); let i; if (k === 'hello') { i = logo3d(); i.scale.setScalar(.92); } else { i = item(k); const s = { eper: .7, kukorica: .74, keksz: .78, korte: .74, hagyma: .72, tej: .72 }[k]; i.scale.setScalar(s); if (k === 'eper') i.position.y = -.07; if (k === 'tej') i.position.y = -.02; } b.add(i); g.add(b); g.b = b; g.k = k; g.ph = rnd(6.28); return g; }
  dress(t) { t.sp = true; const g = glasses(.62, .3); g.position.set(0, .1, .4); if (t.k === 'keksz' || t.k === 'tej') g.position.z = .3; t.b.add(g); t.gl = g; }
  fill() {
    this.b = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let k; do k = pick(K); while ((x > 1 && this.b[y * W + x - 1].k === k && this.b[y * W + x - 2].k === k) || (y > 1 && this.b[(y - 1) * W + x].k === k && this.b[(y - 2) * W + x].k === k)); const t = this.token(k); t.position.copy(this.pos(x, y)); this.root.add(t); this.b.push(t); }
    if (!this.move1()) { this.b.forEach(t => this.root.remove(t)); this.fill(); }
  }
  again() { const g = new Harmas(this.home, this.lvl); app.show(g); g.begin(true); }
  next() { const g = new Harmas(this.home, this.lvl + 1); app.show(g); g.begin(); }
  goals() { return Object.entries(this.R.goal).map(([k]) => `<span class="goal ${this.need[k] <= 0 ? 'ok' : ''}" data-g="${k}"><img src="${app.icon(k)}" alt="">${this.need[k] <= 0 ? '✓' : this.need[k]}</span>`).join(''); }
  async begin(skip) {
    this.off = true; this.over = true; if (!skip) await modal(`<h2>${this.R.name}</h2><p>${this.lvl ? 'Gyűjtsd össze a hozzávalókat.' : 'Húzz egymás mellé három egyformát. Négyből napszemüveges lesz, ötből HELLO! buborék: mindkettő nagyot takarít.'}</p><div class="goals">${this.goals()}</div><p><b>${this.moves} lépésed van</b></p><button class="btn" data-m="go">Mehet!</button>`);
    if (this.dead) return; this.over = false; hudBar(`<span class="num" id="mv">${this.moves}</span><div class="sub">lépés</div>`, `<div class="rec">${this.R.name}</div><div class="sub"><span id="sc">0</span> pont</div>`, `<div class="goals" id="gl">${this.goals()}</div>`); snd.music(0, 104); this.off = false;
  }
  cell(x, y) { const r = app.ray(x, y), t = (-r.origin.z + .2) / r.direction.z, p = r.at(t, V()).sub(this.root.position), i = Math.round(p.x + (W - 1) / 2), j = Math.round(p.y + (H - 1) / 2); return i >= 0 && j >= 0 && i < W && j < H ? j * W + i : -1; }
  down(x, y) { this.idle = 0; if (this.busy) return; const c = this.cell(x, y); this.st = c; if (this.sel >= 0 && c >= 0 && this.adj(this.sel, c)) { const a = this.sel; this.pickc(-1); this.st = -1; this.swap(a, c); } else this.pickc(c); }
  move(x, y, dx, dy) { if (this.busy || !(this.st >= 0)) return; const c = this.cell(x, y); if (c >= 0 && c !== this.st) { const a = this.st, X = a % W, Y = a / W | 0, h = Math.abs(dx) > Math.abs(dy), nx = X + (h ? Math.sign(dx) : 0), ny = Y - (h ? 0 : Math.sign(dy)); this.st = -1; this.pickc(-1); if (nx >= 0 && ny >= 0 && nx < W && ny < H) this.swap(a, ny * W + nx); } }
  pickc(c) { this.sel = c; this.selm.visible = c >= 0; if (c >= 0) { this.selm.position.copy(this.pos(c % W, c / W | 0)).setZ(-.15); snd.sfx.tap(); } }
  adj(a, b) { return Math.abs(a % W - b % W) + Math.abs((a / W | 0) - (b / W | 0)) === 1; }
  async swap(a, b) {
    this.busy = true; const B = this.b, A = B[a], D = B[b], p = A.position.clone(), q = D.position.clone(); snd.sfx.swap(); const go = (P, Q) => app.tween(.17, k => { A.position.lerpVectors(P, Q, k).setZ(.45 * Math.sin(k * 3.14)); D.position.lerpVectors(Q, P, k); }, 'inout');
    await go(p, q); B[a] = D; B[b] = A; let kill;
    if (A.k === 'hello' || D.k === 'hello') { kill = new Set([A.k === 'hello' ? b : a]); if (A.k === D.k) B.forEach((_, i) => kill.add(i)); else { const k = A.k === 'hello' ? D.k : A.k; B.forEach((t, i) => t.k === k && kill.add(i)); } say('HELLO!', true); snd.sfx.hello(); }
    else if (A.sp && D.sp) { kill = new Set(); const X = b % W, Y = b / W | 0; for (let d = -1; d <= 1; d++) for (let i = 0; i < 8; i++) { if (i < W && Y + d >= 0 && Y + d < H) kill.add((Y + d) * W + i); if (i < H && X + d >= 0 && X + d < W) kill.add(i * W + X + d); } say('Szemcsi a köbön!'); }
    if (!kill && !this.find().length) { snd.sfx.bad(); await go(q, p); B[a] = A; B[b] = D; this.busy = false; return; }
    this.moves--; $('#mv').textContent = this.moves; await this.solve(kill, b, a); if (this.dead) return;
    if (Object.values(this.need).every(v => v <= 0)) return this.win(); if (this.moves <= 0) return this.lose(); if (!this.move1()) await this.shuffle(); this.busy = false;
  }
  find() {
    const B = this.b, seen = {}, out = [], run = (i, d, n) => { let k = 1; while (k < n && B[i + k * d] && B[i + k * d].k === B[i].k) k++; return k; };
    const R = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!B[i] || B[i].k === 'hello') continue; if (!x || !B[i - 1] || B[i - 1].k !== B[i].k) { const n = run(i, 1, W - x); if (n > 2) R.push(Array.from({ length: n }, (_, k) => i + k)); } if (!y || !B[i - W] || B[i - W].k !== B[i].k) { const n = run(i, W, H - y); if (n > 2) R.push(Array.from({ length: n }, (_, k) => i + k * W)); } }
    for (const r of R) { const hit = out.find(g => r.some(i => g.c.has(i))); if (hit) { r.forEach(i => hit.c.add(i)); hit.max = Math.max(hit.max, r.length); hit.x = r.find(i => hit.o.has(i)) ?? hit.x; r.forEach(i => hit.o.add(i)); } else out.push({ c: new Set(r), o: new Set(r), max: r.length }); } return out;
  }
  async solve(kill, ...hot) {
    let ch = 0; const B = this.b;
    for (;;) {
      const gr = this.find(); if (!gr.length && !kill) break; const del = new Set(kill || []), born = [];
      for (const g of gr) { g.c.forEach(i => del.add(i)); if (g.c.size >= 4) { const at = hot.find(i => g.c.has(i)) ?? g.x ?? [...g.c][1]; born.push([at, g.max >= 5 ? 'hello' : B[at].k]); } }
      const q = [...del].filter(i => B[i] && B[i].sp), done = new Set(); let boom = 0; while (q.length) { const i = q.pop(); if (done.has(i)) continue; done.add(i); boom++; const X = i % W, Y = i / W | 0; for (let k = 0; k < W; k++) { const j = Y * W + k; if (!del.has(j)) { del.add(j); B[j] && B[j].sp && q.push(j); } } for (let k = 0; k < H; k++) { const j = k * W + X; if (!del.has(j)) { del.add(j); B[j] && B[j].sp && q.push(j); } } }
      if (boom) { snd.sfx.boom(); buzz(40); this.kick = 1; } else snd.sfx.pop(0, ch); const pts = del.size * 10 * (ch + 1); this.score += pts; $('#sc').textContent = this.score.toLocaleString('hu-HU');
      if (ch === 2) say('Szép!'); if (ch === 3) say('Ez igen!'); if (ch > 3) say('Menő!', true); if (ch > 1 || boom) { [this.f, this.g].forEach(f => { f.set('sitcheer'); f.mouth('open'); }); this.party = 1.3; }
      const go = [...del].map(i => [i, B[i]]).filter(a => a[1]), wp = V(); for (const [i, t] of go) { if (this.need[t.k] > 0) { this.need[t.k]--; const e = $(`[data-g=${t.k}]`); if (e) { e.lastChild.textContent = this.need[t.k] || '✓'; e.classList.add('hit'); setTimeout(() => e.classList.remove('hit'), 180); if (!this.need[t.k]) { e.classList.add('ok'); snd.sfx.good(6); } } } B[i] = null; t.getWorldPosition(wp).setZ(.6); this.bits.burst(wp, { eper: [0xd8251f, 0xffffff], kukorica: [0xf6c21a, 0xffffff], keksz: [0xb9793f, 0x4a2616], korte: [0x9db833, 0xffffff], hagyma: [0xd98a45, 0xffffff], tej: [0xffffff, 0xf1ece4, C.red], hello: [C.red, C.ink] }[t.k], 7, 3.2, .16, 8); }
      await app.tween(.2, k => go.forEach(([, t]) => { t.scale.setScalar(Math.max(.001, k < .3 ? 1 + k * .7 : 1.21 * (1 - (k - .3) / .7))); t.position.z = k * .8; }), 'lin'); go.forEach(([, t]) => this.root.remove(t)); if (this.dead) return;
      for (const [at, k] of born) { const t = this.token(k); if (k !== 'hello') this.dress(t); t.position.copy(this.pos(at % W, at / W | 0)); B[at] = t; this.root.add(t); snd.sfx.glass(); app.tween(.3, e => t.scale.setScalar(Math.max(.01, e)), 'back'); }
      const fall = []; for (let x = 0; x < W; x++) { let y0 = 0; for (let y = 0; y < H; y++) { const t = B[y * W + x]; if (t) { if (y !== y0) { B[y0 * W + x] = t; B[y * W + x] = null; fall.push([t, y0]); } y0++; } } for (let n = 0; y0 < H; y0++, n++) { const t = this.token(pick(K)); t.position.copy(this.pos(x, H + n + .3)); t.scale.setScalar(.001); this.root.add(t); B[y0 * W + x] = t; fall.push([t, y0, 1]); } }
      const fr = fall.map(([t]) => t.position.y); await app.tween(.34, k => fall.forEach(([t, y, nw], i) => { t.position.y = lerp(fr[i], y - (H - 1) / 2, k); t.position.z = 0; if (nw) t.scale.setScalar(t.position.y > H / 2 + .1 ? .001 : 1); t.sq = k > .85 ? (1 - k) * 1.2 : 0; }), 'in'); fall.forEach(([t]) => { t.scale.setScalar(1); t.sq = .16; }); if (this.dead) return; kill = null; hot = []; ch++;
    }
  }
  move1() { const B = this.b, T = (a, b) => { [B[a], B[b]] = [B[b], B[a]]; const r = this.find().length > 0; [B[a], B[b]] = [B[b], B[a]]; return r; }; for (let i = 0; i < W * H; i++) { if (B[i].k === 'hello') return [i, i % W ? i - 1 : i + 1]; if (i % W < W - 1 && T(i, i + 1)) return [i, i + 1]; if (i + W < W * H && T(i, i + W)) return [i, i + W]; } return null; }
  async shuffle() { say('Keverünk egyet'); const B = this.b; let n = 0; do { for (let i = B.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[B[i], B[j]] = [B[j], B[i]]; } } while ((this.find().length || !this.move1()) && ++n < 200); const fr = B.map(t => t.position.clone()); await app.tween(.6, k => B.forEach((t, i) => { t.position.lerpVectors(fr[i], this.pos(i % W, i / W | 0), k); t.position.z = Math.sin(k * 3.14) * 1.2; }), 'inout'); if (this.find().length) await this.solve(); }
  async win() { this.over = true; const pl = this.moves * 50; this.score += pl; [this.f, this.g].forEach(f => { f.set('sitcheer'); f.mouth('open'); }); this.party = 99; snd.sfx.win(); buzz([30, 50, 30, 50, 90]); say('HELLO!', true); for (let i = 0; i < 6; i++) app.tween(.01, () => {}, 'lin', i * .16).then(() => this.bits.burst(V(rnd(-3, 3), rnd(-2, 4), 1.6), [C.red, 0xffffff, C.ink], 26, 7, .2)); store.set('lvl', this.lvl + 1); await app.wait(1.7); if (!this.dead) this.finish({ title: `Kész: ${this.R.name.toLowerCase()}!`, text: this.moves ? `${this.moves} megmaradt lépés: +${pl} pont.` : 'Pont kijött.', score: this.score, next: 'Következő recept' }); }
  async lose() { this.over = true;[this.f, this.g].forEach(f => f.mouth('sad')); snd.sfx.lose(); await app.wait(.9); if (!this.dead) this.finish({ title: 'Elfogyott a lépés', text: 'Kevés hiányzott. Még egy kör?', extra: `<div class="goals">${this.goals()}</div>`, score: this.score }); }
  update(dt) {
    this.time += dt; this.idle += dt; this.f.update(dt); this.g.update(dt); this.bits.update(dt); if (this.party > 0 && (this.party -= dt) <= 0)[this.f, this.g].forEach(f => { f.set('sit'); f.mouth('smile'); });
    this.kick = Math.max(0, (this.kick || 0) - dt * 3); this.root.position.x = Math.sin(this.time * 60) * .06 * this.kick; const h = this.idle > 6 && !this.busy && !this.off ? (this.hint ||= this.move1()) : (this.hint = null);
    this.b.forEach((t, i) => { if (!t) return; const a = this.sel === i ? 1 : 0, hi = h && h.includes(i) ? Math.sin(this.time * 9) * .16 : 0; t.b.rotation.y = t.k === 'hello' ? Math.sin(this.time * 2.4) * .5 : .2 * Math.sin(this.time * 1.1 + t.ph) + a * .45 * Math.sin(this.time * 6); t.b.rotation.z = hi + (t.sp ? .1 * Math.sin(this.time * 5 + t.ph) : 0); t.sq = Math.max(0, (t.sq || 0) - dt * .9); t.b.scale.set(1 + t.sq, 1 - t.sq, 1 + t.sq); });
  }
}
