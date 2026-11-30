"use strict";
const CACHE = "mimouni-soccer-stats-v46";
const FILES = [
  "./",
  "./index.html",
  "./categories.html",
  "./fiche-joueur.html",
  "./progression.html",
  "./saisons.html",
  "./comptes.html",
  "./matchs.html",
  "./presences.html",
  "./convocations.html",
  "./documents.html",
  "./terrains.html",
  "./contacts.html",
  "./parametres.html",
  "./export.html",
  "./calendrier.html",
  "./blessures.html",
  "./cotisations.html",
  "./statistiques.html",
  "./evenements.html",
  "./journal.html",
  "./annonces.html",
  "./assets/css/style.css",
  "./assets/js/common.js",
  "./assets/js/agnes-training-engine.js",
  "./assets/js/charge-entrainement.js",
  "./assets/js/entrainements-details.js",
  "./assets/js/entraineurs.js",
  "./assets/js/matchs-details.js",
  "./assets/js/saisons.js",
  "./manifest.webmanifest",
  "./assets/images/favicon.svg"
];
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