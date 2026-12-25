// Közös 3D készlet: fotóból testek, figurák, tárgyak, részecskék
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import prof from '../tex/prof.json';
import logoSvg from '../tex/logo.svg';
import { TEX } from './tex.gen.js';
export { THREE, RoundedBoxGeometry };

export const C = { red: 0xa71c20, ink: 0x141312, cream: 0xf6f1e9, white: 0xffffff, wood: 0x2b2422 };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const flat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
export const INK = flat(C.ink), INK2 = flat(C.ink, { side: THREE.DoubleSide });
export const std = (color, roughness = .55, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const T = {};
export async function loadTextures(aniso) {
  await Promise.all(Object.entries(TEX).map(async ([k, url]) => {
    const t = await new THREE.TextureLoader().loadAsync(url);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; T[k] = t;
  }));
}
export const tex = k => T[k];
export const aspect = k => prof[k].a;
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function mesh(g, m, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = cast; return o;
}

/* ---- fotóból test: a sziluett sorai adják a szélességet, a fotó síkban vetül rá elöl és hátul ---- */
const FORM = {
  eper: { k: .9, rough: .38, coat: .35, bump: 2.2, tint: 0xf2dcdc }, kukorica: { k: .72, rough: .28, coat: .8, bump: .4 },
  keksz: { slab: .17, sq: 3.2, rough: .85, bump: 3 }, citrom: { k: .95, rough: .4, coat: .3, bump: 1 },
  hagyma: { k: .95, rough: .4, coat: .35, bump: .6 }, korte: { k: .95, rough: .42, coat: .3, bump: .5 },
  krumpli: { k: .8, rough: .75, bump: 1 }, piritos: { slab: .1, sq: 6, rough: .9, bump: 2 },
  finomliszt: { slab: .19, sq: 5, rough: .5, bump: .5 }, retesliszt: { slab: .19, sq: 5, rough: .5, bump: .5 }, buzadara: { slab: .19, sq: 5, rough: .5, bump: .5 },
  p_borso: { k: .95, rough: .25, coat: .8 }, p_paradicsom: { k: .95, rough: .25, coat: .8 }
};
for (const n of ['boglyas', 'cernacska', 'csiga', 'eperlevel', 'eperszalag', 'tarhonya']) FORM['p_' + n] = { slab: .13, sq: 3.5, rough: .4, bump: .4 };
for (const n of ['finomliszt', 'retesliszt', 'buzadara']) FORM['p_' + n] = FORM[n];
const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
export function bodyGeo(name, lo = false) {
  const { a, r } = prof[name], f = FORM[name], st = lo === 2 ? 2 : lo ? 4 : 1, M = lo === 2 ? 26 : lo ? 14 : 48, pos = [], uv = [], idx = [];
  const rows = []; for (let j = 0; j < r.length; j += st) rows.push([j / (r.length - 1), r[j][0], r[j][1]]);
  const cap = q => { const m = (q[1] + q[2]) / 2; return [q[0], m, m]; };
  rows.unshift(cap(rows[0])); rows.push(cap(rows[rows.length - 1]));
  for (const [t, l, q] of rows) {
    const y = .5 - t, cx = ((l + q) / 2 - .5) * a, w = (q - l) / 2 * a;
    const D = f.slab ? f.slab * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) * 2, f.sq)), 1 / f.sq) : w * f.k, e = f.slab ? 2 / f.sq : 1;
    for (let i = 0; i <= M; i++) {
      const th = i / M * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), fo = th > Math.PI ? 2 * Math.PI - th : th;
      pos.push(cx + w * pw(c, e), y, D * pw(s, e));
      const u = f.slab ? pw(c, e) : .55 * c + .45 * (1 - 2 * fo / Math.PI);
      uv.push((l + q) / 2 + (q - l) / 2 * u * .95, clamp(1 - t, .012, .988));
    }
  }
  const W = M + 1;
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < M; i++) { const p = j * W + i; idx.push(p, p + 1, p + W, p + 1, p + W + 1, p + W); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let j = 0; j < rows.length; j++) { const p = j * W, q = p + M, v = V(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize(); n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(q, v.x, v.y, v.z); }
  return g;
}
const gc = {}, mc = {};
export const geo = (n, lo) => gc[n + (lo ? '_' + +lo : '')] ||= bodyGeo(n, lo);
export function mat(n) {
  const f = FORM[n]; if (mc[n]) return mc[n];
  const o = { map: T[n], roughness: f.rough, envMapIntensity: .55, color: f.tint || 0xffffff }; if (f.bump) { o.bumpMap = T[n]; o.bumpScale = f.bump; }
  return mc[n] = f.coat ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: f.coat, clearcoatRoughness: .25 }) : new THREE.MeshStandardMaterial(o);
}
function halfW(n, y) { const { a, r } = prof[n], j = clamp(Math.round((.5 - y) * (r.length - 1)), 0, r.length - 1); return { cx: ((r[j][0] + r[j][1]) / 2 - .5) * a, w: (r[j][1] - r[j][0]) / 2 * a }; }
function zAt(n, x, y) {
  const f = FORM[n], { cx, w } = halfW(n, y), d = Math.min(1, Math.abs(x - cx) / w);
  return f.slab ? f.slab * Math.pow(1 - Math.pow(Math.abs(y) * 2, f.sq), 1 / f.sq) * Math.pow(1 - Math.pow(d, f.sq), 1 / f.sq) : f.k * w * Math.sqrt(1 - d * d);
}

