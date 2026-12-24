// Dinozor Vadisi. Öğrettiği: yüksek-alçak, uzun-kısa, anne-yavru eşleme ve bakım verme
import { THREE, K, M, wait, anim, to, pop, hop, arc, wiggle, sparkle, emit, tell, cue, instruct, sfx, wp, shuffle, ease, stop, nearest, onPlane, toScreen } from './motor.js';
import { grp, sph, mesh, V, mt, tohum, ras } from './dekor.js';
import { talk } from '../audio.js';
import { sikistir } from './oyuncu.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const sin = (a, x, b) => Math.min(b, Math.max(a, x)), yum = (a, b, x) => { x = sin(0, (x - a) / (b - a), 1); return x * x * (3 - 2 * x); };
const MAVI = 0x86bdf0, PEMBE = 0xf58fb4, YESIL = 0x7fcdb0, SEFTALI = 0xf7ab84, KREM = 0xfff1d8;

// ---------- Yontma araçları: renk köşelerde durur, her grup tek çizime iner ----------
const hamur = M.mat(0xffffff, { vertexColors: true, roughness: .86 });
function boya(q, c, c2, f) { const n = q.attributes.position.count, a = new Float32Array(n * 3), A = new THREE.Color(c), B = new THREE.Color(c2 ?? c), C = new THREE.Color(), N = q.attributes.normal, P = q.attributes.position; for (let i = 0; i < n; i++) { C.copy(A); if (f) C.lerp(B, f(N.getX(i), N.getY(i), N.getZ(i), P.getX(i), P.getY(i), P.getZ(i))); C.toArray(a, i * 3); } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; }
const parca = (g, q, c, p = [0, 0, 0], r, s, c2, f) => { const o = mesh(boya(q, c, c2, f), hamur, p, r, g); if (s) o.scale.set(...s); return o; };
const top = (g, r, c, p, s, rot) => parca(g, new THREE.SphereGeometry(r, r < .1 ? 10 : r < .3 ? 14 : 20, r < .1 ? 8 : r < .3 ? 10 : 14), c, p, rot, s);
// Omurga boyunca kalınlığı değişen tek parça gövde. n: [x, y, z, yarıçap]
function omurga(n, seg = 36, k = 20) {
  const e = new THREE.CatmullRomCurve3(n.map(q => V(q[0], q[1], q[2]))), R = new THREE.CatmullRomCurve3(n.map((q, i) => V(q[3], i, 0)), false, 'catmullrom', .5), p = [], ix = [], T = V(0, 0, 0), B = V(0, 0, 0), N = V(0, 0, 0), a = V(0, 0, 0);
  for (let i = 0; i <= seg; i++) { const t = i / seg, r = Math.max(.004, R.getPoint(t).x); e.getPoint(t, a); e.getTangent(t, T); B.set(0, 0, 1).addScaledVector(T, -T.z).normalize(); N.crossVectors(B, T); for (let j = 0; j < k; j++) { const w = j / k * 6.2832, c = Math.cos(w) * r, s = Math.sin(w) * r; p.push(a.x + N.x * c + B.x * s, a.y + N.y * c + B.y * s, a.z + N.z * c + B.z * s); if (i < seg) { const x = i * k + j, y = i * k + (j + 1) % k; ix.push(x, y, x + k, y, y + k, x + k); } } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); return q;
}
// Hamur parçaları en yakın oynayan gruba kaynatır: grup başına tek çizim
function kaynat(oynar) { for (const g of oynar) { g.updateWorldMatrix(true, true); const ters = g.matrixWorld.clone().invert(), l = [], gez = q => { for (const c of q.children) { if (oynar.includes(c)) continue; if (c.isMesh && c.material === hamur) l.push(c); gez(c); } }; gez(g); if (l.length < 2) continue; const q = mergeGeometries(l.map(o => { let e = o.geometry; if (e.index) e = e.toNonIndexed(); else e = e.clone(); for (const k of Object.keys(e.attributes)) if (!['position', 'normal', 'color'].includes(k)) e.deleteAttribute(k); return e.applyMatrix4(ters.clone().multiply(o.matrixWorld)); })); for (const o of l) { o.removeFromParent(); o.geometry.dispose(); } mesh(q, hamur, [0, 0, 0], null, g); } }
const golgesiz = g => { g.traverse(o => { o.castShadow = false; }); return g; };
const karin = (nx, ny) => yum(-.35, -.8, ny); // alt yüz açık renk
function yaprakG(l, w, k = .3, ince = .05) { const q = new THREE.SphereGeometry(1, 10, 6), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = (p.getX(i) + 1) / 2; p.setXYZ(i, x * l, p.getY(i) * ince - k * l * x * x + Math.abs(p.getZ(i)) * w * .25, p.getZ(i) * w * (1 - x * .35)); } q.computeVertexNormals(); return q; }

