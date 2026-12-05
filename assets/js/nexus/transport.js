(function (root) {
  "use strict";
  var PLAN_KEY = "transportPlans";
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
    if (!value) return "Date à confirmer";
    var p = value.split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).toLocaleDateString("fr-FR", {
      weekday: "long", day: "2-digit", month: "long", year: "numeric"
    });
  };

  function canReadMatch(matchId) {
    var auth = root.FootManagerAuth, user = auth && auth.getCurrentUser();
    if (!user) return false;
    if (user.role === "admin" || user.role === "secretariat") return true;
    var matches = read("matches", []);
    var match = Array.isArray(matches) ? matches.find(function (item) { return String(item.id) === String(matchId); }) : null;
    return !!(match && auth.canAccessAssignment(match.cat, match.team));
  }
  root.FootManagerTransport = Object.freeze({
    version: "1.2.0",
    getPlan: function (matchId) {
      if (!canReadMatch(matchId)) return null;
      var plans = read(PLAN_KEY, {});
      var value = plans && plans[String(matchId)];
      return value ? JSON.parse(JSON.stringify(value)) : null;
    },
    listPlans: function () {
      var plans = read(PLAN_KEY, {});
      return Object.keys(plans || {}).filter(canReadMatch).map(function (key) { return JSON.parse(JSON.stringify(plans[key])); });
    },
    getStatus: function () {
      var plans = read(PLAN_KEY, {});
      return { available: true, mode: "local-read-only", savedPlans: Object.keys(plans || {}).filter(canReadMatch).length };
    }
  });

  function mount() {
    var main = document.querySelector("main");
    if (!main || document.body.dataset.page !== "transport") return;

    var auth = root.FootManagerAuth;
    if (auth && !auth.canAccess("transport")) {
      main.innerHTML = "<h1>TRANSPORT</h1><p class='note'>Accès non autorisé pour ce compte.</p>";
      return;
    }

    var players = read("players", []);
    var matches = read("matches", []);
    var campaigns = read("convocaCampaigns", {});
    var plans = read(PLAN_KEY, {});
    if (!Array.isArray(players)) players = [];
    if (!Array.isArray(matches)) matches = [];
    if (!campaigns || typeof campaigns !== "object" || Array.isArray(campaigns)) campaigns = {};
    if (!plans || typeof plans !== "object" || Array.isArray(plans)) plans = {};

    var currentUser = auth && auth.getCurrentUser();
    if (currentUser && currentUser.role === "entraineur" && auth) {
      matches = auth.filterMatches(matches);
      players = auth.filterPlayers(players);
      var visibleMatchIds = Object.create(null), visibleCampaigns = {};
      matches.forEach(function (match) { visibleMatchIds[String(match.id)] = true; });
      Object.keys(campaigns).forEach(function (key) {
        var campaign = campaigns[key] || {}, matchId = String(campaign.matchId || key);
        if (visibleMatchIds[matchId]) visibleCampaigns[key] = campaign;
      });
      campaigns = visibleCampaigns;
      // Conserver tous les plans : seuls les éléments accessibles sont affichés.
    }

    var matchList = matches.filter(function (m) {
      return m && m.date && m.sf == null && m.sa == null;
    }).sort(function (a, b) {
      return (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""));
    });

    main.className = "transport-dashboard";
    main.innerHTML =
      "<style>" +
      ".transport-dashboard{max-width:1120px}.tr-hero{background:linear-gradient(135deg,#102b46,#1769a0);color:#fff;padding:22px;border-radius:18px;margin:10px 0}.tr-hero h1{color:#fff;margin:0 0 6px}.tr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin:14px 0}.tr-kpi,.tr-panel{background:#fff;border:1px solid #dfe8ef;border-radius:14px;padding:14px}.tr-kpi strong{display:block;font-size:26px;color:#1769a0}.tr-kpi span,.tr-muted{font-size:12px;color:#617382}.tr-panel{margin:14px 0}.tr-panel h2{font-size:18px;color:#183d5b;margin:0 0 12px}.tr-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.tr-fields label{display:flex;flex-direction:column;gap:5px;font-size:13px;color:#52616d}.tr-fields input,.tr-fields select{padding:10px;border:1px solid #d5e0e8;border-radius:9px;min-width:0}.tr-btn{border:0;border-radius:9px;padding:10px 14px;background:#1769a0;color:white;font-weight:650;cursor:pointer;margin:5px 5px 0 0}.tr-btn.alt{background:#eaf2f7;color:#17415f}.tr-table{width:100%;border-collapse:collapse}.tr-table th,.tr-table td{text-align:left;padding:9px;border-bottom:1px solid #e8eef2;font-size:13px}.tr-table th{background:#f6f9fb;color:#52616d}.tr-msg{min-height:20px;color:#1769a0;font-size:13px}.tr-tag{display:inline-block;border-radius:20px;padding:4px 8px;background:#eef2f5;font-size:12px}.tr-alert{background:#fff3dc;color:#925900}.tr-ok{background:#e5f7eb;color:#147a3d}@media(max-width:650px){.tr-table{display:block;overflow-x:auto}}" +
      "</style>" +
      "<section class='tr-hero'><h1>TRANSPORT</h1><p>Organisation des déplacements, covoiturage et suivi des véhicules.</p></section>" +
      "<div class='tr-grid' id='tr-kpis'></div>" +
      "<section class='tr-panel'><h2>1. Déplacement du match</h2><div class='tr-fields'>" +
      "<label>Match<select id='tr-match'></select></label><label>Lieu / stade<input id='tr-place' maxlength='140' placeholder='Adresse du stade'></label>" +
      "<label>Rendez-vous aller<input id='tr-out' type='datetime-local'></label><label>Rendez-vous retour<input id='tr-back' type='datetime-local'></label></div>" +
      "<p class='tr-muted'>Les joueurs et leurs réponses sont lus depuis CONVOCA. Les absents ne sont pas comptés. Les réponses en attente restent visibles à part.</p><div id='tr-match-info'></div></section>" +
      "<section class='tr-panel'><h2>2. Conducteurs et véhicules</h2><div class='tr-fields'>" +
      "<label>Conducteur<input id='tr-driver' maxlength='80' placeholder='Nom du conducteur'></label><label>Téléphone (facultatif)<input id='tr-phone' maxlength='30' placeholder='Téléphone'></label>" +
      "<label>Places passagers disponibles<input id='tr-seats' type='number' min='1' max='9' value='4'></label>" +
      "<label>Trajet<select id='tr-direction'><option value='both'>Aller et retour</option><option value='out'>Aller uniquement</option><option value='back'>Retour uniquement</option></select></label>" +
      "<label>Véhicule / immatriculation<input id='tr-vehicle' maxlength='80' placeholder='Véhicule'></label></div>" +
      "<button class='tr-btn' id='tr-add' type='button'>Ajouter le conducteur</button><div id='tr-drivers'></div>" +
      "<p class='tr-muted'>La capacité saisie correspond aux places passagers disponibles, conducteur exclu. Elle doit être vérifiée par le responsable avant validation.</p></section>" +
      "<section class='tr-panel'><h2>3. Répartition proposée</h2><div id='tr-allocation'></div>" +
      "<button class='tr-btn' id='tr-save' type='button'>Enregistrer le plan</button><button class='tr-btn alt' id='tr-copy' type='button'>Copier le récapitulatif</button>" +
      "<p id='tr-msg' class='tr-msg' role='status'></p></section>" +
      "<section class='tr-panel'><h2>4. Historique des déplacements</h2><div id='tr-history'></div></section>";

    var sel = $("tr-match");
    var info = $("tr-match-info");
    var matchById = function (id) {
      return matchList.find(function (m) { return String(m.id) === String(id); });
    };
    sel.innerHTML = matchList.map(function (m) {
      return "<option value='" + esc(m.id) + "'>" + esc(dateLabel(m.date)) + " · " +
        esc(m.opp || "Adversaire") + " · " + esc(m.cat || "") + "</option>";
    }).join("") || "<option value=''>Aucun match à venir</option>";

    var current = sel.value || "";
    var drivers = [];

    function roster() {
      var campaign = campaigns[String(current)];
      var result = { present: [], pending: [], absent: [], unlisted: [] };
      if (!campaign) return result;
      var ids = Array.isArray(campaign.playerIds) ? campaign.playerIds : [];
      ids.forEach(function (id) {
        var match = matchById(current);
        var player = players.find(function (p) { return String(p.id) === String(id) && (!match || p.cat === match.cat); });
        if (!player) { result.unlisted.push(String(id)); return; }
        var response = campaign.responses && campaign.responses[String(id)];
        var status = response && response.status || "En attente";
        if (status === "Présent") result.present.push(player);
        else if (status === "Absent") result.absent.push(player);
        else result.pending.push(player);
      });
      return result;
    }

    function currentPlan() {
      return plans[String(current)] || {
        matchId: String(current), place: "", outboundAt: "", returnAt: "", drivers: []
      };
    }

    function load() {
      var plan = currentPlan();
      $("tr-place").value = plan.place || "";
      $("tr-out").value = plan.outboundAt || "";
      $("tr-back").value = plan.returnAt || "";
      drivers = Array.isArray(plan.drivers) ? plan.drivers.slice() : [];
      render();
    }

    function render() {
      var match = matchById(current);
      var r = roster();
      var outCapacity = drivers.reduce(function (n, d) {
        return n + (d.direction === "out" || d.direction === "both" ? Number(d.seats) || 0 : 0);
      }, 0);
      var backCapacity = drivers.reduce(function (n, d) {
        return n + (d.direction === "back" || d.direction === "both" ? Number(d.seats) || 0 : 0);
      }, 0);

      $("tr-kpis").innerHTML =
        "<div class='tr-kpi'><strong>" + (match ? 1 : 0) + "</strong><span>Match sélectionné</span></div>" +
        "<div class='tr-kpi'><strong>" + r.present.length + "</strong><span>Présents confirmés</span></div>" +
        "<div class='tr-kpi'><strong>" + r.pending.length + "</strong><span>Réponses en attente</span></div>" +
        "<div class='tr-kpi'><strong>" + Math.max(0, r.present.length - outCapacity) + "</strong><span>Places manquantes à l'aller</span></div>" +
        "<div class='tr-kpi'><strong>" + Math.max(0, r.present.length - backCapacity) + "</strong><span>Places manquantes au retour</span></div>";

      info.innerHTML = match
        ? "<p><strong>" + esc(match.cat || "") + " · " + esc(match.team || "") + "</strong> — " +
          esc(match.opp || "Adversaire non renseigné") + "<br>" + esc(dateLabel(match.date)) + " · " +
          esc(match.time || "Horaire à confirmer") + " · " + esc(match.home ? "Domicile" : "Extérieur") +
          "</p><p>Présents : <b>" + r.present.length + "</b> · Absents : " + r.absent.length +
          " · Sans réponse : " + r.pending.length +
          (r.unlisted.length ? " · Joueurs introuvables dans l'effectif : " + r.unlisted.length : "") + "</p>"
        : "<p>Aucun match sélectionné.</p>";

      $("tr-drivers").innerHTML = drivers.length
        ? "<table class='tr-table'><thead><tr><th>Conducteur</th><th>Véhicule</th><th>Places</th><th>Trajet</th><th></th></tr></thead><tbody>" +
          drivers.map(function (d, i) {
            return "<tr><td>" + esc(d.name) + "<br><small>" + esc(d.phone || "") + "</small></td><td>" +
              esc(d.vehicle || "") + "</td><td>" + Number(d.seats) + "</td><td>" +
              (d.direction === "both" ? "Aller-retour" : d.direction === "out" ? "Aller" : "Retour") +
              "</td><td><button class='tr-btn alt' data-remove='" + i + "' type='button'>Retirer</button></td></tr>";
          }).join("") + "</tbody></table>"
        : "<p class='tr-muted'>Aucun conducteur ajouté.</p>";

      function allocate(direction) {
        var pool = drivers.filter(function (d) {
          return d.direction === direction || d.direction === "both";
        });
        var remaining = r.present.slice();
        var rows = pool.map(function (driver) {
          return { driver: driver, assigned: remaining.splice(0, Number(driver.seats) || 0) };
        });
        return { rows: rows, remaining: remaining };
      }
      var outbound = allocate("out");
      var returning = allocate("back");

      function allocationTable(label, allocation) {
        return "<h3>" + label + "</h3>" +
          (allocation.rows.length
            ? "<table class='tr-table'><thead><tr><th>Conducteur</th><th>Joueurs proposés</th><th>Places utilisées</th></tr></thead><tbody>" +
              allocation.rows.map(function (row) {
                return "<tr><td>" + esc(row.driver.name) + "</td><td>" +
                  (row.assigned.length ? row.assigned.map(function (p) { return esc(p.name); }).join(", ") : "—") +
                  "</td><td>" + row.assigned.length + " / " + Number(row.driver.seats) + "</td></tr>";
              }).join("") + "</tbody></table>"
            : "<p class='tr-muted'>Aucun conducteur prévu.</p>") +
          "<p><span class='tr-tag " + (allocation.remaining.length ? "tr-alert" : "tr-ok") + "'>" +
          allocation.remaining.length + " joueur(s) sans place " +
          (allocation.remaining.length ? "" : "— capacité suffisante") + "</span></p>";
      }

      $("tr-allocation").innerHTML = allocationTable("Aller", outbound) +
        allocationTable("Retour", returning) +
        "<p class='tr-muted'>Répartition proposée automatiquement selon l'ordre de la liste. Le responsable doit vérifier et valider les affectations avant le départ. Aucun enfant n'est affecté définitivement par le bot.</p>";

      var history = Object.keys(plans).map(function (key) { return plans[key]; }).filter(function (plan) {
        return matches.some(function (m) { return String(m.id) === String(plan && plan.matchId); });
      });
      $("tr-history").innerHTML = history.length
        ? "<table class='tr-table'><thead><tr><th>Match</th><th>Conducteurs</th><th>Enregistré le</th></tr></thead><tbody>" +
          history.map(function (plan) {
            var item = matchById(plan.matchId);
            return "<tr><td>" + esc(item ? dateLabel(item.date) + " · " + (item.opp || "Match") : plan.matchId) +
              "</td><td>" + (Array.isArray(plan.drivers) ? plan.drivers.length : 0) + "</td><td>" +
              esc(plan.updatedAt ? new Date(plan.updatedAt).toLocaleString("fr-FR") : "—") + "</td></tr>";
          }).join("") + "</tbody></table>"
        : "<p class='tr-muted'>Aucun déplacement enregistré.</p>";
    }

    function save() {
      if (!current) {
        $("tr-msg").textContent = "Sélectionne un match.";
        return false;
      }
      plans[String(current)] = {
        matchId: String(current),
        place: $("tr-place").value.trim(),
        outboundAt: $("tr-out").value,
        returnAt: $("tr-back").value,
        drivers: drivers.slice(),
        updatedAt: new Date().toISOString()
      };
      if (!write(PLAN_KEY, plans)) {
        $("tr-msg").textContent = "Échec : stockage local indisponible.";
        return false;
      }
      return true;
    }

    $("tr-add").addEventListener("click", function () {
      var name = $("tr-driver").value.trim();
      var seats = Number($("tr-seats").value);
      if (!name || !Number.isInteger(seats) || seats < 1 || seats > 9) {
        $("tr-msg").textContent = "Saisis un conducteur et une capacité de 1 à 9 places.";
        return;
      }
      drivers.push({
        name: name,
        phone: $("tr-phone").value.trim(),
        seats: seats,
        direction: $("tr-direction").value,
        vehicle: $("tr-vehicle").value.trim()
      });
      $("tr-driver").value = "";
      $("tr-phone").value = "";
      $("tr-vehicle").value = "";
      $("tr-msg").textContent = "Conducteur ajouté à la proposition. Enregistre le plan pour le conserver.";
      render();
    });

    $("tr-drivers").addEventListener("click", function (event) {
      var button = event.target.closest("[data-remove]");
      if (!button) return;
      drivers.splice(Number(button.dataset.remove), 1);
      $("tr-msg").textContent = "Conducteur retiré de la proposition. Enregistre le plan pour conserver le changement.";
      render();
    });

    $("tr-save").addEventListener("click", function () {
      $("tr-msg").textContent = save()
        ? "Plan de transport enregistré sur cet appareil."
        : "Enregistrement impossible.";
      render();
    });

    $("tr-copy").addEventListener("click", async function () {
      var r = roster();
      var match = matchById(current);
      var lines = [
        "TRANSPORT · " + (match ? match.opp || "Match" : "Match"),
        match ? dateLabel(match.date) : "Date à confirmer",
        "Lieu : " + $("tr-place").value,
        "Aller : " + $("tr-out").value,
        "Retour : " + $("tr-back").value,
        "Joueurs présents : " + r.present.map(function (p) { return p.name; }).join(", "),
        "Conducteurs : " + drivers.map(function (d) {
          return d.name + " (" + d.seats + " places, " + d.direction + ")";
        }).join(", ")
      ];
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        $("tr-msg").textContent = "Récapitulatif copié. Envoi manuel à effectuer.";
      } catch (_) {
        $("tr-msg").textContent = "Copie indisponible sur cet appareil.";
      }
    });

    sel.addEventListener("change", function () {
      current = sel.value;
      load();
    });
    load();
    root.FootManagerTransport = Object.freeze({
      version: "1.2.0",
      getPlan: function (matchId) {
        if (!canReadMatch(matchId)) return null;
        var value = plans[String(matchId)];
        return value ? JSON.parse(JSON.stringify(value)) : null;
      },
      listPlans: function () {
        return Object.keys(plans).filter(canReadMatch).map(function (key) {
          return JSON.parse(JSON.stringify(plans[key]));
        });
      },
      getStatus: function () {
        var r = roster();
        var p = currentPlan();
        return {
          matchId: current || null,
          present: r.present.length,
          absent: r.absent.length,
          pending: r.pending.length,
          drivers: drivers.length,
          saved: !!plans[String(current)],
          outboundAt: p.outboundAt || "",
          returnAt: p.returnAt || ""
        };
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})(window);
