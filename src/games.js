// Tamir oyunları: her biri tek bir beceri öğretir, kaybetmek yoktur
import * as K from './core.js';
import { THREE, shot, wait, anim, to, pop, shrink, ease, hop, arc, wiggle, emit, sparkle, foam, hit, nearest, onPlane, toScreen } from './core.js';
import * as M from './models.js';
import { rbox, cyl, sph, tor, cap, tube, ext, grp, mat, V, COLORS, label } from './models.js';
import { sfx } from './audio.js';
import { tell, cue, instruct, progress, shelf, hideShelf } from './ui.js';
export const rnd = n => Math.floor(Math.random() * n);
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const praise = () => tell('aferin' + (1 + rnd(4)));
export const wp = o => o.getWorldPosition(new THREE.Vector3());
const root = () => K.scope.root, every = f => K.scope.onUpdate(f), input = i => { K.scope.input = i; }, hint = f => { K.scope.hint = f; };
export const stop = () => { input(null); hint(null); };
let nopeAt = 0; export const nope = (...ids) => { K.idle.help = K.time.t + 6; sfx.nope(); if (K.time.t - nopeAt > 3) { nopeAt = K.time.t; cue(...(ids.length ? ids : ['olmadi' + (1 + rnd(2))])); } };

// ---- Çizim yükü yardımcıları ----
// [parça, matris] listesini tek sıralı geometriye yazar; ara kopya çıkarmaz
function kaynat(l, uv) {
  let n = 0, m = 0; for (const [{ geometry: g }] of l) { const c = g.attributes.position.count; n += c; m += g.index ? g.index.count : c; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = uv && new Float32Array(n * 2), I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m), nm = new THREE.Matrix3(); let a = 0, b = 0;
  for (const [{ geometry: g }, w] of l) {
    const p = g.attributes.position.array, q = g.attributes.normal.array, x = g.index?.array, c = p.length / 3, r = x ? x.length : c, e = w.elements, h = nm.getNormalMatrix(w).elements;
    for (let i = 0, j = a * 3; i < p.length; i += 3, j += 3) {
      const X = p[i], Y = p[i + 1], Z = p[i + 2]; P[j] = e[0] * X + e[4] * Y + e[8] * Z + e[12]; P[j + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13]; P[j + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14];
      const A = q[i], B = q[i + 1], C = q[i + 2], u = h[0] * A + h[3] * B + h[6] * C, v = h[1] * A + h[4] * B + h[7] * C, y = h[2] * A + h[5] * B + h[8] * C, z = 1 / (Math.sqrt(u * u + v * v + y * y) || 1); N[j] = u * z; N[j + 1] = v * z; N[j + 2] = y * z;
    }
    if (U) U.set(g.attributes.uv.array, a * 2); for (let i = 0; i < r; i++) I[b + i] = a + (x ? x[i] : i); a += c; b += r;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return g.setIndex(new THREE.BufferAttribute(I, 1));
}
// Grubun durağan parçalarını malzeme başına tek çizime indirir. Kendi canlanan alt parçalar (göz, ağız, `ayri` işaretliler), saydamlar ve yazılar yerinde kalır.
// `hepsi`: gözü ağzı bu sahnede hiç oynamayan dostlar için onlar da birleşir.
export function topla(g, hepsi) {
  const by = new Map(), gez = (o, m) => { for (const q of o.children) { const u = q.userData; if (u.ayri || (!hepsi && (u.set || u.upd || u.tick)) || !q.visible) continue; q.updateMatrix(); const w = m.clone().multiply(q.matrix), a = q.material; if (q.isMesh && !q.isInstancedMesh && !a.transparent) { const k = a.uuid + q.castShadow + q.receiveShadow; (by.get(k) || by.set(k, []).get(k)).push([q, w]); } gez(q, w); } };
  gez(g, new THREE.Matrix4()); for (const l of by.values()) {
    if (l.length < 2) continue; const q = l[0][0], o = new THREE.Mesh(kaynat(l, !!q.material.map), q.material);
    o.castShadow = q.castShadow; o.receiveShadow = q.receiveShadow; for (const [p] of l) { for (const c of [...p.children]) p.parent.attach(c); p.removeFromParent(); } g.add(o);
  } return g;
}
// Aynı hızla kayan eş aralıklı parçalar (yol çizgisi, bordür) tek model olur, bir aralık dolunca başa sarar
export function kayan(parent, parcalar, eksen, yon, aralik) { const g = grp(null); g.add(...parcalar); topla(g); parent.add(g); let o = 0; return d => { o = (o + d) % aralik; g.position[eksen] = o * yon; }; }
export const yolCizgisi = p => kayan(p, Array.from({ length: 15 }, (_, i) => { const d = rbox(1.5, .03, .18, .01, M.white, [-20 + i * 3, .03, 0]); d.castShadow = false; return d; }), 'x', -1, 3);
// Oyun boyunca tekrar tekrar doğan parçaların geometrisi bir kez kurulur ve ekran kartında kalır
const ORT = new Map(); export const ort = (k, f) => { let g = ORT.get(k); if (!g) { g = f(); g.userData.ortak = true; ORT.set(k, g); } return g; };
export const kutu = (w, h, d, r, m, p, g) => M.mesh(ort([w, h, d, r].join(), () => rbox(w, h, d, r, m).geometry), m, p, null, g);
// Her karede değişen boru: tampon yeniden ayrılmaz, köşeler yerinde güncellenir
export function yenile(o, g) { const a = o.geometry.attributes, b = g.attributes; if (a.position?.count !== b.position.count) { o.geometry.dispose(); o.geometry = g; return; } for (const k of ['position', 'normal']) { a[k].copyArray(b[k].array); a[k].needsUpdate = true; } o.geometry.boundingSphere = null; }
// İpucu her karede sorulur; pahalı aramayı saniyede birkaç kez yapmak yeter
export const seyrek = f => { let t = -1, v; return () => { if (K.time.t - t > .15) { t = K.time.t; v = f(); } return v; }; };
// Açık havada sis bütün gölgelendiricileri değiştirir: bölüm başında arka planda derlenir ki macera açılırken beklemesin
let sisli; function sisIsit(v) {
  if (sisli) return; sisli = 1; const g = grp(null), b = o => M.mesh(ort('nokta', () => new THREE.BoxGeometry(.01, .01, .01)), new THREE.MeshBasicMaterial(o), [0, 0, 0], null, g); b({ color: 0xffffff }); b({ color: 0xffffff, toneMapped: false }); const l = label(''); g.add(l, M.skyDome()); cyl(1, 1, 1, new THREE.MeshPhysicalMaterial({ clearcoat: 1 }), [0, 0, 0], null, g); cyl(1, 1, 1, M.glass, [0, 0, 0], null, g); for (const m of [M.white, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide })]) cyl(1, 1, 1, m, [0, 0, 0], null, g);
  const f = K.scene.fog; K.scene.fog = new THREE.Fog(0xffffff, 1, 2); for (const o of [g, v, ...K.scene.children.filter(q => q.isInstancedMesh)]) K.renderer.compile(o, K.camera, K.scene); K.scene.fog = f;
}
const turn = (v, a) => K.rot(v, 'y', a, .8);
const STAND = new Set(['camasir', 'bulasik', 'robot', 'roket', 'fon', 'top', 'pota', 'dis']); // yolda gitmeyen, ayakta duran arkadaşlar
export const isApp = v => STAND.has(v.userData.id);
export const POSE = v => v.userData.id === 'fon' ? -.22 : isApp(v) ? -1.2 : -.62;
export const viewAll = (v, d) => (d === 0 && sisIsit(v), isApp(v)) ? shot([0, 1.75, 0], [.05, .1, 1], 5.4, 4.1, d) : shot([0, 1.72, 0], [.05, .16, 1], 6.3, 4.2, d);

