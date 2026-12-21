/* HELLO! social · jóváhagyó felület (DOUPLA)
 * Statikus oldal: a tartalom titkosítva van (vault/), a jelszóból származtatott kulccsal nyílik.
 * Visszajelzések: eseménynapló, Supabase-ben (közös) vagy localStorage-ben (helyi mód).
 */
(() => {
"use strict";

const C = window.HS_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enc = new TextEncoder();
const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
const b64e = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); }));

/* ---------- Állapot ---------- */
const S = {
  key: null, live: false, data: null, posts: [], byId: {}, media: {},
  user: null, store: null, events: [], derived: {},
  filters: { chain: "all", format: "all", status: "all", q: "", mine: false },
  selected: new Set(), openId: null, modalTab: "feedback", pinMode: false, slide: 0, preview: null,
  lastSync: null, syncError: null,
};

const STATUS = {
  draft:     { label: "Tervezet",          short: "Tervezet",   cls: "st-draft" },
  internal:  { label: "Belső ellenőrzés",  short: "Belső",      cls: "st-internal" },
  client:    { label: "Jóváhagyásra vár",  short: "Jóváhagyandó", cls: "st-client" },
  changes:   { label: "Módosítás kérve",   short: "Módosítás",  cls: "st-changes" },
  approved:  { label: "Jóváhagyva",        short: "Jóváhagyva", cls: "st-approved" },
  scheduled: { label: "Időzítve",          short: "Időzítve",   cls: "st-scheduled" },
  published: { label: "Megjelent",         short: "Megjelent",  cls: "st-published" },
};
const STATUS_ORDER = ["draft", "internal", "client", "changes", "approved", "scheduled", "published"];
const MONTHS = ["január", "február", "március", "április", "május", "június", "július", "augusztus", "szeptember", "október", "november", "december"];
const MONTHS_S = ["jan.", "febr.", "márc.", "ápr.", "máj.", "jún.", "júl.", "aug.", "szept.", "okt.", "nov.", "dec."];
const DAYS = ["vasárnap", "hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat"];
const DAYS_S = ["V", "H", "K", "Sze", "Cs", "P", "Szo"];

/* ---------- Dátumok ---------- */
const pd = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const diffDays = (a, b) => Math.round((a - b) / 86400000);
const fmtDate = (d, withDay) => `${d.getFullYear() !== today().getFullYear() ? d.getFullYear() + ". " : ""}${MONTHS_S[d.getMonth()]} ${d.getDate()}.${withDay ? ", " + DAYS[d.getDay()] : ""}`;
const fmtTime = (iso) => {
  const d = new Date(iso), n = new Date();
  const mins = Math.round((n - d) / 60000);
  if (mins < 1) return "épp most";
  if (mins < 60) return `${mins} perce`;
  if (mins < 60 * 24 && d.getDate() === n.getDate()) return `ma ${d.toTimeString().slice(0, 5)}`;
  return `${MONTHS_S[d.getMonth()]} ${d.getDate()}. ${d.toTimeString().slice(0, 5)}`;
};
const fmtShort = (d) => `${MONTHS_S[d.getMonth()]} ${d.getDate()}.`;
const dueOf = (p) => addDays(pd(p.date), -(S.data?.meta?.dueDays ?? 7));

/* ---------- Kripto ---------- */
async function openBin(path, key = S.key) {
  const r = await fetch("vault/" + path, { cache: "no-cache" });
  if (!r.ok) throw new Error("Nem található: " + path);
  const buf = new Uint8Array(await r.arrayBuffer());
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, key, buf.slice(12));
}
const imgCache = new Map();
function mediaUrl(rel) {
  if (!rel || !S.media[rel]) return Promise.resolve(null);
  if (!imgCache.has(rel)) {
    imgCache.set(rel, openBin(S.media[rel].f).then((b) => URL.createObjectURL(new Blob([b], { type: S.media[rel].t }))).catch(() => null));
  }
  return imgCache.get(rel);
}
const io = "IntersectionObserver" in window ? new IntersectionObserver((ents) => {
  ents.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); loadImg(e.target); } });
}, { rootMargin: "300px" }) : null;
function loadImg(el) {
  mediaUrl(el.dataset.src).then((u) => { if (u) { el.src = u; el.classList.add("ok"); } else el.classList.add("missing"); });
}
function hydrate(root = document) {
  $$("img[data-src]:not([src])", root).forEach((el) => (io ? io.observe(el) : loadImg(el)));
  $$("video[data-src]:not([src])", root).forEach((el) => mediaUrl(el.dataset.src).then((u) => { if (u) el.src = u; }));
}

/* ---------- Hangjelzések (Web Audio, fájl nélkül; beUI Sounds ötlete alapján) ---------- */
const SND = {
  on() { try { return localStorage.getItem("hs-sound") === "1"; } catch { return false; } },
  set(v) { try { localStorage.setItem("hs-sound", v ? "1" : "0"); } catch {} },
  ctx: null,
  tone(freq, t0, dur, type = "sine", gain = 0.06) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime + t0);
    g.gain.setValueAtTime(0, c.currentTime + t0);
    g.gain.linearRampToValueAtTime(gain, c.currentTime + t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g).connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.02);
  },
  play(kind) {
    if (!this.on()) return;
    try { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    if (this.ctx.state === "suspended") this.ctx.resume();
    if (kind === "approve") { this.tone(660, 0, 0.18, "triangle"); this.tone(990, 0.09, 0.28, "triangle"); }
    else if (kind === "notify") { this.tone(880, 0, 0.12); this.tone(1175, 0.08, 0.2); }
    else if (kind === "tap") this.tone(520, 0, 0.06, "square", 0.025);
  },
};
/* Jóváhagyás-pipa animáció a kattintás helyén */
function burst(ev) {
  const x = ev?.clientX ?? innerWidth / 2, y = ev?.clientY ?? innerHeight / 2;
  const el = document.createElement("div");
  el.className = "burst"; el.style.left = x + "px"; el.style.top = y + "px";
  el.innerHTML = `<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23"/><path d="M15 27l7 7 15-16"/></svg>${"<i></i>".repeat(8)}`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 900);
}
function copied(btn, text) {
  navigator.clipboard?.writeText(text);
  if (!btn) return;
  const old = btn.innerHTML; btn.classList.add("copied"); btn.innerHTML = `${ICON.check}<span>Másolva</span>`;
  setTimeout(() => { btn.classList.remove("copied"); btn.innerHTML = old; }, 1400);
}
/* Split-flap számláló (beUI Split-Flap ötlete) */
function flap(text) {
  return `<span class="flap" aria-label="${esc(text)}">${[...String(text)].map((ch, i) => `<b class="${ch === " " ? "sp" : ""}" style="animation-delay:${i * 70}ms">${ch === " " ? "&nbsp;" : esc(ch)}</b>`).join("")}</span>`;
}

/* ---------- Supabase (belépés + közös visszajelzés) ---------- */
let sb = null;
function sbClient() {
  if (!sb) sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "hs-auth" },
  });
  return sb;
}
const EV_COLS = "id,post_id,type,author,org,role,body,data,internal,created_at";
class SupaStore {
  constructor() { this.shared = true; }
  async list(since) {
    let q = sbClient().from("hs_events").select(EV_COLS).order("created_at", { ascending: true }).limit(5000);
    if (since) q = q.gt("created_at", since);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }
  async add(ev) {
    const { data, error } = await sbClient().from("hs_events")
      .insert({ id: ev.id, post_id: ev.post_id, type: ev.type, body: ev.body, data: ev.data, internal: ev.internal })
      .select(EV_COLS).single();
    if (error) throw new Error(error.message);
    return data;
  }
  subscribe(onInsert) {
    this.ch = sbClient().channel("hs-events")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "hs_events" }, (msg) => onInsert(msg.new))
      .subscribe((status) => { S.live = status === "SUBSCRIBED"; renderSyncBadge(); });
  }
}
function mergeEvent(e) {
  const i = S.events.findIndex((x) => x.id === e.id);
  if (i >= 0) { S.events[i] = e; return false; }
  S.events.push(e);
  S.events.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  return true;
}

async function syncEvents(initial) {
  try {
    const since = !initial && S.lastSync ? S.lastSync : null;
    const got = await S.store.list(since);
    let changed = initial;
    if (initial) S.events = got.slice();
    else for (const e of got) if (mergeEvent(e)) changed = true;
    S.events.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    if (S.events.length) S.lastSync = S.events[S.events.length - 1].created_at;
    S.syncError = null;
    if (changed) { deriveAll(); if (!initial) softRefresh(); }
    else renderSyncBadge();
  } catch (err) {
    S.syncError = err.message;
    renderSyncBadge();
  }
}

async function addEvent(postId, type, body = "", data = {}, internal = false) {
  const ev = {
    id: uid(), post_id: postId, type, author: S.user.name, org: S.user.org, role: S.user.role,
    body, data, internal: !!internal, created_at: new Date().toISOString(),
  };
  S.events.push(ev);
  deriveAll();
  try {
    const saved = await S.store.add(ev);
    if (saved) { mergeEvent(saved); deriveAll(); }
    S.syncError = null;
  } catch (err) {
    S.events = S.events.filter((x) => x.id !== ev.id); deriveAll();
    S.syncError = err.message; toast("Nem sikerült menteni: " + err.message, "error");
  }
  renderSyncBadge();
  return ev;
}

/* ---------- Posztállapot levezetése az eseményekből ---------- */
const hasVisual = (p) => !!p.image;
function deriveAll() {
  const D = {};
  for (const p of S.posts) {
    D[p.id] = {
      status: hasVisual(p) ? "client" : "draft",
      copyOK: false, visualOK: false,
      caption: p.caption, versions: [{ text: p.caption, author: "DOUPLA", at: null, v: 1 }],
      comments: [], pins: [], log: [], lastAt: null, openPins: 0, openComments: 0,
    };
  }
  const resolved = new Set();
  for (const e of S.events) if (e.type === "resolve" && e.data?.target) resolved.add(e.data.target);
  for (const e of S.events) {
    const d = D[e.post_id]; if (!d) continue;
    const p = S.byId[e.post_id];
    if (e.internal && S.user?.role !== "agency") continue;
    d.lastAt = e.created_at;
    switch (e.type) {
      case "comment":
        d.comments.push({ ...e, resolved: resolved.has(e.id) });
        break;
      case "pin":
        d.pins.push({ ...e, resolved: resolved.has(e.id), n: d.pins.length + 1 });
        d.comments.push({ ...e, resolved: resolved.has(e.id), pinN: d.pins.length });
        break;
      case "approve": {
        const sc = e.data?.scope || ["copy", "visual"];
        if (sc.includes("copy")) d.copyOK = true;
        if (sc.includes("visual") && hasVisual(p)) d.visualOK = true;
        if (hasVisual(p) ? d.copyOK && d.visualOK : d.copyOK) {
          if (hasVisual(p)) d.status = "approved";
          else if (d.status === "changes") d.status = "draft";
        } else if (d.status === "changes" && !(e.data?.keepStatus)) d.status = "client";
        d.log.push(e); d.comments.push({ ...e, system: true });
        break;
      }
      case "changes": {
        const sc = e.data?.scope || ["copy", "visual"];
        if (sc.includes("copy")) d.copyOK = false;
        if (sc.includes("visual")) d.visualOK = false;
        d.status = "changes";
        d.log.push(e); d.comments.push({ ...e, resolved: resolved.has(e.id), system: true });
        break;
      }
      case "status":
        if (STATUS[e.data?.to]) {
          d.status = e.data.to;
          if (e.data.to === "approved") { d.copyOK = true; d.visualOK = hasVisual(p); }
        }
        d.log.push(e); d.comments.push({ ...e, system: true });
        break;
      case "caption":
        d.caption = e.body;
        d.versions.push({ text: e.body, author: e.author, at: e.created_at, v: d.versions.length + 1, note: e.data?.note });
        d.copyOK = false;
        if (["approved", "changes"].includes(d.status)) d.status = hasVisual(p) ? "client" : "draft";
        d.log.push(e); d.comments.push({ ...e, system: true });
        break;
    }
  }
  for (const id in D) {
    D[id].openPins = D[id].pins.filter((x) => !x.resolved).length;
    D[id].openComments = D[id].comments.filter((x) => !x.system && !x.resolved).length + D[id].comments.filter((x) => x.type === "changes" && !x.resolved).length;
  }
  S.derived = D;
}
const st = (id) => S.derived[id];

