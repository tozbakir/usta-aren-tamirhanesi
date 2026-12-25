// src/ -> oyun.js (tek dosya) ve çevrimdışı önbellek listesi sw.js
import { build } from 'esbuild';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['safari15', 'chrome94'], outfile: 'oyun.js', legalComments: 'none' });
const oz = L => { const h = createHash('sha1'); for (const f of L) h.update(f).update(readFileSync(f)); return h.digest('hex').slice(0, 10); };
const files = ['index.html', 'style.css', 'oyun.js', 'manifest.json', ...readdirSync('assets').map(f => 'assets/' + f)].sort(), ses = readdirSync('voices').filter(f => f.endsWith('.mp3')).map(f => 'voices/' + f).sort();
// Her sesin kendi özeti: yeni sürümde değişmeyenler eski önbellekten taşınır. Kısa sözler (sık söylenenler) önce iner.
const liste = Object.fromEntries([...ses].sort((a, b) => statSync(a).size - statSync(b).size).map(f => [f, createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 10)]));
// Oyun dosyaları küçük ve tek paket: yeni sürüm hemen kurulur. Sesler ayrı önbellekte, tek tek ve hataya dayanıklı iner.
writeFileSync('sw.js', `// tools/derle.mjs üretir, elle düzenlemeyin
const AD = 'usta-aren-${oz(files)}-o', SES = 'usta-aren-${oz(ses)}-s', D = ${JSON.stringify(['./', ...files])}, S = ${JSON.stringify(liste)};
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(D.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
const eskiler = async () => (await caches.keys()).filter(x => x.startsWith('usta-aren-') && x !== AD && x !== SES);
// Eski oyun dosyaları hemen silinir; eski sesler, değişmeyenleri taşınsın diye sesler() bitene dek kalır
self.addEventListener('activate', e => e.waitUntil((async () => {
  const eski = (await eskiler()).filter(x => !x.endsWith('-s'));
  await Promise.all(eski.map(x => caches.delete(x))); await self.clients.claim();
  if (eski.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate && c.navigate(c.url).catch(() => {});
})()));
const tam = u => new URL(u, self.registration.scope).href, ozet = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-1', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 10);
const indir = u => fetch(u, { cache: 'no-cache' });
const tasi = async (c, u, E) => { for (const o of E) { const r = await o.match(u); if (!r) continue; const b = await r.arrayBuffer(); if (await ozet(b) === S[u]) { await c.put(u, new Response(b, { headers: { 'Content-Type': 'audio/mpeg' } })); await o.delete(u); return true; } } return false; };
// Arka planda, iki koldan ve aralıklı: oyun oynanırken ağı ve işlemciyi doldurmaz. Yarıda kalırsa sonraki çağrıda eksikler tamamlanır.
let suren = null;
const sesler = () => suren ||= (async () => {
  const c = await caches.open(SES), var_ = new Set((await c.keys()).map(r => r.url)), L = Object.keys(S).filter(u => !var_.has(tam(u))), ad = (await eskiler()).filter(x => x.endsWith('-s')), E = await Promise.all(ad.map(x => caches.open(x))); let hata = 0;
  await Promise.all([0, 1].map(async () => { while (L.length) { const u = L.shift(); try { if (await c.match(u) || await tasi(c, u, E)) continue; const r = await indir(u); if (r.ok) await c.put(u, r); else hata++; } catch (_) { hata++; } await new Promise(r => setTimeout(r, 30)); } }));
  if (!hata) await Promise.all(ad.map(x => caches.delete(x)));
})().catch(() => {}).finally(() => { suren = null; });
self.addEventListener('message', e => { if (e.data === 'sesler') e.waitUntil(sesler()); });
const bul = (q, ad) => caches.match(q, { cacheName: ad, ignoreSearch: true });
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  const u = q.url.slice(self.registration.scope.length).split('?')[0], ses = u in S;
  // Çevrimdışıyken, henüz taşınmamış eski sese de razı ol
  const getir = async () => { const r = await indir(u); if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(SES).then(c => c.put(u, k)).catch(() => {})); } return r; };
  e.respondWith(bul(q, ses ? SES : AD).then(r => r || (ses && !q.headers.has('range') ? getir() : fetch(q)).catch(async h => { const r = await caches.match(q, { ignoreSearch: true }); if (r) return r; throw h; })));
});
`);
