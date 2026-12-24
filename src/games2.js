// Yeni öğretici oyunlar: harfler, hafıza, sayma, yapboz, sıralama, melodi
import * as K from './core.js';
import { THREE, wait, anim, to, pop, shrink, ease, hop, wiggle, emit, sparkle, nearest } from './core.js';
import * as M from './models.js';
import { rbox, cyl, sph, tor, cap, ext, grp, mat, V, COLORS, label } from './models.js';
import { sfx } from './audio.js';
import { tell, cue, instruct, snap } from './ui.js';
import { board, dropBoard, match, stop, praise, nope, shuffle, rnd, wp, shapeOf, gear, POSE } from './games.js';
import { apple } from './finals.js';
const every = f => K.scope.onUpdate(f), input = i => { K.scope.input = i; }, hint = f => { K.scope.hint = f; };
const TC = [COLORS.kirmizi, COLORS.mavi, COLORS.yesil, COLORS.mor, COLORS.turuncu, COLORS.pembe];
const tray = (B, w, h, y) => rbox(w, h, .1, .2, mat(0xe9cfa4), [0, y, .1], null, B);
export function tile(text, col, s = 1) { const g = new THREE.Group(); rbox(s, s, .26, .2 * s, mat(col, { roughness: .35 }), [0, 0, 0], null, g); const l = label(text, { size: text.length > 1 ? 118 : 150 }); l.scale.setScalar(s * .95); l.position.z = .145; g.add(l); return g; }

// ---- HARFLER: kelimeyi kur ----
export async function harf(c, word) {
  const L = [...word], n = L.length, st = 1.32, W = n * st + .7, B = await board(c, W, 4.1), at = i => (i - (n - 1) / 2) * st, slots = [], items = []; tray(B, W - .4, 1.5, -1.05);
  L.forEach((k, i) => { rbox(1.12, 1.12, .08, .2, mat(0xe3c496), [at(i), .85, .12], null, B); const l = label(k, { color: '#a98058', size: 150 }); l.position.set(at(i), .85, .18); B.add(l); slots.push({ key: k, pos: V(at(i), .85, .16) }); });
  let ord = shuffle(L); if (ord.join('') === word) ord = ord.reverse(); ord.forEach((k, i) => { const g = tile(k, TC[i % 6]); g.position.set(at(i), -1.05, .4); g.userData.key = k; B.add(g); items.push(g); pop(g); });
  await wait(.6); instruct('harf'); await match({ parent: B, items, slots, say: k => 'h_' + k.toLowerCase() }); c.veh.userData.setMood(1);
  const row = [...items].sort((a, b) => a.position.x - b.position.x); row.forEach((g, i) => wait(i * .16).then(() => { hop(g, .22, .35); sfx.star(i); })); await tell('kelime_' + word.toLowerCase()); await dropBoard(B);
}

