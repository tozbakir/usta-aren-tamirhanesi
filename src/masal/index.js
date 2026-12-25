// Masal dünyası akışı: dünya seçimi, masal kitabı, masalı oynatma, ödül
import * as K from '../core.js';
import { THREE, wait, to, pop, hop, nearest, toScreen, sparkle, shot, anim, ease } from '../core.js';
import * as M from '../models.js';
import { grp, rbox, cyl, tor, mat, V, mesh } from '../models.js';
import { sfx, talk, say, ezgi, hazirla } from '../audio.js';
import { tell, instruct } from '../ui.js';
import { save, store } from '../save.js';
import { LINES } from '../lines.js';
import { dunyaKur, onHazirla } from './motor.js';
import { masalAren, masalKediba } from './oyuncu.js';
import { agac, cicek, mt, tohum, ras, gokKubbe, tekParca } from './dekor.js';
import orman from './d_orman.js';
import fasulye from './d_fasulye.js';
import deniz from './d_deniz.js';
import kar from './d_kar.js';
import ejder from './d_ejder.js';
import dino from './d_dino.js';
import sOrtak from './soz_ortak.js';
import s_orman from './soz_orman.js';
import s_fasulye from './soz_fasulye.js';
import s_deniz from './soz_deniz.js';
import s_kar from './soz_kar.js';
import s_ejder from './soz_ejder.js';
import s_dino from './soz_dino.js';
const SOZ = [s_orman, s_fasulye, s_deniz, s_kar, s_ejder, s_dino];
Object.assign(LINES, sOrtak, ...SOZ);
export const DUNYA = [orman, fasulye, deniz, kar, ejder, dino];
let B; export const baglan = b => { B = b; }; // main.js: { enter, home, parentBtn, fade, usta }
const kayit = () => save.masal ||= {};
const canli = g => { K.scope.onUpdate((d, t) => { g.userData.talking = talk.on; g.userData.tick(d, t); }); return g; };
const golge = o => { o.castShadow = false; return o; };

// Açık duran büyük kitap (sayfalar üstte, y=0)
function kitap(w = 13, d = 8) {
  const g = new THREE.Group(); rbox(w + .7, .35, d + .6, .16, mt(0xc9566a), [0, -.62, 0], null, g); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) rbox(w / 2 - .06 - i * .08, .16, d - i * .07, .06, mt(i % 2 ? 0xf1e2c4 : 0xfff8e8), [s * (w / 4 + .02 - i * .02), -.4 + i * .16, 0], [0, 0, 0], g); } rbox(.14, .05, d, .02, mt(0xe5d2ad), [0, .02, 0], null, g); rbox(.5, .04, 2.2, .02, mt(0xf0b43c), [w * .3, .02, d / 2 + .8], [.25, 0, 0], g); return g;
}
function kule(s = 1) { const g = new THREE.Group(), t = mt(0xe9dcf2), c = [0x9b8be0, 0xf08fa8, 0x7fb6ea]; for (const [i, x, z, h, r] of [[0, 0, -.1, 1.7, .38], [1, -.6, .1, 1.1, .3], [2, .62, .08, 1.25, .3]]) { cyl(r, r * 1.08, h, t, [x, h / 2, z], null, g, 20); mesh(new THREE.ConeGeometry(r * 1.35, r * 2.1, 20), mt(c[i]), [x, h + r, z], null, g); rbox(.13, .22, .05, .05, mt(0x6b5a8c), [x, h * .72, z + r], null, g); } rbox(1.2, .7, .5, .06, t, [0, .35, .15], null, g); rbox(.34, .46, .1, .1, mt(0xa8714a), [0, .23, .42], null, g); g.scale.setScalar(s); return g; }

