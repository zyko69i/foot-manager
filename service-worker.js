"use strict";
const CACHE = "mimouni-soccer-stats-v40";
const FILES = ["./","./index.html","./categories.html","./fiche-joueur.html","./progression.html","./saisons.html","./saisons.js","./entraineurs.html","./entraineurs.js","./comptes.html","./matchs.html","./presences.html","./convocations.html","./documents.html","./terrains.html","./contacts.html","./parametres.html","./export.html","./style.css","./local-seed-base.js","./local-seed-u6.js","./local-seed-u7.js","./local-seed-u8.js","./local-seed-u9.js","./local-seed-u10.js","./local-seed-u11.js","./local-seed-u12.js","./local-seed-u13.js","./local-seed-u14.js","./local-seed-u15.js","./local-seed-u16.js","./local-seed-u17.js","./local-seed-u18.js","./local-seed-init.js","./common.js","./matchs-details.js","./entrainements-details.js","./charge-entrainement.js","./manifest.webmanifest","./favicon.svg"];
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
