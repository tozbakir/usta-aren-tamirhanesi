// 4. ada tamir oyunları: her biri tek bir kavram, yalnızca bir bölümde
import * as K from './core.js';
import { THREE, shot, wait, anim, to, pop, shrink, ease, hop, arc, wiggle, emit, sparkle, nearest, onPlane, toScreen } from './core.js';
import * as M from './models.js';
import { pet, lathe, cone } from './models2.js';
import { futbol, basket, tenis, ag } from './models3.js';
import { rbox, cyl, sph, tor, cap, tube, ext, grp, mat, V, COLORS, label, bake } from './models.js';
import { sfx } from './audio.js';
import { tell, cue, instruct, progress } from './ui.js';
import { board, dropBoard, match, stop, praise, shuffle, rnd, wp, POSE, topla, yenile, ort } from './games.js';
import { choose, clearOut } from './games3.js';
import { makeKediba } from './kediba.js';
const root = () => K.scope.root, every = f => K.scope.onUpdate(f), input = i => { K.scope.input = i; }, hint = f => { K.scope.hint = f; };
const happy = c => c.veh.userData.setMood(1), yardim = () => { K.idle.help = K.time.t + 6; };
const odun = mat(0xd8924f, { roughness: .8 }), odunK = mat(0xa9662f, { roughness: .8 });
export function kediEkle(at, s = 1.4, ry = 0) { const k = makeKediba(); k.position.set(...at); k.scale.setScalar(s); k.rotation.y = ry; root().add(k); every((d, t) => k.userData.tick(d, t)); return k; }

// ---- NEREDE: üstüne, altına, içine ----
export async function nerede(c) {
  const B = await board(c, 7.6, 4.6), T = grp(B, [-1.75, -.1, .5]); rbox(2.7, .24, .9, .1, odun, [0, 0, 0], null, T); for (const x of [-1.1, 1.1]) rbox(.24, 1.6, .7, .08, odunK, [x, -.9, 0], null, T);
  const S = grp(B, [2, -1.15, .5]), sm = mat(0x3f9fe0, { roughness: .7 }); rbox(1.9, 1.1, .16, .08, sm, [0, 0, -.42], null, S); for (const x of [-.9, .9]) rbox(.16, 1.1, 1, .07, sm, [x, 0, 0], null, S); rbox(1.9, .9, .16, .08, mat(0x5cb8f0, { roughness: .7 }), [0, -.12, .45], null, S); rbox(1.9, .16, 1, .07, sm, [0, -.5, 0], null, S); topla(T); topla(S);
  const Z = { ustu: V(-1.75, .63, .55), alti: V(-1.75, -1.35, .55), ici: V(2, -.62, .5) }, top = futbol(.5), ev = V(.3, 1.35, .9); top.position.copy(ev); B.add(top); await pop(top);
  const L = c.hard ? [...shuffle(Object.keys(Z)), ...shuffle(Object.keys(Z)).slice(0, 2)] : ['ici', 'ustu', 'alti'];
  for (const [i, k] of L.entries()) {
    instruct('koy_' + k); hint(() => ({ from: wp(top), to: B.localToWorld(Z[k].clone()) })); let on = false, home = top.position.clone();
    await new Promise(res => { const al = (x, y) => { const p = onPlane(x, y, B.localToWorld(V(0, 0, 1.2)), V(0, 0, 1)); if (p) top.position.copy(B.worldToLocal(p)); };
      input({ down(x, y) { on = !!nearest(x, y, [top], 130); if (on) sfx.pick(); }, move(x, y) { if (on) al(x, y); }, cancel() { on = false; to(top.position, home, .3); },
        async up() { if (!on) return; on = false; const p = top.position; let bk = null, bd = 1.55; for (const q in Z) { const d = Math.hypot(p.x - Z[q].x, p.y - Z[q].y); if (d < bd) { bd = d; bk = q; } } if (bk === k) { stop(); await to(top.position, Z[k], .22, ease.out); sfx.drop(); sfx.good(); sparkle(wp(top).add(V(0, 0, .5)), 14); res(); } else { if (bk) { sfx.nope(); yardim(); cue('y_' + bk, 'koy_' + k); } to(top.position, home, .35, ease.back); } } }); });
    progress((i + 1) / L.length); await tell('y_' + k); await wait(.3); if (i < L.length - 1) { await arc(top, ev, .5, .5); }
  } progress(null); happy(c); await praise(); await dropBoard(B);
}