// ---- HAFIZA: eşini bul ----
const PICS = [() => ext(shapeOf('yildiz', .36), .1, .04, M.gold), () => ext(shapeOf('kalp', .33), .1, .04, mat(COLORS.kirmizi, { roughness: .3 })), () => { const g = gear(.36, 9, mat(COLORS.mavi, { roughness: .35 })); return g; }, () => { const g = apple(); g.scale.setScalar(.95); g.children.forEach(o => { o.scale.z *= .45; }); return g; }, () => ext(shapeOf('ucgen', .36), .1, .04, mat(COLORS.mor, { roughness: .3 })), () => { const g = new THREE.Group(); sph(.24, mat(0xffc21a), [0, 0, 0], [1, 1, .4], g); for (let i = 0; i < 8; i++) { const t = i * .785; cap(.04, .1, mat(0xff8b1f), [Math.cos(t) * .38, Math.sin(t) * .38, 0], [0, 0, t - 1.571], g); } return g; }];
const moon = () => { const s = new THREE.Shape(); s.absarc(0, 0, .4, .6, 5.683, false); s.absarc(.12, 0, .309, -.822, .822, true); return ext(s, .1, .04, mat(0xffd84a, { roughness: .4 })); };
const SKY = { gunes: PICS[5], ay: moon, yildiz: PICS[0] };
// ---- GÖKYÜZÜ: güneş, ay, yıldız gölgeleri ----
export async function gok(c) {
  const ks = shuffle(Object.keys(SKY)), B = await board(c, 6.2, 4.3), at = i => (i - 1) * 1.8, slots = [], items = [], dk = mat(0xa98058, { roughness: 1 }); tray(B, 5.8, 1.7, -1.05);
  ks.forEach((k, i) => { const g = grp(B, [at(i), .95, .15]); g.add(SKY[k]()); g.traverse(o => { if (o.isMesh) { o.material = dk; o.castShadow = false; } }); g.scale.set(1.5, 1.5, .2); slots.push({ key: k, pos: V(at(i), .95, .25), r: .9 }); });
  shuffle(ks).forEach((k, i) => { const g = grp(B, [at(i), -1.05, .5]); g.add(SKY[k]()); g.userData.key = k; items.push(g); pop(g, .5, 1.5); });
  await wait(.6); instruct('gok'); await match({ parent: B, items, slots, say: k => 's_' + k }); c.veh.userData.setMood(1); await tell('gok_son'); await dropBoard(B);
}

const AD = ['s_yildiz', 's_kalp', null, null, 's_ucgen', 's_gunes'];
export async function hafiza(c) {
  const n = c.hard ? 4 : 2, C = c.hard ? 4 : 2, R = 2, S = c.hard ? 1.5 : 1.9, B = await board(c, C * S + .6, R * S + .5), z = S * .86, col = mat(c.veh.userData.color, { roughness: .4 });
  const deck = shuffle([...Array(n).keys(), ...Array(n).keys()]).map((k, i) => { const g = grp(B, [(i % C - (C - 1) / 2) * S, ((R - 1) / 2 - Math.floor(i / C)) * S, .38]); rbox(z, z, .1, .14, M.white, [0, 0, -.03], null, g); rbox(z, z, .06, .14, col, [0, 0, .05], null, g); const q = label('?', { size: 140 }); q.position.z = .09; q.scale.setScalar(z * .9); g.add(q); const p = grp(g, [0, 0, -.13], [0, Math.PI, 0]), m = PICS[k](); p.add(m); p.scale.setScalar(z / 1.12); g.userData = { k, up: false, ok: false }; pop(g, .5); return g; });
  const flip = (g, up) => { g.userData.up = up; const a = g.rotation.y, b = up ? Math.PI : 0; return anim(.3, k => { g.rotation.y = a + (b - a) * k; g.position.z = .38 + Math.sin(k * Math.PI) * .5; }); };
  await wait(.55); const intro = tell('hafiza'); deck.forEach(g => flip(g, true)); sfx.whoosh(); await intro; await wait(c.hard ? 1.6 : 1); deck.forEach(g => flip(g, false)); sfx.whoosh(); await wait(.35);
  let first = null, busy = false, left = n; hint(() => { if (busy) return null; const g = first ? deck.find(q => q !== first && q.userData.k === first.userData.k) : deck.find(q => !q.userData.ok); return g && wp(g); });
  await new Promise(res => input({ down: async (x, y) => {
    if (busy) return; const g = nearest(x, y, deck.filter(q => !q.userData.up), 105); if (!g) return; busy = true; sfx.turn(); await flip(g, true); if (AD[g.userData.k]) cue(AD[g.userData.k]); if (!first) { first = g; busy = false; return; } const a = first; first = null;
    if (a.userData.k === g.userData.k) { a.userData.ok = g.userData.ok = true; sfx.good(); for (const q of [a, g]) { sparkle(wp(q).add(V(0, 0, .3)), 10); K.anim(.4, k => q.scale.setScalar(1 + Math.sin(k * Math.PI) * .14)); } left--; cue(...[AD[g.userData.k], 'n' + (n - left)].filter(Boolean)); if (!left) return res(); busy = false; }
    else { K.idle.help = K.time.t + 6; await wait(c.hard ? .75 : 1.5); flip(a, false); await flip(g, false); busy = false; }
  } })); stop(); c.veh.userData.setMood(1); await wait(1.6); await tell('hafiza_son'); await dropBoard(B);
}

