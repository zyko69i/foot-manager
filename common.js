(function () {
  // Diagnostic global commun à toutes les pages : affiche les erreurs JS dans un panneau lisible.
  if (!window.__footManagerGlobalDiagnostics) {
    window.__footManagerGlobalDiagnostics = true;
    function showGlobalError(kind, reason, source, line, column) {
      try {
        var message = reason && (reason.stack || reason.message) ? (reason.stack || reason.message) : String(reason || "Erreur inconnue");
        var location = source ? String(source) : (reason && reason.fileName ? String(reason.fileName) : "");
        var lineNumber = line || (reason && reason.lineNumber) || "";
        var columnNumber = column || (reason && reason.columnNumber) || "";
        var page = (document.body && document.body.dataset && document.body.dataset.page) || location.split("/").pop() || location || "page inconnue";
        var safe = function (value) {
          return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
            return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
          });
        };
        var panel = document.getElementById("fm-global-error-panel");
        if (!panel) {
          panel = document.createElement("section");
          panel.id = "fm-global-error-panel";
          panel.setAttribute("role", "alert");
          panel.setAttribute("aria-live", "assertive");
          panel.style.cssText = "box-sizing:border-box;margin:24px auto;max-width:900px;padding:24px 28px;border:2px solid #e8b8b8;border-radius:22px;background:#fff8f8;color:#713333;font:inherit;line-height:1.55;overflow-wrap:anywhere;box-shadow:0 8px 28px rgba(110,35,35,.06)";
          var target = document.getElementById("main") || document.querySelector("main") || document.body;
          if (target === document.body) {
            panel.style.margin = "24px 16px";
            target.appendChild(panel);
          } else {
            target.innerHTML = "";
            target.appendChild(panel);
          }
        }
        panel.innerHTML = '<h1 style="margin:0 0 14px;color:#55a9d7;font-size:clamp(25px,5vw,38px);line-height:1.2">Erreur d’affichage de la page</h1>' +
          '<p style="margin:0 0 12px;font-size:clamp(17px,3vw,23px)">Le moteur a démarré, mais une erreur empêche cette page de fonctionner correctement.</p>' +
          '<p style="margin:8px 0"><strong>Page :</strong> ' + safe(page) + '</p>' +
          '<p style="margin:8px 0"><strong>Type :</strong> ' + safe(kind) + '</p>' +
          '<pre style="margin:8px 0 14px;padding:12px;border-radius:10px;background:#fff0f0;color:#713333;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 ui-monospace,monospace">' + safe(message) + (location ? '\\n' + safe(location) : "") + (lineNumber ? ':' + safe(lineNumber) : "") + (columnNumber ? ':' + safe(columnNumber) : "") + '</pre>' +
          '<p style="margin:0">Les données enregistrées ne sont pas supprimées. Transmets une capture de ce diagnostic pour identifier et corriger le problème.</p>';
      } catch (displayError) {
        console.error("[Foot Manager] Impossible d’afficher le diagnostic global", displayError);
      }
    }
    window.addEventListener("error", function (event) {
      showGlobalError("Erreur JavaScript", event.error || event.message, event.filename, event.lineno, event.colno);
    });
    window.addEventListener("unhandledrejection", function (event) {
      showGlobalError("Promesse rejetée", event.reason);
    });
  }
  // Charge le socle NEXUS sur les pages utilisant le moteur commun.
  // Le chargement est séquentiel pour garantir l'ordre registre -> passerelle.
  if (!window.__footManagerNexusLoading) {
    window.__footManagerNexusLoading = true;
    function loadNexusScript(src, done) {
      var script = document.createElement("script");
      script.src = src;
      script.async = false;
      script.onload = function () { if (done) done(); };
      script.onerror = function () {
        console.error("[NEXUS] Impossible de charger " + src);
      };
      document.head.appendChild(script);
    }
    loadNexusScript("assets/js/nexus/registry.js", function () {
      loadNexusScript("assets/js/nexus/bridge.js");
    });
  }

  const NAV = [["index.html","Tableau de bord"],["categories.html","Catégories"],["fiche-joueur.html","Fiches joueurs"],["progression.html","Progression joueurs"],["matchs.html","Matchs"],["presences.html","Présences"],["convocations.html","Convocations"],["calendrier.html","Calendrier"],["blessures.html","Blessures"],["terrains.html","Terrains & entraînements"],["transport.html","Transport"],["entraineurs.html","Fiches entraîneurs"],["saisons.html","Historique des saisons"],["evenements.html","Événements & stages"],["annonces.html","Annonces"],["documents.html","Documents joueurs"],["contacts.html","Contacts"],["cotisations.html","Cotisations & licences"],["statistiques.html","Statistiques"],["journal.html","Journal & synchronisation"],["export.html","Exports & sauvegardes"],["mon-compte.html","Mon compte"],["parametres.html","Paramètres"],["comptes.html","Gestion des comptes"]];
  const CATS = []; for (let a = 6; a <= 18; a++) CATS.push("U" + a);
  const TEAM_NAMES = Array.from({length:6},(_,i)=>"Équipe "+(i+1));
  const TEAM_LIMIT = 20;
  const TEAM_OPTIONS = ["Toutes les équipes", ...TEAM_NAMES];
  const STAT = ["Actif","Blessé","Suspendu"], POS = ["Gardien","Défenseur","Milieu","Attaquant","Non défini"], COMP = ["Championnat","Coupe","Amical","Tournoi"];
  const DOCS = ["Licence","Certificat médical","Autorisation parentale","Règlement signé"], MAX_CONVOC = 14, DEF_CLUB = "MIMOUNI Soccer Stats";
  const DAYS = ["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"], ROLES = ["Président","Entraîneur","Responsable catégorie","Secrétaire","Trésorier","Médecin","Mairie","Urgence","Autre"];
  const VENUES = [{ n: "Grand terrain synthétique", s: "Synthétique", g: 0 }, { n: "Grand terrain en herbe 1", s: "Herbe", g: 0 }, { n: "Grand terrain en herbe 2", s: "Herbe", g: 0 }, { n: "Gymnase", s: "Salle", g: 1 }];
  // Découpage des grands terrains selon la catégorie (à ajuster ici si besoin) : U6-U8 en 6, U9-U13 en 2, U14+ terrain entier
  const SPLIT = c => { const a = +c.slice(1); return a <= 8 ? 6 : a <= 13 ? 2 : 1; };
  const EM = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/, PH = /^[+()\d .-]{2,20}$/;

  // ---------- Utilitaires ----------
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const opts = (list, sel) => list.map(o => `<option${o === sel ? " selected" : ""}>${esc(o)}</option>`).join("");
  const sp = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  const norm = s => sp(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const int = (v, max) => { const n = Math.trunc(+v); return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0; };
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(new Date(s)) && s >= "2000-01-01" && s <= "2100-12-31";
  const fdate = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }); };
  const nextId = a => a.reduce((m, x) => { const id = Number(x && x.id); return Number.isSafeInteger(id) && id >= 0 ? Math.max(m, id) : m; }, -1) + 1;
  const byNum = (a, b) => a.num - b.num;
  const bd = s => `<span class="badge ${s}">${s}</span>`;
  const tbl = (head, rows) => `<div class="tw"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
  const cell = v => { v = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const csv = rows => rows.map(r => r.map(cell).join(";")).join("\n");

  function toast(t) {
    let e = $("toast");
    if (!e) { e = document.createElement("div"); e.id = "toast"; e.setAttribute("role", "status"); document.body.appendChild(e); }
    e.textContent = t; e.style.display = "block"; clearTimeout(toast.t); toast.t = setTimeout(() => { e.style.display = "none"; }, 3500);
  }
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast("Enregistrement impossible (stockage plein ou bloqué)."); return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  function download(name, text, type, bom) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([(bom ? "\uFEFF" : "") + text], { type: type + ";charset=utf-8" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- Données : nettoyage, migration, valeurs de départ ----------
  const cleanP = (p, i) => ({ ...p, id: Number.isInteger(p.id) ? p.id : i, cat: CATS.includes(p.cat) ? p.cat : "U6", team: TEAM_NAMES.includes(p.team) ? p.team : "", name: sp(p.name).slice(0, 60), status: STAT.includes(p.status) ? p.status : "Actif", pos: POS.includes(p.pos) ? p.pos : "Non défini", num: p.num >= 1 && p.num <= 99 ? Math.trunc(p.num) : null, g: int(p.g, 999), a: int(p.a, 999), m: int(p.m, 9999), y: int(p.y, 99), r: int(p.r, 99), birthDate: validDate(p.birthDate) ? p.birthDate : "", birthPlace: sp(p.birthPlace).slice(0,100), licenseNumber: sp(p.licenseNumber).slice(0,60), strongFoot: ["Droit","Gauche","Ambidextre"].includes(p.strongFoot) ? p.strongFoot : "", secondaryPos: sp(p.secondaryPos).slice(0,60), heightCm: int(p.heightCm,250) || "", weightKg: int(p.weightKg,150) || "", address: sp(p.address).slice(0,160), postalCode: sp(p.postalCode).slice(0,12), city: sp(p.city).slice(0,80), parent1Name: sp(p.parent1Name).slice(0,100), parent1Phone: sp(p.parent1Phone).slice(0,30), parent1Email: sp(p.parent1Email).slice(0,120), parent2Name: sp(p.parent2Name).slice(0,100), parent2Phone: sp(p.parent2Phone).slice(0,30), parent2Email: sp(p.parent2Email).slice(0,120), emergencyName: sp(p.emergencyName).slice(0,100), emergencyPhone: sp(p.emergencyPhone).slice(0,30), medicalInfo: sp(p.medicalInfo).slice(0,1200), notes: sp(p.notes).slice(0,1600) });
  const cleanM = (m, i) => { const ok = m.sf != null && m.sf !== "" && m.sa != null && m.sa !== ""; return { id: Number.isInteger(m.id) ? m.id : i, date: validDate(m.date) ? m.date : today(), time: /^\d{2}:\d{2}$/.test(m.time || "") ? m.time : "", cat: CATS.includes(m.cat) ? m.cat : "U13", team: TEAM_OPTIONS.includes(m.team) ? m.team : "Toutes les équipes", opp: sp(m.opp).slice(0, 60), home: m.home !== false, comp: COMP.includes(m.comp) ? m.comp : "Championnat", sf: ok ? int(m.sf, 99) : null, sa: ok ? int(m.sa, 99) : null }; };
  const hm = s => /^\d{2}:\d{2}$/.test(s || "") ? +s.slice(0, 2) * 60 + +s.slice(3) : null;
  const fm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  const cleanT = (t, i) => ({ id: Number.isInteger(t.id) ? t.id : i, day: DAYS.includes(t.day) ? t.day : "Lundi", time: hm(t.time) === null ? "18:00" : t.time, dur: Math.min(Math.max(int(t.dur, 300), 15), 300), venue: VENUES.some(v => v.n === t.venue) ? t.venue : VENUES[0].n, cat: CATS.includes(t.cat) ? t.cat : "U6", team: TEAM_OPTIONS.includes(t.team) ? t.team : "Toutes les équipes" });
  const cleanC = (c, i) => ({ id: Number.isInteger(c.id) ? c.id : i, name: sp(c.name).slice(0, 60), role: ROLES.includes(c.role) ? c.role : "Autre", cat: CATS.includes(c.cat) ? c.cat : "", phone: PH.test(sp(c.phone)) ? sp(c.phone) : "", email: EM.test(sp(c.email)) ? sp(c.email).slice(0, 80) : "" });
  function fillNums(list) { CATS.forEach(c => { const used = new Set(list.filter(p => p.cat === c && p.num).map(p => p.num)); list.filter(p => p.cat === c && !p.num).forEach(p => { let n = 1; while (used.has(n)) n++; p.num = n; used.add(n); }); }); }
  let P, M, T, C, rawP = [], rawM = [], rawT = [], rawC = [];
  const scopeUser = window.FootManagerAuth && window.FootManagerAuth.getCurrentUser();
  const scopeCategories = window.FootManagerAuth && typeof window.FootManagerAuth.getAllowedCategories === "function" ? window.FootManagerAuth.getAllowedCategories() : null;
  const allowedTeams = window.FootManagerAuth && typeof window.FootManagerAuth.getAllowedTeams === "function" ? window.FootManagerAuth.getAllowedTeams() : [];
  const scopeTeams = Array.isArray(allowedTeams) ? allowedTeams : [];
  const canAccessAssignment = (cat, team) => {
    if (!scopeUser) return false;
    if (scopeUser.role === "admin" || scopeUser.role === "secretariat") return true;
    return !!(window.FootManagerAuth && window.FootManagerAuth.canAccessAssignment(cat, team));
  };
  const canSeePlayer = player => canAccessAssignment(player && player.cat, player && player.team);
  const cloneRows = rows => JSON.parse(JSON.stringify(Array.isArray(rows) ? rows : []));
  function mergeScoped(raw, current, predicate) {
    if (!scopeUser || scopeUser.role !== "entraineur") return cloneRows(current);
    return cloneRows(raw.filter(item => !predicate(item))).concat(cloneRows(current));
  }
  const saveScoped = (key, current, raw, predicate, setter) => {
    const merged = mergeScoped(raw, current, predicate);
    const ok = store.set(key, merged);
    if (ok) setter(cloneRows(merged));
    return ok;
  };
  const saveP = () => saveScoped("players", P, rawP, canSeePlayer, value => { rawP = value; });
  const saveM = () => saveScoped("matches", M, rawM, item => canAccessAssignment(item && item.cat, item && item.team), value => { rawM = value; });
  const saveT = () => saveScoped("trainings", T, rawT, item => canAccessAssignment(item && item.cat, item && item.team), value => { rawT = value; });
  const saveC = () => saveScoped("contacts", C, rawC, item => canAccessAssignment(item && item.cat, item && item.team), value => { rawC = value; });
  const firstAvailableTeam = (cat, exclude) => TEAM_NAMES.find(t => P.filter(p => p !== exclude && p.cat === cat && p.team === t).length < TEAM_LIMIT) || TEAM_NAMES[5];
  function loadAll() {
    const p = store.get("players", []), m = store.get("matches", []);
    const t = store.get("trainings", []), contacts = store.get("contacts", []);
    rawP = Array.isArray(p) ? cloneRows(p) : [];
    rawM = Array.isArray(m) ? cloneRows(m) : [];
    rawT = Array.isArray(t) ? cloneRows(t) : [];
    rawC = Array.isArray(contacts) ? cloneRows(contacts) : [];
    P = cloneRows(rawP).filter(canSeePlayer);
    M = cloneRows(rawM).filter(item => canAccessAssignment(item && item.cat, item && item.team));
    T = cloneRows(rawT).filter(item => canAccessAssignment(item && item.cat, item && item.team));
    C = cloneRows(rawC).filter(item => canAccessAssignment(item && item.cat, item && item.team));
  }
  const journeyDb = () => store.get("playerJourney", {});
  function recordJourneyEvent(playerId, event) {
    const all = journeyDb(), entries = Array.isArray(all[playerId]) ? all[playerId] : [];
    entries.push({ id: "journey-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7), date: validDate(event.date) ? event.date : today(), category: CATS.includes(event.category) ? event.category : "", type: event.type || "other", title: sp(event.title).slice(0, 100) || "Événement du parcours", notes: sp(event.notes).slice(0, 1000) });
    all[playerId] = entries.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    store.set("playerJourney", all);
  }
  function purge(id) { // supprime les traces d'un joueur supprimé
    const md = store.get("matchDetails", {}); Object.keys(md).forEach(mid => { if (Array.isArray(md[mid].players)) md[mid].players = md[mid].players.filter(x => String(x.playerId) !== String(id)); }); store.set("matchDetails", md);
    ["pres", "conv"].forEach(k => { const o = store.get(k, {}); Object.keys(o).forEach(c => { o[c] = o[c].filter(i => String(i) !== String(id)); }); store.set(k, o); });
    const dc = store.get("docs", {}); delete dc[id]; store.set("docs", dc);
    const ev = store.get("evaluations", {}); delete ev[id]; store.set("evaluations", ev);
    ["playerInjuries","playerGoals"].forEach(k => { const x=store.get(k,{}); delete x[id]; store.set(k,x); });
    const journey = journeyDb(); delete journey[id]; store.set("playerJourney", journey);
    const payments = store.get("payments", []); store.set("payments", Array.isArray(payments) ? payments.filter(item => String(item.playerId) !== String(id)) : []);
  }
  const done = m => m.sf !== null && m.sa !== null;
  const res = m => m.sf > m.sa ? "V" : m.sf < m.sa ? "D" : "N";
  const RB = { V: "Actif", N: "Suspendu", D: "Blessé" };
  // Le chargement ne réécrit jamais les données : toute normalisation doit être explicite.\n  loadAll();

  // ---------- Formulaires ----------
  function dialog(title, fields, v, validate, onSave) {
    const d = document.createElement("dialog");
    const inp = f => f.t === "select" ? `<select name="${f.n}">${opts(f.o, v[f.n])}</select>` : `<input name="${f.n}" type="${f.t}" value="${esc(v[f.n] ?? "")}"${f.r ? " required" : ""}${f.t === "number" ? ` min="${f.mn ?? 0}" max="${f.x || 999}" step="1" inputmode="numeric"` : f.t === "text" ? ' maxlength="60"' : ""}>`;
    d.innerHTML = `<form method="dialog"><h2>${title}</h2><div class="grid2">${fields.map(f => `<label class="field${f.w ? " wide" : ""}">${f.l}${inp(f)}</label>`).join("")}</div><p class="err" role="alert"></p><div class="acts"><button class="btn" type="submit">Enregistrer</button><button class="btn alt" type="button">Annuler</button></div></form>`;
    document.body.appendChild(d);
    const form = d.querySelector("form");
    form.addEventListener("submit", e => { e.preventDefault(); const o = {}; new FormData(form).forEach((x, k) => { o[k] = x; }); const err = validate(o); if (err) { d.querySelector(".err").textContent = err; return; } onSave(o); d.close(); });
    d.querySelector("button[type=button]").addEventListener("click", () => d.close());
    d.addEventListener("close", () => d.remove());
    d.showModal();
  }
  const PF = [{ n: "name", l: "Nom", t: "text", r: 1, w: 1 }, { n: "cat", l: "Catégorie", t: "select", o: CATS }, { n: "team", l: "Équipe / sous-groupe", t: "select", o: TEAM_NAMES }, { n: "status", l: "Statut", t: "select", o: STAT }, { n: "pos", l: "Poste", t: "select", o: POS }, { n: "num", l: "N° de maillot", t: "number", mn: 1, x: 99, r: 1 }, { n: "g", l: "Buts", t: "number" }, { n: "a", l: "Passes décisives", t: "number" }, { n: "y", l: "Cartons jaunes", t: "number", x: 99 }, { n: "r", l: "Cartons rouges", t: "number", x: 99 }, { n: "m", l: "Minutes jouées", t: "number", x: 9999 }].map(field => field.n === "cat" && Array.isArray(scopeCategories) ? {...field,o:scopeCategories} : field.n === "team" && scopeTeams.length ? {...field,o:scopeTeams} : field);
  const pl = o => ({ name: sp(o.name), cat: o.cat, team: TEAM_NAMES.includes(o.team)?o.team:"Équipe 1", status: o.status, pos: o.pos, num: int(o.num, 99), g: int(o.g, 999), a: int(o.a, 999), m: int(o.m, 9999), y: int(o.y, 99), r: int(o.r, 99) });
  const vP = cur => o => {
    if (!canAccessAssignment(o.cat, o.team)) return "Tu ne peux pas gérer cette catégorie ou cette équipe avec ton compte.";
    const n = norm(o.name); if (!n) return "Le nom est obligatoire.";
    const dup = P.find(p => p !== cur && p.cat === o.cat && norm(p.name) === n); if (dup) return "« " + dup.name + " » existe déjà en " + o.cat + ".";
    if(!TEAM_NAMES.includes(o.team))return "Choisis une équipe entre 1 et 6.";
    const count=P.filter(p=>p!==cur&&p.cat===o.cat&&p.team===o.team).length;if(count>=TEAM_LIMIT)return o.team+" est déjà complète (20 joueurs maximum).";
    const nu = P.find(p => p !== cur && p.cat === o.cat && p.team===o.team && p.num === +o.num); return nu ? "Le n° " + o.num + " est déjà pris par " + nu.name + " dans " + o.team + "." : "";
  };
  const MF = [{ n: "date", l: "Date", t: "date", r: 1 }, { n: "time", l: "Heure (facultatif)", t: "time" }, { n: "cat", l: "Catégorie", t: "select", o: CATS }, { n: "team", l: "Équipe", t: "select", o: TEAM_OPTIONS }, { n: "comp", l: "Compétition", t: "select", o: COMP }, { n: "opp", l: "Adversaire", t: "text", r: 1, w: 1 }, { n: "home", l: "Lieu", t: "select", o: ["Domicile", "Extérieur"] }, { n: "sf", l: "Nos buts (vide si à jouer)", t: "number", x: 99 }, { n: "sa", l: "Buts adverses", t: "number", x: 99 }];
  const ml = o => ({ date: o.date, time: o.time || "", cat: o.cat, team: TEAM_OPTIONS.includes(o.team)?o.team:"Équipe 1", comp: o.comp, opp: sp(o.opp), home: o.home === "Domicile", sf: o.sf === "" ? null : int(o.sf, 99), sa: o.sa === "" ? null : int(o.sa, 99) });
  const vM = cur => o => {
    if (!canAccessAssignment(o.cat, o.team)) return "Tu ne peux pas gérer cette catégorie ou cette équipe avec ton compte.";
    if (!validDate(o.date)) return "Date invalide."; if (!norm(o.opp)) return "L'adversaire est obligatoire.";
    if ((o.sf === "") !== (o.sa === "")) return "Renseigne les deux scores, ou laisse-les vides.";
    if (o.sf !== "" && o.date > today()) return "Impossible de saisir un score pour un match à venir.";
    const c = M.find(m => m !== cur && m.cat === o.cat && m.team === o.team && m.date === o.date); return c ? o.cat + " · " + o.team + " a déjà un match ce jour-là (contre " + c.opp + ")." : "";
  };

  // ---------- Squelette de page ----------
  const css = document.createElement("style");
  css.textContent = ".grid2{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.wide{grid-column:1/-1}.err{color:#b3261e;font-size:14px;min-height:20px;margin:4px 0}dialog{max-height:90vh;overflow:auto}#toast{display:none;position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#222;color:#fff;padding:12px 18px;border-radius:12px;z-index:500;font-size:15px}.bar label{display:flex;align-items:center;gap:8px}";
  css.textContent += "main.dash{max-width:1120px}.hero{background:linear-gradient(135deg,#2FAEE0,#1769a0);color:#fff;border-radius:24px;padding:28px 32px;margin-bottom:24px;box-shadow:0 10px 30px rgba(23,105,160,.25)}.hero h1{color:#fff;margin:0 0 6px;font-size:30px}.hero p{opacity:.92}.hero p::first-letter{text-transform:uppercase}.chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.chips span{background:rgba(255,255,255,.18);padding:6px 14px;border-radius:20px;font-size:14px}.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:16px;margin-bottom:20px}.kpi{position:relative;display:flex;flex-direction:column;gap:4px;min-height:112px;background:linear-gradient(145deg,var(--kpi-bg,#eef7ff),#fff);border:1px solid var(--kpi-border,#d7e8f5);border-left:5px solid var(--kpi-color,#258bc7);border-radius:18px;padding:17px;text-decoration:none;color:inherit;box-shadow:0 5px 16px rgba(16,43,70,.07);transition:transform .16s,box-shadow .16s;cursor:pointer}.kpi:hover,.kpi:focus-visible{transform:translateY(-3px);box-shadow:0 12px 25px rgba(16,43,70,.13)}.kpi .ic{font-size:22px;color:var(--kpi-color,#258bc7)}.kpi .v{font-size:32px;font-weight:800;color:var(--kpi-color,#1769a0);line-height:1.1}.kpi .l{font-size:13px;font-weight:650;color:#425466}.kpi:nth-child(6n+1){--kpi-color:#1677b8;--kpi-bg:#e8f4ff;--kpi-border:#b9dcf5}.kpi:nth-child(6n+2){--kpi-color:#16834a;--kpi-bg:#e8f8ef;--kpi-border:#bce8cd}.kpi:nth-child(6n+3){--kpi-color:#c07813;--kpi-bg:#fff5df;--kpi-border:#f4dfae}.kpi:nth-child(6n+4){--kpi-color:#bd4552;--kpi-bg:#fff0f1;--kpi-border:#f3c7cc}.kpi:nth-child(6n+5){--kpi-color:#7652b5;--kpi-bg:#f3edff;--kpi-border:#d9cafa}.kpi:nth-child(6n){--kpi-color:#078b91;--kpi-bg:#e5f8f7;--kpi-border:#b8e9e6}.kpi.warn{--kpi-color:#bd4552;--kpi-bg:#fff0f1;--kpi-border:#f3c7cc}.kpi.ok{--kpi-color:#16834a;--kpi-bg:#e8f8ef;--kpi-border:#bce8cd}.chips a{display:inline-flex;align-items:center;gap:5px;background:rgba(255,255,255,.2);padding:7px 13px;border-radius:20px;color:#fff;text-decoration:none;font-size:14px;font-weight:650;border:1px solid rgba(255,255,255,.25);transition:background .15s,transform .15s}.chips a:hover,.chips a:focus-visible{background:rgba(255,255,255,.34);transform:translateY(-2px)}.alerts a{border:1px solid #f1d49a}.go,.player-row,.match-row,.training-row,.contact-row{cursor:pointer}.player-row:hover td,.match-row:hover td,.training-row:hover td,.contact-row:hover td{background:#edf7ff}.player-row:focus-visible,.match-row:focus-visible,.training-row:focus-visible,.contact-row:focus-visible{outline:3px solid #2FAEE0;outline-offset:-3px}.badge.Actif{background:#e5f7eb;color:#147a3d}.badge.Blessé{background:#fff0f1;color:#b3261e}.badge.Suspendu{background:#fff3dc;color:#9a5b00}.badge.V{background:#e4f6ea;color:#147a3d}.badge.N{background:#e8f2ff;color:#1769a0}.badge.D{background:#fff0f1;color:#b3261e}.alerts{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:28px}.alerts a,.alerts .good{border-radius:12px;padding:10px 14px;font-size:14px;font-weight:600;text-decoration:none;background:#fff4e0;color:#7a4a00}.alerts .good{background:#e8f7ec;color:#1b7a37}.alerts a:hover{filter:brightness(.96)}.sec{margin-bottom:32px;min-width:0}.sh{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 12px}.sh h2{margin:0;font-size:19px}.sh a{color:#2FAEE0;font-size:14px;text-decoration:none;font-weight:600}.grid2c.g3{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}.grid2c{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:0 24px}tr.go{cursor:pointer}tr.go:hover td,tr.go:focus-visible td{background:#f2f9fd}tr.tot td{font-weight:700;background:#f7fbff}.dash th{background:#fafcfe;font-size:12px;text-transform:uppercase;letter-spacing:.03em}.dash td a{color:#2FAEE0}";
  css.textContent += ".doc-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;background:#fff;border:1px solid #eaf0f4;border-radius:18px;padding:20px;margin:12px 0 24px}.doc-form .field{display:flex;flex-direction:column;gap:7px;font-size:14px;color:#4b5563}.doc-form input,.doc-form select{width:100%;min-width:0;padding:12px;border:1px solid #dfe6ec;border-radius:10px;background:#fff;color:#222}.doc-form .wide{grid-column:1/-1}.doc-player{background:#fff;border:1px solid #eaf0f4;border-radius:16px;padding:16px;margin:12px 0;box-shadow:0 3px 12px rgba(0,0,0,.025)}.doc-player-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.doc-player-head small,.doc-item small{display:block;color:#6b7280;font-size:12px;margin-top:3px}.doc-progress{height:8px;background:#edf2f6;border-radius:9px;overflow:hidden;margin:12px 0}.doc-progress span{display:block;height:100%;background:linear-gradient(90deg,#2FAEE0,#1769a0);border-radius:9px}.doc-items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.doc-item{min-width:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px;border:1px solid #edf1f4;border-radius:11px}.doc-item>div{min-width:0}.doc-item strong{font-size:13px}.doc-check{display:flex;align-items:center;gap:5px;font-size:12px;white-space:nowrap}.doc-check input{accent-color:#2FAEE0}.doc-delete{border:0;background:transparent;color:#b3261e;font-size:12px;cursor:pointer;padding:4px}@media(max-width:600px){.doc-form{grid-template-columns:1fr;padding:14px}.doc-form .wide{grid-column:auto}.doc-items{grid-template-columns:1fr}.doc-item{flex-wrap:wrap}.doc-form input[type=file]{font-size:12px}}";
  css.textContent += ".visual-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:0 0 30px}.visual-card{min-width:0;background:#fff;border:1px solid #e8eef3;border-radius:20px;padding:20px;box-shadow:0 6px 22px rgba(20,50,80,.055)}.visual-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.visual-head h2{font-size:17px;margin:4px 0 0;color:#18344b}.visual-head a{font-size:12px;color:#1689b8;text-decoration:none;font-weight:700;white-space:nowrap}.visual-eyebrow{font-size:10px;font-weight:800;letter-spacing:.11em;color:#8495a5}.visual-sub{font-size:12px;color:#718092;margin:8px 0 16px}.cat-line{display:grid;grid-template-columns:34px minmax(30px,1fr) 24px;align-items:center;gap:9px;padding:8px 0;text-decoration:none;color:#34495e;font-size:13px;border-bottom:1px solid #f0f3f6}.cat-line:last-child{border:0}.cat-line strong{text-align:right;color:#183d5b}.mini-track{height:8px;border-radius:10px;background:#edf2f6;overflow:hidden}.mini-track i{display:block;height:100%;border-radius:10px;background:linear-gradient(90deg,#2faee0,#1769a0)}.status-total,.result-total{display:flex;align-items:baseline;gap:8px;margin:14px 0 12px}.status-total strong,.result-total strong{font-size:34px;line-height:1;font-weight:850;color:#183d5b}.status-total span,.result-total span{font-size:12px;color:#718092}.status-total em{font-size:11px;font-style:normal;color:#16834a;font-weight:750;margin-left:auto}.status-stack,.result-stack{display:flex;height:12px;border-radius:12px;overflow:hidden;background:#edf2f6;gap:2px;margin-bottom:16px}.status-stack span:nth-child(1){background:#19a66a}.status-stack span:nth-child(2){background:#e36b72}.status-stack span:nth-child(3){background:#e4a33a}.status-line{margin:11px 0}.status-line>div:first-child{display:flex;justify-content:space-between;font-size:12px;color:#586b7d;margin-bottom:6px}.status-line b{color:#243d52}.visual-legend{display:flex;align-items:center;gap:7px;font-size:12px;color:#627386;margin:9px 0}.visual-legend i{width:9px;height:9px;border-radius:50%}.visual-legend b{margin-left:auto;color:#203b52}.result-stack span{display:block;min-width:0}.visual-foot{font-size:12px;color:#63788b;margin-top:12px}.visual-foot span{padding:0 4px;color:#aab5bf}.dash .hero{position:relative;overflow:hidden;background:radial-gradient(circle at 88% 12%,rgba(255,255,255,.22),transparent 30%),linear-gradient(120deg,#102f50 0%,#176b9b 58%,#2faee0 100%);border-radius:24px;padding:30px 32px}.dash .hero:after{content:'⚽';position:absolute;right:26px;bottom:-28px;font-size:130px;opacity:.10;transform:rotate(-18deg);pointer-events:none}.dash .hero h1{font-size:clamp(25px,4vw,34px);letter-spacing:-.03em}.dash .hero p{font-size:13px}.dash .kpi{border-radius:18px;min-height:124px;padding:17px 18px;box-shadow:0 7px 20px rgba(20,50,80,.055)}.dash .kpi .ic{width:36px;height:36px;display:grid;place-items:center;background:rgba(255,255,255,.75);border-radius:12px;font-size:20px}.dash .kpi .v{font-size:30px;letter-spacing:-.04em}.dash .kpi .l{font-size:12px;letter-spacing:.01em}.dash .alerts a,.dash .alerts .good{border-radius:14px;padding:12px 15px}.dash .sec .sh{padding:0 2px 10px}.dash .sec .sh h2{font-size:18px;color:#1c3c55}.dash .tw{border-radius:15px;box-shadow:0 4px 16px rgba(20,50,80,.035)}@media(max-width:900px){.visual-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.visual-categories{grid-column:1/-1}}@media(max-width:600px){.visual-grid{grid-template-columns:1fr;gap:12px;margin-bottom:22px}.visual-categories{grid-column:auto}.visual-card{padding:17px;border-radius:17px}.dash .hero{padding:24px 20px;border-radius:20px}.dash .hero:after{font-size:90px;right:10px}.dash .kpi{min-height:112px;padding:14px}.dash .kpi .v{font-size:27px}.dash .kpi .ic{width:32px;height:32px;font-size:18px}}";
  css.textContent += ".accounts-page{max-width:980px}.staff-cat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(80px,1fr));gap:8px;margin:12px 0}.staff-cat{display:flex;align-items:center;gap:6px;padding:8px;border:1px solid #dfe8ef;border-radius:9px}.staff-list{display:grid;gap:9px}.staff-item{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:14px;border:1px solid #e4ebf0;border-radius:13px;background:#fff}.staff-tags{display:flex;flex-wrap:wrap;gap:5px;margin:7px 0}.staff-tags span{font-size:11px;background:#eaf4fa;color:#1769a0;padding:4px 7px;border-radius:7px}.staff-state{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.badge.ok{background:#e2f4ec;color:#16734a}.badge.off{background:#fce9e9;color:#a52a2a}@media(max-width:600px){.staff-item{align-items:flex-start;flex-direction:column}.staff-state{width:100%;justify-content:space-between}}";
  css.textContent += ".team-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:9px;margin:12px 0 16px}.team-cap{border:1px solid #e1eaf0;border-radius:12px;padding:11px;background:#fff}.team-cap>div:first-child{display:flex;justify-content:space-between;gap:6px;align-items:center}.team-cap strong{font-size:13px;color:#183d5b}.team-cap span,.team-cap small{font-size:11px;color:#607080}.team-cap-track{height:7px;background:#edf2f5;border-radius:20px;overflow:hidden;margin:9px 0 5px}.team-cap-track i{display:block;height:100%;background:#2faee0;border-radius:20px}";
  document.head.appendChild(css);
  const page = document.body.dataset.page;
  const currentFile = (location.pathname.split("/").pop() || "index.html");
  const savedAccounts = store.get("accounts", []);
  const activeUser = window.FootManagerAuth && window.FootManagerAuth.getCurrentUser();
  if (!Array.isArray(savedAccounts) || savedAccounts.length === 0) {
    if (currentFile !== "comptes.html") {
      location.replace("comptes.html");
      return;
    }
  } else if (!activeUser) {
    location.replace("login.html");
    return;
  }
  // Les modules autonomes conservent leur propre interface et leurs formulaires.
  // Le moteur commun ne doit pas remplacer leur <body> par son tableau de bord.
  const standaloneFiles = ["blessures.html", "calendrier.html", "cotisations.html", "journal.html", "statistiques.html", "evenements.html", "annonces.html", "mon-compte.html"];
  if (standaloneFiles.includes(currentFile)) {
    if (!activeUser || !window.FootManagerAuth || !window.FootManagerAuth.canAccess(page)) {
      location.replace(activeUser ? "index.html" : "login.html");
      return;
    }
    const clubName = store.get("club", DEF_CLUB);
    document.title = ((NAV.find(n => n[0] === currentFile) || [0, "Foot Manager"])[1]) + " – " + clubName;
    document.body.insertAdjacentHTML("afterbegin", `<header><div class="logo" id="logo"></div></header>