// ---- PASLAŞ: sıra sende, sıra bende ----
export async function pas(c) {
  const v = c.veh; K.rot(v, 'y', POSE(v), .6); to(v.position, [0, .14, -1.5], .7); await shot([0, 1.55, 1.4], [0, .3, 1], 8.6, 4.6); const k = kediEkle([-2.7, .14, 1.6], 1.35, .7); pop(k, .5, 1.35); const b = futbol(.42), A = V(-1.7, .56, 2.1), Z = V(1.9, .56, 2.5); b.position.copy(A); root().add(b); pop(b);
  const N = c.hard ? 6 : 4, yuv = async (h, w) => { const a = b.position.clone(), d = h.x - a.x; await anim(w, q => { b.position.lerpVectors(a, h, q); b.position.y = .56 + Math.abs(Math.sin(q * 9.42)) * .22 * (1 - q); b.rotation.z = -d * q * 2.2; }, ease.out); };
  await tell('pas'); progress(0);
  for (let i = 1; i <= N; i++) { k.userData.pose = null; hop(k, .2, .35); sfx.drop(); await yuv(Z, .9); instruct(i === 1 ? 'pas_sen' : 'z_sen'); hint(() => wp(b).add(V(0, 0, .3))); await new Promise(res => input({ down(x, y) { if (nearest(x, y, [b], 170)) res(); } })); stop(); cue('n' + i); sfx.jump(); sfx.star(i * 2); emit('ball', b.position, 8, { size: .06 }); progress(i / N); await yuv(A, .8); k.userData.pose = 'cheer'; await wait(.35); if (i < N) { cue('z_kediba'); await wait(.9); } }
  progress(null); happy(c); sfx.win(); await tell('pas_son'); shrink(b); await shrink(k); to(v.position, [0, .14, 0], .5);
}

// ---- HANGİ TOP NEREYE ----
export async function toplar(c) {
  const B = await board(c, 7.4, 4.7), at = [-2.35, 0, 2.35], D = shuffle(['futbol', 'basket', 'tenis']), mk = { futbol, basket, tenis };
  const yer = { futbol(g) { for (const s of [-1, 1]) cap(.06, 1.15, M.white, [s * .85, 0, 0], null, g); cap(.06, 1.7, M.white, [0, .62, 0], [0, 0, 1.571], g); for (let i = -3; i < 4; i++) { rbox(.02, 1.2, .02, .005, M.steel, [i * .22, 0, -.05], null, g); rbox(1.7, .02, .02, .005, M.steel, [0, i * .18, -.05], null, g); } }, basket(g) { rbox(1.6, 1.1, .1, .1, M.white, [0, .35, -.05], null, g); rbox(.6, .45, .04, .03, M.red, [0, .3, 0], null, g); rbox(.5, .36, .05, .03, M.white, [0, .3, .01], null, g); tor(.42, .06, mat(0xf0642a), [0, -.05, .4], [1.25, 0, 0], g); ag(.4, .55, g, [0, -.08, .4]); }, tenis(g) { tor(.56, .08, M.red, [0, .3, 0], null, g).scale.y = 1.15; for (let i = -2; i < 3; i++) { rbox(.02, 1.15, .02, .005, M.white, [i * .2, .3, 0], null, g); rbox(1, .02, .02, .005, M.white, [0, .3 + i * .22, 0], null, g); } cap(.08, .5, M.dark, [0, -.75, 0], null, g); } };
  const slots = D.map((k, i) => { const g = grp(B, [at[i], .95, .3]); rbox(2.1, 2.1, .08, .2, mat(0xcfe8b8), [0, 0, -.18], null, g); yer[k](g); topla(g); pop(g); return { key: k, pos: V(at[i], .8, .75), r: 1.15 }; }); const items = shuffle(D).map((k, i) => { const g = new THREE.Group(); g.add(mk[k](k === 'tenis' ? .32 : k === 'futbol' ? .46 : .5)); g.position.set(at[i], -1.45, .6); g.userData.key = k; B.add(g); pop(g); return g; });
  await wait(.6); instruct('toplar'); await match({ parent: B, items, slots, say: k => 'v_t_' + k }); happy(c); await praise(); await dropBoard(B);
}

