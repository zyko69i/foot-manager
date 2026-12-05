"use strict";
const CACHE = "mimouni-soccer-stats-v59";
const FILES = ["./","./index.html","./categories.html","./fiche-joueur.html","./progression.html","./saisons.html","./saisons.js","./entraineurs.html","./entraineurs.js","./comptes.html","./matchs.html","./presences.html","./convocations.html","./transport.html","./documents.html","./terrains.html","./contacts.html","./parametres.html","./export.html","./style.css","./common.js","./assets/js/nexus/registry.js","./assets/js/nexus/bridge.js","./assets/js/nexus/convoca.js","./assets/js/nexus/transport.js","./assets/js/nexus/effectif.js","./assets/js/nexus/entrainement.js","./assets/js/nexus/coachs.js","./assets/js/nexus/match.js","./assets/js/nexus/performance.js","./assets/js/nexus/admin.js","./assets/js/nexus/communication.js","./assets/js/nexus/orchestrator.js","./matchs-details.js","./entrainements-details.js","./charge-entrainement.js","./manifest.webmanifest","./favicon.svg","./login.html","./mon-compte.html","./assets/css/style.css","./assets/images/favicon.svg","./assets/js/theme.js","./assets/js/auth.js","./assets/js/sync.js","./assets/js/supabase.js","./assets/js/modules/roles-nav.js","./assets/js/common.js","./assets/js/saisons.js","./assets/js/entraineurs.js","./blessures.html","./calendrier.html","./cotisations.html","./statistiques.html","./evenements.html","./journal.html","./annonces.html","./agnes-training-engine.js"];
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