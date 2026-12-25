import * as K from './core.js';
import { THREE, newScope, shot, wait, anim, to, pop, ease, hop, sparkle, nearest, toScreen, frameHooks } from './core.js';
import * as M from './models.js';
import { V, grp, cyl, sph, tor, rbox, mat, bake, COLORS } from './models.js';
import { sfx, hush, talk, say } from './audio.js';
import * as UI from './ui.js';
import { $, ICON, btn, press, tell, instruct } from './ui.js';
import * as G from './games.js';
import * as F from './finals.js';
import './models2.js';
import './models3.js';
import * as G2 from './games2.js';
import * as G3 from './games3.js';
import * as F2 from './finals2.js';
import * as G4 from './games4.js';
import * as F3 from './finals3.js';
import { makeAren } from './aren.js';
import { makeKediba } from './kediba.js';
import { save, store, reset } from './save.js';
import * as MS from './masal/index.js';

const CH = [
  { id: 'kamyon', camur: 1, inik: 1, ad: 'Tonton', renk: '#ff9a1a', adim: [c => G.yika(c), c => G.pompa(c), c => G.vida(c), c => G.karistir(c, 'turuncu'), c => G.boya(c, 'turuncu')], son: c => F.surus(c, 'meyve') },
  { id: 'kepce', ad: 'Kepçik', renk: '#f2b705', adim: [c => G.sekil(c), c => G.disli(c), c => G.vida(c, { order: 1 }), c => G.boya(c)], son: c => F.kazi(c) },
  { id: 'itfaiye', camur: 1, ad: 'Alev', renk: '#e8283a', adim: [c => G.yika(c), c => G.boru(c), c => G.vida(c), c => G.boya(c)], son: c => F.yangin(c) },
  { id: 'canavar', inik: 1, ad: 'Gürgür', renk: '#35b84b', adim: [c => G.pompa(c), c => G.kablo(c), c => G.oruntu(c), c => G.karistir(c, 'yesil'), c => G.boya(c, 'yesil'), c => susle(c)], son: c => F.surus(c, 'balon') },
  { id: 'camasir', ev: 1, ad: 'Köpük', renk: '#19a8b8', adim: [c => G.disli(c), c => G.kablo(c), c => G.boya(c)], son: c => F.camasir(c) },
  { id: 'bulasik', ev: 1, ad: 'Şıkır', renk: '#8a4be0', adim: [c => G.boru(c), c => G.sekil(c), c => G.karistir(c, 'mor'), c => G.boya(c, 'mor')], son: c => F.bulasik(c) },
  // 2. ada
  { id: 'araba', ad: 'Fıstık', adim: [c => G3.benzin(c), c => G3.buyuk(c), c => G.boya(c)], son: c => F2.trafik(c) },
  { id: 'cekici', ad: 'Kanca', adim: [c => G3.alet(c), c => G2.sirala(c), c => G3.cikartma(c)], son: c => F2.cekme(c) },
  { id: 'fon', ev: 1, ad: 'Fön', adim: [c => G3.sicak(c), c => G2.hafiza(c), c => susle(c)], son: c => F2.kuafor(c) },
  { id: 'ucak', ad: 'Pırpır', adim: [c => G2.yapboz(c), c => G3.renkavi(c), c => G.boya(c)], son: c => F2.ucus(c) },
  { id: 'robot', ad: 'Bip', adim: [c => G3.cevir(c), c => G2.melodi(c), c => G3.cikartma(c)], son: c => F2.kod(c) },
  // 3. ada
  { id: 'dev', ad: 'Kükrer', adim: [c => G3.iz(c), c => G2.kac(c), c => susle(c)], son: c => F2.ezme(c) },
  { id: 'tren', ad: 'Çufçuf', adim: [c => G3.komur(c), c => G3.duygu(c), c => G.boya(c)], son: c => F2.istasyon(c) },
  { id: 'traktor', ad: 'Toprak', adim: [c => G3.saklan(c), c => G3.golge(c), c => G3.cikartma(c)], son: c => F2.tarla(c) },
  { id: 'cop', ad: 'Tombik', adim: [c => G3.farkli(c), c => G3.yarim(c), c => G.boya(c)], son: c => F2.geri(c) },
  { id: 'roket', ad: 'Işık', adim: [c => G3.cam(c), c => c.hard ? G2.harf(c, 'ROKET') : G2.gok(c), c => susle(c)], son: c => F2.uzay(c) },
  // 4. ada
  { id: 'top', ad: 'Zıpır', adim: [c => G4.nerede(c), c => G4.pas(c), c => G.boya(c)], son: c => F3.penalti(c) },
  { id: 'pota', ad: 'Basket', adim: [c => G4.toplar(c), c => G4.yukseklik(c), c => G3.cikartma(c)], son: c => F3.basketAt(c) },
  { id: 'yaris', ad: 'Rüzgâr', adim: [c => G4.parca(c), c => G4.hizli(c), c => susle(c)], son: c => F3.yaris(c) },
  { id: 'ambulans', ad: 'Şifa', adim: [c => G4.vucut(c), c => G4.bant(c), c => G.boya(c)], son: c => F3.hastane(c) },
  { id: 'dis', ev: 1, ad: 'Fırfır', adim: [c => G4.dost(c), c => G4.sira(c), c => G3.cikartma(c)], son: c => F3.fircala(c) },
  { id: 'kediba', ad: 'Kediba', adim: [c => G4.dikis(c), c => G4.hava(c), c => susle(c)], son: c => F3.uyku(c) }
];
// Adalar: her adanın bölümleri kendi içinde sırayla açılır, adalar arasında serbestçe gezilir
const ISLES = [{ a: 0, n: 6, ot: 0x8fd46a, kum: 0xf6dda6 }, { a: 6, n: 5, ot: 0xc5d86a, kum: 0xffe0b8 }, { a: 11, n: 5, ot: 0x9ad9b4, kum: 0xe6e0f2 }, { a: 16, n: 6, ot: 0x9ccf74, kum: 0xffdcc4 }];
const isleOf = i => ISLES.findIndex(q => i < q.a + q.n);
const thumbs = {}, state = { screen: '' }; const isDone = i => !!save.done[CH[i].id], nextIn = q => { for (let i = q.a; i < q.a + q.n; i++) if (!isDone(i)) return i; return 99; };
function enter(name) { hush(); UI.clear(); fade(false); document.body.classList.remove('yikama'); K.scene.fog = null; const s = newScope(); state.screen = name; document.body.dataset.ekran = name; K.idle.t = 0; K.lightRig([0, 1, 0], 9); return s; }
let garageCache; function garage() { const g = garageCache ||= K.ortak(M.makeGarage()); return g.clone(true); }
const live = (o, who) => K.scope.onUpdate((dt, t) => { if (who) o.userData.talking = talk.on; o.userData.tick(dt, t); });
const home = f => btn('ev gecici', ICON.home, f, 'Haritaya dön');
const mainBtn = (html, f, cls = '') => btn('ana gecici ' + cls, html, f, 'Devam');