// ---- YÜKSEK / ALÇAK: potayı arkadaşın boyuna getir ----
export async function yukseklik(c) {
  const B = await board(c, 6.4, 5), DR = grp(B, [1.35, 0, .3]); rbox(.26, 4.4, .2, .08, M.steel, [.55, 0, 0], null, DR); const P = grp(DR, [0, 0, .25]); rbox(1.5, .95, .12, .12, M.white, [.1, .5, 0], null, P); rbox(.5, .36, .04, .03, M.red, [-.1, .42, .06], null, P); tor(.42, .07, mat(0xf0642a), [-.1, .02, .45], [1.35, 0, 0], P); ag(.4, .5, P, [-.1, 0, .45]); const UP = 1.05, DN = -1.35; const ok = grp(P, [.95, .4, .2]); for (const s of [1, -1]) cone(.17, .28, mat(0x3dbb4e), [0, s * .24, 0], [s > 0 ? 0 : Math.PI, 0, 0], ok); topla(P);
  const R = c.hard ? ['ayi', 'ordek', 'aslan', 'tavsan'] : ['ayi', 'ordek', 'aslan'];
  for (const [i, k] of R.entries()) {
    const uzun = i % 2 === 0, hy = uzun ? UP : DN, p = pet(k), G = grp(B, [-1.55, -2.2, .5]); G.add(p); if (uzun) { rbox(1.7, 1.35, 1, .1, odun, [0, .67, -.1], null, G); p.position.y = 1.35; } pop(G, .5, uzun ? 1.05 : 1); p.scale.setScalar(uzun ? 1.75 : 1.15); await to(P.position, [0, uzun ? DN : UP, .25], .5); await wait(.3); instruct(uzun ? 'pota_yukari' : 'pota_asagi'); hint(() => ({ from: wp(P).add(V(0, .3, .5)), to: DR.localToWorld(V(0, hy + .3, .8)) })); let on = false, dy = 0;
    await new Promise(res => { const y3 = (x, y) => { const q = onPlane(x, y, wp(P), V(0, 0, 1)); return q ? DR.worldToLocal(q).y : null; };
      input({ down(x, y) { const q = y3(x, y), s = toScreen(wp(P).add(V(0, .3, 0))); on = q !== null && Math.hypot(s.x - x, s.y - y) < Math.min(innerWidth, innerHeight) * .26; if (on) { dy = P.position.y - q; sfx.pick(); } }, move(x, y) { if (!on) return; const q = y3(x, y); if (q === null) return; const o = P.position.y; P.position.y = Math.max(DN - .1, Math.min(UP + .1, q + dy)); if (Math.floor(o * 4) !== Math.floor(P.position.y * 4)) sfx.turn(); if (Math.abs(P.position.y - hy) < .22) { on = false; res(); } }, up() { on = false; } }); });
    stop(); to(P.position, [0, hy, .25], .2); sfx.good(); await tell(uzun ? 'y_yuksek' : 'y_alcak'); const b = basket(.27); B.add(b); b.position.set(-1.2, hy + .2, 1); await arc(b, V(-.1 + 1.35, hy + .28, 1), .6, .9); await to(b.position, [1.25, hy - .7, .9], .3, ease.in); sfx.drop(); sfx.star(i * 3); sparkle(wp(b), 16); hop(p, .3); cue('basket'); await wait(.9); shrink(b); await shrink(G);
  } happy(c); await praise(); await dropBoard(B);
}

// ---- PARÇA TAK: yarış arabasını tamamla ----
export async function parca(c) {
  const B = await board(c, 7.8, 5), car = M.makeVehicle('yaris', c.custom), f = car.userData; for (const w of f.wheels) w.visible = false; f.kanat.visible = false; f.setMood(0); f.tick(.01, 0); const S = .92, C = grp(B, [0, .02, .25]); car.scale.set(S, S, S * .3); C.add(car); f.setMood(1);
  const tek = () => { const g = new THREE.Group(); tor(.4, .19, M.rubber, [0, 0, 0], null, g); cyl(.34, .34, .16, mat(0xffc21a), [0, 0, 0], [1.571, 0, 0], g); sph(.1, M.gold, [0, 0, .1], null, g); return topla(g); }, kan = () => { const g = new THREE.Group(); rbox(.85, .16, .2, .06, mat(f.color), [0, .12, 0], [0, 0, .1], g); rbox(.14, .45, .12, .04, M.dark, [0, -.16, 0], null, g); rbox(.7, .4, .14, .06, M.red, [0, .12, .12], null, g); return topla(g); }, far = () => { const g = new THREE.Group(); cyl(.3, .3, .16, M.chrome, [0, 0, 0], [1.571, 0, 0], g); sph(.24, M.lampY, [0, 0, .06], [1, 1, .5], g); return g; };
  const yer = [['teker', V(1.42 * S, .56 * S, .45), tek], ['teker', V(-1.3 * S, .56 * S, .45), tek], ['kanat', V(-1.75 * S, 1.6 * S, .3), kan], ...(c.hard ? [['far', V(2.1 * S, .9 * S, .5), far]] : [])], slots = yer.map(([k, p, m]) => { const g = m(); g.traverse(o => { if (o.isMesh) { o.material = mat(0xb99a78, { roughness: 1 }); o.castShadow = false; } }); g.scale.set(1, 1, .08); g.position.copy(p).setZ(p.z + .15); C.add(g); return { key: k, pos: p.clone().add(C.position), r: 1, g }; });
  rbox(7.4, 1.5, .1, .2, mat(0xe9cfa4), [0, -1.6, .1], null, B); const items = shuffle(yer).map(([k, , m], i, a) => { const g = m(); g.position.set((i - (a.length - 1) / 2) * 2, -1.6, .6); g.userData.key = k; B.add(g); pop(g); return g; });
  await wait(.6); instruct('parca'); await match({ parent: B, items, slots, say: k => 'v_' + k, onPlace: (it, s) => { s.g.visible = false; sfx.drill(); } }); let on = true; every((d, t) => { if (on) for (const g of items) if (g.userData.key === 'teker') g.rotation.z -= d * 12; }); sfx.engine(); sfx.horn(); happy(c); await tell('parca_son'); await dropBoard(B); on = false;
}