/* ---- levél, csésze ---- */
function leafGeo() {
  const g = new THREE.PlaneGeometry(1, 1, 4, 10), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const s = p.getX(i) * 2, t = p.getY(i) + .5, w = .27 * Math.pow(Math.sin(Math.PI * Math.pow(t, .6)), .8) + .012 * (1 - t);
    p.setXYZ(i, s * w, .16 * Math.sin(t * 2.6) - .13 * t * t + Math.abs(s) * .035, t * .62);
    const c = new THREE.Color().setHSL(.27 - .02 * t, .62, .13 + .11 * t + .04 * Math.abs(s)); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
let LG, LM; const CG = {};
export function calyx(n = 9, size = 1, stem = true) {
  LG ||= leafGeo(); LM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide, envMapIntensity: .6 });
  const g = new THREE.Group();
  CG[n] ||= mergeGeometries(Array.from({ length: n }, (_, i) => { const m = new THREE.Object3D(); m.rotation.set(0, i / n * 6.283 + (i % 3) * .13, 0); m.rotateX(-.32 - (i * 7 % 5) * .12); m.scale.setScalar(.85 + (i * 5 % 4) * .1); m.updateMatrix(); return LG.clone().applyMatrix4(m.matrix); })); g.add(mesh(CG[n], LM));
  if (stem) { const s = mesh(new THREE.CylinderGeometry(.028, .04, .24, 8), std(0x5f8a35)); s.position.set(.02, .1, 0); s.rotation.z = -.25; g.add(s); }
  g.scale.setScalar(size); return g;
}

/* ---- a márka lapos napszemüvege: mindenkin ugyanaz ---- */
function glassesGeo() {
  const lens = (x0, s) => { const h = new THREE.Shape(), P = (x, y) => [x0 + s * x - .5, .12 - y];
    h.moveTo(...P(-.035, -.03)); h.lineTo(...P(.475, -.03)); h.bezierCurveTo(...P(.475, .11), ...P(.455, .23), ...P(.37, .27)); h.bezierCurveTo(...P(.29, .30), ...P(.17, .30), ...P(.105, .265)); h.bezierCurveTo(...P(.03, .225), ...P(-.02, .10), ...P(-.035, -.03)); return h; };
  const f = new THREE.Shape(), Q = (x, y) => [x - .5, .12 - y];
  f.moveTo(...Q(-.045, -.075)); f.bezierCurveTo(...Q(.05, -.05), ...Q(.3, -.045), ...Q(.5, -.045)); f.bezierCurveTo(...Q(.7, -.045), ...Q(.95, -.05), ...Q(1.045, -.075));
  f.lineTo(...Q(1.034, -.02)); f.lineTo(...Q(.56, .052)); f.lineTo(...Q(.44, .052)); f.lineTo(...Q(-.034, -.02)); f.closePath();
  return new THREE.ShapeGeometry([lens(0, 1), lens(1, -1), f], 14);
}
let GG;
export function glasses(W, edge = 0) {
  GG ||= glassesGeo(); const g = new THREE.Group(), m = mesh(GG, INK2, 0, 0, 0); m.receiveShadow = false; m.scale.set(W, W, 1); g.add(m);
  for (const s of [-1, 1]) {
    const x0 = .53 * W, x1 = Math.max(edge + .02, x0 + .01), y = .16 * W, c = new THREE.CatmullRomCurve3([V(s * x0, y, 0), V(s * x1, y - .01, -.12 * W), V(s * x1, y - .04 * W, -.42 * W)]);
    const t = mesh(new THREE.TubeGeometry(c, 10, .02 * W, 6), INK); t.receiveShadow = false; g.add(t);
  }
  return g;
}