// ---- KAÇ TANE: say, doğru rakamı seç ----
export async function kac(c) {
  const B = await board(c, 6.8, 4.2), mk = [() => { const g = apple(); g.scale.setScalar(.9); return g; }, () => ext(shapeOf('yildiz', .32), .12, .04, M.gold), () => gear(.36, 9, mat(COLORS.mavi, { roughness: .35 }))];
  const R = c.hard ? [[7, 0], [3, 2], [4, 3], [5, 4]] : shuffle([[1, 0], [2, 0], [3, 0]]); let seen = 0;
  for (const [ri, [a, b]] of R.entries()) {
    const n = a + b, G = grp(B), T = [], put = (m, cx, w) => { const cols = Math.min(m, w); for (let i = 0; i < m; i++) { const rows = Math.ceil(m / cols), r = Math.floor(i / cols), inRow = r === rows - 1 ? m - r * cols : cols, g = mk[ri % 3](), h = grp(G, [cx + (i % cols - (inRow - 1) / 2) * .92, .95 + ((rows - 1) / 2 - r) * .9, .4]); h.add(g); T.push(h); const s = g.scale.x; pop(g, .45, s); } };
    if (b) { put(a, -1.75, 3); put(b, 1.75, 3); const p = label('+', { color: '#e8283a', size: 170 }); p.position.set(0, .95, .3); G.add(p); } else put(n, 0, 5); tray(G, 5, 1.35, -1.2);
    const opts = new Set([n]); while (opts.size < 3) { const q = c.hard ? n + [-2, -1, 1, 2][rnd(4)] : 1 + rnd(3); if (q > 0 && q < 11) opts.add(q); } const tl = shuffle([...opts]).map((q, i) => { const g = tile(String(q), TC[(i + ri) % 6], 1.08); g.position.set((i - 1) * 1.6, -1.2, .4); g.userData.n = q; if (!c.hard) { const l = g.children[1]; l.position.y = .13; l.scale.multiplyScalar(.78); for (let j = 0; j < q; j++) sph(.08, M.white, [(j - (q - 1) / 2) * .25, -.36, .15], [1, 1, .5], g); } G.add(g); pop(g); return g; });
    await wait(.6); instruct(b && !seen ? (seen = 1, 'kac_topla') : ri ? 'kac2' : 'kac'); hint(() => wp(tl.find(q => q.userData.n === n)));
    let cn = []; const pick = await new Promise(res => input({ down(x, y) { const g = nearest(x, y, tl, 105); if (!g) { const o = nearest(x, y, T, 90); if (o) { if (cn.length === n) cn = []; if (!cn.includes(o)) { cn.push(o); cue('n' + cn.length); } hop(o, .2, .3); sfx.tap(); } return; } if (g.userData.n === n) res(g); else { wiggle(g, .25); if (c.hard) nope('kac_yanlis'); else { nope('kac_yanlis', ...T.map((_, i) => 'n' + (i + 1))); T.forEach((o, i) => wait(2 + i * .8).then(() => { if (o.parent) hop(o, .2, .3); })); } } } })); stop(); sfx.good(); hop(pick, .25); sparkle(wp(pick).add(V(0, 0, .3)), 14);
    for (let i = 0; i < n; i++) { hop(T[i], .22, .3); sfx.star(i); await tell('n' + (i + 1)); await wait(.06); } await wait(.35); if (ri < R.length - 1) { await anim(.25, k => G.scale.setScalar(1 - k * .999)); G.visible = false; }
  } c.veh.userData.setMood(1); await praise(); await dropBoard(B);
}