// ---- YIKA ----
export const mudMat = mat(0x6b4326, { roughness: .95 });
export function addMud(v, n) {
  v.updateMatrixWorld(true); K.camera.updateMatrixWorld(); const out = [], c = toScreen(wp(v).add(V(0, 1.4, 0))), sx = innerWidth * .36, sy = innerHeight * .3;
  for (let i = 0; i < 700 && out.length < n; i++) {
    const h = hit(c.x + (Math.random() - .5) * 2 * sx, c.y + (Math.random() - .5) * 2 * sy, [v.userData.holder]); if (!h || h.object.material.transparent || (h.object.parent.parent?.userData?.ball && Math.random() < .8)) continue;
    if (out.some(m => wp(m).distanceTo(h.point) < .52)) continue;
    const g = new THREE.Group(), r = .2 + Math.random() * .1; for (let k = 0; k < 9; k++) { const t = k * .785 + Math.random() * .5, q = r * (.75 + Math.random() * .45); const z = k ? r * (.3 + Math.random() * .3) : r; M.mesh(ort('kure', () => new THREE.SphereGeometry(1, 28, 20)), mudMat, k ? [Math.cos(t) * q, Math.sin(t) * q, 0] : [0, 0, 0], null, g).scale.set(z, z, z * .22); } topla(g);
    g.quaternion.setFromUnitVectors(V(0, 0, 1), h.face.normal.clone().transformDirection(h.object.matrixWorld)); g.position.copy(h.point); root().add(g); v.userData.holder.attach(g); g.userData.hp = 1; g.userData.s = g.scale.x; out.push(g);
  } return out;
}
export async function yika(c) {
  const v = c.veh; await Promise.all([viewAll(v), turn(v, POSE(v))]); const muds = c.muds?.length ? c.muds : addMud(v, c.hard ? 20 : 13), n = muds.length; let left = [...muds];
  const sp = grp(root()); rbox(.7, .42, .36, .13, mat(0xffd23f, { roughness: .9 }), [0, 0, 0], null, sp); rbox(.7, .42, .13, .06, mat(0x35b84b, { roughness: 1 }), [0, 0, -.2], null, sp); sp.position.set(2.4, .7, 2.6); pop(sp);
  instruct('yika'); progress(0); hint(() => { if (!left[0]) return null; const a = wp(left[0]), s = wp(sp), uz = s.distanceTo(a) > 1.2; return { from: uz ? s : a.clone().add(V(-.7, 0, 0)), to: uz ? a : a.clone().add(V(.7, 0, 0)) }; }); let lx = 0, ly = 0;
  await new Promise(res => {
    const mv = (x, y) => {
      const h = hit(x, y, [v.userData.holder]), p = h ? h.point.clone().addScaledVector(K.camera.getWorldDirection(V(0, 0, 0)), -.35) : onPlane(x, y, V(0, 1.6, 1.9)); if (p) sp.position.copy(p); sp.rotation.z = Math.sin(K.time.t * 20) * .2; const d = Math.hypot(x - lx, y - ly); lx = x; ly = y; const R = Math.max(62, Math.min(innerWidth, innerHeight) * .095); let any = 0;
      for (const m of [...left]) { const s = toScreen(wp(m)); if (Math.hypot(s.x - x, s.y - y) < R) { any = 1; m.userData.hp -= Math.min(d, 40) / 170 + .012; m.scale.setScalar(m.userData.s * (.35 + .65 * Math.max(0, m.userData.hp))); if (m.userData.hp <= 0) { left.splice(left.indexOf(m), 1); m.visible = false; K.discard(m); sparkle(wp(m), 9); sfx.star((n - left.length) % 8); progress((n - left.length) / n); if (!left.length) res(); } } }
      if (h) { foam(h.point.addScaledVector(K.camera.getWorldDirection(V(0, 0, 0)), -.3), any ? 2 : 1); sfx.scrub(); }
    }; input({ down: (x, y) => { lx = x; ly = y; mv(x, y); }, move: mv });
  });
  stop(); shrink(sp); c.muds = null; const off = every(() => { for (let i = 0; i < 4; i++) emit('ball', V((Math.random() - .5) * 4, 4.6, 1 + Math.random()), 1, { dir: V(0, -1, 0), speed: 6, size: .05, life: .7, colors: [0x9fe0ff, 0xd8f4ff] }); sfx.water(); }); v.userData.setMood(1); await wait(1.3); off(); sparkle(V(0, 2, 1.5), 26); progress(null); await tell('yika_son');
}

