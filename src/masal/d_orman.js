// 1. masal: Üç Ayıcık Ormanı. Öğrettiği: büyük, orta, küçük (ayırt etme, eşleştirme) ve nazik davranma
import { THREE, K, M, wait, anim, to, pop, hop, arc, sparkle, emit, tell, cue, instruct, sfx, wp, shuffle, ease } from './motor.js';
import { grp, rbox, sph, cyl, cap, tor, mesh, V, mt, agac, cali, cicek, ot, mantar, kaya, tepe, tohum, ras } from './dekor.js';
import { pet } from '../models2.js';
const canli = (o, g) => { o.every((d, t) => { const u = g.userData, k = 1 + Math.sin(t * 2.2 + g.position.x) * .015; g.scale.set(u.s, u.s * k, u.s); }); return g; };
const ayi = (o, s) => { const g = pet('ayi'); g.userData.s = s; g.scale.setScalar(s); return canli(o, g); };
const iz = s => { const g = new THREE.Group(), m = mt(0x8f6846); sph(.34, m, [0, 0, 0], [1, .85, .22], g); for (const [x, y, r] of [[-.3, .36, .11], [-.1, .46, .12], [.12, .46, .12], [.31, .36, .11]]) sph(r, m, [x, y, 0], [1, 1.1, .5], g); g.scale.setScalar(s); return g; };
const kase = (s, c) => { const g = new THREE.Group(); const L = [[.001, -.24], [.2, -.24], [.36, -.08], [.43, .13], [.38, .13], [.001, .06]].map(p => new THREE.Vector2(...p)); mesh(new THREE.LatheGeometry(L, 32), mt(c, .45), [0, 0, 0], null, g); cyl(.37, .37, .03, mt(0xffdf9e, .5), [0, .1, 0], null, g); sph(.06, mt(0xff9d6b), [.1, .13, .1], [1, .5, 1], g); sph(.05, mt(0x9bcf7a), [-.12, .13, .04], [1, .5, 1], g); g.scale.setScalar(s); return g; };
export default {
  id: 'orman', renk: 0x9ad67a, aren: {},
  // Masal kitabındaki küçük resim (yaklaşık 2 birim geniş, tabanı y=0)
  maket() { const g = new THREE.Group(); const put = (q, x, z, s) => { q.position.set(x, 0, z); q.scale.setScalar(s); g.add(q); }; put(agac(1), -.65, -.35, .5); put(agac(1, 0x9ccf6a, 0xb4dc84), .75, -.4, .42); put(pet('ayi'), 0, .1, 1); put(pet('ayi'), .62, .3, .62); put(mantar(1), -.62, .4, .6); return g; },
  kur(o) {
    tohum(3); o.gok([0x8fc9ee, 0xc6e6f5, 0xfff0d2, 0xfbe7c0]);
    o.yer({ x0: -8, x1: 11 }); o.yer({ x0: 13.4, x1: 21 }); o.yer({ x0: 25.5, x1: 62, y: 1.6 });
    o.koy(new THREE.Group().add(mesh(new THREE.PlaneGeometry(200, 60), mt(0xb4dc98, 1), [0, 0, 0], [-1.571, 0, 0])), 30, -2.2, -34);
    for (const [x, r, c, z] of [[-14, 12, 0xa5d692, -36], [10, 15, 0x98cf8b, -42], [34, 13, 0xaadb97, -36], [58, 16, 0x98cf8b, -42], [82, 13, 0xaadb97, -38]]) o.koy(tepe(r, c), x, -4, z);
    for (let x = -10; x < 66; x += 3.6) o.koy(agac(ras(1, 1.6), [0x86c878, 0x9ccf6a, 0x78bd84][Math.abs(x | 0) % 3], 0xa4d98a), x + ras(-1, 1), -2.3, ras(-9, -5.5));
    for (const [x0, x1, y] of [[-7, 10.5, 0], [13.8, 20.6, 0], [26, 61, 1.6]]) for (let x = x0; x < x1; x += ras(.9, 1.7)) { const k = ras(); o.koy(k < .35 ? ot(ras(.8, 1.3)) : k < .7 ? cicek([0xff9fb8, 0xffd27a, 0xb9a5ee, 0xffffff][ras(0, 4) | 0], ras(.8, 1.2)) : k < .85 ? cali(ras(.6, .9)) : kaya(ras(.4, .7)), x, y - .02, ras(-2.6, -1.5)); }
    for (const [x, y] of [[-3, 0], [5.5, 0], [17, 0], [30, 1.6], [36, 1.6]]) o.koy(cicek(0xffb3c6, 1), x, y, 1.45);
    // Üstüne zıplanan mantarlar
    o.basamak(grp0(mantar(1.9), -1.33), 23.2, .55, 1.5, { sicrat: { x: 26.6, y: 1.6 } });
    // Ayıların evi
    const ev = new THREE.Group(); rbox(4.6, 3, 2.4, .3, mt(0xf6dfb4), [0, 1.5, 0], null, ev); const ct = mesh(new THREE.ConeGeometry(3.9, 2.1, 4), mt(0xe2856a), [0, 4, 0], [0, .785, 0], ev); ct.scale.z = .72; rbox(1.1, 1.9, .2, .3, mt(0xa8714a), [0, .95, 1.2], null, ev); sph(.08, M.gold, [.35, .95, 1.33], null, ev); for (const s of [-1, 1]) { rbox(.95, .95, .14, .2, mt(0xffffff), [s * 1.5, 1.75, 1.2], null, ev); rbox(.76, .76, .16, .16, mt(0xaee0f2, .3), [s * 1.5, 1.75, 1.22], null, ev); } cyl(.25, .28, 1.2, mt(0xc98f6a), [1.3, 4.6, -.2], null, ev); o.koy(ev, 41.5, 1.6, -3.3);
    // Sofra ve ayılar
    const sofra = new THREE.Group(); rbox(5.6, .22, 1.3, .1, mt(0xd9a06c), [0, .82, 0], null, sofra); for (const x of [-2.3, 2.3]) cyl(.13, .16, .8, mt(0xb97f50), [x, .4, 0], null, sofra); o.koy(sofra, 41.5, 1.6, -.9);
    o.ayilar = [[1.75, -1.9, 0], [1.32, .25, .35], [.92, 1.95, .68]].map(([s, x, h]) => { if (h) o.koy(cyl(.42, .46, h, mt(0xb97f50), [0, 0, 0]), 41.5 + x, 1.6 + h / 2, -1.95); return o.ekle(ayi(o, s), 41.5 + x, 1.6 + h, -1.95); });
    // Beşik
    const b = o.besik = o.ekle(new THREE.Group(), 54, 1.6, -.2), s = b.userData.s = grp(b, [0, .16, 0]); for (const z of [-.45, .45]) { tor(1, .08, mt(0xb97f50), [0, 1, z], [0, 0, Math.PI + .7], s, Math.PI - 1.4); } rbox(1.9, .55, 1.1, .25, mt(0xe9b98a), [0, .5, 0], null, s); rbox(1.7, .3, .95, .14, mt(0xfff6e6), [0, .75, 0], null, s); o.battaniye = rbox(1.15, .34, 1, .16, mt(0xa9c9f0), [.35, .86, 0], null, s); b.userData.s = s;
    // Yol sürprizleri: çalıdan tavşan çıkar, mantar zıplar
    for (const [x, y, k] of [[2.2, 0, 'tavsan'], [32.5, 1.6, 'kedi']]) { const c = o.ekle(cali(1.25), x, y, -1.5), p = o.ekle(pet(k), x, y - .1, -1.9); p.scale.setScalar(.8); p.visible = false; o.surpriz(c, () => { sfx.good(); p.visible = true; cue('p_' + k); hop(c, .15); anim(1.5, q => { p.position.y = y - .1 + Math.sin(q * Math.PI) * 1.1; }).then(() => { p.visible = false; }); }); }
    o.yildiz([1, 1.2], [3.4, 1.2], [5.8, 1.2], [12.2, 2.6], [15.2, 1.2], [23, 3], [25, 4.6], [29, 2.8], [31, 2.8], [34, 2.8], [36, 2.8], [46.5, 2.8], [48.5, 2.8], [50.5, 2.8]);
  },
  async oyna(o) {
    instruct('or_yuru'); await o.yuru(8.2);
    // 1) En küçük iz
    const izler = shuffle([1.45, 1, .58]).map((s, i) => { const g = o.ekle(iz(s), 7 + i * 2, 1.25, .9); g.userData.k = s; pop(g, .5, s); return g; }); await o.odak([9, 1.3, 0], 7, 3.6); instruct('or_iz');
    await o.sec(izler, g => g.userData.k < .7, g => cue(g.userData.k > 1.2 ? 'or_iz_buyuk' : 'or_iz_orta')); await tell('or_iz_oldu'); izler.forEach(g => { g.visible = false; });
    await o.yuru(20.2); instruct('or_mantar'); await o.yuru(37.6);
    // 2) Kâseleri boyuna göre dağıt
    await o.odak([41, 3.1, 0], 8.8, 4.4); const kok = o.ekle(new THREE.Group(), 41.5, 1.6, .75), B = [['buyuk', 1.35, -1.9, 0xf08a7a], ['orta', 1, .25, 0xf3c15f], ['kucuk', .66, 1.95, 0x86b8ea]], X = shuffle([-1.9, 0, 1.9]);
    const parca = B.map(([k, s, , c], i) => { const g = kase(s, c); g.position.set(X[i], .5, .6); g.userData.key = k; kok.add(g); return g; }), AY = { buyuk: 0, orta: 1, kucuk: 2 };
    instruct('or_ev'); await o.tasi({ kok, parcalar: parca, yuvalar: B.map(([k, , x]) => ({ key: k, pos: V(x, 1.18, -1.35) })), ad: k => 'or_' + k, R: 1, snapZ: 0, lift: .3, oldu: it => { const a = o.ayilar[AY[it.userData.key]]; hop(a, .3); } });
    o.poz('cheer'); for (const a of o.ayilar) hop(a, .4); await tell('or_mis'); o.poz('idle');
    // 3) Beşik sallama
    await o.yuru(51.6); const s = o.besik.userData.s, kk = pet('ayi'); kk.scale.setScalar(.8); kk.rotation.set(0, 0, 1.35); kk.position.set(-.1, .95, 0); s.add(kk); await o.odak([53.4, 2.9, 0], 5.6, 3.4); instruct('or_uyku'); let a = 0, h = 0; o.every(dt => { h += (-a * 14 - h * 1.1) * dt; a += h * dt; s.rotation.z = Math.max(-.3, Math.min(.3, a)); });
    await o.surt(o.besik, 1.6, (k, dx) => { h += dx * 5; if (Math.random() < .05) emit('bub', V(54, 4, .4), 1, { size: .12, up: .5, speed: .2, g: -.3 }); }); for (const e of kk.children) if (e.userData.ball) e.userData.set(0); await tell('or_uyudu');
    await o.takip(); o.ayilar[2].visible = false; [58, 59.8].forEach((x, i) => o.ayilar[i].position.set(x, 1.6, -1.1)); await o.yuru(56.6); o.poz('wave', 2.5); await tell('or_son'); return o.ayilar[1];
  }
};
const grp0 = (g, y) => { const q = new THREE.Group(); g.position.y = y; q.add(g); return q; };