// ---- Açılış ----
function title() {
  enter('acilis'); const r = K.scope.root; r.add(garage()); const v = M.makeVehicle('kamyon', save.custom.kamyon), a = makeAren(), b = makeKediba(); v.position.set(-.35, .14, -1.7); v.rotation.y = -.75; a.position.set(2.5, .14, 1); a.scale.setScalar(1.25); a.rotation.y = -.25; a.userData.pose = 'wave'; b.position.set(-2.9, .14, 1.1); b.scale.setScalar(1.45); b.userData.pose = 'wave'; b.rotation.y = .35; r.add(v, a, b); live(v); live(a); live(b, true);
  shot([0, 1.95, 0], [0, .1, 1], 8.6, 5.4, 0); const l = document.createElement('div'); l.className = 'logo gecici'; l.innerHTML = '<b>Usta Aren</b><span>Çılgın Tamirhane</span>'; $('#arayuz').append(l);
  mainBtn(ICON.play, () => { sfx.win(); say('merhaba').then(() => { if (state.screen !== 'acilis') return; let d; try { d = JSON.parse(sessionStorage.getItem('devam')); sessionStorage.removeItem('devam'); } catch (_) {} d && CH[d[0]] ? chapter(d[0], d[1]) : MS.secim(); }); a.userData.pose = 'cheer'; hop(v, .4); document.querySelector('.ana')?.classList.add('gizli'); }, 'buyuk'); K.scope.hint = () => ({ el: document.querySelector('.ana:not(.gizli)') }); parentBtn();
}

