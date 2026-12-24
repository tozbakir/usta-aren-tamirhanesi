// Kediba: Aren'in oyuncak tekir kedisi. Kıvırcık turuncu peluş, beyaz yanak ve göğüs, simli turkuaz gözler, kırmızı tasma.
import { THREE } from './core.js';
import { mesh, grp, sph, tor, tube, mat, V, alive, G, ortakla, sikistir, hlM } from './models.js';
const TURUNCU = new THREE.Color(0xdf8433), KOYU = new THREE.Color(0xc64f10), AK = new THREE.Color(0xfffcf5), krem = mat(0xecd8bd, { roughness: .95 }), tur = mat(0xdf8433, { roughness: 1 });
const PAY = 1.2, plus = new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setScalar(PAY), vertexColors: true, roughness: 1, sheen: .5, sheenRoughness: .7, sheenColor: 0xffd9b0 }); // köşe rengi 8 bitlik ve PAY'a bölünmüş saklanır (parlak tüyler 1'i aşar)
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const bant = (q, m, w) => Math.exp(-(((q - m) / w) ** 2)); // yumuşak koyu şerit
// Peluş yüzey: taban + yüzeye dikilmiş yüzlerce küçük lüle. Köşeler l dizilerine eklenir: önce taban, sonra tüyler
const lule = new THREE.OctahedronGeometry(1, 0).attributes, LP = lule.position.array, LN = lule.normal.array;
function pelus(ad, base, renk, n, r, bos) {
  n = Math.round(n * 2.1); r *= .66; let sd = ad.length * 97 + 13; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const B = base.index ? base.toNonIndexed() : base, P = B.attributes.position, N = B.attributes.normal, k = new THREE.Color(), tp = base.attributes.position, c0 = [];
  const ren = p => { const [ak, ko] = renk(p); return k.copy(TURUNCU).lerp(KOYU, Math.min(1, ko)).lerp(AK, Math.min(1, ak)); }, p = V(0, 0, 0), q = V(0, 0, 0); for (let i = 0; i < tp.count; i++) c0.push(...ren(p.fromBufferAttribute(tp, i)).toArray());
  const T = P.count / 3, al = new Float32Array(T); let top = 0; const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0); for (let i = 0; i < T; i++) { a.fromBufferAttribute(P, i * 3); b.fromBufferAttribute(P, i * 3 + 1); c.fromBufferAttribute(P, i * 3 + 2); top += b.sub(a).cross(c.sub(a)).length(); al[i] = top; }
  const ix = base.index ? [...base.index.array] : Array.from({ length: tp.count }, (_, i) => i), tuy = { p: [], n: [], c: [] }, Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), Mx = new THREE.Matrix4(), Nx = new THREE.Matrix3(), S = V(0, 0, 0), nn = V(0, 0, 0), Y = V(0, 1, 0);
  for (let j = 0; j < n; j++) { const h = rn() * top; let lo = 0, hi = T - 1; while (lo < hi) { const m = (lo + hi) >> 1; al[m] < h ? lo = m + 1 : hi = m; } let u = rn(), v = rn(); if (u + v > 1) { u = 1 - u; v = 1 - v; } a.fromBufferAttribute(P, lo * 3); b.fromBufferAttribute(P, lo * 3 + 1); c.fromBufferAttribute(P, lo * 3 + 2); p.copy(a).addScaledVector(q.copy(b).sub(a), u).addScaledVector(q.copy(c).sub(a), v); nn.fromBufferAttribute(N, lo * 3).normalize(); if (bos?.(p)) continue;
    const z = r * (.75 + rn() * .6); Q.setFromUnitVectors(Y, nn).multiply(Q2.setFromEuler(E.set(rn() * 1.4 - .7, rn() * 6.3, rn() * 1.4 - .7))); Mx.compose(q.copy(p).addScaledVector(nn, z * .25), Q, S.set(z * .75, z * 1.25, z * .75)); Nx.getNormalMatrix(Mx);
    const t = .84 + rn() * .3, rk = ren(p).multiplyScalar(t); for (let i = 0; i < LP.length; i += 3) { a.fromArray(LP, i).applyMatrix4(Mx); b.fromArray(LN, i).applyNormalMatrix(Nx).multiplyScalar(.28).add(nn).normalize(); tuy.p.push(a.x, a.y, a.z); tuy.n.push(b.x, b.y, b.z); tuy.c.push(rk.r, rk.g, rk.b); } }
  return { taban: { p: tp.array, n: base.attributes.normal.array, c: c0, ix }, tuy };
}
// Pelüşleri [pelus, yer, dönüş] tek geometride toplar: Int8 normal, 8 bit renk. Tabanlar sıralamanın başındadır, gölge geçişi yalnız onları çizer
function kumas(l) {
  const say = l.reduce((s, [k]) => s + (k.taban.p.length + k.tuy.p.length) / 3, 0), P = new Float32Array(say * 3), N = new Int8Array(say * 4), C = new Uint8Array(say * 4).fill(255), ix = [], M = new THREE.Matrix4(), v = V(0, 0, 0); let o = 0, golge = 0;
  for (const bol of ['taban', 'tuy']) { for (const [k, at = [0, 0, 0], r = [0, 0, 0]] of l) { const { p, n, c, ix: t } = k[bol], m = p.length / 3; M.makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...at);
    for (let i = 0; i < m; i++) { v.fromArray(p, i * 3).applyMatrix4(M).toArray(P, (o + i) * 3); v.fromArray(n, i * 3).transformDirection(M); for (let j = 0; j < 3; j++) { N[(o + i) * 4 + j] = Math.round(v.getComponent(j) * 127); C[(o + i) * 4 + j] = Math.round(Math.min(1, c[i * 3 + j] / PAY) * 255); } if (!t) ix.push(o + i); }
    if (t) for (const i of t) ix.push(o + i); o += m; } golge ||= ix.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  g.setIndex(new THREE.BufferAttribute(new (say > 65535 ? Uint32Array : Uint16Array)(ix), 1)); g.userData.golge = golge; return g;
}
const golgeOnce = (r, o, c, sc, g) => g.setDrawRange(0, g.userData.golge), golgeSonra = (r, o, c, sc, g) => g.setDrawRange(0, Infinity);
const kure = (x, y, z, a = 40, b = 28) => new THREE.SphereGeometry(1, a, b).scale(x, y, z);
const iris = new THREE.MeshPhysicalMaterial({ color: 0x22a5bd, roughness: .3, clearcoat: 1, emissive: 0x0f7f95, emissiveIntensity: .35 }), bebek = new THREE.MeshPhysicalMaterial({ color: 0x15131a, roughness: .06, clearcoat: 1 }), sim = new THREE.MeshBasicMaterial({ color: 0xc8f6ff });
function goz(r) {
  const g = new THREE.Group(), ball = grp(g);
  mesh(G('kg', () => new THREE.SphereGeometry(r, 32, 24)), iris, [0, 0, 0], null, ball); mesh(G('kb', () => new THREE.SphereGeometry(r * 1.012, 32, 12, 0, 6.2832, 0, .585).rotateX(Math.PI / 2)), bebek, [0, 0, 0], null, ball);
  for (let i = 0; i < 18; i++) { const t = i * .349, w = .61 + (i * .618 % 1) * .08; sph(r * .025, sim, [Math.sin(w) * Math.cos(t) * r * 1.01, Math.sin(w) * Math.sin(t) * r * 1.01, Math.cos(w) * r * 1.01], null, ball); }
  sikistir(ball, [], 'kedisim'); const hl = grp(g); sph(r * .1, hlM, [r * .17, r * .22, r * .95], null, hl); sph(r * .045, hlM, [-r * .17, -r * .18, r * .98], null, hl); sikistir(hl, [], 'kediisik');
  const half = G('kk', () => new THREE.SphereGeometry(r * 1.07, 28, 14, 0, 6.2832, 0, Math.PI / 2)), L = mesh(half, tur, [0, 0, 0], null, g), D = mesh(half, tur, [0, 0, 0], null, g); g.traverse(o => o.castShadow = false);
  g.userData = { ball, set(o) { L.rotation.x = -1.25 + (1 - o) * 1.4; D.rotation.x = Math.PI + 1.2 - (1 - o) * .95; } }; g.userData.set(1); return g;
}
function agiz() { // dikişli gülümseme; konuşurken açılır
  const g = new THREE.Group(), ip = mat(0xb4545a, { roughness: .9 }), sus = grp(g), ac = grp(g, [0, -.055, .005]); tube([[0, .055, 0], [0, 0, .006]], .008, ip, sus, 4); for (const s of [-1, 1]) tube([[0, 0, .006], [s * .05, -.028, .002], [s * .1, -.012, -.012], [s * .125, .018, -.026]], .008, ip, sus, 12);
  sph(.06, mat(0x7a2a34), [0, 0, 0], [1.15, 1, .3], ac); sph(.035, mat(0xff8d98), [0, -.025, .012], [1.1, .6, .35], ac); g.traverse(o => o.castShadow = false);
  const u = g.userData = { mood: 1, talk: 0, upd() { ac.visible = u.talk > .05; ac.scale.y = .4 + u.talk; sus.scale.y = u.mood < 0 ? -1 : 1; } }; u.upd(); return sikistir(g, [], 'kediagiz');
}
export const makeKediba = ortakla((tasma = mat(0xd42a3a, { roughness: .7 })) => {
  const g = new THREE.Group(), b = grp(g), gv = grp(b, [0, .56, -.3]), M = (ad, l, p, at = [0, 0, 0]) => { const o = mesh(G('kedi' + ad, () => kumas(l())), plus, at, null, p); o.onBeforeShadow = golgeOnce; o.onAfterShadow = golgeSonra; return o; };
  // Gövde: sırtta koyu şeritler, göğüs ve karın beyaz
  M('govde', () => [[pelus('govde', kure(.36, .36, .56), p => [Math.max(sm(.3, .44, p.z) * sm(.2, .13, Math.abs(p.x)) * sm(.3, .2, p.y), sm(-.24, -.31, p.y)), [-.42, -.22, -.02, .2].reduce((s, m) => s + bant(p.z + p.y * .12, m, .05), 0)], 620, .036)], [pelus('gogus', kure(.2, .3, .16), () => [1, 0], 150, .034), [0, .02, .44], [-.15, 0, 0]]], gv);
  // Bacaklar
  const bacak = (s, on) => { const q = grp(b, [s * .21, .47, on ? .06 : -.6]); M('bacak', () => [[pelus('bacak', new THREE.CapsuleGeometry(.145, .26, 8, 22).translate(0, -.2, 0), p => [0, [-.08, -.22, -.34].reduce((t, m) => t + bant(p.y, m, .03) * .75, 0)], 170, .032)], [pelus('pati', kure(.165, .125, .21), p => [0, bant(p.z, .06, .05) * .6], 150, .032), [0, -.345, .07]]], q); sph(.12, krem, [0, -.44, .08], [1, .25, 1.2], q); return q; }, on = [-1, 1].map(s => bacak(s, true)); for (const s of [-1, 1]) bacak(s, false);
  // Kuyruk: arkadan yukarı
  let q = grp(gv, [0, .2, -.46], [-.75, 0, 0]); const kuy = [q]; for (let i = 0; i < 5; i++) { M('kuyruk' + i % 2, () => [[pelus('kuyruk' + (i % 2), kure(.088, .11, .088, 20, 14), () => [0, i % 2 ? .75 : 0], 60, .03)]], q, [0, .06, 0]); if (i < 4) { q = grp(q, [0, .125, 0]); kuy.push(q); } }
  // Kafa: geniş, basık; göz altından itibaren beyaz
  const head = grp(b, [0, 1.06, .2]);
  M('kafa', () => [[pelus('kafa', kure(.55, .455, .45, 56, 40), p => { const e = -.075 + sm(.2, .5, Math.abs(p.x)) * .03; return [p.z > -.3 ? sm(e + .012, e - .03, p.y) : sm(-.3, -.36, p.y), bant(p.y, .335 - Math.abs(p.x) * .12, .035) * .95 + (p.z < .28 ? bant(p.y, .1, .03) + bant(p.y, .22, .025) : 0) * sm(.36, .44, Math.hypot(p.x, Math.min(0, p.z))) * .8 + bant(p.y, .02, .03) * sm(.4, .46, Math.abs(p.x)) * .8]; }, 1150, .036, p => p.z > 0 && (Math.hypot(Math.abs(p.x) - .245, p.y - .035) < .098 || Math.hypot(p.x / 1.08, (p.y + .135) / .88) < .2))]], head);
  for (const s of [-1, 1]) { const e = grp(head, [s * .39, .31, -.02], [0, s * .3, -s * .62]); const sh = new THREE.Shape(); sh.moveTo(-.17, -.08); sh.quadraticCurveTo(-.13, .2, 0, .27); sh.quadraticCurveTo(.13, .2, .17, -.08); sh.closePath(); const gm = (d, bv) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 4, curveSegments: 14 }); M('kulak', () => [[pelus('kulak', gm(.03, .03), () => [0, 0], 120, .026)]], e, [0, 0, -.05]); const ic = mesh(G('kulakic', () => gm(.01, .012)), krem, [0, .005, .02], null, e); ic.scale.set(.92, .92, 1); }
  const eyes = [-1, 1].map(s => { const e = goz(.176); e.position.set(s * .225, .035, .26); e.rotation.y = s * .33; head.add(e); return e; });
  sph(.235, krem, [0, -.135, .33], [1.08, .88, .72], head); const br = grp(head, [0, -.055, .487]); const bs = new THREE.Shape(); bs.moveTo(-.055, .03); bs.quadraticCurveTo(0, .05, .055, .03); bs.quadraticCurveTo(.075, .01, .045, -.018); bs.quadraticCurveTo(0, -.06, -.045, -.018); bs.quadraticCurveTo(-.075, .01, -.055, .03); mesh(G('kediburun', () => new THREE.ExtrudeGeometry(bs, { depth: .015, bevelEnabled: true, bevelThickness: .02, bevelSize: .016, bevelSegments: 5, curveSegments: 12 })), mat(0xffa294, { roughness: .35 }), [0, 0, -.005], [-.12, 0, 0], br);
  const mo = agiz(); mo.position.set(0, -.18, .502); mo.rotation.x = .18; head.add(mo);
  const f = grp(b, [0, .72, .16], [.32, 0, 0]); tor(.31, .05, tasma, [0, 0, 0], [1.571, 0, 0], f).scale.z = 1.3; sph(.052, mat(0xffc42e, { roughness: .3, metalness: .3 }), [0, -.05, .345], null, f);
  alive(g, eyes, mo); const u = g.userData, base = u.tick; let kal = 0; u.yuz = [eyes, mo]; u.kafa = head;
  u.oyna = (dt, t) => {
    const c = u.pose === 'cheer', w = u.pose === 'wave'; kal += ((c ? 1 : 0) - kal) * Math.min(1, dt * 6); b.position.y = c ? Math.abs(Math.sin(t * 5)) * .13 : 0; b.rotation.x = -kal * .28; b.position.z = kal * -.1; gv.scale.y = 1 + Math.sin(t * 2.4) * .014;
    head.rotation.set(kal * .2 + (u.talking ? Math.sin(t * 7) * .04 : 0), Math.sin(t * .7) * .06, .05 + Math.sin(t * 1.3) * .06);
    on.forEach((a, i) => { const s = i ? 1 : -1, y = c || (w && i); a.rotation.x += ((y ? -1.75 : 0) - a.rotation.x) * Math.min(1, dt * 8 || 1); a.rotation.z = y ? s * (.45 + Math.sin(t * (c ? 11 : 7)) * .28) : 0; });
    kuy.forEach((n, i) => { n.rotation.z = Math.sin(t * 2.4 - i * .5) * .13; if (i) n.rotation.x = .1; });
  }; u.tick = (dt, t) => { base(dt, t); u.oyna(dt, t); }; u.tick(.001, 0); return g;
});
