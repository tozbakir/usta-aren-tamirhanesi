// Masal motoru: 3 yaşa uygun, kaybetmenin olmadığı platform oyunu
// Dokunulan yere yürür, uçurumun kıyısında durur, bir dokunuşla mutlaka karşıya iner.
import * as K from '../core.js';
import { THREE, wait, anim, to, pop, shrink, ease, hop, arc, wiggle, emit, sparkle, nearest, onPlane, toScreen } from '../core.js';
import * as M from '../models.js';
import { grp, mat, V, mesh, sph, cyl, rbox } from '../models.js';
import { sfx, say, talk } from '../audio.js';
import { tell, cue, instruct, btn } from '../ui.js';
import { match, stop, nope, wp, rnd, shuffle } from '../games.js';
import { save } from '../save.js';
import { masalAren, masalKediba } from './oyuncu.js';
import { gokKubbe, yildizG, mt, ras, birlestir } from './dekor.js';
export { stop, nope, wp, rnd, shuffle, tell, cue, instruct, say, sfx, wait, anim, to, pop, shrink, ease, hop, arc, wiggle, emit, sparkle, nearest, onPlane, toScreen, THREE, K, M };
const OK = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M24 41V10M10 23 24 9l14 14"/></svg>';
const sin = (a, x, b) => Math.min(b, Math.max(a, x));

// Sahneyi perde kapalıyken hazırla: gölgelendiriciler beklemeden derlenir, sonra gizli ve uzak nesneler dahil her şey tek piksele bir kez çizilir.
// Böylece bütün geometri ve dokular ekran kartına önceden geçer, bir nesne ilk göründüğünde takılma olmaz.
export async function onHazirla(sn) {
  const s = K.scope, S = K.scene, R = K.renderer, b = new THREE.Vector4(); for (const o of S.children) if (o.isInstancedMesh && !o.instanceColor) o.setColorAt(0, new THREE.Color(1, 1, 1)); // parçacıklar
  await K.isit(S, sn); if (K.scope !== s) return; const eski = []; S.traverse(o => { eski.push(o, o.visible, o.frustumCulled); o.visible = true; o.frustumCulled = false; });
  R.getScissor(b); R.setScissor(0, 0, 1, 1); R.setScissorTest(true); R.shadowMap.needsUpdate = true; try { R.render(S, K.camera); } finally { R.shadowMap.needsUpdate = true; R.setScissorTest(false); R.setScissor(b); for (let i = 0; i < eski.length; i += 3) { eski[i].visible = eski[i + 1]; eski[i].frustumCulled = eski[i + 2]; } }
}