// ---- Matkap ----
function drillModel() { const g = grp(root()), y = mat(0xffb21c, { roughness: .4 }); const b = grp(g, [0, 0, .85]); cap(.21, .5, y, [0, 0, 0], [1.571, 0, 0], b); rbox(.24, .62, .28, .1, M.dark, [0, -.42, .14], [.15, 0, 0], b); rbox(.36, .2, .46, .08, M.red, [0, -.76, .18], null, b); cyl(.1, .17, .22, M.dark, [0, 0, -.52], [-1.571, 0, 0], b); const bit = cyl(.035, .06, .36, M.chrome, [0, 0, -.72], [-1.571, 0, 0], b); bit.userData.ayri = 1; topla(b); g.userData.bit = bit; g.visible = false; g.rotation.set(.12, .3, 0); return g; }
function boltModel(r, num) { const g = new THREE.Group(); cyl(r * .5, r * .5, .5, M.steel, [0, 0, -.2], [1.571, 0, 0], g); cyl(r, r, .2, M.gold, [0, 0, .06], [1.571, 0, 0], g, 6); cyl(r * .72, r * .8, .06, M.gold, [0, 0, .18], [1.571, 0, 0], g); if (num) { const l = label(num, { color: '#5a2d0c', size: 160 }); l.scale.setScalar(r * 1.5); l.position.z = .225; g.add(l); } return g; }
export async function vida(c, o = {}) {
  const v = c.veh, order = o.order; let panel, bolts = [], n = order ? (c.hard ? 8 : 3) : 5, depth = .32, done = 0;
  if (!order) {
    await turn(v, 0); const w = v.userData.wheels[0], p = w.getWorldPosition(V(0, 0, 0)), r = w.userData.r; await shot([p.x, p.y + .15, p.z], [.12, .1, 1], r * 3.6, r * 2.9);
    for (let i = 0; i < n; i++) { const t = Math.PI / 2 - i / n * 6.283, b = boltModel(r * .16); b.position.set(p.x + Math.cos(t) * r * .42, p.y + Math.sin(t) * r * .42, p.z + w.userData.w / 2 + .3); root().add(b); bolts.push(b); pop(b); } depth = .28;
  } else { const B = panel = await board(c, 6, 3.9); const xy = n === 3 ? [[-1.9, .2], [0, .2], [1.9, .2]] : [[-2.2, 1.05], [-.72, .75], [.72, 1.05], [2.2, .75], [-2.2, -.75], [-.72, -1.05], [.72, -.75], [2.2, -1.05]]; const nums = shuffle(xy.map((_, i) => i + 1)); xy.forEach(([x, y], i) => { const b = boltModel(.38, String(nums[i])); b.userData.n = nums[i]; b.position.set(x, y, .55); B.add(b); bolts.push(b); pop(b); cyl(.44, .44, .05, M.dark, [x, y, .14], [1.571, 0, 0], B); if (n === 3) for (let k = 0; k < nums[i]; k++) sph(.13, M.red, [x + (k - (nums[i] - 1) / 2) * .36, y - .85, .16], [1, 1, .5], B); }); bolts.sort((a, b) => a.userData.n - b.userData.n); }
  const D = drillModel(); let busy = 0; instruct(order ? (c.hard ? 'vida_sira' : 'vida_sira3') : 'vida_say'); every((dt, t) => bolts.forEach((b, i) => { if (!b.userData.ok) b.rotation.x = Math.sin(t * 5 + i) * .07; })); const next = () => bolts.find(b => !b.userData.ok); hint(() => next() && wp(next()).add(V(0, 0, .2)));
  await new Promise(res => input({ down: async (x, y) => {
    if (busy) return; const b = nearest(x, y, bolts.filter(q => !q.userData.ok), 100); if (!b) return;
    if (order && b.userData.n !== done + 1) { wiggle(b, .3); nope('n' + b.userData.n, c.hard ? 'sira_yanlis' : 'sira_yanlis3'); return; }
    busy = 1; b.userData.ok = 1; const p = wp(b); D.visible = true; D.scale.setScalar(order ? .8 : .6); D.position.copy(p).add(V(.1, 0, .5)); await to(D.position, p.clone().add(V(0, 0, .16)), .12, ease.out); sfx.drill(); cue('n' + ++done); const z = b.position.z; b.rotation.x = 0;
    await anim(.5, k => { b.position.z = z - depth * k; b.rotation.z = -k * 12.566; D.position.z = p.z + .16 - depth * k; D.userData.bit.rotation.y = k * 30; D.position.x = p.x + Math.sin(k * 60) * .008; }, ease.lin); sparkle(p, 10); D.visible = false; busy = 0; if (done === n) res();
  } })); stop(); await wait(.7); if (!order) for (const b of bolts) shrink(b); v.userData.setMood(1); await (order ? praise() : tell('vida_son')); if (panel) await dropBoard(panel);
}

// ---- POMPA ----
export async function pompa(c) {
  const v = c.veh; await turn(v, 0); const w = v.userData.wheels[0], r = w.userData.r, p = wp(w), S = r / .66; w.userData.flat(1);
  await shot([p.x + r * .95, r * 1.95, p.z], [0, .1, 1], r * 6.4, r * 4.5); const P = grp(root(), [p.x + r * 2.2, .12, p.z + .3]); P.scale.setScalar(S);
  rbox(.8, .12, .5, .05, M.dark, [0, .08, 0], null, P); cyl(.17, .2, .85, mat(0x35b84b, { roughness: .35 }), [0, .52, 0], null, P); const h = grp(P, [0, .8, 0]); cyl(.045, .045, .7, M.chrome, [0, .2, 0], null, h); cap(.085, .6, M.red, [0, .58, 0], [0, 0, 1.571], h);
  const hose = tube([[p.x + r * 2, .34 * S, p.z + .4], [p.x + r * 1.7, .24, p.z + .8], [p.x + r * .9, .24, p.z + .85], [p.x + r * .3, r * .55, p.z + w.userData.w * .55]], .045 * S, M.dark, root());
  const G = grp(root(), [p.x + r * 2.2, r * 3.05, p.z]); G.scale.setScalar(S); cyl(.52, .52, .14, M.white, [0, 0, 0], [1.571, 0, 0], G, 40); tor(.52, .06, M.gold, [0, 0, .05], null, G); for (const [a, b, col] of [[3.5, 2.2, 0xe8283a], [2.2, 1.0, 0xffc21a], [1.0, -.35, 0x35b84b]]) mesh2(new THREE.RingGeometry(.3, .44, 24, 1, b, a - b), col, G); const nd = grp(G, [0, 0, .12], [0, 0, 1.9]); mesh2(new THREE.ConeGeometry(.045, .38, 10), 0x33323c, nd, [0, .18, 0]); sph(.07, M.dark, [0, 0, .1], null, G); pop(P, .5, S); pop(G, .5, S);
  const n = c.hard ? 10 : 6; let k = 0, cur = 0, busy = 0; every(dt => { cur += (k / n - cur) * Math.min(1, dt * 8); w.userData.flat(1 - cur); nd.rotation.z = 1.9 - cur * 3.1; }); instruct('pompa'); hint(() => wp(h).add(V(0, .6 * S, 0)));
  await new Promise(res => input({ down: async (x, y) => { if (busy || k >= n) return; const s = toScreen(wp(h)); if (Math.hypot(s.x - x, s.y - y) > Math.min(innerWidth, innerHeight) * .42) return; busy = 1; k++; cue('n' + k); sfx.pump(k / n); await anim(.12, q => h.position.y = .8 - .34 * q); emit('ball', wp(w).add(V(r * .3, 0, .5)), 3, { colors: [0xffffff], size: .04, speed: 1, life: .4 }); await anim(.16, q => h.position.y = .46 + .34 * q, ease.out); busy = 0; if (k >= n) res(); } }));
  stop(); await wait(.5); sfx.good(); sparkle(p.clone().add(V(0, 0, .6)), 24); v.userData.kick(2.4, .5); v.userData.setMood(1); await tell('pompa_son'); hose.visible = false; shrink(G); await shrink(P);
}
const mesh2 = (g, c, p, at = [0, 0, .08]) => M.mesh(g, mat(c), at, null, p);

