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

  function updateSyncBadge() {
    const count = getPending().length;
    let badge = document.getElementById("sync-badge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "sync-badge";
      badge.style.cssText = "position:fixed;bottom:20px;right:20px;background:#16834a;color:#fff;padding:8px 14px;border-radius:20px;font-size:13px;font-weight:600;z-index:999;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.15);";
      document.body.appendChild(badge);
      badge.addEventListener("click", () => {
        const total = getPending().length;
        alert(total
          ? total + " action(s) sont conservées dans le journal local. Exporte régulièrement une sauvegarde JSON."
          : "Les données sont enregistrées sur cet appareil. Pense à créer une sauvegarde JSON.");
      });
    }
    badge.textContent = count ? "🗂 " + count + " action(s) journalisée(s)" : "💾 Sauvegarde locale active";
    badge.style.background = count ? "#a96908" : "#16834a";
  }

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
