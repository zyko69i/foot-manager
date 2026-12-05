(function (root) {
  "use strict";

  var KEY = "convocaCampaigns";
  var STATUS = ["En attente", "Présent", "Absent", "À confirmer"];
  var MAX = 14;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var read = function (key, fallback) {
    try {
      var value = JSON.parse(localStorage.getItem(key));
      return value == null ? fallback : value;
    } catch (_) { return fallback; }
  };
  var write = function (key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  };
  var dateLabel = function (value) {
    if (!value) return "Date non renseignée";
    var parts = value.split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).toLocaleDateString("fr-FR", {
      weekday: "long", day: "2-digit", month: "long", year: "numeric"
    });
  };
  var timeLabel = function (value) { return value || "Horaire à confirmer"; };
  var campaigns = function () {
    var value = read(KEY, {});
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  };
  var saveCampaigns = function (value) { return write(KEY, value); };
  var visibleCampaigns = function () {
    var all = campaigns(), auth = root.FootManagerAuth, user = auth && auth.getCurrentUser();
    if (!user) return {};
    if (user.role === "admin") return all;
    if (user.role !== "entraineur" || !auth) return {};
    var matches = read("matches", []), players = read("players", []), visible = Object.create(null), playerIds = Object.create(null), result = {};
    auth.filterMatches(Array.isArray(matches) ? matches : []).forEach(function (match) { visible[String(match.id)] = true; });
    auth.filterPlayers(Array.isArray(players) ? players : []).forEach(function (player) { playerIds[String(player.id)] = true; });
    Object.keys(all).forEach(function (key) {
      var campaign = all[key] || {}, matchId = String(campaign.matchId || key);
      if (!visible[matchId]) return;
      var copy = Object.assign({}, campaign);
      copy.playerIds = (Array.isArray(campaign.playerIds) ? campaign.playerIds : []).filter(function (id) { return playerIds[String(id)]; });
      var responses = campaign.responses && typeof campaign.responses === "object" ? campaign.responses : {};
      copy.responses = Object.keys(responses).reduce(function (out, id) { if (playerIds[id]) out[id] = responses[id]; return out; }, {});
      result[key] = copy;
    });
    return result;
  };
  var copyText = async function (value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (_) {
      var field = document.createElement("textarea");
      field.value = value;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (_) {}
      field.remove();
      return ok;
    }
  };

  root.FootManagerConvoca = Object.freeze({
    version: "1.0.0",
    getCampaigns: visibleCampaigns,
    getStatus: function () {
      var all = visibleCampaigns(), counts = { "En attente": 0, "Présent": 0, "Absent": 0, "À confirmer": 0 }, selected = 0;
      Object.keys(all).forEach(function (key) {
        var campaign = all[key] || {};
        (Array.isArray(campaign.playerIds) ? campaign.playerIds : []).forEach(function (id) {
          selected++;
          var response = campaign.responses && campaign.responses[String(id)];
          var status = response && STATUS.indexOf(response.status) >= 0 ? response.status : "En attente";
          counts[status]++;
        });
      });
      return { available: true, campaigns: Object.keys(all).length, selected: selected, present: counts["Présent"], absent: counts["Absent"], pending: counts["En attente"] + counts["À confirmer"] };
    }
  });

  function mount() {
    var main = document.querySelector("main");
    if (!main || document.body.dataset.page !== "convocations") return;

    var auth = root.FootManagerAuth;
    if (!auth || !auth.canAccess("convocations")) {
      main.innerHTML = "<h1>CONVOCA</h1><p class='note'>Accès non autorisé pour ce compte.</p>";
      return;
    }

    var players = read("players", []);
    var matches = read("matches", []);
    var legacy = read("conv", {});
    var allowed = auth && typeof auth.getAllowedCategories === "function" ? auth.getAllowedCategories() : null;
    var currentUser = auth && typeof auth.getCurrentUser === "function" ? auth.getCurrentUser() : null;
    var assignedTeams = currentUser && currentUser.role === "entraineur" ? (Array.isArray(currentUser.teams) ? currentUser.teams.map(String) : (currentUser.team ? [String(currentUser.team)] : [])) : [];
    if (!Array.isArray(players)) players = [];
    if (!Array.isArray(matches)) matches = [];
    if (currentUser && currentUser.role === "entraineur") {
      players = players.filter(function (p) { return Array.isArray(allowed) && allowed.includes(p.cat) && (!assignedTeams.length || assignedTeams.includes(String(p.team))); });
      matches = matches.filter(function (m) { return Array.isArray(allowed) && allowed.includes(m.cat) && (!assignedTeams.length || assignedTeams.includes(String(m.team))); });
    }
    var categories = Array.from(new Set(players.map(function (p) { return p.cat; }).filter(Boolean))).sort(function (a, b) {
      return Number(String(a).replace("U", "")) - Number(String(b).replace("U", ""));
    });
    if (Array.isArray(allowed)) categories = categories.filter(function (cat) { return allowed.includes(cat); });
    if (!categories.length && !Array.isArray(allowed)) categories = ["U6", "U7", "U8", "U9", "U10", "U11", "U12", "U13", "U14", "U15", "U16", "U17", "U18"];

    var now = new Date();
    var today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    var upcoming = matches.filter(function (m) { return m && m.date && m.date >= today && m.sf == null && m.sa == null; });
    var selectedMatchId = "";
    var selectedPlayers = [];
    var currentCampaign = null;
    var currentKey = "";
    var filterCategory = categories[0] || "U6";
    var filterTeam = "Toutes les équipes";

    main.className = "convoca-dashboard";
    main.innerHTML =
      "<style>" +
      ".convoca-dashboard{max-width:1120px}.cv-hero{background:linear-gradient(135deg,#102b46,#1769a0);color:#fff;border-radius:20px;padding:22px;margin:10px 0 18px}.cv-hero h1{color:#fff;margin:0 0 7px}.cv-hero p{margin:0;opacity:.92}.cv-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin:16px 0}.cv-kpi{background:#fff;border:1px solid #e1eaf0;border-radius:13px;padding:13px}.cv-kpi strong{display:block;font-size:25px;color:#1769a0}.cv-kpi span{font-size:12px;color:#52616d}.cv-panel{background:#fff;border:1px solid #e3ebf1;border-radius:16px;padding:16px;margin:14px 0}.cv-panel h2{font-size:18px;margin:0 0 12px;color:#183d5b}.cv-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.cv-filters label,.cv-player label{display:flex;flex-direction:column;gap:6px;font-size:13px;color:#52616d}.cv-filters select,.cv-player select{width:100%;padding:10px;border:1px solid #d5e0e8;border-radius:9px;background:#fff;font:inherit}.cv-match{background:#f2f8fc;border:1px solid #d9eaf4;border-radius:12px;padding:12px;margin:12px 0;color:#183d5b}.cv-list{display:grid;gap:8px}.cv-player{display:grid;grid-template-columns:minmax(0,1fr) minmax(130px,190px) auto;gap:10px;align-items:center;border:1px solid #e6edf2;border-radius:11px;padding:10px}.cv-player-main{display:flex;align-items:center;gap:9px;min-width:0}.cv-player-main input{width:18px;height:18px;flex:0 0 auto}.cv-player-main strong{display:block;color:#183d5b}.cv-player-main small{display:block;color:#6b7b88}.cv-status{font-size:12px;font-weight:700;padding:5px 8px;border-radius:20px;background:#eef2f5;color:#53616b}.cv-status.present{background:#e5f7eb;color:#147a3d}.cv-status.absent{background:#fff0f1;color:#b3261e}.cv-status.wait{background:#fff3dc;color:#9a5b00}.cv-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.cv-actions button,.cv-player button{border:0;border-radius:9px;padding:10px 13px;background:#1769a0;color:#fff;font:inherit;font-weight:650;cursor:pointer}.cv-actions button.alt,.cv-player button.alt{background:#eaf2f7;color:#17415f}.cv-player button{padding:8px 10px;font-size:12px}.cv-note{color:#617382;font-size:13px}.cv-empty{padding:16px;background:#f7f9fb;border-radius:10px;color:#657789}.cv-message{min-height:22px;margin-top:10px;color:#1769a0;font-size:13px}.cv-table{width:100%;border-collapse:collapse}.cv-table th,.cv-table td{padding:9px;text-align:left;border-bottom:1px solid #e8eef2;font-size:13px}.cv-table th{color:#52616d;background:#f7fafc}@media(max-width:650px){.cv-player{grid-template-columns:1fr 1fr}.cv-player-main{grid-column:1/-1}.cv-player button{grid-column:1/-1}.cv-table{display:block;overflow-x:auto}}" +
      "</style>" +
      "<section class='cv-hero'><h1>CONVOCA</h1><p>Gestion des convocations, suivi des réponses des familles et préparation des relances.</p></section>" +
      "<section class='cv-kpis' id='cv-kpis'></section>" +
      "<section class='cv-panel'><h2>1. Choisir le match</h2><div class='cv-filters'>" +
      "<label>Catégorie<select id='cv-cat'></select></label>" +
      "<label>Équipe<select id='cv-team'></select></label>" +
      "<label>Match à convoquer<select id='cv-match'></select></label>" +
      "</div><div id='cv-match-info' class='cv-match'></div></section>" +
      "<section class='cv-panel'><h2>2. Sélectionner les joueurs</h2><p class='cv-note'>La sélection reste sous la responsabilité de l'entraîneur. Maximum : 14 joueurs.</p>" +
      "<div id='cv-players' class='cv-list'></div><div class='cv-actions'><button id='cv-save' type='button'>Enregistrer la convocation</button><button id='cv-copy-all' class='alt' type='button'>Copier le message collectif</button></div><p id='cv-selection-msg' class='cv-message' role='status'></p></section>" +
      "<section class='cv-panel'><h2>3. Suivre les réponses des familles</h2><p class='cv-note'>Les réponses sont saisies manuellement ici. Aucun SMS ou e-mail n'est envoyé automatiquement.</p><div id='cv-followup'></div><p id='cv-followup-msg' class='cv-message' role='status'></p></section>" +
      "<section class='cv-panel'><h2>4. Bilan CONVOCA</h2><div id='cv-summary'></div></section>";

    var cat = $("cv-cat"), team = $("cv-team"), match = $("cv-match");
    var playerHost = $("cv-players");
    var matchInfo = $("cv-match-info");

    function filteredPlayers() {
      return players.filter(function (p) {
        return p.cat === cat.value && (team.value === "Toutes les équipes" || p.team === team.value) && p.status === "Actif";
      }).sort(function (a, b) { return (a.num || 999) - (b.num || 999) || String(a.name).localeCompare(String(b.name)); });
    }
    function filteredMatches() {
      return upcoming.filter(function (m) {
        return m.cat === cat.value && (team.value === "Toutes les équipes" || m.team === team.value);
      }).sort(function (a, b) { return (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")); });
    }
    function getCampaignKey() { return String(match.value || ""); }
    function loadCampaign() {
      selectedMatchId = getCampaignKey();
      currentKey = selectedMatchId;
      var all = campaigns();
      currentCampaign = all[currentKey] || null;
      if (currentCampaign) {
        selectedPlayers = Array.isArray(currentCampaign.playerIds) ? currentCampaign.playerIds.map(String) : [];
      } else {
        var oldKey = team.value === "Toutes les équipes" ? cat.value : cat.value + "|" + team.value;
        selectedPlayers = Array.isArray(legacy[oldKey]) ? legacy[oldKey].map(String) : [];
      }
      selectedPlayers = selectedPlayers.filter(function (id) { return filteredPlayers().some(function (p) { return String(p.id) === String(id); }); }).slice(0, MAX);
    }
    function statusFor(playerId) {
      var response = currentCampaign && currentCampaign.responses ? currentCampaign.responses[String(playerId)] : null;
      return response && STATUS.includes(response.status) ? response.status : "En attente";
    }
    function responseCounts() {
      var counts = { "En attente": 0, "Présent": 0, "Absent": 0, "À confirmer": 0 };
      selectedPlayers.forEach(function (id) { counts[statusFor(id)]++; });
      return counts;
    }
    function updateKpis() {
      var c = responseCounts();
      $("cv-kpis").innerHTML =
        "<div class='cv-kpi'><strong>" + upcoming.length + "</strong><span>Matchs à venir dans l'application</span></div>" +
        "<div class='cv-kpi'><strong>" + selectedPlayers.length + "</strong><span>Joueurs convoqués pour ce match</span></div>" +
        "<div class='cv-kpi'><strong>" + c["Présent"] + "</strong><span>Présences confirmées</span></div>" +
        "<div class='cv-kpi'><strong>" + (c["En attente"] + c["À confirmer"]) + "</strong><span>Réponses à obtenir</span></div>";
    }
    function renderPlayers() {
      var list = filteredPlayers();
      playerHost.innerHTML = list.length ? list.map(function (p) {
        var checked = selectedPlayers.indexOf(String(p.id)) !== -1;
        return "<div class='cv-player'><div class='cv-player-main'><input type='checkbox' data-player='" + esc(p.id) + "'" + (checked ? " checked" : "") + " aria-label='Convoquer " + esc(p.name) + "'><span><strong>" + esc(p.num || "") + ". " + esc(p.name) + "</strong><small>" + esc(p.pos || "") + " · " + esc(p.team || "Équipe non affectée") + "</small></span></div>" +
          "<label>Réponse<select data-response='" + esc(p.id) + "'>" + STATUS.map(function (s) { return "<option" + (statusFor(p.id) === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>" +
          "<button class='alt' type='button' data-copy-player='" + esc(p.id) + "'>Copier son message</button></div>";
      }).join("") : "<div class='cv-empty'>Aucun joueur actif pour cette catégorie et cette équipe.</div>";
      updateKpis();
      renderSummary();
    }
    function renderMatch() {
      var m = matches.find(function (item) { return String(item.id) === String(match.value); });
      matchInfo.textContent = m ? dateLabel(m.date) + " · " + timeLabel(m.time) + " · " + (m.home ? "Domicile" : "Extérieur") + " · " + (m.opp || "Adversaire non renseigné") : "Aucun match correspondant. Ajoute d'abord le match dans le module Matchs.";
    }
    function renderFollowup() {
      if (!selectedPlayers.length || !currentCampaign) {
        $("cv-followup").innerHTML = "<div class='cv-empty'>Enregistre d'abord une convocation pour suivre les réponses.</div>";
        return;
      }
      var selected = selectedPlayers.map(function (id) { return players.find(function (p) { return String(p.id) === String(id); }); }).filter(Boolean);
      $("cv-followup").innerHTML = "<table class='cv-table'><thead><tr><th>Joueur</th><th>Réponse</th><th>Contact parent</th><th>Relance</th></tr></thead><tbody>" +
        selected.map(function (p) {
          var parent = p.parent1Name || p.parent2Name || "Responsable légal";
          var phone = p.parent1Phone || p.parent2Phone || "";
          var state = statusFor(p.id);
          var tone = state === "Présent" ? "present" : state === "Absent" ? "absent" : "wait";
          return "<tr><td><strong>" + esc(p.name) + "</strong></td><td><span class='cv-status " + tone + "'>" + esc(state) + "</span></td><td>" + esc(parent) + (phone ? "<br>" + esc(phone) : "<br>Contact non renseigné") + "</td><td><button class='alt' type='button' data-remind='" + esc(p.id) + "'>Préparer</button></td></tr>";
        }).join("") + "</tbody></table>";
    }
    function renderSummary() {
      var c = responseCounts();
      $("cv-summary").innerHTML = "<p><strong>" + selectedPlayers.length + "</strong> convoqué(s) · <strong>" + c["Présent"] + "</strong> présent(s) · <strong>" + c["Absent"] + "</strong> absent(s) · <strong>" + (c["En attente"] + c["À confirmer"]) + "</strong> réponse(s) à obtenir.</p>" +
        "<p class='cv-note'>" + (c["En attente"] + c["À confirmer"] ? "Des réponses restent à obtenir : les relances peuvent être préparées." : selectedPlayers.length ? "Toutes les réponses ont un statut confirmé." : "Aucune convocation enregistrée pour ce match.") + "</p>";
      updateKpis();
    }
    function render() {
      loadCampaign();
      renderMatch();
      renderPlayers();
      renderFollowup();
    }
    function persist() {
      var all = campaigns();
      var oldKey = team.value === "Toutes les équipes" ? cat.value : cat.value + "|" + team.value;
      all[currentKey] = currentCampaign || { matchId: currentKey, responses: {} };
      all[currentKey].matchId = currentKey;
      all[currentKey].category = cat.value;
      all[currentKey].team = team.value;
      var visibleIds = Object.create(null);
      filteredPlayers().forEach(function (player) { visibleIds[String(player.id)] = true; });
      var preservedIds = (Array.isArray(all[currentKey].playerIds) ? all[currentKey].playerIds : []).map(String).filter(function (id) { return !visibleIds[id]; });
      all[currentKey].playerIds = preservedIds.concat(selectedPlayers.map(String));
      all[currentKey].responses = all[currentKey].responses || {};
      all[currentKey].updatedAt = new Date().toISOString();
      if (!saveCampaigns(all)) return false;
      legacy[oldKey] = selectedPlayers.map(Number);
      write("conv", legacy);
      currentCampaign = all[currentKey];
      return true;
    }
    function selectedMatch() { return matches.find(function (m) { return String(m.id) === String(match.value); }); }
    function messageFor(player) {
      var m = selectedMatch();
      var club = read("club", "MIMOUNI Soccer Stats");
      return "Bonjour " + (player.parent1Name || player.parent2Name || "Madame, Monsieur") + ",\n\n" + club + " : " + player.name + " est convoqué(e) pour le match " + (m && m.opp ? "contre " + m.opp : "") + ".\nDate : " + (m ? dateLabel(m.date) : "à confirmer") + "\nHeure : " + (m ? timeLabel(m.time) : "à confirmer") + "\nLieu : " + (m ? (m.home ? "Domicile" : "Extérieur") : "à confirmer") + "\n\nMerci de confirmer sa présence en répondant à ce message.\n\nL'équipe encadrante";
    }

    cat.innerHTML = categories.map(function (v) { return "<option>" + esc(v) + "</option>"; }).join("");
    cat.value = filterCategory;
    var teams = Array.from(new Set(players.filter(function (p) { return p.cat === cat.value; }).map(function (p) { return p.team; }).filter(Boolean))).sort();
    team.innerHTML = ["Toutes les équipes"].concat(teams).map(function (v) { return "<option>" + esc(v) + "</option>"; }).join("");
    team.value = filterTeam;
    function refreshMatches() {
      var list = filteredMatches();
      match.innerHTML = list.map(function (m) {
        return "<option value='" + esc(m.id) + "'>" + esc(dateLabel(m.date)) + " · " + esc(m.opp || "Adversaire") + " · " + esc(m.team || "") + "</option>";
      }).join("");
      if (!list.length) match.innerHTML = "<option value=''>Aucun match à venir</option>";
      render();
    }
    cat.addEventListener("change", function () {
      var t = Array.from(new Set(players.filter(function (p) { return p.cat === cat.value; }).map(function (p) { return p.team; }).filter(Boolean))).sort();
      team.innerHTML = ["Toutes les équipes"].concat(t).map(function (v) { return "<option>" + esc(v) + "</option>"; }).join("");
      team.value = "Toutes les équipes";
      refreshMatches();
    });
    team.addEventListener("change", refreshMatches);
    match.addEventListener("change", render);

    playerHost.addEventListener("change", function (event) {
      var checkbox = event.target.closest("input[data-player]");
      var response = event.target.closest("select[data-response]");
      if (checkbox) {
        if (!match.value) {
          checkbox.checked = false;
          $("cv-selection-msg").textContent = "Ajoute ou sélectionne un match avant de convoquer des joueurs.";
          return;
        }
        var id = String(checkbox.dataset.player);
        if (checkbox.checked && selectedPlayers.length >= MAX) {
          checkbox.checked = false;
          $("cv-selection-msg").textContent = "Maximum de " + MAX + " joueurs par convocation.";
          return;
        }
        if (checkbox.checked && selectedPlayers.indexOf(id) === -1) selectedPlayers.push(id);
        if (!checkbox.checked) selectedPlayers = selectedPlayers.filter(function (x) { return x !== id; });
        persist();
        renderPlayers();
        renderFollowup();
      }
      if (response) {
        if (!currentCampaign || selectedPlayers.indexOf(String(response.dataset.response)) === -1) {
          $("cv-selection-msg").textContent = "Enregistre d'abord la convocation avant de saisir les réponses.";
          return;
        }
        currentCampaign.responses = currentCampaign.responses || {};
        currentCampaign.responses[String(response.dataset.response)] = {
          status: STATUS.includes(response.value) ? response.value : "En attente",
          updatedAt: new Date().toISOString()
        };
        persist();
        renderPlayers();
        renderFollowup();
      }
    });
    playerHost.addEventListener("click", async function (event) {
      var button = event.target.closest("button[data-copy-player]");
      if (!button) return;
      var p = players.find(function (x) { return String(x.id) === String(button.dataset.copyPlayer); });
      if (!p) return;
      $("cv-selection-msg").textContent = await copyText(messageFor(p)) ? "Message individuel copié : envoi manuel à effectuer." : "Copie impossible sur cet appareil.";
    });
    $("cv-save").addEventListener("click", function () {
      if (!match.value) { $("cv-selection-msg").textContent = "Choisis d'abord un match à venir."; return; }
      if (!selectedPlayers.length) { $("cv-selection-msg").textContent = "Sélectionne au moins un joueur."; return; }
      $("cv-selection-msg").textContent = persist() ? "Convocation enregistrée sur cet appareil." : "Enregistrement impossible : stockage local indisponible.";
      renderFollowup();
    });
    $("cv-copy-all").addEventListener("click", async function () {
      var m = selectedMatch();
      if (!selectedPlayers.length) { $("cv-selection-msg").textContent = "Sélectionne au moins un joueur."; return; }
      var names = selectedPlayers.map(function (id) { return players.find(function (p) { return String(p.id) === String(id); }); }).filter(Boolean).map(function (p) { return p.num + ". " + p.name; });
      var body = "CONVOCATION " + cat.value + "\n" + (m ? dateLabel(m.date) + " · " + timeLabel(m.time) + " · " + (m.home ? "Domicile" : "Extérieur") + " · " + m.opp : "") + "\n\n" + names.join("\n");
      $("cv-selection-msg").textContent = await copyText(body) ? "Liste collective copiée. Partage manuel à effectuer." : "Copie impossible sur cet appareil.";
    });
    $("cv-followup").addEventListener("click", async function (event) {
      var button = event.target.closest("button[data-remind]");
      if (!button) return;
      var p = players.find(function (x) { return String(x.id) === String(button.dataset.remind); });
      if (!p) return;
      $("cv-followup-msg").textContent = await copyText(messageFor(p)) ? "Relance préparée pour " + p.name + ". Aucun message n'a été envoyé." : "Copie impossible sur cet appareil.";
    });

    refreshMatches();
    root.FootManagerConvoca = Object.freeze({
      version: "1.0.0",
      getCampaigns: campaigns,
      getStatus: function () {
        var c = responseCounts();
        return { matchId: selectedMatchId, selected: selectedPlayers.length, present: c["Présent"], absent: c["Absent"], pending: c["En attente"] + c["À confirmer"] };
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
