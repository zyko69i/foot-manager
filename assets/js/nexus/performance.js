(function (root) {
  "use strict";

  var VERSION = "1.0.0";
  var SKILLS = ["Vitesse","Accélération","Endurance","Force","Détente","Contrôle de balle","Dribble","Passe courte","Passe longue","Tir","Finition","Tacle","Placement","Vision du jeu","Prise de décision","Jeu collectif","Concentration","Détermination","Discipline","Réflexes","Prise de balle","Jeu au pied"];
  function read(key, fallback) {
    try {
      var raw = root.localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (_) { return fallback; }
  }
  function arr(value) { return Array.isArray(value) ? value : []; }
  function obj(value) { return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
  function number(value) { return value !== "" && value != null && Number.isFinite(Number(value)) ? Number(value) : null; }
  function validMonth(value) { return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value); }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];
    });
  }
  function snapshot() {
    var players = arr(read("players", [])), matches = arr(read("matches", []));
    var details = obj(read("matchDetails", {})), evaluations = obj(read("evaluations", {}));
    var attendance = obj(read("attendance", {})), auth = root.FootManagerAuth;
    var user = auth && auth.getCurrentUser();
    if (!user || (user.role !== "admin" && user.role !== "entraineur")) return { players: [], matches: [], details: {}, evaluations: {}, attendance: {} };
    if (user.role === "entraineur" && auth) {
      players = auth.filterPlayers(players);
      matches = auth.filterMatches(matches);
      var playerIds = Object.create(null), matchIds = Object.create(null), scopedDetails = {}, scopedEvaluations = {}, scopedAttendance = {};
      players.forEach(function (player) { playerIds[String(player.id)] = true; });
      matches.forEach(function (match) { matchIds[String(match.id)] = true; });
      Object.keys(details).forEach(function (id) { if (matchIds[id]) scopedDetails[id] = details[id]; });
      Object.keys(evaluations).forEach(function (id) { if (playerIds[id]) scopedEvaluations[id] = evaluations[id]; });
      Object.keys(attendance).forEach(function (key) {
        var parts = key.split("|"), category = parts[1] || "", team = parts.length >= 4 ? parts[2] : "Toutes les équipes";
        if (auth.canAccessAssignment(category, team)) {
          var row = attendance[key] && typeof attendance[key] === "object" ? attendance[key] : {};
          scopedAttendance[key] = Object.keys(row).reduce(function (out, id) { if (playerIds[id]) out[id] = row[id]; return out; }, {});
        }
      });
      details = scopedDetails; evaluations = scopedEvaluations; attendance = scopedAttendance;
    }
    return { players: players, matches: matches, details: details, evaluations: evaluations, attendance: attendance };
  }
  function analyzePlayer(player, data) {
    var id = String(player.id), matchRows = [], evaluationRows = arr(data.evaluations[id]).slice();
    var attendanceRows = [], issues = [], totalMinutes = 0, minutesRows = 0;
    var totals = { appearances: 0, starts: 0, substitutes: 0, goals: 0, assists: 0, yellow: 0, red: 0, minutes: 0, rated: 0, ratingTotal: 0 };
    Object.keys(data.details).forEach(function (matchId) {
      var detail = obj(data.details[matchId]);
      arr(detail.players).forEach(function (entry) {
        if (String(entry.playerId) !== id) return;
        var match = data.matches.find(function (item) { return String(item.id) === String(matchId); });
        if (!match) {
          issues.push({level:"warning", code:"orphan-match-detail", message:"Une ligne de feuille de match référence un match absent (" + matchId + ")."});
          return;
        }
        matchRows.push({match:match, entry:entry});
        if (entry.role === "Titulaire" || entry.role === "Remplaçant") {
          totals.appearances++;
          if (entry.role === "Titulaire") totals.starts++;
          else totals.substitutes++;
        }
        ["goals","assists","yellow","red"].forEach(function (field) {
          var n = number(entry[field]);
          if (n != null) {
            if (n < 0) issues.push({level:"error",code:"negative-match-stat",message:"Statistique négative (" + field + ") sur le match du " + (match.date || "sans date") + "."});
            else totals[field] += n;
          }
        });
        var mins = number(entry.minutes);
        if (mins != null) {
          if (mins < 0 || mins > 150) issues.push({level:"warning",code:"implausible-minutes",message:"Temps de jeu inhabituel (" + mins + " min) sur le match du " + (match.date || "sans date") + "."});
          else { totals.minutes += mins; totalMinutes += mins; minutesRows++; }
        }
        var rating = number(entry.rating);
        if (rating != null) {
          if (rating < 0 || rating > 10) issues.push({level:"warning",code:"invalid-match-rating",message:"Note de match hors de l'échelle 0–10 (" + rating + ")."});
          else { totals.rated++; totals.ratingTotal += rating; }
        }
      });
    });
    Object.keys(data.attendance).forEach(function (key) {
      var row = obj(data.attendance[key]);
      if (Object.prototype.hasOwnProperty.call(row, id)) attendanceRows.push({key:key,status:row[id]});
    });
    var training = attendanceRows.filter(function (row) { return row.key.indexOf("Entraînement|") === 0; });
    var matchAttendance = attendanceRows.filter(function (row) { return row.key.indexOf("Match|") === 0; });
    function attended(rows) {
      return rows.filter(function (row) { return row.status === "Présent" || row.status === "En retard"; }).length;
    }
    var seenMonths = {};
    evaluationRows.forEach(function (entry) {
      if (!validMonth(entry.month)) issues.push({level:"warning",code:"invalid-evaluation-month",message:"Une évaluation possède un mois invalide."});
      else {
        seenMonths[entry.month] = (seenMonths[entry.month] || 0) + 1;
        var ratings = obj(entry.ratings);
        Object.keys(ratings).forEach(function (skill) {
          var n = number(ratings[skill]);
          if (n == null || n < 0 || n > 99) issues.push({level:"warning",code:"invalid-skill-rating",message:"Note de compétence invalide (" + skill + ") dans l'évaluation " + entry.month + "."});
        });
      }
      ["trainings","matches","minutes","goals"].forEach(function (field) {
        var n = number(entry[field]);
        if (n != null && n < 0) issues.push({level:"error",code:"negative-evaluation-stat",message:"Valeur négative (" + field + ") dans l'évaluation " + (entry.month || "sans mois") + "."});
      });
    });
    Object.keys(seenMonths).forEach(function (month) {
      if (seenMonths[month] > 1) issues.push({level:"warning",code:"duplicate-evaluation-month",message:"Plusieurs évaluations sont enregistrées pour " + month + "."});
    });
    evaluationRows.sort(function (a,b) { return String(a.month || "").localeCompare(String(b.month || "")); });
    var scores = evaluationRows.map(function (entry) {
      var values = SKILLS.map(function (skill) { return number(obj(entry.ratings)[skill]); }).filter(function (n) { return n != null && n >= 0 && n <= 99; });
      return values.length ? Math.round(values.reduce(function (a,b) { return a+b; },0) / values.length) : null;
    });
    var validScores = scores.filter(function (score) { return score != null; });
    var latest = evaluationRows.length ? evaluationRows[evaluationRows.length - 1] : null;
    var profileTotals = {goals:number(player.g),assists:number(player.a),yellow:number(player.y),red:number(player.r),minutes:number(player.m)};
    ["goals","assists","yellow","red","minutes"].forEach(function (field) {
      if (matchRows.length && profileTotals[field] != null && totals[field] !== profileTotals[field]) {
        issues.push({level:"info",code:"profile-detail-gap",message:"Le total de la fiche (" + profileTotals[field] + ") diffère du cumul détaillé des feuilles (" + totals[field] + ") pour " + field + ". Vérification manuelle conseillée."});
      }
    });
    return {
      playerId:player.id, name:player.name || "Joueur sans nom", category:player.cat || "", team:player.team || "",
      matchesWithSheet:matchRows.length, appearances:totals.appearances, starts:totals.starts, substitutes:totals.substitutes,
      goals:totals.goals, assists:totals.assists, yellow:totals.yellow, red:totals.red, minutes:totals.minutes,
      averageMinutes:minutesRows ? Math.round(totalMinutes/minutesRows) : null,
      averageMatchRating:totals.rated ? Math.round(totals.ratingTotal/totals.rated*10)/10 : null,
      evaluations:evaluationRows.length, latestEvaluation:latest ? latest.month : null,
      latestEvaluationScore:validScores.length ? validScores[validScores.length-1] : null,
      evaluationDelta:validScores.length > 1 ? validScores[validScores.length-1]-validScores[validScores.length-2] : null,
      trainingCalls:training.length, trainingAttendance:training.length ? Math.round(attended(training)/training.length*100) : null,
      matchCalls:matchAttendance.length, matchAttendance:matchAttendance.length ? Math.round(attended(matchAttendance)/matchAttendance.length*100) : null,
      issues:issues
    };
  }
  function getReport() {
    var data = snapshot(), players = data.players, reports = players.map(function (player) { return analyzePlayer(player,data); });
    var issues = [];
    reports.forEach(function (report) {
      report.issues.forEach(function (issue) { issues.push({player:report.name,category:report.category,level:issue.level,code:issue.code,message:issue.message}); });
    });
    return {
      version:VERSION, readOnly:true, playerCount:players.length, matchCount:data.matches.length,
      completedMatchCount:data.matches.filter(function (m) { return m.sf != null && m.sa != null; }).length,
      evaluationCount:Object.keys(data.evaluations).reduce(function (sum,id) { return sum+arr(data.evaluations[id]).length; },0),
      playersWithEvaluations:reports.filter(function (r) { return r.evaluations > 0; }).length,
      playersWithMatchData:reports.filter(function (r) { return r.matchesWithSheet > 0; }).length,
      issueCount:issues.length, errors:issues.filter(function (x) { return x.level === "error"; }).length,
      warnings:issues.filter(function (x) { return x.level === "warning"; }).length,
      info:issues.filter(function (x) { return x.level === "info"; }).length,
      players:reports, issues:issues,
      limitations:["Les charges d'entraînement sont enregistrées par créneau et par qualité, pas par joueur : elles ne sont donc pas attribuées individuellement.","La tendance de progression provient uniquement des évaluations mensuelles réellement enregistrées.","Les écarts entre la fiche joueur et les feuilles de match sont informatifs : les totaux de fiche peuvent être saisis manuellement."]
    };
  }
  function getPlayerReport(playerId) {
    var data = snapshot(), player = data.players.find(function (item) { return String(item.id) === String(playerId); });
    return player ? analyzePlayer(player,data) : null;
  }
  function getStatus() {
    var report = getReport();
    return {available:true,version:VERSION,readOnly:true,players:report.playerCount,issues:report.issueCount,errors:report.errors,warnings:report.warnings};
  }
  function renderPanel() {
    if (!root.document) return;
    var main = root.document.querySelector("main");
    var view = root.document.getElementById("pf-view");
    if (!main || !view || root.document.getElementById("fm-performance-audit")) return;
    var panel = root.document.createElement("section");
    panel.id = "fm-performance-audit";
    panel.className = "pf-card";
    panel.style.borderLeft = "4px solid #1769a0";
    panel.innerHTML = '<div class="pf-coach-head"><div><h2>PERFORMANCE · contrôle des données</h2><p class="pf-note">Synthèse calculée en lecture seule à partir des feuilles de match, évaluations et appels enregistrés.</p></div><strong id="fm-performance-count"></strong></div><div class="pf-kpis" id="fm-performance-kpis"></div><div id="fm-performance-player"></div><details style="margin-top:12px"><summary>Points de vigilance et limites des données</summary><div id="fm-performance-issues" class="pf-entry-list"></div><ul id="fm-performance-limits" class="pf-note"></ul></details>';
    view.parentNode.insertBefore(panel,view);
    function draw() {
      var report = getReport(), selected = root.document.getElementById("pf-player");
      var playerReport = selected ? getPlayerReport(selected.value) : null;
      var count = root.document.getElementById("fm-performance-count");
      count.textContent = report.issueCount + " point(s) à vérifier";
      root.document.getElementById("fm-performance-kpis").innerHTML = [
        ["Joueurs",report.playerCount],["Matchs terminés",report.completedMatchCount],["Joueurs évalués",report.playersWithEvaluations],["Joueurs avec feuille",report.playersWithMatchData],["Alertes",report.errors+report.warnings]
      ].map(function (item) { return '<div class="pf-kpi"><span>'+item[0]+'</span><strong>'+item[1]+'</strong></div>'; }).join("");
      root.document.getElementById("fm-performance-player").innerHTML = playerReport
        ? '<h3 style="margin:14px 0 8px">Joueur sélectionné · '+escapeHtml(playerReport.name)+'</h3><div class="pf-kpis">'+[
          ["Apparitions",playerReport.appearances],["Titularisations",playerReport.starts],["Minutes détaillées",playerReport.minutes],["Buts / passes",playerReport.goals+" / "+playerReport.assists],["Évaluations",playerReport.evaluations],["Assiduité entraînement",playerReport.trainingAttendance == null ? "—" : playerReport.trainingAttendance+"%"]
        ].map(function (item) { return '<div class="pf-kpi"><span>'+item[0]+'</span><strong>'+item[1]+'</strong></div>'; }).join("")+'</div>'
        : '<p class="pf-note">Sélectionne un joueur pour afficher ses indicateurs individuels.</p>';
      var issues = report.issues.slice(0,30);
      root.document.getElementById("fm-performance-issues").innerHTML = issues.length ? issues.map(function (issue) {
        return '<div class="pf-entry"><div><strong>'+escapeHtml(issue.player)+' · '+escapeHtml(issue.code)+'</strong><p class="pf-note">'+escapeHtml(issue.message)+'</p></div><strong>'+escapeHtml(issue.level)+'</strong></div>';
      }).join("") : '<p class="pf-note">Aucune incohérence détectée dans les données analysées.</p>';
      root.document.getElementById("fm-performance-limits").innerHTML = report.limitations.map(function (item) { return '<li>'+escapeHtml(item)+'</li>'; }).join("");
    }
    draw();
    var selector = root.document.getElementById("pf-player");
    if (selector) selector.addEventListener("change",draw);
  }
  root.FootManagerPerformance = Object.freeze({
    version:VERSION,
    getReport:getReport,
    getPlayerReport:getPlayerReport,
    getStatus:getStatus,
    refresh:getReport,
    readOnly:true
  });
  if (root.document) {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded",renderPanel,{once:true});
    else renderPanel();
  }
})(typeof window !== "undefined" ? window : globalThis);
