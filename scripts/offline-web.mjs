import { copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';

const root = resolve('dist');
const worker = 'caos-sw.js';
const entries = await readdir(root, { recursive: true, withFileTypes: true });
const files = entries.filter(entry => entry.isFile())
  .map(entry => relative(root, join(entry.parentPath, entry.name)))
  .filter(path => path !== worker && !path.endsWith('.map') && !path.endsWith('.zip'))
  .sort();
const digest = createHash('sha256').update(await readFile(new URL(import.meta.url)));
for (const path of files) {
  digest.update(path);
  digest.update(await readFile(join(root, path)));
}
const assets = files.map(path => '/' + path.split(sep).map(encodeURIComponent).join('/'));

await writeFile(join(root, worker), `const PREFIX = "caos-offline-";
const NAME = PREFIX + "${digest.digest('hex').slice(0, 16)}";
const ASSETS = ${JSON.stringify(assets)};

async function previousCaches() {
  return (await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== NAME).reverse();
}

async function cachedExpoAsset(request) {
  for (const key of await previousCaches()) {
    const hit = await caches.match(request, { cacheName: key });
    if (hit) return hit;
  }
  return fetch(request);
}

self.addEventListener("install", event => {
  event.waitUntil(caches.open(NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  // An open page can still request a lazy-loaded chunk from the last release.
  event.waitUntil(previousCaches().then(keys => Promise.all(keys.slice(1)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.open(NAME).then(cache => cache.match("/index.html"))));
  } else if (ASSETS.includes(pathname)) {
    event.respondWith(caches.match(request, { cacheName: NAME }).then(hit => hit || fetch(request)));
  } else if (pathname.startsWith("/_expo/static/")) {
    event.respondWith(cachedExpoAsset(request));
  }
});
`);

await copyFile(new URL('../CAOS-WiFi.apk', import.meta.url), new URL('../dist/CAOS-WiFi.apk', import.meta.url));