// ---------- Dinozorlar. Kökleri göğüs hizasındadır (dokunma hedefi), ayakları -h'de ----------
function kafa(c, { s = 1, iris = 0x6a4a2a, yanak = 0xff9fae } = {}) { // yüzü +z
  const g = new THREE.Group(), q = new THREE.SphereGeometry(.5, 34, 26), p = q.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = Math.max(0, z * 2) ** 2 * Math.exp(-(((y * 2 + .32) / .52) ** 2)); p.setXYZ(i, x * (1.04 + .16 * w), y * .92, z * .92 + .27 * w); } q.computeVertexNormals();
  parca(g, q, c, [0, 0, 0], null, null, KREM, (nx, ny, nz, x, y, z) => yum(-.12, -.3, y) * yum(-.1, .15, z) * .85);
  for (const e of [-1, 1]) { top(g, .032, 0x4a3b46, [e * .1, .005, .655], [1, .8, .6]); top(g, .1, yanak, [e * .4, -.12, .36], [.75, .6, .5], [0, e * .8, 0]); }
  const goz = [-1, 1].map(e => { const o = M.eye(.165, iris, M.mat(c, { roughness: .86 })); o.position.set(e * .225, .17, .335); o.rotation.set(-.06, e * .22, 0); g.add(o); return o; }), ag = M.mouth(.27); ag.position.set(0, -.2, .665); ag.rotation.x = .42; g.add(ag);
  g.scale.setScalar(s); g.userData = { goz, ag }; return g;
}
function tepelik(g, tur, c) {
  if (tur === 'tuy') for (const [r, l] of [[-.62, .42], [.62, .42], [0, .56]]) { const e = grp(g, [-r * .24, .37, -.02], [-.12, 0, r]); parca(e, omurga([[0, -.08, 0, .05], [0, .06, 0, .1], [0, l * .62, 0, .15], [0, l * .92, 0, .1], [0, l, 0, .01]], 16, 14), c, [0, 0, 0], null, [1, 1, .62]); }
  else if (tur === 'boynuz') parca(g, omurga([[0, .3, 0, .17], [0, .52, .02, .15], [.05, .76, -.02, .1], [.16, .95, -.06, .05], [.2, 1, -.06, .004]], 18, 14), c); else if (tur === 'top') { parca(g, omurga([[0, .36, 0, .07], [0, .62, 0, .055]], 4, 10), c); top(g, .21, c, [0, .78, 0]); }
}
function bitir(g, b, K0, ek, oynar = []) { kaynat([b, K0, ...oynar]); // ortak canlılık: soluk, bakış, çiğneme, kükreme, dans
  const u = g.userData, { goz, ag } = K0.userData; golgesiz(ag); goz.forEach(golgesiz); M.alive(g, goz, ag); const base = u.tick; Object.assign(u, { b, kafa: K0, ye: 0, bag: 0, dans: 0, hiz: 0, faz: 0, kr: K0.rotation.clone() });
  u.tick = (dt, t) => { u.ye -= dt; u.bag -= dt; u.talking = u.ye > 0 || u.bag > 0; base(dt, t); const w = t * 1.9 + u.ofs, d = u.dans; b.scale.set(1, 1 + Math.sin(w) * .012 + (d ? Math.sin(t * 9 + u.ofs) * .03 : 0), 1); K0.rotation.set(u.kr.x + Math.sin(w * .6) * .04 + (u.bag > 0 ? -.3 : 0) + (u.ye > 0 ? Math.sin(t * 13) * .05 : 0), u.kr.y + Math.sin(w * .43) * .08, u.kr.z + Math.sin(w * .5) * .05 + (d ? Math.sin(t * 4.5 + u.ofs) * .16 : 0)); b.rotation.z = d ? Math.sin(t * 4.5 + u.ofs) * .05 : 0; b.position.y = -u.h + (d ? Math.abs(Math.sin(t * 4.5 + u.ofs)) * .16 * d : 0); ek?.(dt, t, u); };
  return g;
}
const bacak = (b, x, y, z, r, c, on = 1) => { const l = grp(b, [x, y, z]); parca(l, omurga([[0, .12, 0, r * .7], [0, -.1, 0, r], [0, -y * .6, 0, r * .88], [on * .02, -y + .1, 0, r * 1.05], [on * .02, -y, 0, r * .95], [0, -y, 0, .01]], 16, 16), c); return l; };
const kesik = (g, l, c) => { for (const [x, y, z, r, a = 0] of l) top(g, r, c, [x, y, z], [1, 1, .22], [0, a, 0]); };
// Uzun boyunlu: boynu ayrı döner
function uzun(yon = 1, c = YESIL, bak = .25) {
  const g = new THREE.Group(), h = 2.2, X = 1.25 * yon, b = grp(g, [-X, -h, 0]), s = l => l.map(q => [q[0] * yon, ...q.slice(1)]);
  parca(b, omurga(s([[-3, .95, -.1, .004], [-2.75, .82, -.1, .09], [-2, .85, -.05, .24], [-1.3, 1.15, 0, .5], [-.5, 1.42, 0, .86], [.25, 1.45, 0, .9], [.8, 1.55, 0, .68], [1.1, 1.75, 0, .4], [1.15, 1.9, 0, .05]]), 44, 24), c, [0, 0, 0], null, null, KREM, karin);
  for (const [x, z] of [[-.62, .42], [.5, .42], [-.62, -.42], [.5, -.42]]) { bacak(b, x * yon, .95, z, .3, c); for (const q of [-.16, 0, .16]) top(b, .075, KREM, [x * yon + q, .08, z + .27], [1, .8, .6]); }
  const bo = grp(b, [.85 * yon, 1.6, 0]); parca(bo, omurga(s([[-.25, -.2, 0, .3], [0, .02, 0, .55], [.22, .5, 0, .42], [.34, 1.1, 0, .32], [.38, 1.75, 0, .29], [.38, 2.25, 0, .3], [.38, 2.4, 0, .05]]), 30, 20), c, [0, 0, 0], null, null, KREM, (nx, ny, nz) => yum(.55, .95, nz * .8 + nx * yon * .45) * .8);
  const f = kafa(c, { s: 1.12 }); f.position.set(.42 * yon, 2.55, .08); f.rotation.y = bak * yon; bo.add(f); for (const e of [-1, 1]) { const k = grp(f, [e * .2, .4, -.05], [0, 0, -e * .3]); parca(k, omurga([[0, 0, 0, .06], [0, .2, 0, .05]], 4, 10), c); top(k, .085, 0xffd98a, [0, .24, 0]); }
  kesik(b, [[-.75 * yon, 1.85, .72, .15, -.2], [-.2 * yon, 1.9, .77, .2], [.3 * yon, 2, .72, .13], [-1.3 * yon, 1.4, .42, .11, -.3], [.02 * yon, 1.55, .9, .12]], 0x5fb498);
  const u = g.userData; u.h = h; u.ofs = 0; u.boyun = bo; u.egil = 0; return bitir(g, b, f, (dt, t) => { bo.rotation.z += (u.egil * -yon + Math.sin(t * .9) * .025 + (u.dans ? Math.sin(t * 4.5) * .12 : 0) - bo.rotation.z) * Math.min(1, dt * 5); }, [bo]);
}
// Kısa boyunlu: yakalı, tombul, yere yakın
function kisa(yon = 1, c = SEFTALI, bak = .45) {
  const g = new THREE.Group(), h = .95, X = .75 * yon, b = grp(g, [-X, -h, 0]), s = l => l.map(q => [q[0] * yon, ...q.slice(1)]);
  parca(b, omurga(s([[-1.75, .75, 0, .004], [-1.6, .68, 0, .08], [-1.15, .75, 0, .28], [-.6, .95, 0, .58], [0, 1, 0, .72], [.55, 1, 0, .6], [.95, 1, 0, .38], [1.1, 1, 0, .03]]), 40, 24), c, [0, 0, 0], null, null, KREM, karin);
  for (const [x, z] of [[-.45, .36], [.4, .36], [-.45, -.36], [.4, -.36]]) { bacak(b, x * yon, .55, z, .24, c); for (const q of [-.13, 0, .13]) top(b, .062, KREM, [x * yon + q, .07, z + .22], [1, .8, .6]); }
  const f = kafa(c, { s: 1.05 }); f.position.set(1.12 * yon, 1.02, .22); f.rotation.y = bak * yon; b.add(f); const y = grp(f, [0, .16, -.2], [-.18, 0, 0]); top(y, .74, 0xffd3a8, [0, 0, 0], [1.05, .92, .2]); top(y, .6, 0xf08d78, [0, .02, .08], [1.05, .92, .17]); for (let i = 0; i < 9; i++) { const a = -.5 + i * (Math.PI + 1) / 8; top(y, .13, KREM, [Math.cos(a) * .77, Math.sin(a) * .68, 0], [1, 1, .7]); }
  for (const e of [-1, 1]) parca(f, omurga([[e * .2, .34, .22, .1], [e * .24, .48, .3, .075], [e * .25, .6, .34, .035], [e * .25, .63, .35, .004]], 12, 12), KREM); top(f, .085, KREM, [0, .13, .6], [1, 1.2, 1]);
  kesik(b, [[-.5 * yon, 1.3, .44, .12, -.2], [-.05 * yon, 1.4, .58, .16], [.32 * yon, 1.3, .54, .1]], 0xe88f6c); const u = g.userData; u.h = h; u.ofs = 1.7; return bitir(g, b, f);
}
// İki ayaklı ibikli dinozor: anneler ve yavru. Yüzü +z
function ibikli({ c = MAVI, tur = 'tuy', tc = PEMBE, bas = 1.14, ofs = 3, yavru } = {}) {
  const g = new THREE.Group(), h = 1.15, b = grp(g, [0, -h, 0]);
  parca(b, omurga([[0, .16, 0, .02], [0, .2, 0, .34], [0, .5, 0, .56], [0, .85, .02, .52], [0, 1.2, .04, .4], [0, 1.5, .06, .33], [0, 1.7, .06, .05]], 34, 26), c, [0, 0, 0], null, null, KREM, (nx, ny, nz, x, y, z) => yum(.55, .8, nz) * yum(1.4, 1.1, y));
  parca(b, omurga([[0, .5, -.2, .4], [.12, .36, -.6, .32], [.45, .26, -.86, .22], [.85, .3, -.86, .13], [1.12, .5, -.78, .06], [1.18, .6, -.76, .004]], 26, 16), c);
  for (const [y, z, r] of [[1.32, -.3, .1], [1, -.47, .13], [.65, -.56, .13]]) top(b, r, tc, [0, y, z], [.6, 1, 1]);
  const l = [-1, 1].map(e => { const q = grp(b, [e * .33, .45, .02]); top(q, .27, c, [0, -.08, 0], [.85, 1.1, 1]); top(q, .21, c, [e * .02, -.36, .16], [.95, .48, 1.35]); for (const t of [-.1, 0, .1]) top(q, .052, KREM, [e * .02 + t, -.38, .42], [1, .8, .7]); return q; }), kol = [-1, 1].map(e => { const q = grp(b, [e * .37, 1.08, .14], [-.5, 0, e * .5]); parca(q, omurga([[0, .06, 0, .03], [0, 0, 0, .13], [0, -.2, 0, .105], [0, -.36, .02, .1], [0, -.45, .02, .01]], 14, 14), c); return q; });
  const f = kafa(c, { s: bas, iris: yavru ? 0x2f8fe0 : 0x6a4a2a }); f.position.set(0, 1.5 + bas * .3, .1); tepelik(f, tur, tc); b.add(f);
  if (!yavru) for (const e of [-1, 1]) for (const r of [-.35, 0]) { const k = f.userData.goz[(e + 1) / 2]; parca(k, omurga([[e * .15, .06, .06, .014], [e * (.22 + r * .02), .1 - r * .2, .07, .004]], 4, 6), 0x4a3b46); }
  const u = g.userData; u.h = h; u.ofs = ofs; u.saril = 0; return bitir(g, b, f, (dt, t) => {
    const w = u.hiz, k = Math.min(1, dt * 10); u.faz += dt * 12 * w; const s = Math.sin(u.faz); l.forEach((q, i) => { q.rotation.x += ((w > .05 ? s * .7 * w * (i ? 1 : -1) : 0) - q.rotation.x) * k; }); b.position.y += Math.abs(s) * .07 * w; b.rotation.y = s * .06 * w;
    kol.forEach((q, i) => { const e = i ? 1 : -1; q.rotation.z += ((u.dans || u.bag > 0 ? 2.2 + Math.sin(t * 9) * .3 : .5) * e * (u.saril ? -.2 : 1) - q.rotation.z) * k; q.rotation.x += ((u.saril ? -1.35 : -.5) - q.rotation.x) * k; });
  }, [...l, ...kol]);
}