// ---- HIZLI / YAVAŞ ----
export function kaplumbaga() { const g = new THREE.Group(), y = mat(0x7cc46a, { roughness: .8 }); M.mesh(new THREE.SphereGeometry(.62, 28, 14, 0, 6.2832, 0, 1.571), mat(0x9a6a3a, { roughness: .8 }), [0, .25, 0], null, g); for (const [x, yy, z] of [[0, .8, .2], [-.3, .66, .3], [.3, .66, .3]]) sph(.12, mat(0xd8a860), [x, yy, z], [1, .6, 1], g); for (const x of [-.38, .38]) for (const z of [-.3, .3]) sph(.17, y, [x, .15, z], [1, .9, 1], g); sph(.27, y, [.75, .5, 0], null, g); for (const s of [-1, 1]) { const e = M.eye(.09, 0x6a4a2a, y); e.position.set(.93, .6, s * .11); e.rotation.y = .9; g.add(e); } cone(.1, .3, y, [-.7, .2, 0], [0, 0, 1.571], g); return g; }
function salyangoz() { const g = new THREE.Group(), y = mat(0xffc98a, { roughness: .8 }); cap(.2, .95, y, [0, .2, 0], [0, 0, 1.571], g); sph(.48, mat(0xf07f9a, { roughness: .6 }), [-.1, .66, 0], [1, 1, .7], g); tor(.27, .07, mat(0xffd2dc), [-.1, .66, .3], null, g); for (const s of [-1, 1]) { cap(.04, .3, y, [.6, .52, s * .1], null, g); const e = M.eye(.1, 0x3b8fe0, y); e.position.set(.62, .78, s * .1); e.rotation.y = .9; g.add(e); } return g; }
export async function hizli(c) {
  const B = await board(c, 8, 4.4), mk = k => { const v = M.makeVehicle(k); v.userData.setMood(1); v.userData.tick(.01, 0); const g = new THREE.Group(), b = bake(v); b.position.set(0, 0, 0); g.add(b); g.scale.setScalar(.38); return g; }; for (const y of [1, -1]) { rbox(7.6, 1.8, .08, .2, mat(y > 0 ? 0xcfe8b8 : 0xf4d9a8), [0, y, .1], null, B); rbox(7.4, .14, .3, .06, mat(0x8a8794), [0, y - .75, .4], null, B); }
  const R = [[() => mk('araba'), kaplumbaga, 1], [() => mk('yaris'), salyangoz, 0], ...(c.hard ? [[() => mk('ucak'), () => mk('traktor'), 1]] : [])];
  for (const [i, [a, b, q]] of R.entries()) {
    const G = grp(B), h = rnd(2), o = [a(), b()].map((g, j) => { const r = grp(G, [-3 + j, (j === h ? 1 : -1) - .66, .7]); r.add(g); r.userData = { hizli: !j, w: j ? .55 : 5.2 }; pop(r); return r; }); every(dt => { for (const r of o) { r.position.x += r.userData.w * dt; if (r.position.x > 3.1) r.position.x = -3.1; r.children[0].position.y = Math.abs(Math.sin(r.position.x * (r.userData.hizli ? 3 : 7))) * .06; if (r.userData.hizli && Math.random() < .25) emit('ball', wp(r).add(V(-.9, .2, 0)), 1, { colors: [0xffffff], size: .06, speed: .3, up: .2, g: 0, life: .4 }); } });
    await tell('izle'); await wait(1.2); instruct(q ? 'bul_hizli' : 'bul_yavas'); const lane = r => B.localToWorld(V(0, r.position.y + .5, .8)); const dogru = o.find(r => r.userData.hizli === !!q); hint(() => lane(dogru)); await new Promise(res => input({ down(x, y) { const r = o.map(z => [z, Math.abs(toScreen(lane(z)).y - y)]).sort((m, n) => m[1] - n[1])[0]; if (r[1] > innerHeight * .2) return; if (r[0] === dogru) { stop(); sfx.good(); sparkle(wp(r[0]).add(V(0, .4, .4)), 18); res(); } else { sfx.nope(); yardim(); cue(q ? 'y_yavas' : 'y_hizli', q ? 'bul_hizli' : 'bul_yavas'); } } })); await tell(q ? 'y_hizli' : 'y_yavas'); await wait(.4); for (const r of o) r.userData.w = 0; await clearOut(G);
  } happy(c); await praise(); await dropBoard(B);
}

