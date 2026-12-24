import * as K from './core.js';
import { THREE, newScope, shot, wait, anim, to, pop, ease, hop, sparkle, nearest, toScreen, frameHooks } from './core.js';
import * as M from './models.js';
import { V, grp, cyl, sph, tor, rbox, mat, bake, COLORS } from './models.js';
import { sfx, hush, talk, say } from './audio.js';
import * as UI from './ui.js';
import { $, ICON, btn, press, tell, instruct } from './ui.js';
import * as G from './games.js';
import * as F from './finals.js';
import { makeAren } from './aren.js';
import { save, store, reset } from './save.js';

const CH = [
  { id: 'kamyon', camur: 1, inik: 1, ad: 'Tonton', renk: '#ff9a1a', adim: [c => G.yika(c), c => G.pompa(c), c => G.vida(c), c => G.karistir(c, 'turuncu'), c => G.boya(c, 'turuncu')], son: c => F.surus(c, 'meyve') },
  { id: 'kepce', ad: 'Kepçik', renk: '#f2b705', adim: [c => G.sekil(c), c => G.disli(c), c => G.vida(c, { order: 1 }), c => G.boya(c)], son: c => F.kazi(c) },
  { id: 'itfaiye', camur: 1, ad: 'Alev', renk: '#e8283a', adim: [c => G.yika(c), c => G.boru(c), c => G.vida(c), c => G.boya(c)], son: c => F.yangin(c) },
  { id: 'canavar', inik: 1, ad: 'Gürgür', renk: '#35b84b', adim: [c => G.pompa(c), c => G.kablo(c), c => G.oruntu(c), c => G.karistir(c, 'yesil'), c => G.boya(c, 'yesil'), c => susle(c)], son: c => F.surus(c, 'balon') },
  { id: 'camasir', ad: 'Köpük', renk: '#19a8b8', adim: [c => G.disli(c), c => G.kablo(c), c => G.vida(c, { order: 1 }), c => G.boya(c)], son: c => F.camasir(c) },
  { id: 'bulasik', ad: 'Şıkır', renk: '#8a4be0', adim: [c => G.boru(c), c => G.sekil(c), c => G.karistir(c, 'mor'), c => G.boya(c, 'mor')], son: c => F.bulasik(c) }
];
const thumbs = {}, state = { screen: '' }; const isDone = i => !!save.done[CH[i].id], nextIx = () => { const i = CH.findIndex((_, j) => !isDone(j)); return i < 0 ? 99 : i; };
function enter(name) { hush(); UI.clear(); $('#perde').classList.remove('acik'); document.body.classList.remove('yikama'); K.scene.fog = null; const s = newScope(); state.screen = name; document.body.dataset.ekran = name; K.idle.t = 0; K.lightRig([0, 1, 0], 9); return s; }
let garageCache; function garage() { const g = garageCache ||= M.makeGarage(); return g.clone(true); }
const live = (o, who) => K.scope.onUpdate((dt, t) => { if (who) o.userData.talking = talk.on; o.userData.tick(dt, t); });
const home = f => btn('ev gecici', ICON.home, f, 'Haritaya dön');
const mainBtn = (html, f, cls = '') => btn('ana gecici ' + cls, html, f, 'Devam');

// ---- Açılış ----
function title() {
  enter('acilis'); const r = K.scope.root; r.add(garage()); const v = M.makeVehicle('kamyon', save.custom.kamyon), a = makeAren(), b = M.makeRobot(); v.position.set(-.35, .14, -1.7); v.rotation.y = -.75; a.position.set(2.5, .14, 1); a.scale.setScalar(1.25); a.rotation.y = -.25; a.userData.pose = 'wave'; b.position.set(-3, .14, .9); b.scale.setScalar(1.1); b.rotation.y = .35; r.add(v, a, b); live(v); live(a); live(b, true);
  shot([0, 1.95, 0], [0, .1, 1], 8.6, 5.4, 0); const l = document.createElement('div'); l.className = 'logo gecici'; l.innerHTML = '<b>Usta Aren</b><span>Çılgın Tamirhane</span>'; $('#arayuz').append(l);
  mainBtn(ICON.play, () => { sfx.win(); say('merhaba').then(() => { if (state.screen !== 'acilis') return; let d; try { d = JSON.parse(sessionStorage.getItem('devam')); sessionStorage.removeItem('devam'); } catch (_) {} d && CH[d[0]] ? chapter(d[0], d[1]) : map(); }); a.userData.pose = 'cheer'; hop(v, .4); document.querySelector('.ana')?.classList.add('gizli'); }, 'buyuk'); parentBtn();
}

