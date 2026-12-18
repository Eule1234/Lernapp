const version = 'entdeckerland-v43';
const files = [
  "fuettern.html", "css/fuettern.css", "js/fuettern.js",
  "wissen-auswahl.html", "quiz.html", "css/quiz.css", "js/quiz.js", "js/aussagen.js",
  "matrix.html", "css/matrix.css", "js/matrix.js",
  "formen.html", "css/formen.css", "js/formen.js",
  "js/vorlesen.js",
  "deutsch-auswahl.html",
  "buchstaben-auswahl.html",
  "buchstaben.html",
  "js/buchstaben.js",
  "css/buchstaben.css",
  "assets/02-Hintergruende/sandkasten-sand.jpg",
  "assets/sterntiere.webp",
  "css/fuchs.css",
  "js/fuchs.js",
  "js/weitermachen.js",
  "ueben.html",
  "js/ueben.js",
  "js/versuche.js",
  "css/versuche.css",
  "css/ueben.css",
  "js/alltagsbilder.js",
  "app.webmanifest",
  "css/geraete.css",
  "alltag.html",
  "belohnung.html",
  "einkaufen.html",
  "eltern.html",
  "erfolg.html",
  "index.html",
  "lesen.html",
  "logik-auswahl.html",
  "mathe-auswahl.html",
  "mathe.html",
  "morgenroutine.html",
  "passt-nicht-erfolg.html",
  "passt-nicht.html",
  "profil.html",
  "profilauswahl.html",
  "reihenfolge-erfolg.html",
  "reihenfolge.html",
  "spielauswahl.html",
  "js/eltern.js",
  "js/family.js",
  "js/lernlevel.js",
  "js/logik-level.js",
  "js/lesen.js",
  "js/leserunde.js",
  "js/logik-auswahl.js",
  "js/mathe-auswahl.js",
  "js/mathe-fortschritt.js",
  "js/mathe.js",
  "js/navigation.js",
  "js/passt-nicht.js",
  "js/portraits.js",
  "js/profil.js",
  "js/profilauswahl.js",
  "js/pwa.js",
  "js/reihenfolge-erfolg.js",
  "js/reihenfolge.js",
  "js/spielmotive.js",
  "js/wissen-runde.js",
  "js/wissen.js",
  "css/alltag.css",
  "css/familie.css",
  "css/figuren.css",
  "css/landschaft.css",
  "css/lesen.css",
  "css/navigation.css",
  "css/profil.css",
  "css/spiele.css",
  "css/start.css",
  "css/style.css",
  "css/wissen.css",
  "assets/alltag.webp",
  "assets/icon-180.png",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/lernen.webp",
  "assets/profile.webp",
  "assets/tiere.webp",
  "assets/03-Spielmotive/alltagsbilder.webp",
  "assets/03-Spielmotive/apfel.png",
  "assets/03-Spielmotive/Entdeckerland_Plus.png",
  "assets/03-Spielmotive/Entdeckerland_Minus.png",
  "assets/03-Spielmotive/auto.png",
  "assets/03-Spielmotive/ball.png",
  "assets/03-Spielmotive/bett.png",
  "assets/03-Spielmotive/buch.png",
  "assets/03-Spielmotive/clownfisch.png",
  "assets/03-Spielmotive/elefant.png",
  "assets/03-Spielmotive/formen.png",
  "assets/03-Spielmotive/globus.png",
  "assets/03-Spielmotive/kuh.png",
  "assets/03-Spielmotive/pfote.png",
  "assets/03-Spielmotive/puzzleteile.png",
  "assets/03-Spielmotive/ringplanet.png",
  "assets/03-Spielmotive/schnuerschuhe.png",
  "assets/03-Spielmotive/sonne.png",
  "assets/03-Spielmotive/t-shirt.png",
  "assets/03-Spielmotive/zahlen.png",
  "assets/03-Spielmotive/zahnbuerste-und-zahnpasta.png",
  "assets/01-Figuren/avatar-hase.png",
  "assets/01-Figuren/fuchs-nachdenken.webp",
  "assets/01-Figuren/fuchs-begruessung.webp",
  "assets/01-Figuren/fuchs-jubel.webp"
];

// Nur statische App-Dateien speichern. Profile bleiben im lokalen Familienspeicher.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => Promise.all(files.map(async file => {
    const response = await fetch(file, {credentials:'omit', mode:'same-origin'});
    if (!response.ok) throw new Error('App-Datei nicht verfügbar: ' + file);
    if (!response.redirected && !noStore(response)) await cache.put(file, response);
  }))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('entdeckerland-') && key !== version)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

function noStore(response) {
  return /\bno-store\b/i.test(response.headers.get('Cache-Control') || '');
}

const paths = new Set(files.map(file => new URL(file, self.registration.scope).pathname));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  // Spielparameter ändern die Logik, aber nicht die ausgelieferte HTML-Datei.
  let path = url.pathname;
  if (path.endsWith('/')) path += 'index.html';
  else if (!paths.has(path) && request.mode === 'navigate') path += '.html';
  if (!paths.has(path)) return;

  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request);
    } catch {
      // Ohne Verbindung die zuletzt gespeicherte Version öffnen.
    }
    const cache = await caches.open(version);
    // Keine Umleitungen oder ausdrücklich nicht speicherbaren Antworten ablegen.
    if (response?.redirected) return response;
    if (response && noStore(response)) {
      await cache.delete(path);
      return response;
    }
    if (response?.ok) {
      await cache.put(path, response.clone()).catch(() => {});
      return response;
    }
    return await cache.match(path) || response || Response.error();
  })());
});