// ---- Harita ----
const isles = []; let page = -1, justDone = false; const ST0 = [[-5.6, 1.9], [-2.2, .4], [-4.2, -3], [.6, -3.4], [2.5, .2], [5.9, -2.4]];
// Adanın durağan zemini ve bölüm araçlarının tek parça hâli: bir kez kurulur, ekran kartında kalır
function adaZemin(j) {
  if (isles[j]) return isles[j]; const Q = ISLES[j], ST = ST0.slice(0, Q.n);
  const g = grp(null); const ring = (w, h, d, y, c, k = 1) => { const s = new THREE.Shape(), n = 40; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = 1 + .06 * Math.sin(a * 3 + 1) + .04 * Math.sin(a * 5); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w * q * k, Math.sin(a) * d * q * k); } M.ext(s, h, .25, mat(c, { roughness: .95 }), [0, y, -.8], [-1.571, 0, 0], g); }; ring(9.2, .3, 6, -.75, Q.kum); ring(8.6, .5, 5.4, -.38, Q.ot);
  const pts = ST.map(p => V(p[0], .12, p[1])); const cv = new THREE.CatmullRomCurve3(pts); const rd = M.mesh(new THREE.TubeGeometry(cv, 90, .46, 8), mat(0xffe3ac, { roughness: .95 }), [0, .1, 0], null, g); rd.scale.y = .25; for (let i = 0; i < 44; i++) { const p = cv.getPoint((i + .5) / 44); sph(.07, M.white, [p.x, .25, p.z], [1, .3, 1], g); }
  for (const [x, z, s, k] of [[-7.4, -.9, 1, 0], [-6.6, -2, .9, 1], [-1.6, -4.7, 1.05, 1], [-.6, -5.4, .9, 0], [3.4, -5, 1, 0], [4.6, -4.7, .85, 1], [7.4, -.4, 1, 0], [6.4, .9, .8, 1], [-7.9, 2.2, .7, 1], [-7.300, 1, .8, 0], [.3, -1.3, .7, 0], [-3.4, 3.3, .6, 1]]) { const t = k ? M.pine(s) : M.tree(s, j === 1 ? [0xffa84a, 0xff8f6a, 0xe8c04a][Math.abs(x * 10 | 0) % 3] : j === 2 ? (x > 0 ? 0xb99be8 : 0x5cc0a0) : j === 3 ? [0xff9ab8, 0x7fce57, 0xffc2d4][Math.abs(x * 10 | 0) % 3] : x > 3 ? 0xffa84a : 0x5cc05a); t.position.set(x, .1, z); g.add(t); }
  for (const p of ST) { cyl(1.25, 1.4, .24, M.white, [p[0], .22, p[1]], null, g, 40); }
  const hs = grp(g, [0, 0, 0]); for (const [x, z, c] of [[-1, 1.9, 0xff8b5a], [1.2, 2.8, 0x3fa9ff]]) { rbox(.9, .8, .8, .08, mat(0xfff0d8), [x, .55, z], null, hs); M.mesh(new THREE.ConeGeometry(.8, .6, 4), mat(c), [x, 1.24, z], [0, .785, 0], hs); rbox(.24, .42, .06, .04, mat(0x9a5b32), [x, .36, z + .4], null, hs); } return isles[j] = K.ortak(bake(g), true);
}
const baked = new Map(), kabukAd = i => isDone(i) + JSON.stringify(save.custom[CH[i].id] || {}), kabukVar = i => baked.get(CH[i].id)?.k === kabukAd(i);
const haritaArac = c => { const v = M.makeVehicle(c.id, save.custom[c.id]); v.scale.setScalar(.55); v.rotation.y = G.isApp(v) ? G.POSE(v) + .15 : -.55; return v; };
function kabuk(i) {
  const c = CH[i], e = baked.get(c.id); if (kabukVar(i)) return e.o; if (e) K.ortakSil(e.o);
  const v = haritaArac(c); v.userData.setMood(isDone(i) ? 1 : 0); v.userData.tick(.01, 0); const o = K.ortak(bake(v), true); baked.set(c.id, { k: kabukAd(i), o }); return o;
}
// Boşta hazırlık: gidilecek ada, çocuk dokunmuyorken parça parça kurulur; ekran değişince kaldığı yerden sürer
let hazirT; function hazirla(L) {
  clearTimeout(hazirT); const is = []; // [gerekli mi, yap]
  for (const j of L) { const q = ISLES[j]; if (!q) continue; is.push([() => !isles[j], () => adaZemin(j)]); const nx = nextIn(q); if (nx !== 99) for (let i = q.a; i < q.a + q.n; i++) if (i !== nx) is.push([() => !kabukVar(i), () => kabuk(i)]); }
  const tik = () => {
    if (!['acilis', 'secim', 'harita'].includes(state.screen)) return;
    if (!K.pointer && K.idle.t > 1 && !K.scope.tweens.size) { while (is.length && !is[0][0]()) is.shift(); is.shift()?.[1](); }
    if (is.length) hazirT = setTimeout(tik, 300);
  };
  hazirT = setTimeout(tik, 1500);
}
const ilkAda = () => Math.max(0, ISLES.findIndex(q => nextIn(q) !== 99));
function map(to) {
  if (to !== undefined) page = to; else { if (page < 0) page = ilkAda(); else if (nextIn(ISLES[page]) === 99 && justDone) page = Math.max(page, 0) + 1 < ISLES.length && nextIn(ISLES[page + 1]) !== 99 ? page + 1 : page; } justDone = false; const Q = ISLES[page];
  enter('harita'); const r = K.scope.root; K.lightRig([0, 0, -.5], 11); r.add(M.skyDome()); const nx = nextIn(Q), ST = ST0.slice(0, Q.n);
  r.add(adaZemin(page).clone()); const sea = M.mesh(new THREE.CircleGeometry(100, 48), new THREE.MeshPhysicalMaterial({ color: 0x35b6e6, roughness: .22, clearcoat: 1 }), [0, -.72, 0], [-1.571, 0, 0], r); sea.castShadow = false; const cl = [[-10, 5, -14, 1.2], [3, 6.500, -18, 1.6], [12, 5, -15, 1.2]].map(([x, y, z, s]) => { const c = M.cloud(s); c.position.set(x, y, z); r.add(c); return c; }); K.scope.onUpdate((d, t) => cl.forEach((c, i) => c.position.x += Math.sin(t * .2 + i) * d * .3));
  shot([.1, .3, -.55], [0, .82, 1], 16.4, 8.6, 0); const pads = ST.map((_, k0) => {
    const i = Q.a + k0, c = CH[i], g = grp(r, [ST[k0][0], .34, ST[k0][1]]), open = !save.sirali || isDone(i) || i <= nx, canli = i === nx || nx === 99, v = canli ? haritaArac(c) : kabuk(i).clone(); g.add(v); tor(1.22, .1, mat(isDone(i) ? 0x35b84b : i === nx ? 0xffc21a : 0xb8c4cc), [0, -.05, 0], [1.571, 0, 0], g);
    if (canli) live(v); const e = document.createElement('div'); e.className = 'rozet gecici ' + (isDone(i) ? 'tamam' : open ? 'acik' : 'kilit'); e.innerHTML = isDone(i) ? ICON.star : open ? `<b>${i + 1}</b>` : ICON.lock; $('#arayuz').append(e); g.userData = { i, open, e, v }; return g;
  });
  const lay = () => { if (state.screen !== 'harita') return; for (const p of pads) { const s = toScreen(p.getWorldPosition(V(0, 0, 0)).add(V(0, -.35, 1.35))); p.userData.e.style.transform = `translate(-50%,-50%) translate(${s.x}px,${s.y}px)`; } }; K.scope.onUpdate(lay); if (nx < 99) { const g = pads[nx - Q.a]; K.scope.onUpdate((d, t) => { g.userData.v.position.y = Math.max(0, Math.sin(t * 4)) * .22; }); }
  K.scope.hint = () => nx < 99 ? pads[nx - Q.a].getWorldPosition(V(0, 0, 0)).add(V(0, .5, 0)) : { el: document.querySelector('.ada.cagir') || document.querySelector('.garajim') }; let go = false; K.scope.input = { down(x, y) { if (go) return; const p = nearest(x, y, pads, 130); if (!p) return; if (!p.userData.open) { sfx.nope(); K.wiggle(p, .1); instruct('kilitli'); return; } go = true; sfx.good(); hop(p, .6); wait(.45).then(() => chapter(p.userData.i, save.adim[CH[p.userData.i].id] || 0)); } };
  home(() => MS.secim());
  if (Object.keys(save.done).length) btn('garajim gecici', `<img src="${thumbs.garaj || ''}" alt="">`, () => myGarage(), 'Garajım'); parentBtn();
  const nav = (d, cls, ad) => { const j = page + d; if (j < 0 || j >= ISLES.length) return; const b = btn('ok ada gecici ' + cls, `<img src="${adaResmi(CH[ISLES[j].a].id)}" alt="">` + ICON.play, () => map(j), ad); if (nx === 99 && ISLES.some((q, m) => (m - page) * d > 0 && nextIn(q) !== 99)) b.classList.add('cagir'); }; nav(-1, 'sol', 'Önceki ada'); nav(1, 'sagok', 'Sonraki ada'); const dt = document.createElement('div'); dt.className = 'adalar gecici'; dt.innerHTML = ISLES.map((_, j) => `<i class="${j === page ? 'simdi' : ''}"></i>`).join(''); $('#arayuz').append(dt);
  if (CH.every((_, i) => isDone(i)) && save.trophy !== CH.length) { save.trophy = CH.length; store(); K.confetti(); sfx.win(); tell('tebrik'); } else instruct('harita');
  hazirla([page + 1, page - 1]);
}