export function dunyaKur(ayar = {}) {
  const S = K.scope, r = S.root, every = f => S.onUpdate(f), P = { x: 0, y: 0, z: 0, yon: 1, v: 0, git: null, bas: false, hava: null, ust: null, oto: 0, yy: null };
  const o = { r, P, hard: save.level, plat: [], esyalar: [], yildizlar: [], every, kol: false, mod: 'yer', sinir: { x0: -1, y0: .5, y1: 6 }, hizi: 3.3, S };

  // ---------- Sahne kurma ----------
  const havuz = new Map(); // o.golgeKural(malzeme, ağlar): yakın süslerden hangileri gölge düşürür (yoksa hepsi)
  o.sabit = (g, uzak = g.position.z < -9, k = (uzak ? 'u' : 'y') + Math.floor(g.position.x / (uzak ? 30 : 12))) => { (havuz.get(k) || havuz.set(k, new THREE.Group()).get(k)).add(g); return g; };
  o.pisir = () => { for (const [k, g] of havuz) r.add(birlestir(g, { golge: k[0] === 'y' && (o.golgeKural || true) })); havuz.clear(); };
  o.koy = (g, x, y = 0, z = 0, ry = 0, s) => { g.position.set(x, y, z); g.rotation.y = ry; if (s) g.scale.setScalar(s); return o.sabit(g); }; // kımıldamayan süs
  o.ekle = (g, x, y = 0, z = 0, ry = 0, s) => { g.position.set(x, y, z); g.rotation.y = ry; if (s) g.scale.setScalar(s); r.add(g); return g; }; // oynayan nesne
  o.gok = (renkler, sis = [34, 95]) => { const d = gokKubbe(renkler); r.add(d); every(() => d.position.set(K.camera.position.x, 0, 0)); K.scene.fog = new THREE.Fog(renkler[2], ...sis); return d; };
  // Üstünde yürünen zemin. y sayı ya da x'e bağlı işlev (yokuş) olabilir; gorsel:false yalnız yürünen yer
  o.yer = ({ x0, x1, y = 0, ust = 0x9ad67a, yan = 0xcf9f72, d = 5, h = 7, z = -.5, gorsel = true, sarkik = true }) => {
    const p = { x0, x1, y }; o.plat.push(p); if (!gorsel || typeof y === 'function') return p; const w = x1 - x0, g = grp(null, [(x0 + x1) / 2, y, z]);
    rbox(w, h, d, .4, mt(yan, .95), [0, -h / 2 - .12, 0], null, g); rbox(w + .24, .5, d + .28, .24, mt(ust, .95), [0, -.25, 0], null, g);
    if (sarkik) for (let q = -w / 2 + .3; q < w / 2 - .1; q += ras(.34, .56)) mesh(new THREE.SphereGeometry(ras(.16, .24), 10, 8), mt(ust, .95), [q, -.44, d / 2 + .02], null, g).scale.set(1.15, ras(.8, 1.5), .5);
    o.sabit(g, false, 'yer' + havuz.size); return p; // uzun zemin süslerle birleşmez: onların bölge bölge elenmesini bozar
  };
  // Havada duran basamak: g modelinin üst yüzü y=0 olmalı. o.basamak(...).y değişirse basamak da oynar.
  o.basamak = (g, x, y, w = 1.8, ek = {}) => { o.ekle(g, x, y, 0); const p = { x0: x - w / 2, x1: x + w / 2, y, g, ...ek }; o.plat.push(p); every(() => { if (g.userData.sal) p.y = y + Math.sin(K.time.t * 1.3 + x) * g.userData.sal; g.position.y += (p.y - (p.basi || 0) - g.position.y) * .35; p.basi = (p.basi || 0) * .9; }); return p; };

  // ---------- Kahramanlar ----------
  const A = o.aren = masalAren(ayar.aren), Kb = o.kediba = masalKediba(); Kb.scale.setScalar(.72); r.add(A, Kb); const iz = []; let kIleri = null, kHava = null, bekle = 0, kenarSay = 0, bos = 0;
  o.basla = (x, y) => { P.x = x; P.y = y ?? yuk(bul(x, 0, 99), x) ?? 0; P.ust = bul(x, P.y, .6); iz.length = 0; for (let i = 20; i >= 0; i--) iz.push([P.x - i * .1, P.y]); Kb.position.set(P.x - 1.4, P.y, -.5); kam.c = null; };
  const yuk = (p, x) => p && (typeof p.y === 'function' ? p.y(sin(p.x0, x, p.x1)) : p.y);
  const bul = (x, y, yukari = .62, asagi = .95) => { let b = null, bd = 1e9; for (const p of o.plat) { if (p.kapali || x < p.x0 || x > p.x1) continue; const d = yuk(p, x) - y; if (d > yukari || d < -asagi) continue; if (Math.abs(d) < bd) { bd = Math.abs(d); b = p; } } return b; };
  o.zeminY = x => yuk(bul(x, P.y, 9, 99), x) ?? P.y;
  // Zıplanacak yer: dokunulan noktaya ya da gidilen yöne en uygun basamak
  const atla = (yon, tap) => { let b = null, bs = 1e9; for (const p of o.plat) { if (p.kapali || p === P.ust) continue; const gen = p.x1 - p.x0, lx = gen < 1.1 ? (p.x0 + p.x1) / 2 : sin(p.x0 + .5, P.x + yon * 1.7, p.x1 - .5), dx = (lx - P.x) * yon, y = yuk(p, lx), dy = y - P.y; if (dx < .2 || dx > 4.3 || dy > 2.7 || dy < -6) continue; const u = P.ust, bitisik = u && Math.abs(dy) <= .6 && p.x0 <= u.x1 + .1 && p.x1 >= u.x0 - .1; let s = tap ? Math.hypot(lx - tap.x, y + .6 - tap.y) : dx + Math.abs(dy) * .25 - (dy > .6 ? .4 : 0) + (dy < -.6 ? 2 : 0); if (bitisik) s += 5; if (lx > P.sag) continue; if (s < bs) { bs = s; b = { p, x: lx, y, bitisik }; } } return b; };
  const uc = (h, sonra, yuksek) => { const x0 = P.x, y0 = P.y, d = Math.abs(h.x - x0), T = .5 + d * .075 + Math.max(0, h.y - y0) * .06, H = yuksek ?? Math.max(.85, h.y - y0 + .75, (y0 - h.y) * .2); P.hava = { t: 0, T, f: k => { P.x = x0 + (h.x - x0) * k; P.y = y0 + (h.y - y0) * k + H * 4 * k * (1 - k) * (h.y > y0 + 1 ? .8 : 1); }, son: () => { P.x = h.x; P.y = h.y; P.ust = h.p; kondu(h.p); sonra?.(); } }; P.v = 0; };
  const kondu = p => { sfx.land(); if (p?.g) p.basi = .18; emit('ball', V(P.x, P.y + .05, .2), 5, { colors: [0xffffff, 0xf3e6cf], size: .08, up: .6, speed: 1.2, life: .45, g: 2 }); if (p?.sicrat) { const h = p.sicrat; sfx.jump(); p.basi = .4; uc({ p: bul(h.x, h.y, .7) || p, x: h.x, y: h.y }, null, Math.max(1.6, h.y - P.y + 1.2)); } p?.bas?.(p); };
  o.zipla = tap => { if (P.hava || o.mod === 'yuz') return; const yon = tap ? Math.sign(tap.x - P.x) || P.yon : P.yon; P.yon = yon; bos = 0; kIleriBit(); sfx.jump(); if (o.mod === 'kay') { if (P.hz) return; P.hz = 1; P.zy = 5.6; return; } const h = atla(yon, tap); if (h && !h.bitisik) { P.git = null; uc(h); } else { const lx = P.x + yon * (P.git !== null || P.bas ? 1.1 : 0), p = lx <= P.sag && bul(lx, P.y); uc(p ? { p, x: lx, y: yuk(p, lx) } : { p: P.ust, x: P.x, y: P.y }, null, 1.25); } };
  const kIleriBit = () => { if (kIleri) kIleri.bitti = true; };
  const kenarda = yon => { const h = atla(yon); return h && !h.bitisik ? h : null; };
  P.sag = 1e9; P.sol = -1e9;

  // ---------- Kare kare hareket ----------
  every((dt, t) => {
    const f = A.userData, u = Kb.userData; let hz = 0;
    if (P.hava) { const h = P.hava; h.t += dt; const k = Math.min(1, h.t / h.T); h.f(k); if (k >= 1) { P.hava = null; h.son(); } }
    else if (o.mod === 'yuz') { // serbest yüzme ya da uçma: parmağa doğru süzülür
      if (P.bas && K.pointer) { const q = onPlane(K.pointer.x, K.pointer.y, V(0, 0, 0), V(0, 0, 1)); if (q) { P.git = q.x; P.yy = q.y - 1; } } const gx = P.git === null ? P.x : sin(P.sol, P.git, P.sag), gy = P.yy === null ? P.y : sin(o.sinir.y0, P.yy, o.sinir.y1), dx = gx - P.x, dy = gy - P.y, d = Math.hypot(dx, dy), v = Math.min(o.hizi * 1.15, d * 2.6); P.vx = (P.vx || 0) + ((d > .05 ? dx / d * v : 0) - (P.vx || 0)) * Math.min(1, dt * 5); P.vy = (P.vy || 0) + ((d > .05 ? dy / d * v : 0) - (P.vy || 0)) * Math.min(1, dt * 5); P.x = sin(P.sol, P.x + P.vx * dt, P.sag); P.y += P.vy * dt; if (Math.abs(P.vx) > .35) P.yon = Math.sign(P.vx); hz = Math.min(1, d);
    } else if (o.mod === 'kay') { // kızak: kendi gider, dokununca zıplar
      P.oto += ((o.kol ? o.hizi * 1.75 : 0) - P.oto) * Math.min(1, dt * 1.6); P.x = Math.min(P.sag, P.x + P.oto * dt); const y = o.zeminY(P.x); if (P.hz) { P.zy -= 13 * dt; P.y += P.zy * dt; if (P.y <= y && P.zy < 0) { P.hz = 0; P.y = y; sfx.land(); } } else P.y += (y - P.y) * Math.min(1, dt * 18);
    } else {
      if (o.kol && P.bas && K.pointer && t > (P.don || 0)) { // kamera dönerken basılı parmağın yeri kaymasın
        const q = onPlane(K.pointer.x, K.pointer.y, V(0, P.y + 1, 0), V(0, 0, 1)); if (q) P.git = q.x; }
      if (P.git !== null) {
        const dx = sin(P.sol, P.git, P.sag) - P.x, yon = Math.sign(dx); if (Math.abs(dx) < .1) { if (!P.bas) { P.git = null; } P.v *= .6; }
        else {
          P.yon = yon; P.v += (Math.min(1, Math.abs(dx) * 1.6 + .25) * o.hizi - P.v) * Math.min(1, dt * 9); const nx = P.x + yon * P.v * dt, p = bul(nx + yon * .28, P.y) && bul(nx, P.y);
          if (p) { const y = yuk(p, nx), d = y - P.y; P.x = nx; if (p !== P.ust) { P.ust = p; p.bas?.(p); } P.y += d * Math.min(1, dt * 13); hz = P.v / o.hizi; bekle = 0; }
          else { // kıyı: aşağısı yakınsa kendi iner, karşı kıyı varsa çocuğu bekler
            P.v = 0; const h = kenarda(yon); if (h && P.otoAtla) o.zipla(); else if (h && h.y < P.y - .6 && h.x - P.x < 2.4 * yon) o.zipla(); else if (h) { bekle += dt; if (bekle > .3 && !kIleri) kGit(h); if (P.bas && bekle > 1.1) { bekle = 0; o.zipla(); } else if (!P.bas) P.git = null; } else P.git = null;
          }
        }
      } else P.v *= .8;
    }
    if (o.mod !== 'yuz' && !P.hava && P.ust?.g) P.y += (yuk(P.ust, P.x) - (P.ust.basi || 0) - P.y) * Math.min(1, dt * 14);
    A.position.set(P.x, P.y, P.z); f.hiz += (hz - f.hiz) * Math.min(1, dt * 12); f.hava = !!P.hava || !!P.hz; f.yuz = o.mod === 'yuz' && !o.binek; const ry = o.bak ?? (hz > .08 || f.hava ? P.yon * 1.12 : o.mod === 'kay' ? 1.2 : P.yon * .42); A.rotation.y += (ry - A.rotation.y) * Math.min(1, dt * 9);
    if (f.yuz) { A.rotation.x += (.55 * hz - A.rotation.x) * Math.min(1, dt * 4); A.position.y += Math.sin(t * 1.8) * .06; } else A.rotation.x *= .9;
    // Kediba: Aren'in izinden gelir, uçurumda öne geçip yolu gösterir
    const l = iz.at(-1); if (!l || Math.hypot(l[0] - P.x, l[1] - P.y) > .06) { iz.push([P.x, P.y]); if (iz.length > 260) iz.shift(); }
    let kh = 0, kx = Kb.position.x, ky = Kb.position.y; if (o.kedibaSerbest) { /* dünya kendi oynatır */ }
    else if (kHava) { kHava.t += dt; const k = Math.min(1, kHava.t / .6), q = kHava; Kb.position.set(q.a.x + (q.b.x - q.a.x) * k, q.a.y + (q.b.y - q.a.y) * k + Math.max(1, q.b.y - q.a.y + .7) * 4 * k * (1 - k) * .8, -.5); if (k >= 1) { kHava = null; u.hava = false; u.pose = 'wave'; } }
    else if (kIleri && !(kIleri.bitti && !P.hava && Math.abs(P.x - Kb.position.x) > .2 && (P.x - Kb.position.x) * kIleri.yon > -1.2)) { if (kIleri.p?.g) Kb.position.y += (yuk(kIleri.p, kx) - Kb.position.y) * .3; if (!kIleri.bitti && Math.abs(P.x - kIleri.ax) > 3) kIleri.bitti = true; }
    else {
      if (kIleri) { kIleri = null; u.pose = 'idle'; iz.length = 0; iz.push([kx, ky], [P.x, P.y]); } const ara = o.araK ?? 1.45; let d = 0, i = iz.length - 1; while (i > 0 && d < ara) { d += Math.hypot(iz[i][0] - iz[i - 1][0], iz[i][1] - iz[i - 1][1]); i--; }
      if (d >= ara * .8 || o.mod === 'yuz') { const q = iz[i], k = 1 - Math.exp(-dt * 9), nx = kx + (q[0] - kx) * k; let ny = ky + (q[1] - ky) * k; kh = Math.min(1, Math.abs(nx - kx) / dt / o.hizi || 0); Kb.position.set(nx, ny, Kb.position.z + (-.5 - Kb.position.z) * k); u.hava = o.mod === 'yer' && !bul(nx, ny, .25, .25); }
    }
    u.hiz += (kh - u.hiz) * Math.min(1, dt * 10); const kr = o.kedibaSerbest ? null : kh > .1 || kHava ? Math.sign(Kb.position.x - kx || 1) * 1.2 : P.x > Kb.position.x ? .5 : -.5; if (kr !== null) Kb.rotation.y += (kr - Kb.rotation.y) * Math.min(1, dt * 9); u.talking = talk.on;
    f.tick(dt, t); u.tick(dt, t); kamera(dt); toplama(dt, t);
    // Uzun süre kımıldamazsa Kediba nazikçe çağırır
    if (o.kol && !talk.on) { bos = P.bas || P.git !== null || P.hava || o.mod === 'kay' ? 0 : bos + dt; // sonraki tekrarları ui.js yapar
      if (bos > 6.5) { bos = -1e9; instruct(kenarda(P.yon) && !kenarda(P.yon).bitisik ? 'm_zipla' : 'm_gel'); hop(Kb, .3); } }
    dug?.classList.toggle('cagir', bekle > .3 || (!!kIleri && !kIleri.bitti));
  });
  const kGit = h => { if (o.kedibaSerbest) return; kIleri = { yon: P.yon, ax: P.x, p: h.p }; const gen = h.p.x1 - h.p.x0, bx = sin(h.p.x0 + .35, h.x + P.yon * 1.1, Math.max(h.p.x0 + .35, h.p.x1 - .35)); kHava = { t: 0, a: Kb.position.clone(), b: V(gen < 1.6 ? h.x : bx, h.y, -.5) }; Kb.userData.hava = true; sfx.meow(); if (kenarSay++ < 2) wait(.7).then(() => o.kol && kIleri && !kIleri.bitti && !talk.on && cue('m_zipla')); };

  // ---------- Kamera ----------
  const kam = o.kam = { c: null, g: null, w: 9.6, h: 5.4 }; let isikX = 1e9, isikY = 0; const hedefK = [], KD = [0, .12, 1];
  function kamera(dt) {
    const g = kam.g || { t: [P.x + P.yon * .9 * (o.mod === 'kay' ? 2.6 : 1), P.y + kam.h * .36, 0], d: [.03, .13, 1], w: kam.w, h: kam.h }; const n = hedefK, d = g.d || KD; n[0] = g.t[0]; n[1] = g.t[1]; n[2] = g.t[2]; n[3] = d[0]; n[4] = d[1]; n[5] = d[2]; n[6] = g.w; n[7] = g.h;
    if (!kam.c) kam.c = [...n]; else { const k = 1 - Math.exp(-dt * (kam.g ? 3.4 : 3)); for (let i = 0; i < 8; i++) kam.c[i] += (n[i] - kam.c[i]) * k; } const c = kam.c; K.shot([c[0], c[1], c[2]], [c[3], c[4], c[5]], c[6], c[7], 0);
    if (Math.abs(c[0] - isikX) > 1.5 || Math.abs(c[1] - isikY) > 1.5) { isikX = c[0]; isikY = c[1]; K.lightRig([isikX, isikY - 1, 0], 9.5); }
  }
  // Kamerayı bir noktaya odakla: at = [x,y,z] bakılan yer, w-h = görünmesi gereken genişlik-yükseklik
  o.odak = (at, w = 6, h = 4, d = [0, .12, 1]) => { kam.g = { t: at, d, w, h }; return wait(.9); };
  o.takip = () => { kam.g = null; return wait(.5); };

  // ---------- Yıldız toplama ----------
  let top = 0, gokkusagi = 0; const yG = yildizG(.27), yM = mat(0xffc93c, { roughness: .3, metalness: .25, emissive: 0xffa51f, emissiveIntensity: .25 });
  o.yildiz = (...l) => { for (const [x, y] of l) { const q = mesh(yG, yM, [x, y, 0], null, r); q.receiveShadow = false; q.userData.y = y; o.yildizlar.push(q); } };
  function toplama(dt, t) {
    for (let i = o.yildizlar.length - 1; i >= 0; i--) { const q = o.yildizlar[i]; q.rotation.y = t * 2 + q.position.x; q.position.y = q.userData.y + Math.sin(t * 2.4 + q.position.x) * .08; const dx = q.position.x - P.x, dy = q.position.y - P.y - 1.05; if (Math.abs(dx) < .75 && Math.abs(dy) < 1.35) { o.yildizlar.splice(i, 1); sfx.star(top % 8); sparkle(q.position, 12); const a = q.position.clone(); anim(.35, k => { q.position.lerpVectors(a, V(P.x, P.y + 2.6, 0), k); q.scale.setScalar(1 - k * .9); }).then(() => { q.visible = false; }); if (++top % 8 === 0) { gokkusagi = 6; sfx.win(); hop(Kb, .8, .7); } } }
    if ((gokkusagi -= dt) > 0 && Math.random() < dt * 40) emit('ball', Kb.position.clone().add(V(0, .6, -.1)), 1, { colors: [0xff8a8a, 0xffc36b, 0xfff08a, 0x9be59b, 0x8ecbff, 0xc9a4ff], size: .12, speed: .5, up: .4, life: 1, g: .3 });
  }

  // ---------- Kontrol ----------
  let dug = null; const T = { x: 0, y: 0, t: 0 };
  const kolAc = () => {
    o.kol = true; bos = 0; if (o.mod === 'yer' && !dug) { dug = document.createElement('button'); dug.className = 'dg zipla gecici'; dug.innerHTML = OK; dug.setAttribute('aria-label', 'Zıpla'); document.querySelector('#arayuz').append(dug); dug.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); K.idle.t = 0; dug?.classList.add('bas'); if (o.kol) o.zipla(); }); for (const q of ['pointerup', 'pointercancel', 'pointerleave']) dug.addEventListener(q, () => dug?.classList.remove('bas')); }
    S.input = {
      down(x, y) {
        T.x = x; T.y = y; T.t = K.time.t; bos = 0; const e = nearest(x, y, o.esyalar.filter(q => q.visible && !q.userData.kapali), 80); if (e) e.userData.dokun(e); // sürpriz dokunuşu yutmaz, yürüyüş sürer
        if (o.mod === 'kay') return o.zipla(); if (o.mod === 'yuz') { P.bas = true; return; }
        const a = toScreen(V(P.x, P.y + 1, 0)); if (Math.hypot(a.x - x, a.y - y) < 60) return o.zipla(); const q = onPlane(x, y, V(0, P.y + 1, 0), V(0, 0, 1)); if (!q) return; const yon = Math.sign(q.x - P.x), h = atla(yon, q);
        if (h && !h.bitisik && (Math.hypot(h.x - q.x, h.y + .6 - q.y) < 1.5 && h.y > P.y + .6 || !bul(P.x + yon * .6, P.y))) return o.zipla(q); P.git = q.x; P.bas = true;
      },
      move(x, y) { if (P.bas && o.mod === 'yer' && T.y - y > 70 && K.time.t - T.t < .4) { P.bas = false; T.t = -9; o.zipla(); } },
      up() { if (P.bas && K.time.t - T.t > .4 && o.mod === 'yer') P.git = null; P.bas = false; }, cancel() { P.bas = false; }
    };
    S.hint = () => { if (o.mod === 'kay') return V(P.x + 1, P.y + 1.2, 0); const h = o.mod === 'yer' && kenarda(P.yon); if (h && !bul(P.x + P.yon * .5, P.y)) return V(h.x, h.y + .5, 0); const x = Math.max(P.x + 1.7, Math.min(P.hedef ?? P.x + 3, P.x + 2.8)); return V(x, o.mod === 'yuz' ? P.y + 1 + ((o.yildizlar.find(q => q.position.x > P.x + 1)?.position.y ?? P.y + 1) - P.y - 1) * .5 : o.zeminY(x) + .5, 0); };
  };
  const kolKapa = () => { o.kol = false; if (o.mod === 'yuz') P.yy = P.y; P.bas = false; P.git = null; bekle = 0; dug?.remove(); dug = null; stop(); };
  // Çocuk yürür: Aren x'e varınca söz çözülür
  o.yuru = x => { kolAc(); P.sag = x; P.hedef = x; if (kam.g) P.don = K.time.t + 1; kam.g = null; const sol = P.sol === -1e9; if (sol) P.sol = P.x - 2.8; return new Promise(res => { const b = every(() => { if (o.mod === 'yer' && !P.hava && P.x > x - .9 && P.x < x - .12) { P.bas = false; P.git = x; } if (P.x < x - .12 || P.hava || P.hz) return; b(); kolKapa(); P.oto = 0; P.sag = 1e9; if (sol) P.sol = -1e9; res(); }); }); };
  // Kendi yürür (sahne geçişleri için)
  o.git = x => { P.git = x; P.otoAtla = true; return new Promise(res => { const b = every(() => { if (Math.abs(P.x - x) < .14 && !P.hava) { b(); P.git = null; P.otoAtla = false; res(); } else if (P.git === null && !P.hava) P.git = x; }); }); };
  o.poz = (k, s) => { A.userData.pose = Kb.userData.pose = k; if (s) return wait(s).then(() => { A.userData.pose = Kb.userData.pose = 'idle'; }); };
  // Yol üstü sürprizi: dokununca f çalışır, ilerlemeyi etkilemez
  o.surpriz = (g, f, tek) => { g.userData.dokun = () => { g.userData.kapali = true; if (!tek) wait(5).then(() => { g.userData.kapali = false; }); f(g); }; o.esyalar.push(g); return g; };

  // ---------- Öğretici etkileşimler (hepsi sonsuz deneme hakkı verir, el işareti yardım eder) ----------
  const sus = () => new Promise(res => { let n = 0; const b = every(dt => { if ((n += dt) > 4 || !talk.on) { b(); res(); } }); }); // son söz yarıda kesilmesin
  const girdi = i => { S.input = i; }, ipucu = f => { S.hint = f; };
  // Hepsine tek tek dokun. her(nesne, sira) her dokunuşta çalışır (beklenmez)
  o.tekTek = (l, her, px = 120) => new Promise(res => { let n = 0; const kal = [...l]; ipucu(() => kal[0] && wp(kal[0])); girdi({ down(x, y) { const g = nearest(x, y, kal, px); if (!g) return; kal.splice(kal.indexOf(g), 1); sfx.good(); sparkle(wp(g).add(V(0, 0, .3)), 10); her?.(g, n++); if (!kal.length) { stop(); wait(.8).then(res); } } }); });
  // Doğruyu seç. yanlis(nesne) içinde ne olduğunu nazikçe söyleyin; iki yanlıştan sonra doğrusu zıplar
  o.sec = (l, dogru, yanlis, px = 130) => new Promise(res => { let y0 = 0, sg, st = -9; ipucu(() => { const d = l.find(dogru); return d && wp(d).add(V(0, 0, .3)); }); girdi({ down(x, y) { let q = K.hit(x, y, l)?.object; while (q && !l.includes(q)) q = q.parent; const g = q || nearest(x, y, l, px); if (!g) return; if (dogru(g)) { stop(); sfx.good(); sparkle(wp(g).add(V(0, .3, .4)), 18); hop(g, .3); res(g); } else { K.idle.help = K.time.t + 6; sfx.nope(); wiggle(g, .14); if (g !== sg || K.time.t - st > 1.6) { sg = g; st = K.time.t; yanlis?.(g); } if (++y0 > 1) hop(l.find(dogru), .35); } } }); });
  // Sürükle bırak: parcalar[i].userData.key ile yuvalar {key, pos(ebeveyne göre)} eşleşir. ad(key) söylenecek ses kimliği
  o.tasi = ({ kok, parcalar, yuvalar, ad, oldu, R = .9, ...ek }) => match({ parent: kok, items: parcalar, slots: yuvalar, say: ad, onPlace: oldu, R, snapZ: ek.snapZ ?? .1, lift: ek.lift ?? .5, ...ek }).then(() => { stop(); return sus(); });
  // Basılı tut: sn saniye dolunca biter, bırakınca kaldığı yerde bekler. adim(k) 0-1
  o.basili = (g, sn, adim, { px = 150, birak } = {}) => new Promise(res => { let k = 0, bas = false; ipucu(() => bas ? null : Object.assign(wp(g), { tut: 1 })); girdi({ down(x, y) { bas = !!nearest(x, y, [g], px); if (bas) sfx.pick(); }, up() { if (bas) birak?.(k); bas = false; }, cancel() { bas = false; } }); const b = every(dt => { if (!bas) return; K.idle.t = 0; k = Math.min(1, k + dt / sn); adim?.(k, dt); if (k >= 1) { b(); stop(); sfx.good(); res(); } }); });
  // Parmağını gezdir: nesnenin yakınında toplam yol (ekran genişliğinin katı) dolunca biter. adim(k, dx, dy)
  o.surt = (g, yol, adim, { px = 190, yon } = {}) => new Promise(res => { let k = 0, a = null; ipucu(() => { const p = wp(g); return yon === 'y' ? { from: p.clone().add(V(0, .7, 0)), to: p.clone().add(V(0, -.7, 0)) } : { from: p.clone().add(V(-.8, 0, 0)), to: p.clone().add(V(.8, 0, 0)) }; }); girdi({ down(x, y) { a = [x, y]; const q = toScreen(wp(g)); if (Math.hypot(q.x - x, q.y - y) < px) { k = Math.min(.95, k + .06); adim?.(k, .02, 0); } }, move(x, y) { if (!a) return; const q = toScreen(wp(g)); if (Math.hypot(q.x - x, q.y - y) > px * Math.max(1, Math.min(innerWidth, innerHeight) / 700)) { a = [x, y]; return; } const dx = (x - a[0]) / innerWidth, dy = (y - a[1]) / innerWidth; a = [x, y]; k = Math.min(1, k + Math.hypot(dx, dy) / yol); adim?.(k, dx, dy); if (k >= 1) { stop(); sfx.good(); res(); } }, up() { a = null; }, cancel() { a = null; } }); });

  // ---------- Masal sonu: gökten üç elma ----------
  o.ucElma = async dost => {
    kolKapa(); o.poz('cheer'); await o.odak([P.x, P.y + 1.9, 0], 7, 5); instruct('m_elma'); const E = [-1.75, 0, 1.75].map((x, i) => { const g = elma(); o.ekle(g, P.x + x, P.y + 7 + i * .9, 1.1); g.userData.i = i; anim(1.6 + i * .3, k => { g.position.y = P.y + 7 + i * .9 + (3.35 - 7 - i * .9) * k; g.rotation.z = Math.sin(k * 9) * .25 * (1 - k); }, ease.bounce); return g; }); await wait(2.3); o.poz('idle');
    const al = [() => V(P.x + .3, P.y + 1.2, .5), () => Kb.position.clone().add(V(.5, .45, .5)), () => dost ? dost.userData.elma || wp(dost).add(V(0, .8, .5)) : V(P.x + 2.4, P.y + .4, .6)]; await o.tekTek(E, (g, n) => { cue('n' + (n + 1)); arc(g, al[n](), .6, .7); }, 130); o.poz('cheer'); K.confetti(); sfx.win(); await tell('m_elma_son'); o.poz('idle');
  };
  return o;
}
export function elma(c = 0xe8483f) { const g = new THREE.Group(); const q = new THREE.SphereGeometry(.42, 26, 20), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)) / .42; if (d < .5) p.setY(i, p.getY(i) * (1 - (.5 - d) * .55)); } q.computeVertexNormals(); mesh(q, mat(c, { roughness: .3 }), [0, 0, 0], null, g); cyl(.03, .035, .22, mt(0x7a4f2f), [0, .4, 0], [0, 0, .2], g, 8); sph(.13, mt(0x6fbf5a), [.16, .45, 0], [1.3, .35, .7], g); return g; }