<button class="floating-burger" id="burger" type="button" aria-label="Ouvrir le menu" aria-controls="menu" aria-expanded="false"><span class="burger-mark" aria-hidden="true"><i></i><i></i><i></i></span></button>
<div id="overlay"></div>
<nav id="menu" aria-label="Menu principal"><div class="nav-header"><div class="nav-brand"><img src="assets/images/favicon.svg" alt=""><div><strong id="navname"></strong><small>Gestion football</small></div></div></div><div class="nav-grid">${NAV.map(([h,t]) => `<a class="nav-card${h === currentFile ? " active" : ""}" href="${h}"${h === currentFile ? ' aria-current="page"' : ""}><span class="nav-card-icon" aria-hidden="true">◆</span><span>${t}</span><b aria-hidden="true">›</b></a>`).join("")}</div></nav>`);
    $("logo").textContent = clubName; $("navname").textContent = clubName;
    const user = window.FootManagerAuth && window.FootManagerAuth.getCurrentUser();
    const allowedFiles = user && user.role === "entraineur"
      ? ["index.html","categories.html","fiche-joueur.html","progression.html","matchs.html","presences.html","convocations.html","calendrier.html","annonces.html","blessures.html","transport.html","terrains.html","mon-compte.html"]
      : user && user.role === "secretariat"
        ? ["documents.html","contacts.html","export.html","cotisations.html","evenements.html","annonces.html","mon-compte.html"]
        : user && user.role === "admin" ? null : [];
    document.querySelectorAll("#menu .nav-card").forEach(a => { if (allowedFiles) a.hidden = !allowedFiles.includes(a.getAttribute("href")); });
    if (allowedFiles && !allowedFiles.includes(currentFile)) { location.replace(allowedFiles[0] || "login.html"); return; }
    const setMenu = open => { $("menu").classList.toggle("open", open); $("overlay").classList.toggle("open", open); $("burger").setAttribute("aria-expanded", String(open)); };
    $("burger").addEventListener("click", () => setMenu(!$("menu").classList.contains("open")));
    $("overlay").addEventListener("click", () => setMenu(false));
    document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
    const statusBar = document.createElement("div"); statusBar.id = "app-status"; statusBar.setAttribute("role", "status");
    statusBar.style.cssText = "position:fixed;bottom:0;left:0;right:0;z-index:90;padding:7px 12px;text-align:center;font:12px system-ui;background:#eef7fb;color:#24546b;border-top:1px solid #d5e8f1";
    const updateStatus = () => { statusBar.textContent = (navigator.onLine ? "En ligne" : "Hors ligne") + " · Données enregistrées sur cet appareil"; };
    updateStatus(); document.body.appendChild(statusBar);
    window.addEventListener("online", updateStatus); window.addEventListener("offline", updateStatus);
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      window.addEventListener("load", () => { navigator.serviceWorker.register("./service-worker.js").catch(() => {}); }, { once: true });
    }
    return;
  }
  if (page === "accounts") return;
  const club = store.get("club", DEF_CLUB);
  document.title = ((NAV.find(n => n[0] === currentFile) || [0, "Foot Manager"])[1]) + " – " + club;
  document.body.innerHTML = `<header><div class="logo" id="logo"></div></header>
