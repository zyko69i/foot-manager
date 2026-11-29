(function () {
  const NAV = [["index.html","Tableau de bord"],["categories.html","Catégories"],["progression.html","Progression joueurs"],["comptes.html","Comptes & accès"],["matchs.html","Matchs"],["presences.html","Présences"],["convocations.html","Convocations"],["documents.html","Documents"],["terrains.html","Terrains"],["contacts.html","Contacts"],["parametres.html","Paramètres"],["export.html","Export"]];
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
  const PRE = ["Adam","Yanis","Lucas","Nathan","Ilyes","Hugo","Rayan","Enzo","Mathis","Noa","Karim","Tom","Léo","Sofiane","Axel","Malik","Ethan","Jules","Samy","Nolan"];
  const NOM = ["Martin","Bernard","Dubois","Moreau","Laurent","Simon","Michel","Lefebvre","Leroy","Roux","David","Bertrand","Morel","Fournier","Girard","Bonnet","Dupont","Lambert","Fontaine","Rousseau"];

  // ---------- Utilitaires ----------
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&", "<": "<", ">": ">", '"': """, "'": "&#39;" }[c]));
  const opts = (list, sel) => list.map(o => `<option${o === sel ? " selected" : ""}>${esc(o)}</option>`).join("");
  const sp = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  const norm = s => sp(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const int = (v, max) => { const n = Math.trunc(+v); return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0; };
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(new Date(s)) && s >= "2000-01-01" && s <= "2100-12-31";
  const fdate = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }); };
  const nextId = a => a.reduce((m, x) => Math.max(m, x.id), -1) + 1;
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
  const cleanP = (p, i) => ({ id: Number.isInteger(p.id) ? p.id : i, cat: CATS.includes(p.cat) ? p.cat : "U6", team: TEAM_NAMES.includes(p.team) ? p.team : "", name: sp(p.name).slice(0, 60) || "Joueur", status: STAT.includes(p.status) ? p.status : "Actif", pos: POS.includes(p.pos) ? p.pos : "Non défini", num: p.num >= 1 && p.num <= 99 ? Math.trunc(p.num) : null, g: int(p.g, 999), a: int(p.a, 999), m: int(p.m, 9999), y: int(p.y, 99), r: int(p.r, 99) });
  const cleanM = (m, i) => { const ok = m.sf != null && m.sf !== "" && m.sa != null && m.sa !== ""; return { id: Number.isInteger(m.id) ? m.id : i, date: validDate(m.date) ? m.date : today(), time: /^\d{2}:\d{2}$/.test(m.time || "") ? m.time : "", cat: CATS.includes(m.cat) ? m.cat : "U13", team: TEAM_OPTIONS.includes(m.team) ? m.team : "Toutes les équipes", opp: sp(m.opp).slice(0, 60) || "Adversaire", home: m.home !== false, comp: COMP.includes(m.comp) ? m.comp : "Championnat", sf: ok ? int(m.sf, 99) : null, sa: ok ? int(m.sa, 99) : null }; };
  const hm = s => /^\d{2}:\d{2}$/.test(s || "") ? +s.slice(0, 2) * 60 + +s.slice(3) : null;
  const fm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  const cleanT = (t, i) => ({ id: Number.isInteger(t.id) ? t.id : i, day: DAYS.includes(t.day) ? t.day : "Lundi", time: hm(t.time) === null ? "18:00" : t.time, dur: Math.min(Math.max(int(t.dur, 300), 15), 300), venue: VENUES.some(v => v.n === t.venue) ? t.venue : VENUES[0].n, cat: CATS.includes(t.cat) ? t.cat : "U6", team: TEAM_OPTIONS.includes(t.team) ? t.team : "Toutes les équipes" });
  const cleanC = (c, i) => ({ id: Number.isInteger(c.id) ? c.id : i, name: sp(c.name).slice(0, 60) || "Contact", role: ROLES.includes(c.role) ? c.role : "Autre", cat: CATS.includes(c.cat) ? c.cat : "", phone: PH.test(sp(c.phone)) ? sp(c.phone) : "", email: EM.test(sp(c.email)) ? sp(c.email).slice(0, 80) : "" });
  const seedContacts = () => [{ id: 0, name: "SAMU", role: "Urgence", cat: "", phone: "15", email: "" }, { id: 1, name: "Pompiers", role: "Urgence", cat: "", phone: "18", email: "" }, { id: 2, name: "Numéro d'urgence européen", role: "Urgence", cat: "", phone: "112", email: "" }];
  function fillNums(list) { CATS.forEach(c => { const used = new Set(list.filter(p => p.cat === c && p.num).map(p => p.num)); list.filter(p => p.cat === c && !p.num).forEach(p => { let n = 1; while (used.has(n)) n++; p.num = n; used.add(n); }); }); }
  function seedPlayers() {
    const out = []; let g = 0;
    CATS.forEach((c, ci) => { for (let i = 0; i < 20; i++, g++) { const m = g % 13, pos = i < 2 ? "Gardien" : i < 8 ? "Défenseur" : i < 14 ? "Milieu" : "Attaquant";
      out.push({ id: g, cat: c, name: PRE[i] + " " + NOM[(i * 7 + ci * 3) % 20], status: (m === 3 || m === 8) ? "Blessé" : m === 11 ? "Suspendu" : "Actif", pos, num: i + 1, g: pos === "Gardien" ? 0 : (g * 7) % 9, a: (g * 5) % 7, m: (g * 37) % 900, y: (g * 3) % 4, r: g % 17 === 0 ? 1 : 0 }); } });
    return out;
  }
  const seedMatches = () => [
    { id: 0, date: "2026-11-15", time: "10:30", cat: "U13", opp: "AS Marseille Nord", home: true, comp: "Championnat", sf: 3, sa: 1 },
    { id: 1, date: "2026-11-22", time: "15:00", cat: "U15", opp: "FC Littoral", home: false, comp: "Championnat", sf: 0, sa: 2 },
    { id: 2, date: "2026-12-06", time: "10:00", cat: "U11", opp: "US Calanques", home: true, comp: "Coupe", sf: null, sa: null },
    { id: 3, date: "2026-12-13", time: "14:30", cat: "U17", opp: "Olympique Sud", home: false, comp: "Amical", sf: null, sa: null }
  ];
  let P, M, T, C;
  const saveP = () => store.set("players", P), saveM = () => store.set("matches", M), saveT = () => store.set("trainings", T), saveC = () => store.set("contacts", C);
  function normalizeTeams(players){const counts={};players.forEach(p=>{if(p.team){const k=p.cat+"|"+p.team;counts[k]=(counts[k]||0)+1;}});players.forEach(p=>{if(!TEAM_NAMES.includes(p.team)||(counts[p.cat+"|"+p.team]||0)>TEAM_LIMIT){const target=TEAM_NAMES.find(t=>(counts[p.cat+"|"+t]||0)<TEAM_LIMIT);if(target){if(p.team){const old=p.cat+"|"+p.team;counts[old]=Math.max(0,(counts[old]||1)-1);}p.team=target;const k=p.cat+"|"+target;counts[k]=(counts[k]||0)+1;}else p.team="";}});}
  const firstAvailableTeam=(cat,exclude)=>TEAM_NAMES.find(t=>P.filter(p=>p!==exclude&&p.cat===cat&&p.team===t).length<TEAM_LIMIT)||TEAM_NAMES[5];
  function loadAll(save) {
    const p = store.get("players", null), m = store.get("matches", null);
    P = Array.isArray(p) ? p.map(cleanP) : seedPlayers(); normalizeTeams(P); fillNums(P);
    M = Array.isArray(m) ? m.map(cleanM) : seedMatches();
    const t = store.get("trainings", null), c = store.get("contacts", null);
    T = Array.isArray(t) ? t.map(cleanT) : []; C = localStorage.getItem("fm-cloud-role")==="coach" ? [] : Array.isArray(c) ? c.map(cleanC) : seedContacts();
    if (save) { saveP(); saveM(); saveT(); saveC(); }
  }
  const journeyDb = () => store.get("playerJourney", {});
  function recordJourneyEvent(playerId, event) {
    const all = journeyDb(), entries = Array.isArray(all[playerId]) ? all[playerId] : [];
    entries.push({ id: "journey-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7), date: validDate(event.date) ? event.date : today(), category: CATS.includes(event.category) ? event.category : "", type: event.type || "other", title: sp(event.title).slice(0, 100) || "Événement du parcours", notes: sp(event.notes).slice(0, 1000) });
    all[playerId] = entries.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    store.set("playerJourney", all);
  }
  function purge(id) {
    const md = store.get("matchDetails", {}); Object.keys(md).forEach(mid => { if (Array.isArray(md[mid].players)) md[mid].players = md[mid].players.filter(x => x.playerId !== id); }); store.set("matchDetails", md);
    ["pres", "conv"].forEach(k => { const o = store.get(k, {}); Object.keys(o).forEach(c => { o[c] = o[c].filter(i => i !== id); }); store.set(k, o); });
    const dc = store.get("docs", {}); delete dc[id]; store.set("docs", dc);
    const ev = store.get("evaluations", {}); delete ev[id]; store.set("evaluations", ev);
    ["playerInjuries","playerGoals"].forEach(k => { const x=store.get(k,{}); delete x[id]; store.set(k,x); });
    const journey = journeyDb(); delete journey[id]; store.set("playerJourney", journey);
  }
  const done = m => m.sf !== null && m.sa !== null;
  const res = m => m.sf > m.sa ? "V" : m.sf < m.sa ? "D" : "N";
  const RB = { V: "Actif", N: "Suspendu", D: "Blessé" };
  loadAll(true);

  alert("RESTORE_PARTIAL - contact support");
})();
