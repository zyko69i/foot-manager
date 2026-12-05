(function () {
  "use strict";
  if (window.__footManagerGlobalDiagnostics) return;
  window.__footManagerGlobalDiagnostics = true;
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function showError(kind, reason, source, line, column) {
    function render() {
      try {
        var detail = reason && (reason.stack || reason.message) ? (reason.stack || reason.message) : String(reason || "Erreur inconnue");
        var file = source || (reason && reason.fileName) || "";
        var page = (document.body && document.body.dataset && document.body.dataset.page) || (location.pathname.split("/").pop() || "page inconnue");
        var panel = document.getElementById("fm-global-error-panel");
        if (!panel) {
          panel = document.createElement("section");
          panel.id = "fm-global-error-panel";
          panel.setAttribute("role", "alert");
          panel.setAttribute("aria-live", "assertive");
          panel.style.cssText = "box-sizing:border-box;margin:24px auto;max-width:900px;padding:24px 28px;border:2px solid #e8b8b8;border-radius:22px;background:#fff8f8;color:#713333;font:inherit;line-height:1.55;overflow-wrap:anywhere;box-shadow:0 8px 28px rgba(110,35,35,.06)";
          var target = document.getElementById("main") || document.querySelector("main") || document.body;
          if (!target) { document.addEventListener("DOMContentLoaded", render, {once:true}); return; }
          if (target === document.body) panel.style.margin = "24px 16px";
          else target.innerHTML = "";
          target.appendChild(panel);
        }
        panel.innerHTML = '<h1 style="margin:0 0 14px;color:#55a9d7;font-size:clamp(25px,5vw,38px);line-height:1.2">Erreur d’affichage de la page</h1>' +
          '<p style="margin:0 0 12px;font-size:clamp(17px,3vw,23px)">Le moteur a démarré, mais une erreur empêche cette page de fonctionner correctement.</p>' +
          '<p style="margin:8px 0"><strong>Page :</strong> ' + escapeHtml(page) + '</p>' +
          '<p style="margin:8px 0"><strong>Type :</strong> ' + escapeHtml(kind) + '</p>' +
          '<pre style="margin:8px 0 14px;padding:12px;border-radius:10px;background:#fff0f0;color:#713333;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 ui-monospace,monospace">' + escapeHtml(detail) + (file ? '\n' + escapeHtml(file) : "") + (line ? ':' + escapeHtml(line) : "") + (column ? ':' + escapeHtml(column) : "") + '</pre>' +
          '<p style="margin:0">Les données enregistrées ne sont pas supprimées. Transmets une capture de ce diagnostic pour identifier et corriger le problème.</p>';
      } catch (displayError) { console.error("[Foot Manager] Erreur pendant l’affichage du diagnostic", displayError); }
    }
    render();
  }
  window.addEventListener("error", function (event) {
    showError("Erreur JavaScript", event.error || event.message, event.filename, event.lineno, event.colno);
  });
  window.addEventListener("unhandledrejection", function (event) {
    showError("Promesse rejetée", event.reason);
  });
})();