// ---- VÜCUDUMUZ ----
export async function vucut(c) {
  const B = await board(c, 5.6, 5.2), p = pet('ayi'); p.scale.setScalar(3.3); p.position.set(0, -2.15, .2); B.add(p); await pop(p, .5, 3.3); const Y = { burun: [0, .8, .42], kulak: [.25, 1.12, .05], goz: [.135, .9, .4], karin: [0, .32, .34], ayak: [.17, .08, .3], el: [.3, .42, .2] }; for (const s of [-1, 1]) sph(.1, mat(0xb87a4a, { roughness: .85 }), [s * .31, .42, .1], [.8, 1.3, .9], p);
  const cift = ['kulak', 'goz', 'ayak', 'el'], pts = []; for (const k in Y) for (const s of cift.includes(k) ? [1, -1] : [1]) { const g = grp(p, [Y[k][0] * s, Y[k][1], Y[k][2]]); g.userData.k = k; pts.push(g); }
  const L = c.hard ? shuffle(Object.keys(Y)) : ['burun', ...shuffle(['kulak', 'karin', 'ayak', 'goz']).slice(0, 3)]; for (const [i, k] of L.entries()) { instruct('nerede_' + k); hint(() => wp(pts.find(g => g.userData.k === k)).add(V(0, 0, .2))); await new Promise(res => input({ down(x, y) { const g = nearest(x, y, pts, 110); if (!g) return; if (g.userData.k === k) { stop(); sfx.good(); sparkle(wp(g).add(V(0, 0, .4)), 16); hop(p, .12, .4); res(); } else { sfx.nope(); yardim(); cue('v_' + g.userData.k, 'nerede_' + k); } } })); progress((i + 1) / L.length); await tell('v_' + k); await wait(.35); }
  progress(null); happy(c); await tell('vucut_son'); await dropBoard(B);
}

// ---- YARA BANDI: her yaraya bir bant ----
export async function bant(c) {
  const B = await board(c, 7.4, 5), p = pet('kopek'), n = c.hard ? 5 : 3; p.scale.setScalar(3); p.position.set(-1.45, -2.1, .2); B.add(p); await pop(p, .5, 3); const yr = [[.02, .38, .33], [-.28, .75, .3], [.16, .1, .34], [.2, 1.08, .24], [-.2, .28, .3]].slice(0, n), rm = mat(0xf07a7a, { roughness: .7 }), slots = yr.map(([x, y, z]) => { const g = grp(p, [x, y, z + .03]); for (const a of [.785, -.785]) cap(.013, .1, rm, [0, 0, 0], [0, 0, a], g); sph(.075, mat(0xffb8b0), [0, 0, -.02], [1, 1, .3], g); g.updateWorldMatrix(true, false); return { key: 'b', pos: B.worldToLocal(wp(g)), r: .75, g }; });
  rbox(2.1, 4.4, .1, .2, mat(0xe9cfa4), [2.35, 0, .1], null, B); const items = yr.map((_, i) => { const g = new THREE.Group(); g.add(new THREE.Group()); const q = g.children[0]; q.rotation.z = .4; cap(.2, .62, mat(0xffc08a, { roughness: .8 }), [0, 0, 0], [0, 0, 1.571], q).scale.z = .35; rbox(.32, .32, .1, .05, M.white, [0, 0, .06], null, q); ext(M3kalp(.09), .02, .01, M.red, [0, 0, .12], null, q); g.position.set(2.35, (i - (n - 1) / 2) * (n > 3 ? .85 : 1.3), .5); g.userData.key = 'b'; B.add(g); pop(g); return g; }); let m = 0;
  await wait(.5); instruct('bant'); await match({ parent: B, items, slots, say: (k, it, ok) => ok ? 'n' + ++m : 'v_bant', onPlace: (it, s) => { s.g.visible = false; hop(p, .1, .3); } }); happy(c); sfx.win(); await tell('bant_son'); await dropBoard(B);
}
const M3kalp = r => { const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.9, r * .3, -r * .8, r * 1.5, 0, r * .55); s.bezierCurveTo(r * .8, r * 1.5, r * 1.9, r * .3, 0, -r); return s; };

