// Sauvegarde complète locale — aucune dépendance Supabase.
(function() {
  const STORAGE_KEYS = [
    "accounts", "club", "players", "matches", "trainings", "contacts",
    "pres", "attendance", "conv", "convCat", "convTeam", "presCat", "presTeam",
    "docCat", "docs", "evaluations", "matchDetails", "trainingPlans",
    "trainingLoad", "trainingLoadHistory", "trainingSessions", "transportPlans",
    "transportVehicles", "playerJourney", "playerInjuries", "playerGoals",
    "coaches", "seasonHistory", "injuries", "payments", "events",
    "announcements", "journal", "pendingSync", "lastSync",
    "convocaCampaigns", "attendanceMatchLinks"
  ];

  function readLocalData() {
    const data = {};
    STORAGE_KEYS.forEach((key) => {
      const raw = localStorage.getItem(key);
      if (raw === null) return;
      try { data[key] = JSON.parse(raw); }
      catch (_) { data[key] = raw; }
    });
    return data;
  }

  function download(name, content) {
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportAll() {
    if (!window.FootManagerAuth || FootManagerAuth.getCurrentUser()?.role !== "admin") {
      alert("Cette sauvegarde est réservée à l’administrateur.");
      return;
    }
    try {
      const localData = readLocalData();
      if (!Array.isArray(localData.players)) localData.players = [];
      if (!Array.isArray(localData.matches)) localData.matches = [];
      const payload = {
        app: "Foot Manager",
        version: 2,
        exportedAt: new Date().toISOString(),
        localData,
        excluded: [
          "Les fichiers joints stockés dans IndexedDB ne sont pas inclus.",
          "La session active n'est pas exportée : il faudra se reconnecter après restauration."
        ]
      };
      download("foot-manager-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(payload, null, 2));
      alert("Sauvegarde locale créée. Elle contient les données du club et les comptes. Protège ce fichier : il contient des codes de connexion et des données personnelles.");
    } catch (error) {
      console.error(error);
      alert("Impossible de créer la sauvegarde : " + error.message);
    }
  }

  function importAll(file) {
    if (!window.FootManagerAuth || FootManagerAuth.getCurrentUser()?.role !== "admin") {
      alert("La restauration est réservée à l’administrateur.");
      return;
    }
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(event) {
      try {
        const payload = JSON.parse(event.target.result);
        if (!payload || !payload.localData || typeof payload.localData !== "object" || Array.isArray(payload.localData)) {
          throw new Error("Format de sauvegarde invalide.");
        }
        const localData = payload.localData;
        if (payload.version >= 2 && !Array.isArray(localData.players)) {
          throw new Error("La sauvegarde ne contient pas la liste des joueurs.");
        }
        const message = "Remplacer les données locales du club par cette sauvegarde ?\n\nLes fichiers joints stockés dans IndexedDB ne sont pas inclus et ne seront pas transférés. Tu devras te reconnecter après l'import.";
        if (!confirm(message)) return;

        if (payload.version >= 2) STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
        Object.entries(localData).forEach(([key, value]) => {
          if (STORAGE_KEYS.includes(key)) localStorage.setItem(key, JSON.stringify(value));
        });
        localStorage.removeItem("currentUser");
        alert("Restauration terminée. Connecte-toi avec un compte présent dans la sauvegarde.");
        location.reload();
      } catch (error) {
        console.error(error);
        alert("Erreur d'import : " + error.message);
      }
    };
    reader.onerror = function() { alert("Impossible de lire ce fichier."); };
    reader.readAsText(file);
  }

  window.AdminExport = { exportAll, importAll };
})();
