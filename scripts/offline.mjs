// Runs after `expo export`: writes dist/sw.js, which keeps a full copy of the app in the
// browser. After one visit the prototype opens even with no internet.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dist = path.join(import.meta.dirname, '..', 'dist');
const files = fs
  .readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.relative(dist, path.join(entry.parentPath, entry.name)))
  .filter((file) => (/^(_expo|assets)\//.test(file) && !path.basename(file).startsWith('.')) || /^[^/]+\.(png|ico)$/.test(file))
  .sort();
const urls = ['/', '/phone.html', ...files.map((file) => encodeURI('/' + file))];
const version = createHash('sha1');
for (const file of ['index.html', 'phone.html', ...files]) version.update(file).update(fs.readFileSync(path.join(dist, file)));

fs.writeFileSync(
  path.join(dist, 'sw.js'),
  `const CACHE = 'app-${version.digest('hex').slice(0, 12)}';
const URLS = ${JSON.stringify(urls)};
// A redirected answer can't be used to open a page, so keep a plain copy.
const plain = async (response) =>
  response.redirected ? new Response(await response.blob(), { status: 200, headers: response.headers }) : response;
addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(URLS.map(async (url) => {
      const response = await fetch(url, { cache: 'reload' });
      if (response.ok) await cache.put(url, await plain(response));
      // A missing font is survivable; a missing page or script is not.
      else if (/^\\/(phone.html)?$|\\.js$/.test(url)) throw new Error(url);
    }));
    await skipWaiting();
  })());
});
addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await clients.claim();
  })());
});
// Pages: the newest one if the network answers within 3 seconds, else the saved copy.
const page = async (request) => {
  const saved = async () => (await caches.open(CACHE)).match(new URL(request.url).pathname.startsWith('/phone') ? '/phone.html' : '/');
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(3000) });
    return response.ok || response.type === 'opaqueredirect' ? response : (await saved()) ?? response;
  } catch {
    return (await saved()) ?? Response.error();
  }
};
addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') event.respondWith(page(request));
  else event.respondWith(caches.match(request, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit ?? fetch(request)));
});
`,
);
console.log(`sw.js keeps ${urls.length} files for offline use`);