// ---- Bölüm akışı ----
async function chapter(i, from = 0) {
  const ch = CH[i]; enter('bolum'); const r = K.scope.root, gr = garage(); r.add(gr); const custom = save.custom[ch.id] ||= {}, v = M.makeVehicle(ch.id, custom), f = v.userData; r.add(v); live(v); v.rotation.y = 0; v.position.set(-12, .14, 0); f.setMood(-1);
  const c = { veh: v, hard: save.level, custom, all: save.custom }, N = ch.adim.length + 1; home(() => map()); UI.steps(N, from); K.scope.steps = ch; state.c = c; state.i = i; state.step = from;
  if (!from) { G.viewAll(v, 0); f.speed = 5; if (ch.inik) f.wheels[0]?.userData.flat(1); sfx.whoosh(); await to(v.position, [0, .14, 0], 1.6, ease.out); f.speed = 0; K.rot(v, 'y', G.POSE(v), .8); if (ch.camur) { await wait(.85); c.muds = G.addMud(v, c.hard ? 20 : 13); } await tell(ch.id + '_giris'); }
  else { v.position.set(0, .14, 0); v.rotation.y = G.POSE(v); G.viewAll(v, 0); f.setMood(0); }
  for (let s = from; s < ch.adim.length; s++) { state.step = s; UI.steps(N, s); await ch.adim[s](c); G.stop(); UI.hideShelf(); UI.progress(null); save.adim[ch.id] = s + 1; store(); UI.steps(N, s + 1); sfx.star(s); }
  // Final kendi sahnesinde
  state.step = ch.adim.length; justDone = !isDone(i); page = isleOf(i); if (!ch.ev) { await fade(true); hush(); const s = newScope(); live(v); delete f.baseY; v.rotation.set(0, 0, 0); for (const w of f.wheels) w.userData.flat(0); fade(false); } else await G.viewAll(v); await ch.son(c); G.stop();
  const ilk = !save.done[ch.id]; save.done[ch.id] = true; delete save.adim[ch.id]; store(); UI.steps(N, N); await tell(ch.id + '_son'); await reward(i, ilk);
}
const adaResmi = id => thumbs['ada_' + id] ||= (() => { const v = M.makeVehicle(id); v.rotation.y = -.7; v.userData.tick(.01, 0); const u = UI.snap(v, [0, .15, 1], 4.9, 1.5, 200); K.discard(v); return u; })();
// Perde kapanır; açılırken yeni sahnenin ilk karesinin çizilmesini bekler: kurulum ve derleme perde arkasında kalır
let perdeNo = 0; const fade = on => { const e = $('#perde'), n = ++perdeNo; if (on) e.classList.add('acik'); else if (e.classList.contains('acik')) K.cizildi().then(() => n === perdeNo && e.classList.remove('acik')); return new Promise(r => { const s = K.scope; setTimeout(() => K.scope === s && r(), 420); }); };
async function reward(i, ilk = true) {
  await fade(true); enter('odul'); fade(false); const r = K.scope.root; r.add(garage()); const v = M.makeVehicle(CH[i].id, save.custom[CH[i].id]), a = makeAren(), b = makeKediba(); v.position.set(0, .14, -1.8); v.rotation.y = G.POSE(v); a.position.set(-2.7, .14, 1); b.position.set(2.8, .14, 1); b.scale.setScalar(1.4); a.scale.setScalar(1.2); a.rotation.y = .25; b.rotation.y = -.3; a.userData.pose = b.userData.pose = 'cheer'; r.add(v, a); live(v); live(a); if (CH[i].id !== 'kediba') { r.add(b); live(b, true); } else { v.position.set(1.4, .14, .2); v.scale.setScalar(1.25); }
  shot([0, 2.6, 0], [0, .1, 1], 8.2, 6.6, 0); const st = grp(r, [0, 4.95, -1.8]); st.add(M.star3(.62)); await pop(st, .9); K.scope.onUpdate((d, t) => { st.rotation.y = Math.sin(t * 1.6) * .5; }); K.confetti(); sfx.win(); sparkle(V(0, 4.9, -1.4), 40); mainBtn(ICON.ok, () => map()); K.scope.hint = () => ({ el: document.querySelector('.ana') }); home(() => map()); await tell(ilk ? 'rozet' : 'aferin2'); for (let k = 0; k < 3; k++) { await wait(.7); K.confetti(undefined, 60); }
}