// ---- DİŞE DOST: her gün / ara sıra ----
export const YEM = {
  elma: g => { sph(.42, mat(0xe8483a, { roughness: .25 }), [0, 0, 0], [1.05, .95, 1], g); cyl(.03, .03, .2, odunK, [0, .44, 0], [0, 0, .2], g); sph(.13, mat(0x5cc05a), [.16, .47, 0], [1.3, .35, .7], g); },
  havuc: g => { const q = grp(g, [0, 0, 0], [0, 0, -.35]); cone(.24, .85, mat(0xff8b2b, { roughness: .6 }), [0, -.1, 0], [Math.PI, 0, 0], q, 24); for (const a of [-.4, 0, .4]) cap(.06, .25, mat(0x4fb75a), [a * .35, .45, 0], [0, 0, -a], q); },
  sut: g => { cyl(.32, .26, .8, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .15, clearcoat: 1 }), [0, 0, 0], null, g); cyl(.33, .3, .3, mat(0x7cc7f0), [0, .1, 0], null, g); },
  seker: g => { sph(.3, mat(0xff6fae, { roughness: .2 }), [0, 0, 0], null, g); tor(.3, .04, M.white, [0, 0, 0], [0, .6, 0], g); for (const s of [-1, 1]) cone(.2, .3, mat(0xff9ac8), [s * .42, 0, 0], [0, 0, s * 1.571], g); },
  lolipop: g => { cap(.04, .75, M.white, [0, -.35, 0], null, g); cyl(.38, .38, .16, mat(0x8a4be0, { roughness: .2 }), [0, .28, 0], [1.571, 0, 0], g); tor(.22, .045, M.white, [0, .28, .08], null, g); sph(.08, M.white, [0, .28, .08], null, g); },
  kurabiye: g => { cyl(.42, .42, .18, mat(0xd8a05a, { roughness: .9 }), [0, 0, 0], [1.571, 0, 0], g); for (const [x, y] of [[-.15, .12], [.17, .16], [0, -.15], [.22, -.1], [-.24, -.12]]) sph(.06, mat(0x6b3f24), [x, y, .1], null, g); }
};
function disM(p, s = 1) { const g = grp(p), m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .2, clearcoat: 1 }); rbox(1.15, .95, .5, .24, m, [0, .1, 0], null, g); for (const x of [-.33, .33]) cap(.19, .3, m, [x, -.4, 0], null, g); for (const x of [-1, 1]) { const e = M.eye(.14, 0x3b8fe0, m); e.position.set(x * .22, .2, .25); g.add(e); } const mo = M.mouth(.3); mo.position.set(0, -.02, .28); g.add(mo); g.scale.setScalar(s); return g; }
export async function dost(c) {
  const B = await board(c, 7.6, 5), n = c.hard ? 3 : 2, L = [shuffle(['elma', 'havuc', 'sut']).slice(0, n), shuffle(['seker', 'lolipop', 'kurabiye']).slice(0, n)], xs = [-1.9, 1.9]; rbox(3.5, 2.6, .12, .24, mat(0xbfe8d0), [-1.9, .95, .1], null, B); rbox(3.5, 2.6, .12, .24, mat(0xf6d3e4), [1.9, .95, .1], null, B); const D = disM(B, .85); D.position.set(-1.9, 1.55, .4); const kv = grp(B, [1.9, 1.5, .35]); cyl(.62, .62, 1.05, M.glass, [0, 0, 0], null, kv).castShadow = false; cyl(.5, .5, .2, mat(0xff8fb8), [0, .6, 0], null, kv); for (const [x, y, q] of [[-.2, -.3, 0xff6fae], [.2, -.32, 0xffc21a], [0, -.02, 0x8a4be0]]) sph(.2, mat(q), [x, y, 0], null, kv);
  const slots = xs.map((x, i) => ({ key: i ? 'z_arasira' : 'z_hergun', pos: V(x, .7, .25), cap: 9, r: 1.8, scale: .85 })), cnt = {}, items = shuffle([...L[0].map(k => [k, 'z_hergun']), ...L[1].map(k => [k, 'z_arasira'])]).map(([k, key], i, a) => { const g = new THREE.Group(); YEM[k](g); topla(g); g.userData.key = key; g.userData.ad = k; g.position.set((i - (a.length - 1) / 2) * (a.length > 4 ? 1.2 : 1.7), -1.5, .5); B.add(g); pop(g, .5, a.length > 4 ? .85 : 1.05); return g; });
  await wait(.6); instruct('dost'); await match({ parent: B, items, slots, say: k => k, onPlace: (it, s) => { const j = cnt[s.key] = (cnt[s.key] || 0) + 1; to(it.position, [s.pos.x + (j - (n + 1) / 2) * 1.05, .22, .5], .2); if (s.key === 'z_hergun') hop(D, .15, .35); } }); happy(c); await tell('dost_son'); await dropBoard(B);
}

// ---- ÖNCE / SONRA: diş fırçalama sırası ----
export async function sira(c) {
  const B = await board(c, 7.4, 4.8), at = [-2.3, 0, 2.3], mk = { macun: g => { const q = grp(g, [0, 0, 0], [0, 0, .35]); rbox(.62, 1.15, .3, .14, mat(0x3f9fe0, { roughness: .35 }), [0, .05, 0], null, q); rbox(.64, .28, .32, .08, M.white, [0, .1, 0], null, q); cyl(.16, .2, .26, M.red, [0, -.68, 0], null, q); }, fircala: g => { const q = grp(g, [0, 0, 0], [0, 0, .7]); cap(.12, 1.2, mat(0x3dbb9e, { roughness: .35 }), [0, -.15, 0], null, q); for (let i = 0; i < 4; i++) cap(.07, .16, i % 2 ? M.white : mat(0x7cc7f0), [.17, .22 + i * .14, 0], [0, 0, 1.571], q); }, calkala: g => { const b = M.mesh(new THREE.CylinderGeometry(.42, .33, 1, 30), M.glass, [0, 0, 0], null, g); b.castShadow = false; cyl(.37, .31, .7, mat(0x6cc8ff, { roughness: .1 }), [0, -.12, 0], null, g); } };
  const O = ['macun', 'fircala', 'calkala']; O.forEach((k, i) => { rbox(1.9, 1.8, .1, .24, mat(0xe3c496), [at[i], 1.1, .1], null, B); const l = label(String(i + 1), { bg: '#fffaf2', color: '#e2602a', ring: '#ffc42e' }); l.scale.setScalar(.75); l.position.set(at[i] - .75, 1.85, .4); B.add(l); if (i < 2) { const s = new THREE.Shape(); s.moveTo(0, .22); s.lineTo(.3, 0); s.lineTo(0, -.22); s.closePath(); ext(s, .03, .03, mat(0xff8b3a), [at[i] + 1.02, 1.1, .2], null, B); } }); rbox(7, 1.9, .1, .2, mat(0xe9cfa4), [0, -1.2, .1], null, B);
  let kal = shuffle(O).map((k, i) => { const g = grp(B, [at[i], -1.2, .5]); mk[k](g); topla(g); g.userData.k = k; pop(g); return g; }); await wait(.6); await tell('sira_dis'); for (const [i, k] of O.entries()) { instruct('sira_' + k); const g = await choose(kal, q => q.userData.k === k, q => { sfx.nope(); yardim(); cue('sira_yanlis2', 'sira_' + k); }, 150); kal = kal.filter(q => q !== g); delete g.userData.baseY; await wait(.42); await arc(g, V(at[i], 1.1, .5), .5, .4); sfx.drop(); await tell('n' + (i + 1)); }
  happy(c); await tell('sira_son'); await dropBoard(B);
}