/* ---------- Szűrés ---------- */
function needsMe(p) {
  const d = st(p.id);
  if (S.user.role === "client") return d.status === "client" || (d.status === "draft" && !d.copyOK);
  return d.status === "changes" || d.status === "internal" || d.openComments > 0;
}
function filtered() {
  const f = S.filters, q = f.q.trim().toLowerCase();
  return S.posts.filter((p) => {
    if (f.chain !== "all") {
      if (f.chain === "CBA" && !(p.chain === "CBA" || p.chain === "Közös")) return false;
      if (f.chain === "Príma" && !(p.chain === "Príma" || p.chain === "Közös")) return false;
      if (f.chain === "Közös" && p.chain !== "Közös") return false;
    }
    if (f.format !== "all" && p.format !== f.format) return false;
    if (f.status !== "all" && st(p.id).status !== f.status) return false;
    if (f.mine && !needsMe(p)) return false;
    if (q) {
      const hay = [p.id, p.title, p.headline, p.sub, p.caption, p.product, p.pillar, p.hashtags].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/* ---------- UI elemek ---------- */
const chainTag = (c) => c === "Közös"
  ? `<span class="chain chain-kozos" title="Közös poszt: CBA, Príma és Privát">${chainLogo("CBA")}${chainLogo("Príma")}${chainLogo("Privát")}</span>`
  : `<span class="chain" title="${esc(c)}">${chainLogo(c)}</span>`;
const statusPill = (s, big) => `<span class="pill ${STATUS[s].cls}${big ? " big" : ""}"><i></i>${esc(STATUS[s].label)}</span>`;
const fmtIcon = (f) => f === "videó" ? `<svg class="ico" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>` : `<svg class="ico" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9.5" cy="9.5" r="1.8"/><path d="M5 18l5-5 3 3 2-2 4 4z"/></svg>`;
const ICON = {
  check: `<svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  edit: `<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  pin: `<svg viewBox="0 0 24 24"><path d="M12 22s7-7.2 7-12.2A7 7 0 0 0 5 9.8C5 14.8 12 22 12 22z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.5" fill="currentColor"/></svg>`,
  chat: `<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  close: `<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  left: `<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  right: `<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  send: `<svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  home: `<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  cal: `<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 10h16M9 3v4M15 3v4" stroke="currentColor" stroke-width="2"/></svg>`,
  list: `<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="5" cy="6" r="1.3"/><circle cx="5" cy="12" r="1.3"/><circle cx="5" cy="18" r="1.3"/></svg>`,
  grid: `<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="4" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="4" y="13" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="13" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
  board: `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="5" height="16" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="10" y="4" width="5" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="17" y="4" width="4" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
  users: `<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  more: `<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>`,
  heart: `<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
  share: `<svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  save: `<svg viewBox="0 0 24 24"><path d="M6 4h12v16l-6-4-6 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  target: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.6"/></svg>`,
  play: `<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>`,
  warn: `<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2"/></svg>`,
};
const bubbleLogo = (small, white) => `<img class="hl${small ? " sm" : ""}" src="assets/${white ? "hello-feher" : "hello"}.png" alt="HELLO!" width="160" height="120">`;
const CHAIN_LOGO = { CBA: "cba", "Príma": "prima", "Privát": "privat" };
const chainLogo = (c, cls = "") => `<img class="cl ${cls}" src="assets/${CHAIN_LOGO[c]}.png" alt="${esc(c)}">`;
const chainsLockup = () => `<div class="lockup">${["CBA", "Príma", "Privát"].map((c) => chainLogo(c)).join("")}</div>`;
const thumbImg = (p, cls = "") => p.thumb
  ? `<img class="th ${cls}" data-src="${esc(p.thumb)}" alt="${esc(p.title)}" loading="lazy">`
  : `<div class="th ph ${cls}"><span>${esc(p.headline || p.title)}</span><em>kép készül</em></div>`;
const initials = (n) => String(n || "?").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
const avatar = (e) => `<span class="av ${e.role === "agency" ? "av-a" : "av-c"}" title="${esc(e.author)}${e.org ? " · " + esc(e.org) : ""}">${esc(initials(e.author))}</span>`;
function toast(msg, kind = "") {
  const el = document.createElement("div");
  el.className = "toast " + kind; el.textContent = msg;
  $("#toast-root").appendChild(el);
  setTimeout(() => el.classList.add("out"), 2600);
  setTimeout(() => el.remove(), 3100);
}
const approvalBadges = (p) => {
  const d = st(p.id);
  const vis = hasVisual(p);
  return `<span class="ab ${d.copyOK ? "on" : ""}" title="Szöveg ${d.copyOK ? "jóváhagyva" : "még nincs jóváhagyva"}">${d.copyOK ? ICON.check : ""}Szöveg</span>` +
    `<span class="ab ${d.visualOK ? "on" : ""} ${vis ? "" : "na"}" title="${vis ? "Vizuál " + (d.visualOK ? "jóváhagyva" : "még nincs jóváhagyva") : "A kép még nem készült el"}">${d.visualOK ? ICON.check : ""}Vizuál</span>`;
};

/* ---------- Belépés ---------- */
const loginShell = (inner) => `<div class="login"><form class="login-card" id="auth-form" autocomplete="on">${bubbleLogo()}${inner}</form></div>`;
function renderLogin(err, email = "") {
  $("#app").innerHTML = loginShell(`
      <h1>Social tartalmak jóváhagyása</h1>
      <p class="muted">2026. december – 2027. május</p>
      ${chainsLockup()}
      <label class="fld"><span>E-mail cím</span><input type="email" name="email" autocomplete="username" required value="${esc(email)}" ${email ? "" : "autofocus"}></label>
      <label class="fld"><span>Jelszó</span><input type="password" name="pw" autocomplete="current-password" required ${email ? "autofocus" : ""}></label>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}
      <button class="btn primary wide" type="submit">Belépés</button>
      <p class="fine">Elfelejtetted a jelszavad, vagy még nincs fiókod? Írj a DOUPLA-nak (attila.lorincz@doupla.com), és küldünk új belépési linket.</p>`);
  $("#auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("button[type=submit]", e.target); btn.disabled = true; btn.textContent = "Belépés…";
    const email = e.target.email.value.trim().toLowerCase();
    const { error } = await sbClient().auth.signInWithPassword({ email, password: e.target.pw.value });
    if (error) return renderLogin(error.message.includes("Invalid") ? "Hibás e-mail cím vagy jelszó." : error.message, email);
    afterLogin();
  });
}
async function renderInvite() {
  const q = new URLSearchParams(location.hash.split("?")[1] || "");
  const th = q.get("th"), type = q.get("t") || "invite", email = q.get("e") || "";
  history.replaceState(null, "", location.pathname + "#/");
  $("#app").innerHTML = loginShell(`<h1>Belépési link ellenőrzése…</h1><p class="muted">${esc(email)}</p>`);
  if (!th) return renderLogin("A link hiányos. Kérj újat a DOUPLA-tól.", email);
  const { error } = await sbClient().auth.verifyOtp({ token_hash: th, type });
  if (error) return renderLogin("Ez a belépési link lejárt vagy már felhasználták. Kérj újat a DOUPLA-tól.", email);
  renderSetPassword(email, type === "invite");
}
function renderSetPassword(email, first, err) {
  $("#app").innerHTML = loginShell(`
      <h1>${first ? "Üdv a HELLO! social felületén!" : "Új jelszó beállítása"}</h1>
      <p class="muted">${esc(email)}</p>
      <label class="fld"><span>Jelszó (legalább 10 karakter)</span><input type="password" name="pw" autocomplete="new-password" minlength="10" required autofocus></label>
      <label class="fld"><span>Jelszó még egyszer</span><input type="password" name="pw2" autocomplete="new-password" minlength="10" required></label>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}
      <button class="btn primary wide" type="submit">Jelszó mentése és belépés</button>
      <p class="fine">Ezzel az e-mail címmel és jelszóval léphetsz be legközelebb.</p>`);
  $("#auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw = e.target.pw.value, pw2 = e.target.pw2.value;
    if (pw.length < 10) return renderSetPassword(email, first, "A jelszó legalább 10 karakter legyen.");
    if (pw !== pw2) return renderSetPassword(email, first, "A két jelszó nem egyezik.");
    const { error } = await sbClient().auth.updateUser({ password: pw });
    if (error) return renderSetPassword(email, first, error.message);
    afterLogin();
  });
}
async function loadData(key) {
  const buf = await openBin("data.bin", key);
  S.key = key;
  S.data = JSON.parse(new TextDecoder().decode(buf));
  S.posts = S.data.posts.slice().sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  S.byId = Object.fromEntries(S.posts.map((p) => [p.id, p]));
  S.media = S.data.media;
}
async function afterLogin() {
  const c = sbClient();
  const { data: { session } } = await c.auth.getSession();
  if (!session) return renderLogin();
  $("#app").innerHTML = loginShell(`<h1>Betöltés…</h1><p class="muted">${esc(session.user.email)}</p>`);
  const [{ data: prof }, { data: keyRow }] = await Promise.all([
    c.from("hs_profiles").select("name,org,role,email").eq("id", session.user.id).maybeSingle(),
    c.from("hs_content_key").select("key_b64").maybeSingle(),
  ]);
  if (!prof || !keyRow) {
    await c.auth.signOut();
    return renderLogin("Ehhez a fiókhoz most nincs hozzáférés. Írj a DOUPLA-nak.", session.user.email);
  }
  try {
    const key = await crypto.subtle.importKey("raw", b64d(keyRow.key_b64), { name: "AES-GCM" }, false, ["decrypt"]);
    await loadData(key);
  } catch {
    return renderLogin("A tartalmat nem sikerült megnyitni. Szólj a DOUPLA-nak.", session.user.email);
  }
  S.user = { name: prof.name, org: prof.org, email: prof.email, superadmin: prof.role === "superadmin", role: prof.role === "superadmin" ? "agency" : "client" };
  try {
    const { data: rows } = await c.from("hs_strategy").select("month,data,sort").order("sort");
    S.strategy = { general: (rows || []).find((r) => r.month === "_general")?.data || null, months: (rows || []).filter((r) => r.month !== "_general").map((r) => r.data) };
  } catch { S.strategy = { general: null, months: [] }; }
  startApp();
}
async function logout() {
  try { await sbClient().auth.signOut(); } catch { /* mindegy */ }
  location.hash = ""; location.reload();
}

async function startApp() {
  S.store = new SupaStore();
  deriveAll();
  renderShell();
  await syncEvents(true);
  route();
  S.store.subscribe((e) => {
    if (!e || !e.id || !e.created_at) { syncEvents(false); return; }
    if (e.internal && S.user.role !== "agency") return;
    if (mergeEvent(e)) { S.lastSync = S.events[S.events.length - 1].created_at; deriveAll(); softRefresh(); if (e.author !== S.user.name) SND.play("notify"); }
  });
  setInterval(() => { if (!document.hidden) syncEvents(false); }, (C.pollSeconds || 30) * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) syncEvents(false); });
  sbClient().auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") location.reload(); });
}

