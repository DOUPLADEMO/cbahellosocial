// Polcfutam: háromsávos végtelen futam a bolt polcai között, a figura végig ránk néz
import { THREE, C, Figure, Bits, lights, mesh, std, flat, INK, geo, mat, item, ITEM, can, canParts, logo3d, tex, aspect, canvasTex, RoundedBoxGeometry, V, rnd, pick, lerp, damp, clamp, blob } from './kit.js';
import { app, Game, hudBar, lives, say, snd, $, modal, store, buzz, calm, hud } from './app.js';
const LANE = 1.75, LET = ['H', 'E', 'L', 'L', 'O', '!'], GEAR = { eper: 'roller', kukorica: 'board', keksz: null };
const PROD = ['finomliszt', 'p_eperlevel', 'can', 'p_borso', 'retesliszt', 'p_csiga', 'p_paradicsom', 'buzadara', 'p_boglyas', 'p_cernacska', 'p_tarhonya', 'p_eperszalag'];
const PH = n => n === 'can' ? 1 : n === 'p_borso' ? 1.2 : n === 'p_paradicsom' ? 1.05 : /^p_/.test(n) ? 1.3 : 1.25;
const PICK = ['finomliszt', 'retesliszt', 'buzadara', 'eperlevel', 'csiga', 'boglyas', 'cernacska', 'tarhonya', 'konzerv', 'borso', 'suritett'];
export class Polc extends Game {
  constructor(home) {
    super('polc'); this.home = home; const s = this.s = app.scene(0xf8f4ed); s.fog = new THREE.Fog(0xf8f4ed, 32, 60); this.bg = new THREE.Color(0xf8f4ed);
    this.cam = new THREE.PerspectiveCamera(50, 1, .1, 90); this.sun = lights(s, { pos: [2.6, 12, 2], size: 9, map: 1024, sun: 1.9, amb: 1.3 }); this.sun.target.position.set(0, 0, -5);
    this.bits = new Bits(s, 260); this.world(); this.who = store.get('who', 'eper'); this.hero();
    this.obs = []; this.pool = {}; this.coins = []; this.reset();
  }
  size(a) { const p = a < 1; this.cam.fov = p ? 58 : 46; this.cy = p ? 3.9 : 3.5; this.cz = p ? 6.7 : 6.6; }
  end() { document.body.classList.remove('hm'); }
  again() { const g = new Polc(this.home); app.show(g); g.begin(true); }
  hero() { if (this.f) this.s.remove(this.f); const f = this.f = new Figure(this.who, GEAR[this.who]); f.scale.setScalar(.98); f.set(this.run()); this.s.add(f); }
  run() { return { eper: 'roller', kukorica: 'board', keksz: 'run' }[this.who]; }
  reset() { this.x = 0; this.lane = 0; this.y = 0; this.vy = 0; this.jumps = 0; this.duck = 0; this.dist = 0; this.v = 11; this.life = 3; this.pts = 0; this.nCoin = 0; this.combo = 0; this.let = 0; this.hello = 0; this.inv = 0; this.nextO = 34; this.nextL = 70; this.nextP = 45; this.shake = 0; this.time = 0; this.scr = 0; }
  world() {
    const s = this.s, L = this.PER = 24, W = 3.55, shelf = this.shelf = new THREE.Group(); s.add(shelf);
    this.ft = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#fbf9f5'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ddd3c4'; x.lineWidth = 4; for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(i * 256, 0); x.lineTo(i * 256, h); x.moveTo(0, i * 256); x.lineTo(w, i * 256); x.stroke(); } }); this.ft.wrapS = this.ft.wrapT = THREE.RepeatWrapping; this.ft.repeat.set(5, 42); this.ft.anisotropy = 8;
    this.fm = new THREE.MeshStandardMaterial({ map: this.ft, roughness: .32, envMapIntensity: .5 }); const fl = mesh(new THREE.PlaneGeometry(10, 84), this.fm, 0, 0, -30); fl.rotation.x = -Math.PI / 2; fl.castShadow = false; s.add(fl);
    this.lm = flat(C.red); for (const x of [-LANE * 1.5, LANE * 1.5]) { const m = mesh(new THREE.PlaneGeometry(.09, 84), this.lm, x, .01, -30, false); m.rotation.x = -Math.PI / 2; s.add(m); }
    const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(.07, 1.1).rotateX(-Math.PI / 2), flat(0xe0d6c8), 80), o = new THREE.Object3D(); let q = 0; for (const x of [-LANE / 2, LANE / 2]) for (let i = 0; i < 40; i++) { o.position.set(x, .012, 10 - i * 2.4); o.updateMatrix(); dash.setMatrixAt(q++, o.matrix); } shelf.add(dash);
    // polcrendszer: 24 egységenként ismétlődik
    const TOT = L * 3, z0 = 14, H = [.18, 1.62, 3.06], white = std(0xffffff, .6), red = this.rm = std(C.red, .45), dark = std(C.wood, .55);
    for (const sd of [-1, 1]) {
      const bk = mesh(new THREE.BoxGeometry(.1, 5.2, TOT), white, sd * (W + 1.15), 2.6, z0 - TOT / 2); bk.castShadow = false; s.add(bk);
      H.forEach((y, i) => { const b = mesh(new THREE.BoxGeometry(1.15, .09, TOT), dark, sd * (W + .57), y - .05, z0 - TOT / 2); b.castShadow = i < 1; s.add(b); const r = mesh(new THREE.BoxGeometry(.05, .2, TOT), red, sd * (W - .02), y - .06, z0 - TOT / 2); r.castShadow = false; s.add(r); });
      const t = mesh(new THREE.BoxGeometry(1.25, .55, TOT), red, sd * (W + .57), 4.85, z0 - TOT / 2); t.castShadow = false; s.add(t);
      for (let i = 0; i < 12; i++) { const p = mesh(new THREE.BoxGeometry(.08, 4.7, .08), white, sd * (W + .02), 2.35, z0 - 3 - i * L / 4); p.castShadow = false; shelf.add(p); const g = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * aspect('logow') * .6, .72), new THREE.MeshBasicMaterial({ map: tex('logow'), transparent: true, toneMapped: false })); if (i % 2) { g.position.set(sd * (W - .07), 4.86, z0 - 6 - i * L / 4); g.rotation.y = -sd * Math.PI / 2; g.scale.setScalar(.62); shelf.add(g); } }
    }
    const slots = {}; for (const sd of [-1, 1]) for (let r = 0; r < 3; r++) { let z = 0, k = (r * 5 + (sd > 0 ? 3 : 0)); while (z < L - .3) { const n = PROD[k++ % PROD.length], h = PH(n), w = h * (n === 'can' ? 1 : aspect(n)) + .1, c = 3; for (let i = 0; i < c && z + w < L; i++) { for (let m = 0; m < 3; m++) (slots[n] ||= []).push([sd, H[r], z0 - z - w / 2 - m * L, h]); z += w; } z += .16; } }
    for (const n in slots) { const cn = n === 'can', g = cn ? canParts().g : geo(n, true); if (cn) can('p_kukorica'); const im = new THREE.InstancedMesh(g, cn ? can().children[0].material : mat(n), slots[n].length); im.castShadow = false; im.receiveShadow = true;
      slots[n].forEach(([sd, y, z, h], i) => { o.position.set(sd * (W + .4), y + h / 2, z); o.rotation.set(0, -sd * 1.02 + rnd(-.06, .06), 0); o.scale.setScalar(cn ? h / .86 : h); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); shelf.add(im); im.frustumCulled = false; }
    o.scale.setScalar(1); o.rotation.set(0, 0, 0);
    // függő táblák
    for (let i = 0; i < 3; i++) { const g = logo3d(true); g.scale.setScalar(2.1); g.position.set(0, 6.9, z0 - 18 - i * L); shelf.add(g); for (const x of [-.7, .7]) shelf.add(mesh(new THREE.CylinderGeometry(.018, .018, 4, 5), INK, x, 8.8, g.position.z, false)); }
    // menetirány-vonalak HELLO! módban
    this.lines = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .05, 3), flat(0xffffff), 40); this.ld = Array.from({ length: 40 }, () => [rnd(-6, 6), rnd(.5, 7), rnd(-50, 8)]); this.lines.visible = false; this.lines.frustumCulled = false; s.add(this.lines); this.o = o;
    this.bl = blob(1.7, 1.5); s.add(this.bl);
    this.coinG = new THREE.Group();
  }
  mk(t) {
    const p = (this.pool[t] ||= []); if (p.length) { const o = p.pop(); o.visible = true; this.s.add(o); return o; } const g = new THREE.Group(); g.t = t;
    if (t === 'cans') { for (const [x, y] of [[-.44, 0], [.44, 0], [0, .9]]) { const c = can(pick(['p_kukorica', 'p_szuper'])); c.position.set(x, y + .46, 0); c.rotation.y = rnd(-.3, .3); g.add(c); } g.b = [0, 1.55]; g.children.forEach(c => c.scale.setScalar(.98)); g.b = [0, 1.25]; }
    else if (t === 'basket') { const r = std(C.red, .4), b = new RoundedBoxGeometry(1.35, .62, .9, 3, .1); g.add(mesh(b, r, 0, .36, 0)); g.add(mesh(new RoundedBoxGeometry(1.5, .12, 1.04, 2, .05), r, 0, .68, 0)); for (let i = -2; i <= 2; i++) g.add(mesh(new RoundedBoxGeometry(.13, .3, .02, 2, .01), flat(0xffffff), i * .23, .36, .46, false)); const h = mesh(new THREE.TorusGeometry(.55, .035, 8, 24, Math.PI), INK, 0, .72, 0); g.add(h); const e = item('citrom'); e.scale.setScalar(.5); e.position.set(-.3, .82, 0); e.rotation.z = 1; const k = item('hagyma'); k.scale.setScalar(.5); k.position.set(.25, .84, .05); g.add(e, k); g.b = [0, .95]; }
    else if (t === 'bar') { g.add(mesh(new RoundedBoxGeometry(1.62, .95, .12, 3, .06), std(0xffffff, .5), 0, 2.12, 0)); const ct = canvasTex(320, 188, (x, w, h) => { x.fillStyle = '#141312'; x.font = '900 66px "Fira Sans"'; x.textAlign = 'center'; x.fillText('Le!', w / 2, 74); x.strokeStyle = '#a71c20'; x.lineWidth = 15; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(w / 2 - 38, 116); x.lineTo(w / 2, 150); x.lineTo(w / 2 + 38, 116); x.stroke(); }); g.add(mesh(new THREE.PlaneGeometry(1.6, .94), new THREE.MeshBasicMaterial({ map: ct, transparent: true, toneMapped: false }), 0, 2.12, .065, false)); for (const x of [-.55, .55]) g.add(mesh(new THREE.CylinderGeometry(.02, .02, 6, 5), INK, x, 5.7, -.05, false)); g.b = [1.5, 4]; }
    else if (t === 'cart') { const w = (a, b, r = .035) => { const v = V().subVectors(b, a), m = mesh(new THREE.CylinderGeometry(r, r, v.length(), 6), INK); m.position.copy(a).addScaledVector(v, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); g.add(m); }; const y0 = .75, y1 = 1.65; for (const x of [-.6, .6]) { w(V(x * .85, y0, -.75), V(x * .85, y0, .75)); w(V(x, y1, -.95), V(x, y1, .95)); for (const z of [-.8, -.27, .27, .8]) w(V(x * .85, y0, z * .92), V(x, y1, z * 1.15), .02); w(V(x * .85, y0, -.6), V(x * .85, .2, -.6)); w(V(x * .85, y0, .6), V(x * .85, .2, .6)); for (const z of [-.6, .6]) { const c = mesh(new THREE.CylinderGeometry(.13, .13, .08, 16), INK, x * .85, .13, z); c.rotation.z = Math.PI / 2; g.add(c); } } for (const z of [-.95, .95]) { w(V(-.6, y1, z), V(.6, y1, z)); w(V(-.51, y0, z * .8), V(.51, y0, z * .8)); for (const x of [-.25, 0, .25]) w(V(x, y0, z * .8), V(x * 1.15, y1, z), .02); } g.add(mesh(new THREE.BoxGeometry(1.02, .03, 1.5), flat(0xffffff), 0, y0, 0)); const h = mesh(new THREE.CylinderGeometry(.06, .06, 1.35, 12), std(C.red, .4), 0, 1.85, 1.1); h.rotation.z = Math.PI / 2; g.add(h); w(V(-.6, y1, .95), V(-.6, 1.85, 1.1)); w(V(.6, y1, .95), V(.6, 1.85, 1.1)); [['finomliszt', -.25, 1.45, .3], ['eperlevel', .25, 1.45, .15], ['konzerv', -.2, 1.3, -.35], ['citrom', .25, 1.2, .55]].forEach(([n, x, y, z]) => { const i = item(n); i.scale.setScalar(.82); i.position.set(x, y, z); i.rotation.z = rnd(-.12, .12); g.add(i); }); g.b = [0, 3.4]; }
    else if (t === 'tower') { const ns = ['p_kukorica', 'p_szuper']; for (let y = 0; y < 4; y++) for (const x of y % 2 ? [-.22, .22] : [-.44, .44]) { const c = can(ns[y % 2]); c.position.set(x * (y % 2 ? 1.9 : 1), .46 + y * .9, 0); c.rotation.y = rnd(-.4, .4); g.add(c); } g.b = [0, 4]; }
    else if (t === 'coin') { const l = logo3d(true); l.scale.setScalar(.85); l.children.forEach(c => { c.castShadow = false; }); g.add(l); }
    else if (t[0] === '*') { const L = t[1], d = mesh(new THREE.CylinderGeometry(.55, .55, .16, 36), std(C.red, .35)); d.rotation.x = Math.PI / 2; const ct = canvasTex(128, 128, x => { x.fillStyle = '#fff'; x.font = '900 92px "Fira Sans"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L, 64, 70); }); const m = new THREE.MeshBasicMaterial({ map: ct, transparent: true, toneMapped: false }); g.add(d); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); p.position.z = s * .09; if (s < 0) p.rotation.y = Math.PI; g.add(p); } }
    else { const i = item(t); i.scale.setScalar(1.05); g.add(i); g.traverse(m => { m.castShadow = false; }); }
    this.s.add(g); return g;
  }
  free(o) { o.visible = false; this.s.remove(o); (this.pool[o.t] ||= []).push(o); }
  async begin(skip) {
    const ic = k => `<button data-m="w" data-keep data-w="${k}" aria-pressed="${k === this.who}"><img src="${app.icon(k)}" alt="">${ITEM[k].n}</button>`;
    this.off = true; this.over = true;
    if (!skip) await modal(`<h2>Polcfutam</h2><p>Húzd oldalra, fel vagy le az ujjad: sávot váltasz, ugrasz, lebuksz. Géppel a nyilak is jók. A hat betűből HELLO! mód lesz.</p><div class="pickf">${['eper', 'kukorica', 'keksz'].map(ic).join('')}</div><button class="btn" data-m="go">Rajt!</button>`, { w: a => { this.who = a.dataset.w; store.set('who', this.who); this.hero(); document.querySelectorAll('.pickf button').forEach(b => b.setAttribute('aria-pressed', b === a)); } });
    if (this.dead) return; this.reset(); this.over = false; hudBar(`<span class="num" id="sc">0</span><div class="sub" id="cn"></div>`, `<span id="lv">${lives(3)}</span><br><span class="word">${LET.map(l => `<i>${l}</i>`).join('')}</span>`); snd.music(1, 118); this.off = false; say('Rajt!');
  }
  swipe(d) {
    if (d === 'left' || d === 'right') { const n = clamp(this.lane + (d === 'left' ? -1 : 1), -1, 1); if (n !== this.lane) { this.lane = n; snd.sfx.move(); } }
    else if (d === 'up') { if (this.jumps < 2) { this.vy = this.jumps ? 8.6 : 10.4; this.jumps++; this.duck = 0; snd.sfx.jump(); if (this.jumps === 2) this.spin = 1; } }
    else { if (this.y > .1) this.vy = -16; this.duck = .75; snd.sfx.duck(); }
  }
  tap() { this.swipe('up'); }
  spawn() {
    const z = -58, d = clamp(this.dist / 1400, 0, 1), LN = [-1, 0, 1].sort(() => Math.random() - .5), r = Math.random(), put = (t, l) => { const o = this.mk(t); o.position.set(l * LANE, 0, z); o.lane = l; o.hit = false; o.rotation.set(0, 0, 0); this.obs.push(o); }, low = () => pick(['cans', 'basket']), full = () => pick(['cart', 'tower']);
    let coin;
    if (r < .3 - d * .2) { put(pick([low(), full()]), LN[0]); coin = [LN[1], 0]; } else if (r < .55) { put(full(), LN[0]); put(low(), LN[1]); coin = Math.random() < .5 ? [LN[1], 1] : [LN[2], 0]; }
    else if (r < .72) { put(full(), LN[0]); put(full(), LN[1]); coin = [LN[2], 0]; } else if (r < .86) { put('bar', LN[0]); put('bar', LN[1]); if (d > .3) put(full(), LN[2]); coin = [LN[0], 0]; } else { put(low(), LN[0]); put(low(), LN[1]); put(pick(['bar', low()]), LN[2]); coin = [LN[0], 1]; }
    const gap = lerp(1.35, .98, d) * this.v; this.nextO = this.dist + gap; const n = 5; for (let i = 0; i < n; i++) { const u = i / (n - 1) - .5; this.add('coin', coin[0], coin[1] ? 1.1 + 1.5 * (1 - u * u * 4) : .95, z + (i - 2) * 1.45); }
    if (this.dist > this.nextL && !this.hello && this.let < 6) { this.add('*' + LET[this.let], LN[2], 1.15, z - gap / 2); this.nextL = this.dist + 48; } else if (this.dist > this.nextP) { this.add(pick(PICK), pick([-1, 0, 1]), 1.15, z - gap / 2); this.nextP = this.dist + rnd(35, 60); }
  }
  add(t, l, y, z) { const c = this.mk(t); c.position.set(l * LANE, y, z); c.by = y; this.coins.push(c); }
  hurt(o) {
    this.life--; this.inv = 1.6; this.combo = 0; this.shake = calm ? 0 : .5; this.v = Math.max(9, this.v * .72); snd.sfx.bad(); buzz(80); $('#lv').innerHTML = lives(this.life); this.bits.burst(V(this.x, 1.2, 0), [C.red, C.ink, 0xffffff], 22, 6, .18); o.fly = V(rnd(-3, 3), 7, -6); this.f.mouth('sad'); setTimeout(() => this.f.mouth('smile'), 900);
    if (this.life <= 0) { this.over = true; this.f.set('fall'); snd.sfx.lose(); this.v = 0; app.tween(1.3, () => {}).then(() => this.dead || this.finish({ title: pick(['Na, ez koccant.', 'Hoppá, polc!', 'Pihenj egyet.']), text: `${Math.floor(this.dist)} méter, ${this.nCoin} buborék.`, score: this.total() })); } else say('Aú!');
  }
  total() { return Math.floor(this.dist) + this.pts; }
  update(dt) {
    const run = !this.off && !this.over; this.bits.update(dt); this.f.update(dt); this.time += dt; const c = this.cam, f = this.f;
    if (run) {
      const h = this.hello > 0; this.v = Math.min(this.v + dt * .17, 24); const sp = this.v * (h ? 1.35 : 1), mv = sp * dt; this.dist += mv; this.scr = (this.scr + mv) % this.PER; this.shelf.position.z = this.scr; this.ft.offset.y = (this.ft.offset.y + mv * 42 / 84) % 1;
      this.x = damp(this.x, this.lane * LANE, 13, dt); this.vy -= 29 * dt; this.y += this.vy * dt; if (this.y <= 0) { if (this.vy < -9 && this.jumps) { snd.sfx.land(); this.bits.burst(V(this.x, .1, .2), [0xffffff, 0xe6ded2], 7, 2.4, .12); } this.y = 0; this.vy = 0; this.jumps = 0; } this.duck -= dt; this.inv -= dt;
      f.set(this.y > .06 ? 'jump' : this.duck > 0 ? 'duck' : this.run()); f.lean = (this.x - this.lane * LANE) * .16;
      if (this.dist > this.nextO - 0) this.spawn();
      const top = this.y + (this.duck > 0 ? 1.15 : 1.9);
      for (const o of [...this.obs]) { o.position.z += mv; if (o.fly) { o.fly.y -= 25 * dt; o.position.addScaledVector(o.fly, dt); o.rotation.x -= 6 * dt; o.rotation.z += 4 * dt; }
        const dep = o.t === 'cart' ? 1.05 : .5; if (!o.hit && Math.abs(o.position.z) < dep && Math.abs(o.position.x - this.x) < 1.1 && top > o.b[0] && this.y < o.b[1] - .25) { if (h) { o.hit = true; o.fly = V(rnd(-5, 5), 9, -14); this.pts += 10; snd.sfx.boom(); this.bits.burst(V(this.x, 1.2, -.6), [0xffffff, C.ink], 18, 7, .2); } else if (this.inv <= 0) { o.hit = true; this.hurt(o); } }
        if (o.position.z > 9 || o.position.y < -8) { this.obs.splice(this.obs.indexOf(o), 1); o.fly = null; o.position.y = 0; this.free(o); } }
      const py = this.y + (this.duck > 0 ? .7 : 1.15);
      for (const o of [...this.coins]) { const p = o.position; p.z += mv; o.rotation.y = o.t === 'coin' ? Math.sin(this.time * 3 + p.z * .3) * .55 : this.time * 2.4; p.y = o.by + .07 * Math.sin(this.time * 5 + p.z); const near = h || this.mag > 0; if (near && p.z > -9 && p.z < 1.5) { p.x = damp(p.x, this.x, 9, dt); o.by = damp(o.by, py, 9, dt); }
        if (Math.abs(p.z - .1) < .75 && Math.abs(p.x - this.x) < .95 && Math.abs(p.y - py) < 1.15) { this.take(o); this.coins.splice(this.coins.indexOf(o), 1); this.free(o); } else if (p.z > 8) { this.coins.splice(this.coins.indexOf(o), 1); if (o.t === 'coin') this.combo = 0; this.free(o); } }
      if (h) { this.hello -= dt; if (this.hello <= 0) this.mode(false); }
      const t = this.total(); if (t !== this._t) { this._t = t; $('#sc').textContent = t.toLocaleString('hu-HU'); }
    }
    if (this.spin > 0) { this.spin = Math.max(0, this.spin - dt * 2.3); } f.rotation.y = (this.spin || 0) * 6.283 + (this.x - this.lane * LANE) * .22; f.position.set(this.x, this.y, 0); f.visible = !(this.inv > 0 && this.life > 0 && Math.sin(this.inv * 32) > .35);
    this.bl.position.set(this.x, .02, 0); this.bl.scale.setScalar(1 / (1 + this.y * .35));
    const k = this.hk = damp(this.hk || 0, this.hello > 0 ? 1 : 0, 6, dt); this.bg.set(0xf8f4ed).lerp(_r.set(C.red), k); this.s.background.copy(this.bg); this.s.fog.color.copy(this.bg); this.fm.color.set(0xffffff).lerp(_r.set(0xb5282b), k); this.lm.color.set(C.red).lerp(_r.set(0xffffff), k); this.lines.visible = k > .05; if (k > .05) { this.ld.forEach((l, i) => { l[2] += dt * 60; if (l[2] > 9) l[2] = -55; this.o.position.set(...l); this.o.scale.set(k, k, 1); this.o.updateMatrix(); this.lines.setMatrixAt(i, this.o.matrix); }); this.lines.instanceMatrix.needsUpdate = true; this.o.scale.setScalar(1); }
    const intro = this.over && this.life > 0 && !this.dist; this.sh = damp(this.sh ?? 1, intro ? 1 : 0, 3, dt); const q = this.shake = Math.max(0, this.shake - dt * 1.4), j = q * q * 1.2;
    c.position.set(lerp(this.x * .55, 0, this.sh) + rnd(-j, j), lerp(this.cy + this.y * .22, 2.2, this.sh) + rnd(-j, j), lerp(this.cz + k * 1.1, 6.6, this.sh)); c.lookAt(this.x * .5, lerp((app.asp < 1 ? 2 : 1.7) + this.y * .25, app.asp < 1 ? -.4 : 1.2, this.sh), lerp(-3.4, 0, this.sh)); const fv = (app.asp < 1 ? 58 : 46) + k * 9; if (Math.abs(c.fov - fv) > .05) { c.fov = fv; c.updateProjectionMatrix(); }
  }
  take(o) {
    const p = o.position; if (o.t === 'coin') { this.nCoin++; this.combo++; this.pts += 2 + Math.min(8, this.combo / 10 | 0); snd.sfx.coin((this.combo - 1) % 10); this.bits.burst(p, [C.red, 0xffffff], 5, 3, .12); $('#cn').textContent = `${this.nCoin} buborék`; }
    else if (o.t[0] === '*') { document.querySelectorAll('.word i')[this.let].classList.add('on'); this.let++; snd.sfx.good(this.let); buzz(20); this.bits.burst(p, [C.red, 0xffffff, C.ink], 16, 5, .16); if (this.let === 6) this.mode(true); }
    else { this.pts += 25; snd.sfx.good(5); this.bits.burst(p, [0xffffff, C.red], 14, 4.5, .15); say(ITEM[o.t].n + '!'); }
  }
  mode(on) { if (on) { this.hello = 8; snd.sfx.hello(); buzz([30, 40, 60]); say('HELLO!', true); document.body.classList.add('hm'); this.f.mouth('open'); snd.music(3, 138); snd.speed(138); } else { this.hello = 0; this.inv = 1.2; this.let = 0; this.nextL = this.dist + 60; document.querySelectorAll('.word i').forEach(i => i.classList.remove('on')); this.f.mouth('smile'); snd.music(1, 118); document.body.classList.remove('hm'); } }
}
const _r = new THREE.Color();