// ---- Harita ----
let isle; const ST = [[-5.6, 1.9], [-2.2, .4], [-4.2, -3], [.6, -3.4], [2.5, .2], [5.9, -2.4]];
function map(fresh) {
  enter('harita'); const r = K.scope.root; K.lightRig([0, 0, -.5], 11); r.add(M.skyDome()); const nx = nextIx();
  if (!isle) {
    const g = grp(null); const ring = (w, h, d, y, c, k = 1) => { const s = new THREE.Shape(), n = 40; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = 1 + .06 * Math.sin(a * 3 + 1) + .04 * Math.sin(a * 5); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w * q * k, Math.sin(a) * d * q * k); } M.ext(s, h, .25, mat(c, { roughness: .95 }), [0, y, -.8], [-1.571, 0, 0], g); }; ring(9.2, .3, 6, -.75, 0xf6dda6); ring(8.6, .5, 5.4, -.38, 0x8fd46a);
    const pts = ST.map(p => V(p[0], .12, p[1])); const cv = new THREE.CatmullRomCurve3(pts); const rd = M.mesh(new THREE.TubeGeometry(cv, 90, .46, 8), mat(0xffe3ac, { roughness: .95 }), [0, .1, 0], null, g); rd.scale.y = .25; for (let i = 0; i < 44; i++) { const p = cv.getPoint((i + .5) / 44); sph(.07, M.white, [p.x, .25, p.z], [1, .3, 1], g); }
    for (const [x, z, s, k] of [[-7.4, -.9, 1, 0], [-6.6, -2, .9, 1], [-1.6, -4.7, 1.05, 1], [-.6, -5.4, .9, 0], [3.4, -5, 1, 0], [4.6, -4.7, .85, 1], [7.4, -.4, 1, 0], [6.4, .9, .8, 1], [-7.9, 2.2, .7, 1], [-7.300, 1, .8, 0], [.3, -1.3, .7, 0], [-3.4, 3.3, .6, 1]]) { const t = k ? M.pine(s) : M.tree(s, x > 3 ? 0xffa84a : 0x5cc05a); t.position.set(x, .1, z); g.add(t); }
    for (const p of ST) { cyl(1.25, 1.4, .24, M.white, [p[0], .22, p[1]], null, g, 40); }
    const hs = grp(g, [0, 0, 0]); for (const [x, z, c] of [[-1, 1.9, 0xff8b5a], [1.2, 2.8, 0x3fa9ff]]) { rbox(.9, .8, .8, .08, mat(0xfff0d8), [x, .55, z], null, hs); M.mesh(new THREE.ConeGeometry(.8, .6, 4), mat(c), [x, 1.24, z], [0, .785, 0], hs); rbox(.24, .42, .06, .04, mat(0x9a5b32), [x, .36, z + .4], null, hs); } isle = bake(g);
  }
  r.add(isle.clone()); const sea = M.mesh(new THREE.CircleGeometry(100, 48), new THREE.MeshPhysicalMaterial({ color: 0x35b6e6, roughness: .22, clearcoat: 1 }), [0, -.72, 0], [-1.571, 0, 0], r); sea.castShadow = false; const cl = [[-10, 5, -14, 1.2], [3, 6.500, -18, 1.6], [12, 5, -15, 1.2]].map(([x, y, z, s]) => { const c = M.cloud(s); c.position.set(x, y, z); r.add(c); return c; }); K.scope.onUpdate((d, t) => cl.forEach((c, i) => c.position.x += Math.sin(t * .2 + i) * d * .3));
  shot([.1, .3, -.55], [0, .82, 1], 16.4, 8.6, fresh ? 0 : 0); const pads = CH.map((c, i) => {
    const g = grp(r, [ST[i][0], .34, ST[i][1]]), open = save.unlock || i <= nx, v = M.makeVehicle(c.id, save.custom[c.id]); v.scale.setScalar(.55); v.rotation.y = i > 3 ? -1.05 : -.55; g.add(v); tor(1.22, .1, mat(isDone(i) ? 0x35b84b : i === nx ? 0xffc21a : 0xb8c4cc), [0, -.05, 0], [1.571, 0, 0], g);
    if (i === nx || (nx === 99)) live(v); else { const k = c.id + isDone(i) + JSON.stringify(save.custom[c.id] || {}); if (!baked.has(k)) { v.userData.setMood(isDone(i) ? 1 : 0); v.userData.tick(.01, 0); baked.set(k, bake(v)); } g.remove(v); g.add(baked.get(k).clone()); } const e = document.createElement('div'); e.className = 'rozet gecici ' + (isDone(i) ? 'tamam' : open ? 'acik' : 'kilit'); e.innerHTML = isDone(i) ? ICON.star : open ? `<b>${i + 1}</b>` : ICON.lock; $('#arayuz').append(e); g.userData = { i, open, e, v }; return g;
  });
  const lay = () => { if (state.screen !== 'harita') return; for (const p of pads) { const s = toScreen(p.getWorldPosition(V(0, 0, 0)).add(V(0, -.35, 1.35))); p.userData.e.style.transform = `translate(-50%,-50%) translate(${s.x}px,${s.y}px)`; } }; K.scope.onUpdate(lay); if (nx < 6) { const g = pads[nx]; K.scope.onUpdate((d, t) => { g.userData.v.position.y = Math.max(0, Math.sin(t * 4)) * .22; }); }
  K.scope.hint = () => pads[Math.min(nx, 5)].getWorldPosition(V(0, 0, 0)).add(V(0, .5, 0)); let go = false; K.scope.input = { down(x, y) { if (go) return; const p = nearest(x, y, pads, 130); if (!p) return; if (!p.userData.open) { sfx.nope(); K.wiggle(p, .1); instruct('kilitli'); return; } go = true; sfx.good(); hop(p, .6); wait(.45).then(() => chapter(p.userData.i, save.adim[CH[p.userData.i].id] || 0)); } };
  if (Object.keys(save.done).length) btn('garajim gecici', `<img src="${thumbs.garaj || ''}" alt="">`, () => myGarage(), 'Garajım'); parentBtn();
  if (nx === 99 && !save.trophy) { save.trophy = true; store(); K.confetti(); sfx.win(); tell('tebrik'); } else instruct('harita');
}