// ---- Tamir panosu ----
export async function board(c, w, h, far) {
  const v = c.veh, B = grp(root(), [0, h / 2 + .55, 4.4]), col = v ? v.userData.color : 0x19bfc4; v && turn(v, POSE(v));
  rbox(w + .5, h + .5, .3, .32, mat(col, { roughness: .35 }), [0, 0, -.16], null, B); rbox(w, h, .2, .24, mat(0xfff1d6, { roughness: .7 }), [0, 0, .02], null, B); for (const x of [-1, 1]) for (const y of [-1, 1]) sph(.09, M.gold, [x * (w / 2 + .1), y * (h / 2 + .1), .02], [1, 1, .6], B);
  for (const x of [-1, 1]) rbox(.24, B.position.y, .24, .1, M.dark, [x * w * .38, -B.position.y / 2 - h * .25, -.3], null, B); topla(B); const y = B.position.y; B.position.y = -h; sfx.whoosh(); await Promise.all([shot([0, y + .12, 4.4], [0, .06, 1], w + 1, h + .75, .9), to(B.position, [0, y, 4.4], .9, ease.back)]); return B;
}
export const dropBoard = async B => { await to(B.position, [0, -5, 4.4], .5, ease.in); B.visible = false; };

// ---- Sürükle-eşleştir motoru ----
// slots: {key, pos(yerel), z?}; items: Object3D, userData.key
export async function match(o) {
  const { parent, items, slots, say: nm, miss, onPlace, single, snapZ = .2, lift = .7, R = 1 } = o; let sel = null, moved = 0, sx = 0, sy = 0, left = items.length; const yan = it => { const f = miss || nm; return f ? [f(it.userData.key, it), ...(miss ? [] : ['olmadi2'])].flat() : []; }; const off = V(0, .28, 0);
  for (const it of items) { it.userData.home = it.position.clone(); it.userData.hs = it.scale.x; it.userData.free = true; }
  const free = () => items.filter(i => i.userData.free), sw = s => parent.localToWorld(s.pos.clone()), opens = k => slots.filter(s => (s.cap ?? 1) > (s.used || 0) && (k === undefined || s.key === k));
  hint(() => { const a = free().find(i => opens(i.userData.key).length) || free()[0]; const s = a && opens(a.userData.key)[0]; return s ? { from: wp(a), to: sw(s) } : null; });
  await new Promise(res => {
    const place = async (it, s) => { it.userData.free = false; s.used = (s.used || 0) + 1; left--; const last = single || !left; if (last) stop(); sfx.drop(); const at = s.pos.clone().add(s.jit ? V((Math.random() - .5) * .5, (s.used - 1) * .1, .3 - (s.used - 1) * .18) : V(0, 0, snapZ)); const sc = it.scale.x; await Promise.all([to(it.position, at, .18, ease.out), anim(.35, k => it.scale.setScalar(sc + (it.userData.hs * (s.scale || 1) - sc) * k), ease.back)]); sparkle(wp(it).add(V(0, 0, .2)), 12); sfx.good(); if (nm) cue(nm(it.userData.key, it, true)); onPlace?.(it, s); if (last) { await wait(nm && !single ? .95 : .55); res(it); } };
    const back = it => { to(it.position, it.userData.home, .35, ease.back); const a = it.scale.x; anim(.3, k => it.scale.setScalar(a + (it.userData.hs - a) * k)); };
    input({
      down(x, y) { sel = nearest(x, y, free(), 105); if (!sel) return; moved = 0; sx = x; sy = y; sfx.pick(); sel.scale.setScalar(sel.userData.hs * 1.14); },
      move(x, y) { if (!sel) return; moved = Math.max(moved, Math.hypot(x - sx, y - sy)); if (moved < 9) return; const pl = parent.localToWorld(V(0, 0, sel.userData.home.z + lift)), p = onPlane(x, y, pl, V(0, 0, 1)); if (p) sel.position.copy(parent.worldToLocal(p).add(off)); },
      cancel() { if (sel) back(sel); sel = null; },
      up(x, y) {
        const it = sel; sel = null; if (!it) return; if (!opens().length) return back(it); const TAP = Math.max(28, Math.min(innerWidth, innerHeight) * .07);
        if (moved < TAP) { if (single) { const s = opens()[0]; if (s.key === it.userData.key) return void place(it, s); back(it); wiggle(it); return nope(...yan(it)); } back(it); it.userData.baseY = it.userData.home.y; hop(it, .15, .3); if (nm) cue(nm(it.userData.key, it)); return; }
        const a = toScreen(wp(it)); let best = null, bd = 1e9; for (const s of opens()) { const q = toScreen(sw(s)), d = Math.min(Math.hypot(q.x - a.x, q.y - a.y), Math.hypot(q.x - x, q.y - y)); if (d < bd) { bd = d; best = s; } }
        const e0 = toScreen(sw(best)), e1 = toScreen(parent.localToWorld(best.pos.clone().add(V(best.r || R, 0, 0)))), lim = Math.abs(e1.x - e0.x);
        if (bd < lim && best.key === it.userData.key) place(it, best); else { back(it); if (bd < lim) nope(...yan(it)); else K.idle.help = K.time.t + 6; }
      }
    });
  });
}

// ---- ŞEKİLLER ----
export function shapeOf(k, r) { const s = new THREE.Shape(); if (k === 'daire') s.absarc(0, 0, r, 0, Math.PI * 2); else if (k === 'yildiz') { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * .55 : r * 1.15; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); } else if (k === 'kalp') { s.moveTo(0, -r); s.bezierCurveTo(-r * 1.9, r * .3, -r * .8, r * 1.5, 0, r * .55); s.bezierCurveTo(r * .8, r * 1.5, r * 1.9, r * .3, 0, -r); } else { const [n, a0, q] = { kare: [4, Math.PI / 4, 1.2], ucgen: [3, Math.PI / 2, 1.2], altigen: [6, 0, 1.05] }[k], pts = []; for (let i = 0; i < n; i++) pts.push([Math.cos(a0 + i * 6.2832 / n) * r * q, Math.sin(a0 + i * 6.2832 / n) * r * q - (k === 'ucgen' ? r * .15 : 0)]); return M.prof(pts, r * .16); } return s; }
export async function sekil(c) {
  const ks = shuffle(['daire', 'kare', 'ucgen', 'yildiz', 'kalp', ...(c.hard ? ['altigen'] : [])]).slice(0, c.hard ? 6 : 4), cs = [0xe8283a, 0x1f7ff0, 0xffc21a, 0x35b84b, 0xff6fae, 0x8a4be0], n = ks.length, W = n === 6 ? 7.6 : 6, st = W / n, r = n === 6 ? .42 : .52, B = await board(c, W, 4), items = [], slots = [], at = i => (i - (n - 1) / 2) * st;
  ks.forEach((k, i) => { ext(shapeOf(k, r * 1.1), .02, .03, mat(0x8a6a52, { roughness: .9 }), [at(i), .85, .12], null, B); slots.push({ key: k, pos: V(at(i), .85, .12) }); }); rbox(W - .4, 1.5, .1, .2, mat(0xe9cfa4), [0, -1.05, .1], null, B);
  shuffle(ks).forEach((k, i) => { const g = grp(B, [at(i), -1.05, .35]); ext(shapeOf(k, r), .2, .07, mat(cs[ks.indexOf(k)], { roughness: .3 }), [0, 0, 0], null, g); g.userData.key = k; items.push(g); pop(g); });
  await wait(.6); instruct('sekil'); await match({ parent: B, items, slots, say: k => 's_' + k }); c.veh.userData.setMood(1); await praise(); await dropBoard(B);
}

