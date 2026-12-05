// Journal local des actions et état de sauvegarde hors ligne.
(function() {
  const SYNC_KEY = "pendingSync";
  const LAST_SYNC_KEY = "lastSync";

  function getPending() {
    try { return JSON.parse(localStorage.getItem(SYNC_KEY) || "[]"); }
    catch (_) { return []; }
  }

  function addPending(action) {
    const pending = getPending();
    pending.push({
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      action,
      timestamp: new Date().toISOString(),
      user: (window.FootManagerAuth && FootManagerAuth.getCurrentUser()) || { role: "unknown" }
    });
    try { localStorage.setItem(SYNC_KEY, JSON.stringify(pending)); }
    catch (error) { console.error("Impossible d'enregistrer le journal local", error); }
    updateSyncBadge();
  }

  function clearPending() {
    localStorage.setItem(SYNC_KEY, "[]");
    localStorage.setItem(LAST_SYNC_KEY, JSON.stringify(new Date().toISOString()));
    updateSyncBadge();
  }

  // Le journal reste actif, mais aucun badge flottant n'est affiché sur les pages.
  function updateSyncBadge() { return; }

  function logAndSync(action, details) {
    const user = (window.FootManagerAuth && FootManagerAuth.getCurrentUser()) || { role: "unknown" };
    const entry = {
      date: new Date().toLocaleString("fr-FR"),
      user: user.name || user.role || "Utilisateur",
      action: String(action || "action"),
      details: JSON.stringify(details || {})
    };
    try {
      const journal = JSON.parse(localStorage.getItem("journal") || "[]");
      journal.push(entry);
      localStorage.setItem("journal", JSON.stringify(journal));
    } catch (error) {
      console.error("Impossible d'enregistrer le journal local", error);
    }
    addPending({ action: entry.action, details: details || {} });
  }

  window.logAndSync = logAndSync;
  window.FootManagerSync = { addPending, clearPending, getPending, updateSyncBadge };
  document.addEventListener("DOMContentLoaded", updateSyncBadge);
  window.addEventListener("storage", event => {
    if (event.key === SYNC_KEY) updateSyncBadge();
  });
})();