// ---- YAPBOZ: arkadaşının resmini tamamla ----
export async function yapboz(c) {
  // Küçük resim ana tuvale çizildiği için kare çizilmeden hemen önce alınır
  const url = await new Promise(r => { const off = every(() => { off(); const v = M.makeVehicle(c.veh.userData.id, c.custom); v.rotation.y = POSE(v); v.userData.tick(.01, 0); r(snap(v, [0, .14, 1], 5, 1.72, 512)); v.traverse(o => o.geometry?.dispose()); }); });
  const s = K.scope, img = new Image(); await new Promise(r => { img.onload = img.onerror = r; img.src = url; }); if (K.scope !== s) return new Promise(() => {});
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#9adcf5'); gr.addColorStop(.72, '#e6f7ff'); gr.addColorStop(.73, '#a9db82'); gr.addColorStop(1, '#8cc868'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512); x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(70, 70, 38, 0, 7); x.fill(); x.drawImage(img, 0, 0, 512, 512);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const N = c.hard ? 3 : 2, S = 3.3 / N, B = await board(c, 8.3, 4.2), px = i => -2.1 + (i - (N - 1) / 2) * S, py = j => ((N - 1) / 2 - j) * S, slots = [], items = []; rbox(3.55, 3.55, .1, .14, mat(0xb98a5c), [-2.1, 0, .1], null, B); const gh = M.mesh(new THREE.PlaneGeometry(3.3, 3.3), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: .3, toneMapped: false }), [-2.1, 0, .16], null, B); gh.castShadow = false; rbox(3.75, 3.75, .1, .2, mat(0xe9cfa4), [2.05, 0, .1], null, B);
  const cells = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { cells.push([i, j]); slots.push({ key: i + j * N, pos: V(px(i), py(j), .2), scale: 1 / .88, r: S * .75 }); }
  let ord = shuffle(cells); ord.forEach(([i, j], q) => { const g = grp(B, [2.05 + (q % N - (N - 1) / 2) * S * 1.08, ((N - 1) / 2 - Math.floor(q / N)) * S * 1.08, .4]); rbox(S * .985, S * .985, .14, .06, M.white, [0, 0, 0], null, g); const p = new THREE.PlaneGeometry(S * .95, S * .95), uv = p.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + uv.getX(k)) / N, 1 - (j + 1 - uv.getY(k)) / N); const m = M.mesh(p, new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }), [0, 0, .078], null, g); m.castShadow = false; g.userData.key = i + j * N; items.push(g); pop(g, .5, .88); });
  await wait(.6); instruct('yapboz'); await match({ parent: B, items, slots, snapZ: .05 }); c.veh.userData.setMood(1); sfx.win(); sparkle(B.localToWorld(V(-2.1, 0, .5)), 30); await tell('yapboz_son'); await dropBoard(B);
}