/* ---------- Váz ---------- */
const NAV = [
  ["attekintes", "Áttekintés", "home", false, "Főoldal"],
  ["naptar", "Naptár", "cal"],
  ["lista", "Lista", "list"],
  ["feed", "Feed-előnézet", "grid", false, "Feed"],
  ["tabla", "Munkafolyamat", "board", false, "Tábla"],
  ["strategia", "Stratégia", "target"],
  ["felhasznalok", "Felhasználók", "users", true, "Fiókok"],
];
function renderShell() {
  const m = S.data.meta;
  const nav = NAV.filter((n) => !n[3] || S.user.superadmin);
  $("#app").innerHTML = `
  <div class="shell">
    <aside class="side">
      <a class="brand" href="#/attekintes">${bubbleLogo(true)}<span><b>social</b><small>${esc(m.subtitle)}</small></span></a>
      <nav class="nav">${nav.map(([k, l, i, , sh]) => `<a href="#/${k}" data-nav="${k}" title="${l}">${ICON[i]}<span class="nl">${l}</span><span class="ns">${sh || l}</span></a>`).join("")}</nav>
      <div class="side-foot">
        <div class="side-chains">${chainsLockup()}</div>
        <div class="sync" id="sync-badge"></div>
        <button class="me" id="me-btn">${avatar({ author: S.user.name, role: S.user.role })}<span><b>${esc(S.user.name)}</b><small>${esc(S.user.org)}${S.user.superadmin ? " · admin" : " · ügyfél"}</small></span>${ICON.more}</button>
      </div>
    </aside>
    <main class="main">
      <header class="bar" id="bar"></header>
      <section class="view" id="view"></section>
    </main>
  </div>`;
  $("#me-btn").addEventListener("click", openMeMenu);
  renderSyncBadge();
}
function renderSyncBadge() {
  const el = $("#sync-badge"); if (!el || !S.store) return;
  if (S.syncError) el.innerHTML = `<span class="dot err"></span><span><b>Kapcsolati hiba</b><small>${esc(S.syncError)}</small></span>`;
  else el.innerHTML = `<span class="dot ok"></span><span><b>${S.live ? "Élő kapcsolat" : "Közös tárhely"}</b><small>Mindenki ugyanazt látja</small></span>`;
}
function openMeMenu(ev) {
  closePop();
  const pop = document.createElement("div");
  pop.className = "pop";
  pop.innerHTML = `
    <div class="pop-who"><b>${esc(S.user.name)}</b><small>${esc(S.user.email)}</small></div>
    <button data-a="pw">Jelszó módosítása</button>
    ${S.user.superadmin ? `<button data-a="users">Felhasználók kezelése</button>` : ""}
    <button data-a="snd">Hangjelzések: ${SND.on() ? "bekapcsolva" : "kikapcsolva"}</button>
    <button data-a="csv">Visszajelzések exportálása (CSV)</button>
    <button data-a="help">Gyorsbillentyűk</button>
    <hr><button data-a="out" class="danger">Kijelentkezés</button>`;
  document.body.appendChild(pop);
  const r = ev.currentTarget.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8)) + "px";
  pop.style.top = Math.max(8, r.top - pop.offsetHeight - 8) + "px";
  pop.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return; closePop();
    if (a === "out") logout();
    if (a === "pw") passwordDialog();
    if (a === "users") location.hash = "#/felhasznalok";
    if (a === "csv") exportCsv();
    if (a === "snd") { SND.set(!SND.on()); SND.play("tap"); toast(SND.on() ? "Hangjelzések bekapcsolva." : "Hangjelzések kikapcsolva."); }
    if (a === "help") showHelp();
  });
  setTimeout(() => document.addEventListener("click", closePop, { once: true }), 0);
}
function passwordDialog() {
  openSheet(`<h2>Jelszó módosítása</h2>
    <label class="fld"><span>Új jelszó (legalább 10 karakter)</span><input type="password" id="np1" autocomplete="new-password" minlength="10"></label>
    <label class="fld"><span>Még egyszer</span><input type="password" id="np2" autocomplete="new-password" minlength="10"></label>
    <div class="sheet-act"><button class="btn ghost" data-x>Mégse</button><button class="btn primary" data-ok>Mentés</button></div>`, (el) => {
    $("#np1", el).focus();
    $("[data-x]", el).onclick = () => el.remove();
    $("[data-ok]", el).onclick = async () => {
      const a = $("#np1", el).value, b = $("#np2", el).value;
      if (a.length < 10) return toast("Legalább 10 karakter kell.", "error");
      if (a !== b) return toast("A két jelszó nem egyezik.", "error");
      const { error } = await sbClient().auth.updateUser({ password: a });
      if (error) return toast(error.message, "error");
      el.remove(); toast("Jelszó módosítva.", "ok");
    };
  });
}
function closePop() { $$(".pop").forEach((p) => p.remove()); }
function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportCsv() {
  const rows = [["Poszt", "Dátum", "Lánc", "Formátum", "Cím", "Státusz", "Szöveg OK", "Vizuál OK", "Típus", "Szerző", "Időpont", "Szöveg"]];
  for (const p of S.posts) {
    const d = st(p.id);
    const evs = S.events.filter((e) => e.post_id === p.id && (!e.internal || S.user.role === "agency"));
    const base = [p.id, p.date, p.chain, p.format, p.title, STATUS[d.status].label, d.copyOK ? "igen" : "nem", hasVisual(p) ? (d.visualOK ? "igen" : "nem") : "nincs kép"];
    if (!evs.length) rows.push([...base, "", "", "", ""]);
    for (const e of evs) rows.push([...base, eventLabel(e), e.author, e.created_at.replace("T", " ").slice(0, 16), e.body || ""]);
  }
  const csv = "\ufeff" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  download(`hello-social-visszajelzesek-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv");
}
function showHelp() {
  openSheet(`<h2>Gyorsbillentyűk</h2>
  <table class="keys">
    <tr><td><kbd>←</kbd> <kbd>→</kbd></td><td>Előző / következő poszt a megnyitott nézetben</td></tr>
    <tr><td><kbd>A</kbd></td><td>Jóváhagyás (ügyfél)</td></tr>
    <tr><td><kbd>M</kbd></td><td>Módosítás kérése</td></tr>
    <tr><td><kbd>P</kbd></td><td>Megjegyzés a képre</td></tr>
    <tr><td><kbd>C</kbd></td><td>Hozzászólás mező</td></tr>
    <tr><td><kbd>Esc</kbd></td><td>Bezárás</td></tr>
  </table>`);
}

/* ---------- Eszköztár ---------- */
function renderBar(view, extra = "") {
  const f = S.filters;
  const chains = [["all", "Mind"], ["CBA", chainLogo("CBA")], ["Príma", chainLogo("Príma")], ["Közös", "Közös"]];
  const titles = { attekintes: "Áttekintés", naptar: "Naptár", lista: "Lista", feed: "Feed-előnézet", tabla: "Munkafolyamat", strategia: "Stratégia", felhasznalok: "Felhasználók" };
  const showFilters = !["attekintes", "felhasznalok", "strategia"].includes(view);
  $("#bar").innerHTML = `
    <div class="bar-l"><a class="m-logo" href="#/attekintes">${bubbleLogo(true)}</a><h1>${titles[view] || ""}</h1>${extra}</div>
    ${showFilters ? `<div class="bar-r">
      ${view !== "feed" ? `<div class="seg sm">${chains.map(([k, l]) => `<label><input type="radio" name="fc" value="${k}" ${f.chain === k ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>` : ""}
      <select id="ff" aria-label="Formátum"><option value="all">Minden formátum</option><option value="statik" ${f.format === "statik" ? "selected" : ""}>Statikus</option><option value="videó" ${f.format === "videó" ? "selected" : ""}>Videó</option></select>
      ${!["tabla", "feed"].includes(view) ? `<select id="fs" aria-label="Státusz"><option value="all">Minden státusz</option>${STATUS_ORDER.map((s) => `<option value="${s}" ${f.status === s ? "selected" : ""}>${STATUS[s].label}</option>`).join("")}</select>` : ""}
      <label class="tgl"><input type="checkbox" id="fm" ${f.mine ? "checked" : ""}><span>Rám vár</span></label>
      <input type="search" id="fq" placeholder="Keresés…" value="${esc(f.q)}">
    </div>` : ""}`;
  if (!showFilters) return;
  $$("input[name=fc]").forEach((r) => r.addEventListener("change", () => { f.chain = r.value; route(); }));
  $("#ff").addEventListener("change", (e) => { f.format = e.target.value; route(); });
  $("#fs")?.addEventListener("change", (e) => { f.status = e.target.value; route(); });
  $("#fm").addEventListener("change", (e) => { f.mine = e.target.checked; route(); });
  let t; $("#fq").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { f.q = e.target.value; route(true); }, 200); });
}

/* ---------- Útválasztás ---------- */
function parseHash() { const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent); return { view: parts[0] || "attekintes", arg: parts[1], post: parts[0] === "poszt" ? parts[1] : null }; }
let lastView = "attekintes", lastArg;
function route(keepFocus) {
  if (!S.user || !$("#view")) return;
  const h = parseHash();
  let view = h.view, arg = h.arg;
  if (view === "poszt") { view = lastView; arg = lastArg; }
  else { lastView = view; lastArg = arg; }
  $$(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.nav === view));
  const focusSearch = keepFocus && document.activeElement?.id === "fq";
  const caret = focusSearch ? document.activeElement.selectionStart : 0;
  if (!keepFocus || !focusSearch) renderBar(view, barExtra(view, arg));
  const v = $("#view");
  v.className = "view v-" + view;
  ({ attekintes: viewOverview, naptar: viewCalendar, lista: viewList, feed: viewFeed, tabla: viewBoard, strategia: viewStrategy, felhasznalok: viewUsers }[view] || viewOverview)(v, arg);
  hydrate(v);
  if (focusSearch) { const q = $("#fq"); q.focus(); q.setSelectionRange(caret, caret); }
  if (h.post && S.byId[h.post]) openPost(h.post); else if (!h.post && S.openId) closePost(true);
}
function barExtra(view, arg) {
  if (view === "naptar") {
    const months = S.data.meta.months;
    const cur = arg && months.includes(arg) ? arg : defaultMonth();
    const i = months.indexOf(cur), prev = months[i - 1], next = months[i + 1];
    const arrow = (mm, dir, lbl) => mm
      ? `<a href="#/naptar/${mm}" class="mstep" aria-label="${lbl}" title="${lbl}">${dir}</a>`
      : `<span class="mstep off" aria-hidden="true">${dir}</span>`;
    const years = new Set(months.map((mm) => mm.slice(0, 4))).size > 1;
    return `<div class="months">${arrow(prev, "‹", "Előző hónap")}${months.map((mm) => { const [y, m] = mm.split("-").map(Number); return `<a href="#/naptar/${mm}" class="${mm === cur ? "on" : ""}">${MONTHS[m - 1]}${years && m === 12 ? ` <small>${y}</small>` : ""}</a>`; }).join("")}${arrow(next, "›", "Következő hónap")}</div>`;
  }
  if (view === "feed") {
    const cur = arg === "Príma" ? "Príma" : "CBA";
    return `<div class="months logos"><a href="#/feed/CBA" class="${cur === "CBA" ? "on" : ""}">${chainLogo("CBA")}</a><a href="#/feed/Príma" class="${cur === "Príma" ? "on" : ""}">${chainLogo("Príma")}</a></div>`;
  }
  return "";
}
document.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  if (!location.hash.startsWith("#/naptar") || S.openId) return;
  if (document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
  const a = $(`.months .mstep[aria-label="${e.key === "ArrowLeft" ? "Előző hónap" : "Következő hónap"}"]`);
  if (a && a.tagName === "A") { e.preventDefault(); location.hash = a.getAttribute("href"); }
});
function defaultMonth() {
  const months = S.data.meta.months;
  const firstOpen = S.posts.find((p) => ["client", "changes"].includes(st(p.id).status));
  const t = today(); const mm = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
  if (months.includes(mm)) return mm;
  return firstOpen ? firstOpen.date.slice(0, 7) : months[0];
}
function softRefresh() {
  renderSyncBadge();
  const typing = document.activeElement && ["TEXTAREA", "INPUT"].includes(document.activeElement.tagName) && document.activeElement.value;
  if (typing) return;
  const scroll = $("#view")?.scrollTop;
  if (parseHash().view !== "felhasznalok") route(true);
  if ($("#view")) $("#view").scrollTop = scroll;
  if (S.openId) renderModalSide();
}