// ---- Süsleme ve serbest garaj ----
const ACC = ['sapka', 'roket', 'dino', 'pervane', 'tac'], AD = { sapka: 'Şapka', roket: 'Roket', dino: 'Dinozor sırtı', pervane: 'Pervane', tac: 'Taç' };
const accItems = () => ACC.map(k => ({ k, html: `<img src="${thumbs[k]}" alt="">`, label: AD[k] }));
async function susle(c) { const v = c.veh; await Promise.all([shot([0, 2.1, 0], [.05, .16, 1], 6.6, 5.1), K.rot(v, 'y', G.POSE(v), .6)]); instruct('susle'); await new Promise(res => { let ok; K.scope.hint = () => ({ el: ok || document.querySelector('.oge') }); UI.shelf(accItems(), it => { v.userData.accSet(it.k); c.custom.acc = it.k; hop(v, .25); sfx.good(); UI.cue('a_' + it.k); sparkle(V(0, 3.4, .6), 16); if (!ok) { ok = mainBtn(ICON.ok, () => { K.scope.hint = null; ok.remove(); UI.hideShelf(); res(); }, 'sag'); } }); }); }
function myGarage(ix) {
  enter('garajim'); const list = CH.filter(c => save.done[c.id]); let i = Math.max(0, ix ?? list.length - 1); const r = K.scope.root; r.add(garage()); let v, c, tab = 0, washing = false; home(() => map());
  const load = async d => { const id = list[i].id, cu = save.custom[id] ||= {}; if (v) { const o = v; o.userData.speed = 8 * d; await to(o.position, [d * 12, .14, 0], .5, ease.in); o.userData.gone = 1; K.discard(o); } v = M.makeVehicle(id, cu); r.add(v); const me = v; K.scope.onUpdate((dt, t) => { if (!me.userData.gone) me.userData.tick(dt, t); }); v.position.set(-12 * (d || 1), .14, 0); v.rotation.y = G.POSE(v); c = { veh: v, hard: 0, custom: cu, all: save.custom }; await to(v.position, [0, .14, 0], .7, ease.back); };
  shot([.6, 1.95, 0], [.05, .15, 1], 9.4, 5.4, 0); let busy = true; load(0).then(() => busy = false); const step = async d => { if (busy || washing) return; busy = true; i = (i + d + list.length) % list.length; await load(d); show(); busy = false; };
  if (list.length > 1) { btn('ok sol gecici', ICON.play, () => step(-1), 'Önceki'); btn('ok sagok gecici', ICON.play, () => step(1), 'Sonraki'); }
  const show = () => { const it = tab === 0 ? G.PAL.map(k => ({ k, html: '<b class="boya"></b>', label: k, color: '#' + COLORS[k].toString(16).padStart(6, '0') })) : accItems(); const sel = tab === 0 ? G.PAL.findIndex(k => COLORS[k] === (c.custom.color ?? v.userData.color)) : ACC.indexOf(c.custom.acc); UI.shelf(it, q => { if (busy || washing) return; if (tab === 0) { G.setPaint(v, COLORS[q.k]); c.custom.color = COLORS[q.k]; say('c_' + q.k); } else { c.custom.acc = c.custom.acc === q.k ? null : q.k; v.userData.accSet(c.custom.acc); if (!c.custom.acc) document.querySelectorAll('.oge.secili').forEach(e => e.classList.remove('secili')); } store(); hop(v, .2); sfx.good(); sparkle(V(0, 2.4, 1.4), 14); }, sel); };
  const side = document.createElement('div'); side.className = 'yan gecici'; $('#arayuz').append(side); const T = [btn('', '<b class="boya cok"></b>', () => { tab = 0; show(); }, 'Boya', side), btn('', `<img src="${thumbs.sapka}" alt="">`, () => { tab = 1; show(); }, 'Süs', side), btn('', ICON.horn, () => { sfx.horn(); v && hop(v, .3); }, 'Korna', side)];
  btn('camur', ICON.mud, async () => { if (busy || washing) return; washing = true; document.body.classList.add('yikama'); UI.hideShelf(); side.classList.add('gizli'); await G.viewAll(v); c.muds = G.addMud(v, 14); sfx.splash(); v.userData.setMood(0); await tell('kirlet'); await G.yika(c); side.classList.remove('gizli'); washing = false; document.body.classList.remove('yikama'); shot([.6, 1.95, 0], [.05, .15, 1], 9.4, 5.4); show(); }, 'Kirlet', side); show(); instruct('garaj'); { let dk = 0; K.scope.hint = () => dk ? null : { el: document.querySelector('.raf.acik .oge:not(.secili)') }; $('#arayuz').addEventListener('pointerdown', () => dk = 1, { once: true }); }
}

