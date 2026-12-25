// Usta Aren: yontulmuş yüz, kapaklı gözler, saç tutamları, eklemli kollar
import { THREE } from './core.js';
import { V, G, ortakla, sikistir, hlM, mesh, rbox, sph, cyl, cap, tor, tube, grp, mat, ext, label, alive, gold, chrome, steel, white, black } from './models.js';

const skin = new THREE.MeshPhysicalMaterial({ color: 0xffbd92, roughness: .58, sheen: .6, sheenRoughness: .5, sheenColor: 0xff8a5c, emissive: 0xff6a3a, emissiveIntensity: .05 });
const skinIn = mat(0xf09a78, { roughness: .7 }), hairM = mat(0x4a2a17, { roughness: .55 }), hairL = mat(0x6b3f22, { roughness: .5 }), lash = mat(0x2a1710, { roughness: .6 });
const denim = mat(0x2f62c4, { roughness: .85 }), denimL = mat(0x5a8ae0, { roughness: .85 }), shirt = mat(0xff8a2a, { roughness: .8 }), cream = mat(0xfff1da, { roughness: .8 }), capM = mat(0xf0452f, { roughness: .75 }), capD = mat(0xc9331f, { roughness: .75 }), leather = mat(0x8a5230, { roughness: .6 });
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = (x, c, w) => Math.exp(-((x - c) ** 2) / (w * w));