<button class="floating-burger" id="burger" type="button" aria-label="Ouvrir le menu" aria-controls="menu" aria-expanded="false"><span class="burger-mark" aria-hidden="true"><i></i><i></i><i></i></span></button>
<div id="overlay"></div>
<nav id="menu" aria-label="Menu principal"><div class="nav-header"><div class="nav-brand"><img src="assets/images/favicon.svg" alt=""><div><strong id="navname"></strong><small>Gestion football</small></div></div></div><div class="nav-grid">${NAV.map(([h, t]) => `<a class="nav-card${h === currentFile ? " active" : ""}" href="${h}"${h === currentFile ? ' aria-current="page"' : ""}><span class="nav-card-icon" aria-hidden="true">◆</span><span>${t}</span><b aria-hidden="true">›</b></a>`).join("")}</div></nav>
<main id="main"></main>`;
  $("logo").textContent = club; $("navname").textContent = club;
  const main = $("main");
  const guide = (title, text, tip) => `<aside class="guide" role="note"><span class="guide-icon" aria-hidden="true">✦</span><div class="guide-copy"><strong>${title}</strong><p>${text}</p>${tip ? `<small>${tip}</small>` : ""}</div></aside>`;
  function setMenu(open) {
    $("menu").classList.toggle("open", open); $("overlay").classList.toggle("open", open);
    $("burger").setAttribute("aria-expanded", String(open)); $("burger").setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  }
  $("burger").addEventListener("click", () => setMenu(!$("menu").classList.contains("open")));
  $("overlay").addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

  // ---------- Pages ----------
  const pages = {
    index() {
      main.className = "dash";
      const t = today(), n = s => P.filter(p => p.status === s).length, q = encodeURIComponent;
      const played = (Array.isArray(M) ? M : []).filter(done), c = r => played.filter(m => res(m) === r).length;
      const bp = played.reduce((s, m) => s + m.sf, 0), bc = played.reduce((s, m) => s + m.sa, 0);
      const upcoming = M.filter(m => !done(m) && m.date >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const noScore = M.filter(m => !done(m) && m.date < t);
      const dc = store.get("docs", {}), full = p => (dc[p.id] || []).length === DOCS.length, incompl = P.filter(p => !full(p)).length;
      const sd = d => d.slice(8) + "/" + d.slice(5, 7), pct = (a, b) => (b ? Math.round(100 * a / b) : 0) + " %";
      const go = (h, cells) => `<tr class="go" data-href="${h}" tabindex="0">${cells}</tr>`;
      const kpi = (ic, v, l, h, tone) => `<a class="kpi ${tone || ""}" href="${h}"><span class="ic">${ic}</span><span class="v">${v}</span><span class="l">${l}</span></a>`;
      const sec = (title, h, body) => `<section class="sec"><div class="sh"><h2>${title}</h2><a href="${h}">Tout voir →</a></div>${body}</section>`;
      const none = `<p class="note">Aucune donnée pour l'instant.</p>`;
      const tel = p => p ? `<a href="tel:${esc(p.replace(/[^\d+]/g, ""))}">${esc(p)}</a>` : "—";
      const top = (f, h, cols) => { const L = [...P].filter(p => f(p) > 0).sort((a, b) => f(b) - f(a) || a.name.localeCompare(b.name)).slice(0, 5); return L.length ? tbl(h, L.map(p => go("fiche-joueur.html?id=" + p.id, `<td>${esc(p.name)}</td><td><span class="cat-chip">${p.cat}</span></td>${cols(p)}`)).join("")) : none; };
      const al = [];
      if (noScore.length) al.push(["matchs.html", "⚠️", noScore.length + " match(s) passé(s) sans score"]);
      if (incompl) al.push(["documents.html", "📄", incompl + " dossier(s) joueur incomplet(s)"]);
      if (n("Blessé")) al.push(["categories.html?s=" + q("Blessé"), "🩹", n("Blessé") + " joueur(s) blessé(s)"]);
      if (n("Suspendu")) al.push(["categories.html?s=Suspendu", "🟥", n("Suspendu") + " joueur(s) suspendu(s)"]);
      if (!T.length) al.push(["terrains.html", "🏟️", "Aucun entraînement planifié"]);
      const eff = CATS.map(k => { const L = P.filter(p => p.cat === k), a = st => L.filter(p => p.status === st).length, nm = upcoming.find(m => m.cat === k);
        return go("categories.html?c=" + k, `<td><b>${k}</b></td><td>${L.length}</td><td>${a("Actif")}</td><td>${a("Blessé")}</td><td>${a("Suspendu")}</td><td>${L.reduce((s, p) => s + p.g, 0)}</td><td>${pct(L.filter(full).length, L.length)}</td><td>${nm ? sd(nm.date) + " – " + esc(nm.opp) : "—"}</td><td>${T.filter(x => x.cat === k).length}</td>`); }).join("");
      const tot = `<tr class="tot go" data-href="categories.html" tabindex="0" role="link"><td>Total</td><td>${P.length}</td><td>${n("Actif")}</td><td>${n("Blessé")}</td><td>${n("Suspendu")}</td><td>${P.reduce((s, p) => s + p.g, 0)}</td><td>${pct(P.length - incompl, P.length)}</td><td>${upcoming.length} à venir</td><td>${T.length}</td></tr>`;
      const inst = VENUES.map(v => { const L = T.filter(x => x.venue === v.n); return go("terrains.html", `<td>${v.n}</td><td>${v.s}</td><td>${v.g ? "Entraînement" : "Entr. + matchs"}</td><td>${L.length}</td><td>${(L.reduce((s, x) => s + x.dur, 0) / 60).toFixed(1).replace(".", ",")} h</td>`); }).join("");
      const ct = [...C].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.name.localeCompare(b.name)).slice(0, 6);
      const last = [...played].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
      const activePct = pct(n("Actif"), P.length), resultTotal = played.length || 1;
      const resultBar = [["Victoires",c("V"),"#19a66a"],["Nuls",c("N"),"#3988d6"],["Défaites",c("D"),"#e36b72"]].map(x => `<span title="${x[0]} : ${x[1]}" style="width:${100*x[1]/resultTotal}%;background:${x[2]}"></span>`).join("");
      const resultLegend = [["Victoires",c("V"),"#16834a"],["Nuls",c("N"),"#2679bd"],["Défaites",c("D"),"#bd4552"]].map(x => `<div class="visual-legend"><i style="background:${x[2]}"></i><span>${x[0]}</span><b>${x[1]}</b></div>`).join("");
      const statusRows = [["Actifs",n("Actif"),"#16834a"],["Blessés",n("Blessé"),"#d34e5b"],["Suspendus",n("Suspendu"),"#c07813"]].map(x => `<div class="status-line"><div><span>${x[0]}</span><b>${x[1]}</b></div><div class="mini-track"><i style="width:${P.length?100*x[1]/P.length:0}%;background:${x[2]}"></i></div></div>`).join("");
      const catVisual = CATS.map(cat => ({cat,count:P.filter(p=>p.cat===cat).length})).filter(x=>x.count).sort((a,b)=>b.count-a.count).slice(0,6);
      const catRows = catVisual.map(x => `<a class="cat-line" href="categories.html?c=${x.cat}"><b>${x.cat}</b><span class="mini-track"><i style="width:${100*x.count/(catVisual[0]?.count||1)}%"></i></span><strong>${x.count}</strong></a>`).join("");
      main.innerHTML = `<div class="hero"><h1>Tableau de bord</h1><p>${esc(club)} · ${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p><div class="chips"><a href="matchs.html">🏆 ${c("V")} V · ${c("N")} N · ${c("D")} D</a><a href="matchs.html">⚽ ${bp} marqués · ${bc} encaissés</a><a href="matchs.html">📅 ${upcoming.length} match(s) à venir</a><a href="terrains.html">🏟️ ${T.length} entraînement(s) / semaine</a></div></div>${guide("Pour bien démarrer","Commence par vérifier tes catégories et tes joueurs, puis ajoute les matchs et les entraînements. Le tableau de bord se met à jour avec les informations saisies.","Astuce : utilise le menu ☰ pour passer d’un module à l’autre.")}
<div class="kpis">${kpi("👥", P.length, "Joueurs licenciés", "categories.html")}${kpi("✓", n("Actif"), "Joueurs actifs", "categories.html?s=Actif", "ok")}${kpi("⚽", played.length, "Matchs disputés", "matchs.html")}${kpi("🏆", c("V"), "Victoires", "matchs.html", "ok")}${kpi("📅", upcoming.length, "Prochains matchs", "matchs.html")}${kpi("📁", incompl, "Dossiers à compléter", "documents.html", incompl ? "warn" : "ok")}</div>
<div class="alerts">${al.length ? al.map(a => `<a href="${a[0]}">${a[1]} ${a[2]}</a>`).join("") : `<span class="good">✅ Tout est en ordre</span>`}</div>
<div class="visual-grid">
<section class="visual-card visual-categories"><div class="visual-head"><div><span class="visual-eyebrow">EFFECTIFS</span><h2>Répartition des catégories</h2></div><a href="categories.html">Détails →</a></div><p class="visual-sub">Les catégories avec le plus de joueurs inscrits.</p>${catRows || none}</section>
<section class="visual-card"><div class="visual-head"><div><span class="visual-eyebrow">VIE DU CLUB</span><h2>État des joueurs</h2></div><a href="categories.html">Voir l'effectif →</a></div><div class="status-total"><strong>${P.length}</strong><span>joueurs au total</span><em>${activePct} actifs</em></div><div class="status-stack"><span style="width:${P.length?100*n("Actif")/P.length:0}%"></span><span style="width:${P.length?100*n("Blessé")/P.length:0}%"></span><span style="width:${P.length?100*n("Suspendu")/P.length:0}%"></span></div>${statusRows}</section>
<section class="visual-card"><div class="visual-head"><div><span class="visual-eyebrow">RÉSULTATS</span><h2>Forme sportive</h2></div><a href="matchs.html">Tous les matchs →</a></div><div class="result-total"><strong>${played.length}</strong><span>matchs terminés</span></div><div class="result-stack">${resultBar || ""}</div><div class="visual-legends">${resultLegend}</div><p class="visual-foot">${bp} buts marqués <span>·</span> ${bc} encaissés</p></section>
</div>
${sec("Effectif par catégorie", "categories.html", tbl(["Cat.", "Joueurs", "Actifs", "Blessés", "Susp.", "Buts", "Dossiers", "Prochain match", "Entr."], eff + tot))}
<div class="grid2c">${sec("Prochains matchs", "matchs.html", upcoming.length ? tbl(["Date", "Cat.", "Adversaire", "Compét.", "Lieu"], upcoming.slice(0, 5).map(m => go("matchs.html", `<td>${sd(m.date)}${m.time ? " " + m.time : ""}</td><td>${m.cat}</td><td>${esc(m.team)}</td><td>${esc(m.opp)}</td><td>${m.comp}</td><td>${m.home ? "Dom." : "Ext."}</td>`)).join("")) : `<p class="note">Aucun match à venir.</p>`)}
${sec("Derniers résultats", "matchs.html", last.length ? tbl(["Date", "Cat.", "Adversaire", "Score", ""], last.map(m => go("matchs.html", `<td>${sd(m.date)}</td><td>${m.cat}</td><td>${esc(m.opp)}</td><td>${m.sf} - ${m.sa}</td><td>${bd(RB[res(m)]).replace(RB[res(m)] + "</span>", res(m) + "</span>")}</td>`)).join("")) : none)}</div>
<div class="grid2c g3">${sec("Meilleurs buteurs", "categories.html", top(p => p.g, ["Joueur", "Cat.", "Buts"], p => `<td>${p.g}</td>`))}${sec("Meilleurs passeurs", "categories.html", top(p => p.a, ["Joueur", "Cat.", "Passes"], p => `<td>${p.a}</td>`))}${sec("Discipline", "categories.html", top(p => p.r * 3 + p.y, ["Joueur", "Cat.", "Jaunes", "Rouges"], p => `<td>${p.y}</td><td>${p.r}</td>`))}</div>
<div class="grid2c">${sec("Installations", "terrains.html", tbl(["Installation", "Surface", "Usage", "Séances", "Heures"], inst))}${sec("Contacts clés", "contacts.html", ct.length ? tbl(["Nom", "Rôle", "Téléphone"], ct.map(x => go("contacts.html", `<td>${esc(x.name)}</td><td>${x.role}</td><td>${tel(x.phone)}</td>`)).join("")) : none)}</div>`;
      main.onclick = e => { const r = e.target.closest("[data-href]"); if (r && !e.target.closest("a")) location.href = r.dataset.href; };
      main.onkeydown = e => { if (e.key === "Enter") { const r = e.target.closest("[data-href]"); if (r) location.href = r.dataset.href; } };
    },
    categories() {
      const qp = new URLSearchParams(location.search), f = { q: "", c: CATS.includes(qp.get("c")) && (!Array.isArray(scopeCategories) || scopeCategories.includes(qp.get("c"))) ? qp.get("c") : (Array.isArray(scopeCategories) ? (scopeCategories[0] || "Toutes") : "Toutes"), s: STAT.includes(qp.get("s")) ? qp.get("s") : "Tous", t: TEAM_NAMES.includes(qp.get("t")) && (!scopeTeams.length || scopeTeams.includes(qp.get("t"))) ? qp.get("t") : (scopeTeams.length === 1 ? scopeTeams[0] : "Toutes"), o: "Numéro" };
      const SORT = { "Numéro": (a, b) => a.num - b.num, "Nom": (a, b) => a.name.localeCompare(b.name), "Buts": (a, b) => b.g - a.g, "Passes": (a, b) => b.a - a.a, "Minutes": (a, b) => b.m - a.m };
      main.innerHTML = `<h1>Catégories</h1>${guide("Gérer les joueurs","Choisis une catégorie, filtre par statut ou recherche un nom. Utilise « Ajouter un joueur » pour compléter l’effectif.","Ouvre « Fiche FIFA » pour consulter et saisir son évaluation mensuelle.")}<div class="bar"><input type="search" id="q" placeholder="Rechercher un joueur" aria-label="Rechercher un joueur"><select id="fc" aria-label="Catégorie"><option>Toutes</option>${opts(Array.isArray(scopeCategories) ? scopeCategories : CATS, f.c)}</select><select id="fs" aria-label="Statut"><option>Tous</option>${opts(STAT, f.s)}</select><select id="ft" aria-label="Équipe"><option>Toutes</option>${opts(scopeTeams.length ? scopeTeams : TEAM_NAMES, f.t)}</select><select id="fo" aria-label="Trier par">${opts(Object.keys(SORT))}</select><button class="btn" id="add" type="button">Ajouter un joueur</button></div><p id="count" class="note" role="status"></p><div id="team-summary"></div><div id="tbl"></div>`;
      const draw = () => {
        const q = norm(f.q), list = P.filter(p => (f.c === "Toutes" || p.cat === f.c) && (f.s === "Tous" || p.status === f.s) && (f.t === "Toutes" || p.team === f.t) && norm(p.name).includes(q)).sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat) || SORT[f.o](a, b) || a.name.localeCompare(b.name));
        $("count").textContent = list.length + " joueur" + (list.length > 1 ? "s" : "");
        $("team-summary").innerHTML=f.c==="Toutes"?'<p class="note">Choisis une catégorie pour voir les six effectifs et leurs places disponibles.</p>':'<div class="team-summary">'+(scopeTeams.length?scopeTeams:TEAM_NAMES).map(t=>{const n=P.filter(p=>p.cat===f.c&&p.team===t).length;return '<article class="team-cap"><div><strong>'+esc(t)+'</strong><span>'+n+' / 20 joueurs</span></div><div class="team-cap-track"><i style="width:'+(n/20*100)+'%"></i></div><small>'+(20-n)+' place(s) disponible(s)</small></article>';}).join("")+'</div>'+(P.filter(p=>p.cat===f.c&&!p.team).length?'<p class="note">'+P.filter(p=>p.cat===f.c&&!p.team).length+' joueur(s) à affecter : les six équipes sont complètes.</p>':'');
        $("tbl").innerHTML = list.length ? tbl(["N°", "Joueur", "Poste", "Cat.", "Équipe", "Statut", "Buts", "Passes", "Jaunes", "Rouges", "Min.", ""], list.map(p => `<tr class="player-row" data-player-id="${p.id}" tabindex="0" role="link" aria-label="Ouvrir la fiche de ${esc(p.name)}"><td>${p.num}</td><td><strong>${esc(p.name)}</strong></td><td>${p.pos}</td><td><span class="cat-chip">${p.cat}</span></td><td>${esc(p.team||"À affecter")}</td><td>${bd(p.status)}</td><td>${p.g}</td><td>${p.a}</td><td>${p.y}</td><td>${p.r}</td><td>${p.m}</td><td class="act"><a class="lnk" href="fiche-joueur.html?id=${p.id}">Fiche complète</a> <a class="lnk" href="progression.html?id=${p.id}">Progression</a><button type="button" class="lnk" data-e="${p.id}">Modifier</button><button type="button" class="lnk del" data-d="${p.id}">Supprimer</button></td></tr>`).join("")) : `<p class="note">Aucun joueur ne correspond à ces filtres.</p>`;
      };
      $("q").addEventListener("input", e => { f.q = e.target.value; draw(); });
      $("fc").addEventListener("change", e => { f.c = e.target.value; draw(); });
      $("fs").addEventListener("change", e => { f.s = e.target.value; draw(); });
      $("ft").addEventListener("change",e=>{f.t=e.target.value;draw();});
      $("fo").addEventListener("change", e => { f.o = e.target.value; draw(); });
      $("add").addEventListener("click", () => {
        const cat = f.c === "Toutes" ? (Array.isArray(scopeCategories) ? (scopeCategories[0] || "U6") : "U6") : f.c, team=f.t!=="Toutes"?f.t:(scopeTeams.length?scopeTeams[0]:firstAvailableTeam(cat)), used = new Set(P.filter(p => p.cat === cat && p.team===team).map(p => p.num)); let num = 1; while (used.has(num)) num++;
        dialog("Ajouter un joueur", PF, { cat, team, status: "Actif", pos: "Non défini", num, g: 0, a: 0, m: 0, y: 0, r: 0 }, vP(null), o => { const player = { id: nextId(rawP), ...pl(o) }; P.push(player); recordJourneyEvent(player.id, { date: today(), category: player.cat, type: "arrival", title: "Arrivée au club", notes: "Joueur ajouté dans le suivi du club." }); saveP(); draw(); toast("Joueur ajouté."); });
      });
      $("tbl").addEventListener("click", e => {
        const row = e.target.closest("tr[data-player-id]");
        if (row && !e.target.closest("button,a,input,select,label")) { location.href = "fiche-joueur.html?id=" + row.dataset.playerId; return; }
        const b = e.target.closest("button"); if (!b) return;
        const id = b.dataset.e ?? b.dataset.d, p = P.find(x => String(x.id) === String(id)); if (!p) return;
        if (b.dataset.e !== undefined) dialog("Modifier le joueur", PF, p, vP(p), o => { const previousCategory = p.cat; Object.assign(p, pl(o)); if (previousCategory !== p.cat) recordJourneyEvent(p.id, { date: today(), category: p.cat, type: "category", title: "Passage en " + p.cat, notes: "Changement de catégorie enregistré depuis la fiche joueur." }); saveP(); draw(); });
        else if (confirm("Supprimer " + p.name + " ?")) { P.splice(P.indexOf(p), 1); saveP(); purge(id); draw(); }
      });
      $("tbl").addEventListener("keydown", e => { const row=e.target.closest("tr[data-player-id]"); if(row&&(e.key==="Enter"||e.key===" ")){e.preventDefault();location.href="fiche-joueur.html?id="+row.dataset.playerId;} });
      draw();
    },
    accounts() {
      main.innerHTML = '<h1>Mode local</h1>'+guide("Un seul appareil","Foot Manager enregistre maintenant les données dans le navigateur de cet appareil, sans connexion ni synchronisation externe.","Les comptes individuels et les droits d’accès sécurisés ne sont pas disponibles sans serveur. Toute personne utilisant ce navigateur peut consulter et modifier les données. Utilise Export pour créer régulièrement une sauvegarde JSON.")+'<section class="sec"><h2>Stockage de cet appareil</h2><p class="note">Les joueurs, les matchs, les entraînements, les évaluations, les documents et l’historique sont enregistrés localement. Les documents sont conservés dans le stockage du navigateur.</p><p class="note">Les anciennes données déjà présentes dans l’ancien espace distant restent conservées, mais l’application ne s’y connecte plus.</p><a class="btn" href="export.html">Ouvrir les sauvegardes et exports</a></section>';
    },
    "fiche-joueur"() {
      main.className = "player-profile";
      const params = new URLSearchParams(location.search), id = params.get("id");
      const player = id === null ? null : P.find(x => String(x.id) === String(id));
      const allProfiles = P.filter(p=>p&&typeof p==="object").slice().sort((a,b)=>CATS.indexOf(a.cat)-CATS.indexOf(b.cat)||String(a.name||"").localeCompare(String(b.name||"")));
      const listPage = () => {
        main.innerHTML = '<h1>Fiches joueurs</h1>'+guide("Un dossier unique par joueur","Toutes les informations sont réunies ici : identité, contacts, administratif, sportif, documents et historique. Les autres modules alimentent cette fiche sans ressaisie.","Sélectionne un joueur pour ouvrir son dossier complet.")+'<div class="bar"><input id="profile-search" type="search" placeholder="Rechercher un joueur"><select id="profile-cat">'+opts(["Toutes",...(Array.isArray(scopeCategories)?scopeCategories:CATS)],Array.isArray(scopeCategories)?(scopeCategories[0]||"Toutes"):"Toutes")+'</select></div><p id="profile-count" class="note"></p><div id="profile-list" class="profile-directory"></div>';
        const draw=()=>{const q=norm($("profile-search").value),cat=$("profile-cat").value,L=allProfiles.filter(p=>(cat==="Toutes"||p.cat===cat)&&norm(p.name+" "+p.team).includes(q));$("profile-count").textContent=L.length+" dossier(s) joueur";$("profile-list").innerHTML=L.length?L.map(p=>'<a class="profile-directory-item" href="fiche-joueur.html?id='+encodeURIComponent(p.id)+'"><span class="profile-avatar">'+esc(p.name.split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase())+'</span><span class="profile-directory-main"><strong>'+esc(p.name)+'</strong><small>'+p.cat+' · '+esc(p.team||"Équipe non affectée")+' · '+esc(p.pos)+'</small></span><span class="profile-directory-status">'+bd(p.status)+'</span><span class="profile-arrow">›</span></a>').join(""):'<p class="note">Aucun joueur enregistré. Ajoute d’abord les joueurs dans Catégories.</p>';};
        $("profile-search").addEventListener("input",draw);$("profile-cat").addEventListener("change",draw);draw();
      };
      if(!player){listPage();return;}
      const safeArray=v=>Array.isArray(v)?v:(v&&typeof v==="object"?Object.values(v):[]);
      const docs=store.get("docs",{})[player.id]||[], files=store.get("documentFiles",[]).filter(x=>String(x.playerId)===String(player.id)), currentProfileUser=window.FootManagerAuth&&window.FootManagerAuth.getCurrentUser(), canSeePayments=!!currentProfileUser&&["admin","secretariat"].includes(currentProfileUser.role), payments=canSeePayments?store.get("payments",[]).filter(x=>String(x.playerId)===String(player.id)).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))):[];
      const evaluations=(store.get("evaluations",{})[player.id]||[]).slice().sort((a,b)=>String(b.month||"").localeCompare(String(a.month||"")));
      const journey=(journeyDb()[player.id]||[]).slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
      const injuries=safeArray(store.get("playerInjuries",{})[player.id]), goals=safeArray(store.get("playerGoals",{})[player.id]);
      const attendance=store.get("attendance",{}), attendanceRows=[];
      Object.entries(attendance).forEach(([key,val])=>{if(val&&typeof val==="object"&&val[player.id])attendanceRows.push({key,status:val[player.id]});});
      const matchDetails=store.get("matchDetails",{});
      const matchRows=M.filter(m=>{const detail=matchDetails[m.id];return detail&&Array.isArray(detail.players)&&detail.players.some(x=>String(x.playerId)===String(player.id));}).map(m=>({match:m,detail:matchDetails[m.id].players.find(x=>String(x.playerId)===String(player.id))})).sort((a,b)=>b.match.date.localeCompare(a.match.date));
      const field=(name,label,type="text")=>'<label class="field">'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(player[name]||"")+'"></label>';
      const area=(name,label)=>'<label class="field wide">'+label+'<textarea name="'+name+'" rows="3">'+esc(player[name]||"")+'</textarea></label>';
      const card=(title,body)=>'<section class="profile-card"><div class="profile-card-head"><h2>'+title+'</h2></div>'+body+'</section>';
      const fmtDate=s=>s?new Date(s+"T12:00:00").toLocaleDateString("fr-FR"):"—";
      const stat=(n,label,tone)=>'<div class="profile-stat '+(tone||"")+'"><strong>'+n+'</strong><span>'+label+'</span></div>';
      main.innerHTML='<div class="profile-topbar"><a class="btn alt" href="fiche-joueur.html">← Toutes les fiches</a><a class="btn alt" href="progression.html?id='+player.id+'">Progression détaillée</a></div>'+
        '<section class="profile-hero"><div class="profile-avatar large">'+esc(player.name.split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase())+'</div><div class="profile-hero-main"><span class="profile-eyebrow">DOSSIER JOUEUR · '+player.cat+'</span><h1>'+esc(player.name)+'</h1><p>'+esc(player.pos)+' · '+esc(player.team||"Équipe non affectée")+' · N° '+(player.num||"—")+'</p><div class="profile-pills">'+bd(player.status)+'<span class="cat-chip">'+player.cat+'</span>'+(player.licenseNumber?'<span class="profile-pill">Licence '+esc(player.licenseNumber)+'</span>':"")+'</div></div></section>'+
        '<div class="profile-stats">'+stat(player.g,"Buts","green")+stat(player.a,"Passes décisives","blue")+stat(player.m+" min","Temps de jeu","purple")+stat(player.y+" / "+player.r,"Cartons J / R","orange")+stat(matchRows.length,"Matchs avec feuille","teal")+stat(attendanceRows.length,"Présences saisies","green")+'</div>'+
        card("Identité & informations sportives",'<form id="profile-form" class="profile-form">'+field("birthDate","Date de naissance","date")+field("birthPlace","Lieu de naissance")+field("licenseNumber","Numéro de licence")+field("strongFoot","Pied fort")+field("secondaryPos","Poste secondaire")+field("heightCm","Taille (cm)","number")+field("weightKg","Poids (kg)","number")+field("address","Adresse")+field("postalCode","Code postal")+field("city","Ville")+field("parent1Name","Responsable légal 1")+field("parent1Phone","Téléphone responsable 1","tel")+field("parent1Email","E-mail responsable 1","email")+field("parent2Name","Responsable légal 2")+field("parent2Phone","Téléphone responsable 2","tel")+field("parent2Email","E-mail responsable 2","email")+field("emergencyName","Contact d’urgence")+field("emergencyPhone","Téléphone d’urgence","tel")+area("medicalInfo","Informations médicales utiles / allergies")+area("notes","Notes générales sur le joueur")+'<div class="wide"><button class="btn" type="submit">Enregistrer la fiche</button><span id="profile-save-msg" class="note" role="status"></span></div></form>')+
        card("Documents administratifs",'<div class="profile-doc-grid">'+["Licence","Certificat médical","Autorisation parentale","Règlement signé"].map(t=>'<div class="profile-doc '+(docs.includes(t)?"received":"missing")+'"><strong>'+esc(t)+'</strong><span>'+(docs.includes(t)?"Reçu":"Manquant")+'</span></div>').join("")+'</div>'+(files.length?'<div class="profile-record-list">'+files.slice().sort((a,b)=>String(b.added||"").localeCompare(String(a.added||""))).map(file=>'<article class="profile-record compact"><strong>'+esc(file.type||"Document")+'</strong><span>'+esc(file.name||"Fichier joint")+'</span><p>Ajouté le '+fmtDate(String(file.added||"").slice(0,10))+(file.expiry?" · Expiration : "+fmtDate(file.expiry):" · Sans date d’expiration")+'</p></article>').join("")+'</div>':'<p class="note">Aucun fichier joint à ce joueur.</p>')+'<p class="note">'+files.length+' fichier(s) joint(s) · <a href="documents.html">Gérer les pièces administratives</a></p>')+
        (canSeePayments ?         card("Cotisations & paiements",(payments.length?'<div class="profile-record-list">'+payments.map(payment=>'<article class="profile-record compact"><strong>'+esc(payment.type||"Paiement")+' · '+Number(payment.amount||0).toFixed(2).replace(".",",")+' €</strong><span>'+esc(payment.status||"Statut non renseigné")+'</span><p>'+fmtDate(payment.date)+'</p></article>').join("")+'</div>':'<p class="note">Aucun paiement enregistré pour ce joueur.</p>')+'<p class="note"><a href="cotisations.html">Ouvrir le suivi des cotisations et licences</a></p>') : "")+
        card("Évaluations & progression",evaluations.length?'<div class="profile-record-list">'+evaluations.slice(0,8).map(e=>'<article class="profile-record"><strong>'+esc(e.month||"Évaluation")+'</strong><span>'+(e.coach?esc(e.coach):"Évaluation entraîneur")+' · '+(e.trainings||0)+' entraînement(s) · '+(e.matches||0)+' match(s) · '+(e.minutes||0)+' min</span><p>'+esc(e.notes||"Aucun commentaire")+'</p></article>').join("")+'</div><a class="lnk" href="progression.html?id='+player.id+'">Voir le radar et les courbes de progression →</a>':'<p class="note">Aucune évaluation enregistrée. Les bilans apparaîtront ici dès leur saisie.</p>')+
        card("Matchs & statistiques individuelles",matchRows.length?'<div class="profile-record-list">'+matchRows.map(x=>'<article class="profile-record"><strong>'+fmtDate(x.match.date)+' · '+esc(x.match.opp)+'</strong><span>'+x.match.cat+' · '+(x.match.sf===null?"Score non saisi":x.match.sf+" – "+x.match.sa)+'</span><p>'+(x.detail.minutes||0)+' min · '+(x.detail.goals||0)+' but(s) · '+(x.detail.assists||0)+' passe(s)'+(x.detail.starter?" · Titulaire":"")+'</p></article>').join("")+'</div>':'<p class="note">Aucune feuille de match individuelle reliée à ce joueur pour le moment.</p>')+
        card("Présences",attendanceRows.length?'<div class="profile-record-list">'+attendanceRows.sort((a,b)=>b.key.localeCompare(a.key)).slice(0,15).map(x=>'<article class="profile-record compact"><strong>'+esc(x.key.split("|").slice(-1)[0])+'</strong><span class="color-tag '+(x.status==="Présent"?"color-green":x.status==="Absent"?"color-red":"color-orange")+'">'+esc(x.status)+'</span><p>'+esc(x.key.split("|").slice(0,-1).join(" · "))+'</p></article>').join("")+'</div>':'<p class="note">Aucune présence individuelle saisie.</p>')+
        card("Blessures & suivi",injuries.length?'<div class="profile-record-list">'+injuries.map(x=>'<article class="profile-record"><strong>'+esc(x.title||x.name||x.date||"Événement médical")+'</strong><span>'+esc(x.date||x.startDate||"")+' '+esc(x.status||"")+'</span><p>'+esc(x.notes||x.description||"")+'</p></article>').join("")+'</div>':'<p class="note">Aucun élément de suivi enregistré dans ce module.</p>')+
        card("Objectifs individuels",goals.length?'<div class="profile-record-list">'+goals.map(x=>'<article class="profile-record"><strong>'+esc(x.title||x.name||"Objectif")+'</strong><span>'+esc(x.deadline||x.date||"")+'</span><p>'+esc(x.description||x.notes||"")+'</p></article>').join("")+'</div>':'<p class="note">Aucun objectif individuel enregistré.</p>')+
        card("Parcours au club",journey.length?'<div class="profile-timeline">'+journey.map(x=>'<article><time>'+fmtDate(x.date)+'</time><div><strong>'+esc(x.title||"Événement")+'</strong><p>'+esc(x.notes||"")+'</p><small>'+esc(x.category||"")+'</small></div></article>').join("")+'</div>':'<p class="note">Le parcours U6 à U18 s’enrichira automatiquement lors des changements de catégorie et des événements saisis.</p>');
      $("profile-form").addEventListener("submit",e=>{e.preventDefault();const fd=new FormData(e.currentTarget);["birthDate","birthPlace","licenseNumber","strongFoot","secondaryPos","heightCm","weightKg","address","postalCode","city","parent1Name","parent1Phone","parent1Email","parent2Name","parent2Phone","parent2Email","emergencyName","emergencyPhone","medicalInfo","notes"].forEach(k=>{player[k]=String(fd.get(k)||"").trim();});player.heightCm=player.heightCm?Math.max(0,Math.min(250,Number(player.heightCm))):"";player.weightKg=player.weightKg?Math.max(0,Math.min(150,Number(player.weightKg))):"";saveP();$("profile-save-msg").textContent="Fiche enregistrée dans le dossier du joueur.";toast("Fiche joueur mise à jour.");});
    },
    progression() {
      const GROUPS = [
        {title:"Physique",items:["Vitesse","Accélération","Endurance","Force","Détente"]},
        {title:"Technique",items:["Contrôle de balle","Dribble","Passe courte","Passe longue","Tir","Finition","Tacle"]},
        {title:"Tactique",items:["Placement","Vision du jeu","Prise de décision","Jeu collectif"]},
        {title:"Mental",items:["Concentration","Détermination","Discipline"]},
        {title:"Gardien",items:["Réflexes","Prise de balle","Jeu au pied"]}
      ];
      const params=new URLSearchParams(location.search);
      const scopedPlayers=P;let player=params.has("id")?scopedPlayers.find(p=>String(p.id)===String(params.get("id"))):scopedPlayers[0];
      if (!player) { main.className = "player-profile"; main.innerHTML = '<h1>Progression joueurs</h1>'+guide("Commencer le suivi","Ajoute d’abord un joueur dans Catégories pour créer sa fiche de progression.","Aucune donnée de démonstration n’est chargée. Les évaluations seront enregistrées à partir des bilans réels.")+'<p class="note"><a class="btn" href="categories.html">Ajouter un joueur</a></p>'; return; }
      const db=()=>store.get("evaluations",{}), hist=()=>((db()[player.id]||[]).slice().sort((a,b)=>a.month.localeCompare(b.month)));
      const journey=()=>((journeyDb()[player.id]||[]).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)));
      const clamp=n=>Math.max(0,Math.min(99,Math.round(Number(n)||0)));
      const skillList=()=>GROUPS.filter(g=>g.title!=="Gardien"||player.pos==="Gardien").flatMap(g=>g.items);
      const overall=r=>{const a=skillList();return Math.round(a.reduce((s,k)=>s+(Number(r[k])||0),0)/a.length);};
      const color=n=>n>=80?"#16834a":n>=65?"#2FAEE0":n>=50?"#c18a19":"#b94a48";
      main.className="player-profile";
      main.innerHTML=`<style>
        .player-profile{max-width:1120px}.pf-head{background:linear-gradient(130deg,#102b46,#1769a0);color:white;border-radius:22px;padding:22px;margin:16px 0;display:grid;grid-template-columns:104px 1fr auto;gap:18px;align-items:center}
        .pf-rating{width:100px;height:100px;border:3px solid #65d6f1;border-radius:18px;display:grid;place-content:center;text-align:center}.pf-rating strong{font-size:40px;line-height:1}.pf-rating span{font-size:11px}
        .pf-head h1{color:white;margin:0 0 7px;font-size:25px}.pf-head p{margin:4px 0;opacity:.9}.pf-head select{margin:0;max-width:240px}
        .pf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.pf-card{background:white;border:1px solid #e8edf2;border-radius:16px;padding:16px;margin:14px 0}.pf-card h2{margin:0 0 12px;font-size:18px;color:#183d5b}
        .pf-skill{display:grid;grid-template-columns:1fr 42px;gap:8px;align-items:center;margin:10px 0}.pf-skill label{font-size:14px}.pf-skill input[type=range]{display:block;width:100%;margin:5px 0 0;accent-color:#2FAEE0}.pf-skill strong{color:white;text-align:center;border-radius:8px;padding:6px 2px}
        .pf-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}.pf-form label{font-size:13px;color:#52616d}.pf-form input,.pf-form textarea{display:block;width:100%;margin:5px 0 0;padding:10px;border:1px solid #ccd6df;border-radius:9px;font:inherit}.pf-form textarea{min-height:84px;grid-column:1/-1}
        .pf-entry{border:1px solid #e7edf2;border-radius:12px;padding:12px;margin:9px 0;display:flex;justify-content:space-between;gap:12px}.pf-note{font-size:13px;color:#607080}.pf-delta{font-weight:700}
        .pf-stages{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 18px}.pf-stage{padding:6px 9px;border-radius:8px;background:#eef2f5;color:#82909b;font-size:12px;font-weight:700}.pf-stage.done{background:#e2f4ec;color:#16734a}.pf-stage.current{background:#1769a0;color:white;box-shadow:0 0 0 2px #9bdcf1}
        .pf-analytics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.pf-analytics .pf-card{min-width:0}.pf-analytics svg{width:100%;height:auto;max-height:270px;overflow:visible}.pf-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:9px}.pf-kpi{background:#f3f7fa;border:1px solid #e6edf2;border-radius:12px;padding:12px}.pf-kpi span{display:block;color:#607080;font-size:12px}.pf-kpi strong{display:block;font-size:25px;color:#183d5b;margin-top:5px}.pf-bar-row{display:grid;grid-template-columns:minmax(90px,1fr) minmax(70px,2fr) 42px;gap:9px;align-items:center;margin:12px 0;font-size:13px}.pf-bar{height:9px;border-radius:99px;background:#edf1f4;overflow:hidden}.pf-bar i{display:block;height:100%;border-radius:99px}.pf-bar-row strong{text-align:right;color:#183d5b}
        @media(max-width:680px){.pf-analytics{grid-template-columns:1fr}.pf-bar-row{grid-template-columns:minmax(82px,1fr) minmax(55px,1.4fr) 38px;gap:6px;font-size:12px}.pf-kpi{padding:9px}.pf-kpi strong{font-size:21px}}
        .pf-coach{border-color:#dbe8f0;background:linear-gradient(145deg,#fff,#f7fbfe)}.pf-coach-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.pf-coach-head h2{margin-bottom:5px}.pf-coach-count{white-space:nowrap;background:#e8f4fa;color:#1769a0;border-radius:99px;padding:7px 10px;font-size:12px;font-weight:700}.pf-coach-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:9px;margin-top:12px}.pf-coach-item{border:1px solid #e2eaf0;border-left:4px solid #2faee0;border-radius:11px;padding:11px;background:white}.pf-coach-item.warning{border-left-color:#c18a19}.pf-coach-item.good{border-left-color:#16834a}.pf-coach-item strong{font-size:13px;color:#183d5b}.pf-coach-item p{font-size:12px;line-height:1.5;color:#607080;margin:6px 0 0}
        .pf-season-row{display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:10px 0;border-bottom:1px solid #edf1f4;font-size:12px}.pf-season-row> b{grid-column:1/-1;color:#1769a0}.pf-season-row span{color:#657789}.pf-season-row strong{color:#183d5b}.pf-compare-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:9px;margin:12px 0}.pf-compare-kpi>div{background:#f3f7fa;border-radius:11px;padding:12px}.pf-compare-kpi span{display:block;color:#607080;font-size:11px}.pf-compare-kpi strong{display:block;color:#183d5b;font-size:22px;margin-top:5px}.positive{color:#16834a!important}.negative{color:#bd4552!important}.pf-period-line{display:grid;grid-template-columns:1fr auto auto;gap:10px;padding:8px 0;border-bottom:1px solid #edf1f4;font-size:13px}.pf-goal{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:11px 0;border-bottom:1px solid #edf1f4}.pf-goal input[type=range]{grid-column:1/-1;width:100%;accent-color:#2faee0}.pf-goal button{justify-self:end}.pf-entry-list{max-height:300px;overflow:auto}@media(max-width:600px){.pf-head{grid-template-columns:78px 1fr;padding:14px;gap:10px}.pf-rating{width:76px;height:76px}.pf-rating strong{font-size:30px}.pf-head select{grid-column:1/-1;max-width:none}.pf-head h1{font-size:20px}}
      </style><div class="bar"><a class="btn alt" href="categories.html">← Retour aux joueurs</a><label>Joueur <select id="pf-player"></select></label></div>${guide("Suivre la progression","Sélectionne un joueur, renseigne son bilan du mois puis attribue ses notes de compétences de 0 à 99.","Les notes sont évaluées par l’entraîneur : elles ne progressent pas automatiquement.")}<div id="pf-view"></div>`;
      $("pf-player").innerHTML=P.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<option value="${p.id}" ${p.id===player.id?"selected":""}>${esc(p.name)} · ${p.cat}</option>`).join("");
      $("pf-player").addEventListener("change",()=>{player=P.find(p=>String(p.id)===String($("pf-player").value))||P[0];history.replaceState(null,"","progression.html?id="+player.id);draw();});
      function draw(){
        if(!player){$("pf-view").innerHTML='<p class="note">Ajoute d’abord un joueur dans Catégories.</p>';return;}
        const h=hist(),cur=h[h.length-1],prev=h[h.length-2],rating=cur?.ratings||{},score=cur?overall(rating):"—",delta=cur&&prev?overall(rating)-overall(prev.ratings):null;
        const skills=GROUPS.filter(g=>g.title!=="Gardien"||player.pos==="Gardien").map(g=>`<section class="pf-card"><h2>${g.title}</h2>${g.items.map(k=>{const n=cur?clamp(rating[k]):0;return `<div class="pf-skill"><div><label>${k}</label><input type="range" min="0" max="99" value="${n}" disabled></div><strong style="background:${color(n)}">${cur?n:"—"}</strong></div>`;}).join("")}</section>`).join("");
        const entries=h.slice().reverse().map(e=>`<div class="pf-entry"><div><strong>${esc(e.month)}</strong><p class="pf-note">${esc(e.coach||"Évaluation entraîneur")} · ${e.trainings||0} entraînement(s) · ${e.matches||0} match(s) · ${e.minutes||0} min</p><p class="pf-note">${esc(e.notes||"Aucun commentaire")}</p></div><strong style="font-size:25px;color:${color(overall(e.ratings))}">${overall(e.ratings)}/99</strong></div>`).join("");
        const path=journey(), visited=new Set(path.map(e=>e.category).filter(Boolean)); visited.add(player.cat);
        const groupStats=GROUPS.filter(g=>g.title!=="Gardien"||player.pos==="Gardien").map(g=>({name:g.title,avg:cur?Math.round(g.items.reduce((a,k)=>a+(Number(rating[k])||0),0)/g.items.length):0}));
        const polar=(idx,r)=>{const a=(-Math.PI/2)+(Math.PI*2*idx/groupStats.length);return [150+Math.cos(a)*r,128+Math.sin(a)*r];};
        const radarGrid=[20,40,60,80,100].map(v=>'<polygon points="'+groupStats.map((g,i)=>polar(i,Math.min(v,100)*.86).join(",")).join(" ")+'" fill="none" stroke="#dce5ec" stroke-width="1"/>').join("");
        const radarShape=groupStats.length>=3?'<polygon points="'+groupStats.map((g,i)=>polar(i,g.avg*.86).join(",")).join(" ")+'" fill="#2FAEE0" fill-opacity=".22" stroke="#1687bd" stroke-width="2.5"/>'+groupStats.map((g,i)=>{const p=polar(i,g.avg*.86);return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="#1769a0"/>';}).join(""):"";
        const radarLabels=groupStats.map((g,i)=>{const p=polar(i,105);return '<text x="'+p[0]+'" y="'+(p[1]+4)+'" text-anchor="middle" font-size="11" fill="#536777">'+esc(g.name)+'</text>';}).join("");
        const radarSvg='<svg viewBox="0 0 300 260" role="img" aria-label="Radar des moyennes par famille de compétences">'+radarGrid+radarShape+radarLabels+'</svg>';
        const trend=h.slice(-12), points=trend.map((e,i)=>({x:36+(trend.length<2?264:i*264/(trend.length-1)),y:174-overall(e.ratings)*1.35,v:overall(e.ratings),month:e.month}));
        const line=points.map(p=>p.x+','+p.y).join(" ");
        const trendSvg='<svg viewBox="0 0 340 210" role="img" aria-label="Évolution de la note globale sur les douze dernières évaluations"><line x1="30" y1="39" x2="310" y2="39" stroke="#e4ebf0"/><line x1="30" y1="106" x2="310" y2="106" stroke="#e4ebf0"/><line x1="30" y1="174" x2="310" y2="174" stroke="#e4ebf0"/><text x="4" y="43" font-size="10" fill="#72818d">99</text><text x="4" y="110" font-size="10" fill="#72818d">50</text><text x="12" y="178" font-size="10" fill="#72818d">0</text>'+(points.length>1?'<polyline points="'+line+'" fill="none" stroke="#1687bd" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>':"")+points.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="#1769a0"><title>'+esc(p.month)+': '+p.v+'/99</title></circle>').join("")+(points.length?'<text x="36" y="198" font-size="10" fill="#72818d">'+esc(points[0].month)+'</text><text x="310" y="198" text-anchor="end" font-size="10" fill="#72818d">'+esc(points[points.length-1].month)+'</text>':"")+'</svg>';
        const seasonOf=month=>{const y=Number(month.slice(0,4)),m=Number(month.slice(5,7));return m>=7?y+"-"+(y+1):(y-1)+"-"+y;};
        const average=(arr,fn)=>arr.length?Math.round(arr.reduce((a,x)=>a+fn(x),0)/arr.length):null;
        const familyScore=(entry,group)=>average(group.items.map(k=>Number((entry.ratings||{})[k])||0),x=>x);
        const seasonRows=Object.entries(h.reduce((o,e)=>{const k=seasonOf(e.month);(o[k]=o[k]||[]).push(e);return o;},{})).sort((a,b)=>a[0].localeCompare(b[0]));
        const seasonHtml=seasonRows.length?seasonRows.map(([season,items])=>{const p=average(items,e=>familyScore(e,GROUPS[0])||0),t=average(items,e=>familyScore(e,GROUPS[1])||0),g=average(items,e=>overall(e.ratings));return '<div class="pf-season-row"><b>'+esc(season)+'</b><span>Physique <strong>'+(p===null?'—':p+'/99')+'</strong></span><span>Technique <strong>'+(t===null?'—':t+'/99')+'</strong></span><span>Global <strong>'+(g===null?'—':g+'/99')+'</strong></span><small>'+items.length+' bilan(s)</small></div>';}).join(""):'<p class="pf-note">Les saisons apparaîtront après plusieurs évaluations.</p>';
        const categoryPlayers=P.filter(p=>p.cat===player.cat&&p.pos===player.pos).map(p=>({p,entry:(db()[p.id]||[]).slice().sort((a,b)=>a.month.localeCompare(b.month)).slice(-1)[0]})).filter(x=>x.entry);
        const categoryAvg=average(categoryPlayers,x=>overall(x.entry.ratings));
        const categoryGroups=GROUPS.filter(g=>g.title!=="Gardien"||player.pos==="Gardien").map(g=>({name:g.title,player:cur?familyScore(cur,g):null,avg:average(categoryPlayers.map(x=>familyScore(x.entry,g)).filter(x=>x!==null),x=>x)}));
        const categoryHtml=cur&&categoryAvg!==null?'<div class="pf-compare-kpi"><div><span>Joueur</span><strong>'+overall(cur.ratings)+'/99</strong></div><div><span>Moyenne '+esc(player.cat)+'</span><strong>'+categoryAvg+'/99</strong></div><div><span>Écart</span><strong class="'+(overall(cur.ratings)>=categoryAvg?'positive':'negative')+'">'+(overall(cur.ratings)>categoryAvg?'+':'')+(overall(cur.ratings)-categoryAvg)+'</strong></div></div>'+categoryGroups.map(g=>'<div class="pf-bar-row"><span>'+esc(g.name)+'</span><div class="pf-bar"><i style="width:'+Math.max(0,Math.min(100,g.player||0))+'%;background:'+color(g.player||0)+'"></i></div><strong>'+(g.player===null?'—':g.player)+'</strong><small>Cat. '+(g.avg===null?'—':g.avg)+'</small></div>').join("")+'<p class="pf-note">'+categoryPlayers.length+' joueur(s) de la catégorie avec une évaluation. Moyenne des joueurs de même catégorie et de même poste, sur leur dernière évaluation disponible.</p>':'<p class="pf-note">Il faut au moins une évaluation pour ce joueur et des évaluations dans sa catégorie.</p>';
        const md=store.get("matchDetails",{}), matchRows=Object.entries(md).map(([id,d])=>({match:M.find(m=>String(m.id)===String(id)),detail:d,record:(d.players||[]).find(x=>String(x.playerId)===String(player.id))})).filter(x=>x.match&&x.record);
        const appearances=matchRows.filter(x=>x.record.role==="Titulaire"||x.record.role==="Remplaçant"), starts=appearances.filter(x=>x.record.role==="Titulaire").length, subs=appearances.filter(x=>x.record.role==="Remplaçant").length, minutes=appearances.reduce((a,x)=>a+(Number(x.record.minutes)||0),0);
        const attendance=store.get("attendance",{}), attendanceRows=Object.entries(attendance).filter(([key,val])=>{const parts=key.split("|");return (parts[0]==="Entraînement"||parts[0]==="Match")&&val&&Object.prototype.hasOwnProperty.call(val,String(player.id));});
        const trainRows=attendanceRows.filter(([key])=>key.startsWith("Entraînement|")), matchAttendanceRows=attendanceRows.filter(([key])=>key.startsWith("Match|"));
        const attended=rows=>rows.filter(([,v])=>v[String(player.id)]==="Présent"||v[String(player.id)]==="En retard").length;
        const pctRate=(a,b)=>b?Math.round(a/b*100):null;
        const trainingRate=pctRate(attended(trainRows),trainRows.length), matchRate=pctRate(attended(matchAttendanceRows),matchAttendanceRows.length);
        const positionStats=Object.entries(h.reduce((o,e)=>{const pos=e.position||player.pos;(o[pos]=o[pos]||[]).push(e);return o;},{})).map(([pos,items])=>({pos,score:average(items,e=>overall(e.ratings)),count:items.length})).sort((a,b)=>a.pos.localeCompare(b.pos));
        const injuriesDb=store.get("playerInjuries",{}), injuries=Array.isArray(injuriesDb[player.id])?injuriesDb[player.id]:[];
        const goalsDb=store.get("playerGoals",{}), goals=Array.isArray(goalsDb[player.id])?goalsDb[player.id]:[];
        const periodOptions=h.map(e=>'<option value="'+esc(e.month)+'">'+esc(e.month)+'</option>').join("");
        const coachingAlerts=[];
        if(!h.length) coachingAlerts.push({level:"info",title:"Démarrer le suivi",body:"Enregistre une première évaluation pour établir le niveau de référence du joueur."});
        if(trainingRate!==null&&trainingRate<75) coachingAlerts.push({level:"warning",title:"Assiduité à surveiller",body:"Présence aux entraînements : "+trainingRate+" %. Échange avec le joueur et sa famille pour comprendre les absences."});
        if(matchRate!==null&&matchRate<75) coachingAlerts.push({level:"warning",title:"Présence aux matchs",body:"Présence aux matchs : "+matchRate+" %. Vérifie les disponibilités et les convocations."});
        const recentScores=h.slice(-3).map(e=>overall(e.ratings));
        if(recentScores.length>=3&&recentScores[2]<recentScores[1]&&recentScores[1]<recentScores[0]) coachingAlerts.push({level:"warning",title:"Baisse sur les dernières évaluations",body:"La note globale recule sur trois bilans consécutifs. Prévois un échange et adapte la charge de travail."});
        else if(recentScores.length>=3&&recentScores[2]===recentScores[1]&&recentScores[1]===recentScores[0]) coachingAlerts.push({level:"info",title:"Progression stable",body:"La note globale est stable sur trois bilans. Fixe un objectif précis pour relancer la progression."});
        const weakest=categoryGroups.filter(g=>g.player!==null).sort((a,b)=>a.player-b.player)[0];
        if(weakest&&weakest.player<55) coachingAlerts.push({level:"info",title:"Axe de progression prioritaire",body:weakest.name+" affiche "+weakest.player+"/99. Prévois des exercices ciblés et réévalue dans quelques semaines."});
        const activeInjuries=injuries.filter(x=>!x.end||/cours/i.test(x.status||""));
        if(activeInjuries.length) coachingAlerts.push({level:"warning",title:"Indisponibilité en cours",body:activeInjuries.length+" indisponibilité(s) signalée(s). Confirme la disponibilité avant toute reprise sportive."});
        const overdueGoals=goals.filter(x=>x.due&&x.due<today()&&Number(x.progress)<100);
        if(overdueGoals.length) coachingAlerts.push({level:"warning",title:"Objectifs à réviser",body:overdueGoals.length+" objectif(s) ont dépassé leur échéance sans être terminés. Fais le point avec le joueur."});
        if(!coachingAlerts.length) coachingAlerts.push({level:"good",title:"Suivi sans alerte",body:"Aucun signal de vigilance détecté dans les données saisies. Continue les évaluations régulières."});
        const coachingHtml='<section class="pf-card pf-coach"><div class="pf-coach-head"><div><h2>Synthèse entraîneur</h2><p class="pf-note">Repères automatiques calculés à partir des évaluations et suivis enregistrés. Ils aident à préparer le prochain échange, sans remplacer le jugement du staff.</p></div><span class="pf-coach-count">'+coachingAlerts.length+' repère(s)</span></div><div class="pf-coach-grid">'+coachingAlerts.map(x=>'<article class="pf-coach-item '+x.level+'"><strong>'+esc(x.title)+'</strong><p>'+esc(x.body)+'</p></article>').join("")+'</div></section>';
        const minuteEntries=appearances.slice().sort((a,b)=>(b.match.date||"").localeCompare(a.match.date||""));
        const missingMinutes=appearances.filter(x=>x.record.minutes==null).length;
        const recordedMinuteEntries=appearances.filter(x=>x.record.minutes!=null);
        const averageMinutes=recordedMinuteEntries.length?Math.round(minutes/recordedMinuteEntries.length):0;
        const matchLogHtml=minuteEntries.length?'<div class="pf-entry-list" style="margin-top:12px">'+minuteEntries.map(x=>'<div class="pf-entry"><div><strong>'+esc(x.match.date||"Date non renseignée")+' · '+esc(x.match.opp||"Adversaire")+'</strong><p class="pf-note">'+esc(x.match.comp||"Match")+' · '+esc(x.match.team||"Équipe")+' · '+esc(x.record.role||"Rôle non renseigné")+'</p></div><strong style="white-space:nowrap;color:#1769a0">'+(x.record.minutes==null?'—':Number(x.record.minutes)+' min')+'</strong></div>').join("")+'</div>':'<p class="pf-note">Aucune feuille de match individuelle enregistrée.</p>';
        const trackingHtml='<div class="pf-analytics"><section class="pf-card"><h2>Évolution par saison</h2><p class="pf-note">Moyennes des évaluations enregistrées, saison sportive juillet–juin.</p>'+seasonHtml+'</section><section class="pf-card"><h2>Comparaison à la catégorie</h2><p class="pf-note">Repère le niveau du joueur par rapport aux évaluations disponibles de sa catégorie.</p>'+categoryHtml+'</section></div>'+
        '<section class="pf-card"><h2>Temps de jeu et titularisations</h2><div class="pf-kpis">'+[['Matchs avec feuille',appearances.length],['Titularisations',starts],['Entrées remplaçant',subs],['Minutes détaillées',minutes],['Moyenne / match',averageMinutes+' min']].map(x=>'<div class="pf-kpi"><span>'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join("")+'</div><p class="pf-note">Données issues des feuilles de match enregistrées. '+missingMinutes+' apparition(s) sans minutes saisies : elles sont exclues du calcul des minutes cumulées mais restent comptées dans les matchs avec feuille.</p><h3 style="margin:16px 0 6px">Historique des participations</h3>'+matchLogHtml+'</section>'+
        '<section class="pf-card"><h2>Assiduité</h2><div class="pf-kpis">'+[['Entraînements',trainingRate===null?'—':trainingRate+'%'],['Matchs',matchRate===null?'—':matchRate+'%'],['Appels entraînement',trainRows.length],['Appels match',matchAttendanceRows.length]].map(x=>'<div class="pf-kpi"><span>'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join("")+'</div><p class="pf-note">Présent et en retard comptent comme présence. Les feuilles d’appel manquantes ne sont pas comptabilisées.</p></section>'+
        '<section class="pf-card"><h2>Progression par poste</h2><p class="pf-note">Comparaison des notes globales selon le poste indiqué au moment de l’évaluation. Les anciens bilans sans poste enregistré utilisent le poste actuel.</p>'+(positionStats.length?positionStats.map(x=>'<div class="pf-bar-row"><span>'+esc(x.pos)+'</span><div class="pf-bar"><i style="width:'+(x.score||0)+'%;background:'+color(x.score||0)+'"></i></div><strong>'+x.score+'/99</strong><small>'+x.count+' bilan(s)</small></div>').join(""):'<p class="pf-note">Aucune donnée de poste.</p>')+'</section>'+
        '<section class="pf-card"><h2>Historique des blessures et indisponibilités</h2><p class="pf-note">Suivi administratif saisi par le club. Ne remplace pas un avis médical.</p><div class="pf-entry-list">'+(injuries.length?injuries.slice().sort((a,b)=>b.start.localeCompare(a.start)).map(x=>'<div class="pf-entry"><div><strong>'+esc(x.type)+'</strong><p class="pf-note">'+esc(x.start)+' → '+esc(x.end||'En cours')+' · '+esc(x.status||'Indisponible')+'</p><p class="pf-note">'+esc(x.notes||'')+'</p></div><button type="button" class="lnk del" data-injury-delete="'+esc(x.id)+'">Supprimer</button></div>').join(""):'<p class="pf-note">Aucun épisode enregistré.</p>')+'</div><form id="pf-injury-form" class="pf-form"><label>Type / motif<input name="type" maxlength="80" placeholder="Ex. indisponibilité, blessure déclarée" required></label><label>Début<input type="date" name="start" value="'+today()+'" required></label><label>Fin / reprise prévue<input type="date" name="end"></label><label>Statut<select name="status"><option>En cours</option><option>Reprise</option><option>Terminé</option></select></label><label style="grid-column:1/-1">Notes<textarea name="notes" maxlength="800" placeholder="Informations de suivi utiles, sans diagnostic médical…"></textarea></label><button class="btn" type="submit">Ajouter une indisponibilité</button></form></section>'+
        '<section class="pf-card"><h2>Objectifs individuels</h2><p class="pf-note">Définis un objectif, une échéance et un taux de réalisation actualisable. '+(goals.length?'Taux moyen actuel : '+average(goals,x=>int(x.progress,100))+'%.':'')+'</p>'+(goals.length?goals.map(x=>'<div class="pf-goal"><div><strong>'+esc(x.title)+'</strong><p class="pf-note">Échéance : '+esc(x.due||'Non définie')+'</p></div><strong>'+int(x.progress,100)+'%</strong><input type="range" min="0" max="100" value="'+int(x.progress,100)+'" data-goal-progress="'+esc(x.id)+'" aria-label="Progression de '+esc(x.title)+'"><button type="button" class="lnk del" data-goal-delete="'+esc(x.id)+'">Supprimer</button></div>').join(""):'<p class="pf-note">Aucun objectif individuel.</p>')+'<form id="pf-goal-form" class="pf-form"><label>Objectif<input name="title" maxlength="120" placeholder="Ex. améliorer la passe longue" required></label><label>Échéance<input name="due" type="date"></label><label>Progression initiale (%)<input name="progress" type="number" min="0" max="100" value="0"></label><button class="btn" type="submit">Ajouter l’objectif</button></form></section>'+
        '<section class="pf-card"><h2>Comparer deux périodes</h2><p class="pf-note">Choisis deux évaluations pour visualiser l’évolution des notes.</p><div class="pf-form"><label>Période de départ<select id="pf-period-a">'+periodOptions+'</select></label><label>Période de comparaison<select id="pf-period-b">'+periodOptions+'</select></label></div><div id="pf-period-result" class="pf-compare-kpi"></div></section>'+
        '<section class="pf-card"><h2>Rapport annuel</h2><p class="pf-note">Génère un document imprimable avec bilan sportif, présence, temps de jeu, objectifs et historique. Dans la fenêtre d’impression, choisis « Enregistrer au format PDF ».</p><button type="button" class="btn" id="pf-pdf">Exporter le rapport annuel PDF</button></section>';
        const bestSkills=cur?skillList().map(k=>({name:k,value:clamp(rating[k])})).sort((a,b)=>b.value-a.value):[];
        const kpis=[["Buts cumulés",player.g||0],["Passes décisives",player.a||0],["Minutes cumulées",player.m||0],["Cartons jaunes",player.y||0],["Cartons rouges",player.r||0],["Évaluations",h.length]];
        const analytics='<section class="pf-card"><h2>Tableau de bord individuel</h2><p class="pf-note">Synthèse calculée à partir des évaluations et statistiques enregistrées. Les données absentes ne sont pas estimées.</p><div class="pf-kpis">'+kpis.map(x=>'<div class="pf-kpi"><span>'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join("")+'</div></section><div class="pf-analytics"><section class="pf-card"><h2>Profil par familles</h2><p class="pf-note">Moyenne des compétences de la dernière évaluation.</p>'+radarSvg+'</section><section class="pf-card"><h2>Évolution du niveau global</h2><p class="pf-note">Jusqu’aux 12 dernières évaluations mensuelles.</p>'+trendSvg+'</section></div><section class="pf-card"><h2>Équilibre des qualités</h2>'+groupStats.map(g=>'<div class="pf-bar-row"><span>'+esc(g.name)+'</span><div class="pf-bar"><i style="width:'+g.avg+'%;background:'+color(g.avg)+'"></i></div><strong>'+(cur?g.avg+'/99':"—")+'</strong></div>').join("")+'</section><div class="pf-analytics"><section class="pf-card"><h2>Points forts</h2>'+(bestSkills.length?bestSkills.slice(0,5).map(x=>'<div class="pf-bar-row"><span>'+esc(x.name)+'</span><div class="pf-bar"><i style="width:'+x.value+'%;background:'+color(x.value)+'"></i></div><strong>'+x.value+'</strong></div>').join(""):'<p class="pf-note">Enregistre une évaluation pour afficher les points forts.</p>')+'</section><section class="pf-card"><h2>Axes prioritaires</h2>'+(bestSkills.length?bestSkills.slice(-5).reverse().map(x=>'<div class="pf-bar-row"><span>'+esc(x.name)+'</span><div class="pf-bar"><i style="width:'+x.value+'%;background:'+color(x.value)+'"></i></div><strong>'+x.value+'</strong></div>').join(""):'<p class="pf-note">Enregistre une évaluation pour afficher les axes de travail.</p>')+'</section></div>';

        const pathHtml=path.slice().reverse().map(e=>'<div class="pf-entry"><div><strong>'+esc(e.title||"Événement du parcours")+'</strong><p class="pf-note">'+new Date(e.date+"T12:00:00").toLocaleDateString("fr-FR")+' · '+esc(e.category||"Club")+' · '+esc(e.type||"Événement")+'</p><p class="pf-note">'+esc(e.notes||"")+'</p></div><button type="button" class="lnk del" data-journey-delete="'+esc(e.id)+'">Supprimer</button></div>').join("");
        const pathTrack=CATS.map(c=>'<span class="pf-stage'+(visited.has(c)?" done":"")+(c===player.cat?" current":"")+'">'+c+'</span>').join("");
        $("pf-view").innerHTML=`<div class="pf-head"><div class="pf-rating"><strong>${score}</strong><span>GLOBAL / 99</span></div><div><h1>${esc(player.name)}</h1><p>${esc(player.pos)} · ${player.cat} · ${esc(player.team||"À affecter")} · N° ${player.num||"—"}</p><p>${player.status} · ${cur?"Évaluation : "+esc(cur.month):"Pas encore évalué"}</p>${delta===null?"":`<p class="pf-delta">${delta>0?"▲ +":delta<0?"▼ ":"="}${delta} depuis le mois précédent</p>`}</div><div><p>Évaluations</p><strong style="font-size:28px">${h.length}</strong></div></div>
        <section class="pf-card" id="pf-journey"><h2>Parcours du joueur · U6 à U18</h2><p class="pf-note">Garde la trace de toutes les catégories traversées, des saisons, des bilans et des événements importants. Les changements de catégorie sont ajoutés automatiquement quand tu modifies la fiche.</p><div class="pf-stages">${pathTrack}</div><div id="pf-journey-list">${pathHtml||'<p class="note">Aucun historique pour le moment. Ajoute les anciennes catégories pour reconstituer son parcours depuis son arrivée au club.</p>'}</div><form id="pf-journey-form" class="pf-form"><label>Date<input type="date" name="date" value="${today()}" required></label><label>Catégorie<input name="category" list="pf-categories" value="${esc(player.cat)}" required></label><datalist id="pf-categories">${CATS.map(c=>'<option value="'+c+'">').join("")}</datalist><label>Type<select name="type"><option value="category">Passage de catégorie</option><option value="season">Bilan de saison</option><option value="award">Distinction</option><option value="return">Retour au club</option><option value="departure">Départ du club</option><option value="other">Autre événement</option></select></label><label>Titre<input name="title" maxlength="100" placeholder="Ex. Première saison U10"></label><label style="grid-column:1/-1">Notes<textarea name="notes" maxlength="1000" placeholder="Progression, faits marquants, objectifs, observations…"></textarea></label><button class="btn" type="submit">Ajouter à son parcours</button></form></section>
        ${analytics}
        ${coachingHtml}
        ${trackingHtml}
        <h2>Carte des compétences</h2><p class="pf-note">Notes de 0 à 99 attribuées par l’entraîneur. La note globale est la moyenne des compétences renseignées.</p><div class="pf-grid">${skills}</div>
        <section class="pf-card"><h2>Évaluation mensuelle</h2><p class="pf-note">Les statistiques servent de contexte ; les notes restent l’appréciation de l’entraîneur.</p><form id="pf-form"><div class="pf-form">
        <label>Mois<input type="month" name="month" value="${new Date().toISOString().slice(0,7)}" required></label><label>Poste évalué<select name="position">${opts(POS,player.pos)}</select></label><label>Entraîneur<select name="coachId"><option value="">— Non attribué —</option></select></label>
        <label>Entraînements suivis<input type="number" name="trainings" min="0" max="99" value="0"></label><label>Matchs joués<input type="number" name="matches" min="0" max="99" value="0"></label>
        <label>Minutes jouées<input type="number" name="minutes" min="0" max="9999" value="0"></label><label>Buts<input type="number" name="goals" min="0" max="999" value="0"></label>
        <label>Passes décisives<input type="number" name="assists" min="0" max="999" value="0"></label><label>Présences entraînement (%)<input type="number" name="attendance" min="0" max="100" value="0"></label>
        <label style="grid-column:1/-1">Commentaires et axes de travail<textarea name="notes" maxlength="1200" placeholder="Progrès observés, points à travailler, attitude, régularité…"></textarea></label></div>
        <h2 style="margin-top:20px">Notes individuelles (0 à 99)</h2><div class="pf-grid">${GROUPS.filter(g=>g.title!=="Gardien"||player.pos==="Gardien").map(g=>`<section class="pf-card"><h2>${g.title}</h2>${g.items.map(k=>`<label class="pf-skill"><span>${k}<input type="number" name="skill:${esc(k)}" min="0" max="99" value="${cur?clamp(rating[k]):50}" required></span><strong data-grade="${esc(k)}" style="background:#2FAEE0">${cur?clamp(rating[k]):50}</strong></label>`).join("")}</section>`).join("")}</div><button class="btn" type="submit">Enregistrer l’évaluation du mois</button></form></section>
        <section class="pf-card"><h2>Historique de progression</h2>${entries||'<p class="note">Aucune évaluation enregistrée. Crée la première ci-dessus.</p>'}</section>`;
        $("pf-journey-form").addEventListener("submit",e=>{e.preventDefault();const fd=new FormData(e.currentTarget),category=sp(fd.get("category")).toUpperCase(),type=String(fd.get("type")||"other"),date=String(fd.get("date")||"");if(!validDate(date)||!CATS.includes(category)){toast("Vérifie la date et choisis une catégorie entre U6 et U18.");return;}const title=sp(fd.get("title"))||(type==="category"?"Passage en "+category:type==="season"?"Bilan de saison":type==="award"?"Distinction":type==="return"?"Retour au club":type==="departure"?"Départ du club":"Événement du parcours");recordJourneyEvent(player.id,{date,category,type,title,notes:fd.get("notes")});toast("Événement ajouté au parcours.");draw();});
        $("pf-journey-list").addEventListener("click",e=>{const b=e.target.closest("[data-journey-delete]");if(!b)return;if(!confirm("Supprimer cet événement du parcours ?"))return;const all=journeyDb();all[player.id]=(all[player.id]||[]).filter(x=>x.id!==b.dataset.journeyDelete);store.set("playerJourney",all);draw();});
        $("pf-form").querySelectorAll('input[name^="skill:"]').forEach(input=>input.addEventListener("input",()=>{const out=$("pf-form").querySelector('[data-grade="'+CSS.escape(input.name.slice(6))+'"]');if(out)out.textContent=clamp(input.value);}));
        const updatePeriod=()=>{const a=h.find(x=>x.month===$("pf-period-a").value),b=h.find(x=>x.month===$("pf-period-b").value),host=$("pf-period-result");if(!host)return;if(!a||!b){host.innerHTML='<p class="pf-note">Choisis deux évaluations.</p>';return;}const av=overall(a.ratings),bv=overall(b.ratings),diff=bv-av;host.innerHTML='<div><span>'+esc(a.month)+'</span><strong>'+av+'/99</strong></div><div><span>'+esc(b.month)+'</span><strong>'+bv+'/99</strong></div><div><span>Évolution</span><strong class="'+(diff>=0?'positive':'negative')+'">'+(diff>0?'+':'')+diff+'</strong></div>'+GROUPS.filter(g=>g.title!=="Gardien"||player.pos==="Gardien").map(g=>{const x=familyScore(a,g),y=familyScore(b,g),d=y-x;return '<div class="pf-period-line"><span>'+esc(g.title)+'</span><b>'+x+' → '+y+'</b><strong class="'+(d>=0?'positive':'negative')+'">'+(d>0?'+':'')+d+'</strong></div>';}).join("");};
        if(h.length){$("pf-period-a").value=h[0].month;$("pf-period-b").value=h[h.length-1].month;}$("pf-period-a").addEventListener("change",updatePeriod);$("pf-period-b").addEventListener("change",updatePeriod);updatePeriod();
        $("pf-injury-form").addEventListener("submit",e=>{e.preventDefault();const fd=new FormData(e.currentTarget),start=String(fd.get("start")||""),end=String(fd.get("end")||"");if(!validDate(start)||(end&&!validDate(end))||(end&&end<start)){toast("Vérifie les dates de l’indisponibilité.");return;}const all=store.get("playerInjuries",{});all[player.id]=Array.isArray(all[player.id])?all[player.id]:[];all[player.id].push({id:"inj-"+Date.now(),type:sp(fd.get("type")).slice(0,80),start,end,status:sp(fd.get("status")),notes:sp(fd.get("notes")).slice(0,800)});store.set("playerInjuries",all);toast("Indisponibilité enregistrée.");draw();});
        $("pf-view").querySelectorAll("[data-injury-delete]").forEach(b=>b.addEventListener("click",()=>{if(!confirm("Supprimer cet épisode ?"))return;const all=store.get("playerInjuries",{});all[player.id]=(all[player.id]||[]).filter(x=>x.id!==b.dataset.injuryDelete);store.set("playerInjuries",all);draw();}));
        $("pf-goal-form").addEventListener("submit",e=>{e.preventDefault();const fd=new FormData(e.currentTarget),due=String(fd.get("due")||"");if(due&&!validDate(due)){toast("Date d’échéance invalide.");return;}const all=store.get("playerGoals",{});all[player.id]=Array.isArray(all[player.id])?all[player.id]:[];all[player.id].push({id:"goal-"+Date.now(),title:sp(fd.get("title")).slice(0,120),due,progress:int(fd.get("progress"),100)});store.set("playerGoals",all);toast("Objectif ajouté.");draw();});
        $("pf-view").querySelectorAll("[data-goal-progress]").forEach(input=>input.addEventListener("change",()=>{const all=store.get("playerGoals",{});const item=(all[player.id]||[]).find(x=>x.id===input.dataset.goalProgress);if(item){item.progress=int(input.value,100);store.set("playerGoals",all);draw();}}));
        $("pf-view").querySelectorAll("[data-goal-delete]").forEach(b=>b.addEventListener("click",()=>{if(!confirm("Supprimer cet objectif ?"))return;const all=store.get("playerGoals",{});all[player.id]=(all[player.id]||[]).filter(x=>x.id!==b.dataset.goalDelete);store.set("playerGoals",all);draw();}));
        $("pf-pdf").addEventListener("click",()=>{const w=window.open("","_blank");if(!w){toast("Autorise les fenêtres surgissantes pour exporter le PDF.");return;}const report='<h1>Bilan annuel — '+esc(player.name)+'</h1><p>'+esc(player.cat)+' · '+esc(player.pos)+' · '+esc(club)+' · '+new Date().toLocaleDateString("fr-FR")+'</p><h2>Évaluations et progression</h2><table><tr><th>Période</th><th>Note globale</th><th>Poste</th><th>Entraînements</th><th>Matchs</th><th>Minutes</th></tr>'+h.map(x=>'<tr><td>'+esc(x.month)+'</td><td>'+overall(x.ratings)+'/99</td><td>'+esc(x.position||player.pos)+'</td><td>'+int(x.trainings,99)+'</td><td>'+int(x.matches,99)+'</td><td>'+int(x.minutes,9999)+'</td></tr>').join("")+'</table><h2>Progression physique et technique par saison</h2><table><tr><th>Saison</th><th>Physique /99</th><th>Technique /99</th><th>Global /99</th></tr>'+seasonRows.map(([season,items])=>'<tr><td>'+esc(season)+'</td><td>'+average(items,e=>familyScore(e,GROUPS[0])||0)+'/99</td><td>'+average(items,e=>familyScore(e,GROUPS[1])||0)+'/99</td><td>'+average(items,e=>overall(e.ratings))+'/99</td></tr>').join('')+'</table><h2>Temps de jeu</h2><p>'+appearances.length+' apparitions · '+starts+' titularisations · '+subs+' entrées · '+minutes+' minutes détaillées</p><h2>Assiduité</h2><p>Entraînements : '+(trainingRate===null?'non renseigné':trainingRate+'%')+' · Matchs : '+(matchRate===null?'non renseigné':matchRate+'%')+'</p><h2>Objectifs</h2><ul>'+goals.map(x=>'<li>'+esc(x.title)+' — '+int(x.progress,100)+'% · échéance '+esc(x.due||'—')+'</li>').join("")+'</ul><h2>Indisponibilités</h2><ul>'+injuries.map(x=>'<li>'+esc(x.type)+' · '+esc(x.start)+' → '+esc(x.end||'En cours')+' · '+esc(x.status)+'</li>').join("")+'</ul><h2>Parcours du club</h2><ul>'+path.map(x=>'<li>'+esc(x.date)+' · '+esc(x.category)+' · '+esc(x.title)+'</li>').join("")+'</ul><style>body{font:14px Arial,sans-serif;color:#1c3448;margin:30px}h1{color:#1769a0}h2{margin-top:24px;color:#1769a0}table{width:100%;border-collapse:collapse}td,th{border:1px solid #dce5ec;padding:7px;text-align:left}th{background:#edf5fa}@media print{body{margin:12mm}}</style>';w.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Bilan '+esc(player.name)+'</title></head><body>'+report+'<script>window.onload=function(){window.print();};<\/script></body></html>');w.document.close();});
                const evalCoachData=store.get("coaches",{}),evalCoachItems=Array.isArray(evalCoachData)?evalCoachData:(Array.isArray(evalCoachData.items)?evalCoachData.items:[]),eligibleEvalCoaches=evalCoachItems.filter(c=>(!c.status||norm(c.status)==="actif")&&Array.isArray(c.categories)&&c.categories.includes(player.cat)&&(!Array.isArray(c.teams)||!c.teams.length||c.teams.includes(player.team))&&(scopeUser?.role!=="entraineur"||c.accountLogin===scopeUser.login));const evalCoachSelect=$("pf-form").elements.coachId;evalCoachSelect.innerHTML='<option value="">— Non attribué —</option>'+eligibleEvalCoaches.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join("");if(cur?.coachId&&eligibleEvalCoaches.some(c=>String(c.id)===String(cur.coachId)))evalCoachSelect.value=String(cur.coachId);else if(cur?.coach){const legacy=document.createElement("option");legacy.value="legacy";legacy.textContent="Nom historique : "+cur.coach;evalCoachSelect.appendChild(legacy);evalCoachSelect.value="legacy";}
        $("pf-form").addEventListener("submit",e=>{e.preventDefault();const fd=new FormData(e.currentTarget),month=String(fd.get("month")||"");if(!/^\d{4}-\d{2}$/.test(month)){toast("Choisis un mois valide.");return;}const r={};skillList().forEach(k=>r[k]=clamp(fd.get("skill:"+k)));const entry={month,position:POS.includes(fd.get("position"))?fd.get("position"):player.pos,coachId:(eligibleEvalCoaches.find(c=>String(c.id)===String(fd.get("coachId")) )||{}).id||null,coach:(eligibleEvalCoaches.find(c=>String(c.id)===String(fd.get("coachId")) )||{}).name||(fd.get("coachId")==="legacy"?cur?.coach||"":""),trainings:int(fd.get("trainings"),99),matches:int(fd.get("matches"),99),minutes:int(fd.get("minutes"),9999),goals:int(fd.get("goals"),999),assists:int(fd.get("assists"),999),attendance:int(fd.get("attendance"),100),notes:sp(fd.get("notes")).slice(0,1200),ratings:r};const all=db();all[player.id]=all[player.id]||[];const at=all[player.id].findIndex(x=>x.month===month);if(at>=0){if(!confirm("Une évaluation existe déjà pour ce mois. La remplacer ?"))return;all[player.id][at]=entry;}else all[player.id].push(entry);store.set("evaluations",all);toast("Évaluation mensuelle enregistrée.");draw();});
      }
      draw();
    },
    matchs() {
      main.innerHTML = `<h1>Matchs</h1>${guide("Organiser les matchs","Ajoute chaque rencontre avec sa date, sa catégorie et son adversaire. Après le match, renseigne le score puis ouvre « Feuille match » pour les joueurs et les statistiques.","Un score reste vide tant que la rencontre n’a pas été jouée.")}<div class="bar"><button class="btn" id="add" type="button">Ajouter un match</button></div><p id="sum" class="note" role="status"></p><div id="tbl"></div>`;
      const draw = () => {
        const scopedMatches = M.filter(m => canAccessAssignment(m.cat, m.team)), pd = scopedMatches.filter(done), c = r => pd.filter(m => res(m) === r).length, t = today();
        $("sum").textContent = pd.length + " joué" + (pd.length > 1 ? "s" : "") + " : " + c("V") + " victoire(s), " + c("N") + " nul(s), " + c("D") + " défaite(s) · " + pd.reduce((s, m) => s + m.sf, 0) + " buts marqués, " + pd.reduce((s, m) => s + m.sa, 0) + " encaissés";
        $("tbl").innerHTML = scopedMatches.length ? tbl(["Date", "Cat.", "Équipe", "Adversaire", "Compétition", "Lieu", "Score", ""], [...scopedMatches].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).map(m => `<tr class="match-row" data-match-id="${m.id}" tabindex="0" role="button"><td>${fdate(m.date)}${m.time ? " " + m.time : ""}</td><td>${m.cat}</td><td>${esc(m.team)}</td><td>${esc(m.opp)}</td><td>${m.comp}</td><td>${m.home ? "Domicile" : "Extérieur"}</td><td>${done(m) ? `${m.sf} - ${m.sa} ${bd(RB[res(m)]).replace(RB[res(m)] + "</span>", res(m) + "</span>")}` : m.date < t ? "Score à saisir" : "À jouer"}</td><td class="act"><button type="button" class="lnk" data-e="${m.id}">Modifier</button><button type="button" class="lnk del" data-d="${m.id}">Supprimer</button></td></tr>`).join("")) : `<p class="note">Aucun match. Ajoute le premier avec le bouton ci-dessus.</p>`;
      };
      $("add").addEventListener("click", () => { const matchFields=MF.map(field=>field.n==="cat"&&Array.isArray(scopeCategories)?{...field,o:scopeCategories}:field.n==="team"&&scopeTeams.length?{...field,o:scopeTeams}:field); const matchCat=Array.isArray(scopeCategories)?(scopeCategories[0]||"U13"):"U13",matchTeam=scopeTeams.length?scopeTeams[0]:"Équipe 1"; dialog("Ajouter un match", matchFields, { date: today(), time: "", cat: matchCat, team: matchTeam, comp: "Championnat", home: "Domicile", sf: "", sa: "" }, vM(null), o => { M.push({ id: nextId(rawM), ...ml(o) }); saveM(); draw(); toast("Match ajouté."); }); });
      $("tbl").addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b) return;
        const id = b.dataset.e ?? b.dataset.d, m = M.find(x => String(x.id) === String(id)); if (!m) return;
        if (b.dataset.e !== undefined) { const matchFields=MF.map(field=>field.n==="cat"&&Array.isArray(scopeCategories)?{...field,o:scopeCategories}:field.n==="team"&&scopeTeams.length?{...field,o:scopeTeams}:field); dialog("Modifier le match", matchFields, { ...m, home: m.home ? "Domicile" : "Extérieur", sf: m.sf ?? "", sa: m.sa ?? "" }, vM(m), o => { const changedIdentity=m.date!==o.date||m.cat!==o.cat||m.team!==o.team,details=store.get("matchDetails",{}),campaigns=store.get("convocaCampaigns",{}),links=store.get("attendanceMatchLinks",{}),hasLinked=!!details[String(m.id)]||!!campaigns[String(m.id)]||Object.values(links).some(x=>String(x)===String(m.id));if(changedIdentity&&hasLinked){toast("Impossible de changer la date, la catégorie ou l’équipe : ce match possède déjà une feuille, une convocation ou un appel lié. Supprime d’abord les liens concernés.");return;}Object.assign(m, ml(o)); saveM(); draw(); }); }
        else if (confirm("Supprimer le match contre " + m.opp + " ? Sa feuille individuelle, sa convocation liée et ses liens d’appel seront également supprimés. Les feuilles de présence resteront consultables sans lien au match.")) { M.splice(M.indexOf(m), 1); saveM(); const details=store.get("matchDetails",{});delete details[String(m.id)];store.set("matchDetails",details);const campaigns=store.get("convocaCampaigns",{});delete campaigns[String(m.id)];store.set("convocaCampaigns",campaigns);const links=store.get("attendanceMatchLinks",{});Object.keys(links).forEach(k=>{if(String(links[k])===String(m.id))delete links[k];});store.set("attendanceMatchLinks",links);draw(); }
      });
      draw();
    },
    presences() {
      const STATUS = ["Présent", "Absent", "Excusé", "En retard"];
      const attendanceParams=new URLSearchParams(location.search); let linkedSession=attendanceParams.get("session"); const linkedMatchId=attendanceParams.get("match"), linkedMatch=linkedMatchId?M.find(m=>String(m.id)===String(linkedMatchId)):null; const linkedSessionRecord=linkedSession?(Array.isArray(store.get("trainingSessions",[]))?store.get("trainingSessions",[]).find(x=>String(x.id)===String(linkedSession)):null):null; if(linkedSession&&(!linkedSessionRecord||!canAccessAssignment(linkedSessionRecord.cat,linkedSessionRecord.team)))linkedSession=null;
      main.innerHTML = '<h1>Suivi des présences</h1>' + guide("Faire l’appel","Choisis la catégorie, la date et le type de rendez-vous. Modifie le statut de chaque joueur, puis appuie sur « Enregistrer la feuille ».","« Tous présents » et « Tous absents » permettent de remplir rapidement la feuille.") + '<div class="bar"><label>Catégorie <select id="cat">' + opts(Array.isArray(scopeCategories)?scopeCategories:CATS, CATS.includes(attendanceParams.get("cat"))&&(!Array.isArray(scopeCategories)||scopeCategories.includes(attendanceParams.get("cat")))?attendanceParams.get("cat"):(Array.isArray(scopeCategories)?(scopeCategories[0]||"U6"):store.get("presCat", "U6"))) + '</select></label><label>Équipe <select id="team">' + opts(scopeTeams.length?scopeTeams:TEAM_OPTIONS,TEAM_OPTIONS.includes(attendanceParams.get("team"))&&(!scopeTeams.length||scopeTeams.includes(attendanceParams.get("team")))?attendanceParams.get("team"):(scopeTeams.length?scopeTeams[0]:store.get("presTeam","Toutes les équipes"))) + '</select></label><label>Date <input type="date" id="dt" value="' + (validDate(attendanceParams.get("date"))?attendanceParams.get("date"):today()) + '"></label><label>Type <select id="kind"><option' + (attendanceParams.get("kind")==="Entraînement"?" selected":"") + '>Entraînement</option><option' + (attendanceParams.get("kind")==="Match"?" selected":"") + '>Match</option><option>Autre</option></select></label></div><div class="bar"><button class="btn alt" id="all" type="button">Tous présents</button><button class="btn alt" id="none" type="button">Tous absents</button><button class="btn" id="save" type="button">Enregistrer la feuille</button></div><p id="count" class="note" role="status"></p><div id="list"></div><p id="msg" class="note" role="status"></p>';
      if(linkedMatch){$("cat").value=linkedMatch.cat;$("team").value=TEAM_OPTIONS.includes(linkedMatch.team)?linkedMatch.team:"Toutes les équipes";$("dt").value=linkedMatch.date;$("kind").value="Match";["cat","team","dt","kind"].forEach(id=>$(id).disabled=true);const notice=document.createElement("p");notice.className="note";notice.textContent="Appel relié au match contre "+linkedMatch.opp+" · "+linkedMatch.date+". Les informations du match sont verrouillées pour conserver le lien.";main.insertBefore(notice,main.querySelector(".bar"));}else if(linkedMatchId){const notice=document.createElement("p");notice.className="note";notice.textContent="Le match demandé est introuvable. Cette feuille ne sera pas liée à une rencontre.";main.insertBefore(notice,main.querySelector(".bar"));} if(linkedSessionRecord&&linkedSession){$("cat").value=linkedSessionRecord.cat;$("team").value=linkedSessionRecord.team;$("dt").value=linkedSessionRecord.date;$("kind").value="Entraînement";["cat","team","dt","kind"].forEach(id=>$(id).disabled=true);const notice=document.createElement("p");notice.className="note";notice.textContent="Appel relié à la séance du "+linkedSessionRecord.date+" · "+linkedSessionRecord.cat+" · "+linkedSessionRecord.team+". Les informations sont verrouillées.";main.insertBefore(notice,main.querySelector(".bar"));}else if(attendanceParams.get("session")){const notice=document.createElement("p");notice.className="note";notice.textContent="La séance demandée est introuvable ou hors de ton affectation. Aucun lien ne sera créé.";main.insertBefore(notice,main.querySelector(".bar"));}
      const key = () => $("team").value === "Toutes les équipes" ? $("kind").value + "|" + $("cat").value + "|" + $("dt").value : $("kind").value + "|" + $("cat").value + "|" + $("team").value + "|" + $("dt").value;
      const players = () => P.filter(p => p.cat === $("cat").value && ($("team").value === "Toutes les équipes" || p.team === $("team").value)).sort(byNum);
      const current = () => {
        const all = store.get("attendance", {}), k = key();
        if (all[k]) return all[k];
        const oldKey=$("kind").value+"|"+$("cat").value+"|"+$("dt").value, oldSheet=all[oldKey]||{};
        const legacy = new Set(store.get("pres", {})[$("cat").value + "|" + $("dt").value] || []);
        const migrated = {};
        players().forEach(p => { migrated[p.id] = STATUS.includes(oldSheet[p.id]) ? oldSheet[p.id] : legacy.has(p.id) ? "Présent" : "Absent"; });
        return migrated;
      };
      const boxes = () => [...$("list").querySelectorAll("select[data-id]")];
      const count = () => {
        const vals = boxes().map(x => x.value), totals = STATUS.map(st => vals.filter(v => v === st).length);
        $("count").textContent = players().length + " joueur(s) · " + totals.map((n,i) => STATUS[i] + " : " + n).join(" · ");
      };
      const draw = () => {
        if (!validDate($("dt").value)) { $("list").innerHTML = '<p class="note">Choisis une date valide.</p>'; $("count").textContent = ""; return; }
        store.set("presCat", $("cat").value); store.set("presTeam", $("team").value);
        const saved = current();
        $("list").innerHTML = players().map(p => {
          const value = STATUS.includes(saved[p.id]) ? saved[p.id] : "Absent";
          return '<label class="row" style="justify-content:space-between;gap:12px"><span>' + p.num + '. ' + esc(p.name) + ' <small>' + esc(p.pos) + ' · ' + esc(p.status) + '</small></span><select data-id="' + p.id + '" aria-label="Statut de présence de ' + esc(p.name) + '">' + opts(STATUS,value) + '</select></label>';
        }).join("") || '<p class="note">Aucun joueur dans cette catégorie.</p>';
        count();
      };
      $("cat").addEventListener("change", draw); $("team").addEventListener("change",draw); $("dt").addEventListener("change", draw); $("kind").addEventListener("change", draw);
      $("list").addEventListener("change", count);
      $("all").addEventListener("click", () => { boxes().forEach(x => x.value = "Présent"); count(); });
      $("none").addEventListener("click", () => { boxes().forEach(x => x.value = "Absent"); count(); });
      $("save").addEventListener("click", () => {
        if (!canAccessAssignment($("cat").value, $("team").value === "Toutes les équipes" ? (scopeTeams[0] || "Toutes les équipes") : $("team").value)) { $("msg").textContent = "Accès refusé pour cette catégorie ou équipe."; return; }
        if (!validDate($("dt").value)) { $("msg").textContent = "Date invalide."; return; }
        const all = store.get("attendance", {});
        all[key()] = Object.fromEntries(boxes().map(x => [x.dataset.id, x.value]));
        if (store.set("attendance", all)) { $("msg").textContent = "Feuille enregistrée : " + key() + "."; if(linkedSession){const sessions=store.get("trainingSessions",[]),session=sessions.find(x=>x.id===linkedSession);if(session){session.attendanceKey=key();store.set("trainingSessions",sessions);}} if(linkedMatch){const links=store.get("attendanceMatchLinks",{});links[key()]=String(linkedMatch.id);store.set("attendanceMatchLinks",links);$("msg").textContent+=" · reliée au match contre "+linkedMatch.opp+".";} }
      });
      draw();
    },
    convocations() {
      main.innerHTML = `<h1>Convocations</h1>${guide("Préparer une convocation","Sélectionne les joueurs actifs à convoquer pour la catégorie affichée. La sélection est conservée automatiquement.","Tu peux convoquer jusqu’à 14 joueurs, puis copier la liste pour la partager.")}<div class="bar"><label class="field">Catégorie<select id="cat">${opts(CATS, store.get("convCat", "U6"))}</select></label><label class="field">Équipe<select id="team">${opts(TEAM_OPTIONS,store.get("convTeam","Toutes les équipes"))}</select></label><label class="field">Match<select id="match"><option value="">— Sélectionner un match à venir —</option></select></label></div><p id="nm" class="note"></p><p id="count" class="note" role="status"></p><div id="list"></div><div class="bar"><button id="copy" class="btn" type="button">Copier la liste</button><button id="clr" class="btn alt" type="button">Tout décocher</button></div><p id="msg" class="note" role="status"></p>`;
      const sel = $("cat"), teamSel=$("team"), matchSel=$("match"), list = $("list"), say = t => { $("msg").textContent = t; };
      const convKey=()=>teamSel.value==="Toutes les équipes"?sel.value:sel.value+"|"+teamSel.value;
      const chosen = () => [...list.querySelectorAll("input:checked")].map(i => String(i.dataset.id));
      const availableMatches=()=>M.filter(m=>m.cat===sel.value&&(teamSel.value==="Toutes les équipes"||m.team===teamSel.value)&&!done(m)&&m.date>=today()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
      const nextM = () => availableMatches().find(m=>String(m.id)===String(matchSel.value))||availableMatches()[0]||null;
      const update = () => {
        const bx = [...list.querySelectorAll("input")], n = chosen().length;
        bx.forEach(b => { b.disabled = !b.checked && n >= MAX_CONVOC; });
        $("count").textContent = n + " / " + MAX_CONVOC + " convoqués (joueurs actifs uniquement)";
        const cv = store.get("conv", {}); cv[convKey()] = chosen(); store.set("conv", cv); const selectedMatch=nextM();if(selectedMatch){const campaigns=store.get("convocaCampaigns",{});campaigns[String(selectedMatch.id)]={matchId:String(selectedMatch.id),playerIds:chosen(),category:selectedMatch.cat,team:selectedMatch.team,updatedAt:new Date().toISOString()};store.set("convocaCampaigns",campaigns);}
      };
      const draw = () => {
        store.set("convCat", sel.value); store.set("convTeam",teamSel.value); const available=availableMatches(),previous=matchSel.value;matchSel.innerHTML='<option value="">— Sélectionner un match à venir —</option>'+available.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.date)+' · '+esc(m.team)+' · '+esc(m.opp)+'</option>').join("");const preferred=available.find(m=>String(m.id)===String(previous))||available[0]||null;if(preferred)matchSel.value=String(preferred.id);const m=nextM(),campaigns=store.get("convocaCampaigns",{}),campaign=m?campaigns[String(m.id)]:null,legacy=store.get("conv",{})[convKey()]||(teamSel.value==="Toutes les équipes"?store.get("conv",{})[sel.value]:[])||[];const saved = new Set((campaign&&Array.isArray(campaign.playerIds)?campaign.playerIds:legacy).map(Number));
        $("nm").textContent = m ? "Prochain match : " + fdate(m.date) + (m.time ? " " + m.time : "") + " contre " + m.opp + " (" + (m.home ? "domicile" : "extérieur") + ")" : "Aucun match à venir pour cette catégorie.";
        list.innerHTML = P.filter(p => p.cat === sel.value && (teamSel.value==="Toutes les équipes"||p.team===teamSel.value) && p.status === "Actif").sort(byNum).map(p => `<label class="row"><input type="checkbox" data-id="${p.id}"${saved.has(p.id) ? " checked" : ""}>${p.num}. ${esc(p.name)} <small>${p.pos}</small></label>`).join("") || `<p class="note">Aucun joueur actif dans cette catégorie.</p>`;
        say(""); update();
      };
      sel.addEventListener("change", draw); teamSel.addEventListener("change",draw); matchSel.addEventListener("change",draw); list.addEventListener("change", update);
      $("clr").addEventListener("click", () => { list.querySelectorAll("input").forEach(i => { i.checked = false; }); update(); });
      $("copy").addEventListener("click", async () => {
        const names = chosen().map(id => P.find(p => String(p.id) === String(id))).filter(Boolean).map(p => p.num + ". " + p.name);
        if (!names.length) { say("Coche au moins un joueur."); return; }
        const m = nextM(), txt = "Convocation " + sel.value + (m ? " – " + fdate(m.date) + (m.time ? " " + m.time : "") + " contre " + m.opp + " (" + (m.home ? "domicile" : "extérieur") + ")" : "") + "\n" + names.join("\n");
        try { await navigator.clipboard.writeText(txt); say("Liste copiée."); }
        catch (e) { const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (_) {} t.remove(); say(ok ? "Liste copiée." : "Copie impossible depuis ce navigateur."); }
      });
      draw();
    },
    documents() {
      const TYPES = DOCS;
      const dbName = "mimouni-foot-documents";
      const openDB = () => new Promise((resolve, reject) => {
        if (!("indexedDB" in window)) return reject(new Error("Stockage de fichiers indisponible sur ce navigateur."));
        const req = indexedDB.open(dbName, 1);
        req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains("files")) db.createObjectStore("files", { keyPath: "id" }); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("Ouverture du stockage impossible."));
      });
      const fileMeta = () => store.get("documentFiles", []);
      const saveMeta = a => store.set("documentFiles", a);
      const fmtSize = n => n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + " Ko" : (n / (1024 * 1024)).toFixed(1).replace(".", ",") + " Mo";
      const fmtDay = s => s ? new Date(s + "T12:00:00").toLocaleDateString("fr-FR") : "—";
      const expired = x => x.expiry && x.expiry < today();
      const nearExpiry = x => x.expiry && x.expiry >= today() && x.expiry <= new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      main.innerHTML = "<h1>Documents des joueurs</h1>" +
        guide("Gérer les dossiers joueurs","Ajoute les licences, certificats et autorisations. Consulte les fichiers, suis les dates d’expiration et repère les pièces manquantes.","Les nouveaux fichiers sont conservés sur cet appareil. Les anciens fichiers distants doivent être ajoutés à nouveau pour être transférés.") +
        "<section class='kpis' id='doc-kpis'></section>" +
        "<section class='sec'><div class='sh'><h2>Ajouter un document</h2></div>" +
        "<form id='doc-form' class='doc-form'>" +
        "<label class='field'>Catégorie<select id='doc-cat'>" + opts(CATS, store.get("docCat", "U6")) + "</select></label>" +
        "<label class='field'>Joueur<select id='doc-player'></select></label>" +
        "<label class='field'>Type de document<select id='doc-type'>" + opts(TYPES) + "</select></label>" +
        "<label class='field'>Date d’expiration (facultatif)<input id='doc-expiry' type='date'></label>" +
        "<label class='field wide'>Fichier (PDF ou image, 15 Mo maximum)<input id='doc-file' type='file' accept='.pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp' required></label>" +
        "<div class='wide'><button class='btn' type='submit'>Enregistrer le document</button><span id='doc-msg' class='note' role='status'></span></div></form></section>" +
        "<section class='sec'><div class='sh'><h2>Suivi des dossiers</h2></div>" +
        "<div class='bar'><select id='doc-filter-cat' aria-label='Filtrer par catégorie'>" + opts(["Toutes", ...CATS], store.get("docCat", "U6")) + "</select>" +
        "<select id='doc-filter-status' aria-label='Filtrer les dossiers'><option value='all'>Tous les dossiers</option><option value='missing'>Documents manquants</option><option value='expired'>Documents expirés</option><option value='complete'>Dossiers complets</option></select>" +
        "<input id='doc-search' type='search' placeholder='Rechercher un joueur' aria-label='Rechercher un joueur'></div>" +
        "<p id='doc-count' class='note' role='status'></p><div id='doc-list'></div></section>";
      const playerSelect = () => {
        const c = $("doc-cat").value, L = P.filter(p => p.cat === c).sort(byNum);
        $("doc-player").innerHTML = L.map(p => "<option value='" + p.id + "'>" + p.num + " · " + esc(p.name) + "</option>").join("");
        if (!L.length) $("doc-player").innerHTML = "<option value=''>Aucun joueur dans cette catégorie</option>";
      };
      const stats = () => {
        const all = fileMeta(), total = P.length, complete = P.filter(p => TYPES.every(t => (store.get("docs", {})[p.id] || []).includes(t))).length;
        const exp = all.filter(expired).length, soon = all.filter(nearExpiry).length;
        $("doc-kpis").innerHTML = "<a href='#doc-list' class='kpi' data-doc-filter='all'><span class='ic'>👥</span><span class='v'>" + total + "</span><span class='l'>Joueurs suivis · voir les dossiers</span></a>" +
          "<a href='#doc-list' class='kpi ok' data-doc-filter='complete'><span class='ic'>✅</span><span class='v'>" + complete + "</span><span class='l'>Dossiers complets</span></a>" +
          "<a href='#doc-list' class='kpi warn' data-doc-filter='expired'><span class='ic'>⏰</span><span class='v'>" + exp + "</span><span class='l'>Documents expirés</span></a>" +
          "<a href='#doc-list' class='kpi' data-doc-filter='soon'><span class='ic'>📅</span><span class='v'>" + soon + "</span><span class='l'>À renouveler sous 30 jours</span></a>";
      };
      const draw = () => {
        const c = $("doc-filter-cat").value, status = $("doc-filter-status").value, q = norm($("doc-search").value), dc = store.get("docs", {}), files = fileMeta();
        const L = P.filter(p => (c === "Toutes" || p.cat === c) && norm(p.name).includes(q)).sort((a,b) => a.cat.localeCompare(b.cat) || byNum(a,b));
        const rows = L.map(p => {
          const received = dc[p.id] || [], own = files.filter(x => String(x.playerId) === String(p.id));
          const missing = TYPES.filter(t => !received.includes(t)), exp = own.filter(expired), pct = Math.round((TYPES.length - missing.length) / TYPES.length * 100);
          if (status === "missing" && !missing.length) return "";
          if (status === "expired" && !exp.length) return "";
          if (status === "complete" && missing.length) return "";
          const docCells = TYPES.map(t => {
            const attached = own.filter(x => x.type === t).sort((a,b) => (b.added || "").localeCompare(a.added || ""));
            const latest = attached[0], state = latest ? (expired(latest) ? "Expiré" : nearExpiry(latest) ? "À renouveler" : "Fichier ajouté") : received.includes(t) ? "Reçu · sans fichier" : "Manquant";
            return "<div class='doc-item'><div><strong>" + esc(t) + "</strong><small>" + state + (latest && latest.expiry ? " · échéance " + fmtDay(latest.expiry) : "") + "</small></div>" +
              (latest ? "<button type='button' class='lnk' data-open='" + esc(latest.id) + "'>Ouvrir</button><button type='button' class='doc-delete' data-delete='" + esc(latest.id) + "'>Supprimer</button>" : "") +
              "<label class='doc-check'><input type='checkbox' data-check-player='" + p.id + "' data-check-type='" + esc(t) + "'" + (received.includes(t) ? " checked" : "") + "><span>Reçu</span></label></div>";
          }).join("");
          return "<article class='doc-player' data-player-id='" + p.id + "' tabindex='0' role='link' aria-label='Ouvrir la fiche de " + esc(p.name) + "'><div class='doc-player-head'><div><strong>" + esc(p.name) + "</strong><small>" + p.cat + " · N° " + p.num + " · " + (TYPES.length - missing.length) + "/" + TYPES.length + " pièces</small></div><strong>" + pct + "%</strong></div>" +
            "<div class='doc-progress'><span style='width:" + pct + "%'></span></div><div class='doc-items'>" + docCells + "</div></article>";
        }).filter(Boolean);
        $("doc-count").textContent = rows.length + " dossier(s) affiché(s)";
        $("doc-list").innerHTML = rows.length ? rows.join("") : "<p class='note'>Aucun dossier ne correspond à ces filtres.</p>";
        stats();
      };
      $("doc-cat").addEventListener("change", playerSelect);
      $("doc-filter-cat").addEventListener("change", draw);
      $("doc-filter-status").addEventListener("change", draw);
      $("doc-search").addEventListener("input", draw);
      $("doc-form").addEventListener("submit", async e => {
        e.preventDefault();
        const file = $("doc-file").files[0], playerId = $("doc-player").value, type = $("doc-type").value, expiry = $("doc-expiry").value;
        const msg = $("doc-msg");
        if (!file || !playerId) { msg.textContent = "Choisis un joueur et un fichier."; return; }
        if (file.size > 15 * 1024 * 1024) { msg.textContent = "Fichier trop volumineux : limite de 15 Mo."; return; }
        if (!/^(application\/pdf|image\/(png|jpeg|webp))$/.test(file.type)) { msg.textContent = "Format non accepté. Utilise un PDF, JPG, PNG ou WEBP."; return; }
        const player = P.find(p => String(p.id) === String(playerId));
        if (!player) { msg.textContent = "Joueur introuvable."; return; }
        const id = "doc-" + Date.now() + "-" + Math.random().toString(36).slice(2,8);
        try {
          const storagePath = "";
          const db = await openDB();
          await new Promise((resolve,reject) => { const tx = db.transaction("files","readwrite"); tx.objectStore("files").put({ id, blob:file, name:file.name, type:file.type }); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
          db.close();
          const all = fileMeta();
          all.push({ id, playerId:Number(playerId), playerName:player.name, category:player.cat, type, name:file.name, mime:file.type, size:file.size, added:new Date().toISOString(), expiry:expiry || "", storagePath });
          if (!saveMeta(all)) throw new Error("Impossible d’enregistrer les informations du document.");
          const dc = store.get("docs", {}), set = new Set(dc[playerId] || []); set.add(type); dc[playerId] = [...set]; store.set("docs", dc);
          $("doc-file").value = ""; $("doc-expiry").value = ""; msg.textContent = "Document enregistré pour " + player.name + ".";
          draw();
        } catch (err) { msg.textContent = err.message || "Enregistrement impossible sur cet appareil."; }
      });
      $("doc-kpis").addEventListener("click", e => { const a=e.target.closest("[data-doc-filter]"); if(!a)return; $("doc-filter-status").value=a.dataset.docFilter==="all"||a.dataset.docFilter==="soon"?"all":a.dataset.docFilter; $("doc-filter-cat").value="Toutes"; $("doc-search").value=""; draw(); if(a.dataset.docFilter==="soon")$("doc-list").querySelectorAll(".doc-player").forEach(card=>{const metas=fileMeta().filter(x=>String(x.playerId)===card.dataset.playerId);if(!metas.some(nearExpiry))card.hidden=true;}); });
      $("doc-list").addEventListener("click", e => { const card=e.target.closest(".doc-player[data-player-id]"); if(card&&!e.target.closest("button,input,label,a"))location.href="fiche-joueur.html?id="+card.dataset.playerId; });
      $("doc-list").addEventListener("keydown", e => { const card=e.target.closest(".doc-player[data-player-id]"); if(card&&(e.key==="Enter"||e.key===" ")){e.preventDefault();location.href="fiche-joueur.html?id="+card.dataset.playerId;} });
      $("doc-list").addEventListener("change", e => {
        const input = e.target.closest("input[data-check-player]"); if (!input) return;
        const dc = store.get("docs", {}), id = input.dataset.checkPlayer, set = new Set(dc[id] || []), type = input.dataset.checkType;
        if (input.checked) set.add(type); else set.delete(type);
        dc[id] = [...set]; store.set("docs", dc); draw();
      });
      $("doc-list").addEventListener("click", async e => {
        const open = e.target.closest("button[data-open]"); if (!open) return;
        const id = open.dataset.open, meta = fileMeta().find(x => x.id === id); if (!meta) return;
        try {
          if (meta.storagePath) {
            toast("Ce document appartient à l’ancien espace distant. Il n’a pas été supprimé, mais il faut le réimporter pour le stocker sur cet appareil.");
            return;
          }
          const db = await openDB();
          const record = await new Promise((resolve,reject) => { const req = db.transaction("files","readonly").objectStore("files").get(id); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
          db.close();
          if (!record || !record.blob) { toast(meta.storagePath ? "Ce fichier est encore dans l’ancien espace distant. Réimporte-le pour le conserver sur cet appareil." : "Fichier introuvable sur cet appareil."); return; }
          const url = URL.createObjectURL(record.blob), a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; a.download = meta.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
        } catch (_) { toast("Impossible d’ouvrir ce document."); }
      });
      $("doc-list").addEventListener("click", async e => {
        const del = e.target.closest("button[data-delete]"); if (!del) return;
        const id = del.dataset.delete, meta = fileMeta().find(x => x.id === id); if (!meta) return;
        if (!confirm("Supprimer le fichier : " + meta.name + " ?")) return;
        try {
          const db = await openDB();
          await new Promise((resolve,reject) => { const tx = db.transaction("files","readwrite"); tx.objectStore("files").delete(id); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
          db.close(); saveMeta(fileMeta().filter(x => x.id !== id));
          const remaining = fileMeta().some(x => String(x.playerId) === String(meta.playerId) && x.type === meta.type);
          if (!remaining) { const dc = store.get("docs", {}); dc[meta.playerId] = (dc[meta.playerId] || []).filter(t => t !== meta.type); store.set("docs", dc); }
          draw(); toast("Document supprimé.");
        } catch (_) { toast("Suppression impossible."); }
      });
      playerSelect();
      draw();
    },
    terrains() {
      const TF = [{ n: "day", l: "Jour", t: "select", o: DAYS }, { n: "time", l: "Heure de début", t: "time", r: 1 }, { n: "dur", l: "Durée (min)", t: "number", mn: 15, x: 300, r: 1 }, { n: "cat", l: "Catégorie", t: "select", o: CATS }, { n: "team", l: "Équipe", t: "select", o: TEAM_OPTIONS }, { n: "venue", l: "Installation", t: "select", o: VENUES.map(v => v.n), w: 1 }].map(field => field.n === "cat" && Array.isArray(scopeCategories) ? {...field,o:scopeCategories} : field.n === "team" && scopeTeams.length ? {...field,o:scopeTeams} : field);
      const gym = v => VENUES.find(x => x.n === v)?.g === 1, u = (c, v, team) => gym(v) ? 6 : team === "Toutes les équipes" ? 6 : 6 / SPLIT(c), end = t => hm(t.time) + t.dur;
      const place = t => gym(t.venue) ? "Salle entière" : t.team === "Toutes les équipes" || SPLIT(t.cat) === 1 ? "Terrain entier" : "1/" + SPLIT(t.cat) + " de terrain";
      const pt = o => ({ day: o.day, time: o.time, dur: Math.min(Math.max(int(o.dur, 300), 15), 300), cat: o.cat, team: TEAM_OPTIONS.includes(o.team)?o.team:"Équipe 1", venue: o.venue });
      const vT = cur => o => {
        if (!canAccessAssignment(o.cat, o.team)) return "Tu ne peux pas gérer cette catégorie ou cette équipe avec ton compte.";
        const s = hm(o.time); if (s === null) return "Heure invalide.";
        const e = s + Math.min(Math.max(int(o.dur, 300), 15), 300); if (e > 1440) return "L'entraînement doit se terminer avant minuit.";
        const ov = t => t !== cur && t.day === o.day && hm(t.time) < e && end(t) > s;
        const mine = T.find(t => ov(t) && t.cat === o.cat && t.team === o.team); if (mine) return o.cat + " a déjà un entraînement sur ce créneau (" + mine.venue + ", " + mine.time + ").";
        const same = T.filter(t => ov(t) && t.venue === o.venue), pts = [s, ...same.map(t => hm(t.time)).filter(x => x > s && x < e)];
        if (pts.some(p => u(o.cat, o.venue, o.team) + same.filter(t => hm(t.time) <= p && end(t) > p).reduce((a, t) => a + u(t.cat, t.venue, t.team), 0) > 6)) return o.venue + " est complet sur ce créneau (" + same.map(t => t.cat).join(", ") + ").";
        return "";
      };
      const grp = []; CATS.forEach(c => { const l = grp[grp.length - 1]; if (l && l.s === SPLIT(c)) l.e = c; else grp.push({ b: c, e: c, s: SPLIT(c) }); });
      const QUALITY = [["vitesse","Vitesse"],["endurance","Endurance"],["force","Force"],["explosivite","Explosivité"],["coordination","Coordination / agilité"],["mobilite","Mobilité / souplesse"],["controle","Contrôle / conduite"],["dribble","Dribble"],["passes","Passes / conservation"],["finition","Finition / tir"],["defense","Défense / duel"],["tactique","Tactique / placement"],["collectif","Jeu collectif / transitions"],["mental","Mental / concentration"],["gardien","Spécifique gardien"]];
      const sessions = () => { const a=store.get("trainingSessions",[]); return Array.isArray(a)?a:[]; };
      const nextSessionDate = t => { const d=new Date();d.setHours(12,0,0,0);const target=DAYS.indexOf(t.day),delta=(target-((d.getDay()+6)%7)+7)%7;d.setDate(d.getDate()+delta);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
      const sessionKey = (id,date) => String(id)+"|"+date;
      const sessionRows = () => sessions().filter(x=>canAccessAssignment(x.cat,x.team)).slice().sort((a,b)=>(b.date||"").localeCompare(a.date||""));
      const attendanceFor = session => { const all=store.get("attendance",{});return session.attendanceKey&&all[session.attendanceKey]?all[session.attendanceKey]:null; };
      const sessionSummary = session => {
        const q=QUALITY.filter(x=>Number((session.qualities||{})[x[0]])>0),total=q.reduce((n,x)=>n+Number(session.qualities[x[0]]),0);
        const bars=q.map((x,i)=>'<div class="fm-quality-line"><span>'+esc(x[1])+'</span><div><i style="width:'+Math.min(100,Number(session.qualities[x[0]])/Math.max(1,session.duration)*100)+'%;background:'+["#1769a0","#078b91","#7652b5","#16834a","#a96908"][i%5]+'"></i></div><b>'+Number(session.qualities[x[0]])+' min</b></div>').join("");
        const a=attendanceFor(session),present=a?Object.values(a).filter(v=>v==="Présent"||v==="En retard").length:null,absent=a?Object.values(a).filter(v=>v==="Absent").length:null;
        return '<article class="fm-session-card"><div class="fm-session-top"><div><strong>'+esc(fdate(session.date))+' · '+esc(session.cat)+' · '+esc(session.team)+'</strong><p>'+esc(session.time||"")+' · '+esc(session.venue||"")+' · '+Number(session.duration||0)+' min</p></div><span class="badge '+(a?"Actif":"warning")+'">'+(a?"Appel saisi":"Appel à faire")+'</span></div><p class="fm-session-objective">'+esc(session.objective||"Objectif non renseigné")+'</p>'+(session.exercises?'<p class="fm-session-exercises">'+esc(session.exercises).replace(/\n/g,"<br>")+'</p>':"")+(bars?'<div class="fm-quality-list">'+bars+'</div>':'<p class="note">Aucune qualité ni durée détaillée enregistrée.</p>')+'<div class="fm-session-foot"><span>'+(total?total+" min réparties sur les qualités":"Durées non détaillées")+'</span><span>'+(present===null?"Appel non saisi":present+" présent(s) · "+absent+" absent(s)")+'</span><a class="lnk" href="presences.html?kind=Entraînement&cat='+encodeURIComponent(session.cat)+'&team='+encodeURIComponent(session.team)+'&date='+encodeURIComponent(session.date)+'&session='+encodeURIComponent(session.id)+'">Ouvrir l’appel →</a><button type="button" class="lnk" data-plan="'+esc(session.id)+'">Modifier la séance</button></div></article>';
      };
      main.innerHTML = '<h1>Terrains et entraînements</h1>'+guide("Planifier et suivre les séances","Organise les créneaux, prépare le contenu de chaque séance et note le temps consacré à chaque qualité.","Prépare une séance à une date précise, puis ouvre l’appel pour enregistrer les présences de l’équipe.")+'<h2>Installations</h2>'+tbl(["Installation","Surface","Usage"],VENUES.map(v=>'<tr><td>'+esc(v.n)+'</td><td>'+esc(v.s)+'</td><td>'+(v.g?"Entraînement uniquement":"Entraînements et matchs")+'</td></tr>').join(""))+'<h2>Découpage des grands terrains</h2>'+tbl(["Catégories","Place utilisée"],grp.map(g=>'<tr><td>'+(g.b===g.e?g.b:g.b+" à "+g.e)+'</td><td>'+(g.s===1?"Terrain entier":"1/"+g.s+" de terrain ("+g.s+" groupes en même temps)")+'</td></tr>').join(""))+'<h2>Planning des entraînements</h2><div class="bar"><select id="fv" aria-label="Installation"><option>Toutes</option>'+opts(VENUES.map(v=>v.n))+'</select><button class="btn" id="add" type="button">Ajouter un entraînement</button></div><p id="count" class="note" role="status"></p><div id="tbl"></div><section class="fm-session-section"><div class="fm-session-heading"><div><h2>Séances préparées</h2><p class="note">Historique des objectifs, exercices, charges et appels par date.</p></div><span id="session-count" class="badge info"></span></div><div id="session-list"></div></section><dialog id="fm-session-dialog" class="fm-session-dialog"><form id="fm-session-form"><h2 id="fm-session-title">Préparer la séance</h2><p class="note" id="fm-session-context"></p><div class="fm-session-form-grid"><label>Date de la séance<input name="date" type="date" required></label><label>Entraîneur<select name="coachId"><option value="">— Non attribué —</option></select></label><label class="wide">Objectif principal<input name="objective" type="text" maxlength="180" placeholder="Ex. améliorer la vitesse de réaction" required></label><label class="wide">Exercices et déroulement<textarea name="exercises" rows="4" maxlength="1800" placeholder="Échauffement, ateliers, jeu, retour au calme…"></textarea></label></div><h3>Répartition du temps par qualité</h3><p class="note">Saisis les minutes réellement consacrées à chaque qualité. Le total ne doit pas dépasser la durée du créneau.</p><div class="fm-quality-inputs">'+QUALITY.map(q=>'<label>'+esc(q[1])+'<span><input type="number" name="q:'+q[0]+'" min="0" max="300" step="5" value="0"><small>min</small></span></label>').join("")+'</div><p id="fm-session-total" class="fm-session-total">Total : 0 min</p><p id="fm-session-error" class="err" role="alert"></p><div class="acts"><button class="btn" type="submit">Enregistrer la séance</button><button class="btn alt" type="button" id="fm-session-cancel">Annuler</button></div></form></dialog>';
      const draw = () => {
        const L=T.filter(t=>canAccessAssignment(t.cat,t.team)&&($("fv").value==="Toutes"||t.venue===$("fv").value)).sort((a,b)=>DAYS.indexOf(a.day)-DAYS.indexOf(b.day)||a.time.localeCompare(b.time)||a.venue.localeCompare(b.venue));
        $("count").textContent=L.length+" créneau"+(L.length>1?"s":"");
        $("tbl").innerHTML=L.length?tbl(["Jour","Horaire","Cat.","Équipe","Installation","Place",""],L.map(t=>'<tr class="training-row"><td>'+esc(t.day)+'</td><td>'+esc(t.time)+'–'+fm(end(t))+'</td><td>'+esc(t.cat)+'</td><td>'+esc(t.team)+'</td><td>'+esc(t.venue)+'</td><td>'+esc(place(t))+'</td><td class="act"><button type="button" class="lnk" data-plan-new="'+t.id+'">Préparer séance</button><button type="button" class="lnk" data-e="'+t.id+'">Modifier</button><button type="button" class="lnk del" data-d="'+t.id+'">Supprimer</button></td></tr>').join("")):'<p class="note">Aucun entraînement planifié. Ajoute le premier avec le bouton ci-dessus.</p>';
        const history=sessionRows();$("session-count").textContent=history.length+" séance(s)";
        $("session-list").innerHTML=history.length?history.map(sessionSummary).join(""):'<p class="note">Aucune séance préparée. Utilise « Préparer séance » dans le planning.</p>';
      };
      const openSession = (t,existing) => {
        const d=$("fm-session-dialog"),form=$("fm-session-form");
        form.elements.date.value=existing?.date||nextSessionDate(t);const coachData=store.get("coaches",{}),coachItems=Array.isArray(coachData)?coachData:(Array.isArray(coachData.items)?coachData.items:[]),eligibleCoaches=coachItems.filter(c=>(!c.status||norm(c.status)==="actif")&&Array.isArray(c.categories)&&c.categories.includes(t.cat)&&(!Array.isArray(c.teams)||!c.teams.length||(t.team!=="Toutes les équipes"&&c.teams.includes(t.team)))&&(scopeUser?.role!=="entraineur"||c.accountLogin===scopeUser.login));form.elements.coachId.innerHTML='<option value="">— Non attribué —</option>'+eligibleCoaches.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join("");let selectedCoachId=existing?.coachId||"";if(!selectedCoachId&&existing?.coach){const matches=eligibleCoaches.filter(c=>norm(c.name)===norm(existing.coach));if(matches.length===1)selectedCoachId=matches[0].id;}if(selectedCoachId&&eligibleCoaches.some(c=>String(c.id)===String(selectedCoachId)))form.elements.coachId.value=String(selectedCoachId);else if(existing?.coach){const legacy=document.createElement("option");legacy.value="legacy";legacy.textContent="Nom historique : "+existing.coach;form.elements.coachId.appendChild(legacy);form.elements.coachId.value="legacy";}form.elements.objective.value=existing?.objective||"";form.elements.exercises.value=existing?.exercises||"";
        QUALITY.forEach(q=>{form.elements["q:"+q[0]].value=Number((existing?.qualities||{})[q[0]]||0);});
        $("fm-session-title").textContent=existing?"Modifier la séance":"Préparer la séance";
        $("fm-session-context").textContent=t.cat+" · "+t.team+" · "+t.day+" "+t.time+" · "+t.dur+" min · "+t.venue;
        $("fm-session-error").textContent="";form.dataset.trainingId=String(t.id);form.dataset.oldSessionId=existing?.id||"";form.dataset.legacyCoach=existing?.coach||"";
        const total=()=>{const n=QUALITY.reduce((sum,q)=>sum+int(form.elements["q:"+q[0]].value,300),0);$("fm-session-total").textContent="Total : "+n+" / "+t.dur+" min";$("fm-session-total").dataset.over=n>t.dur?"1":"0";};
        form.oninput=total;total();d.showModal();
      };
      $("fm-session-cancel").addEventListener("click",()=>$("fm-session-dialog").close());
      $("fm-session-form").addEventListener("submit",e=>{
        e.preventDefault();const form=e.currentTarget,fd=new FormData(form),t=T.find(x=>String(x.id)===form.dataset.trainingId);if(!t)return;
        const date=String(fd.get("date")||"");if(!validDate(date)){$("fm-session-error").textContent="Choisis une date valide.";return;}
        const qualities={};QUALITY.forEach(q=>{const n=int(fd.get("q:"+q[0]),300);if(n)qualities[q[0]]=n;});
        const total=Object.values(qualities).reduce((a,b)=>a+b,0);if(total>t.dur){$("fm-session-error").textContent="Le total des qualités ("+total+" min) dépasse la durée du créneau ("+t.dur+" min).";return;}
        const coachDataAtSave=store.get("coaches",{}),coachItemsAtSave=Array.isArray(coachDataAtSave)?coachDataAtSave:(Array.isArray(coachDataAtSave.items)?coachDataAtSave.items:[]),eligibleCoachesAtSave=coachItemsAtSave.filter(c=>(!c.status||norm(c.status)==="actif")&&Array.isArray(c.categories)&&c.categories.includes(t.cat)&&(!Array.isArray(c.teams)||!c.teams.length||(t.team!=="Toutes les équipes"&&c.teams.includes(t.team)))&&(scopeUser?.role!=="entraineur"||c.accountLogin===scopeUser.login)),selectedCoach=eligibleCoachesAtSave.find(c=>String(c.id)===String(fd.get("coachId")));const all=sessions(),id=sessionKey(t.id,date);if(form.dataset.oldSessionId&&form.dataset.oldSessionId!==id){const oldAt=all.findIndex(x=>x.id===form.dataset.oldSessionId);if(oldAt>=0)all.splice(oldAt,1);}const record={id,trainingId:t.id,date,cat:t.cat,team:t.team,day:t.day,time:t.time,duration:t.dur,venue:t.venue,coachId:selectedCoach?.id||null,coach:selectedCoach?.name||(fd.get("coachId")==="legacy"?form.dataset.legacyCoach||"":""),objective:sp(fd.get("objective")).slice(0,180),exercises:String(fd.get("exercises")||"").trim().slice(0,1800),qualities,updatedAt:new Date().toISOString()};
        const at=all.findIndex(x=>x.id===id);if(at>=0)all[at]=record;else all.push(record);
        if(!store.set("trainingSessions",all))return;
        const history=store.get("trainingLoadHistory",[]).filter(x=>x.id!==id);history.push({id,date,cat:t.cat,day:t.day,time:t.time,data:qualities,coachId:record.coachId,coach:record.coach,objective:record.objective});store.set("trainingLoadHistory",history);
        $("fm-session-dialog").close();draw();toast("Séance enregistrée. Prépare maintenant l’appel des joueurs.");
      });
      $("fv").addEventListener("change",draw);
      $("add").addEventListener("click",()=>dialog("Ajouter un entraînement",TF,{day:"Lundi",time:"18:00",dur:90,cat:Array.isArray(scopeCategories)?(scopeCategories[0]||"U13"):"U13",team:scopeTeams.length?scopeTeams[0]:"Équipe 1",venue:VENUES[0].n},vT(null),o=>{T.push({id:nextId(rawT),...pt(o)});saveT();draw();toast("Entraînement ajouté.");}));
      $("tbl").addEventListener("click",e=>{
        const b=e.target.closest("button");if(!b)return;
        if(b.dataset.planNew!==undefined){const t=T.find(x=>String(x.id)===b.dataset.planNew);if(t)openSession(t,null);return;}
        const id=b.dataset.e??b.dataset.d,t=T.find(x=>String(x.id)===String(id));if(!t)return;
        if(b.dataset.e!==undefined)dialog("Modifier l'entraînement",TF,t,vT(t),o=>{Object.assign(t,pt(o));saveT();draw();});
        else if(confirm("Supprimer cet entraînement ("+t.cat+", "+t.day+" "+t.time+") ?")){T.splice(T.indexOf(t),1);saveT();draw();}
      });
      $("session-list").addEventListener("click",e=>{const b=e.target.closest("button[data-plan]");if(!b)return;const session=sessions().find(x=>x.id===b.dataset.plan),t=session&&T.find(x=>String(x.id)===String(session.trainingId));if(session&&t)openSession(t,session);});
      draw();
    },
    contacts() {
      const CF = [{ n: "name", l: "Nom", t: "text", r: 1, w: 1 }, { n: "role", l: "Rôle", t: "select", o: ROLES }, { n: "cat", l: "Catégorie", t: "select", o: ["Toutes", ...CATS] }, { n: "phone", l: "Téléphone", t: "tel" }, { n: "email", l: "E-mail", t: "email" }];
      const dg = s => String(s).replace(/\D/g, ""), pc = o => ({ name: sp(o.name), role: o.role, cat: o.cat === "Toutes" ? "" : o.cat, phone: sp(o.phone), email: sp(o.email) });
      const vC = cur => o => {
        const n = norm(o.name), ph = sp(o.phone), em = sp(o.email);
        if (!n) return "Le nom est obligatoire."; if (!ph && !em) return "Renseigne un téléphone ou un e-mail.";
        if (ph && (!PH.test(ph) || dg(ph).length < 2 || dg(ph).length > 15)) return "Numéro de téléphone invalide."; if (em && !EM.test(em)) return "Adresse e-mail invalide.";
        const d = C.find(c => c !== cur && ((norm(c.name) === n && c.role === o.role) || (ph && c.phone && dg(c.phone) === dg(ph)) || (em && c.email && c.email.toLowerCase() === em.toLowerCase())));
        return d ? "Ce contact existe déjà (« " + d.name + " »)." : "";
      };
      const f = { q: "", r: "Tous", c: "Toutes" };
      main.innerHTML = `<h1>Contacts</h1>${guide("Centraliser les contacts","Ajoute les personnes utiles au club avec leur rôle, leur catégorie et au moins un moyen de contact.","Utilise les filtres pour retrouver rapidement un entraîneur ou un contact d’urgence.")}<div class="bar"><input type="search" id="q" placeholder="Rechercher un contact" aria-label="Rechercher un contact"><select id="fr" aria-label="Rôle"><option>Tous</option>${opts(ROLES)}</select><select id="fc" aria-label="Catégorie"><option>Toutes</option>${opts(CATS)}</select><button class="btn" id="add" type="button">Ajouter un contact</button></div><p id="count" class="note" role="status"></p><div id="tbl"></div>`;
      const draw = () => {
        const q = norm(f.q), L = C.filter(c => (f.r === "Tous" || c.role === f.r) && (f.c === "Toutes" || !c.cat || c.cat === f.c) && norm(c.name + " " + c.role).includes(q)).sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.name.localeCompare(b.name));
        $("count").textContent = L.length + " contact" + (L.length > 1 ? "s" : "");
        $("tbl").innerHTML = L.length ? tbl(["Nom", "Rôle", "Cat.", "Téléphone", "E-mail", ""], L.map(c => `<tr class="contact-row" data-contact-id="${c.id}" tabindex="0" role="button"><td>${esc(c.name)}</td><td>${c.role}</td><td>${c.cat || "Toutes"}</td><td>${c.phone ? `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a>` : ""}</td><td>${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ""}</td><td class="act"><button type="button" class="lnk" data-e="${c.id}">Modifier</button><button type="button" class="lnk del" data-d="${c.id}">Supprimer</button></td></tr>`).join("")) : `<p class="note">Aucun contact ne correspond.</p>`;
      };
      $("q").addEventListener("input", e => { f.q = e.target.value; draw(); });
      $("fr").addEventListener("change", e => { f.r = e.target.value; draw(); });
      $("fc").addEventListener("change", e => { f.c = e.target.value; draw(); });
      $("add").addEventListener("click", () => dialog("Ajouter un contact", CF, { role: "Entraîneur", cat: "Toutes", phone: "", email: "" }, vC(null), o => { C.push({ id: nextId(rawC), ...pc(o) }); saveC(); draw(); toast("Contact ajouté."); }));
      $("tbl").addEventListener("click", e => {
        const row=e.target.closest("tr[data-contact-id]"); if(row&&!e.target.closest("button,a,input,select")){const edit=row.querySelector("button[data-e]");if(edit){edit.click();return;}}
        const b = e.target.closest("button"); if (!b) return;
        const id = b.dataset.e ?? b.dataset.d, c = C.find(x => String(x.id) === String(id)); if (!c) return;
        if (b.dataset.e !== undefined) dialog("Modifier le contact", CF, { ...c, cat: c.cat || "Toutes" }, vC(c), o => { Object.assign(c, pc(o)); saveC(); draw(); });
        else if (confirm("Supprimer " + c.name + " ?")) { C.splice(C.indexOf(c), 1); saveC(); draw(); }
      });
      $("tbl").addEventListener("keydown", e => { const row=e.target.closest("tr[data-contact-id]"); if(row&&(e.key==="Enter"||e.key===" ")){e.preventDefault();const edit=row.querySelector("button[data-e]");if(edit)edit.click();} });
      draw();
    },
    parametres() {
      main.innerHTML = `<h1>Paramètres</h1>${guide("Réglages et remise à zéro","Le club démarre sans joueur, entraîneur, match, séance ou contact fictif. Ajoute tes propres informations au fur et à mesure.","La remise à zéro supprime les données métier de cet appareil, y compris les fiches, les historiques et les fichiers joints. Cette action est définitive.")}<label class="field">Nom du club<input type="text" id="club" maxlength="40"></label><button id="save" class="btn" type="button">Enregistrer</button> <button id="reset" class="btn alt" type="button">Tout réinitialiser</button><p id="msg" class="note" role="status"></p>`;
      $("club").value = club;
      $("save").addEventListener("click", () => { const v = sp($("club").value) || DEF_CLUB; if (store.set("club", v)) { $("logo").textContent = v; $("navname").textContent = v; $("msg").textContent = "Enregistré sur cet appareil."; } });
      const resetButton = $("reset");
      resetButton.addEventListener("click", async () => {
        if (!confirm("ATTENTION : supprimer tous les joueurs, entraîneurs, matchs, présences, convocations, séances, contacts, documents et historiques de cet appareil ?")) return;
        if (!confirm("Dernière confirmation : cette suppression est définitive et ne peut pas être annulée sans sauvegarde préalable.")) return;
        resetButton.disabled = true;
        $("msg").textContent = "Suppression des fichiers et des données en cours…";
        const idbDeleted = await new Promise(resolve => {
          if (!("indexedDB" in window)) return resolve(true);
          const req = indexedDB.deleteDatabase("mimouni-foot-documents");
          req.onsuccess = () => resolve(true);
          req.onerror = () => resolve(false);
          req.onblocked = () => resolve(false);
        });
        if (!idbDeleted) {
          resetButton.disabled = false;
          $("msg").textContent = "Le stockage des documents est encore utilisé par un autre onglet. Ferme les autres onglets MIMOUNI Gestion puis recommence.";
          return;
        }
        const keys = ["players","matches","trainings","contacts","coaches","pres","attendance","attendanceMatchLinks","conv","convocaCampaigns","docs","documentFiles","evaluations","matchDetails","trainingPlans","trainingLoad","trainingLoadHistory","trainingSessions","transportPlans","transportVehicles","playerJourney","playerInjuries","playerGoals","seasonHistory","injuries","payments","events","announcements","journal","pendingSync","lastSync","club","presCat","presTeam","convCat","convTeam","docCat","injuriesMigratedToPlayerInjuries","paymentsLinkedToPlayers"];
        keys.forEach(key => localStorage.removeItem(key));
        const legacy = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && (key.startsWith("fm-") || key.startsWith("sb-"))) legacy.push(key);
        }
        legacy.forEach(key => localStorage.removeItem(key));
        location.reload();
      });
    },
    export() {
      main.innerHTML = `<h1>Export</h1>${guide("Exporter et sauvegarder les données","Les CSV sont des extractions par module : le CSV Joueurs contient le profil et les coordonnées, sans les notes médicales. Le JSON conserve les formulaires structurés, les feuilles de match, évaluations, préparations, entraîneurs, historiques, cotisations, blessures, événements, annonces et comptes.","Le JSON contient des données personnelles, des informations médicales et les codes des comptes : protège ce fichier. Les fichiers PDF et images joints restent dans le navigateur et ne sont pas intégrés à la sauvegarde JSON ; télécharge-les séparément avant de changer d’appareil.")}<div class="bar"><button id="dp" class="btn" type="button">Joueurs (CSV)</button><button id="dm" class="btn" type="button">Matchs (CSV)</button><button id="dmd" class="btn" type="button">Feuilles de match (CSV)</button><button id="dr" class="btn" type="button">Présences (CSV)</button><button id="dt" class="btn" type="button">Entraînements (CSV)</button><button id="dl" class="btn" type="button">Charges par caractéristique (CSV)</button><button id="dc" class="btn" type="button">Contacts (CSV)</button><button id="di" class="btn" type="button">Blessures (CSV)</button><button id="dpa" class="btn" type="button">Cotisations (CSV)</button><button id="de" class="btn" type="button">Événements (CSV)</button><button id="da" class="btn" type="button">Annonces (CSV)</button><button id="dj" class="btn alt" type="button">Sauvegarde complète (JSON)</button></div><h2>Restaurer une sauvegarde</h2><input type="file" id="imp" accept=".json,application/json" aria-label="Fichier de sauvegarde"><p id="msg" class="note" role="status"></p>`;
      const idn = id => (P.find(p => String(p.id) === String(id)) || {}).name;
      $("dp").addEventListener("click", () => download("joueurs.csv", csv([["Catégorie", "Équipe", "N°", "Joueur", "Poste", "Statut", "Date de naissance", "Lieu de naissance", "N° licence", "Pied fort", "Poste secondaire", "Taille (cm)", "Poids (kg)", "Adresse", "Code postal", "Ville", "Parent 1", "Téléphone parent 1", "E-mail parent 1", "Parent 2", "Téléphone parent 2", "E-mail parent 2", "Contact urgence", "Téléphone urgence", "Notes", "Buts", "Passes", "Jaunes", "Rouges", "Minutes"], ...P.map(p => [p.cat, p.team, p.num, p.name, p.pos, p.status, p.birthDate, p.birthPlace, p.licenseNumber, p.strongFoot, p.secondaryPos, p.heightCm, p.weightKg, p.address, p.postalCode, p.city, p.parent1Name, p.parent1Phone, p.parent1Email, p.parent2Name, p.parent2Phone, p.parent2Email, p.emergencyName, p.emergencyPhone, p.notes, p.g, p.a, p.y, p.r, p.m])]), "text/csv", 1));
      $("dm").addEventListener("click", () => download("matchs.csv", csv([["Date", "Heure", "Catégorie", "Équipe", "Compétition", "Adversaire", "Lieu", "Nos buts", "Buts adverses"], ...M.map(m => [m.date, m.time, m.cat, m.team, m.comp, m.opp, m.home ? "Domicile" : "Extérieur", m.sf ?? "", m.sa ?? ""])]), "text/csv", 1));
      $("dmd").addEventListener("click", () => { const details=store.get("matchDetails",{}),rows=[["ID match","Date","Catégorie","Équipe","Adversaire","Joueur ID","Joueur","Rôle","Poste","Minutes","Buts","Passes décisives","Cartons jaunes","Cartons rouges","Note /10","Formation","Entraîneur","Capitaine","Objectif","Bilan tactique","Compte-rendu"]];Object.keys(details).forEach(id=>{const m=M.find(x=>String(x.id)===String(id)),detail=details[id]||{};(Array.isArray(detail.players)?detail.players:[]).forEach(p=>{const player=P.find(x=>String(x.id)===String(p.playerId));rows.push([id,m?.date||"",m?.cat||"",m?.team||"",m?.opp||"",p.playerId,player?.name||"",p.role||"",p.position||"",p.minutes??"",p.goals??"",p.assists??"",p.yellow??"",p.red??"",p.rating??"",detail.formation||"",detail.coach||"",detail.captain??"",detail.objective||"",detail.tactics||"",detail.report||""]);});});download("feuilles-de-match.csv",csv(rows),"text/csv",1); });
      $("dr").addEventListener("click", () => { const att = store.get("attendance", {}), legacy = store.get("pres", {}), links=store.get("attendanceMatchLinks",{}),rows = []; Object.keys(att).sort().forEach(k => { const parts = k.split("|"), kind = parts[0], cat = parts[1], team = parts.length === 4 ? parts[2] : "Toutes les équipes", date = parts[parts.length - 1],matchId=links[k]||"",match=M.find(m=>String(m.id)===String(matchId)); Object.entries(att[k] || {}).forEach(([id, status]) => { if (idn(+id)) rows.push([date, kind, cat, team, idn(+id), status, match?.opp||"",matchId]); }); }); Object.keys(legacy).sort().forEach(k => { const [cat, date] = k.split("|"); const covered = Object.keys(att).some(a => { const p = a.split("|"); return p[1] === cat && p[p.length - 1] === date; }); if (!covered && Array.isArray(legacy[k])) legacy[k].forEach(id => { if (idn(id)) rows.push([date, "Ancienne feuille", cat, "Toutes les équipes", idn(id), "Présent","",""]); }); }); download("presences.csv", csv([["Date", "Type", "Catégorie", "Équipe", "Joueur", "Statut","Adversaire","ID match"], ...rows]), "text/csv", 1); });
      $("dt").addEventListener("click", () => download("entrainements.csv", csv([["Jour", "Début", "Durée (min)", "Catégorie", "Équipe", "Installation"], ...T.map(t => [t.day, t.time, t.dur, t.cat, t.team, t.venue])]), "text/csv", 1));
      $("dl").addEventListener("click", () => { const plans = store.get("trainingPlans", {}), loads = store.get("trainingLoad", {}), history = store.get("trainingLoadHistory", []), qualities = [["vitesse","Vitesse"],["endurance","Endurance"],["force","Force"],["explosivite","Explosivité"],["coordination","Coordination / agilité"],["mobilite","Mobilité / souplesse"],["controle","Contrôle / conduite"],["dribble","Dribble"],["passes","Passes / conservation"],["finition","Finition / tir"],["defense","Défense / duel"],["tactique","Tactique / placement"],["collectif","Jeu collectif / transitions"],["mental","Mental / concentration"],["gardien","Spécifique gardien"]]; const rows = [["Date", "Catégorie", "Jour", "Heure", "Caractéristique", "Durée (min)", "Entraîneur", "Objectif"]]; const entries = Array.isArray(history) ? history.slice() : []; const seen = new Set(entries.map(e => String(e.id) + "|" + e.date)); Object.keys(loads).forEach(id => { const p = plans[id] || {}, t = T.find(x => String(x.id) === String(id)); if (t && p.date && !seen.has(String(id) + "|" + p.date)) entries.push({ id, date: p.date, cat: t.cat, day: t.day, time: t.time, data: loads[id], coach: p.coach || "", objective: p.objective || "" }); }); entries.forEach(e => { qualities.forEach(q => { const n = Number((e.data || {})[q[0]] || 0); if (n > 0) rows.push([e.date || "", e.cat || "", e.day || "", e.time || "", q[1], n, e.coach || "", e.objective || ""]); }); }); download("charges-par-caracteristique.csv", csv(rows), "text/csv", 1); });
      $("dc").addEventListener("click", () => download("contacts.csv", csv([["Nom", "Rôle", "Catégorie", "Téléphone", "E-mail"], ...C.map(c => [c.name, c.role, c.cat || "Toutes", c.phone, c.email])]), "text/csv", 1));
      $("di").addEventListener("click", () => download("blessures.csv", csv([["Joueur", "Catégorie", "Type", "Depuis", "Retour prévu"], ...store.get("injuries", []).map(i => [i.player, i.cat, i.type, i.since, i.return])]), "text/csv", 1));
      $("dpa").addEventListener("click", () => download("cotisations.csv", csv([["Joueur", "Catégorie", "Type", "Montant (€)", "Statut", "Date"], ...store.get("payments", []).map(p => [p.player, p.cat, p.type, p.amount, p.status, p.date])]), "text/csv", 1));
      $("de").addEventListener("click", () => download("evenements.csv", csv([["Nom", "Date", "Type", "Catégories", "Catégories (IDs)", "Participants", "Joueurs (IDs)"], ...store.get("events", []).map(e => [e.name, e.date, e.type, e.categories, Array.isArray(e.categoryList) ? e.categoryList.join("; ") : "", e.participants, Array.isArray(e.participantIds) ? e.participantIds.join("; ") : ""])]), "text/csv", 1));
      $("da").addEventListener("click", () => download("annonces.csv", csv([["Titre", "Message", "Date", "Auteur", "Catégories ciblées", "Équipes ciblées"], ...store.get("announcements", []).map(a => [a.title, a.message, a.date, a.author, Array.isArray(a.categories) ? a.categories.join("; ") : "", Array.isArray(a.teams) ? a.teams.join("; ") : ""])]), "text/csv", 1));
      const currentAccount = window.FootManagerAuth && FootManagerAuth.getCurrentUser();
      if (!currentAccount || currentAccount.role !== "admin") { $("dj").hidden = true; $("imp").hidden = true; $("di").hidden = true; $("msg").textContent = "La sauvegarde complète et l’export des blessures sont réservés à l’administrateur."; }
      $("dj").addEventListener("click", () => download("sauvegarde-" + today() + ".json", JSON.stringify({ v: 8, club, accounts: store.get("accounts", []), coaches: store.get("coaches", {items:[]}), seasonHistory: store.get("seasonHistory", []), players: P, matches: M, trainings: T, contacts: C, pres: store.get("pres", {}), attendance: store.get("attendance", {}), attendanceMatchLinks: store.get("attendanceMatchLinks", {}), conv: store.get("conv", {}), convocaCampaigns: store.get("convocaCampaigns", {}), docs: store.get("docs", {}), evaluations: store.get("evaluations", {}), matchDetails: store.get("matchDetails", {}), trainingPlans: store.get("trainingPlans", {}), trainingLoad: store.get("trainingLoad", {}), trainingLoadHistory: store.get("trainingLoadHistory", []), trainingSessions: store.get("trainingSessions", []), transportPlans: store.get("transportPlans", {}), transportVehicles: store.get("transportVehicles", []), playerJourney: store.get("playerJourney", {}), playerInjuries: store.get("playerInjuries", {}), playerGoals: store.get("playerGoals", {}), injuries: store.get("injuries", []), payments: store.get("payments", []), events: store.get("events", []), announcements: store.get("announcements", []), journal: store.get("journal", []), pendingSync: store.get("pendingSync", []), lastSync: store.get("lastSync", ""), convCat: store.get("convCat", "U6"), convTeam: store.get("convTeam", "Toutes les équipes"), presCat: store.get("presCat", "U6"), presTeam: store.get("presTeam", "Toutes les équipes"), docCat: store.get("docCat", "U6") }, null, 1), "application/json", 0));
      $("imp").addEventListener("change", async e => {
        const file = e.target.files[0]; if (!file) return;
        try {
          const j = JSON.parse(await file.text()); if (!Array.isArray(j.players) || !Array.isArray(j.matches)) throw 0;
          if (!confirm("Remplacer les données actuelles par cette sauvegarde ? Les fichiers joints déjà présents sur cet appareil seront supprimés, car ils ne sont pas inclus dans le JSON.")) { e.target.value = ""; return; }
          const docsDeleted = await new Promise(resolve => {
            if (!("indexedDB" in window)) return resolve(true);
            const req = indexedDB.deleteDatabase("mimouni-foot-documents");
            req.onsuccess = () => resolve(true);
            req.onerror = () => resolve(false);
            req.onblocked = () => resolve(false);
          });
          if (!docsDeleted) { $("msg").textContent = "Le stockage des documents est utilisé par un autre onglet. Ferme les autres onglets MIMOUNI Gestion puis recommence."; e.target.value = ""; return; }
          store.set("documentFiles", []);
          store.set("players", cloneRows(j.players)); store.set("matches", cloneRows(j.matches)); store.set("trainings", Array.isArray(j.trainings) ? cloneRows(j.trainings) : []); store.set("contacts", Array.isArray(j.contacts) ? cloneRows(j.contacts) : []);
          ["pres", "attendance", "attendanceMatchLinks", "conv", "convocaCampaigns", "docs", "evaluations", "matchDetails", "trainingPlans", "trainingLoad", "transportPlans", "playerJourney", "playerInjuries", "playerGoals"].forEach(k => store.set(k, j[k] && typeof j[k] === "object" && !Array.isArray(j[k]) ? j[k] : {}));
          store.set("trainingLoadHistory", Array.isArray(j.trainingLoadHistory) ? j.trainingLoadHistory : []);
          store.set("trainingSessions", Array.isArray(j.trainingSessions) ? j.trainingSessions : []);
          store.set("transportVehicles", Array.isArray(j.transportVehicles) ? j.transportVehicles : []);
          if (Array.isArray(j.accounts)) store.set("accounts", j.accounts);
          ["injuries","payments","events","announcements","journal","pendingSync"].forEach(k => { if (Array.isArray(j[k])) store.set(k, j[k]); });
          ["convCat","convTeam","presCat","presTeam","docCat"].forEach(k => { if (typeof j[k] === "string") store.set(k, j[k]); });
          if (typeof j.lastSync === "string") store.set("lastSync", j.lastSync);
          localStorage.removeItem("currentUser");
          store.set("coaches", Array.isArray(j.coaches) ? {items:j.coaches} : (j.coaches && typeof j.coaches === "object" ? j.coaches : {items:[]}));
          store.set("seasonHistory", Array.isArray(j.seasonHistory) ? j.seasonHistory : []);
          if (typeof j.club === "string") store.set("club", sp(j.club).slice(0, 40) || DEF_CLUB);
          location.reload();
        } catch (_) { $("msg").textContent = "Fichier invalide."; e.target.value = ""; }
      });
    }
  };
  const pageAliases = { player: "fiche-joueur", matches: "matchs", settings: "parametres" };
  const renderPage = pageAliases[page] || page;
  if (pages[renderPage]) {
    try {
      pages[renderPage]();
    } catch (error) {
      console.error("[Foot Manager] Erreur de rendu de la page " + renderPage, error);
      const target = document.getElementById("main");
      if (target) {
        target.innerHTML = '<section style="margin:20px auto;max-width:760px;padding:20px;border:1px solid #e6b6b6;border-radius:14px;background:#fff7f7;color:#742b2b"><h1>Erreur d’affichage de la page</h1><p>Le moteur a démarré, mais une erreur empêche cette page de s’afficher.</p><p><strong>Page :</strong> ' + String(renderPage).replace(/[&<>"]/g, function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}) + '</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px">' + String(error && (error.stack || error.message) || error).replace(/[&<>"]/g, function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}) + '</pre><p>Les données enregistrées ne sont pas supprimées. Transmets une capture de ce diagnostic.</p></section>';
      }
    }
  }
  function applyRoleAccess(){
    const user = window.FootManagerAuth && window.FootManagerAuth.getCurrentUser();
    const role = user ? user.role : "guest";
    const allowedFiles = role === "entraineur"
      ? ["index.html","categories.html","fiche-joueur.html","progression.html","matchs.html","presences.html","convocations.html","calendrier.html","annonces.html","blessures.html","transport.html","terrains.html","mon-compte.html"]
      : role === "secretariat"
        ? ["documents.html","contacts.html","export.html","cotisations.html","evenements.html","annonces.html","mon-compte.html"]
        : role === "admin" ? null : ["comptes.html"];
    document.querySelectorAll("#menu .nav-card").forEach(a => {
      if (allowedFiles) a.hidden = !allowedFiles.includes(a.getAttribute("href"));
    });
    if (allowedFiles && !allowedFiles.includes(currentFile)) {
      location.replace(allowedFiles.includes("index.html") ? "index.html" : (allowedFiles[0] || "login.html"));
    }
  }
  applyRoleAccess();
  // Synchronisation entre onglets
  window.addEventListener("storage", e => {
    if (e.storageArea === localStorage && pages[renderPage]) { loadAll(); pages[renderPage](); }
  });
  // Manifeste installable et indication de connexion.
  const pwaManifest = document.createElement("link");
  pwaManifest.rel = "manifest"; pwaManifest.href = "manifest.webmanifest"; document.head.appendChild(pwaManifest);
  const theme = document.createElement("meta");
  theme.name = "theme-color"; theme.content = "#2FAEE0"; document.head.appendChild(theme);
  const statusBar = document.createElement("div");
  statusBar.id = "app-status"; statusBar.setAttribute("role", "status");
  statusBar.style.cssText = "position:fixed;bottom:0;left:0;right:0;z-index:90;padding:7px 12px;text-align:center;font:12px system-ui;background:#eef7fb;color:#24546b;border-top:1px solid #d5e8f1";
  const updateStatus = () => { statusBar.textContent = (navigator.onLine ? "En ligne" : "Hors ligne") + " · Données enregistrées sur cet appareil"; };
  updateStatus(); document.body.appendChild(statusBar);
  window.addEventListener("online", updateStatus); window.addEventListener("offline", updateStatus);
  // Mise en cache pour utilisation hors connexion (PWA)
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => { navigator.serviceWorker.getRegistrations().then(regs => Promise.all(regs.filter(reg => [reg.active, reg.waiting, reg.installing].some(worker => worker && new URL(worker.scriptURL).pathname.endsWith("/sw.js"))).map(reg => reg.unregister()))).then(() => navigator.serviceWorker.register("./service-worker.js")).catch(() => {}); }, { once: true });
  }
})();