// ---- Ebeveyn paneli: 2 saniye basılı tut ----
function parentBtn() { const b = document.createElement('button'); b.className = 'dg ayar gecici'; b.innerHTML = ICON.gear + '<i></i>'; b.setAttribute('aria-label', 'Ebeveyn ayarları (basılı tut)'); $('#arayuz').append(b); let t; const off = () => { clearTimeout(t); b.classList.remove('tut'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); clearTimeout(t); b.classList.add('tut'); t = setTimeout(() => { off(); panel(); }, 1500); }); for (const x of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(x, off); }
function panel() {
  const p = $('#panel'); p.innerHTML = ''; p.classList.add('acik'); let sure = false; const draw = () => {
    const y = p.firstChild?.scrollTop || 0;
    p.innerHTML = '<div class="kutu kaydir"><h2>Ebeveyn ayarları</h2></div>'; const k = p.firstChild, row = (t, d, val, f) => { const e = document.createElement('div'); e.className = 'satir'; e.innerHTML = `<div><b>${t}</b><small>${d}</small></div>`; const b = document.createElement('button'); b.className = 'sec'; b.textContent = val; e.append(b); press(b, () => { f(); store(); draw(); }); k.append(e); };
    row('Zorluk', 'Kolay: 3-4 yaş. Usta: 5-7 yaş, daha çok parça ve sayı.', save.level ? 'Usta' : 'Kolay', () => save.level = save.level ? 0 : 1); row('Müzik', 'Arka plan müziği', save.music ? 'Açık' : 'Kapalı', () => save.music = !save.music); row('Konuşma', 'Kediba’nın sesli anlatımı', save.voice ? 'Açık' : 'Kapalı', () => save.voice = !save.voice); row('Bölüm kilitleri', 'Sırayla seçilirse bölümler bitirdikçe açılır', save.sirali ? 'Sırayla' : 'Hepsi açık', () => save.sirali = !save.sirali); row('Baştan başla', 'Bütün rozetleri ve boyaları siler', sure ? 'Emin misin?' : 'Sıfırla', () => { if (sure) { reset(); sure = false; } else sure = true; });
    const x = document.createElement('button'); x.className = 'kapat'; x.textContent = 'Oyuna dön'; k.append(x); k.scrollTop = y; press(x, () => { p.classList.remove('acik'); if (state.screen === 'harita') map(); else if (state.screen === 'kitap') MS.masalKitabi(); }); }; draw();
}

