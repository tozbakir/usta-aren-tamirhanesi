// src/ -> oyun.js (tek dosya) ve çevrimdışı önbellek listesi sw.js
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['safari15', 'chrome94'], outfile: 'oyun.js', legalComments: 'none' });
const oz = L => { const h = createHash('sha1'); for (const f of L) h.update(f).update(readFileSync(f)); return h.digest('hex').slice(0, 10); };
const files = ['index.html', 'style.css', 'oyun.js', 'manifest.json', ...readdirSync('assets').map(f => 'assets/' + f)].sort(), ses = readdirSync('voices').filter(f => f.endsWith('.mp3')).map(f => 'voices/' + f).sort();
// Oyun dosyaları küçük ve tek paket: yeni sürüm hemen kurulur. Sesler ayrı önbellekte, tek tek ve hataya dayanıklı iner.
writeFileSync('sw.js', `// tools/derle.mjs üretir, elle düzenlemeyin
const AD = 'usta-aren-${oz(files)}-o', SES = 'usta-aren-${oz(ses)}-s', D = ${JSON.stringify(['./', ...files])}, S = ${JSON.stringify(ses)};
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(D.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const eski = (await caches.keys()).filter(x => x.startsWith('usta-aren-') && x !== AD && x !== SES);
  await Promise.all(eski.map(x => caches.delete(x))); await self.clients.claim();
  if (eski.some(x => !x.endsWith('-s'))) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate && c.navigate(c.url).catch(() => {});
})()));
const sesler = async () => { const c = await caches.open(SES), var_ = new Set((await c.keys()).map(r => r.url)), L = S.filter(u => !var_.has(new URL(u, self.registration.scope).href)); await Promise.all([0, 1, 2, 3].map(async () => { while (L.length) { const u = L.shift(); try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await c.put(u, r); } catch (_) {} } })); };
self.addEventListener('message', e => { if (e.data === 'sesler') e.waitUntil(sesler()); });
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope)) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
`);