/* ---------- Áttekintés ---------- */
function eventLabel(e) {
  const sc = (e.data?.scope || []).map((x) => x === "copy" ? "szöveg" : "vizuál").join(" + ");
  switch (e.type) {
    case "approve": return `jóváhagyta${sc ? ` (${sc})` : ""}`;
    case "changes": return `módosítást kért${sc ? ` (${sc})` : ""}`;
    case "status": return `státusz: ${STATUS[e.data?.to]?.label || e.data?.to}`;
    case "caption": return "új szövegváltozatot töltött fel";
    case "pin": return "megjegyzést tett a képre";
    case "resolve": return "megoldottnak jelölt egy megjegyzést";
    default: return e.data?.suggestion ? "szövegjavaslatot küldött" : "hozzászólt";
  }
}
function viewOverview(v) {
  const posts = S.posts, total = posts.length;
  const count = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0]));
  posts.forEach((p) => count[st(p.id).status]++);
  const done = count.approved + count.scheduled + count.published;
  const copyDone = posts.filter((p) => st(p.id).copyOK).length;
  const isClient = S.user.role === "client";
  const waiting = posts.filter(needsMe).sort((a, b) => a.date.localeCompare(b.date));
  const t = today();
  const upcoming = posts.filter((p) => { const dd = diffDays(dueOf(p), t); return dd >= -3 && dd <= 14 && !["approved", "scheduled", "published"].includes(st(p.id).status); });
  const checks = posts.filter((p) => p.check);
  const recent = S.events.filter((e) => e.type !== "resolve" && (!e.internal || !isClient)).slice(-12).reverse();
  const m = S.data.meta;
  const bar = STATUS_ORDER.filter((s) => count[s]).map((s) => `<i class="${STATUS[s].cls}" style="flex:${count[s]}" title="${STATUS[s].label}: ${count[s]}"></i>`).join("");
  const nextDue = waiting.length ? dueOf(waiting[0]) : null;
  v.innerHTML = `
  <div class="ov">
    <section class="hero">
      <div class="hero-txt">
        <p class="eyebrow">${esc(m.client)} · ${esc(m.orderCode)}</p>
        <h2>Szia, ${esc(S.user.name.split(" ").slice(-1)[0])}!</h2>
        ${nextDue ? `<div class="flap-row">${flap(Math.max(0, diffDays(nextDue, t)) + " NAP")}<small>a következő jóváhagyási határidőig</small></div>` : ""}
        <p class="lead">${waiting.length
          ? `<b>${waiting.length} poszt</b> vár rád${nextDue ? `, a legközelebbi határidő <b>${fmtDate(nextDue)}</b>` : "."}`
          : "Most semmi nem vár rád. Ha jön új anyag, itt látod először."}</p>
        <p class="muted small">${esc(m.rhythm)}. Jóváhagyási határidő: a megjelenés előtt ${m.dueDays} nappal.</p>
        ${waiting.length ? `<a class="btn primary" href="#/poszt/${esc(waiting[0].id)}">${isClient ? "Jóváhagyás indítása" : "Következő teendő"} ${ICON.right}</a>` : ""}
      </div>
      <div class="hero-stats">
        <div class="big-num"><b>${done}</b><span>/ ${total}</span></div>
        <p>poszt teljesen jóváhagyva</p>
        <div class="stackbar">${bar}</div>
        <ul class="legend">${STATUS_ORDER.filter((s) => count[s]).map((s) => `<li><i class="${STATUS[s].cls}"></i>${STATUS[s].label}<b>${count[s]}</b></li>`).join("")}</ul>
        <p class="muted small">Szövegek: ${copyDone} / ${total} jóváhagyva</p>
      </div>
    </section>

    <section class="card">
      <header><h3>${isClient ? "Jóváhagyásra vár" : "Teendők"}</h3><span class="count">${waiting.length}</span></header>
      ${waiting.length ? `<div class="rows">${waiting.slice(0, 8).map(rowMini).join("")}</div>${waiting.length > 8 ? `<a class="more" href="#/lista" data-mine="1">Mind a ${waiting.length} megnyitása ${ICON.right}</a>` : ""}` : `<p class="empty">Nincs nyitott teendő.</p>`}
    </section>

    <section class="card">
      <header><h3>Közelgő határidők</h3><span class="count">${upcoming.length}</span></header>
      ${upcoming.length ? `<div class="rows">${upcoming.slice(0, 8).map(rowMini).join("")}</div>` : `<p class="empty">A következő két hétben nincs lejáró jóváhagyás.</p>`}
    </section>

    <section class="card">
      <header><h3>Egyeztetendő pontok</h3><span class="count">${checks.length}</span></header>
      <div class="checks">${checks.map((p) => `<a href="#/poszt/${esc(p.id)}" class="chk-row"><span class="pid">${esc(p.id)}</span><span>${esc(p.check)}</span></a>`).join("")}</div>
    </section>

    <section class="card">
      <header><h3>Legutóbbi aktivitás</h3></header>
      ${recent.length ? `<ul class="feed-act">${recent.map((e) => `<li>${avatar(e)}<div><p><b>${esc(e.author)}</b> ${eventLabel(e)} · <a href="#/poszt/${esc(e.post_id)}">${esc(S.byId[e.post_id]?.title || e.post_id)}</a></p>${e.body && e.type !== "caption" ? `<q>${esc(e.body.slice(0, 160))}${e.body.length > 160 ? "…" : ""}</q>` : ""}<small>${fmtTime(e.created_at)}${e.internal ? " · belső" : ""}</small></div></li>`).join("")}</ul>` : `<p class="empty">Még nincs visszajelzés. Az első jóváhagyás vagy hozzászólás itt jelenik meg.</p>`}
    </section>
  </div>`;
  $(".more[data-mine]", v)?.addEventListener("click", () => { S.filters.mine = true; });
}
function dueLabel(p) {
  const d = st(p.id);
  if (["approved", "scheduled", "published"].includes(d.status)) return "";
  const dd = diffDays(dueOf(p), today());
  if (dd < 0) return `<span class="due late">Határidő lejárt (${fmtDate(dueOf(p))})</span>`;
  if (dd === 0) return `<span class="due soon">Határidő ma</span>`;
  if (dd <= 3) return `<span class="due soon">Határidő: ${dd} nap</span>`;
  return `<span class="due">Határidő: ${fmtDate(dueOf(p))}</span>`;
}
function rowMini(p) {
  const d = st(p.id);
  return `<a class="row-mini" href="#/poszt/${esc(p.id)}">
    ${thumbImg(p)}
    <span class="rm-main"><b>${esc(p.title)}</b><small>${fmtDate(pd(p.date), true)} · ${chainTag(p.chain)} · ${esc(p.format)}</small></span>
    <span class="rm-side">${statusPill(d.status)}${dueLabel(p)}</span>
  </a>`;
}

/* ---------- Stratégia ---------- */
function monthStats(mm) {
  const ps = S.posts.filter((p) => p.date.startsWith(mm));
  const core = ps.filter((p) => !p.extra), extra = ps.filter((p) => p.extra);
  const isUgc = (p) => /UGC|kreátor/i.test(p.title + " " + (p.imageNote || ""));
  const products = {};
  ps.forEach((p) => (p.product || "").split(/,| és /).map((x) => x.trim()).filter((x) => x.startsWith("HELLO! ") && !/Hűség/.test(x)).forEach((x) => (products[x] = (products[x] || 0) + 1)));
  return {
    ps, core, extra,
    stat: ps.filter((p) => p.format === "statik" && !isUgc(p)).length,
    vid: ps.filter((p) => p.format === "videó" && !isUgc(p)).length,
    ugc: extra.filter((p) => isUgc(p) && !/AI UGC/.test(p.title)).length,
    aiugc: extra.filter((p) => /AI UGC/.test(p.title)).length,
    loyal: ps.filter((p) => p.pillar === "Hűségprogram").length,
    hp: ps.filter((p) => /hellopont/i.test(p.caption + p.sub)).length,
    web: ps.filter((p) => /termékoldal|recept/i.test(p.caption) || (p.pillar !== "Hűségprogram" && /^HELLO! (Búza|Étkezési)/.test(p.product || ""))).length,
    products,
  };
}
function strategyMonthCard(m, x) {
  const li = (arr) => `<ul>${(arr || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  return `<section class="card st-month" id="strat-${m.month}">
      <header><div><p class="eyebrow">${esc(m.label)}</p><h3>${esc(m.theme)}</h3></div>
        <a class="btn sm" href="#/naptar/${m.month}">${ICON.cal} Naptár</a></header>
      <div class="st-kpis">
        <span><b>${x.stat}</b> kép</span><span><b>${x.vid}</b> videó</span>
        ${x.aiugc ? `<span><b>${x.aiugc}</b> AI UGC</span>` : ""}${x.ugc ? `<span><b>${x.ugc}</b> valódi UGC</span>` : ""}
        <span><b>${x.loyal}</b> hűségposzt</span><span><b>${x.hp}</b> hellopont.hu-link</span><span><b>${x.web}</b> recept-link</span>
        ${x.extra.length ? `<span class="ex"><b>${x.extra.length}</b> extra javaslat</span>` : ""}
      </div>
      <blockquote class="st-cd">${esc(m.cd)}</blockquote>
      <div class="st-grid">
        <div><h4>Termékek</h4>${li(m.focusProducts)}</div>
        <div><h4>Hová terelünk</h4>${li(m.traffic)}</div>
        <div><h4>UGC</h4>${li(m.ugcPlan)}</div>
        <div><h4>Javaslatok</h4>${li(m.suggestions)}</div>
        <div><h4>Mit mérünk</h4>${li(m.kpis)}</div>
        <div><h4>Posztok</h4><div class="st-posts">${x.ps.map((p) => `<a href="#/poszt/${esc(p.id)}" title="${esc(p.title)}">${thumbImg(p)}<small>${esc(p.id)}</small></a>`).join("")}</div></div>
      </div>
    </section>`;
}
function viewStrategy(v) {
  const ST = S.strategy || { general: null, months: [] };
  if (!S.user.superadmin) {
    const m = ST.months[0];
    v.innerHTML = m
      ? `<div class="strat">${strategyMonthCard(m, monthStats(m.month))}</div>`
      : `<p class="empty">A következő hónap terve még nincs fent.</p>`;
    return;
  }
  const G = ST.general;
  if (!G || !ST.months.length) { v.innerHTML = `<p class="empty">A stratégia még nincs feltöltve.</p>`; return; }
  const all = ST.months.map((m) => [m, monthStats(m.month)]);
  const tot = all.reduce((a, [, x]) => { ["stat", "vid", "ugc", "aiugc", "hp", "web"].forEach((k) => (a[k] = (a[k] || 0) + x[k])); a.extra = (a.extra || 0) + x.extra.length; return a; }, {});
  const maxN = Math.max(...all.map(([, x]) => x.ps.length));
  const li = (arr) => `<ul>${(arr || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  v.innerHTML = `
  <div class="strat">
    <p class="st-note">Ezt az oldalt csak a DOUPLA látja. Az ügyfél mindig csak a következő hónap tervét látja.</p>
    <section class="card st-head">
      <h2>${esc(G.title)}</h2>
      <p>${esc(G.summary)}</p>
      <p class="muted">${esc(G.rhythm || "")}</p>
      <div class="st-totals">
        <div><b>${tot.stat}</b><span>kép</span></div>
        <div><b>${tot.vid}</b><span>videó</span></div>
        <div><b>${tot.aiugc}</b><span>AI UGC</span></div>
        <div><b>${tot.ugc}</b><span>valódi UGC</span></div>
        <div><b>${tot.hp}</b><span>hellopont.hu-link</span></div>
        <div><b>${tot.web}</b><span>recept-link</span></div>
      </div>
      <p class="muted small">Ebből ${tot.extra} poszt extra javaslat a kereten felül, a naptárban „extra” címkével.</p>
    </section>

    <section class="card st-chart">
      <header><h3>Posztok havonta</h3></header>
      <div class="bars">${all.map(([m, x]) => `<a class="bcol" href="#strat-${m.month}">
        <span class="bstack" style="height:${Math.round((x.ps.length / maxN) * 100)}%">
          <i class="b-st" style="flex:${x.stat}" title="Kép: ${x.stat}"></i><i class="b-vid" style="flex:${x.vid}" title="Videó: ${x.vid}"></i><i class="b-ex" style="flex:${x.ugc + x.aiugc}" title="UGC: ${x.ugc + x.aiugc}"></i>
        </span><b>${x.ps.length}</b><small>${esc(m.label)}</small></a>`).join("")}</div>
      <ul class="legend inline"><li><i class="b-st"></i>Kép</li><li><i class="b-vid"></i>Videó</li><li><i class="b-ex"></i>UGC</li></ul>
    </section>

    <section class="card">
      <header><h3>Szabályok</h3></header>${li(G.principles)}
    </section>
    <section class="card">
      <header><h3>Hová terelünk</h3></header>
      <dl class="st-dl"><dt>hellopont.hu</dt><dd>${esc(G.traffic.hellopont)}</dd><dt>Termékoldal</dt><dd>${esc(G.traffic.web)}</dd><dt>UTM</dt><dd><code>${esc(G.traffic.utm)}</code></dd></dl>
    </section>
    <section class="card st-wide">
      <header><h3>UGC-formátumok</h3></header>
      <div class="st-ugc">${G.ugc.map((u) => `<div><b>${esc(u.type)}</b><p>${esc(u.what)}</p><small>${esc(u.len)}</small></div>`).join("")}</div>
    </section>

    ${all.map(([m, x]) => strategyMonthCard(m, x)).join("")}
  </div>`;
  $$(".bcol", v).forEach((a) => a.onclick = (e) => { e.preventDefault(); $(a.getAttribute("href"), v)?.scrollIntoView({ behavior: "smooth", block: "start" }); });
}

/* ---------- Naptár ---------- */
function viewCalendar(v, arg) {
  const months = S.data.meta.months;
  const mm = arg && months.includes(arg) ? arg : defaultMonth();
  const [y, m] = mm.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const start = addDays(first, -((first.getDay() + 6) % 7));
  const list = filtered();
  const byDate = {};
  list.forEach((p) => (byDate[p.date] ||= []).push(p));
  const t = today();
  let cells = "";
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i >= 35 && d.getMonth() !== m - 1) break;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const ps = byDate[key] || [];
    cells += `<div class="cell ${d.getMonth() !== m - 1 ? "out" : ""} ${+d === +t ? "today" : ""}">
      <span class="dn">${d.getDate()}</span>
      ${ps.map((p) => { const s = st(p.id); return `<a class="cchip ${STATUS[s.status].cls}" href="#/poszt/${esc(p.id)}" title="${esc(p.title)}">
        ${thumbImg(p)}
        <span class="cc-txt"><span class="cc-top">${chainTag(p.chain)}${fmtIcon(p.format)}${p.extra ? `<em class="xtag">extra</em>` : ""}${s.openComments ? `<em class="cnt">${ICON.chat}${s.openComments}</em>` : ""}</span><b>${esc(p.title)}</b><span class="cc-st"><i></i>${STATUS[s.status].short}</span></span>
      </a>`; }).join("")}
    </div>`;
  }
  const monthPosts = list.filter((p) => p.date.startsWith(mm));
  const appr = monthPosts.filter((p) => ["approved", "scheduled", "published"].includes(st(p.id).status)).length;
  v.innerHTML = `
    <div class="cal-head"><h2>${MONTHS[m - 1]} ${y}</h2><p class="muted">${monthPosts.length} poszt · ${appr} jóváhagyva</p></div>
    <div class="cal">
      ${["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"].map((d) => `<div class="wd">${d}</div>`).join("")}
      ${cells}
    </div>
    <div class="cal-agenda">${monthPosts.map(rowMini).join("") || `<p class="empty">Ebben a hónapban nincs a szűrésnek megfelelő poszt.</p>`}</div>`;
}