// ---- Bölüm akışı ----
async function chapter(i, from = 0) {
  const ch = CH[i]; enter('bolum'); const r = K.scope.root, gr = garage(); r.add(gr); const custom = save.custom[ch.id] ||= {}, v = M.makeVehicle(ch.id, custom), f = v.userData; r.add(v); live(v); v.rotation.y = 0; v.position.set(-12, .14, 0); f.setMood(-1);
  const c = { veh: v, hard: save.level, custom, all: save.custom }, N = ch.adim.length + 1; home(() => map()); UI.steps(N, from); K.scope.steps = ch; state.c = c; state.i = i; state.step = from;
  if (!from) { G.viewAll(v, 0); f.speed = 5; if (ch.inik) f.wheels[0]?.userData.flat(1); sfx.whoosh(); await to(v.position, [0, .14, 0], 1.6, ease.out); f.speed = 0; K.rot(v, 'y', G.POSE(v), .8); if (ch.camur) { await wait(.85); c.muds = G.addMud(v, c.hard ? 20 : 13); } await tell(ch.id + '_giris'); }
  else { v.position.set(0, .14, 0); v.rotation.y = G.POSE(v); G.viewAll(v, 0); f.setMood(0); }
  for (let s = from; s < ch.adim.length; s++) { state.step = s; UI.steps(N, s); await ch.adim[s](c); G.stop(); UI.hideShelf(); UI.progress(null); save.adim[ch.id] = s + 1; store(); UI.steps(N, s + 1); sfx.star(s); }
  // Final kendi sahnesinde
  state.step = ch.adim.length; const app = i > 3; if (!app) { await fade(true); hush(); const s = newScope(); live(v); delete f.baseY; v.rotation.set(0, 0, 0); for (const w of f.wheels) w.userData.flat(0); fade(false); } else await G.viewAll(v); await ch.son(c); G.stop();
  const ilk = !save.done[ch.id]; save.done[ch.id] = true; delete save.adim[ch.id]; store(); UI.steps(N, N); await tell(ch.id + '_son'); await reward(i, ilk);
}
const baked = new Map(); // harita için tek parçaya indirilmiş araçlar
const fade = on => { const e = $('#perde'); e.classList.toggle('acik', on); return new Promise(r => { const s = K.scope; setTimeout(() => K.scope === s && r(), 420); }); };
async function reward(i, ilk = true) {
  await fade(true); enter('odul'); fade(false); const r = K.scope.root; r.add(garage()); const v = M.makeVehicle(CH[i].id, save.custom[CH[i].id]), a = makeAren(), b = M.makeRobot(); v.position.set(0, .14, -1.8); v.rotation.y = G.POSE(v); a.position.set(-2.7, .14, 1); b.position.set(2.8, .14, 1); a.scale.setScalar(1.2); a.rotation.y = .25; b.rotation.y = -.3; a.userData.pose = b.userData.pose = 'cheer'; r.add(v, a, b); live(v); live(a); live(b, true);
  shot([0, 2.6, 0], [0, .1, 1], 8.2, 6.6, 0); const st = grp(r, [0, 4.95, -1.8]); st.add(M.star3(.62)); await pop(st, .9); K.scope.onUpdate((d, t) => { st.rotation.y = Math.sin(t * 1.6) * .5; }); K.confetti(); sfx.win(); sparkle(V(0, 4.9, -1.4), 40); mainBtn(ICON.ok, () => map()); home(() => map()); await tell(ilk ? 'rozet' : 'aferin2'); for (let k = 0; k < 3; k++) { await wait(.7); K.confetti(undefined, 60); }
}