// ---- DİŞLİLER ----
export function gear(r, n, m) { const s = new THREE.Shape(), a = 6.2832 / n; for (let i = 0; i < n; i++) for (const [q, t] of [[r * .97 - .1, -.5], [r * .97 - .1, -.27], [r + .06, -.15], [r + .06, .15], [r * .97 - .1, .27]]) { const x = Math.cos((i + t) * a) * q, y = Math.sin((i + t) * a) * q; i || t > -.5 ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, .13, 0, 6.3, true); s.holes.push(h); const g = new THREE.Group(); ext(s, .16, .035, m, [0, 0, 0], null, g); tor(r * .5, .04, M.white, [0, 0, .12], null, g); return g; }
export async function disli(c) {
  const B = await board(c, 6.4, 4.4), spec = [['buyuk', 1.02, 17, COLORS.turuncu], ['orta', .72, 12, COLORS.mavi], ['kucuk', .42, 7, COLORS.pembe]], slots = [], items = [], xs = [-1.45, .28, 1.38], ys = [.75, .85, .5]; let X = 0;
  // Dişler birbirine değecek uzaklıkta yerleştir
  const pos = [V(-1.55, .85, .14)]; pos.push(V(pos[0].x + 1.74, .85, .14), V(pos[0].x + 1.74 + 1.1, 1.18, .14));
  spec.forEach(([k, r], i) => { cyl(r + .05, r + .05, .03, mat(0xe3c496), [pos[i].x, pos[i].y, .12], [1.571, 0, 0], B, 40); tor(r + .05, .025, mat(0xa98058), [pos[i].x, pos[i].y, .14], null, B); cyl(.11, .11, .5, M.steel, [pos[i].x, pos[i].y, .3], [1.571, 0, 0], B); slots.push({ key: k, pos: pos[i], r: Math.max(.7, r) }); });
  const hx = [[1, 2, 0], [2, 0, 1], [1, 0, 2]][rnd(3)], ord = hx.map(i => spec[i]), tot = ord.reduce((s, q) => s + q[1] * 2 + .3, -.3); X = -tot / 2; for (const [k, r, n, col] of ord) { const g = gear(r, n, mat(col, { roughness: .35 })); g.position.set(X + r, -1.3 + (r > .9 ? .14 : 0), .45); g.scale.setScalar(.82); X += r * 2 + .3; g.userData.key = k; g.userData.n = n; const q = Math.atan2(.33, 1.1); g.rotation.z = k === 'orta' ? Math.PI / 12 : k === 'kucuk' ? q + Math.PI + Math.PI / 7 + 12 / 7 * (q - Math.PI / 12) : 0; B.add(g); items.push(g); pop(g, .5, .82); }
  await wait(.55); instruct('disli'); await match({ parent: B, items, slots: slots.map(s => ({ ...s, scale: 1 / .82 })), say: k => 'b_' + k, snapZ: .25 });
  every((dt, t) => { for (const g of items) g.rotation.z += dt * 22 / g.userData.n * (g.userData.key === 'orta' ? -1 : 1); }); sfx.clank(); c.veh.userData.setMood(1); emit('ball', V(0, 3, 5), 20); await tell('disli_son'); await wait(.4); await dropBoard(B);
}