// ---------- Yumurta: zikzak yerinden ikiye ayrılır ----------
const YR = y => .62 * Math.sqrt(Math.max(0, 1 - ((y - .72) / (y > .72 ? .9 : .72)) ** 2)), ZIK = a => .88 + .085 * (Math.abs(((a / 6.2832 * 11) % 1 + 1) % 1 - .5) * 4 - 1);
function kabuk(ust) {
  const n = 88, m = 16, p = [], ix = [], q = new THREE.BufferGeometry(); for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) { const a = j / n * 6.2832, e = ZIK(a), t = i / m, y = ust ? 1.62 - (1.62 - e) * Math.sin(t * 1.5708) ** 1 * t ** .4 : e * (1 - Math.cos(t * 1.5708)) ** .9, r = YR(y); p.push(Math.sin(a) * r, y, Math.cos(a) * r); if (i < m) { const x = i * n + j, z = i * n + (j + 1) % n; ust ? ix.push(x, x + n, z, z, x + n, z + n) : ix.push(x, z, x + n, z, z + n, x + n); } }
  q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); const g = new THREE.Group(), o = mesh(boya(q, 0xfff3df), M.mat(0xffffff, { vertexColors: true, roughness: .6, side: THREE.DoubleSide }), [0, 0, 0], null, g);
  for (const [a, y, r] of [[-.45, .45, .13], [.5, .3, .1], [.2, 1.3, .1], [-.55, 1.18, .09], [.75, 1.12, .1], [.1, .55, .08], [2.4, .5, .14], [3.6, 1.2, .1], [4.4, .5, .12], [1.5, .5, .1]]) if (ust === y > .9) { const R = YR(y), k = parca(g, new THREE.SphereGeometry(r, 16, 10), a % .5 > .1 ? 0xf9bfa6 : 0xa9d8d2, [Math.sin(a) * R * .985, y, Math.cos(a) * R * .985], null, [1, 1, .2]); k.rotation.set((y - .72) * -.9, a, 0, 'YXZ'); }
  return g;
}
const yarik = (a0, a1) => { const l = [], n = Math.round((a1 - a0) / 6.2832 * 22) + 1; for (let i = 0; i < n; i++) { const a = (Math.round(a0 / 6.2832 * 22) + i) / 22 * 6.2832, y = ZIK(a), r = YR(y) + .004; l.push(V(Math.sin(a) * r, y, Math.cos(a) * r)); } const g = new THREE.Group(), e = new THREE.CurvePath(); for (let i = 1; i < l.length; i++) e.add(new THREE.LineCurve3(l[i - 1], l[i])); mesh(new THREE.TubeGeometry(e, n * 5, .017, 6), mt(0x8a6a52), [0, 0, 0], null, g); g.traverse(o => { o.castShadow = false; }); return g; };
const yuva = () => { const g = new THREE.Group(); parca(g, new THREE.SphereGeometry(1, 24, 12), 0xc99b6b, [0, .06, 0], null, [.95, .2, .8]); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832 + ras(-.1, .1), q = parca(g, new THREE.CapsuleGeometry(ras(.05, .075), ras(.4, .6), 4, 8), [0xd9b07c, 0xc99b6b, 0xe6c593][i % 3], [Math.cos(a) * .88, .16 + (i % 3) * .07, Math.sin(a) * .74]); q.rotation.set(ras(-.3, .3), -a + ras(-.3, .3), 0, 'YXZ'); q.rotateX(1.571); } return g; };

