// Gemmer appen på telefonen, så den virker uden net.
// Hæv VERSION, når andre filer end index.html ændres.
const PREFIX = 'baekkenbund-', VERSION = PREFIX + 'v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon-180.png',
  'fonts/inter-latin-400-normal.woff2', 'fonts/inter-latin-500-normal.woff2',
  'fonts/inter-tight-latin-500-normal.woff2', 'fonts/inter-tight-latin-700-normal.woff2'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));

// Slet kun egne gamle versioner: andre apps på samme domæne deler cache-lageret.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

async function page(req) {
  const c = await caches.open(VERSION);
  const net = fetch(req, {cache: 'no-cache'}).then(async r => { if (r.ok) await c.put('./', r.clone()); return r; });
  net.catch(() => {});
  // Nyeste version fra nettet, men vent højst 2,5 sek på dårlig forbindelse.
  const slow = new Promise(r => setTimeout(r, 2500)).then(() => c.match('./'));
  try { return (await Promise.race([net, slow])) || await net; }
  catch { return (await c.match('./')) || Response.error(); }
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.respondWith(page(e.request));
  else e.respondWith(caches.open(VERSION).then(c => c.match(e.request)).then(r => r || fetch(e.request)));
});