/* ---- filcvonal végtag: minden kockában újrarajzolt cső ---- */
const S1 = 11, RR = 6;
class Limb {
  constructor(r = .03) {
    this.r = r; const g = this.g = new THREE.BufferGeometry(), idx = [];
    this.p = new Float32Array(S1 * RR * 3); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < S1 - 1; i++) for (let k = 0; k < RR; k++) { const a = i * RR + k, b = i * RR + (k + 1) % RR; idx.push(a, b, a + RR, b, b + RR, a + RR); }
    g.setIndex(idx); this.mesh = new THREE.Mesh(g, INK2); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
  }
  set(a, b, bend) {
    const m = _m.copy(a).add(b).multiplyScalar(.5).add(bend), p = this.p; let o = 0;
    for (let i = 0; i < S1; i++) {
      const t = i / (S1 - 1), u = 1 - t;
      _q.set(0, 0, 0).addScaledVector(a, u * u).addScaledVector(m, 2 * u * t).addScaledVector(b, t * t);
      _t.set(0, 0, 0).addScaledVector(a, -2 * u).addScaledVector(m, 2 * u - 2 * t).addScaledVector(b, 2 * t).normalize();
      _n.set(0, 0, 1); if (Math.abs(_t.z) > .9) _n.set(1, 0, 0); _n.cross(_t).normalize(); _b.crossVectors(_t, _n);
      for (let k = 0; k < RR; k++) { const h = k / RR * 6.2832, c = Math.cos(h) * this.r, s = Math.sin(h) * this.r; p[o++] = _q.x + _n.x * c + _b.x * s; p[o++] = _q.y + _n.y * c + _b.y * s; p[o++] = _q.z + _n.z * c + _b.z * s; }
    }
    this.g.attributes.position.needsUpdate = true;
  }
}
const _m = V(), _q = V(), _t = V(), _n = V(), _b = V(), _a = V(), _c = V();