// ---------- Bitkiler ----------
const palmiye = (s = 1, c = 0x7cc99a, eg = .35) => { const g = new THREE.Group(); parca(g, omurga([[0, -.1, 0, .3], [0, .3, 0, .24], [eg * .35, 1.4, 0, .18], [eg, 2.7, 0, .16], [eg * 1.1, 2.9, 0, .02]], 22, 14), 0xd2a680, [0, 0, 0], null, null, 0xb98a66, (a, b, d, x, y) => (Math.sin(y * 16) > .3 ? .8 : 0)); for (let i = 0; i < 8; i++) parca(g, yaprakG(1.7, .34, .42 + (i % 2) * .16, .05), i % 2 ? c : 0x97d9a4, [eg * 1.05, 2.85, 0], [0, i * .785 + .3, .32 + (i % 3) * .1]); for (const a of [0, 2, 4]) top(g, .13, 0xf6b98e, [eg + Math.cos(a) * .2, 2.68, Math.sin(a) * .2 + .05]); g.scale.setScalar(s); return g; };
const egrelti = (s = 1, c = 0x86cfa0) => { const g = new THREE.Group(); for (let i = 0; i < 7; i++) parca(g, yaprakG(.85, .16, .5, .04), i % 2 ? c : 0xa8dfa8, [0, .04, 0], [0, i * .9, .85 + (i % 2) * .25]); g.scale.setScalar(s); return g; };
const tas = (s = 1, c = 0xe3c7bb) => { const g = new THREE.Group(); top(g, .5, c, [0, .2, 0], [1.2, .75, .9]); top(g, .3, c, [.5, .12, .15], [1, .8, .9]); g.scale.setScalar(s); return g; };
const cicek = (c, s = 1) => { const g = new THREE.Group(); parca(g, new THREE.CylinderGeometry(.025, .03, .42, 6), 0x7cc47c, [0, .21, 0]); for (let i = 0; i < 5; i++) { const a = i * 1.2566; top(g, .09, c, [Math.cos(a) * .1, .46 + Math.sin(a) * .1, 0], [1, 1, .5]); } top(g, .07, 0xffdf8a, [0, .46, .04]); g.scale.setScalar(s); return g; };
const cali = (s = 1, c = 0x8fd3a0) => { const g = new THREE.Group(); for (const [x, y, z, r] of [[-.42, .28, 0, .36], [0, .42, 0, .46], [.42, .28, .05, .36], [.12, .26, .28, .32]]) top(g, r, c, [x, y, z]); g.scale.setScalar(s); return g; };
const agacik = (s = 1) => { const g = new THREE.Group(); parca(g, omurga([[0, -.1, 0, .3], [.04, 1.2, 0, .2], [-.05, 2.6, 0, .17], [0, 3.6, 0, .15], [0, 3.8, 0, .02]], 22, 14), 0xc79a78); for (const [x, y, z, r, k] of [[0, 4.15, -.2, .95, 0], [-.95, 3.85, -.1, .62, 1], [.95, 3.85, -.1, .62, 1], [.4, 4.7, -.2, .6, 1], [-.4, 4.65, -.2, .55, 0]]) top(g, r, k ? 0x9fdcaa : 0x83cda0, [x, y, z], [1, .72, .9]); g.scale.setScalar(s); return g; };
const kaplumbaga = c => { const g = new THREE.Group(); parca(g, new THREE.LatheGeometry([[.001, 0], [.55, -.02], [.85, -.1], [1.04, -.34], [1.06, -.55], [.95, -.62]].map(q => new THREE.Vector2(...q)).reverse(), 30), c, [0, 0, 0], null, [1, 1, .95]); top(g, .95, KREM, [0, -.62, 0], [1.02, .36, .98]); for (const [a, r] of [[.3, .2], [1.57, .24], [2.84, .2]]) { const q = top(g, r, 0xfff0c9, [Math.cos(a) * .86, -.2, Math.sin(a) * .82], [1, 1, .3]); q.rotation.set(-.75, 1.571 - a, 0, 'YXZ'); } const k = grp(g, [.78, -.42, .72], [0, .28, 0]); top(k, .34, 0xb6dc9a, [0, 0, 0], [1.05, .95, 1]); for (const e of [-1, 1]) { top(k, .068, 0x3a2f3c, [e * .14, .08, .29], [1, 1.25, .6]); top(k, .022, 0xffffff, [e * .14 + .02, .115, .335]); top(k, .05, 0xffa9b4, [e * .22, -.05, .25], [1, .7, .5]); top(g, .24, 0xb6dc9a, [e * .75, -.62, .72 - (e > 0 ? .6 : 0)], [1.2, .6, 1]); } const m = mesh(boya(new THREE.TorusGeometry(.085, .017, 8, 16, 2.5), 0x5a3a44), hamur, [0, -.03, .335], [-.1, 0, Math.PI + .32], k); m.castShadow = false; return sikistir(g); };
const yanardag = () => { const g = new THREE.Group(); parca(g, new THREE.LatheGeometry([[13, -2], [9.5, 2], [6.2, 7], [4, 11.5], [3.3, 13.2], [2.7, 13.4], [2.2, 12.6], [.01, 12.4]].map(q => new THREE.Vector2(...q)).reverse(), 40), 0xe9a7a4, [0, 0, 0], null, null, 0xfff0e2, (nx, ny, nz, x, y, z) => yum(9.6, 10.4, y + Math.sin(Math.atan2(x, z) * 7) * .7)); for (const e of [-1, 1]) { parca(g, new THREE.TorusGeometry(.95, .14, 8, 20, 2.3), 0x9a5f72, [e * 1.9, 7.6, 6.15], [-.52, e * .2, Math.PI + .42]); top(g, .7, 0xf8bcc0, [e * 3.2, 5.9, 6.6], [1, .6, .3], [-.5, e * .4, 0]); } parca(g, new THREE.TorusGeometry(.6, .13, 8, 20, 2.4), 0x9a5f72, [0, 6.2, 7.3], [-.52, 0, Math.PI + .37]); return g; };

// ---------- Yiyecekler ----------
const dalYaprak = () => { const g = new THREE.Group(); for (const [r, l] of [[.75, .74], [-.75, .74], [0, .9]]) { parca(g, yaprakG(l, .27, .04, .06).rotateX(1.571), r ? 0x4fb56c : 0x6fce7e, [0, .42, r ? 0 : .06], [0, 0, -1.571 + r]); parca(g, new THREE.CapsuleGeometry(.018, l * .7, 4, 6), 0xd3f2c4, [Math.sin(r) * l * .45, .42 - Math.cos(r) * l * .45, r ? .06 : .13], [0, 0, r]); } parca(g, omurga([[0, .36, 0, .06], [0, .62, 0, .05]], 4, 8), 0xb98a66); return sikistir(g); };
const otDemet = () => { const g = new THREE.Group(); for (const [x, r, h] of [[-.2, .5, .5], [-.1, .22, .68], [0, 0, .78], [.1, -.22, .68], [.2, -.5, .5]]) parca(g, omurga([[x * .4, -.34, 0, .07], [x * .8, -.34 + h * .5, 0, .085], [x * 2, -.34 + h, 0, .012]], 12, 10), x * 10 % 2 ? 0xa9d765 : 0x93c955); for (const [x, y, c] of [[-.24, .12, 0xffb0c4], [.22, .16, 0xffdf8a]]) { for (let i = 0; i < 5; i++) top(g, .06, c, [x + Math.cos(i * 1.257) * .075, y + Math.sin(i * 1.257) * .075, .1], [1, 1, .5]); top(g, .05, 0xfff3c0, [x, y, .13]); } top(g, .15, 0xe9a878, [0, -.28, 0], [1.2, .5, 1]); return sikistir(g); };
const meyve = () => { const g = new THREE.Group(); top(g, .27, 0xff9d7a, [0, 0, 0], [1, 1.05, 1]); top(g, .2, 0xffc08a, [-.06, -.05, .1]); parca(g, yaprakG(.3, .1, .2, .03), 0x6cc57f, [0, .26, 0], [0, 0, .4]); return sikistir(g); };

