// src/ -> oyun.js (tek dosya) ve çevrimdışı önbellek listesi sw.js
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['safari15', 'chrome94'], outfile: 'oyun.js', legalComments: 'none' });
const files = ['index.html', 'style.css', 'oyun.js', 'manifest.json', ...readdirSync('assets').map(f => 'assets/' + f), ...readdirSync('voices').filter(f => f.endsWith('.mp3')).map(f => 'voices/' + f)].sort();
const h = createHash('sha1'); for (const f of files) h.update(f).update(readFileSync(f));
writeFileSync('sw.js', `// tools/derle.mjs üretir, elle düzenlemeyin
const AD = 'usta-aren-${h.digest('hex').slice(0, 10)}', D = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(D.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('usta-aren-') && x !== AD).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
`);