/* ---------- Lista ---------- */
function viewList(v) {
  const list = filtered();
  const isClient = S.user.role === "client";
  S.selected.forEach((id) => { if (!list.find((p) => p.id === id)) S.selected.delete(id); });
  v.innerHTML = `
    <div class="bulk ${S.selected.size ? "on" : ""}" id="bulk">
      <span><b id="bulk-n">${S.selected.size}</b> kijelölve</span>
      ${isClient ? `<button class="btn ok sm" data-bulk="approve">${ICON.check} Jóváhagyom mindet</button>` : `<button class="btn sm" data-bulk="client">Ügyfélnek küldés</button><button class="btn sm" data-bulk="scheduled">Időzítve</button><button class="btn sm" data-bulk="published">Megjelent</button>`}
      <button class="btn ghost sm" data-bulk="clear">Kijelölés törlése</button>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th class="c-chk"><input type="checkbox" id="chk-all" aria-label="Összes kijelölése"></th><th>Poszt</th><th>Megjelenés</th><th>Lánc</th><th>Formátum</th><th>Pillér</th><th>Jóváhagyás</th><th>Státusz</th><th class="c-n">${ICON.chat}</th></tr></thead>
      <tbody>${list.map((p) => { const d = st(p.id); return `<tr data-id="${esc(p.id)}" class="${S.selected.has(p.id) ? "sel" : ""}">
        <td class="c-chk"><input type="checkbox" data-chk="${esc(p.id)}" ${S.selected.has(p.id) ? "checked" : ""} aria-label="Kijelölés"></td>
        <td class="c-post">${thumbImg(p)}<span><b>${esc(p.title)}</b><small>${esc(p.id)} · ${esc(p.headline || "")}</small></span></td>
        <td class="c-date"><b>${fmtDate(pd(p.date))}</b><small>${DAYS[pd(p.date).getDay()]}</small>${dueLabel(p)}</td>
        <td>${chainTag(p.chain)}</td>
        <td class="c-fmt">${fmtIcon(p.format)} ${esc(p.format)}</td>
        <td class="c-pil">${esc(p.pillar)}</td>
        <td class="c-ab">${approvalBadges(p)}</td>
        <td>${statusPill(d.status)}</td>
        <td class="c-n">${d.openComments || ""}</td>
      </tr>`; }).join("")}</tbody>
    </table></div>
    ${list.length ? "" : `<p class="empty">Nincs a szűrésnek megfelelő poszt.</p>`}`;
  const sync = () => {
    $("#bulk-n").textContent = S.selected.size;
    $("#bulk").classList.toggle("on", S.selected.size > 0);
    $$("tr[data-id]", v).forEach((tr) => tr.classList.toggle("sel", S.selected.has(tr.dataset.id)));
  };
  $$("[data-chk]", v).forEach((c) => c.addEventListener("change", () => { c.checked ? S.selected.add(c.dataset.chk) : S.selected.delete(c.dataset.chk); sync(); }));
  $("#chk-all").addEventListener("change", (e) => { $$("[data-chk]", v).forEach((c) => { c.checked = e.target.checked; c.checked ? S.selected.add(c.dataset.chk) : S.selected.delete(c.dataset.chk); }); sync(); });
  $$("tbody tr", v).forEach((tr) => tr.addEventListener("click", (e) => { if (e.target.closest(".c-chk")) return; location.hash = "#/poszt/" + tr.dataset.id; }));
  $$("[data-bulk]", v).forEach((b) => b.addEventListener("click", async () => {
    const a = b.dataset.bulk;
    if (a === "clear") { S.selected.clear(); sync(); $("#chk-all").checked = false; $$("[data-chk]", v).forEach((c) => (c.checked = false)); return; }
    const ids = [...S.selected];
    if (a === "approve") {
      if (!confirm(`${ids.length} poszt jóváhagyása (szöveg + elkészült vizuál)?`)) return;
      for (const id of ids) await addEvent(id, "approve", "", { scope: hasVisual(S.byId[id]) ? ["copy", "visual"] : ["copy"], bulk: true });
      toast(`${ids.length} poszt jóváhagyva.`, "ok");
    } else {
      for (const id of ids) await addEvent(id, "status", "", { from: st(id).status, to: a, bulk: true });
      toast(`${ids.length} poszt: ${STATUS[a].label}.`, "ok");
    }
    S.selected.clear(); route();
  }));
}

/* ---------- Feed-előnézet ---------- */
function viewFeed(v, arg) {
  const chain = arg === "Príma" ? "Príma" : "CBA";
  const list = S.posts.filter((p) => p.chain === chain || p.chain === "Közös").filter((p) => S.filters.format === "all" || p.format === S.filters.format).slice().reverse();
  const handle = chain;
  v.innerHTML = `
  <div class="feedwrap">
    <div class="phone">
      <div class="ig-top"><b>${handle}</b><span>${ICON.more}</span></div>
      <div class="ig-prof">
        <div class="ig-av">${chainLogo(chain)}</div>
        <div class="ig-nums"><span><b>${list.length}</b>tervezett bejegyzés</span><span><b>${list.filter((p) => ["approved", "scheduled", "published"].includes(st(p.id).status)).length}</b>jóváhagyva</span></div>
      </div>
      <p class="ig-bio"><b>${chain}</b><br>HELLO! saját márka · 2026. december – 2027. május tervezett rácsa</p>
      <div class="ig-tabs"><span class="on">${ICON.grid}</span><span>${fmtIcon("videó")}</span></div>
      <div class="ig-grid">${list.map((p) => { const s = st(p.id); return `<a href="#/poszt/${esc(p.id)}" class="ig-cell ${STATUS[s.status].cls}">${thumbImg(p)}${p.format === "videó" ? `<span class="ig-v">${fmtIcon("videó")}</span>` : ""}${(p.slides || []).length > 1 || (p.carousel || []).length ? `<span class="ig-v car">▣</span>` : ""}<span class="ig-st"><i></i></span><span class="ig-d">${fmtDate(pd(p.date))}</span></a>`; }).join("")}</div>
    </div>
    <aside class="feed-side card">
      <h3>Így áll össze a ${chain} rács</h3>
      <p class="muted">A legfrissebb poszt van elöl, ahogy az Instagramon is. A hétfői közös HELLO! posztok minden lánc rácsában szerepelnek, a Privát oldalán is.</p>
      <ul class="legend col">${["client", "changes", "approved", "draft"].map((s) => `<li><i class="${STATUS[s].cls}"></i>${STATUS[s].label}</li>`).join("")}</ul>
      <p class="muted small">A szürke csempéknél a kép még készül, a szöveg már véleményezhető.</p>
    </aside>
  </div>`;
}

