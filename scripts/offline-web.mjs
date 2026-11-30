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

await writeFile(join(root, worker), `const NAME = "caos-offline-${digest.digest('hex').slice(0, 16)}";
const ASSETS = ${JSON.stringify(assets)};
self.addEventListener("install", event => {
  event.waitUntil(caches.open(NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("caos-offline-") && key !== NAME)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.open(NAME).then(cache => cache.match("/index.html"))));
  } else if (ASSETS.includes(new URL(request.url).pathname)) {
    event.respondWith(caches.open(NAME).then(cache => cache.match(request)).then(hit => hit || fetch(request)));
  }
});
`);