// ---- Süsleme ve serbest garaj ----
const ACC = ['sapka', 'roket', 'dino', 'pervane', 'tac'], AD = { sapka: 'Şapka', roket: 'Roket', dino: 'Dinozor sırtı', pervane: 'Pervane', tac: 'Taç' };
const accItems = () => ACC.map(k => ({ k, html: `<img src="${thumbs[k]}" alt="">`, label: AD[k] }));
async function susle(c) { const v = c.veh; await Promise.all([shot([0, 2.1, 0], [.05, .16, 1], 6.6, 5.1), K.rot(v, 'y', G.POSE(v), .6)]); instruct('susle'); await new Promise(res => { let ok; UI.shelf(accItems(), it => { v.userData.accSet(it.k); c.custom.acc = it.k; hop(v, .25); sfx.good(); sparkle(V(0, 3.4, .6), 16); if (!ok) { ok = mainBtn(ICON.ok, () => { ok.remove(); UI.hideShelf(); res(); }, 'sag'); } }); }); }
function myGarage(ix) {
  enter('garajim'); const list = CH.filter(c => save.done[c.id]); let i = Math.max(0, ix ?? list.length - 1); const r = K.scope.root; r.add(garage()); let v, c, tab = 0, washing = false; home(() => map());
  const load = async d => { const id = list[i].id, cu = save.custom[id] ||= {}; if (v) { const o = v; o.userData.speed = 8 * d; await to(o.position, [d * 12, .14, 0], .5, ease.in); o.userData.gone = 1; K.discard(o); } v = M.makeVehicle(id, cu); r.add(v); const me = v; K.scope.onUpdate((dt, t) => { if (!me.userData.gone) me.userData.tick(dt, t); }); v.position.set(-12 * (d || 1), .14, 0); v.rotation.y = G.POSE(v); c = { veh: v, hard: 0, custom: cu, all: save.custom }; await to(v.position, [0, .14, 0], .7, ease.back); };
  shot([.6, 1.95, 0], [.05, .15, 1], 9.4, 5.4, 0); let busy = true; load(0).then(() => busy = false); const step = async d => { if (busy || washing) return; busy = true; i = (i + d + list.length) % list.length; await load(d); show(); busy = false; };
  if (list.length > 1) { btn('ok sol gecici', ICON.play, () => step(-1), 'Önceki'); btn('ok sagok gecici', ICON.play, () => step(1), 'Sonraki'); }
  const show = () => { const it = tab === 0 ? G.PAL.map(k => ({ k, html: '<b class="boya"></b>', label: k, color: '#' + COLORS[k].toString(16).padStart(6, '0') })) : accItems(); const sel = tab === 0 ? G.PAL.findIndex(k => COLORS[k] === (c.custom.color ?? v.userData.color)) : ACC.indexOf(c.custom.acc); UI.shelf(it, q => { if (busy || washing) return; if (tab === 0) { G.setPaint(v, COLORS[q.k]); c.custom.color = COLORS[q.k]; say('c_' + q.k); } else { c.custom.acc = c.custom.acc === q.k ? null : q.k; v.userData.accSet(c.custom.acc); if (!c.custom.acc) document.querySelectorAll('.oge.secili').forEach(e => e.classList.remove('secili')); } store(); hop(v, .2); sfx.good(); sparkle(V(0, 2.4, 1.4), 14); }, sel); };
  const side = document.createElement('div'); side.className = 'yan gecici'; $('#arayuz').append(side); const T = [btn('', '<b class="boya cok"></b>', () => { tab = 0; show(); }, 'Boya', side), btn('', `<img src="${thumbs.sapka}" alt="">`, () => { tab = 1; show(); }, 'Süs', side), btn('', ICON.horn, () => { sfx.horn(); v && hop(v, .3); }, 'Korna', side)];
  btn('camur', ICON.mud, async () => { if (busy || washing) return; washing = true; document.body.classList.add('yikama'); UI.hideShelf(); side.classList.add('gizli'); await G.viewAll(v); c.muds = G.addMud(v, 14); sfx.splash(); v.userData.setMood(0); await tell('kirlet'); await G.yika(c); side.classList.remove('gizli'); washing = false; document.body.classList.remove('yikama'); shot([.6, 1.95, 0], [.05, .15, 1], 9.4, 5.4); show(); }, 'Kirlet', side); show(); instruct('garaj');
}