/* ---------- Munkafolyamat (kanban) ---------- */
function viewBoard(v) {
  const list = filtered();
  const isAgency = S.user.role === "agency";
  const cols = STATUS_ORDER;
  v.innerHTML = `<div class="board">${cols.map((s) => {
    const ps = list.filter((p) => st(p.id).status === s);
    return `<div class="kcol" data-col="${s}">
      <header class="${STATUS[s].cls}"><i></i><b>${STATUS[s].label}</b><span>${ps.length}</span></header>
      <div class="col-body">${ps.map((p) => { const d = st(p.id); return `<a class="kcard" href="#/poszt/${esc(p.id)}" draggable="${isAgency}" data-id="${esc(p.id)}">
        ${thumbImg(p)}
        <div><span class="cc-top">${chainTag(p.chain)}${fmtIcon(p.format)}<small>${fmtShort(pd(p.date))}</small></span><b>${esc(p.title)}</b>
        <span class="k-foot">${approvalBadges(p)}${d.openComments ? `<em class="cnt">${ICON.chat}${d.openComments}</em>` : ""}</span></div>
      </a>`; }).join("") || `<p class="col-empty">—</p>`}</div>
    </div>`; }).join("")}</div>
    ${isAgency ? `<p class="muted small board-hint">Húzd a kártyákat az oszlopok között a státusz módosításához.</p>` : ""}`;
  if (!isAgency) return;
  $$(".kcard", v).forEach((c) => c.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", c.dataset.id); c.classList.add("drag"); }));
  $$(".kcard", v).forEach((c) => c.addEventListener("dragend", () => c.classList.remove("drag")));
  $$(".kcol", v).forEach((col) => {
    col.addEventListener("dragover", (e) => { e.preventDefault(); col.classList.add("over"); });
    col.addEventListener("dragleave", () => col.classList.remove("over"));
    col.addEventListener("drop", async (e) => {
      e.preventDefault(); col.classList.remove("over");
      const id = e.dataTransfer.getData("text/plain"); const to = col.dataset.col;
      if (!id || st(id).status === to) return;
      await addEvent(id, "status", "", { from: st(id).status, to });
      toast(`${S.byId[id].title}: ${STATUS[to].label}`, "ok"); route();
    });
  });
}

/* ---------- Felhasználók (csak admin) ---------- */
async function adminCall(body) {
  const { data: { session } } = await sbClient().auth.getSession();
  const r = await fetch(`${C.supabaseUrl}/functions/v1/hs-admin`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: C.supabaseAnonKey, Authorization: `Bearer ${session?.access_token || ""}` },
    body: JSON.stringify({ origin: location.origin, ...body }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Hiba (${r.status})`);
  return j;
}
const ROLE_LABEL = { superadmin: "DOUPLA admin", user: "Ügyfél" };
function userStatus(u) {
  if (!u.active) return `<span class="pill st-draft"><i></i>Hozzáférés szünetel</span>`;
  if (u.password_set) return `<span class="pill st-approved"><i></i>Aktív</span>`;
  return `<span class="pill st-client"><i></i>Még nem lépett be</span>`;
}
async function viewUsers(v) {
  if (!S.user.superadmin) { v.innerHTML = `<p class="empty">Ehhez az oldalhoz admin jogosultság kell.</p>`; return; }
  v.innerHTML = `<div class="users">
    <section class="card">
      <header><h3>Hozzáférések</h3><button class="btn primary sm" id="u-new">+ Új felhasználó</button></header>
      <div id="u-list"><p class="empty">Betöltés…</p></div>
    </section>
    <section class="card u-help">
      <h3>Hogyan működik?</h3>
      <p>Új felhasználónál a rendszer egyszer használható belépési linket készít. Ezt te küldöd el neki a saját postafiókodból, a <b>Levél megnyitása</b> gomb kitölti a levelet. A linkre kattintva beállítja a jelszavát, utána e-mail címmel és jelszóval lép be.</p>
      <p>A link korlátozott ideig érvényes. Ha lejár, vagy valaki elfelejti a jelszavát, itt kérj neki <b>új belépési linket</b>.</p>
      <p class="muted small">DOUPLA admin: lát mindent, a belső megjegyzéseket és a gyártási adatokat is, léptetheti a státuszokat, szerkesztheti a szövegeket. Ügyfél: jóváhagy, módosítást kér, hozzászól.</p>
    </section>
  </div>`;
  $("#u-new").onclick = () => inviteDialog();
  try {
    const { users } = await adminCall({ action: "list" });
    $("#u-list", v).innerHTML = `<div class="u-wrap"><table class="tbl utbl"><thead><tr><th>Név</th><th>E-mail</th><th>Szerep</th><th>Állapot</th><th>Utolsó belépés</th><th></th></tr></thead><tbody>
      ${users.map((u) => `<tr data-email="${esc(u.email)}">
        <td><div class="u-name">${avatar({ author: u.name, role: u.role === "superadmin" ? "agency" : "client" })}<span><b>${esc(u.name)}</b><small>${esc(u.org)}</small></span></div></td>
        <td>${esc(u.email)}</td>
        <td>${esc(ROLE_LABEL[u.role] || u.role)}</td>
        <td>${userStatus(u)}</td>
        <td class="muted small">${u.last_sign_in_at ? fmtTime(u.last_sign_in_at) : "–"}</td>
        <td class="u-act">${u.active ? `<button class="btn sm" data-link="${esc(u.email)}">Új belépési link</button>` : ""}<button class="icon" data-more="${esc(u.email)}" title="További műveletek">${ICON.more}</button></td>
      </tr>`).join("")}</tbody></table></div>`;
    $$("[data-link]", v).forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { const u = users.find((x) => x.email === b.dataset.link); const r = await adminCall({ action: "link", email: u.email }); showLink(u, r.link, r.type === "invite"); }
      catch (e) { toast(e.message, "error"); }
      b.disabled = false;
    });
    $$("[data-more]", v).forEach((b) => b.onclick = (ev) => {
      ev.stopPropagation(); closePop();
      const u = users.find((x) => x.email === b.dataset.more);
      const self = u.email === S.user.email;
      const pop = document.createElement("div"); pop.className = "pop";
      pop.innerHTML = `${self ? `<div class="pop-who"><small>A saját fiókodat itt nem módosíthatod.</small></div>` : `
        <button data-r="${u.role === "superadmin" ? "user" : "superadmin"}">${u.role === "superadmin" ? "Legyen ügyfél" : "Legyen DOUPLA admin"}</button>
        <button data-act="${u.active ? "off" : "on"}" class="${u.active ? "danger" : ""}">${u.active ? "Hozzáférés elvétele" : "Hozzáférés visszaadása"}</button>`}`;
      document.body.appendChild(pop);
      const r = b.getBoundingClientRect();
      pop.style.left = Math.max(8, r.right - pop.offsetWidth) + "px"; pop.style.top = r.bottom + 6 + "px";
      pop.addEventListener("click", async (e) => {
        const t = e.target.closest("button"); if (!t) return; closePop();
        try {
          if (t.dataset.r) await adminCall({ action: "update", email: u.email, role: t.dataset.r });
          if (t.dataset.act) {
            if (t.dataset.act === "off" && !confirm(`${u.name} (${u.email}) nem tud majd belépni. Folytatod?`)) return;
            await adminCall({ action: "update", email: u.email, active: t.dataset.act === "on" });
          }
          toast("Mentve.", "ok"); viewUsers(v);
        } catch (err) { toast(err.message, "error"); }
      });
      setTimeout(() => document.addEventListener("click", closePop, { once: true }), 0);
    });
  } catch (e) {
    $("#u-list", v).innerHTML = `<p class="err">${esc(e.message)}</p>`;
  }
}
function inviteDialog() {
  openSheet(`<h2>Új felhasználó</h2>
    <label class="fld"><span>Név</span><input id="iv-name" maxlength="60" placeholder="pl. Dárdai Adrienn"></label>
    <label class="fld"><span>E-mail cím</span><input id="iv-email" type="email" placeholder="nev@cba.hu"></label>
    <label class="fld"><span>Cég</span><input id="iv-org" maxlength="40" value="CBA"></label>
    <div class="seg"><label><input type="radio" name="iv-role" value="user" checked><span>Ügyfél</span></label><label><input type="radio" name="iv-role" value="superadmin"><span>DOUPLA admin</span></label></div>
    <div class="sheet-act"><button class="btn ghost" data-x>Mégse</button><button class="btn primary" data-ok>Meghívólink készítése</button></div>`, (el) => {
    $("#iv-name", el).focus();
    $$("input[name=iv-role]", el).forEach((r) => r.onchange = () => { $("#iv-org", el).value = r.value === "superadmin" ? "DOUPLA" : "CBA"; });
    $("[data-x]", el).onclick = () => el.remove();
    $("[data-ok]", el).onclick = async (e) => {
      const name = $("#iv-name", el).value.trim(), email = $("#iv-email", el).value.trim().toLowerCase();
      const role = $("input[name=iv-role]:checked", el).value, org = $("#iv-org", el).value.trim();
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast("Név és érvényes e-mail cím kell.", "error");
      e.target.disabled = true;
      try {
        const r = await adminCall({ action: "invite", name, email, role, org });
        el.remove();
        if (location.hash.startsWith("#/felhasznalok")) viewUsers($("#view"));
        showLink({ name, email, role }, r.link, true);
      } catch (err) { toast(err.message, "error"); e.target.disabled = false; }
    };
  });
}
function showLink(u, link, first) {
  const subject = first ? "Meghívó: HELLO! social jóváhagyó felület" : "Új belépési link: HELLO! social";
  const body = first
    ? `Szia!\n\nElkészült a HELLO! social tartalmak jóváhagyó felülete, itt látjátok és hagyjátok jóvá a CBA, a Príma és a Privát posztjait.\n\nEzzel a linkkel tudod beállítani a jelszavad (egyszer használható, és pár órán belül lejár):\n${link}\n\nUtána ezen a címen lépsz be az e-mail címeddel és a jelszavaddal:\nhttps://cbahellosocial.douplademo.com\n\nÜdv,\n${S.user.name}\nDOUPLA`
    : `Szia!\n\nEzzel a linkkel tudsz új jelszót beállítani a HELLO! social felülethez (egyszer használható, és pár órán belül lejár):\n${link}\n\nÜdv,\n${S.user.name}\nDOUPLA`;
  const mailto = `mailto:${encodeURIComponent(u.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  openSheet(`<h2>${first ? "Meghívólink" : "Új belépési link"}: ${esc(u.name || u.email)}</h2>
    <p class="muted">Egyszer használható, és korlátozott ideig érvényes. Úgy add tovább, mint egy jelszót.</p>
    <div class="linkbox"><input id="lk" readonly value="${esc(link)}"><button class="btn sm" id="lk-copy">Másolás</button></div>
    <div class="sheet-act"><button class="btn ghost" data-x>Bezárás</button><a class="btn primary" href="${esc(mailto)}">Levél megnyitása</a></div>`, (el) => {
    $("[data-x]", el).onclick = () => el.remove();
    $("#lk-copy", el).onclick = (e) => { copied(e.currentTarget, link); toast("Link vágólapra másolva."); };
    $("#lk", el).onfocus = (e) => e.target.select();
  });
}

/* ---------- Poszt részletek (modal) ---------- */
function navList() { const l = filtered(); return l.find((p) => p.id === S.openId) ? l : S.posts; }
function openPost(id) {
  const isNew = S.openId !== id;
  S.openId = id;
  if (isNew) { S.slide = 0; S.pinMode = false; S.pvMedia = "video"; S.modalTab = "feedback"; const p = S.byId[id]; S.preview = defaultPreview(p); }
  const p = S.byId[id];
  const root = $("#modal-root");
  if (!root.firstChild) {
    root.innerHTML = `<div class="mo" role="dialog" aria-modal="true"><div class="mo-in" id="mo-in"></div></div>`;
    $(".mo", root).addEventListener("mousedown", (e) => { if (e.target.classList.contains("mo")) closePost(); });
    document.body.classList.add("noscroll");
  }
  const list = navList(); const i = list.findIndex((x) => x.id === id);
  const prev = list[i - 1], next = list[i + 1];
  $("#mo-in").innerHTML = `
    <header class="mo-head">
      <div class="mo-nav">
        <button class="icon" id="mo-prev" ${prev ? "" : "disabled"} title="Előző (←)">${ICON.left}</button>
        <span class="muted small">${i + 1} / ${list.length}</span>
        <button class="icon" id="mo-next" ${next ? "" : "disabled"} title="Következő (→)">${ICON.right}</button>
      </div>
      <div class="mo-title"><span class="pid">${esc(p.id)}</span>${p.extra ? `<em class="xtag">extra javaslat</em>` : ""}<h2>${esc(p.title)}</h2></div>
      <button class="icon" id="mo-close" title="Bezárás (Esc)">${ICON.close}</button>
    </header>
    <div class="mo-body">
      <div class="mo-prev" id="mo-preview"></div>
      <div class="mo-side" id="mo-side"></div>
    </div>`;
  $("#mo-close").onclick = () => closePost();
  $("#mo-prev").onclick = () => prev && (location.hash = "#/poszt/" + prev.id);
  $("#mo-next").onclick = () => next && (location.hash = "#/poszt/" + next.id);
  renderPreview(); renderModalSide();
}
function closePost(silent) {
  S.openId = null; $("#modal-root").innerHTML = ""; document.body.classList.remove("noscroll");
  if (!silent) history.replaceState(null, "", `#/${lastView}${lastArg ? "/" + lastArg : ""}`);
  route(true);
}
function defaultPreview(p) {
  const pl = (p.platforms || []).join(" ").toLowerCase();
  if (p.format === "videó") return pl.includes("tiktok") && !pl.includes("reels") ? "tiktok" : "reels";
  return "ig";
}
function slidesOf(p) { return p.slides && p.slides.length ? p.slides : (p.image ? [p.image] : []); }
function renderPreview() {
  const p = S.byId[S.openId]; const d = st(p.id);
  const slides = slidesOf(p);
  const s = Math.min(S.slide, Math.max(0, slides.length - 1));
  const modes = p.format === "videó" ? [["reels", "Reels"], ["tiktok", "TikTok"], ["fbr", "Facebook Reels"]] : [["ig", "Instagram"], ["fb", "Facebook"]];
  if (p.compare?.length === 2) modes.push(["cmp", "Összehasonlítás"]);
  const showVideo = p.video && !S.pinMode && S.pvMedia !== "key";
  const mode = modes.find((x) => x[0] === S.preview) ? S.preview : modes[0][0];
  const vertical = ["reels", "tiktok", "fbr"].includes(mode);
  const chainName = p.chain === "Közös" ? "CBA · Príma · Privát" : p.chain;
  const pins = d.pins.filter((x) => (x.data?.slide || 0) === s);
  const media = slides.length
    ? showVideo ? `<div class="stage vstage" id="stage"><video data-src="${esc(p.video)}" controls playsinline preload="auto"></video><span class="vbadge">${fmtIcon("videó")} Videó</span></div>`
    : `<div class="stage ${S.pinMode ? "pinning" : ""}" id="stage"><img data-src="${esc(slides[s])}" alt="${esc(p.title)}">
        ${pins.map((x) => `<button class="pinm ${x.resolved ? "res" : ""}" style="left:${x.data.x}%;top:${x.data.y}%" data-pin="${esc(x.id)}" title="${esc(x.body)}">${x.n}</button>`).join("")}
        ${slides.length > 1 ? `<button class="sl sl-l" ${s ? "" : "disabled"} data-sl="-1">${ICON.left}</button><button class="sl sl-r" ${s < slides.length - 1 ? "" : "disabled"} data-sl="1">${ICON.right}</button><div class="dots">${slides.map((_, k) => `<i class="${k === s ? "on" : ""}"></i>`).join("")}</div>` : ""}
        ${p.format === "videó" ? `<span class="vbadge">${fmtIcon("videó")} Kulcskép · ${esc((p.size || "").split(",").pop().trim() || "videó")}</span>` : ""}
      </div>`
    : `<div class="stage empty-stage"><div class="ph-big">${bubbleLogo(true)}<span class="hb-bubble">${esc(p.headline || p.title)}</span>${p.sub ? `<small>${esc(p.sub)}</small>` : ""}<em>A vizuál még készül. A szöveg már véleményezhető.</em></div></div>`;
  const cap = `<p class="cap"><b>${esc(chainName.toLowerCase().replace(/ · /g, "_").replace("príma", "prima"))}</b> ${esc(d.caption).replace(/\n/g, "<br>")}${p.hashtags ? `<br><span class="tags">${esc(p.hashtags)}</span>` : ""}</p>`;
  let frame;
  if (mode === "cmp") frame = `<div class="cmp" id="cmp" style="--pos:50%"><img data-src="${esc(p.compare[1])}" alt=""><div class="cmp-top"><img data-src="${esc(p.compare[0])}" alt=""></div><i class="cmp-bar"><b>‹ ›</b></i><input type="range" min="0" max="100" value="50" aria-label="Összehasonlítás csúszka"><span class="cmp-l">${esc((p.carousel?.[0] || "A").replace(/^\d+\.\s*/, ""))}</span><span class="cmp-r">${esc((p.carousel?.[1] || "B").replace(/^\d+\.\s*/, ""))}</span></div>`;
  else if (mode === "ig") frame = `<div class="pv pv-ig"><div class="pv-h"><span class="pv-av">${p.chain === "Közös" ? bubbleLogo(true) : chainLogo(p.chain)}</span><b>${esc(chainName)}</b>${ICON.more}</div>${media}<div class="pv-act">${ICON.heart}${ICON.chat}${ICON.share}<span></span>${ICON.save}</div>${cap}</div>`;
  else if (mode === "fb") frame = `<div class="pv pv-fb"><div class="pv-h"><span class="pv-av">${p.chain === "Közös" ? bubbleLogo(true) : chainLogo(p.chain)}</span><span><b>${esc(chainName)}</b><small>${fmtDate(pd(p.date))} · 🌐</small></span>${ICON.more}</div><p class="cap fb">${esc(d.caption).replace(/\n/g, "<br>")}${p.hashtags ? `<br><span class="tags">${esc(p.hashtags)}</span>` : ""}</p>${media}<div class="pv-fbact"><span>👍 Tetszik</span><span>💬 Hozzászólás</span><span>↗ Megosztás</span></div></div>`;
  else frame = `<div class="pv pv-v ${mode}">${media}<div class="pv-vover"><b>${esc(chainName)}</b><p>${esc(d.caption.split("\n")[0])}</p><small>${esc(p.hashtags || "")}</small></div><div class="pv-vside">${ICON.heart}${ICON.chat}${ICON.share}</div></div>`;
  $("#mo-preview").innerHTML = `
    <div class="pv-tabs">${modes.map(([k, l]) => `<button class="${k === mode ? "on" : ""}" data-pv="${k}">${l}</button>`).join("")}
      ${p.video ? `<button class="pinbtn ${showVideo ? "on" : ""}" id="vid-toggle" title="Videó lejátszása">${ICON.play}<span>${showVideo ? "Videó" : "Videó lejátszása"}</span></button>` : ""}
      ${slides.length && mode !== "cmp" ? `<button class="pinbtn ${S.pinMode ? "on" : ""}" id="pin-toggle" title="Megjegyzés a képre (P)">${ICON.pin}<span>${S.pinMode ? "Kattints a képre" : "Megjegyzés a képre"}</span></button>` : ""}
    </div>
    <div class="pv-wrap ${vertical ? "vert" : ""}">${frame}</div>
    ${p.format === "videó" && p.storyboard?.length ? `<div class="sb"><h4>Storyboard</h4><ol>${p.storyboard.map((x) => `<li><b>${esc(x.t)}</b><span>${esc(x.s)}</span></li>`).join("")}</ol></div>` : ""}
    ${p.carousel?.length ? `<div class="sb"><h4>Karusszel diák</h4><ol>${p.carousel.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ol></div>` : ""}`;
  hydrate($("#mo-preview"));
  $$("[data-pv]").forEach((b) => b.onclick = () => { S.preview = b.dataset.pv; renderPreview(); });
  $$("[data-sl]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); S.slide = s + +b.dataset.sl; renderPreview(); });
  $("#pin-toggle")?.addEventListener("click", () => { S.pinMode = !S.pinMode; if (S.pinMode) S.pvMedia = "key"; renderPreview(); });
  $("#vid-toggle")?.addEventListener("click", () => { S.pinMode = false; S.pvMedia = showVideo ? "key" : "video"; renderPreview(); });
  const cmp = $("#cmp");
  if (cmp) $("input", cmp).addEventListener("input", (e) => cmp.style.setProperty("--pos", e.target.value + "%"));
  $$(".pinm").forEach((b) => b.onclick = (e) => { e.stopPropagation(); S.modalTab = "feedback"; renderModalSide(); const el = $(`[data-cid="${b.dataset.pin}"]`); if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1400); } });
  const stage = $("#stage");
  if (stage) stage.addEventListener("click", (e) => {
    if (!S.pinMode || e.target.closest(".pinm,.sl")) return;
    const img = $("img", stage).getBoundingClientRect();
    const x = ((e.clientX - img.left) / img.width) * 100, y = ((e.clientY - img.top) / img.height) * 100;
    if (x < 0 || x > 100 || y < 0 || y > 100) return;
    pinPrompt(stage, x, y, s);
  });
}
function pinPrompt(stage, x, y, slide) {
  $$(".pin-pop").forEach((n) => n.remove());
  const pop = document.createElement("div");
  pop.className = "pin-pop";
  pop.style.left = Math.min(x, 70) + "%"; pop.style.top = Math.min(y, 80) + "%";
  pop.innerHTML = `<span class="pinm new" style="position:static">+</span><textarea placeholder="Mi a gond ezen a ponton?" rows="3"></textarea><div><button class="btn ghost sm" data-x>Mégse</button><button class="btn primary sm" data-ok>Mentés</button></div>`;
  stage.appendChild(pop);
  const ta = $("textarea", pop); ta.focus();
  pop.addEventListener("click", (e) => e.stopPropagation());
  $("[data-x]", pop).onclick = () => pop.remove();
  const save = async () => {
    const body = ta.value.trim(); if (!body) { ta.focus(); return; }
    await addEvent(S.openId, "pin", body, { x: +x.toFixed(2), y: +y.toFixed(2), slide }, S.user.role === "agency" && $("#internal-flag")?.checked);
    S.pinMode = false; S.modalTab = "feedback"; renderPreview(); renderModalSide(); route(true);
  };
  $("[data-ok]", pop).onclick = save;
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save(); if (e.key === "Escape") { e.stopPropagation(); pop.remove(); } });
}