/* ---- figurák ---- */
const KIND = {
  eper: { h: 1.3, gy: .1, gw: .98, my: -.17, sh: -.02, hip: .16 }, keksz: { h: 1.3, gy: .12, gw: .86, my: -.17, sh: -.02, hip: .22 },
  kukorica: { h: 1.25, gy: .13, gw: .92, my: -.15, sh: -.02, hip: .2 }, tal: { h: 1, gy: .12, gw: .95, my: -.14, sh: 0, hip: .28 }
};
let bowlGeo, bowlMat, flourGeo;
export function woodTex() {
  return canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#7a4a28'; x.fillRect(0, 0, w, h); for (let i = 0; i < 170; i++) { x.strokeStyle = `rgba(${pick(['50,26,12', '150,98,58', '96,56,28'])},${rnd(.08, .4)})`; x.lineWidth = rnd(.6, 4); const y = rnd(h), a = rnd(2, 9), f = rnd(.006, .02); x.beginPath(); for (let k = 0; k <= w; k += 12) x.lineTo(k, y + Math.sin(k * Math.round(f * w / 6.283 + 1) * 6.283 / w) * a); x.stroke(); } });
}
function bowl() {
  const g = new THREE.Group();
  bowlGeo ||= new THREE.LatheGeometry([[0, -.42], [.3, -.42], [.34, -.38], [.62, -.2], [.8, .06], [.86, .3], [.84, .335], [.8, .3], [.74, .1], [.56, -.12], [0, -.3]].map(p => new THREE.Vector2(...p)), 56);
  bowlMat ||= new THREE.MeshPhysicalMaterial({ map: woodTex(), roughness: .5, clearcoat: .35, clearcoatRoughness: .4, side: THREE.DoubleSide, envMapIntensity: .5 });
  flourGeo ||= (() => { const s = new THREE.SphereGeometry(.79, 40, 20, 0, 6.2832, 0, 1.5708), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = .03 * Math.sin(x * 9 + 1) * Math.cos(z * 8) + .018 * Math.sin(x * 21 + z * 17); p.setY(i, p.getY(i) * .55 + n); } s.computeVertexNormals(); return s; })();
  const bw = mesh(bowlGeo, bowlMat); bw.rotation.y = Math.PI; g.add(bw); const f = mesh(flourGeo, std(0xffffff, .95, { envMapIntensity: .7 }), 0, .2, 0); g.add(f); g.flour = f; return g;
}
export class Figure extends THREE.Group {
  constructor(kind, gear) {
    super(); const k = this.k = KIND[kind]; this.kind = kind; this.gear = gear; this.t = rnd(9); this.pose = 'idle'; this.leg = gear === 'roller' ? .62 : .55;
    const rig = this.rig = new THREE.Group(); this.add(rig); const H = k.h;
    if (kind === 'tal') { const b = this.bowl = bowl(); b.scale.setScalar(1); rig.add(b); this.hw = .84; }
    else { const b = mesh(geo(kind), mat(kind)); b.scale.setScalar(H); rig.add(b); if (kind === 'eper') { const c = calyx(11, .98); c.position.y = .475 * H; rig.add(c); } this.hw = halfW(kind, k.sh).w * H; }
    const tal = kind === 'tal', gw = tal ? .98 : k.gw * halfW(kind, k.gy).w * 2 * H, edge = tal ? 0 : halfW(kind, k.gy).w * H * .93, front = (x, y) => tal ? .9 : zAt(kind, x / H, y / H) * H;
    const G = this.gl = glasses(gw, edge); G.position.set(0, k.gy * H, front(0, k.gy * H) + (tal ? -.05 : .035)); if (tal) { G.position.y = .28; G.position.z = .9; } this.gy0 = G.position.y; rig.add(G);
    const my = tal ? -.08 : k.my * H, mw = .13, mz = (x, y) => (tal ? Math.sqrt(Math.max(0, .55 - x * x)) + .02 : front(x, y)) + .014;
    const tube = f => { const pts = []; for (let i = 0; i <= 8; i++) { const x = (i / 4 - 1) * mw, y = my + f(i / 4 - 1); pts.push(V(x, y, mz(x, y))); } const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .021, 6), tal ? INK : INK, 0, 0, 0); m.castShadow = false; return m; };
    const op = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-.13, .05); s.quadraticCurveTo(0, .02, .13, .05); s.quadraticCurveTo(.12, -.13, 0, -.14); s.quadraticCurveTo(-.12, -.13, -.13, .05);
    op.add(mesh(new THREE.ShapeGeometry(s, 12), INK2, 0, 0, 0, false)); const tg = mesh(new THREE.CircleGeometry(.055, 20), flat(0xd8453f), .01, -.085, .006, false); tg.scale.y = .72; op.add(tg);
    op.position.set(0, my, mz(0, my) + .03); this.m = { smile: tube(x => .07 * x * x - .035), open: op, sad: tube(x => -.07 * x * x + .035) }; Object.values(this.m).forEach(o => rig.add(o)); this.mouth('smile');
    this.L = [0, 1, 2, 3].map(() => { const l = new Limb(tal ? .032 : .033); this.add(l.mesh); return l; });
    this.hands = [0, 1].map(() => { const h = mesh(new THREE.SphereGeometry(.075, 14, 10), INK); this.add(h); return h; });
    this.feet = [0, 1].map(i => { const f = this.foot(i); this.add(f); return f; });
    this.T = [V(-.8, .7, .1), V(.8, .7, .1), V(-.2, 0, 0), V(.2, 0, 0)]; this.P = this.T.map(v => v.clone()); this.fr = [0, 0]; this.frT = [0, 0];
    this.B = { y: this.leg + H / 2 - .06, rz: 0, rx: 0, sy: 1 }; this.b = { ...this.B };
    if (gear === 'board') this.add(this.board = skateboard()); this.update(.5);
  }
  foot(i) {
    const g = new THREE.Group(), s = i ? 1 : -1;
    if (this.gear === 'roller') {
      const b = mesh(new RoundedBoxGeometry(.2, .22, .2, 3, .05), INK, 0, .2, -.02), t = mesh(new RoundedBoxGeometry(.2, .13, .36, 3, .05), INK, 0, .155, .07); g.add(b, t);
      for (const z of [-.08, .06, .2]) { const w = mesh(new THREE.CylinderGeometry(.05, .05, .07, 14), INK, 0, .05, z); w.rotation.z = Math.PI / 2; g.add(w); }
    } else { const m = mesh(new THREE.TorusGeometry(.1, .031, 8, 22), INK, s * .1, .045, .03); m.rotation.x = -1.05; m.scale.set(1.35, .85, 1); g.add(m); }
    return g;
  }
  mouth(n) { for (const k in this.m) this.m[k].visible = k === n; }
  set(p) { if (p !== this.pose) { this.pose = p; this.t = 0; } return this; }
  update(dt) {
    this.t += dt; const t = this.t, T = this.T, B = this.B, w = this.hw, H = this.k.h, base = this.leg + H / 2 - .06, S = Math.sin; let k = 14;
    B.y = base; B.rz = 0; B.rx = 0; B.sy = 1; this.frT[0] = this.frT[1] = 0;
    const F = (a, b, c, d, e, f) => { T[2].set(a, b, c); T[3].set(d, e, f); }, A = (a, b, c, d, e, f) => { T[0].set(a, b, c); T[1].set(d, e, f); }, cy = base;
    F(-.24, 0, .05, .24, 0, .05);
    switch (this.pose) {
      case 'idle': B.y += .025 * S(t * 2.6); B.rz = .035 * S(t * 1.3); B.sy = 1 + .014 * S(t * 2.6); A(-w - .12, cy - .28, .22, w + .3, cy - .3 + .03 * S(t * 2.6), .12); break;
      case 'wave': B.y += .03 * S(t * 5); B.rz = .06 * S(t * 2.5); A(-w - .12, cy - .28, .22, w + .42 + .14 * S(t * 9), cy + .62, .12); break;
      case 'cheer': { const j = Math.abs(S(t * 5.5)); B.y += .32 * j; B.sy = 1 + .06 * (j - .5); B.rz = .09 * S(t * 5.5); A(-w - .3, cy + .72 + .3 * j, .1, w + .3, cy + .72 + .3 * j, .1); F(-.28, .3 * j, .05, .28, .3 * j, .05); break; }
      case 'run': { const p = t * 15; B.y += .07 * Math.abs(S(p)); B.rz = .06 * S(p); F(-.2, Math.max(0, .34 * S(p)), .34 * Math.cos(p), .2, Math.max(0, -.34 * S(p)), -.34 * Math.cos(p)); A(-w - .26, cy - .1 + .2 * S(p), .3 * S(p), w + .26, cy - .1 - .2 * S(p), -.3 * S(p)); k = 40; break; }
      case 'roller': { const p = t * 5.2, s = S(p); B.y += -.05 + .05 * Math.abs(s); B.rz = .12 * s; F(-.22 - .26 * Math.max(0, -s), .1 * Math.max(0, -s), .1 - .2 * Math.max(0, -s), .22 + .26 * Math.max(0, s), .1 * Math.max(0, s), .1 - .2 * Math.max(0, s)); A(-w - .4, cy - .05 + .22 * s, .15 + .2 * s, w + .4, cy - .05 - .22 * s, .15 - .2 * s); k = 20; break; }
      case 'board': { B.y += .1 + .03 * S(t * 7); B.rz = .07 * S(t * 2.4); F(-.36, .2, 0, .36, .2, 0); A(-w - .45, cy + .1 + .12 * S(t * 2.4), .1, w + .45, cy + .1 - .12 * S(t * 2.4), .1); break; }
      case 'jump': B.rx = -.12; A(-w - .3, cy + .6, .1, w + .3, cy + .6, .1); if (this.gear === 'board') { F(-.36, .24, 0, .36, .24, 0); B.y -= .04; } else F(-.36, .26, .1, .36, .16, -.12); k = 22; break;
      case 'duck': B.y = base - .5; B.sy = .74; A(-w - .42, cy - .62, .2, w + .42, cy - .62, .2); F(-.42, this.gear === 'board' ? .2 : 0, .1, .42, this.gear === 'board' ? .2 : 0, .1); k = 24; break;
      case 'sit': B.y = H / 2 - .06; B.rz = .05 * S(t * 1.7); A(-w - .12, .06, .1, w + .16, .06 + 0, .1); F(-.2, -.62 + .07 * S(t * 3), .45 + .14 * S(t * 3), .22, -.62 - .07 * S(t * 3), .45 - .14 * S(t * 3)); break;
      case 'sitcheer': B.y = H / 2 - .06 + .07 * Math.abs(S(t * 8)); A(-w - .2, H + .2 + .12 * S(t * 16), .1, w + .2, H + .2 - .12 * S(t * 16), .1); F(-.2, -.6, .5, .22, -.6, .5); break;
      case 'fall': B.y = H / 2 - .02; B.rz = .16; B.rx = -.14; A(-w - .28, .06, .1, w + .3, .06, .15); F(-.46, .06, .75, .46, .06, .75); break;
      case 'carry': { const p = t * 11, v = clamp(this.vx || 0, -1, 1), a = Math.abs(v); B.y += .04 * Math.abs(S(p)) * a + .015 * S(t * 3); B.rz = -v * .13; F(-.3 + .2 * a * Math.cos(p), .22 * a * Math.max(0, S(p)), .05, .3 - .2 * a * Math.cos(p), .22 * a * Math.max(0, -S(p)), .05); A(-w - .34, cy + .5 + .05 * S(t * 4), .1, w + .34, cy + .5 - .05 * S(t * 4), .1); k = 26; break; }
    }
    if (this.lean) B.rz += this.lean;
    for (let i = 0; i < 4; i++) this.P[i].lerp(T[i], 1 - Math.exp(-k * dt));
    for (const q in B) this.b[q] = damp(this.b[q], B[q], k, dt);
    const b = this.b, R = this.rig; R.position.y = b.y; R.rotation.set(b.rx, 0, b.rz); const s = b.sy * (this.sq || 1); R.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); R.updateMatrix();
    const an = (x, y, z) => V(x, y, z).applyMatrix4(R.matrix), sy = this.k.sh * H, hy = this.kind === 'tal' ? -.36 : -.5 * H + this.hipY(), hx = this.k.hip * .75;
    const P = this.P, d = [[an(-w * .93, sy, .04), P[0], -1], [an(w * .93, sy, .04), P[1], 1]];
    d.forEach(([a, p, sg], i) => { const up = p.y - a.y; this.L[i].set(a, p, _a.set(sg * .16, up > 0 ? -.2 : .02, .05)); this.hands[i].position.copy(p); });
    [[an(-hx, hy, 0), P[2], -1], [an(hx, hy, 0), P[3], 1]].forEach(([a, p, sg], i) => {
      const f = this.feet[i]; f.position.copy(p); const an2 = _c.set(p.x, p.y + (this.gear === 'roller' ? .28 : .05), p.z), short = clamp(.75 - a.distanceTo(an2), 0, .5); this.L[i + 2].set(a, an2, _a.set(sg * (.05 + short * .5), 0, short * .9));
      f.rotation.x = this.pose === 'fall' ? -1.2 : (this.pose === 'sit' || this.pose === 'sitcheer') ? -.35 : 0;
    });
    if (this.board) { this.board.position.set(0, Math.min(P[2].y, P[3].y) - .2, 0); this.board.rotation.z = b.rz * .3; this.board.visible = this.pose !== 'fall'; }
  }
  hipY() { return this.kind === 'eper' ? .2 : this.kind === 'keksz' ? .07 : .05; }
}
export function skateboard() {
  const g = new THREE.Group(), s = new THREE.Shape(), L = .72; s.moveTo(-L, .06); s.quadraticCurveTo(-.55, .0, -.45, 0); s.lineTo(.45, 0); s.quadraticCurveTo(.55, 0, L, .06); s.lineTo(L, .11); s.quadraticCurveTo(.55, .05, .45, .05); s.lineTo(-.45, .05); s.quadraticCurveTo(-.55, .05, -L, .11); s.closePath();
  const d = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }); d.translate(0, .13, -.15); g.add(mesh(d, std(C.red, .4)));
  for (const x of [-.4, .4]) for (const z of [-.12, .12]) { const w = mesh(new THREE.CylinderGeometry(.075, .075, .07, 16), INK, x, .075, z); w.rotation.x = Math.PI / 2; g.add(w); } return g;
}