// ---- DİKİŞ: iğneyi noktadan noktaya götür ----
export async function dikis(c) {
  const B = await board(c, 7, 4.4), n = c.hard ? 8 : 6, ip = mat(0xe8483a, { roughness: .8 }), P = Array.from({ length: n }, (_, i) => V(-2.6 + i * 5.2 / (n - 1), i % 2 ? .75 : -.75, .3)); rbox(6.4, 3.6, .14, .5, mat(0xe79a4e, { roughness: 1 }), [0, 0, .08], null, B); for (let i = 0; i < 4; i++) rbox(.5, 3.4, .04, .02, mat(0xdb7a34, { roughness: 1 }), [-2.4 + i * 1.6, 0, .15], [0, 0, .12], B); topla(B); const yr = sph(1, mat(0xfffaf0, { roughness: 1 }), [0, 0, .14], [2.9, .34, .06], B); const D = P.map(p => { const g = grp(B, p.toArray()); cyl(.2, .2, .08, M.white, [0, 0, 0], [1.571, 0, 0], g); cyl(.09, .09, .1, M.dark, [0, 0, .01], [1.571, 0, 0], g); return g; });
  const I = grp(B, [P[0].x, P[0].y, .8]); { const q = grp(I, [0, 0, 0], [0, 0, -.6]); cone(.07, 1.1, M.chrome, [0, .55, 0], [Math.PI, 0, 0], q); tor(.12, .035, M.chrome, [0, 1.18, 0], null, q); } let k = 1, on = false, done, canli = null; const hat = (a, b, eski) => { const y = tube([a.clone().setZ(.4), a.clone().lerp(b, .5).setZ(.47), b.clone().setZ(.4)], .055, ip, eski ? null : B, 8); if (!eski) return y; yenile(eski, y.geometry); return eski; }; pop(I); instruct('dikis'); progress(0); hint(() => k < n ? { from: wp(I), to: wp(D[k]).add(V(0, 0, .3)) } : null); every((d, t) => D.forEach((g, i) => g.scale.setScalar(i === k ? 1.25 + Math.sin(t * 6) * .2 : 1)));
  const p = new Promise(r => done = r), mv = (x, y) => { if (!on || k >= n) return; const q = onPlane(x, y, wp(I), V(0, 0, 1)); if (!q) return; B.worldToLocal(q); I.position.set(q.x, q.y, .8); if (Math.hypot(q.x - P[k - 1].x, q.y - P[k - 1].y) > .2) canli = hat(P[k - 1], V(q.x, q.y, .4), canli); else if (canli) { K.discard(canli); canli = null; } if (Math.hypot(q.x - P[k].x, q.y - P[k].y) < .5) { if (canli) K.discard(canli); canli = null; hat(P[k - 1], P[k]); sfx.turn(); sfx.star(k); sparkle(wp(D[k]), 8); cue('n' + k); yr.scale.y = .34 * (1 - k / (n - 1)) + .02; progress(k / (n - 1)); k++; if (k >= n) done(); } };
  input({ down(x, y) { on = !!nearest(x, y, [I, D[Math.min(k, n - 1)]], 140); if (on) sfx.pick(); mv(x, y); }, move: mv, up() { on = false; if (canli) K.discard(canli); canli = null; to(I.position, P[k - 1].clone().setZ(.8), .25); }, keep: () => on }); await p; stop(); progress(null); on = false; shrink(I); happy(c); sfx.win(); sparkle(wp(B).add(V(0, 0, .8)), 30); await tell('dikis_son'); await dropBoard(B);
}