function renderModalSide() {
  const p = S.byId[S.openId]; if (!p) return;
  const d = st(p.id);
  const isClient = S.user.role === "client", isAgency = !isClient;
  const vis = hasVisual(p);
  const fullyOK = vis ? d.copyOK && d.visualOK : d.copyOK;
  const tabs = [["feedback", `Visszajelzés${d.openComments ? ` <em>${d.openComments}</em>` : ""}`], ["copy", `Szöveg <em class="v">v${d.versions.length}</em>`], ["details", "Részletek"], ...(isAgency ? [["internal", "Gyártás"]] : []), ["log", "Előzmények"]];
  if (!tabs.find((t) => t[0] === S.modalTab)) S.modalTab = "feedback";
  let actions = "";
  if (isClient) {
    actions = fullyOK
      ? `<div class="done-box">${ICON.check}<span><b>${vis ? "Jóváhagyva" : "A szöveg jóváhagyva"}</b><small>${vis ? "Köszönjük! Innen mi visszük tovább." : "A vizuált külön küldjük jóváhagyásra."}</small></span><button class="btn ghost sm" id="act-changes">Mégis módosítanék</button></div>`
      : `<div class="act-row">
          <div class="split"><button class="btn ok" id="act-approve">${ICON.check} ${vis ? "Jóváhagyom" : "A szöveget jóváhagyom"}</button>${vis ? `<button class="btn ok caret" id="act-approve-more" aria-label="Részleges jóváhagyás">▾</button>` : ""}</div>
          <button class="btn danger-ghost" id="act-changes">Módosítást kérek</button>
        </div>`;
  } else {
    const nextMap = { draft: "client", internal: "client", changes: "client", client: "approved", approved: "scheduled", scheduled: "published" };
    const nxt = nextMap[d.status];
    actions = `<div class="act-row">
      ${nxt ? `<button class="btn primary" id="act-next" data-to="${nxt}">${nxt === "client" ? (d.status === "changes" ? "Javítva, újra ügyfélnek" : "Ügyfélnek küldés") : nxt === "approved" ? "Jóváhagyottnak jelölöm" : STATUS[nxt].label}</button>` : ""}
      <select id="act-status" aria-label="Státusz">${STATUS_ORDER.map((s) => `<option value="${s}" ${s === d.status ? "selected" : ""}>${STATUS[s].label}</option>`).join("")}</select>
    </div>`;
  }
  let body = "";
  if (S.modalTab === "feedback") body = sideFeedback(p, d);
  if (S.modalTab === "copy") body = sideCopy(p, d);
  if (S.modalTab === "details") body = sideDetails(p, d);
  if (S.modalTab === "internal") body = sideInternal(p);
  if (S.modalTab === "log") body = sideLog(p, d);
  $("#mo-side").innerHTML = `
    <div class="ms-top">
      <div class="ms-meta">${chainTag(p.chain)}<span>${fmtIcon(p.format)} ${esc(p.format)}</span><span>${fmtDate(pd(p.date), true)}</span></div>
      <div class="ms-status">${statusPill(d.status, true)}${dueLabel(p)}</div>
      <div class="ms-ab">${approvalBadges(p)}</div>
      ${p.check ? `<div class="note-warn">${ICON.warn}<span><b>Egyeztetendő:</b> ${esc(p.check)}</span></div>` : ""}
      ${actions}
    </div>
    <nav class="ms-tabs">${tabs.map(([k, l]) => `<button class="${k === S.modalTab ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</nav>
    <div class="ms-body" id="ms-body">${body}</div>
    ${S.modalTab === "feedback" ? composer(isAgency) : ""}`;
  hydrate($("#mo-side"));
  $$("[data-tab]").forEach((b) => b.onclick = () => { S.modalTab = b.dataset.tab; renderModalSide(); });
  bindSide(p, d);
  const mb = $("#ms-body"); if (S.modalTab === "feedback" && mb) mb.scrollTop = mb.scrollHeight;
}
function composer(isAgency) {
  return `<form class="composer" id="composer">
    <textarea id="c-text" rows="2" placeholder="Írj hozzászólást… (Ctrl+Enter: küldés)"></textarea>
    <div class="c-row">
      ${isAgency ? `<label class="tgl sm"><input type="checkbox" id="internal-flag"><span>Belső (az ügyfél nem látja)</span></label>` : `<span class="muted small">A hozzászólást a DOUPLA és a CBA csapata is látja.</span>`}
      <button class="btn primary sm" type="submit">${ICON.send} Küldés</button>
    </div>
  </form>`;
}
function commentHtml(c) {
  const p = S.byId[c.post_id];
  if (c.system && c.type !== "changes") {
    return `<li class="sys ${c.type}" data-cid="${esc(c.id)}">${c.type === "approve" ? ICON.check : c.type === "caption" ? ICON.edit : ""}<span><b>${esc(c.author)}</b> ${eventLabel(c)}${c.body && c.type !== "caption" ? `: „${esc(c.body)}”` : ""}${c.data?.note ? ` <i>(${esc(c.data.note)})</i>` : ""}</span><small>${fmtTime(c.created_at)}</small></li>`;
  }
  const sug = c.data?.suggestion;
  return `<li class="cm ${c.type === "changes" ? "chg" : ""} ${c.resolved ? "res" : ""} ${c.internal ? "int" : ""}" data-cid="${esc(c.id)}">
    ${avatar(c)}
    <div class="cm-b">
      <div class="cm-h"><b>${esc(c.author)}</b><small>${esc(c.org || "")} · ${fmtTime(c.created_at)}</small>${c.internal ? `<span class="tag-int">belső</span>` : ""}${c.pinN ? `<span class="tag-pin">${ICON.pin}${c.pinN}</span>` : ""}${c.type === "changes" ? `<span class="tag-chg">Módosítás kérve${c.data?.scope ? ": " + c.data.scope.map((x) => x === "copy" ? "szöveg" : "vizuál").join(" + ") : ""}</span>` : ""}</div>
      <p>${esc(c.body).replace(/\n/g, "<br>")}</p>
      ${sug ? `<div class="sug"><small>Szövegjavaslat</small><p>${diffHtml(st(p.id).caption, sug)}</p>${S.user.role === "agency" && !c.resolved ? `<button class="btn sm" data-accept="${esc(c.id)}">Javaslat átvétele új változatként</button>` : ""}</div>` : ""}
      <div class="cm-f">${c.resolved ? `<span class="muted small">${ICON.check} Megoldva</span>` : `<button class="link" data-resolve="${esc(c.id)}">Megoldva</button>`}</div>
    </div>
  </li>`;
}
function sideFeedback(p, d) {
  const items = d.comments;
  return items.length
    ? `<ul class="thread">${items.map(commentHtml).join("")}</ul>`
    : `<div class="empty-thread">${ICON.chat}<p>Még nincs visszajelzés ehhez a poszthoz.</p><small>Hagyd jóvá, kérj módosítást, vagy jelölj meg egy pontot a képen a <b>Megjegyzés a képre</b> gombbal.</small></div>`;
}
function sideCopy(p, d) {
  const isAgency = S.user.role === "agency";
  const cur = d.versions[d.versions.length - 1];
  return `
    <div class="copy-block">
      <div class="kv"><span>Képen lévő főcím</span><b>${esc(p.headline || "—")}</b></div>
      ${p.sub ? `<div class="kv"><span>Alcím</span><b>${esc(p.sub)}</b></div>` : ""}
      <div class="kv col"><span>Poszt szövege · v${cur.v}${cur.at ? ` · ${esc(cur.author)}, ${fmtTime(cur.at)}` : ""}</span>
        <textarea id="cap-edit" rows="9" ${isAgency ? "" : "readonly"}>${esc(d.caption)}</textarea></div>
      <div class="kv"><span>Hashtagek</span><b class="tags">${esc(p.hashtags || "—")}</b></div>
      <div class="copy-act">
        ${isAgency
          ? `<input id="cap-note" placeholder="Mit változtattál? (nem kötelező)"><button class="btn primary sm" id="cap-save">Mentés új változatként</button>`
          : `<button class="btn sm" id="cap-suggest">${ICON.edit} Szövegjavaslatot küldök</button>`}
      </div>
      ${d.versions.length > 1 ? `<h4>Változatok</h4><ol class="versions" reversed>${d.versions.slice().reverse().map((v, i, arr) => `<li><div class="v-h"><b>v${v.v}</b><small>${esc(v.author)}${v.at ? " · " + fmtTime(v.at) : " · eredeti"}${v.note ? " · " + esc(v.note) : ""}</small></div>${arr[i + 1] ? `<p>${diffHtml(arr[i + 1].text, v.text)}</p>` : `<p>${esc(v.text).replace(/\n/g, "<br>")}</p>`}</li>`).join("")}</ol>` : ""}
    </div>`;
}
function sideDetails(p) {
  const row = (k, v) => v ? `<div class="kv"><span>${k}</span><b>${v}</b></div>` : "";
  return `<div class="details">
    ${row("Megjelenés", `${fmtDate(pd(p.date), true)}`)}
    ${row("Jóváhagyási határidő", fmtDate(dueOf(p), true))}
    ${row("Lánc", chainTag(p.chain) + (p.chain === "Közös" ? " <small class='muted'>ugyanaz a poszt mindhárom lánc oldalán</small>" : ""))}
    ${row("Platformok", (p.platforms || []).map((x) => `<span class="chip">${esc(x)}</span>`).join(" "))}
    ${row("Formátum, méret", `${esc(p.format)} · ${esc(p.size || "")}`)}
    ${row("Tartalompillér", esc(p.pillar))}
    ${row("Termék", esc(p.product))}
    ${row("AI-jelölés", hasVisual(p) ? "Képen „AI-val készült kép” felirat + Meta „AI info” címke" : "A kép elkészülésekor kerül rá")}
    ${p.storyboard?.length ? `<div class="kv col"><span>Storyboard</span><ol class="sb-list">${p.storyboard.map((x) => `<li><b>${esc(x.t)}</b> ${esc(x.s)}</li>`).join("")}</ol></div>` : ""}
  </div>`;
}
function sideInternal(p) {
  return `<div class="details">
    <p class="muted small">Ez a fül csak a DOUPLA-felhasználóknak látszik a felületen.</p>
    ${p.imageNote ? `<div class="kv col"><span>Képgyártás</span><b>${esc(p.imageNote)}</b></div>` : ""}
    ${p.openartRefs?.length ? `<div class="kv"><span>OpenArt referenciák</span><b>${p.openartRefs.map((r) => `<span class="chip">@${esc(r)}</span>`).join(" ")}</b></div>` : ""}
    ${p.imagePrompt ? `<div class="kv col"><span>Képprompt</span><pre>${esc(p.imagePrompt)}</pre><button class="btn sm" data-copy="imagePrompt">Másolás</button></div>` : ""}
    ${p.videoPrompt ? `<div class="kv col"><span>Videóprompt</span><pre>${esc(p.videoPrompt)}</pre><button class="btn sm" data-copy="videoPrompt">Másolás</button></div>` : ""}
    <div class="kv"><span>Eredeti státusz</span><b>${esc(p.status || "")}</b></div>
  </div>`;
}
function sideLog(p, d) {
  const evs = S.events.filter((e) => e.post_id === p.id && (!e.internal || S.user.role === "agency"));
  return `<ul class="log">
    ${evs.slice().reverse().map((e) => `<li>${avatar(e)}<span><b>${esc(e.author)}</b> ${eventLabel(e)}${e.internal ? " <span class='tag-int'>belső</span>" : ""}<small>${new Date(e.created_at).toLocaleString("hu-HU")}</small></span></li>`).join("")}
    <li class="origin"><span class="av av-a">D</span><span><b>DOUPLA</b> elkészítette a posztot<small>${esc(p.status || "")}</small></span></li>
  </ul>`;
}
function bindSide(p, d) {
  const scopeAll = hasVisual(p) ? ["copy", "visual"] : ["copy"];
  $("#act-approve")?.addEventListener("click", async (ev) => {
    burst(ev); SND.play("approve");
    await addEvent(p.id, "approve", "", { scope: scopeAll });
    toast(hasVisual(p) ? "Jóváhagyva. Köszönjük!" : "A szöveg jóváhagyva.", "ok");
    afterAction(p);
  });
  $("#act-approve-more")?.addEventListener("click", (e) => {
    closePop();
    const pop = document.createElement("div"); pop.className = "pop";
    pop.innerHTML = `<button data-s="copy">Csak a szöveget hagyom jóvá</button><button data-s="visual">Csak a vizuált hagyom jóvá</button>`;
    document.body.appendChild(pop);
    const r = e.currentTarget.getBoundingClientRect();
    pop.style.left = Math.max(8, r.right - pop.offsetWidth) + "px"; pop.style.top = r.bottom + 6 + "px";
    pop.addEventListener("click", async (ev) => { const s = ev.target.dataset.s; if (!s) return; closePop(); burst(ev); SND.play("approve"); await addEvent(p.id, "approve", "", { scope: [s] }); toast(s === "copy" ? "A szöveg jóváhagyva." : "A vizuál jóváhagyva.", "ok"); renderModalSide(); route(true); });
    setTimeout(() => document.addEventListener("click", closePop, { once: true }), 0);
  });
  $("#act-changes")?.addEventListener("click", () => changesDialog(p));
  $("#act-next")?.addEventListener("click", async (e) => {
    const to = e.currentTarget.dataset.to;
    await addEvent(p.id, "status", "", { from: d.status, to });
    toast(`Státusz: ${STATUS[to].label}`, "ok"); renderModalSide(); route(true);
  });
  $("#act-status")?.addEventListener("change", async (e) => {
    await addEvent(p.id, "status", "", { from: d.status, to: e.target.value });
    renderModalSide(); route(true);
  });
  $("#composer")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ta = $("#c-text"); const body = ta.value.trim(); if (!body) return;
    await addEvent(p.id, "comment", body, {}, $("#internal-flag")?.checked);
    renderModalSide(); route(true);
  });
  $("#c-text")?.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("#composer").requestSubmit(); });
  $$("[data-resolve]").forEach((b) => b.onclick = async () => { await addEvent(p.id, "resolve", "", { target: b.dataset.resolve }); renderModalSide(); renderPreview(); route(true); });
  $$("[data-accept]").forEach((b) => b.onclick = async () => {
    const c = S.events.find((x) => x.id === b.dataset.accept);
    await addEvent(p.id, "caption", c.data.suggestion, { note: `${c.author} javaslata alapján` });
    await addEvent(p.id, "resolve", "", { target: c.id });
    toast("Új szövegváltozat mentve.", "ok"); renderModalSide(); renderPreview(); route(true);
  });
  $("#cap-save")?.addEventListener("click", async () => {
    const t = $("#cap-edit").value.trim();
    if (!t || t === d.caption) { toast("Nincs változás a szövegben."); return; }
    await addEvent(p.id, "caption", t, { note: $("#cap-note").value.trim() || undefined });
    toast(`Mentve: v${st(p.id).versions.length}`, "ok"); renderModalSide(); renderPreview(); route(true);
  });
  $("#cap-suggest")?.addEventListener("click", () => suggestDialog(p, d));
  $$("[data-copy]").forEach((b) => b.onclick = () => copied(b, p[b.dataset.copy]));
}
function afterAction(p) {
  renderModalSide(); route(true);
  if (S.user.role !== "client") return;
  const list = navList(); const i = list.findIndex((x) => x.id === p.id);
  const nxt = list.slice(i + 1).find(needsMe);
  if (nxt) {
    const el = document.createElement("div");
    el.className = "next-up";
    el.innerHTML = `<span>Következő jóváhagyandó: <b>${esc(nxt.title)}</b></span><a class="btn sm primary" href="#/poszt/${esc(nxt.id)}">Tovább ${ICON.right}</a>`;
    $(".ms-top")?.appendChild(el);
  }
}
function openSheet(html, onMount) {
  const el = document.createElement("div");
  el.className = "sheet-bg";
  el.innerHTML = `<div class="sheet">${html}</div>`;
  document.body.appendChild(el);
  el.addEventListener("mousedown", (e) => { if (e.target === el) el.remove(); });
  el.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); el.remove(); } });
  onMount?.(el);
  return el;
}
function changesDialog(p) {
  const vis = hasVisual(p);
  openSheet(`
    <h2>Módosítást kérek</h2>
    <p class="muted">${esc(p.title)}</p>
    <div class="seg">
      <label><input type="checkbox" name="sc" value="copy" checked><span>Szöveg</span></label>
      ${vis ? `<label><input type="checkbox" name="sc" value="visual"><span>Vizuál</span></label>` : ""}
    </div>
    <label class="fld"><span>Mit változtassunk?</span><textarea id="chg-text" rows="5" placeholder="Minél konkrétabb, annál gyorsabb a javítás. Képen lévő pontot a „Megjegyzés a képre” gombbal is jelölhetsz."></textarea></label>
    <div class="sheet-act"><button class="btn ghost" data-x>Mégse</button><button class="btn danger" data-ok>Módosítás kérése</button></div>`, (el) => {
    const ta = $("#chg-text", el); ta.focus();
    $("[data-x]", el).onclick = () => el.remove();
    $("[data-ok]", el).onclick = async () => {
      const body = ta.value.trim(); const scope = $$("input[name=sc]:checked", el).map((x) => x.value);
      if (!body) { ta.focus(); ta.classList.add("shake"); setTimeout(() => ta.classList.remove("shake"), 500); return; }
      if (!scope.length) { toast("Jelöld be, mire vonatkozik."); return; }
      await addEvent(p.id, "changes", body, { scope });
      el.remove(); toast("Elküldve a DOUPLA csapatának.", "ok"); renderModalSide(); route(true);
    };
  });
}
function suggestDialog(p, d) {
  openSheet(`
    <h2>Szövegjavaslat</h2>
    <p class="muted">Írd át a szöveget úgy, ahogy szerinted jó. A változtatásokat kiemelve látjuk.</p>
    <label class="fld"><span>Javasolt szöveg</span><textarea id="sg-text" rows="9">${esc(d.caption)}</textarea></label>
    <label class="fld"><span>Megjegyzés (nem kötelező)</span><input id="sg-note" placeholder="pl. rövidebb legyen, ne szerepeljen az ár"></label>
    <div class="sheet-act"><button class="btn ghost" data-x>Mégse</button><button class="btn primary" data-ok>Javaslat küldése</button></div>`, (el) => {
    $("#sg-text", el).focus();
    $("[data-x]", el).onclick = () => el.remove();
    $("[data-ok]", el).onclick = async () => {
      const t = $("#sg-text", el).value.trim();
      if (!t || t === d.caption) { toast("A szöveg nem változott."); return; }
      await addEvent(p.id, "comment", $("#sg-note", el).value.trim() || "Szövegjavaslat", { suggestion: t });
      el.remove(); S.modalTab = "feedback"; toast("Javaslat elküldve.", "ok"); renderModalSide(); route(true);
    };
  });
}

/* ---------- Szövegkülönbség (szavanként) ---------- */
function diffHtml(a, b) {
  const A = String(a).split(/(\s+)/), B = String(b).split(/(\s+)/);
  const n = A.length, m = B.length;
  if (n * m > 400000) return esc(b).replace(/\n/g, "<br>");
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0, out = "";
  const put = (t, cls) => { const h = esc(t).replace(/\n/g, "<br>"); out += cls ? `<${cls}>${h}</${cls}>` : h; };
  while (i < n && j < m) {
    if (A[i] === B[j]) { put(A[i]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) { put(A[i], A[i].trim() ? "del" : ""); i++; }
    else { put(B[j], B[j].trim() ? "ins" : ""); j++; }
  }
  while (i < n) { put(A[i], A[i].trim() ? "del" : ""); i++; }
  while (j < m) { put(B[j], B[j].trim() ? "ins" : ""); j++; }
  return out;
}

/* ---------- Billentyűk ---------- */
document.addEventListener("keydown", (e) => {
  if (!S.openId || $(".sheet-bg")) return;
  const tag = document.activeElement?.tagName;
  if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) { if (e.key === "Escape") document.activeElement.blur(); return; }
  if (e.key === "Escape") { if (S.pinMode) { S.pinMode = false; renderPreview(); } else closePost(); }
  else if (e.key === "ArrowLeft") $("#mo-prev")?.click();
  else if (e.key === "ArrowRight") $("#mo-next")?.click();
  else if (e.key.toLowerCase() === "a") $("#act-approve")?.click();
  else if (e.key.toLowerCase() === "m") $("#act-changes")?.click();
  else if (e.key.toLowerCase() === "p") $("#pin-toggle")?.click();
  else if (e.key.toLowerCase() === "c") { e.preventDefault(); if (S.modalTab !== "feedback") { S.modalTab = "feedback"; renderModalSide(); } $("#c-text")?.focus(); }
});
window.addEventListener("hashchange", () => route());

/* ---------- Indulás ---------- */
(async () => {
  if (!window.crypto?.subtle) {
    $("#app").innerHTML = `<div class="login"><div class="login-card">${bubbleLogo()}<h1>Biztonságos kapcsolat szükséges</h1><p class="muted">Az oldal csak HTTPS-en keresztül nyitható meg.</p></div></div>`;
    return;
  }
  if (!window.supabase || !C.supabaseUrl) {
    $("#app").innerHTML = `<div class="login"><div class="login-card">${bubbleLogo()}<h1>Nem sikerült betölteni</h1><p class="muted">Frissítsd az oldalt. Ha a hiba marad, szólj a DOUPLA-nak.</p></div></div>`;
    return;
  }
  if (location.hash.startsWith("#/meghivo")) return renderInvite();
  const { data: { session } } = await sbClient().auth.getSession();
  if (session) afterLogin(); else renderLogin();
})();
})();