// Köprü dinozor: üstünde yürünen yol (x'e göre yükseklik) ve gövdesi
const K0 = 33.1, K1 = 44.5, yol = x => { const a = .62 + 2.75 * yum(K0 - .4, 37.6, x), b = .5 + 2.87 * (1 - yum(39.2, K1 + 1.1, x)); return x < 38.4 ? a : b; };
function kopru() {
  const g = new THREE.Group(), R = [[33.1, .1], [34, .22], [35, .4], [36, .72], [37.2, 1.2], [38.4, 1.4], [39.6, 1.22], [40.7, .82], [41.8, .56], [43, .46], [44, .42], [44.9, .4]], n = [[32.7, .64, 0, .01]]; for (const [x, r] of R) { const e = (yol(x + .1) - yol(x - .1)) / .2; n.push([x + e * r * .5, yol(x) - r * (1 + e * e * .16), x > 42.6 ? -((x - 42.6) ** 2) * .17 : 0, r]); }
  n.push([45.7, .52, -1.75, .4], [45.95, .5, -1.95, .05]); parca(g, omurga(n, 110, 28), 0xb3a4ea, [0, 0, 0], null, null, KREM, karin); for (const [x, z] of [[37.2, .7], [39.4, .7], [37.2, -.8], [39.4, -.8]]) parca(g, omurga([[x, 2.1, z * .9, .01], [x, 1.9, z * .9, .34], [x, 1.2, z, .56], [x, .2, z, .5], [x, -.8, z, .5], [x, -1.5, z, .56]], 20, 18), 0xb3a4ea);
  kesik(g, [[37, 2.35, 1.13, .2, -.2], [38, 2.3, 1.36, .28], [39, 2.2, 1.28, .2, .2], [38.5, 1.5, 1.32, .16], [36, 2.05, .66, .15, -.2], [40.4, 1.95, .86, .15, .3]], 0x9686d6);
  const f = kafa(0xb3a4ea, { s: 1.45, iris: 0x4a9a6a }); f.position.set(46.1, .7, -1.95); f.rotation.set(-.05, -.12, 0); g.add(f); for (const e of [-1, 1]) { const k = grp(f, [e * .2, .4, -.05], [0, 0, -e * .3]); parca(k, omurga([[0, 0, 0, .06], [0, .2, 0, .05]], 4, 10), 0xb3a4ea); top(k, .085, 0xffd98a, [0, .24, 0]); }
  const { goz, ag } = f.userData; kaynat([g]); golgesiz(ag); goz.forEach(golgesiz); M.alive(g, goz, ag); g.userData.kafa = f; return g;
}