// Birim küreden çocuk başı: dolgun yanak, küçük çene, yumuşak göz çukuru
function face(x, y, z) {
  const f = Math.max(0, z), ax = Math.abs(x); let X = x * .5, Y = y * .5, Z = z * .47;
  X *= 1 + .1 * bump(y, -.3, .32) - .3 * sm(-.5, -1, y); Z *= 1 - .1 * sm(-.55, -1, y);
  Z += f * (.035 * bump(y, -.34, .24) * bump(ax, .46, .28) + .045 * bump(y, -.82, .2) * bump(x, 0, .3) - .05 * bump(y, .1, .24) * bump(ax, .4, .24) + .03 * bump(y, -.16, .16) * bump(x, 0, .2) + .02 * bump(y, .42, .2));
  return V(X, Y, Z);
}
function headGeo() { const g = new THREE.SphereGeometry(1, 72, 56), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const v = face(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v.x, v.y, v.z); const x = p.getX(i) / .5, y = p.getY(i) / .5, k = p.getZ(i) > .05 ? Math.min(1, .75 * Math.exp(-((Math.abs(x) - .64) ** 2 / .045 + (y + .33) ** 2 / .03)) + .3 * Math.exp(-(x * x / .02 + (y + .17) ** 2 / .015))) : 0; col.push(1, 1 - k * .4, 1 - k * .38); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }
// Ucu incelen, kıvrımlı saç tutamı
function lock(pts, r, m, g, flat = .6) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = 14, q = 9; return mesh(G('tutam' + [r, flat, pts], () => {
    const geo = new THREE.TubeGeometry(c, n, r, q), a = geo.attributes.position, o = V(0, 0, 0);
    for (let i = 0; i <= n; i++) { const t = i / n, k = Math.pow(Math.sin(Math.PI * (.12 + .88 * (t * .9 + .1) ** .75 * .98)), .8) * (1 - t * .25); c.getPointAt(t, o); for (let j = 0; j <= q; j++) { const w = i * (q + 1) + j; a.setXYZ(w, o.x + (a.getX(w) - o.x) * k, o.y + (a.getY(w) - o.y) * k, o.z + (a.getZ(w) - o.z) * k * flat); } }
    geo.computeVertexNormals(); return geo;
  }), m, [0, 0, 0], null, g);
}
const wm = new THREE.MeshPhysicalMaterial({ color: 0xfffaf4, roughness: .15, clearcoat: 1 });
function eyeA(s) {
  const g = new THREE.Group(), r = .15, ball = grp(g);
  const cg = (a, k) => G('ag' + [a, k], () => new THREE.SphereGeometry(r * k, 36, 14, 0, 6.2832, 0, a).rotateX(Math.PI / 2));
  mesh(G('ag', () => new THREE.SphereGeometry(r, 36, 26)), wm, [0, 0, 0], null, ball); mesh(cg(.7, 1.008), mat(0x3a1d0c, { roughness: .15 }), [0, 0, 0], null, ball); mesh(cg(.62, 1.014), mat(0x8a4e22, { roughness: .12, emissive: 0x7a3a10, emissiveIntensity: .35 }), [0, 0, 0], null, ball); mesh(cg(.36, 1.022), black, [0, 0, 0], null, ball);
  mesh(G('ah', () => new THREE.SphereGeometry(r * .15, 12, 10)), hlM, [r * .28, r * .36, r * .9], null, g); mesh(G('an', () => new THREE.SphereGeometry(r * .07, 10, 8)), hlM, [-r * .3, -r * .28, r * .92], null, g);
  const half = G('ay', () => new THREE.SphereGeometry(r * 1.09, 32, 16, 0, 6.2832, 0, Math.PI / 2)), U = grp(g), D = grp(g); mesh(half, skin, [0, 0, 0], null, U); mesh(half, skin, [0, 0, 0], null, D);
  // Üst kirpik çizgisi, dışa doğru hafif kalkık
  tor(r * 1.09, r * .052, lash, [0, .003, 0], [Math.PI / 2, 0, 0], U, Math.PI);
  g.userData = { ball, set(o) { U.rotation.set(-.62 + (1 - o) * .8, 0, s * -.05); D.rotation.x = Math.PI + .7 - (1 - o) * .42; } }; g.userData.set(1); g.traverse(q => { q.castShadow = false; }); return sikistir(g, [], 'arengoz');
}
function smile() {
  const g = new THREE.Group(), W = .17, open = grp(g), s = new THREE.Shape(); s.moveTo(-W, .035); s.bezierCurveTo(-W * .5, -.02, W * .5, -.02, W, .035); s.bezierCurveTo(W * .85, -.17, -W * .85, -.17, -W, .035);
  const bend = o => { if (o.geometry.userData.bukuk) return; o.geometry.userData.bukuk = 1; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 * 1.35); o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere(); }; // ağza özel şekiller: depodaki geometri yalnız ilk kuruluşta bükülür
  bend(ext(s, .012, .008, mat(0x7a1c2a, { roughness: .6 }), [0, 0, 0], null, open)); const t = new THREE.Shape(); t.moveTo(-W * .84, .012); t.bezierCurveTo(-W * .45, -.026, W * .45, -.026, W * .84, .012); t.bezierCurveTo(W * .7, -.05, -W * .7, -.05, -W * .84, .012); bend(ext(t, .012, .004, white, [0, .002, .013], null, open));
  const tg = new THREE.Shape(); tg.absellipse(0, -.098, .075, .03, 0, Math.PI * 2); bend(ext(tg, .01, .006, mat(0xff8792, { roughness: .5 }), [0, 0, .008], null, open));
  g.userData = { mood: 1, talk: 0, upd() { const u = g.userData; open.scale.y = u.talk > .05 ? .3 + u.talk * .9 : .82; } }; g.traverse(o => { o.castShadow = false; }); return g;
}
const hm = skin.clone(); hm.vertexColors = true;
export const makeAren = ortakla(() => {
  const g = new THREE.Group(), body = grp(g), hips = grp(body, [0, .74, 0]), legs = [];
  // Bacaklar, kıvrık paça, spor ayakkabı
  for (const s of [-1, 1]) {
    const l = grp(body, [s * .155, .72, 0], [0, s * .16, s * .035]); legs.push(l); mesh(G('bacak', () => new THREE.LatheGeometry([[.001, .1], [.16, .08], [.172, -.05], [.15, -.3], [.145, -.47], [.13, -.5], [.001, -.5]].map(p => new THREE.Vector2(...p)).reverse(), 28)), denim, [0, 0, 0], null, l); tor(.143, .036, denimL, [0, -.45, 0], [Math.PI / 2, 0, 0], l); cyl(.08, .08, .12, cream, [0, -.53, 0], null, l);
    const sh = grp(l, [0, -.61, .05]); sph(.15, capM, [0, .035, .03], [.92, .74, 1.4], sh); rbox(.27, .075, .46, .037, white, [0, -.065, .035], null, sh); sph(.115, white, [0, -.005, .155], [1.05, .6, .85], sh); for (const z of [.03, .085]) cap(.012, .1, white, [0, .125 - (z - .03) * .5, z], [0, 0, Math.PI / 2], sh);
  }
  // Gövde: tişört ve bahçıvan tulumu tek yumuşak profil
  const L = (p, m, y = 0) => { const o = mesh(G('l' + [40, p], () => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 40)), m, [0, y, 0], null, body); o.scale.z = .82; return o; };
  L([[.001, .6], [.2, .6], [.3, .67], [.325, .8], [.31, .94], [.3, .99]], denim); L([[.292, .93], [.292, 1.06], [.262, 1.19], [.18, 1.275], [.105, 1.3], [.001, 1.3]], shirt); tor(.115, .03, cream, [0, 1.292, 0], [Math.PI / 2, 0, 0], body); cyl(.095, .11, .14, skin, [0, 1.33, 0], null, body);
  const bib = rbox(.36, .3, .06, .06, denim, [0, 1.07, .235], [-.11, 0, 0], body); rbox(.21, .14, .035, .03, denimL, [0, 1.05, .272], [-.11, 0, 0], body); const wr = grp(body, [.045, 1.13, .285], [-.1, 0, -.2]); cap(.013, .1, chrome, [0, 0, 0], null, wr); tor(.026, .011, chrome, [0, .085, 0], [0, 0, -.9], wr, 4.7);
  for (const s of [-1, 1]) { tube([[s * .15, 1.19, .245], [s * .185, 1.265, .13], [s * .175, 1.275, -.06], [s * .13, 1.17, -.2], [s * .09, .97, -.262]], .034, denim, body, 18); sph(.034, gold, [s * .15, 1.185, .268], [1, 1, .5], body); }
  // Alet kemeri
  const belt = tor(.318, .036, leather, [0, .845, 0], [Math.PI / 2, 0, 0], body); belt.scale.y = .84; rbox(.1, .085, .04, .02, gold, [0, .845, .275], null, body); rbox(.15, .17, .09, .04, leather, [.27, .77, .13], [0, .9, 0], body); cap(.022, .12, mat(0xffc21a), [.29, .9, .14], [0, 0, -.12], body); rbox(.13, .14, .08, .035, leather, [-.27, .785, .13], [0, -.9, 0], body);
  // Omuz, dirsek, eldivenli el
  const arms = [-1, 1].map(s => {
    const a = grp(body, [s * .262, 1.17, 0]); sph(.115, shirt, [0, 0, 0], null, a); cyl(.108, .122, .17, shirt, [0, -.09, 0], null, a); tor(.114, .02, cream, [0, -.17, 0], [Math.PI / 2, 0, 0], a); cap(.071, .16, skin, [0, -.2, 0], null, a); const e = grp(a, [0, -.31, 0]); sph(.072, skin, [0, 0, 0], null, e); cap(.066, .13, skin, [0, -.09, 0], null, e);
    const h = grp(e, [0, -.25, 0]), gl = mat(0xffd166, { roughness: .75 }); cyl(.095, .08, .08, capM, [0, .055, 0], null, h); sph(.098, gl, [0, -.045, 0], [.8, 1.05, 1], h); for (const [z, r] of [[-.052, 0], [0, 0], [.052, 0]]) cap(.032, .055, gl, [0, -.14, z], [r, 0, 0], h); cap(.031, .05, gl, [-s * .03, -.035, .098], [-.75, 0, 0], h); a.userData.e = e; return a;
  });
  // Baş
  const neck = grp(body, [0, 1.36, 0]), head = grp(neck, [0, .43, .02]); mesh(G('bas', headGeo), hm, [0, 0, 0], null, head);
  for (const s of [-1, 1]) { const e = grp(head, [s * .495, -.045, -.03], [0, s * .35, s * -.12]); sph(.105, skin, [0, 0, 0], [.42, 1.12, .85], e); sph(.068, skinIn, [s * .02, 0, .02], [.42, 1.1, .8], e); }
  const nose = sph(.062, skin, [0, -.085, .487], [1.12, .88, .85], head); sph(.036, skin, [0, -.03, .468], [.8, 1.7, .7], head); nose.castShadow = false;
  for (const s of [-1, 1]) for (const [x, y] of [[0, 0], [.045, .02], [.02, -.03]]) { const p = face(...V(s * (.44 + x * 1.6), -.2 + y * 2, 0).setZ(Math.sqrt(1 - (.44 + x * 1.6) ** 2 - (-.2 + y * 2) ** 2)).toArray()); sph(.0075, mat(0xe08e68), p.toArray(), null, head).castShadow = false; }
  const eyes = [-1, 1].map(s => { const e = eyeA(s); e.position.set(s * .186, .055, .318); e.rotation.y = s * .16; e.scale.set(.98, 1.1, 1); head.add(e); return e; }), brows = [-1, 1].map(s => { const b = grp(head, [s * .19, .228, .432], [0, s * .36, 0]); lock([[-s * .095, -.004, .012], [-s * .02, .026, .014], [s * .06, .022, .004], [s * .115, -.018, -.02]], .027, hairM, b, .7); return b; });
  const mo = smile(); mo.position.set(0, -.205, .478); mo.rotation.x = .3; mo.scale.setScalar(.95); head.add(mo);
  // Saç: ense, şakak ve şapkanın altından taşan perçem
  const back = mesh(G('ense', () => { const q = new THREE.SphereGeometry(.525, 40, 28), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i), x = p.getX(i); const k = z > .06 - y * .1 ? .84 : y < -.24 ? 1 - (-.24 - y) * .75 : 1; p.setXYZ(i, x * k, y * (k < 1 ? .9 : 1), z * k); } q.computeVertexNormals(); return q; }), hairM, [0, .03, -.045], null, head); back.scale.set(1, .96, .93);
  for (const s of [-1, 1]) { lock([[s * .45, .3, .16], [s * .5, .17, .15], [s * .487, .04, .125], [s * .465, -.05, .115]], .062, hairM, head, 1.1); lock([[s * .47, .26, .06], [s * .53, .12, .04], [s * .515, .02, .02]], .06, hairM, head, 1.1); lock([[s * .38, .02, -.28], [s * .41, -.12, -.27], [s * .37, -.24, -.22]], .08, hairM, head, 1); }
  for (const [x, dx, y, m, r] of [[-.33, -.1, .2, hairM, .068], [-.22, -.12, .235, hairL, .072], [-.08, -.13, .24, hairM, .078], [.06, -.12, .245, hairL, .074], [.2, -.08, .26, hairM, .07], [.31, .06, .24, hairM, .064]]) { const z = Math.sqrt(Math.max(.02, .25 - x * x)); lock([[x, .335, z - .15], [x + dx * .25, .32, z - .035], [x + dx * .75, y + .085, z + .012], [x + dx * 1.15, y + .035, z - .004]], r, m, head, .5); }
  for (const [x, z, a] of [[-.12, -.47, -.05], [0, -.5, 0], [.12, -.47, .05]]) lock([[x, -.12, z], [x + a, -.26, z - .01], [x + a * 1.5, -.37, z + .04]], .085, hairM, head, 1);
  // Şapka: hafif yana kaykılmış, panelli, kıvrık siperli
  const hat = grp(head, [0, .275, -.04], [-.19, 0, .05]); mesh(G('sapka', () => { const dg = new THREE.SphereGeometry(.548, 48, 22, 0, 6.2832, 0, Math.PI / 2), p = dg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * .74 * (1 + .07 * bump(p.getZ(i), .28, .22) * (p.getY(i) > .1 ? 1 : 0))); dg.computeVertexNormals(); return dg; }), capM, [0, 0, 0], null, hat);
  for (let i = 0; i < 3; i++) { const t = i * Math.PI / 3 + Math.PI / 6, pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12 * Math.PI, y = Math.sin(u) * .552, r = Math.cos(u) * .552, z = Math.sin(t) * r; pts.push([Math.cos(t) * r, y * .74 * (1 + .07 * bump(z, .28, .22) * (y > .1 ? 1 : 0)), z]); } tube(pts, .007, capD, hat, 40); } tor(.543, .03, capD, [0, .012, 0], [Math.PI / 2, 0, 0], hat); sph(.045, capD, [0, .408, 0], [1, .6, 1], hat);
  mesh(G('siper', () => { const vg = new THREE.SphereGeometry(1, 44, 18), vp = vg.attributes.position; for (let i = 0; i < vp.count; i++) { const x = vp.getX(i) * .43, z = vp.getZ(i); vp.setXYZ(i, x, vp.getY(i) * .024 - x * x * .62 - Math.max(0, z) * .035, z * .36); } vg.computeVertexNormals(); return vg; }), mat(0xffc93c, { roughness: .7 }), [0, .055, .45], [.06, 0, 0], hat);
  const bd = grp(hat, [0, .232, .505], [-.52, 0, 0]); cyl(.112, .112, .03, white, [0, 0, 0], [Math.PI / 2, 0, 0], bd, 36); tor(.112, .014, mat(0xffc93c), [0, 0, .012], null, bd); const la = label('A', { color: '#e23a26', size: 165 }); la.scale.setScalar(.19); la.position.z = .02; bd.add(la);

  sikistir(g, [...eyes, mo], 'aren'); alive(g, eyes, mo); const f = g.userData, base = f.tick; Object.assign(f, { head, arms, legs, body, neck, mo, pose: 'idle' }); let hopT = 0;
  // Pozlar: [omuz yana, omuz öne, dirsek]
  f.tick = (dt, t) => {
    base(dt, t); const c = f.pose === 'cheer', w = f.pose === 'wave', br = Math.sin(t * 2.2), k = Math.min(1, dt * 9);
    arms.forEach((a, i) => { const s = i ? 1 : -1, up = c || (w && i), z = c ? 1.95 + Math.sin(t * 11 + i) * .16 : w && i ? 2.0 : .2 + br * .025, x = up ? -.3 : -.1, ez = c ? .5 + Math.sin(t * 11 + i) * .2 : w && i ? .62 + Math.sin(t * 8) * .38 : .1, ex = up ? 0 : -.38; a.rotation.z += (s * z - a.rotation.z) * k; a.rotation.x += (x - a.rotation.x) * k; const e = a.userData.e; e.rotation.z += (s * ez - e.rotation.z) * k; e.rotation.x += (ex - e.rotation.x) * k; });
    hopT = c ? hopT + dt : 0; const j = c ? Math.abs(Math.sin(hopT * 6)) : 0; body.position.y = j * .2; body.scale.set(1 + (c ? (1 - j) * .03 : 0), 1 + br * .006 - (c ? (1 - j) * .05 : 0), 1); body.rotation.z = Math.sin(t * 1.1) * .018;
    neck.rotation.set(Math.sin(t * 1.6) * .025 - (c ? .1 : 0), Math.sin(t * .7) * .12, .05 + Math.sin(t * 1.1) * .035); brows.forEach(b => { b.position.y = .228 + (c || w ? .015 : 0) + (f.talking ? Math.sin(t * 5) * .008 : 0); });
  }; f.tick(.2, 0); return g;
});
