"use strict";
const CACHE = "mimouni-soccer-stats-v62";
const FILES = ["./","./agnes-training-engine.js","./annonces.html","./assets/css/style.css","./assets/images/favicon.svg","./assets/js/admin-export.js","./assets/js/auth.js","./assets/js/common.js","./assets/js/entraineurs.js","./assets/js/matchs-details.js","./assets/js/modules/roles-nav.js","./assets/js/nexus/admin.js","./assets/js/nexus/bridge.js","./assets/js/nexus/coachs.js","./assets/js/nexus/communication.js","./assets/js/nexus/convoca.js","./assets/js/nexus/effectif.js","./assets/js/nexus/entrainement.js","./assets/js/nexus/match.js","./assets/js/nexus/orchestrator.js","./assets/js/nexus/performance.js","./assets/js/nexus/registry.js","./assets/js/nexus/transport.js","./assets/js/saisons.js","./assets/js/service-worker.js","./assets/js/supabase.js","./assets/js/sync.js","./assets/js/theme.js","./blessures.html","./calendrier.html","./categories.html","./charge-entrainement.js","./common.js","./comptes.html","./contacts.html","./convocations.html","./cotisations.html","./documents.html","./entrainements-details.js","./entraineurs.html","./entraineurs.js","./evenements.html","./export.html","./favicon.svg","./fiche-joueur.html","./index.html","./journal.html","./login.html","./manifest.webmanifest","./matchs-details.js","./matchs.html","./mon-compte.html","./parametres.html","./presences.html","./progression.html","./saisons.html","./saisons.js","./statistiques.html","./style.css","./terrains.html","./transport.html"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith("mimouni-soccer-stats-") && key !== CACHE).map(key => caches.delete(key))
  )));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
      return response;
    }).catch(async () => (await caches.match(request)) || (await caches.match("./index.html"))));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});