// ---- BORULAR ----
export async function boru(c) {
  const kolay = !c.hard, R = c.hard ? 3 : 2, C = 4, B = await board(c, 6.9, R * 1.25 + .5), S = 1.22, px = i => (i - 1.5) * S, py = j => ((R - 1) / 2 - j) * S, cells = [], dry = mat(0xc4ccd6, { roughness: .3, metalness: .25 }), wet = mat(0x25a4ff, { roughness: .15, emissive: 0x1684ff, emissiveIntensity: .45 }), path = [];
  let row = rnd(R), inR = row, outR; for (let i = 0; i < C; i++) { const tgt = i === 1 || i === 2 ? rnd(R) : row; const go = c.hard ? tgt : i === 2 ? 1 - row : row; let r = row; const seq = [r]; while (r !== go) { r += Math.sign(go - r); seq.push(r); } seq.forEach((q, k) => { let m = 0; if (k === 0) m |= 8; else m |= seq[k - 1] < q ? 1 : 4; if (k === seq.length - 1) m |= 2; else m |= seq[k + 1] > q ? 4 : 1; path.push([i, q, m]); }); row = go; } outR = row;
  const rotM = m => ((m << 1) | (m >> 3)) & 15, tp = (m, r) => { const g = grp(null); const mk = (pts) => tube(pts, r, dry, g, 16); if (m === 10) mk([[-.61, 0, 0], [0, 0, 0], [.61, 0, 0]]); else mk([[-.61, 0, 0], [-.3, -.02, 0], [-.08, -.12, 0], [-.02, -.32, 0], [0, -.61, 0]]); return g; };
  for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) {
    const p = path.find(q => q[0] === i && q[1] === j), want = p ? p[2] : [10, 12][rnd(2)], straight = want === 10 || want === 5; if (!p && !c.hard) continue; rbox(1.12, 1.12, .1, .16, mat(p || 1 ? 0xf6dcae : 0), [px(i), py(j), .12], null, B); const g = grp(B, [px(i), py(j), .36]), base = straight ? 10 : 12, P = tp(base, .17); g.add(P); for (const e of straight ? [[-.5, 0], [.5, 0]] : [[-.5, 0], [0, -.5]]) tor(.18, .055, M.gold, [e[0], e[1], 0], e[1] ? [1.571, 0, 0] : [0, 1.571, 0], g);
    let m = base, n = rnd(4); while (n--) { m = rotM(m); g.rotation.z -= Math.PI / 2; } if (p && m === want && Math.random() < .75) { m = rotM(m); g.rotation.z -= Math.PI / 2; } cells.push({ i, j, m, g, P, rz: g.rotation.z }); g.userData.cell = cells[cells.length - 1];
  }
  const at = (i, j) => cells.find(q => q.i === i && q.j === j), src = grp(B, [px(0) - 1.0, py(inR), .36]); tube([[-.05, 0, 0], [.2, 0, 0], [.42, 0, 0]], .18, wet, src); const tap = tor(.2, .06, M.red, [-.05, .36, 0], [1.571, 0, 0], src); cyl(.05, .05, .3, M.gold, [-.05, .2, 0], null, src); sph(.24, M.gold, [-.08, 0, 0], null, src);
  const dst = grp(B, [px(3) + 1.0, py(outR), .36]); const spout = tube([[-.42, 0, 0], [-.1, 0, 0], [.02, -.1, 0], [.04, -.25, 0]], .16, dry, dst); cyl(.27, .2, .4, M.red, [.05, -.55, 0], null, dst);
  const flow = () => { const seen = new Set(); let out = false; const q = [[0, inR, 8]]; while (q.length) { const [i, j, from] = q.pop(), c = at(i, j); if (!c || seen.has(c) || !(c.m & from)) continue; seen.add(c); for (const [b, di, dj, o] of [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]]) if (c.m & b) { if (b === 2 && i === C - 1 && j === outR) out = true; q.push([i + di, j + dj, o]); } } for (const c of cells) c.P.traverse(o => { if (o.isMesh) o.material = seen.has(c) ? wet : dry; }); return out; };
  if (flow()) { const c0 = at(path[0][0], path[0][1]); c0.m = rotM(c0.m); c0.g.rotation.z -= Math.PI / 2; c0.rz = c0.g.rotation.z; flow(); }
  instruct('boru'); const good = c => { const p = path.find(q => q[0] === c.i && q[1] === c.j); return !p || p[2] === c.m; }; hint(() => { const c = path.map(p => at(p[0], p[1])).find(c => !good(c)); return c && wp(c.g); });
  await new Promise(res => input({ down(x, y) { const g = nearest(x, y, cells.map(c => c.g), 95); if (!g) return; const c = g.userData.cell; if (kolay && good(c)) { sfx.tap(); return; } c.m = rotM(c.m); const a = g.rotation.z; c.rz -= Math.PI / 2; const e = c.rz; sfx.turn(); anim(.16, k => { if (c.rz === e) g.rotation.z = a + (e - a) * k; }, ease.out); if (flow()) res(); } }));
  stop(); await wait(.25); spout.material = wet; const off = every(() => { emit('ball', wp(dst).add(V(.05, -.35, .1)), 2, { dir: V(0, -1, 0), speed: 1.2, size: .06, life: .35, colors: [0x25a4ff, 0x9fe0ff] }); sfx.water(); }); sfx.splash(); c.veh.userData.setMood(1); await tell('boru_son'); off(); await dropBoard(B);
}

// ---- KABLOLAR ----
export async function kablo(c) {
  const n = c.hard ? 5 : 3, ks = ['kirmizi', 'sari', 'mavi', 'yesil', 'mor'].slice(0, n), gap = 3.3 / n, B = await board(c, 6.2, 4), y = i => ((n - 1) / 2 - i) * gap, L = [], Rr = shuffle(ks).map((k, i) => ({ k, p: V(2.35, y(i), .3) })); const lamp = grp(B, [0, 1.72, .3]);
  const pr = (k, x, yy, s) => { const g = grp(B, [x, yy, .24]); rbox(.8, gap * .72, .24, .12, M.dark, [0, 0, 0], null, g); sph(.21, mat(COLORS[k], { roughness: .25 }), [s * .22, 0, .12], [1, 1, .8], g); return g; };
  ks.forEach((k, i) => { pr(k, -2.45, y(i), 1); const h = grp(B, [-1.55, y(i), .42]); cap(.17, .3, mat(COLORS[k], { roughness: .3 }), [0, 0, 0], [0, 0, 1.571], h); cyl(.07, .07, .3, M.chrome, [.4, 0, 0], [0, 0, 1.571], h); h.userData = { k, home: h.position.clone(), o: V(-2.23, y(i), .4) }; L.push(h); }); Rr.forEach(r => pr(r.k, 2.45, r.p.y, -1)); const bulb = sph(.24, mat(0x9a9488, { roughness: .2 }), [0, 0, .1], null, lamp); cyl(.13, .13, .16, M.steel, [0, .22, .05], null, lamp);
  const draw = h => { const a = h.userData.o, b = h.position.clone().add(V(-.25, 0, 0)), d = Math.max(.12, Math.abs(b.x - a.x) * .4), cv = new THREE.CubicBezierCurve3(a, a.clone().add(V(d, 0, .1)), b.clone().add(V(-d, -.12, .1)), b), g = new THREE.TubeGeometry(cv, 22, .1, 8); if (h.userData.w) yenile(h.userData.w, g); else h.userData.w = M.mesh(g, mat(COLORS[h.userData.k], { roughness: .4 }), [0, 0, 0], null, B); }; L.forEach(draw);
  let sel = null, left = n; instruct('kablo'); const T = k => Rr.find(r => r.k === k).p; hint(() => { const h = L.find(q => !q.userData.ok); return h && { from: wp(h), to: B.localToWorld(T(h.userData.k).clone()) }; });
  await new Promise(res => input({
    down(x, y) { sel = nearest(x, y, L.filter(q => !q.userData.ok), 100); if (sel) { sfx.pick(); cue('c_' + sel.userData.k); } }, move(x, y) { if (!sel) return; const p = onPlane(x, y, B.localToWorld(V(0, 0, .6)), V(0, 0, 1)); if (p) { B.worldToLocal(p); p.x = Math.max(-2, Math.min(2.6, p.x)); p.y = Math.max(-2, Math.min(2, p.y)); sel.position.copy(p); draw(sel); } },
    async up() { const h = sel; sel = null; if (!h) return; const r = Rr.reduce((a, b) => Math.hypot(a.p.x - h.position.x, a.p.y - h.position.y) < Math.hypot(b.p.x - h.position.x, b.p.y - h.position.y) ? a : b), d = Math.hypot(r.p.x - h.position.x, (r.p.y - h.position.y) * 1.5), a = h.position.clone(), ok = d < 1.1 && r.k === h.userData.k, e = ok ? V(1.75, r.p.y, .42) : h.userData.home; if (ok) h.userData.ok = 1; anim(.2, k => { h.position.lerpVectors(a, e, k); draw(h); }); if (ok) { cue('c_' + h.userData.k); sfx.zap(); emit('ball', B.localToWorld(e.clone().setX(2.1)), 14, { colors: [0xfff3a0, 0xffffff, COLORS[h.userData.k]], size: .05, life: .5 }); if (!--left) res(); } else if (d < 1.1) nope('c_' + h.userData.k, 'olmadi2'); else K.idle.help = K.time.t + 6; }
  })); stop(); await wait(.9); bulb.material = new THREE.MeshStandardMaterial({ color: 0xfff0a0, emissive: 0xffd040, emissiveIntensity: 1.6 }); sfx.win(); sparkle(wp(lamp), 26); c.veh.userData.setMood(1); await tell('kablo_son'); await dropBoard(B);
}