// ---- Ebeveyn paneli: 2 saniye basılı tut ----
function parentBtn() { const b = document.createElement('button'); b.className = 'dg ayar gecici'; b.innerHTML = ICON.gear + '<i></i>'; b.setAttribute('aria-label', 'Ebeveyn ayarları (basılı tut)'); $('#arayuz').append(b); let t; const off = () => { clearTimeout(t); b.classList.remove('tut'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('tut'); t = setTimeout(() => { off(); panel(); }, 1500); }); for (const x of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(x, off); }
function panel() {
  const p = $('#panel'); p.innerHTML = ''; p.classList.add('acik'); let sure = false; const draw = () => {
    const y = p.firstChild?.scrollTop || 0;
    p.innerHTML = '<div class="kutu kaydir"><h2>Ebeveyn ayarları</h2></div>'; const k = p.firstChild, row = (t, d, val, f) => { const e = document.createElement('div'); e.className = 'satir'; e.innerHTML = `<div><b>${t}</b><small>${d}</small></div>`; const b = document.createElement('button'); b.className = 'sec'; b.textContent = val; e.append(b); press(b, () => { f(); store(); draw(); }); k.append(e); };
    row('Zorluk', 'Kolay: 3-5 yaş. Usta: 5-7 yaş, daha çok parça ve sayı.', save.level ? 'Usta' : 'Kolay', () => save.level = save.level ? 0 : 1); row('Müzik', 'Arka plan müziği', save.music ? 'Açık' : 'Kapalı', () => save.music = !save.music); row('Konuşma', 'Cıvata’nın sesli anlatımı', save.voice ? 'Açık' : 'Kapalı', () => save.voice = !save.voice); row('Bölüm kilitleri', 'Açık olursa istediği bölümü seçebilir', save.unlock ? 'Hepsi açık' : 'Sırayla', () => save.unlock = !save.unlock); row('Baştan başla', 'Bütün rozetleri ve boyaları siler', sure ? 'Emin misin?' : 'Sıfırla', () => { if (sure) { reset(); sure = false; } else sure = true; });
    const x = document.createElement('button'); x.className = 'kapat'; x.textContent = 'Oyuna dön'; k.append(x); k.scrollTop = y; press(x, () => { p.classList.remove('acik'); if (state.screen === 'harita') map(); }); }; draw();
}

async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('800 40px "Baloo 2"', 'Aş1'), document.fonts.load('600 20px "Baloo 2"', 'Aş1')]), new Promise(r => setTimeout(r, 2500))]); } catch (_) {}
  K.onLost.f = () => { try { if (state.screen === 'bolum') sessionStorage.setItem('devam', JSON.stringify([state.i, state.step || 0])); } catch (_) {} }; UI.init(); UI.shotRobot(); for (const k of ACC) { const a = M.ACC[k](); thumbs[k] = UI.snap(a, [.5, .35, 1], 1.55, .32, 160); } { const v = M.makeVehicle('canavar'); v.rotation.y = -.7; v.userData.tick(.01, 0); thumbs.garaj = UI.snap(v, [0, .15, 1], 4.7, 1.6, 200); }
  title(); K.start(); $('#yukleniyor').classList.add('bitti'); if ('serviceWorker' in navigator && isSecureContext && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot().catch(e => { $('#yukleniyor').textContent = 'Oyun açılamadı. Sayfayı yenileyin.'; console.error(e); });
// Otomatik test kancası
if (new URLSearchParams(location.search).has('test')) window.__t = { K, CH, G, F, save, state, map, chapter, title, myGarage, reward, talk, panel, THREE, makeAren, M };