/* ---- 3D logó az eredeti vektorból ---- */
let LGEO, LLO;
function logoGeo(lo) {
  const paths = new SVGLoader().parse(logoSvg).paths, red = [], wh = [];
  paths.forEach((p, i) => { const sh = p.toShapes ? p.toShapes(true) : SVGLoader.createShapes(p); (i === 0 || i === 1 || i === 10 ? red : wh).push(...sh); });
  const mk = (s, depth, bev, z) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bev * .5, bevelThickness: bev, bevelSegments: lo ? 1 : 3, curveSegments: lo ? 3 : 8 }); g.translate(0, 0, z); return g; };
  const box = new THREE.Box3().setFromBufferAttribute(new THREE.ShapeGeometry(red[0]).attributes.position), W = box.max.x - box.min.x, cx = (box.max.x + box.min.x) / 2, cy = (box.max.y + box.min.y) / 2, k = 1 / W;
  const a = mk(red, W * .06, W * .012, 0), b = mk(wh, W * .025, W * .006, W * .07);
  for (const g of [a, b]) { g.translate(-cx, -cy, -W * .03); g.scale(k, -k, k); const ix = g.index; if (ix) { for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } } else { for (const n of Object.keys(g.attributes)) { const at = g.attributes[n], s = at.itemSize; for (let i = 0; i < at.count; i += 3) for (let q = 0; q < s; q++) { const o = i * s + q, t = at.array[o]; at.array[o] = at.array[o + s]; at.array[o + s] = t; } } } g.computeVertexNormals(); }
  return { a, b };
}
let LR, LW;
export function logo3d(lo) { const G = lo ? LLO ||= logoGeo(true) : LGEO ||= logoGeo(); LR ||= std(C.red, .6, { envMapIntensity: .3 }); LW ||= std(0xffffff, .4, { envMapIntensity: .8 }); const g = new THREE.Group(); g.add(mesh(G.a, LR), mesh(G.b, LW)); return g; }