// ---- SIRALA: küçükten büyüğe ----
function wrench(m) { const g = new THREE.Group(); cap(.13, 1, m, [0, -.1, 0], null, g).scale.z = .6; tor(.24, .11, m, [0, .74, 0], [0, 0, 2.35], g, 4.7).scale.z = .7; tor(.17, .09, m, [0, -.78, 0], null, g).scale.z = .7; return g; }
export async function sirala(c) {
  const n = c.hard ? 5 : 3, sz = c.hard ? [.4, .52, .66, .8, .96] : [.45, .68, .95], st = 1.3, W = Math.max(5.4, n * st + .7), B = await board(c, W, 4.8), at = i => (i - (n - 1) / 2) * st * (n === 3 ? 1.15 : 1), slots = [], items = []; tray(B, W - .4, 2.1, -1.2);
  sz.forEach((s, i) => { const g = wrench(mat(0xc09468, { roughness: 1 })); g.scale.set(s * 1.1, s * 1.1, .12); g.position.set(at(i), .15 + s * .95, .13); B.add(g); slots.push({ key: i, pos: V(at(i), .15 + s * .95, .14), r: .85 }); });
  let ord = shuffle(sz.map((_, i) => i)); if (ord.every((q, i) => q === i)) ord.reverse(); ord.forEach((k, i) => { const g = wrench(mat(TC[k], { roughness: .3, metalness: .15 })); g.position.set(at(i), -1.2, .4); g.userData.key = k; B.add(g); items.push(g); pop(g, .5, sz[k]); });
  await wait(.6); instruct('sirala'); await match({ parent: B, items, slots, say: n === 3 ? k => 'b_' + ['kucuk', 'orta', 'buyuk'][k] : null }); for (const [i, g] of [...items].sort((a, b) => a.userData.key - b.userData.key).entries()) { hop(g, .2, .3); sfx.star(i * 2); await wait(.18); } c.veh.userData.setMood(1); await tell('sirala_son'); await dropBoard(B);
}

// ---- MELODİ: izle, dinle, tekrarla ----
export async function melodi(c) {
  const B = await board(c, 5.6, 4.6), ks = ['kirmizi', 'sari', 'yesil', 'mavi'], P = ks.map((k, i) => { const g = grp(B, [(i % 2 ? 1 : -1) * 1.15, i < 2 ? 1 : -1, .2]); const m = new THREE.MeshStandardMaterial({ color: COLORS[k], emissive: COLORS[k], emissiveIntensity: .12, roughness: .3 }); cyl(.98, 1.02, .14, M.white, [0, 0, 0], [1.571, 0, 0], g, 44); const t = cyl(.8, .86, .3, m, [0, 0, .16], [1.571, 0, 0], g, 44); g.userData = { m, t }; pop(g); return g; });
  const lens = c.hard ? [3, 4, 5] : [1, 2, 2]; let seq = [], i = 0, ok = false; const flash = async (q, d = .38) => { const u = P[q].userData; sfx.star(q * 2); await anim(d, k => { const s = Math.sin(k * Math.PI); u.m.emissiveIntensity = .12 + s * 1.3; u.t.position.z = .16 - s * .1; P[q].scale.setScalar(1 + s * .07); }, ease.lin); };
  const play = async () => { ok = false; await wait(.35); for (const q of seq) { if (!c.hard) cue('c_' + ks[q]); await flash(q, c.hard ? .38 : .8); await wait(c.hard ? .12 : .4); } i = 0; ok = true; K.idle.t = 0; }; await wait(.5); await tell('melodi'); hint(() => ok ? wp(P[seq[i]]).add(V(0, 0, .3)) : null);
  let done, pt = -9; const press = async (x, y) => { if (!ok) return; const g = nearest(x, y, P, 140); if (!g) return; const q = P.indexOf(g); if (i && q === seq[i - 1] && K.time.t - pt < .6) return; if (q !== seq[i]) { ok = false; flash(q, .25); wiggle(g, .1); nope('melodi_yanlis'); await wait(1.5); return play(); } i++; if (!c.hard) cue('c_' + ks[q]); pt = K.time.t; const end = i >= seq.length; if (end) ok = false; flash(q, .26); if (end) done(); };
  for (const [li, n] of lens.entries()) { if (li && lens[li - 1] === n) seq = []; while (seq.length < n) { const q = rnd(4); if (q !== seq[seq.length - 1]) seq.push(q); } const p = new Promise(r => done = r); input({ down: press }); await play(); await p; await wait(c.hard ? .45 : .9); sfx.good(); emit('ball', wp(B).add(V(0, 0, .6)), 14); await wait(.4); }
  stop(); c.veh.userData.setMood(1); for (const q of [0, 1, 2, 3, 2, 3]) await flash(q, .16); await tell('melodi_son'); await dropBoard(B);
}