// ---- ÖRÜNTÜ ----
export async function oruntu(c) {
  const B = await board(c, 6.4, 3.9), pats = c.hard ? ['ABABA', 'AABAA', 'ABCAB', 'ABBAB'] : ['ABABA', 'ABABA', 'AABAA'], ans = { ABABA: 'B', AABAA: 'B', ABCAB: 'C', ABBAB: 'B' }, all = ['kirmizi', 'sari', 'mavi', 'yesil']; const rounds = c.hard ? pats : pats.slice(0, 2);
  for (const [ri, pt] of rounds.entries()) {
    const cs = shuffle(all).slice(0, 3), mp = { A: cs[0], B: cs[1], C: cs[2] }, G = grp(B), L = []; const bulb = (k, x, yy) => { const g = grp(G, [x, yy, .3]); const m = new THREE.MeshStandardMaterial({ color: COLORS[k], emissive: COLORS[k], emissiveIntensity: .25, roughness: .2 }); sph(.4, m, [0, 0, .1], [1, 1, .8], g); g.userData = { key: k, m }; return g; };
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 1.0; tor(.44, .07, i < 5 ? M.chrome : M.gold, [x, .8, .14], null, G); if (i < 5) { const b = bulb(mp[pt[i]], x, .8); L.push(b); pop(b); } } const q = label('?', { color: '#b0713a', size: 150 }); q.position.set(2.5, .8, .2); q.scale.setScalar(.8); G.add(q); rbox(4.6, 1.4, .1, .2, mat(0xe9cfa4), [0, -1, .1], null, G);
    every((dt, t) => L.forEach((b, i) => b.userData.m.emissiveIntensity = Math.floor(t * 2.6) % 7 === i ? 1.3 : .2)); const sec = c.hard ? cs : cs.slice(0, 2), items = shuffle(sec).map((k, i) => { const b = bulb(k, (i - (sec.length - 1) / 2) * 1.45, -1); pop(b); return b; }); if (c.hard) { if (!ri) instruct('oruntu'); } else instruct(...[...pt].map(q => 'c_' + mp[q]), 'oruntu_kolay');
    await wait(.55); await match({ parent: G, items, slots: [{ key: mp[ans[pt]], pos: V(2.5, .8, .1), r: 1.1 }], single: true, say: k => 'c_' + k, onPlace: () => { q.visible = false; } }); await wait(.4); if (ri < rounds.length - 1) { await anim(.25, k => G.scale.setScalar(1 - k * .999)); G.visible = false; }
  } c.veh.userData.setMood(1); await tell('oruntu_son'); await dropBoard(B);
}

// ---- RENK KARIŞTIR ----
export async function karistir(c, target) {
  const need = { turuncu: ['kirmizi', 'sari'], yesil: ['mavi', 'sari'], mor: ['kirmizi', 'mavi'] }, B = grp(root(), [0, 0, 4]); turn(c.veh, POSE(c.veh)); rbox(6.6, .3, 2.2, .14, mat(0xb06a35), [0, .9, 0], null, B); for (const x of [-2.8, 2.8]) rbox(.3, .9, 1.6, .1, mat(0xd8924f), [x, .45, 0], null, B);
  const bowl = grp(B, [0, 1.05, .1]); const gl = M.mesh(new THREE.LatheGeometry([[0, 0], [.55, 0], [.8, .25], [.88, .7], [.84, .72], [.76, .27], [.5, .06], [0, .06]].map(p => new THREE.Vector2(...p)), 36), M.glass, [0, 0, 0], null, bowl); gl.castShadow = false; const lm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .15, clearcoat: 1 }), liq = cyl(.78, .55, .34, lm, [0, .24, 0], null, bowl); liq.scale.set(.9, .001, .9); liq.visible = false;
  const sign = grp(B, [0, 3.05, -.6]); rbox(c.hard ? 1.9 : 3.5, 1.3, .12, .25, M.white, [0, 0, 0], null, sign); sph(.44, mat(COLORS[target], { roughness: .2 }), [c.hard ? 0 : 1.1, 0, .12], [1, 1, .45], sign); if (!c.hard) { need[target].forEach((k, i) => sph(.3, mat(COLORS[k], { roughness: .2 }), [-1.3 + i * 1.05, 0, .12], [1, 1, .45], sign)); for (const [t, x] of [['+', -.78], ['=', .33]]) { const l = label(t, { color: '#5a2d0c', size: 150 }); l.position.set(x, 0, .1); l.scale.setScalar(.6); sign.add(l); } } for (const x of [-.6, .6]) cyl(.05, .05, 1.6, M.steel, [x, -1.25, -.1], null, sign);
  const cans = ['kirmizi', 'sari', 'mavi'].map((k, i) => { const g = grp(B, [[-2.35, 2.35, -1.35][i], 1.05, [.35, .35, .35][i]]); g.position.x = [-2.4, -1.35, 1.75][i]; if (i === 2) g.position.x = 1.9; cyl(.42, .38, .72, M.white, [0, .37, 0], null, g); cyl(.425, .4, .36, mat(COLORS[k], { roughness: .3 }), [0, .37, 0], null, g); cyl(.36, .36, .05, mat(COLORS[k], { roughness: .15 }), [0, .73, 0], null, g); tor(.41, .035, M.chrome, [0, .74, 0], [1.571, 0, 0], g); g.userData.k = k; pop(g); return g; });
  await shot([0, 2.05, 4], [0, .32, 1], 6.6, 3.9, .9); instruct('karistir_' + target + (c.hard ? '' : '_kolay')); let picked = [], busy = 0; hint(() => { const k = need[target].find(q => !picked.includes(q)); const g = cans.find(q => q.userData.k === k); return g && wp(g).add(V(0, .4, .4)); });
  await new Promise(res => input({ down: async (x, y) => {
    if (busy) return; const g = nearest(x, y + innerHeight * .08, cans.filter(q => !picked.includes(q.userData.k)), 115); if (!g) return; const k = g.userData.k, h = g.position.clone(); if (!c.hard && !need[target].includes(k)) { wiggle(g, .1); nope('c_' + k, 'karistir_yanlis'); return; } busy = 1; cue('c_' + k); sfx.pick(); await arc(g, V(h.x < 0 ? -1 : 1, 2.45, .1), .4, .3); const s = h.x < 0 ? -1 : 1; await anim(.25, q => g.rotation.z = s * q * 1.9); sfx.splash();
    const off = every(() => emit('ball', wp(g).add(V(-s * .55, -.1, 0)), 3, { dir: V(-s * .3, -1, 0), speed: 2.4, size: .09, life: .4, colors: [COLORS[k]], spread: .12 })); const l0 = picked.length; liq.visible = true; if (!l0) lm.color.set(COLORS[k]); await anim(.6, q => { liq.scale.y = (l0 + q) * .75 + .001; liq.position.y = .08 + .17 * liq.scale.y; }); off(); picked.push(k); anim(.25, q => g.rotation.z = s * (1 - q) * 1.9); await arc(g, h, .35, .3);
    if (picked.length === 2) { const got = Object.keys(need).find(t => need[t].every(q => picked.includes(q))), a = lm.color.clone(), b = new THREE.Color(COLORS[got]); sfx.water(); await anim(1, q => { lm.color.lerpColors(a, b, q); bowl.rotation.y = q * 9; bowl.position.x = Math.sin(q * 40) * .05 * (1 - q); if (Math.random() < .4) emit('ball', wp(bowl).add(V(0, .6, 0)), 1, { colors: [COLORS[got]], up: 2, speed: 1, size: .07, life: .5 }); }); sfx.good(); await tell('oldu_' + got); if (got === target) return res(); await tell('tekrar_karistir'); await anim(.3, q => liq.scale.y = 1.5 * (1 - q) + .001); liq.visible = false; picked = []; } busy = 0; K.idle.t = 0;
  } })); stop(); sparkle(wp(bowl).add(V(0, .6, 0)), 26); sfx.win(); await wait(.8); await to(B.position, [0, -5, 4], .5, ease.in); B.visible = false;
}