/* ---- hozzávalók, termékek ---- */
let tomTex;
function tomato() {
  const g = new THREE.Group(), s = new THREE.SphereGeometry(.5, 40, 28), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z) * 2, lob = 1 + .035 * Math.cos(a * 5) * r; p.setXYZ(i, x * lob, (y * .84) - (y > 0 ? .1 * Math.pow(1 - Math.min(1, r * 1.6), 2) : 0), z * lob); } s.computeVertexNormals();
  tomTex ||= canvasTex(256, 128, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e2572a'); q.addColorStop(.25, '#d8281c'); q.addColorStop(1, '#b81412'); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,190,120,${rnd(.05, .22)})`; c.fillRect(rnd(w), rnd(h), 1.2, 1.2); } });
  g.add(mesh(s, new THREE.MeshPhysicalMaterial({ map: tomTex, roughness: .25, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: .6 }))); const c = calyx(6, .55); c.position.y = .33; g.add(c); return g;
}
const metal = () => new THREE.MeshStandardMaterial({ color: 0xd9dbde, metalness: .9, roughness: .28, envMapIntensity: 1.2 });
let canG, MET;
export function canParts() {
  if (canG) return canG; MET ||= metal(); const g = new THREE.CylinderGeometry(.42, .42, .86, 40, 1, true), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const th = Math.atan2(p.getZ(i), p.getX(i)), c = Math.cos(th), f = .6 * c + .4 * (1 - 2 * Math.abs(th) / Math.PI); u.setXY(i, .5 + f * .47, .1 + (p.getY(i) / .86 + .5) * .66); }
  const lid = new THREE.LatheGeometry([[0, 0], [.33, 0], [.36, .02], [.38, .02], [.405, .05], [.435, .05], [.435, 0], [.42, -.02]].map(q => new THREE.Vector2(...q)), 40); return canG = { g, lid };
}
export function can(which = 'p_kukorica') {
  const { g, lid } = canParts(), o = new THREE.Group(); mc['can' + which] ||= new THREE.MeshPhysicalMaterial({ map: T[which], roughness: .4, clearcoat: .4, envMapIntensity: .6, side: THREE.DoubleSide });
  o.add(mesh(g, mc['can' + which])); const a = mesh(lid, MET, 0, .43, 0), b = mesh(lid, MET, 0, -.43, 0); b.rotation.x = Math.PI; o.add(a, b); return o;
}
const lathe = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 36), m);
const photo = (n, s = 1) => () => { const g = new THREE.Group(), m = mesh(geo(n, 2), mat(n)); m.scale.setScalar(s); g.add(m); return g; };
export const ITEM = {
  eper: { n: 'Eper', f: () => { const g = photo('eper')(), c = calyx(9, .8); c.position.y = .47; g.add(c); g.children[0].position.y = 0; return g; } },
  kukorica: { n: 'Kukorica', f: photo('kukorica') }, keksz: { n: 'Keksz', f: photo('keksz') }, citrom: { n: 'Citrom', f: photo('citrom', 1.1) },
  hagyma: { n: 'Hagyma', f: photo('hagyma', 1.05) }, korte: { n: 'Körte', f: photo('korte', 1.15) }, krumpli: { n: 'Krumpli', f: photo('krumpli', 1.1) }, piritos: { n: 'Pirítós', f: photo('piritos') },
  paradicsom: { n: 'Paradicsom', f: tomato },
  tojas: { n: 'Tojás', f: () => { const g = new THREE.Group(), s = new THREE.SphereGeometry(.42, 32, 24), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * (y > 0 ? 1.35 : 1.05)); const q = 1 - .1 * Math.max(0, y / .42); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } s.computeVertexNormals(); g.add(mesh(s, std(0xe3b48c, .6))); return g; } },
  tej: { n: 'Tej', f: () => { const g = new THREE.Group(); g.add(lathe([[0, -.55], [.27, -.55], [.3, -.5], [.3, .1], [.16, .34], [.15, .46], [0, .46]], new THREE.MeshPhysicalMaterial({ color: 0xfdfcf8, roughness: .12, clearcoat: 1, envMapIntensity: .9 })), lathe([[0, .6], [.17, .6], [.18, .57], [.18, .43], [0, .43]], std(C.red, .4))); const b = mesh(new THREE.CylinderGeometry(.304, .304, .2, 36, 1, true), std(C.red, .5), 0, -.2, 0); g.add(b); return g; } },
  vaj: { n: 'Vaj', f: () => { const g = new THREE.Group(), b = mesh(new RoundedBoxGeometry(.95, .42, .5, 4, .07), std(0xf7df8b, .45)); b.rotation.set(.25, -.45, 0); g.add(b); const s = mesh(new RoundedBoxGeometry(.13, .42, .5, 4, .05), std(0xf9e59c, .45), .57, -.13, .33); s.rotation.set(.25, -.45, -.5); g.add(s); return g; } },
  csoki: { n: 'Csoki', f: () => { const g = new THREE.Group(), m = std(0x4a2616, .32), q = new THREE.Group(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { q.add(mesh(new RoundedBoxGeometry(.29, .29, .14, 3, .04), m, (i - 1) * .3, (j - 1) * .3, .03)); } q.add(mesh(new RoundedBoxGeometry(.92, .92, .1, 2, .04), m, 0, 0, -.05)); q.rotation.set(-.2, .35, .2); g.add(q); return g; } },
  finomliszt: { n: 'Búzafinomliszt', f: photo('finomliszt', 1.25) }, retesliszt: { n: 'Búzarétesliszt', f: photo('retesliszt', 1.25) }, buzadara: { n: 'Étkezési búzadara', f: photo('buzadara', 1.25) },
  boglyas: { n: 'Boglyas metélt', f: photo('p_boglyas', 1.35) }, csiga: { n: 'Csiga', f: photo('p_csiga', 1.35) }, eperlevel: { n: 'Eperlevél', f: photo('p_eperlevel', 1.3) }, cernacska: { n: 'Cérnácska', f: photo('p_cernacska', 1.35) }, tarhonya: { n: 'Dörzstarhonya', f: photo('p_tarhonya', 1.35) },
  konzerv: { n: 'Csemegekukorica', f: () => can('p_kukorica') }, borso: { n: 'Zöldborsó', f: photo('p_borso', 1.15) }, suritett: { n: 'Sűrített paradicsom', f: photo('p_paradicsom', 1.1) }
};
export const item = n => ITEM[n].f();

