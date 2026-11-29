import { createClient } from "npm:@supabase/supabase-js@2";
const ALLOWED_ORIGINS = new Set(["https://foot-manager.onrender.com", "https://foot-manager-umber.vercel.app"]);
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const cors = { ...(ALLOWED_ORIGINS.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}), "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Méthode non autorisée." }, 405);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "Origine non autorisée." }, 403);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return reply({ error: "Connexion requise." }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const pub = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
    const secret = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
    const caller = createClient(url, pub);
    const { data: auth, error: authErr } = await caller.auth.getUser(token);
    if (authErr || !auth.user) return reply({ error: "Session invalide." }, 401);
    const root = createClient(url, secret);
    const { data: profile } = await root.from("profiles").select("club_id,role,active").eq("user_id", auth.user.id).maybeSingle();
    if (!profile || !profile.active || profile.role !== "admin") return reply({ error: "Réservé au Web Master." }, 403);
    const body = await req.json(), action = String(body.action || "invite");
    if (action === "list") {
      const { data: staff, error } = await root.from("profiles").select("user_id,full_name,role,active,created_at").eq("club_id", profile.club_id).order("created_at");
      if (error) throw error;
      const { data: assignments, error: assignErr } = await root.from("category_staff").select("user_id,category_id").eq("club_id", profile.club_id);
      if (assignErr) throw assignErr;
      const { data: cats, error: catsErr } = await root.from("club_categories").select("id,code").eq("club_id", profile.club_id);
      if (catsErr) throw catsErr;
      const codeById = new Map((cats || []).map((c: any) => [c.id, c.code]));
      const members = await Promise.all((staff || []).map(async (m: any) => {
        const { data: au } = await root.auth.admin.getUserById(m.user_id);
        return { ...m, email: au?.user?.email || "", categories: (assignments || []).filter((a: any) => a.user_id === m.user_id).map((a: any) => codeById.get(a.category_id)).filter(Boolean) };
      }));
      return reply({ staff: members });
    }
    if (action === "deactivate" || action === "activate") {
      const target = String(body.user_id || "");
      if (!target || target === auth.user.id) return reply({ error: "Action impossible sur ce compte." }, 400);
      const { error } = await root.from("profiles").update({ active: action === "activate" }).eq("user_id", target).eq("club_id", profile.club_id).neq("role", "admin");
      if (error) throw error;
      return reply({ ok: true, message: action === "activate" ? "Compte réactivé." : "Accès désactivé." });
    }
    if (action !== "create" && action !== "invite") return reply({ error: "Action inconnue." }, 400);
    const email = String(body.email || "").trim().toLowerCase(), fullName = String(body.full_name || "").trim().slice(0, 120), role = String(body.role || ""), password = String(body.password || "");
    const codes = Array.isArray(body.categories) ? [...new Set(body.categories.map(String))] : [];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !fullName || !["secretary", "coach"].includes(role)) return reply({ error: "Informations invalides." }, 400);
    if (action === "create" && password.length < 8) return reply({ error: "Le mot de passe doit contenir au moins 8 caractères." }, 400);
    const { data: cats, error: catErr } = await root.from("club_categories").select("id,code").eq("club_id", profile.club_id).eq("active", true);
    if (catErr) throw catErr;
    const selected = (cats || []).filter((c: any) => codes.includes(c.code));
    if (role === "coach" && (!selected.length || selected.length !== codes.length)) return reply({ error: "Choisis au moins une catégorie valide." }, 400);
    if (role === "secretary" && codes.length) return reply({ error: "Le secrétariat accède à toutes les catégories." }, 400);
    const created = action === "create"
      ? await root.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } })
      : await root.auth.admin.inviteUserByEmail(email, { redirectTo: "https://foot-manager.onrender.com/", data: { full_name: fullName } });
    if (created.error) return reply({ error: created.error.message }, 400);
    const newUser = created.data.user;
    if (!newUser) return reply({ error: "Création du compte non confirmée." }, 500);
    const { error: insertErr } = await root.from("profiles").insert({ user_id: newUser.id, club_id: profile.club_id, full_name: fullName, role, active: true });
    if (insertErr) { await root.auth.admin.deleteUser(newUser.id); return reply({ error: insertErr.message }, 400); }
    if (selected.length) {
      const { error: assignErr } = await root.from("category_staff").insert(selected.map((c: any) => ({ club_id: profile.club_id, category_id: c.id, user_id: newUser.id })));
      if (assignErr) { await root.from("profiles").delete().eq("user_id", newUser.id); await root.auth.admin.deleteUser(newUser.id); return reply({ error: assignErr.message }, 400); }
    }
    return reply({ ok: true, message: action === "create" ? "Compte créé pour " + email + ". L’identifiant est son adresse e-mail." : "Invitation envoyée à " + email + "." });
  } catch (e) { return reply({ error: e instanceof Error ? e.message : "Erreur serveur." }, 500); }
});