// ---- Dünya seçimi: solda tamirhane, sağda masal kitabı ----
export function secim() {
  B.enter('secim'); ezgi('usta'); K.lightRig([0, 0, 0], 9); const r = K.scope.root; r.add(gokKubbe([0x8fc9ee, 0xc9e8f6, 0xfff0d6, 0xffe6c2]));
  const dik = innerHeight > innerWidth; const ada = (x, c, sus) => { const g = grp(null, dik ? [0, x < 0 ? 3.1 : -2.6, 0] : [x, 0, 0]); cyl(3, 2.5, .7, mt(0xd9ab7c), [0, -.62, 0], null, g, 48); cyl(3.1, 3.05, .42, mt(c), [0, -.21, 0], null, g, 48); sus?.(g); const t = tekParca(g); r.add(t); return t; };
  const u = ada(-3.75, 0xf3cd9f), m = ada(3.75, 0xb4e29a, g => { const k = kitap(5, 3); k.scale.setScalar(.92); k.rotation.x = .16; k.position.set(0, .72, .1); const ku = kule(1.25); ku.position.set(-.2, .74, -.35); g.add(k, ku); }), kam = M.makeVehicle('kamyon', save.custom.kamyon); kam.scale.setScalar(.82); kam.rotation.y = -.55; kam.position.set(.1, 0, -.1); u.add(kam); K.scope.onUpdate((d, t) => kam.userData.tick(d, t));
  const kb = canli(masalKediba()); kb.scale.setScalar(.85); kb.position.set(1.55, .74, .75); kb.rotation.y = -.4; m.add(kb);
  const a = canli(masalAren()); a.position.set(dik ? -2.3 : 0, dik ? -3.3 : -.4, 2.1); a.scale.setScalar(.95); r.add(a); a.userData.pose = 'wave'; cyl(1, .8, .4, mt(0xfff3df), [a.position.x, a.position.y - .2, 2.1], null, r, 36);
  for (const [x, y, z, s] of [[-9, 4.6, -12, 1.3], [1, 6, -16, 1.7], [9.5, 4.8, -12, 1.2]]) { const c = M.cloud(s); c.position.set(x, y, z); r.add(c); }
  dik ? shot([0, 1.9, 0], [0, .3, 1], 7.8, 12, 0) : shot([0, 1.15, 0], [0, .3, 1], 13.6, 6.3, 0); let son = false, n = 0; K.scope.hint = () => (n++ % 240 < 120 ? u : m).getWorldPosition(V(0, 0, 0)).add(V(0, 1.2, 1));
  K.scope.input = { down(x, y) { if (son) return; const g = nearest(x, y, [u, m], 420); if (!g) return; son = true; sfx.good(); hop(g, .5); a.userData.pose = 'cheer'; a.rotation.y = g === u ? -.7 : .7; say(g === u ? 'secim_usta' : 'secim_masal'); wait(.9).then(async () => { const s = K.scope; await B.fade(true); if (K.scope !== s) return; if (g === u) { B.usta(); B.fade(false); } else { masalKitabi(); perdede(); } }); } };
  B.parentBtn(); instruct('secim');
}