MS.baglan({ enter, home, parentBtn, fade, usta: () => map() });
async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('800 40px "Baloo 2"', 'Aş1'), document.fonts.load('600 20px "Baloo 2"', 'Aş1')]), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
  K.onLost.f = () => { try { if (state.screen === 'bolum') sessionStorage.setItem('devam', JSON.stringify([state.i, state.step || 0])); } catch (_) {} }; UI.init();
  K.resimCek(() => { UI.shotKediba(); for (const k of ACC) { const a = M.ACC[k](); thumbs[k] = UI.snap(a, [.5, .35, 1], 1.55, .32, 160); K.discard(a); } { const v = M.makeVehicle('canavar'); v.rotation.y = -.7; v.userData.tick(.01, 0); thumbs.garaj = UI.snap(v, [0, .15, 1], 4.7, 1.6, 200); K.discard(v); } for (const j of [ilkAda() - 1, ilkAda() + 1]) if (ISLES[j]) adaResmi(CH[ISLES[j].a].id); });
  title(); hazirla([ilkAda()]); K.start(); K.cizildi().then(() => $('#yukleniyor').classList.add('bitti')); if ('serviceWorker' in navigator && isSecureContext && /^http/.test(location.protocol)) { const sw = navigator.serviceWorker; sw.register('sw.js', { updateViaCache: 'none' }).then(r => { const sor = () => r.update().catch(() => {}); sor(); addEventListener('visibilitychange', () => document.hidden || state.screen === 'bolum' || sor()); return sw.ready; }).then(r => setTimeout(() => r.active.postMessage('sesler'), 4000)).catch(() => {}); }
}
boot().catch(e => { $('#yukleniyor').textContent = 'Oyun açılamadı. Sayfayı yenileyin.'; console.error(e); });
// Otomatik test kancası
if (new URLSearchParams(location.search).has('test')) window.__t = { K, CH, G, F, G2, G3, F2, G4, F3, save, state, map, chapter, title, myGarage, reward, talk, panel, THREE, makeAren, makeKediba, M, MS };
