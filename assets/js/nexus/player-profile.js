(function (root) {
  "use strict";
  var VERSION = "1.0.0";
  function read(key, fallback) {
    try { var raw = root.localStorage.getItem(key); return raw == null ? fallback : JSON.parse(raw); }
    catch (_) { return fallback; }
  }
  function arr(value) { return Array.isArray(value) ? value : []; }
  function obj(value) { return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];
    });
  }
  function getPlayerReport(playerId) {
    var auth = root.FootManagerAuth, user = auth && auth.getCurrentUser();
    if (!user || (user.role !== "admin" && user.role !== "entraineur")) return { error: "Compte non autorisé à consulter cette fiche." };
    var players = arr(read("players", []));
    if (typeof auth.filterPlayers === "function") players = auth.filterPlayers(players);
    var player = players.find(function (p) { return String(p.id) === String(playerId); });
    if (!player) return { error: "Joueur introuvable ou hors du périmètre autorisé." };
    var details = obj(read("matchDetails", {})), matches = arr(read("matches", []));
    var evaluations = arr(obj(read("evaluations", {}))[player.id]);
    var attendance = obj(read("attendance", {})), matchRows = [], attendanceRows = [];
    Object.keys(details).forEach(function (matchId) {
      var sheet = obj(details[matchId]);
      arr(sheet.players).forEach(function (entry) {
        if (String(entry.playerId) === String(player.id)) {
          var match = matches.find(function (m) { return String(m.id) === String(matchId); });
          if (match) matchRows.push({match:match,entry:entry});
        }
      });
    });
    Object.keys(attendance).forEach(function (key) {
      var row = obj(attendance[key]);
      if (Object.prototype.hasOwnProperty.call(row, String(player.id))) attendanceRows.push({key:key,status:row[String(player.id)]});
    });
    var present = attendanceRows.filter(function (r) { return r.status === "Présent" || r.status === "En retard"; }).length;
    var issues = [];
    if (!String(player.name || "").trim()) issues.push("Nom du joueur manquant.");
    if (!player.cat) issues.push("Catégorie non renseignée.");
    if (!player.team) issues.push("Équipe non renseignée.");
    if (!player.birthDate) issues.push("Date de naissance non renseignée.");
    if (!player.licenseNumber) issues.push("Numéro de licence non renseigné.");
    if (!evaluations.length) issues.push("Aucune évaluation individuelle enregistrée.");
    if (!matchRows.length) issues.push("Aucune feuille de match individuelle reliée à ce joueur.");
    if (!attendanceRows.length) issues.push("Aucune présence individuelle saisie.");
    var totals = matchRows.reduce(function (sum, row) {
      ["goals","assists","minutes"].forEach(function (key) {
        var n = Number(row.entry[key]);
        if (Number.isFinite(n) && n > 0) sum[key] += n;
      });
      return sum;
    }, {goals:0,assists:0,minutes:0});
    var latest = evaluations.slice().sort(function (a,b) { return String(b.month||"").localeCompare(String(a.month||"")); })[0] || null;
    return {
      playerId:player.id,name:player.name,category:player.cat,team:player.team,position:player.pos,
      matches:matchRows.length,goals:totals.goals,assists:totals.assists,minutes:totals.minutes,
      attendanceCount:attendanceRows.length,attendanceRate:attendanceRows.length ? Math.round(present/attendanceRows.length*100) : null,
      evaluations:evaluations.length,latestEvaluation:latest ? latest.month : null,
      issues:issues,readOnly:true
    };
  }
  function getReport() {
    var params = new URLSearchParams(root.location ? root.location.search : "");
    var id = params.get("id");
    return id ? getPlayerReport(id) : { error:"Ouvre d’abord une fiche joueur pour lancer son analyse individuelle." };
  }
  function getStatus() {
    var report = getReport();
    return {available:true,version:VERSION,mode:"read-only-player-assistant",player:report.name || null,issues:arr(report.issues).length};
  }
  function mount() {
    if (!root.document || root.document.body.dataset.page !== "player") return;
    if (!(new URLSearchParams(root.location.search)).has("id")) return;
    var main = root.document.querySelector("main");
    if (!main || root.document.getElementById("fm-player-assistant")) return;
    var report = getReport();
    var panel = root.document.createElement("section");
    panel.id = "fm-player-assistant";
    panel.className = "profile-card";
    panel.style.cssText = "margin:16px 0;border:1px solid #cfe2ee;border-left:4px solid #1769a0;background:linear-gradient(145deg,#f4faff,#fff)";
    panel.innerHTML = '<div class="profile-card-head"><div><h2>BOT JOUEUR · assistant individuel</h2><p class="note">Analyse locale de cette fiche à partir des informations réellement enregistrées. Lecture seule : aucune donnée ne sera modifiée.</p></div><strong>NEXUS</strong></div><div id="fm-player-assistant-output" class="profile-record-list"></div><div class="profile-actions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn" id="fm-player-assistant-run">Analyser cette fiche</button><button type="button" class="btn alt" id="fm-player-assistant-check">Vérifier les données</button></div><p class="note" style="margin-top:8px">Assistant spécialisé local, sans IA distante connectée. Il ne crée ni note, ni statistique, ni donnée manquante.</p>';
    var anchor = main.querySelector(".profile-stats") || main.querySelector(".profile-hero");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(panel, anchor.nextSibling);
    else main.insertBefore(panel, main.firstChild);
    var output = panel.querySelector("#fm-player-assistant-output");
    function draw(checkOnly) {
      var current = getReport();
      if (current.error) { output.innerHTML = '<p class="note">'+esc(current.error)+'</p>'; return; }
      var stats = checkOnly
        ? '<p><strong>Contrôle de cohérence terminé.</strong></p>'
        : '<p><strong>Bilan de '+esc(current.name)+'</strong> · '+esc(current.category)+' · '+esc(current.team || "Équipe non renseignée")+'</p><div class="profile-stats"><div class="profile-stat blue"><strong>'+current.matches+'</strong><span>Feuilles de match</span></div><div class="profile-stat green"><strong>'+current.goals+'</strong><span>Buts détaillés</span></div><div class="profile-stat purple"><strong>'+current.minutes+'</strong><span>Minutes détaillées</span></div><div class="profile-stat teal"><strong>'+(current.attendanceRate == null ? "—" : current.attendanceRate+"%")+'</strong><span>Présence saisie</span></div><div class="profile-stat orange"><strong>'+current.evaluations+'</strong><span>Évaluations</span></div></div><p class="note">Dernière évaluation : '+esc(current.latestEvaluation || "Aucune")+' · Passes décisives détaillées : '+current.assists+'</p>';
      var alerts = current.issues.length ? '<ul>'+current.issues.map(function (item) { return '<li>'+esc(item)+'</li>'; }).join("")+'</ul>' : '<p>Aucun manque détecté dans les champs contrôlés.</p>';
      output.innerHTML = stats + '<div><strong>'+current.issues.length+' point(s) à vérifier</strong>'+alerts+'</div>';
    }
    panel.querySelector("#fm-player-assistant-run").addEventListener("click",function(){draw(false);});
    panel.querySelector("#fm-player-assistant-check").addEventListener("click",function(){draw(true);});
    draw(false);
  }
  root.FootManagerPlayerProfile = Object.freeze({version:VERSION,getReport:getReport,getPlayerReport:getPlayerReport,getStatus:getStatus,refresh:getReport,readOnly:true});
  if (root.document) {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded",mount,{once:true});
    else mount();
  }
})(typeof window !== "undefined" ? window : globalThis);
