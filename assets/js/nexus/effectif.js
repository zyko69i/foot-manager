(function (root) {
  "use strict";

  var CATEGORIES = Array.from({ length: 13 }, function (_, i) { return "U" + (i + 6); });
  var TEAMS = Array.from({ length: 6 }, function (_, i) { return "Équipe " + (i + 1); });
  var TEAM_LIMIT = 20;
  var DOC_TYPES = ["Licence", "Certificat médical", "Autorisation parentale", "Règlement signé"];
  var $ = function (id) { return document.getElementById(id); };
  var read = function (key, fallback) {
    try {
      var value = JSON.parse(root.localStorage.getItem(key));
      return value == null ? fallback : value;
    } catch (_) { return fallback; }
  };
  var text = function (value) { return String(value == null ? "" : value); };
  var esc = function (value) {
    return text(value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  function getReport() {
    var players = read("players", []);
    var docs = read("docs", {});
    var files = read("documentFiles", []);
    var allowed = root.FootManagerAuth && typeof root.FootManagerAuth.getAllowedCategories === "function"
      ? root.FootManagerAuth.getAllowedCategories() : null;
    if (!Array.isArray(players)) players = [];
    if (!docs || typeof docs !== "object" || Array.isArray(docs)) docs = {};
    if (!Array.isArray(files)) files = [];
    var visible = Array.isArray(allowed)
      ? players.filter(function (p) { return allowed.indexOf(p.cat) !== -1; })
      : players.slice();
    var issues = [];
    var ids = Object.create(null);
    var names = Object.create(null);
    var licenses = Object.create(null);
    var shirts = Object.create(null);
    var teams = Object.create(null);
    var categories = Object.create(null);
    var missingNumber = 0, missingLicenseDoc = 0, missingLicenseFile = 0, missingBirthDate = 0, missingTeam = 0, missingCategory = 0;

    function issue(code, severity, player, message) {
      issues.push({
        code: code,
        severity: severity,
        playerId: player && player.id != null ? player.id : null,
        playerName: player ? text(player.name) : "",
        category: player ? text(player.cat) : "",
        message: message
      });
    }

    visible.forEach(function (p) {
      var idKey = text(p.id);
      var cat = text(p.cat);
      var team = text(p.team);
      var nameKey = cat + "|" + text(p.name).trim().toLocaleLowerCase("fr");
      var shirtKey = cat + "|" + team + "|" + text(p.num);
      categories[cat] = (categories[cat] || 0) + 1;
      if (ids[idKey]) issue("duplicate-id", "error", p, "Identifiant joueur en double.");
      ids[idKey] = true;
      if (!CATEGORIES.includes(cat)) { missingCategory++; issue("invalid-category", "error", p, "Catégorie inconnue : " + cat + "."); }
      if (!text(p.name).trim()) issue("missing-name", "error", p, "Nom du joueur manquant.");
      if (names[nameKey]) issue("duplicate-name", "warning", p, "Un joueur porte déjà ce nom dans cette catégorie.");
      names[nameKey] = true;

      if (!TEAMS.includes(team)) {
        missingTeam++;
        issue("missing-team", "warning", p, "Joueur sans équipe valide : affectation à vérifier.");
      } else {
        var teamKey = cat + "|" + team;
        teams[teamKey] = (teams[teamKey] || 0) + 1;
      }
      if (Number(p.num) < 1 || Number(p.num) > 99 || !Number.isInteger(Number(p.num))) {
        issue("invalid-shirt", "warning", p, "Numéro de maillot absent ou invalide.");
      } else {
        if (shirts[shirtKey]) issue("duplicate-shirt", "warning", p, "Numéro de maillot déjà utilisé dans cette équipe.");
        shirts[shirtKey] = true;
      }

      var birthDate = text(p.birthDate).trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || isNaN(new Date(birthDate+"T00:00:00").getTime()) || new Date(birthDate+"T00:00:00").toISOString().slice(0,10)!==birthDate) {
        missingBirthDate++;
        issue("invalid-birth-date", "warning", p, "Date de naissance absente ou invalide.");
      }
      var license = text(p.licenseNumber).trim();
      if (!license) {
        missingNumber++;
        issue("missing-license-number", "warning", p, "Numéro de licence non renseigné.");
      } else {
        var licenseKey = license.toLocaleLowerCase("fr");
        if (licenses[licenseKey]) issue("duplicate-license-number", "error", p, "Numéro de licence déjà attribué à un autre joueur.");
        licenses[licenseKey] = true;
      }
      var received = Array.isArray(docs[p.id]) ? docs[p.id] : [];
      var hasFile = files.some(function (file) {
        return String(file.playerId) === String(p.id) && file.type === "Licence";
      });
      if (received.indexOf("Licence") === -1) {
        missingLicenseDoc++;
        issue("missing-license-doc", "warning", p, "Licence non cochée comme reçue dans le suivi administratif.");
      }
      if (!hasFile) {
        missingLicenseFile++;
        issue("missing-license-file", "info", p, "Aucun fichier de licence joint dans l'application.");
      }
    });

    Object.keys(teams).forEach(function (key) {
      if (teams[key] > TEAM_LIMIT) {
        var parts = key.split("|");
        issue("team-over-capacity", "error", null, parts[0] + " · " + parts[1] + " dépasse " + TEAM_LIMIT + " joueurs (" + teams[key] + ").");
      }
    });

    var summary = {
      players: visible.length,
      categories: Object.keys(categories).length,
      teamsUsed: Object.keys(teams).length,
      issues: issues.length,
      errors: issues.filter(function (x) { return x.severity === "error"; }).length,
      warnings: issues.filter(function (x) { return x.severity === "warning"; }).length,
      info: issues.filter(function (x) { return x.severity === "info"; }).length,
      missingLicenseNumber: missingNumber,
      missingLicenseDocument: missingLicenseDoc,
      missingLicenseFile: missingLicenseFile,
      missingBirthDate: missingBirthDate,
      missingTeam: missingTeam,
      invalidCategory: missingCategory
    };
    return { summary: summary, issues: issues, categories: categories, teams: teams };
  }

  function getStatus() {
    var report = getReport();
    return {
      available: true,
      version: "1.0.0",
      mode: "read-only-audit",
      playersChecked: report.summary.players,
      issues: report.summary.issues,
      errors: report.summary.errors,
      warnings: report.summary.warnings
    };
  }

  function mount() {
    if (!root.document || root.document.body.dataset.page !== "categories") return;
    var auth = root.FootManagerAuth;
    if (auth && !auth.canAccess("categories")) return;
    var main = root.document.querySelector("main");
    if (!main || $("effectif-agent-panel")) return;
    var report = getReport();
    var summary = report.summary;
    var panel = root.document.createElement("section");
    panel.id = "effectif-agent-panel";
    panel.className = "ef-agent";
    panel.innerHTML =
      "<style>" +
      ".ef-agent{margin:14px 0;padding:16px;border:1px solid #dce8f0;border-radius:16px;background:#f8fbfd}" +
      ".ef-agent-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}" +
      ".ef-agent h2{margin:0;color:#173c59;font-size:18px}.ef-agent p{margin:5px 0;color:#607080;font-size:13px}" +
      ".ef-agent-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;margin:12px 0}" +
      ".ef-agent-kpi{padding:10px;background:#fff;border:1px solid #e1eaf0;border-radius:11px}" +
      ".ef-agent-kpi strong{display:block;font-size:23px;color:#1769a0}.ef-agent-kpi span{font-size:11px;color:#607080}" +
      ".ef-agent-list{margin:10px 0 0;padding-left:18px;font-size:13px}.ef-agent-list li{margin:6px 0}" +
      ".ef-agent-error{color:#a52a2a}.ef-agent-warning{color:#8a5a00}.ef-agent-info{color:#526a7c}" +
      ".ef-agent-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.ef-agent-actions a,.ef-agent-actions button{border:0;border-radius:8px;padding:9px 12px;background:#1769a0;color:white;text-decoration:none;font:inherit;font-size:13px;cursor:pointer}" +
      ".ef-agent-actions a.alt{background:#e8f1f7;color:#17415f}@media(max-width:600px){.ef-agent{padding:12px}}" +
      "</style>" +
      "<div class='ef-agent-head'><div><h2>Agent EFFECTIF · contrôle de l'effectif</h2><p>Analyse en lecture seule des joueurs, catégories, équipes et dossiers de licence. Aucune donnée n'est modifiée automatiquement.</p></div><strong>" +
      (summary.errors ? "À corriger" : summary.warnings ? "À vérifier" : "Contrôle effectué") + "</strong></div>" +
      "<div class='ef-agent-grid'>" +
      "<div class='ef-agent-kpi'><strong>" + summary.players + "</strong><span>Joueurs contrôlés</span></div>" +
      "<div class='ef-agent-kpi'><strong>" + summary.categories + "</strong><span>Catégories présentes</span></div>" +
      "<div class='ef-agent-kpi'><strong>" + summary.teamsUsed + "</strong><span>Équipes utilisées</span></div>" +
      "<div class='ef-agent-kpi'><strong>" + summary.missingLicenseNumber + "</strong><span>Numéros de licence manquants</span></div>" +
      "<div class='ef-agent-kpi'><strong>" + summary.missingLicenseDocument + "</strong><span>Licences non cochées reçues</span></div>" +
      "<div class='ef-agent-kpi'><strong>" + summary.missingLicenseFile + "</strong><span>Fichiers de licence absents</span></div>" +
      "<div class='ef-agent-kpi'><strong>" + summary.missingBirthDate + "</strong><span>Dates de naissance à vérifier</span></div>" +
      "<div class='ef-agent-kpi'><strong>" + summary.missingTeam + "</strong><span>Joueurs sans équipe valide</span></div>" +
      "<div class='ef-agent-kpi'><strong>" + summary.invalidCategory + "</strong><span>Catégories invalides</span></div>" +
      "</div>" +
      "<p><strong>" + summary.errors + "</strong> erreur(s) · <strong>" + summary.warnings + "</strong> alerte(s) · " + summary.info + " information(s).</p>" +
      "<div class='ef-agent-actions'><button type='button' id='ef-toggle'>Afficher les anomalies</button><a class='alt' href='documents.html'>Ouvrir les dossiers joueurs</a></div>" +
      "<div id='ef-issues' hidden></div>";
    var anchor = $("team-summary") || $("count");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(panel, anchor);
    else main.insertBefore(panel, main.firstChild);
    $("ef-toggle").addEventListener("click", function () {
      var target = $("ef-issues");
      var opening = target.hidden;
      target.hidden = !opening;
      this.textContent = opening ? "Masquer les anomalies" : "Afficher les anomalies";
      if (!opening) return;
      target.innerHTML = report.issues.length
        ? "<ul class='ef-agent-list'>" + report.issues.map(function (item) {
            var label = item.playerName ? "<strong>" + esc(item.playerName) + " · " + esc(item.category) + " :</strong> " : "";
            return "<li class='ef-agent-" + item.severity + "'>" + label + esc(item.message) + "</li>";
          }).join("") + "</ul>"
        : "<p>Aucune anomalie détectée dans les données accessibles.</p>";
    });
  }

  root.FootManagerEffectif = Object.freeze({
    version: "1.0.0",
    getReport: getReport,
    getStatus: getStatus,
    refresh: mount
  });

  if (root.document) {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", mount, { once: true });
    else mount();
  }
})(typeof window !== "undefined" ? window : globalThis);
