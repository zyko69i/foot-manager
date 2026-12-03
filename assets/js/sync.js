// Journal local des opérations. Aucune synchronisation distante.
(function() {
  "use strict";
  const SYNC_KEY = "pendingSync";
  const LAST_SYNC_KEY = "lastSync";

  function getPending() {
    try {
      const value = JSON.parse(localStorage.getItem(SYNC_KEY) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (e) { return []; }
  }

  // Le nom historique addPending est conservé pour ne pas casser les pages
  // existantes ; les opérations restent exclusivement dans le navigateur.
  function addPending(action) {
    const pending = getPending();
    pending.push({
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      action: action,
      timestamp: new Date().toISOString(),
      user: (window.FootManagerAuth && FootManagerAuth.getCurrentUser()) || { role: "unknown" }
    });
    try {
      localStorage.setItem(SYNC_KEY, JSON.stringify(pending));
    } catch (e) {
      console.warn("Journal local indisponible :", e);
    }
    updateSyncBadge();
    return pending.length;
  }

  function clearPending() {
    try {
      localStorage.setItem(SYNC_KEY, "[]");
      localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
    } catch (e) {}
    updateSyncBadge();
  }

  function updateSyncBadge() {
    if (!document.body) return;
    const count = getPending().length;
    let badge = document.getElementById("sync-badge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "sync-badge";
      badge.setAttribute("role", "status");
      badge.style.cssText = "position:fixed;bottom:20px;right:20px;background:#245b86;color:#fff;padding:8px 14px;border-radius:20px;font-size:13px;font-weight:600;z-index:999;box-shadow:0 4px 12px rgba(0,0,0,.15);";
      document.body.appendChild(badge);
    }
    badge.textContent = count ? "Journal local : " + count + " opération(s)" : "Stockage local actif";
    badge.title = "Données conservées dans ce navigateur. Aucune synchronisation cloud.";
  }

  window.FootManagerSync = Object.freeze({
    addPending: addPending,
    clearPending: clearPending,
    getPending: getPending,
    updateSyncBadge: updateSyncBadge,
    getStatus: function() {
      return { mode: "local-only", pendingLocalOperations: getPending().length, cloudSync: false };
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", updateSyncBadge);
  } else {
    updateSyncBadge();
  }
  window.addEventListener("storage", function(e) {
    if (e.key === SYNC_KEY) updateSyncBadge();
  });
})();