export default {
  id: 'dino', renk: 0x8fd6c4, aren: {},
  maket() { const g = new THREE.Group(), y = ibikli({ bas: 1.22, yavru: true }), p = palmiye(.62); p.position.set(-.72, 0, -.5); g.add(p); const q = egrelti(.7); q.position.set(.85, 0, -.1); g.add(q); y.scale.setScalar(.64); y.position.set(.12, .74, 0); y.rotation.y = -.12; const a = kabuk(false); a.scale.setScalar(.88); a.position.set(.12, 0, .05); g.add(y, a); return g; },
  kur(o) {
    tohum(11); o.gok([0x8fd0e2, 0xc4ebe6, 0xffe8d6, 0xffdcc6], [30, 105]); const Y = .6;
    o.yer({ x0: -8, x1: 10.2, ust: 0xa5dcae, yan: 0xf0c4a2 }); o.yer({ x0: 16, x1: 34.2, y: Y, ust: 0xa5dcae, yan: 0xf0c4a2 }); o.yer({ x0: 44.6, x1: 84, ust: 0xa5dcae, yan: 0xf0c4a2 });
    const duz = (c, y, z, d) => o.koy(new THREE.Group().add(mesh(new THREE.PlaneGeometry(220, d), mt(c, .55), [0, 0, 0], [-1.571, 0, 0])), 36, y, z); duz(0x9fdfe0, -1.25, 2, 24); duz(0xb7e4bd, -1.05, -47, 74);
    for (const [x, r, c, z] of [[-18, 11, 0xa8dcb8, -34], [6, 13, 0x9bd4bb, -40], [30, 11, 0xb0e0b4, -33], [56, 14, 0x9bd4bb, -41], [80, 12, 0xa8dcb8, -34], [104, 13, 0x9bd4bb, -40]]) { const g = new THREE.Group(); top(g, r, c, [0, 0, 0], [1.5, .5, 1]); o.koy(g, x, -2.5, z); }
    for (let x = -11, i = 0; x < 88; x += 3.3, i++) o.koy(i % 3 ? palmiye(ras(1.05, 1.55), [0x7cc99a, 0x8ccf90, 0x74c4a6][i % 3], ras(-.6, .6)) : agacik(ras(.75, 1)), x + ras(-1, 1), -1.15, ras(-11.5, -7.5), ras(0, 6));
    for (let x = -10; x < 88; x += 2.1) o.koy(ras() < .6 ? egrelti(ras(1.2, 1.9)) : tas(ras(.9, 1.7)), x + ras(-.7, .7), -1.1, ras(-6.6, -4.6), ras(0, 3));
    const bos = x => (x > 5.6 && x < 9.2) || (x > 21.4 && x < 30.5) || (x > 45 && x < 47.6) || (x > 53 && x < 61.5) || (x > 65 && x < 74);
    for (const [x0, x1, y] of [[-7, 9.8, 0], [16.4, 32.6, Y], [47.5, 83, 0]]) for (let x = x0; x < x1; x += ras(1, 1.9)) { const k = ras(); o.koy(k < .4 ? egrelti(ras(.6, .9)) : k < .7 ? cicek([0xffb0c4, 0xffd9a0, 0xffffff][ras(0, 3) | 0], ras(.8, 1.2)) : k < .88 ? tas(ras(.4, .7)) : cali(ras(.6, .8), 0x8fd3a0), x, y - .02, bos(x) ? ras(-2.75, -2.5) : ras(-2.6, -1.6), 0); }
    for (const [x, y] of [[-2.6, 0], [3.2, 0], [18, Y], [31, Y], [49.6, 0], [63.4, 0]]) o.koy(cicek(0xffb0c4, 1), x, y, 1.5);
    // Uyuyan yanardağ: uzakta, bizimle ağır ağır kayar
    const yd = o.ekle(sikistir(yanardag()), 0, -3, -62); yd.traverse(q => { q.castShadow = false; }); const dm = [0, 1, 2, 3].map(i => { const q = sph(2.1, M.mat(0xffc9d6, { roughness: 1, emissive: 0xffb3c8, emissiveIntensity: .25, transparent: true, opacity: .8 }), [0, 0, 0], null, yd); q.castShadow = false; return q; });
    o.every((d, t) => { yd.position.x = K.camera.position.x * .8 + 13; dm.forEach((q, i) => { const k = (t * .07 + i / 4) % 1; q.position.set(Math.sin(k * 5 + i) * 1.1 + k * 3, 13 + k * 8, 0); q.scale.setScalar(Math.sin(Math.min(1, k * 1.25) * Math.PI) ** .6 * (.5 + k * .7) + .001); }); });
    // Göldeki kaplumbağalar
    for (const [x, c] of [[12.1, 0x86cdb4], [14.45, 0xf5b48f]]) { const g = kaplumbaga(c); g.userData.sal = .05; o.basamak(g, x, -.3, 1.9); }
    // Oyuncular
    const Yv = o.yavru = ibikli({ bas: 1.22, yavru: true }); Yv.userData.s = .56; Yv.scale.setScalar(.56); Yv.visible = false; o.ekle(Yv, 7.2, .5, -.55);
    const D = o.D = { uzun: uzun(1), kisa: kisa(-1), anne: ibikli({}), kopru: kopru() }; o.canli = [Yv, ...Object.values(D)]; o.r.add(D.kopru); o.dur = (g, x, y, z, s = g.scale.x) => { g.scale.setScalar(s); g.position.set(x, y + (g.userData.h || 0) * s, z); return g; };
    o.r.add(D.uzun, D.kisa, D.anne); o.dur(D.uzun, 24.45, Y, -1.5, 1); o.dur(D.kisa, 28.95, Y, -.75, 1.1); o.koy(agacik(1.02), 26.85, Y, -1.55);
    const bs = o.hard ? [{ c: MAVI, tur: 'boynuz', tc: 0xf8a86a, s: 'di_boynuz' }, { c: 0xf6d27a, tur: 'tuy', tc: PEMBE, s: 'di_renk' }] : [{ c: 0xf6d27a, tur: 'boynuz', tc: 0xf0956c, s: 'di_boynuz' }, { c: 0xc3a8ee, tur: 'top', tc: 0xffcf6b, s: 'di_top' }]; const yr = shuffle([54.9, 57.6, 60.3]); o.dur(D.anne, yr[0], 0, -1.1, 1.12); o.baska = bs.map((q, i) => { const g = ibikli({ ...q, ofs: i * 2 }); g.userData.soz = q.s; o.r.add(g); o.dur(g, yr[i + 1], 0, -1.1, 1.12); o.canli.push(g); return g; });
    o.every((d, t) => { for (const g of o.canli) if (g.visible && Math.abs(g.position.x + (g === D.kopru ? 40 : 0) - o.P.x) < 16) g.userData.tick(d, t); });
    // Yumurta ve yuvası
    o.koy(yuva(), 7.2, 0, -.6); const E = o.yum = o.ekle(new THREE.Group(), 7.2, .12, -.6), al = kabuk(false), us = grp(E); us.add(kabuk(true)); sikistir(al); sikistir(us); E.add(al); E.scale.setScalar(1.12); E.userData = { us, al, y: [yarik(-1.15, -.3), yarik(-.3, .6), yarik(.6, 1.45)].map(q => { q.visible = false; us.add(q); return q; }) };
    // Yavru, Aren'in izinden gelir
    const iz = []; let ad = false; Object.assign(Yv.userData, { takip: false, zx: .75 }); o.yavruSal = () => { iz.length = 0; iz.push([Yv.position.x, o.zeminY(Yv.position.x)]); ad = false; Yv.userData.takip = true; };
    o.every(dt => { const u = Yv.userData, P = o.P; if (!u.takip) return; const l = iz.at(-1); if (!ad) { if (P.x < Yv.position.x + .4) { u.hiz *= .9; return; } ad = true; } if (Math.hypot(l[0] - P.x, l[1] - P.y) > .06) { iz.push([P.x, P.y]); if (iz.length > 300) iz.shift(); } let d = 0, i = iz.length - 1; while (i > 0 && d < 2.45) { d += Math.hypot(iz[i][0] - iz[i - 1][0], iz[i][1] - iz[i - 1][1]); i--; } let kh = 0; if (d >= 2.4) { const q = iz[i], k = 1 - Math.exp(-dt * 8), x = Yv.position.x, nx = x + (q[0] - x) * k; kh = Math.min(1, Math.abs(nx - x) / dt / 2.6); Yv.position.x = nx; Yv.position.y += (q[1] + u.h * u.s - Yv.position.y) * k; Yv.position.z += (.62 - Yv.position.z) * k * .5; } u.hiz += (kh - u.hiz) * Math.min(1, dt * 10); Yv.rotation.y += ((kh > .1 ? 1.1 : .25) - Yv.rotation.y) * Math.min(1, dt * 8); });
    o.yavruGit = async (x, y, z, sn = 1, ry = .3) => { const u = Yv.userData; u.takip = false; const a = Yv.position.clone(), b = V(x, y + u.h * u.s, z), yy = Math.sign(x - a.x) * 1.1; await anim(sn, k => { Yv.position.lerpVectors(a, b, k); u.hiz = k < .95 ? 1 : 0; Yv.rotation.y += ((k < .9 ? yy : ry) - Yv.rotation.y) * .15; }, ease.lin); u.hiz = 0; await anim(.25, k => { Yv.rotation.y += (ry - Yv.rotation.y) * k; }); };
    // Yol sürprizleri: çalıdan minik dinozor, köpüren sıcak su
    const c1 = o.ekle(sikistir(cali(1.2, 0x8fd3a0)), 1.4, 0, -1.6), m1 = o.ekle(kisa(1, 0xf9c98c, .1), 1.4, .4, -2); m1.scale.setScalar(.55); m1.visible = false; o.canli.push(m1); o.surpriz(c1, () => { sfx.good(); m1.visible = true; m1.userData.bag = 1.2; hop(c1, .12); anim(1.7, q => { m1.position.y = .35 + Math.sin(q * Math.PI) * 1.15; }).then(() => { m1.visible = false; }); });
    const su = o.ekle(new THREE.Group(), 49.2, 0, -1.4); parca(su, new THREE.TorusGeometry(.55, .2, 12, 24), 0xe9c4ac, [0, .08, 0], [1.571, 0, 0]); top(su, .5, 0xa6e4e8, [0, .08, 0], [1, .12, 1]); sikistir(su); o.surpriz(su, () => { sfx.splash(); wiggle(su, .08); for (let i = 0; i < 6; i++) wait(i * .12).then(() => emit('bub', V(49.2, .4, -1.3), 5, { size: .17, up: 2.6, speed: .8, g: .6, life: 1.6 })); });
    o.yildiz([-1.4, 1.2], [1.2, 1.2], [3.2, 1.2], [11, 2.3], [13.3, 2.1], [15.6, 2.6], [18.2, 1.8], [20, 1.8], [32.2, 1.8], [35.2, yol(35.2) + 1.2], [36.8, yol(36.8) + 1.2], [38.4, yol(38.4) + 1.2], [48.4, 1.2], [50.4, 1.2], [62.6, 1.2], [64.2, 1.2]);
    o.plat.push({ x0: K0, x1: K1, y: yol });
  },
  async oyna(o) {
    const { D, yavru: Y, P } = o, S = K.scope, E = o.yum.userData, y2 = .6, kalp = (p, n = 8) => emit('ball', p, n, { colors: [0xff9fb8, 0xffc4d2, 0xfff0f4], size: .1, up: 1.4, speed: .9, g: -.3, life: 1.1, spread: .5 });
    const yuru = x => { const p = o.yuru(x); P.hedef = x + 2; return p; }; // ipucu hedefin ötesini gösterir: Aren'e çok yakın dokunuş zıplama sayılıyor
    instruct('di_yuru'); await yuru(4.9);
    // 1) Yumurta: her dokunuşta biraz daha çatlar
    let tik = true; o.every((d, t) => { if (tik) { const k = Math.max(0, Math.sin(t * 2.2)) ** 4; o.yum.rotation.z = Math.sin(t * 34) * .035 * k; } }); (async () => { while (tik) { sfx.turn(); await wait(1.45); } })();
    await o.odak([5.95, 1.4, 0], 6.9, 3.7); await tell('di_yumurta'); instruct('di_tikla');
    await new Promise(res => { let n = 0, son = -9; const m = V(7.2, 1, 0); S.hint = () => m; S.input = { down(x, y) { const q = toScreen(m); if (Math.hypot(q.x - x, q.y - y) > 230 || K.time.t - son < .75) return; son = K.time.t; E.y[n].visible = true; n++; sfx.rock(); cue('n' + n); wiggle(o.yum, .12); hop(o.yum, .14, .35); emit('ball', V(7.2, 1.2, .2), 7, { colors: [0xfff3df, 0xf9bfa6], size: .06, speed: 1.6 }); if (n === 3) { stop(); tik = false; wait(.9).then(res); } } }; });
    sfx.win(); o.dur(Y, 7.2, .1, -.6, .3); Y.visible = true; const us = E.us; E.y.forEach(q => { q.visible = false; }); emit('ball', V(7.2, 1.3, .2), 16, { colors: [0xfff3df, 0xf9bfa6, 0xffffff], size: .07, speed: 2.4 }); anim(.9, k => { us.position.set(k * 1.15, Math.sin(k * 2.6) * 1.1 - k * .75, -k * .75); us.rotation.z = -k * 2.2; }, ease.lin); Y.userData.bag = 1.4;
    await anim(.8, k => o.dur(Y, 7.2, .1 + k * .42, -.58, .3 + k * .26), ease.back); o.poz('cheer'); await tell('di_cikti'); o.poz('idle');
    // Yavruyu sev
    await anim(.7, k => { Y.position.set(7.2 - k * .55, .52 + .644 + (-.52) * k + Math.sin(k * 3.14) * .7, -.58 + k * 1.35); }, ease.lin); sfx.land(); await o.odak([5.75, 1.45, 0], 5.6, 3.5); instruct('di_oksa'); let kt = 0;
    const sev = o.surt(Y, .75, k => { Y.rotation.z = Math.sin(K.time.t * 8) * .07; if (K.time.t - kt > .28) { kt = K.time.t; kalp(wp(Y).add(V(0, .7, .3)), 3); sfx.star(k * 7 | 0); } }, { px: 230 }), { down: bs, move: mv } = S.input; S.input.down = (x, y) => { bs(x, y); for (const q of [.05, 0]) if (S.input) mv(x + q * innerWidth, y); }; await sev; Y.rotation.z = 0; Y.userData.bag = 1; hop(Y, .4); await tell('di_sevdi'); o.yavruSal();
    let kp = false; const ku = o.every(() => { if (!kp && P.x > 8.6) { kp = true; cue('di_kaplum'); ku(); } }); o.kam.h = 6.8; await yuru(22.2); o.kam.h = 5.4;
    // 2) Uzun yüksekten, kısa alçaktan yer: önce göster
    o.yavruGit(23.35, y2, .85, .8, .5); await o.odak([25.75, 3.3, 0], 10.6, 5.7); const YA = [[25.95, 3.75], [27.75, 3.75], [26.85, 3.55]], OT = [[25.65, 1], [27.25, 1], [26.45, 1.05]], agz = d => wp(d.userData.kafa).add(V(0, -.15, .75)), yedi = (g, d, son) => { const u = d.userData, h = agz(d), a = g.position.clone(), s = g.scale.x; return anim(.45, k => { g.position.lerpVectors(a, h, k); g.scale.setScalar(s * (1 - k * .55)); }).then(() => { u.ye = 1.3; sfx.scrub(); emit('ball', h, 7, { colors: [0x8fd08c, 0xc3e58f], size: .05, speed: 1.1, life: .6 }); anim(.5, k => g.scale.setScalar(Math.max(.001, s * .45 * (1 - k)))).then(() => { g.visible = false; son?.(); }); }); };
    const koy = (t, x, y, z = .55) => { const g = o.ekle(t === 'yaprak' ? dalYaprak() : otDemet(), x, y, z); g.userData.key = t; pop(g, .5, 1); return g; };
    const g1 = koy('yaprak', ...YA[0]), g2 = koy('ot', ...OT[1]); D.uzun.userData.egil = .1; hop(D.uzun, .12); wait(1.6).then(() => yedi(g1, D.uzun)); await tell('di_uzun'); D.uzun.userData.egil = 0; hop(D.kisa, .18); wait(1.6).then(() => yedi(g2, D.kisa)); await tell('di_kisa'); await wait(.6);
    // sonra çocuk götürür
    const ver = l => yedir(o, l.map(([t, q]) => koy(t, ...q)), { yaprak: D.uzun, ot: D.kisa }, agz, yedi);
    if (!o.hard) { instruct('di_ver_yaprak'); await ver([['yaprak', YA[2]]]); instruct('di_ver_ot'); await ver([['ot', OT[2]]]); }
    instruct(o.hard ? 'di_besle_zor' : 'di_besle'); await ver((o.hard ? [0, 1, 2] : [0, 1]).flatMap(i => [['yaprak', YA[i]], ['ot', OT[i]]]));
    // yavrunun meyvesi: kim uzanır?
    const m = o.ekle(meyve(), 26.5, 4.5, .45); pop(m, .5, 1.25); wait(.3).then(() => { Y.userData.bag = 1.2; hop(Y, .3); }); await tell('di_ac'); instruct('di_kim'); await secD([D.uzun, D.kisa], D.uzun, () => 'di_kim_yanlis');
    D.uzun.userData.egil = .2; await wait(.5); await to(m.position, agz(D.uzun), .5); sfx.pick(); D.uzun.userData.egil = .12; await wait(.4); await arc(m, wp(Y.userData.kafa).add(V(.05, -.1, .45)), .9, .5); D.uzun.userData.egil = 0; Y.userData.ye = 2; sfx.scrub(); anim(1, k => m.scale.setScalar(Math.max(.001, 1.25 * (1 - k)))).then(() => { m.visible = false; }); kalp(wp(Y).add(V(0, .6, .3))); o.poz('cheer', 1.8); await tell('di_doydu');
    // 3) Kuyruktan tırman, boyundan kay
    o.yavruSal(); let kq = false; const kb = o.every(() => { if (!kq && P.x > 30.4) { kq = true; cue('di_kuyruk'); kb(); } }); await yuru(39);
    await o.odak([42, 2.3, 0], 10.4, 5.4); await sus(); instruct('di_kay'); P.yon = 1;
    await new Promise(res => { S.hint = () => ({ from: V(P.x + .9, P.y + .9, .3), to: V(43.6, 1.6, .3) }); let a = null; const git = () => { stop(); res(); }; S.input = { down(x, y) { a = [x, y]; }, move(x, y) { if (a && Math.hypot(x - a[0], y - a[1]) > 26) git(); }, up() { if (a) git(); }, cancel() { a = null; } }; });
    sfx.whoosh(); D.kopru.userData.talking = true; const x0 = P.x, A = o.aren, otur = o.every(() => { const k = P.hava ? 1 - yum(.74, .84, P.hava.t / P.hava.T) : 0; A.userData.legs.forEach(l => { l.rotation.x += (-1.4 - l.rotation.x) * k; }); A.position.y -= .52 * k; }); o.takip(); let kz = 0; await new Promise(res => { P.hava = { t: 0, T: 2.3, f: k => { if (k < .8) { const q = (k / .8) ** 1.6; P.x = x0 + (K1 - x0) * q; P.y = yol(P.x); if (k - kz > .12) { kz = k; sfx.star(7 - k * 8 | 0); emit('ball', V(P.x - .3, P.y + .1, .3), 3, { colors: [0xffffff, 0xe6defc], size: .08, speed: .8, life: .5, g: 1 }); } } else { const q = (k - .8) / .2; P.x = K1 + 2.6 * q; P.y = yol(K1) * (1 - q) + Math.sin(q * 3.14) * .55; } }, son: () => { P.x = K1 + 2.6; P.y = 0; P.ust = o.plat[2]; sfx.land(); otur(); sparkle(V(P.x, .3, .3), 16); res(); } }; });
    D.kopru.userData.talking = false; o.poz('cheer', 1.6); await tell('di_alcak'); await yuru(51.9);
    // 4) Annesi kim?
    o.yavruGit(53, 0, .9, 1, .25); await o.odak([56, 1.95, 0], 10.7, 4.6); hop(Y, .3); Y.userData.bag = 1; await tell('di_anne'); instruct('di_hangi'); await secD([D.anne, ...o.baska], D.anne, g => g.userData.soz);
    D.anne.userData.bag = 1; await tell('di_buldu'); const ax = D.anne.position.x; o.odak([ax - .3, 1.75, 0], 5.4, 4); await o.yavruGit(ax - .12, 0, .12, 1.1, .1); D.anne.userData.saril = 1; Y.userData.kr.y = 0; anim(.8, k => { D.anne.userData.kr.x = k * .3; Y.position.y = .644 + k * .12; }); for (let i = 0; i < 4; i++) wait(i * .5).then(() => kalp(V(ax, 1.9, .9), 6)); sfx.win(); o.poz('cheer'); await tell('di_saril'); o.poz('idle'); await wait(.6);
    D.anne.userData.saril = 0; D.anne.userData.kr.x = 0; Y.position.y = .644; for (const g of o.baska) g.userData.bag = 1;
    // Final: herkes kendi sesiyle, sonra dans. Dostlar önden gidip bekler
    o.dur(D.uzun, 72.2, 0, -2.6, 1.02); o.dur(D.kisa, 73.1, 0, -.3, 1.05); o.takip(); anim(2.4, k => { o.dur(D.anne, ax + (70 - ax) * k, 0, -1.1 + .1 * k); D.anne.rotation.y = k < .93 ? 1.1 : 1.1 * (1 - k) / .07 - .1; D.anne.userData.hiz = k < .95 ? 1 : 0; }, ease.lin); o.yavruGit(68.3, 0, .7, 2.6, .1); await wait(1.3); await yuru(66);
    await o.odak([69.4, 2.05, 0], 10.4, 5.1); instruct('di_koro'); await koro(o, [[D.uzun, 'uzun', () => { sfx.pump(0); sfx.whoosh(); }], [D.kisa, 'kisa', () => { sfx.drum(); sfx.rock(); }], [D.anne, 'anne', () => sfx.horn()], [Y, 'yavru', () => { sfx.pump(6); sfx.meow(); }]]);
    await tell('di_dans'); const hep = [D.uzun, D.kisa, D.anne, Y]; hep.forEach(g => { g.userData.dans = 1; g.userData.bag = 3.4; }); o.poz('cheer'); K.confetti(); for (let i = 0; i < 12; i++) { sfx.star([0, 2, 4, 2, 0, 4, 5, 7, 5, 4, 2, 0][i]); if (i % 2) sfx.drum(); await wait(.3); } sfx.win(); await tell('di_son'); hep.forEach(g => { g.userData.dans = 0; }); o.poz('idle'); return Y;
  }
};
const sus = async () => { while (talk.on) await wait(.2); };
// Parmağın altındaki dinozor: gövdesinin her yeri sayılır
function tikla(x, y, l, px = 0) {
  let q = K.hit(x, y, l)?.object; while (q && !l.includes(q)) q = q.parent; if (q) return q;
  let e = px * Math.max(1, Math.min(innerWidth, innerHeight) / 800); for (const g of l) for (const p of [wp(g), wp(g.userData.kafa)]) { const s = toScreen(p), d = Math.hypot(s.x - x, s.y - y); if (d < e) { e = d; q = g; } } return q || null;
}
// Doğru dinozoru seç; yanlisSoz(g) ne seçtiğini adlandırır, hızlı dokunuşlar sözü bölmez
const secD = (l, dogru, yanlisSoz) => new Promise(res => {
  const S = K.scope; let n = 0, son = -9; S.hint = () => wp(dogru.userData.kafa).add(V(0, 0, .5));
  S.input = { down(x, y) { const g = tikla(x, y, l, 120); if (!g) return; if (g === dogru) { stop(); sfx.good(); sparkle(wp(g.userData.kafa).add(V(0, .3, .6)), 18); hop(g, .3); return res(g); } const z = yanlisSoz(g); if (K.time.t - son < .6 || (talk.on && talk.id === z)) return; son = K.time.t; K.idle.help = son + 6; sfx.nope(); wiggle(g, .1); cue(z); if (++n > 1) hop(dogru, .35); } };
});
// Yiyeceği sürükle (ya da önce yiyeceğe, sonra dinozora dokun): yanlış dinozorda yiyecek yerine döner
function yedir(o, l, hedef, agz, yedi) {
  const S = K.scope, kal = [...l], D = Object.values(hedef); return new Promise(res => {
    let g = null, a = null, yol = 0, sec = null; const geri = q => to(q.position, q.userData.ev, .35, ease.back); for (const q of l) q.userData.ev = q.position.clone();
    const ver = (q, d) => { sec = null; if (hedef[q.userData.key] !== d) { sfx.nope(); K.idle.help = K.time.t + 6; wiggle(d, .06); geri(q); cue(`di_${q.userData.key}_yanlis`); return; } kal.splice(kal.indexOf(q), 1); sfx.good(); cue('di_' + q.userData.key); const bit = !kal.length; if (bit) stop(); yedi(q, d); hop(d, .12); if (bit) (async () => { await wait(1.9); await sus(); res(); })(); };
    const kime = (x, y, px) => { let b = null, e = px * Math.max(1, Math.min(innerWidth, innerHeight) / 800); for (const d of D) { const q = toScreen(agz(d)), w = Math.hypot(q.x - x, q.y - y); if (w < e) { e = w; b = d; } } return b || tikla(x, y, D); };
    S.hint = () => { const q = g || sec || kal[0]; return q && { from: wp(q), to: agz(hedef[q.userData.key]) }; };
    S.input = { down(x, y) { const yk = nearest(x, y, kal, 100), sy = yk && toScreen(wp(yk)), d = sec && !(sy && Math.hypot(sy.x - x, sy.y - y) < 60) && kime(x, y, 150); if (d) return ver(sec, d); g = yk; if (!g) return; sfx.pick(); a = [x, y]; yol = 0; g.scale.setScalar(1.18); }, move(x, y) { if (!g) return; yol = Math.max(yol, Math.hypot(x - a[0], y - a[1])); if (yol < 9) return; const p = onPlane(x, y, V(0, 0, 1.1), V(0, 0, 1)); if (p) g.position.copy(p).add(V(0, .15, 0)); }, up(x, y) { const q = g; g = null; if (!q) return; q.scale.setScalar(1); if (yol < 26) { sec = q; geri(q); hop(q, .15); return; } const d = kime(x, y, 165); d ? ver(q, d) : geri(q); }, cancel() { if (g) { g.scale.setScalar(1); geri(g); } g = null; } };
  });
}
// Her dokunulan dinozor kendi sesini çıkarır; dördü de söyleyince biter
function koro(o, l) { const S = K.scope, kal = new Set(l); return new Promise(res => { const h = q => wp(q[0].userData.kafa).add(V(0, 0, .5)); S.hint = () => { const q = [...kal][0]; return q && h(q); }; S.input = { down(x, y) { const v = tikla(x, y, l.map(q => q[0]), 130), b = l.find(q => q[0] === v); if (!b) return; b[2](); cue('di_s_' + b[1]); b[0].userData.bag = 1.1; hop(b[0], .35); emit('ball', h(b).add(V(0, .4, .2)), 8, { colors: [0xffd98a, 0xff9fb8, 0x9fdfe0], size: .1, up: 1.8, speed: 1.2, g: 1 }); kal.delete(b); if (!kal.size) { stop(); wait(1.5).then(res); } } }; }); }
