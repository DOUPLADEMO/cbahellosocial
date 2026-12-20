// HELLO! social · felhasználókezelés (csak superadmin, vagy az egyszeri telepítő kulcs)
// Műveletek: list, invite, link, update
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://cbahellosocial.douplademo.com";
const ALLOWED_ORIGINS = [SITE, "http://localhost:8765"];

const url = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });

function cors(origin: string | null) {
  const o = origin && ALLOWED_ORIGINS.includes(origin) ? origin : SITE;
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-hs-bootstrap",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

async function sha256(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function caller(req: Request): Promise<{ email: string; via: string } | null> {
  const boot = req.headers.get("x-hs-bootstrap");
  if (boot) {
    const { data } = await admin.from("hs_bootstrap").select("expires_at, used_at").eq("token_hash", await sha256(boot)).maybeSingle();
    if (data && !data.used_at && new Date(data.expires_at) > new Date()) return { email: "telepítés", via: "bootstrap" };
    return null;
  }
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data: u } = await admin.auth.getUser(jwt);
  const email = u?.user?.email?.toLowerCase();
  if (!email) return null;
  const { data: a } = await admin.from("hs_allowlist").select("role, active").eq("email", email).maybeSingle();
  if (!a || !a.active || a.role !== "superadmin") return null;
  return { email, via: "jwt" };
}

async function findUser(email: string) {
  // Kevés felhasználó van, egy oldal elég.
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  return data?.users?.find((u) => u.email?.toLowerCase() === email) || null;
}

function linkFrom(props: { hashed_token: string; verification_type: string }, email: string, origin: string) {
  const p = new URLSearchParams({ th: props.hashed_token, t: props.verification_type, e: email });
  return `${origin}/#/meghivo?${p.toString()}`;
}

async function makeLink(email: string, origin: string) {
  const existing = await findUser(email);
  const type = existing ? "recovery" : "invite";
  const { data, error } = await admin.auth.admin.generateLink({ type, email } as never);
  if (error || !data?.properties) throw new Error(error?.message || "Nem sikerült linket készíteni.");
  return { link: linkFrom(data.properties as never, email, origin), type };
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Csak POST." }, 405, origin);

  const who = await caller(req);
  if (!who) return json({ error: "Nincs jogosultság." }, 403, origin);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* üres */ }
  const action = String(body.action || "");
  const linkOrigin = typeof body.origin === "string" && ALLOWED_ORIGINS.includes(body.origin) ? body.origin : SITE;

  try {
    if (action === "list") {
      const { data: list } = await admin.from("hs_allowlist").select("*").order("created_at");
      const { data: users } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const byEmail = new Map((users?.users || []).map((u) => [u.email?.toLowerCase(), u]));
      return json({
        users: (list || []).map((a) => {
          const u = byEmail.get(a.email);
          return {
            ...a,
            has_account: !!u,
            password_set: !!u?.last_sign_in_at,
            last_sign_in_at: u?.last_sign_in_at || null,
          };
        }),
      }, 200, origin);
    }

    if (action === "invite") {
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "").trim();
      const role = body.role === "superadmin" ? "superadmin" : "user";
      const org = String(body.org || (role === "superadmin" ? "DOUPLA" : "CBA")).trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name) return json({ error: "Név és érvényes e-mail cím kell." }, 400, origin);
      const { error: upErr } = await admin.from("hs_allowlist").upsert({ email, name, org, role, active: true, invited_by: who.email });
      if (upErr) throw new Error(upErr.message);
      if (body.send === true && !(await findUser(email))) {
        const { error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${linkOrigin}/#/meghivo` });
        if (!error) return json({ ok: true, emailed: true }, 200, origin);
      }
      const r = await makeLink(email, linkOrigin);
      return json({ ok: true, emailed: false, ...r }, 200, origin);
    }

    if (action === "link") {
      const email = String(body.email || "").trim().toLowerCase();
      const { data: a } = await admin.from("hs_allowlist").select("active").eq("email", email).maybeSingle();
      if (!a?.active) return json({ error: "Ez a cím nincs a meghívottak között." }, 400, origin);
      return json({ ok: true, ...(await makeLink(email, linkOrigin)) }, 200, origin);
    }

    if (action === "update") {
      const email = String(body.email || "").trim().toLowerCase();
      if (email === who.email && (body.active === false || body.role === "user")) {
        return json({ error: "A saját hozzáférésedet nem veheted el." }, 400, origin);
      }
      const patch: Record<string, unknown> = {};
      if (typeof body.active === "boolean") patch.active = body.active;
      if (body.role === "superadmin" || body.role === "user") patch.role = body.role;
      if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim();
      if (typeof body.org === "string" && body.org.trim()) patch.org = body.org.trim();
      const { error } = await admin.from("hs_allowlist").update(patch).eq("email", email);
      if (error) throw new Error(error.message);
      return json({ ok: true }, 200, origin);
    }

    return json({ error: "Ismeretlen művelet." }, 400, origin);
  } catch (e) {
    return json({ error: (e as Error).message }, 500, origin);
  }
});