// ---- Masal kitabı: her masal bir sayfa resmi ----
const YER = [[-4.5, -1.75], [-1.75, -1.75], [1.75, -1.75], [4.5, -1.75], [-3.1, 1.6], [3.1, 1.6]];
// Sayfa resimleri ilk açılışta bir kez kurulur, sonra hep aynısı kullanılır
const maketler = [], maket = i => maketler[i] ||= (() => { const g = tekParca(DUNYA[i].maket()); g.traverse(q => { if (q.isMesh) q.geometry.userData.ortak = true; }); return g; })();
// Yeni kurulan sahneyi perde kapalı dururken ısıtır (enter perdeyi açar, aynı anda yeniden kapatılır)
const perdede = async () => { const s = K.scope; B.fade(true); await onHazirla(1.5); if (K.scope === s) B.fade(false); };
export function masalKitabi() {
  B.enter('kitap'); ezgi('masal'); hazirla(Object.keys(sOrtak)); K.lightRig([0, 0, 0], 10); const r = K.scope.root, sv = kayit(); r.add(gokKubbe([0x7f9fe0, 0xb9c9f3, 0xffe3cf, 0xffd9c2])); const dik = innerHeight > innerWidth, g = dik ? kitap(8.8, 11.6) : kitap(13.4, 8), Y = dik ? [[-2.1, -3.9], [2.1, -3.9], [-2.1, -.5], [2.1, -.5], [-2.1, 2.9], [2.1, 2.9]] : YER; r.add(tekParca(g));
  for (const [x, y, z, s] of [[-11, 1, -9, 1.5], [0, 2.6, -14, 2], [11, 1.2, -9, 1.4], [-10, -3, 2, 1.2], [10.5, -3.2, 1, 1.3]]) { const c = M.cloud(s); c.position.set(x, y, z); r.add(c); }
  const yerler = DUNYA.map((d, i) => { const p = grp(r, [Y[i][0], .08, Y[i][1]]), q = grp(p); golge(cyl(1.32, 1.32, .08, mt(d.renk), [0, 0, 0], null, p, 40)); tor(1.32, .07, mt(sv[d.id] ? 0xffc93c : 0xffffff), [0, .04, 0], [1.571, 0, 0], p); q.add(maket(i)); // resim kımıldamaz: tek parçaya iner
    if (sv[d.id]) { const s = M.star3(.34); s.position.set(1, 2.1, 0); p.add(s); K.scope.onUpdate((dt, t) => { s.rotation.y = t * 1.5; }); } q.scale.setScalar(.9); p.userData = { i, q }; pop(q, .7 + i * .08, .9); return p; });
  const kb = canli(masalKediba()); kb.position.set(0, .06, dik ? 4.7 : 2.1); kb.rotation.x = -.28; r.add(kb); dik ? shot([0, .6, -.2], [0, .95, 1], 10, 12, 0) : shot([0, .35, .1], [0, .78, 1], 15.4, 8.6, 0); const yeni = Math.max(0, DUNYA.findIndex(d => !sv[d.id])); K.scope.onUpdate((d, t) => { const q = yerler[yeni].userData.q; q.position.y = Math.max(0, Math.sin(t * 3)) * .22; });
  K.scope.hint = () => yerler[yeni].getWorldPosition(V(0, 0, 0)).add(V(0, .8, .4)); let son = false;
  K.scope.input = { down(x, y) { if (son) return; const p = nearest(x, y, yerler, 150); if (!p) { const s = toScreen(kb.position.clone().add(V(0, .8, 0))); if (Math.hypot(s.x - x, s.y - y) < 110) { sfx.meow(); hop(kb, .5); } return; } son = true; sfx.good(); hop(p, .7); say(DUNYA[p.userData.i].id + '_ad'); wait(1.3).then(() => masal(p.userData.i)); } };
  B.home(() => secim()); B.parentBtn(); if (DUNYA.length > 1 && DUNYA.every(d => sv[d.id]) && !sv.tebrik) { sv.tebrik = 1; store(); K.confetti(); sfx.win(); tell('m_tebrik'); } else instruct('m_kitap');
}

// ---- Bir masalı oynat ----
export async function masal(i) {
  const d = DUNYA[i], s0 = K.scope; await B.fade(true); if (K.scope !== s0) return; B.enter('masal'); ezgi('masal'); B.home(() => masalKitabi()); hazirla(Object.keys(SOZ[i])); const o = dunyaKur(d); d.kur(o); o.pisir(); o.basla(d.x0 ?? -4); if (window.__t) window.__t.o = o;
  const s1 = K.scope; await perdede(); if (K.scope !== s1) return;
  o.poz('wave'); await tell('m_bir_varmis', d.id + '_giris'); o.poz('idle'); const dost = await d.oyna(o); await o.ucElma(dost); kayit()[d.id] = 1; store(); await tell('m_bitti');
  const s = K.scope; await B.fade(true); if (K.scope !== s) return; masalKitabi(); perdede();
}