// ---- BOYA ----
export const PAL = ['kirmizi', 'turuncu', 'sari', 'yesil', 'turkuaz', 'mavi', 'mor', 'pembe'];
export async function boya(c, fixed) {
  const v = c.veh, f = v.userData, u = f.paint.userData.u; await Promise.all([viewAll(v), turn(v, POSE(v))]); const old = f.paint.color.clone(), gri = new THREE.Color(0xcfcac0), pts = [], solid = [f.holder]; let sut = 0;
  // Boyanacak yerler ışınla aranır; renk solarken sütun sütun yapılır ki tek karede yığılmasın
  const tara = i => { for (let j = 0; j < 12; j++) { const h = hit(innerWidth * (.12 + .76 * i / 16), innerHeight * (.12 + .74 * j / 11), solid); if (h && h.object.material === f.paint) pts.push({ p: f.holder.worldToLocal(h.point.clone()), ok: false }); } };
  await anim(.5, k => { f.paint.color.lerpColors(old, gri, k); v.updateMatrixWorld(true); while (sut < 17 * k) tara(sut++); }); u.uN.value = 0; let col = fixed || PAL[rnd(PAL.length)]; const setC = k => { col = k; u.uNew.value.set(COLORS[k]); }; setC(col); v.updateMatrixWorld(true);
  const uS = u.uS.value, N = Math.max(1, pts.length), esik = c.hard ? .86 : .72;
  const can = grp(root(), [2.6, .8, 3]); const cm = new THREE.MeshStandardMaterial({ color: COLORS[col], roughness: .3 }); cyl(.2, .2, .6, M.white, [0, 0, 0], null, can); cyl(.205, .205, .32, cm, [0, 0, 0], null, can); sph(.2, M.chrome, [0, .3, 0], [1, .5, 1], can); cyl(.07, .07, .13, cm, [0, .44, 0], null, can); pop(can);
  if (!fixed) shelf(PAL.map(k => ({ k, html: '<b class="boya"></b>', label: k, color: '#' + COLORS[k].toString(16).padStart(6, '0') })), it => { setC(it.k); cm.color.set(COLORS[it.k]); cue('c_' + it.k); }, PAL.indexOf(col));
  instruct(...(fixed ? ['c_' + fixed, 'boya'] : ['boya_sec'])); progress(0); hint(seyrek(() => { const q = pts.filter(p => !p.ok).map(p => { const w = f.holder.localToWorld(p.p.clone()); return { w, s: toScreen(w) }; }); if (!q.length) return null; const uu = q.filter(p => p.s.y < innerHeight * .68), L = uu.length ? uu : q, a = L[0], uz = p => Math.abs(Math.hypot(p.s.x - a.s.x, p.s.y - a.s.y) - innerWidth * .25), b = L.reduce((m, p) => uz(p) < uz(m) ? p : m); return { from: a.w, to: b.w }; })); let lx, ly, R = .56;
  await new Promise(res => {
    let fin = 0; const dab = (x, y) => { const h = hit(x, y, f.panels); if (!h) return; const p = f.holder.worldToLocal(h.point.clone()); emit('ball', h.point.clone().addScaledVector(K.camera.getWorldDirection(V(0, 0, 0)), -.25), 2, { colors: [COLORS[col]], size: .06, speed: 1, up: .4, life: .4 }); sfx.spray(); if (u.uN.value < M.MAXS && !uS.slice(0, u.uN.value).some(q => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < .33)) { const q = uS[u.uN.value++]; q.set(p.x, p.y, p.z, .05); anim(.25, k => q.w = Math.max(.05, k * R), ease.out); for (const a of pts) if (a.p.distanceTo(p) < R) a.ok = true; } const k = pts.filter(a => a.ok).length / N; progress(k / esik); if (!fin && (k > esik || u.uN.value >= M.MAXS)) { fin = 1; res(); } };
    const mv = (x, y) => { const d = Math.hypot(x - lx, y - ly), n = Math.min(10, Math.ceil(d / 40)); for (let i = 1; i <= n && !fin; i++) dab(lx + (x - lx) * i / n, ly + (y - ly) * i / n); lx = x; ly = y; const p = onPlane(x, y, V(0, 1.5, 2.6)); if (p) { can.position.copy(p).add(V(.32, -.5, 0)); can.rotation.z = .3; } }; input({ down: (x, y) => { lx = x; ly = y; dab(x, y); mv(x, y); }, move: mv });
  });
  stop(); hideShelf(); shrink(can); progress(null); sfx.whoosh(); const n = u.uN.value; await anim(.8, k => { for (let i = 0; i < n; i++) uS[i].w = R + k * 5; }); setPaint(v, COLORS[col]); c.custom.color = COLORS[col]; f.setMood(1); hop(v, .3); sfx.win(); sparkle(V(0, 2, 2), 34); await tell('c_' + col, 'aferin' + (1 + rnd(4)));
}
export function setPaint(v, col) { const f = v.userData, u = f.paint.userData.u; f.paint.color.set(col); u.uNew.value.set(col); u.uN.value = 0; f.color = col; }