/* ---- részecskék ---- */
export class Bits {
  constructor(scene, n = 220) { this.n = n; this.i = 0; this.a = Array.from({ length: n }, () => ({ l: 0, p: V(), v: V(), r: V(), s: 1 })); this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), n); this.m.frustumCulled = false; this.o = new THREE.Object3D(); for (let i = 0; i < n; i++) { this.m.setColorAt(i, new THREE.Color(1, 1, 1)); } scene.add(this.m); this.c = new THREE.Color(); this.update(0); }
  burst(p, cols, n = 14, sp = 4, s = .14, g = 9) { for (let k = 0; k < n; k++) { const q = this.a[this.i], a = rnd(6.283), e = rnd(-.3, 1); q.p.copy(p); q.v.set(Math.cos(a) * sp * rnd(.4, 1), e * sp * 1.1, Math.sin(a) * sp * rnd(.3, .8)); q.l = q.L = rnd(.45, .9); q.s = s * rnd(.5, 1.3); q.g = g; this.m.setColorAt(this.i, this.c.set(pick(cols))); this.i = (this.i + 1) % this.n; } this.m.instanceColor.needsUpdate = true; }
  update(dt) { for (let i = 0; i < this.n; i++) { const q = this.a[i], o = this.o; if (q.l > 0) { q.l -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); o.position.copy(q.p); o.scale.setScalar(Math.max(0, q.s * Math.min(1, q.l / q.L * 2))); } else o.scale.setScalar(0); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); } this.m.instanceMatrix.needsUpdate = true; }
}
export const blobTex = () => T._blob ||= canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(50,35,25,.5)'); g.addColorStop(.5, 'rgba(50,35,25,.2)'); g.addColorStop(1, 'rgba(50,35,25,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
export function blob(w, d = w) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = .012; return m; }
export function lights(scene, { pos = [4, 9, 7], size = 7, map = 1024, sun = 2, amb = 1.15 } = {}) {
  sun *= .78; amb *= .62;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe9ddcc, amb)); const d = new THREE.DirectionalLight(0xfff6ea, sun); d.position.set(...pos); d.castShadow = true; d.shadow.mapSize.set(map, map); const c = d.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = .5; c.far = 40; d.shadow.bias = -.0006; d.shadow.normalBias = .03; d.shadow.radius = 5; scene.add(d, d.target); return d;
}
