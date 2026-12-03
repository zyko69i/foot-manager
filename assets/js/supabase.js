// Stockage local uniquement : aucune connexion ni synchronisation cloud.
(function (root) {
  "use strict";

  function disabled() {
    return {
      enabled: false,
      mode: "local-only",
      message: "Le stockage cloud est désactivé. Les données restent dans le navigateur."
    };
  }

  root.FootManagerSupabase = Object.freeze({
    initSupabase: disabled,
    syncPending: disabled,
    getStatus: disabled
  });

  // Compatibilité avec les anciennes pages : ne jamais créer window.supabase
  // et ne jamais charger de SDK ou contacter un service distant.
  if (root.supabase) {
    try { delete root.supabase; } catch (_) { root.supabase = undefined; }
  }
})(typeof window !== "undefined" ? window : globalThis);