// ---- HAVAYA GÖRE GİYİN ----
const GIY = {
  semsiye: g => { const m = M.mesh(new THREE.SphereGeometry(.75, 24, 10, 0, 6.2832, 0, 1.35), mat(0x3f9fe0, { roughness: .5, side: THREE.DoubleSide }), [0, -.05, 0], null, g); m.scale.y = .8; cyl(.035, .035, 1.2, M.dark, [0, -.1, 0], null, g); tor(.13, .035, M.dark, [.13, -.7, 0], [0, 0, 3.1416], g, 3.1416); },
  bere: g => { M.mesh(new THREE.SphereGeometry(.55, 26, 14, 0, 6.2832, 0, 1.571), mat(0xe8483a, { roughness: 1 }), [0, -.05, 0], null, g); tor(.52, .13, M.white, [0, -.05, 0], [1.571, 0, 0], g); sph(.18, M.white, [0, .55, 0], null, g); },
  gozluk: g => { for (const s of [-1, 1]) { cyl(.33, .33, .1, mat(0x33323c, { roughness: .1 }), [s * .4, 0, 0], [1.571, 0, 0], g); tor(.33, .06, mat(0xffc21a), [s * .4, 0, .03], null, g); } cap(.04, .12, mat(0xffc21a), [0, .06, .03], [0, 0, 1.571], g); }
};
export async function hava(c) {
  const B = await board(c, 7.4, 5), W = grp(B, [-1.75, .35, .2]), pn = rbox(3.2, 3.6, .1, .3, new THREE.MeshStandardMaterial({ color: 0x9ab4c8, roughness: 1 }), [0, 0, 0], null, W), kd = makeKediba(); kd.position.set(0, -1.7, .75); kd.scale.setScalar(1.45); W.add(kd); every((d, t) => kd.userData.tick(d, t)); pop(kd, .5, 1.45); const gn = grp(W, [-1.05, 1.25, .25]); sph(.38, mat(0xffc21a, { emissive: 0xff9a00, emissiveIntensity: .4 }), [0, 0, 0], [1, 1, .4], gn); for (let i = 0; i < 8; i++) cap(.05, .14, mat(0xff9f1f), [Math.cos(i * .785) * .55, Math.sin(i * .785) * .55, 0], [0, 0, i * .785 - 1.571], gn); topla(gn); const bl = grp(W, [0, 1.45, .25]); for (const [x, y, r] of [[-.7, 0, .32], [-.2, .12, .42], [.35, .08, .38], [.8, -.03, .28]]) sph(r, mat(0xe8eef4, { roughness: 1 }), [x, y, 0], [1, .8, .5], bl); topla(bl);
  let hv = '', damla = []; for (let i = 0; i < 16; i++) { const g = M.mesh(ort('damla', () => new THREE.SphereGeometry(.05, 28, 20)), M.white, [0, 9, .4], null, W); g.castShadow = false; g.userData.s = Math.random(); damla.push(g); } const mv = mat(0x4aa8f0, { roughness: .1 }); every((d, t) => damla.forEach((g, i) => { const k = hv === 'kar', on = hv && hv !== 'gunes'; g.visible = !!on; if (!on) return; const q = (t * (k ? .35 : 1.1) + g.userData.s) % 1; g.material = k ? M.white : mv; g.scale.set(k ? 1.3 : .7, k ? 1.3 : 2.4, .8); g.position.set(-1.4 + (i * .618 % 1) * 2.8 + (k ? Math.sin(t * 2 + i) * .12 : 0), 1.2 - q * 2.8, .5 + (i % 3) * .5); }));
  const D = { yagmur: ['semsiye', 0x9ab4c8], kar: ['bere', 0xc9d9ea], gunes: ['gozluk', 0x9fdcff] }, tak = { semsiye: [.55, 1.75, .5, .8], bere: [0, 1.42, .2, .78], gozluk: [0, 1.1, .72, .62] }, yer = [V(2, 1.35, .5), V(2, -1.1, .5)];
  for (const k of ['yagmur', ...shuffle(['kar', 'gunes'])]) { hv = k; pn.material.color.set(D[k][1]); gn.visible = k === 'gunes'; bl.visible = k !== 'gunes'; await tell('hava_' + k); const d = D[k][0], oth = shuffle(Object.keys(GIY).filter(q => q !== d)), L = shuffle([d, oth[0], ...(c.hard ? [oth[1]] : [])]), o = L.map((q, i) => { const g = grp(B, c.hard ? [2, 1.55 - i * 1.55, .5] : yer[i].toArray()); GIY[q](g); topla(g); g.userData.k = q; pop(g, .5, c.hard ? .85 : 1.15); return g; }); await wait(.4); instruct('ne_giysin'); const g = await choose(o, q => q.userData.k === d, q => { sfx.nope(); yardim(); cue('g2_' + q.userData.k, 'hava_' + k); }, 170); o.filter(q => q !== g).forEach(q => shrink(q)); delete g.userData.baseY; await wait(.45); kd.attach(g); const s0 = g.scale.x, T = tak[d]; anim(.5, q => g.scale.setScalar(s0 + (T[3] - s0) * q)); await arc(g, V(T[0], T[1], T[2]), .5, .4); kd.userData.pose = 'cheer'; sfx.good(); await tell('g_' + d); await wait(.5); kd.userData.pose = null; await shrink(g); }
  happy(c); await tell('hava_son'); await dropBoard(B);
}
