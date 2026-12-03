// Sauvegarde et restauration locales : aucun accès à Supabase ou à un service distant.
(function() {
  "use strict";

  function exportAll() {
    try {
      const local = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || key === "currentUser") continue;
        const raw = localStorage.getItem(key);
        try { local[key] = JSON.parse(raw); }
        catch (_) { local[key] = raw; }
      }

      const exportData = {
        format: "foot-manager-local-backup",
        version: 2,
        storageMode: "local-only",
        exportedAt: new Date().toISOString(),
        localData: local
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "foot-manager-sauvegarde-locale-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
      alert("Sauvegarde locale téléchargée. Conserve ce fichier en lieu sûr.");
      return true;
    } catch (e) {
      console.error(e);
      alert("Erreur lors de la sauvegarde locale : " + e.message);
      return false;
    }
  }

  function importAll(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const data = JSON.parse(e.target.result);
        if (!data || !data.localData || typeof data.localData !== "object" || Array.isArray(data.localData)) {
          throw new Error("Format de sauvegarde invalide.");
        }
        if (!window.confirm("Restaurer cette sauvegarde locale ? Les valeurs locales portant les mêmes clés seront remplacées.")) return;

        Object.keys(data.localData).forEach(function(key) {
          if (key === "currentUser") return;
          const value = data.localData[key];
          localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
        });

        alert("Restauration locale terminée. La page va se recharger.");
        location.reload();
      } catch (err) {
        alert("Erreur d'import : " + err.message);
      }
    };
    reader.readAsText(file);
  }

  window.AdminExport = { exportAll: exportAll, importAll: importAll };
})();
