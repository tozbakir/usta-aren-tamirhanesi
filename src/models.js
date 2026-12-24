// Karakterler, araçlar ve sahne dekoru: hepsi kodla modellenir, dış dosya gerekmez
import { THREE, discard } from './core.js';

export const COLORS = {
  kirmizi: 0xe8283a, sari: 0xffc21a, mavi: 0x1f7ff0, turuncu: 0xff7a1a, yesil: 0x35b84b, mor: 0x8a4be0, pembe: 0xff6fae, beyaz: 0xf7f4ee, turkuaz: 0x19bfc4
};
const cache = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o); if (cache.has(k)) return cache.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: 0, ...o }); cache.set(k, m); return m;
}
export const rubber = mat(0x33323c, { roughness: .82 }), dark = mat(0x3a3d4c, { roughness: .6 }), chrome = mat(0xdfe6ee, { roughness: .22, metalness: .85 }),
  steel = mat(0x9aa6b5, { roughness: .4, metalness: .6 }), white = mat(0xfffaf2, { roughness: .4 }), gold = mat(0xffc42e, { roughness: .28, metalness: .45 }),
  black = mat(0x16141c, { roughness: .25 }), lampY = mat(0xfff2b8, { emissive: 0xffd873, emissiveIntensity: .7, roughness: .2 }), red = mat(0xe8283a, { roughness: .35 });
export const glass = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: .08, clearcoat: 1, transparent: true, opacity: .45 });

// Araç boyası: parmakla püskürtülebilen boya (bölgesel gölgelendirici)
export const MAXS = 44;
export function paintMat(color) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .38, clearcoat: 1, clearcoatRoughness: .12 });
  const u = m.userData.u = { uNew: { value: new THREE.Color(color) }, uInv: { value: new THREE.Matrix4() }, uS: { value: Array.from({ length: MAXS }, () => new THREE.Vector4(0, -99, 0, .01)) }, uN: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uInv; varying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=(uInv*modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uNew; uniform vec4 uS[${MAXS}]; uniform int uN; varying vec3 vLoc;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat pk=0.; if(uN>0){ float wob=.05*sin(vLoc.x*13.+vLoc.y*9.)*cos(vLoc.y*11.-vLoc.z*12.); for(int i=0;i<${MAXS};i++){ if(i>=uN||pk>=1.) break; pk=max(pk,1.-smoothstep(uS[i].w-.05,uS[i].w,distance(vLoc,uS[i].xyz)+wob)); } } diffuseColor.rgb=mix(diffuseColor.rgb,uNew,pk);`);
  };
  m.customProgramCacheKey = () => 'boya';
  return m;
}

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Paylaşılan geometri deposu ----------
// ortakla(f) içinde kurulan kahraman ve araçların parçaları bir kez üretilir, ekran kartında kalır, silinmez.
// (three 0.180: gölge geçişinde yüklenip silinen geometri, sonra gölgesiz bir parçada kullanılırsa hiç yüklenmez ve parça görünmez.)
// Depoya giren geometri yerinde DEĞİŞTİRİLMEZ. Anahtarlar koddaki sabit ölçülerdir, depo sınırsız büyümez.
// Dışarıdan (oyunlardan) çağrılan sph, rbox vb. her seferinde kendine ait, değiştirilebilir geometri verir.
const depo = new Map(); let acik = 0;
export function sakla(g) { g.userData.ortak = true; g.dispose = () => {}; g.clone = () => { const q = new THREE.BufferGeometry().copy(g); q.userData = {}; return q; }; if (!g.boundingSphere) g.computeBoundingSphere(); return g; }
export function G(k, f) { if (!acik) return f(); let g = depo.get(k); if (!g) { g = sakla(f()); g.deleteAttribute('uv'); depo.set(k, g); } return g; }
export const ortakla = f => (...a) => { acik++; try { return f(...a); } finally { acik--; } };

// Parçaları [geometri, matris] tek sıralı (index) geometride birleştirir; ortak köşeler çoğaltılmaz
export function birles(l, ad = ['position', 'normal']) {
  let n = 0, m = 0; for (const [g] of l) { const c = g.attributes.position.count; n += c; m += g.index ? g.index.count : c; }
  const out = new THREE.BufferGeometry(), I = new (n > 65535 ? Uint32Array : Uint16Array)(m), nm = new THREE.Matrix3(), v = V(0, 0, 0); let a = 0, b = 0;
  const D = ad.map(k => { const s = k === 'uv' ? 2 : 3, q = new THREE.BufferAttribute(new Float32Array(n * s), s); out.setAttribute(k, q); return [k, q.array, s]; });
  for (const [g, w] of l) {
    const c = g.attributes.position.count, ix = g.index?.array, r = ix ? ix.length : c, ters = w.determinant() < 0; nm.getNormalMatrix(w);
    for (const [k, d, s] of D) { const q = g.attributes[k]; for (let i = 0, j = a * s; i < c; i++, j += s) { v.fromBufferAttribute(q, i); if (k === 'position') v.applyMatrix4(w); else if (k === 'normal') v.applyNormalMatrix(nm); d[j] = v.x; d[j + 1] = v.y; if (s > 2) d[j + 2] = v.z; } }
    for (let i = 0; i < r; i++) I[b + i] = a + (ix ? ix[i] : i); if (ters) for (let i = b; i < b + r; i += 3) { const t = I[i]; I[i] = I[i + 2]; I[i + 2] = t; } a += c; b += r;
  }
  out.setIndex(new THREE.BufferAttribute(I, 1)); return out;
}
// Aynı malzemeli kardeş parçaları tek çizime indirir. `ad` verilirse sonuç depolanır (aynı model yeniden kurulunca hazır gelir)
function kaynat(g, l, ad) {
  for (const o of l) o.updateMatrix(); const f = () => birles(l.map(o => [o.geometry, o.matrix]), ['position', 'normal', ...(l[0].material.vertexColors ? ['color'] : [])]);
  const m = new THREE.Mesh(ad ? G(ad, f) : f(), l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; for (const o of l) g.remove(o); g.add(m); return m;
}
// Aynı grupta duran, aynı malzemeli parçaları birleştirir (tablette çizim sayısı düşer). Göz ve ağız gibi oynayanlara dokunmaz.
export function sikistir(kok, atla = [], ad) {
  let no = 0; const gez = g => {
    if (atla.includes(g)) return; const by = new Map();
    for (const c of [...g.children]) { if (c.isMesh && !c.children.length && !c.material.map && !c.material.transparent) { const k = c.material.uuid + (c.castShadow ? 1 : 0); (by.get(k) || by.set(k, []).get(k)).push(c); } else if (!c.isMesh) gez(c); }
    for (const l of by.values()) if (l.length > 1) kaynat(g, l, ad && ad + '#' + no++);
  }; gez(kok); return kok;
}
export function mesh(geo, m, p = [0, 0, 0], r, parent) {
  const o = new THREE.Mesh(geo, m); o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent?.add(o); return o;
}
// Küçük parçada yay adımı azalır: kenar, 12,9 inç ekranda (birim başına ~340 piksel) yarım pikselden az oynar
const ks = r => r <= .02 ? 2 : r <= .045 ? 3 : 4, dilim = r => Math.max(8, Math.min(28, Math.ceil(45 * Math.sqrt(r)) * 2));
// RoundedBoxGeometry'nin aynısı, ama köşeleri paylaşır (2916 yerine 600 köşe)
function kutu(w, h, d, r) {
  const n = ks(r) * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position.array, N = g.attributes.normal.array, q = V(0, 0, 0), y = .5 / n, B = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < P.length; i += 3) { q.fromArray(P, i); q.set(q.x - Math.sign(q.x) * y, q.y - Math.sign(q.y) * y, q.z - Math.sign(q.z) * y).normalize().toArray(N, i); for (let k = 0; k < 3; k++) P[i + k] = B[k] * Math.sign(P[i + k]) + N[i + k] * r; }
  g.type = 'YuvarlakKutu'; g.deleteAttribute('uv'); g.clearGroups(); return g;
}
export const rbox = (w, h, d, r, m, p, rr, g) => { r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); return mesh(G('k' + [w, h, d, r], () => kutu(w, h, d, r)), m, p, rr, g); };
export const sph = (r, m, p, s, g) => { const o = mesh(G('s' + r, () => { const n = dilim(r); return new THREE.SphereGeometry(r, n, Math.round(n * 5 / 7)); }), m, p, null, g); if (s) o.scale.set(...s); return o; };
export const cyl = (r1, r2, h, m, p, r, g, n = 28) => mesh(G('c' + [r1, r2, h, n], () => new THREE.CylinderGeometry(r1, r2, h, n)), m, p, r, g);
export const cap = (r, l, m, p, r2, g) => mesh(G('p' + [r, l], () => r <= .035 ? new THREE.CapsuleGeometry(r, l, 5, 14) : new THREE.CapsuleGeometry(r, l, 8, 18)), m, p, r2, g);
export const tor = (r, t, m, p, r2, g, a = 6.2832) => mesh(G('t' + [r, t, a], () => new THREE.TorusGeometry(r, t, t <= .045 ? 10 : 14, r <= .15 ? 24 : 36, a)), m, p, r2, g);
export const tube = (pts, r, m, g, seg = 28) => { pts = pts.map(p => p.isVector3 ? p : V(...p)); return mesh(G('b' + [r, seg, pts.map(p => p.toArray())], () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 10)), m, [0, 0, 0], null, g); };
export function ext(shape, d, b, m, p, r, g) { return mesh(G('e' + [d, b, shape.getPoints(4).map(q => q.toArray())], () => { const e = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 20 }); e.translate(0, 0, -d / 2); return e; }), m, p, r, g); }
// Pahlı köşeli çokgen: gövde yan profilleri için
export function prof(pts, r = .15) {
  const s = new THREE.Shape(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = V(...pts[(i + n - 1) % n], 0), b = V(...pts[i], 0), c = V(...pts[(i + 1) % n], 0);
    const p = b.clone().add(a.sub(b).setLength(Math.min(r, a.length() / 2.01))), q = b.clone().add(c.sub(b).setLength(Math.min(r, c.length() / 2.01)));
    i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y); s.quadraticCurveTo(b.x, b.y, q.x, q.y);
  }
  s.closePath(); return s;
}
export const grp = (g, p = [0, 0, 0], r) => { const o = new THREE.Group(); o.position.set(...p); if (r) o.rotation.set(...r); g?.add(o); return o; };

// Durağan modeli malzeme başına tek parçaya indir (tablette çizim sayısını azaltır)
export function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), out = new THREE.Group();
  g.traverseVisible(o => { if (o.isMesh) (by.get(o.material) || by.set(o.material, []).get(o.material)).push([o.geometry, inv.clone().multiply(o.matrixWorld)]); });
  for (const [m, l] of by) { const o = new THREE.Mesh(birles(l, ['position', 'normal', ...(m.map ? ['uv'] : []), ...(m.vertexColors ? ['color'] : [])]), m); o.castShadow = !m.transparent; o.receiveShadow = true; out.add(o); }
  out.position.copy(g.position); out.rotation.copy(g.rotation); out.scale.copy(g.scale); return out;
}

export function label(text, o = {}) {
  const c = document.createElement('canvas'), s = c.width = c.height = 192, x = c.getContext('2d');
  if (o.bg) { x.fillStyle = o.bg; x.beginPath(); x.arc(s / 2, s / 2, s * .48, 0, 7); x.fill(); if (o.ring) { x.strokeStyle = o.ring; x.lineWidth = 12; x.beginPath(); x.arc(s / 2, s / 2, s * .44, 0, 7); x.stroke(); } }
  x.fillStyle = o.color || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${o.size || 130}px "Baloo 2",sans-serif`; x.fillText(text, s / 2, s * .54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
}

// ---------- Yüz ----------
export const hlM = new THREE.MeshBasicMaterial({ color: 0xffffff }); // göz parıltısı
const eyeW = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .12, clearcoat: 1 });
export function eye(r, iris = 0x2f8fe0, lid = 0xffffff) {
  const g = new THREE.Group(), ball = grp(g);
  mesh(G('gt' + r, () => new THREE.SphereGeometry(r, 32, 24)), eyeW, [0, 0, 0], null, ball);
  const capG = (a, k) => G('gk' + [r, a, k], () => new THREE.SphereGeometry(r * k, 32, 12, 0, 6.2832, 0, a).rotateX(Math.PI / 2));
  mesh(capG(.62, 1.012), mat(new THREE.Color(iris).multiplyScalar(.45).getHex(), { roughness: .1 }), [0, 0, 0], null, ball);
  mesh(capG(.54, 1.018), mat(iris, { roughness: .1, emissive: iris, emissiveIntensity: .18 }), [0, 0, 0], null, ball);
  mesh(capG(.31, 1.026), black, [0, 0, 0], null, ball);
  const hl = [mesh(G('gh' + r, () => new THREE.SphereGeometry(r * .13, 10, 8)), hlM, [r * .25, r * .3, r * .93], null, g), mesh(G('gn' + r, () => new THREE.SphereGeometry(r * .06, 8, 6)), hlM, [-r * .2, -r * .2, r * .97], null, g)]; if (acik) kaynat(g, hl, 'gp' + r);
  const half = G('gy' + r, () => new THREE.SphereGeometry(r * 1.07, 28, 14, 0, 6.2832, 0, Math.PI / 2));
  const L = mesh(half, lid.isMaterial ? lid : mat(lid), [0, 0, 0], null, g), D = mesh(half, L.material, [0, 0, 0], null, g);
  g.userData = { ball, set(open) { L.rotation.x = -1.0 + (1 - open) * 1.15; D.rotation.x = Math.PI + 1.0 - (1 - open) * .75; } };
  g.userData.set(1); ball.traverse(o => o.castShadow = false); return g;
}
export function mouth(w = .5) {
  const g = new THREE.Group(), inner = mat(0x6b1626, { roughness: .6 }), lip = mat(0x3c1a24, { roughness: .5 });
  const smile = grp(g, [0, w * .22, 0]); tor(w * .5, w * .055, lip, [0, 0, 0], [0, 0, Math.PI + .45], smile, Math.PI - .9);
  const s = new THREE.Shape(); s.moveTo(-w * .46, 0); s.quadraticCurveTo(0, w * .1, w * .46, 0); s.bezierCurveTo(w * .42, -w * .62, -w * .42, -w * .62, -w * .46, 0);
  const open = grp(g, [0, w * .05, 0]); ext(s, .01, .012, inner, [0, 0, 0], null, open);
  const te = mesh(G('di' + w, () => new THREE.CapsuleGeometry(w * .065, w * .52, 6, 12)), white, [0, -w * .05, .02], [0, 0, Math.PI / 2], open); te.scale.z = .3;
  sph(w * .17, mat(0xff7d8c), [0, -w * .32, .008], [1.2, .6, .12], open);
  g.traverse(o => o.castShadow = false);
  g.userData.mood = 1; g.userData.talk = 0;
  g.userData.upd = () => { const u = g.userData, happy = u.mood > .5 || u.talk > .05; open.visible = happy; smile.visible = !happy; open.scale.set(1, happy ? Math.max(.25, u.talk > .05 ? .35 + u.talk : 1) : 1, 1); smile.scale.y = u.mood < 0 ? -1 : 1; smile.position.y = u.mood < 0 ? -w * .3 : w * .22; };
  g.userData.upd(); return g;
}
// Canlılık: göz kırpma, bakış, konuşma
export function alive(root, eyes, mo) {
  let bt = 1 + Math.random() * 3, look = V(0, 0, 0), cur = V(0, 0, 0), lt = 0; const f = root.userData;
  f.mood = 1; f.talking = false; f.lookAt = null; f.eyes = eyes;
  f.setMood = m => { f.mood = m; if (mo) { mo.userData.mood = m; mo.userData.upd(); } };
  f.tick = (dt, t) => {
    bt -= dt; if (bt < -.16) bt = 1.6 + Math.random() * 3.5; const bl = bt < 0 ? Math.abs((bt + .08) / .08) : 1, o = (f.mood < 0 ? .55 : f.mood < .5 ? .8 : 1) * bl;
    lt -= dt; if (lt < 0) { lt = 1 + Math.random() * 2; look.set((Math.random() - .5) * .5, (Math.random() - .5) * .25, 0); }
    cur.lerp(f.lookAt || look, Math.min(1, dt * 9));
    for (const e of eyes) { e.userData.set(o); e.userData.ball.rotation.set(-cur.y, cur.x, 0); }
    if (mo) { mo.userData.talk = f.talking ? .25 + .5 * Math.abs(Math.sin(t * 11) * Math.sin(t * 6.3)) : 0; mo.userData.upd(); }
  };
}

// ---------- Araçlar: ön taraf +x ----------
function wheel(r, w, rimC = 0xfff3dc, knob = false) {
  const g = new THREE.Group(), tire = grp(g), pts = []; const a = w / 2;
  for (const [x, y] of [[r * .55, -a * .8], [r * .82, -a], [r * .95, -a * .86], [r, -a * .5], [r, a * .5], [r * .95, a * .86], [r * .82, a], [r * .55, a * .8]]) pts.push(new THREE.Vector2(x, y));
  mesh(new THREE.LatheGeometry(pts, 40), rubber, [0, 0, 0], [Math.PI / 2, 0, 0], tire);
  const n = knob ? 14 : 18; for (let i = 0; i < n; i++) { const t = i / n * 6.283; rbox(knob ? .16 : .09, knob ? .26 : .15, w * .84, .035, rubber, [Math.cos(t) * r * .985, Math.sin(t) * r * .985, 0], [0, 0, t], tire); }
  const rm = mat(rimC, { roughness: .35 }); cyl(r * .6, r * .6, w * .86, rm, [0, 0, 0], [Math.PI / 2, 0, 0], g, 36); tor(r * .56, r * .055, chrome, [0, 0, a * .86], null, g); cyl(r * .19, r * .24, .1, gold, [0, 0, a * .95], [Math.PI / 2, 0, 0], g);
  for (let i = 0; i < 5; i++) { const t = i / 5 * 6.283 + .3; sph(r * .06, steel, [Math.cos(t) * r * .39, Math.sin(t) * r * .39, a * .88], [1, 1, .6], g); }
  g.userData = { tire, r, rims: rm, w,
    flat(k) { tire.scale.set(1 + k * .06, 1 - k * .2, 1 + k * .12); g.position.y = g.userData.y - k * r * .2; } };
  return g;
}
const teker = new Map(); // her ölçü bir kez pişer, araçlar arasında paylaşılır
export function wheelsFor(g, list, r, w, rimC, knob) {
  const L = [], ad = [r, w, rimC, knob] + ''; let m = teker.get(ad); if (!m) { m = bakeWheel(wheel(r, w, rimC, knob)); m.traverse(o => { if (o.isMesh) sakla(o.geometry); }); teker.set(ad, m); }
  for (const [x, z] of list) { const q = m.clone(true); const c = q.children; q.position.set(x, r, z); if (z < 0) q.rotation.y = Math.PI; q.userData = { tire: c[0], rim: c[1], r, w, y: r }; q.userData.flat = k => { c[0].scale.set(1 + k * .07, 1 - k * .24, 1 + k * .2); q.position.y = q.userData.wy = r - k * r * .23; }; q.userData.wy = r; g.add(q); L.push(q); }
  g.userData.wheels = L;
}
function bakeWheel(w) { const out = new THREE.Group(), t = w.userData.tire; w.remove(t); const T = bake(t), R = bake(w); out.add(T, R); return out; }
export function face(g, x, y, r, gap, P, iris, my, mw, mx = x + .1) {
  const f = grp(g, [x, y, 0], [0, Math.PI / 2, 0]), eyes = [-1, 1].map(s => { const e = eye(r, iris, P); e.position.set(s * gap, 0, 0); f.add(e); return e; });
  const mo = mouth(mw); mo.position.set(mx, my, 0); mo.rotation.y = Math.PI / 2; g.add(mo); return [eyes, mo];
}
export const lamps = (g, x, y, z, r = .15) => { for (const s of [-1, 1]) { cyl(r * 1.25, r * 1.25, .12, chrome, [x, y, s * z], [0, 0, 1.571], g); sph(r, lampY, [x + .05, y, s * z], [.5, 1, 1], g); } };

export const VEH = {
  kamyon(g, P) {
    const C = 0xffb21c; rbox(4.3, .3, 1.15, .13, dark, [-.05, .8, 0], null, g);
    ext(prof([[.35, .75], [2.12, .75], [2.12, 1.35], [1.72, 2.55], [.45, 2.6]], .26), 1.5, .12, P, [0, 0, 0], null, g);
    const ws = rbox(.12, .86, 1.36, .24, white, [2.03, 1.86, 0], [0, 0, .32], g); ws.scale.z = 1.02;
    for (const s of [-1, 1]) rbox(.75, .6, .06, .18, glass, [1.05, 2.02, s * .87], null, g);
    rbox(.34, .32, 1.9, .14, chrome, [2.16, .68, 0], null, g); lamps(g, 2.27, 1.17, .62); rbox(.62, .14, 1.4, .07, P, [1.18, 2.78, 0], null, g);
    for (const z of [-.4, 0, .4]) sph(.07, lampY, [1.52, 2.78, z], null, g);
    const bed = grp(g, [-2.05, .98, 0]), B = mat(0x5b6680, { roughness: .45 }); const bs = prof([[0, .1], [2.2, .1], [2.28, 1.3], [-.25, 1.5]], .16);
    for (const s of [-1, 1]) ext(bs, .07, .05, P, [0, 0, s * .84], null, bed); rbox(2.2, .14, 1.7, .06, B, [1.08, .14, 0], null, bed); rbox(.14, 1.25, 1.7, .06, P, [2.24, .74, 0], null, bed); rbox(.14, 1.3, 1.7, .06, P, [-.12, .8, 0], [0, 0, .16], bed);
    for (const x of [.4, 1.05, 1.7]) for (const s of [-1, 1]) rbox(.13, 1.05, .1, .05, B, [x, .72, s * .95], null, bed); rbox(.65, .1, 1.7, .05, P, [2.55, 1.52, 0], [0, 0, .06], bed);
    for (const s of [-1, 1]) cyl(.075, .075, 1.5, chrome, [.18, 2.05, s * .84], null, g);
    g.userData.bed = bed; wheelsFor(g, [[1.38, .95], [-1.25, .95], [1.38, -.95], [-1.25, -.95]], .66, .5, 0xfff3dc);
    return { eyes: face(g, 1.98, 1.93, .32, .335, P, 0x3b8fe0, 1.18, .72, 2.255), roof: [.95, 2.86, 0], color: C };
  },
  kepce(g, P) {
    const T = grp(g); for (const s of [-1, 1]) { const sh = prof([[-1.75, .12], [1.55, .12], [1.8, .5], [1.5, .95], [-1.6, .95], [-1.95, .5]], .3); ext(sh, .42, .06, rubber, [0, 0, s * .82], null, T); for (const x of [-1.35, -.45, .45, 1.2]) { cyl(.27, .27, .56, mat(0xffe0a0), [x, .52, s * .86], [1.571, 0, 0], T); cyl(.1, .1, .62, dark, [x, .52, s * .86], [1.571, 0, 0], T); } for (let i = 0; i < 11; i++) rbox(.12, .08, .5, .03, dark, [-1.6 + i * .31, 1, s * .82], null, T); }
    const top = grp(g, [0, 0, 0]); cyl(.62, .7, .3, dark, [-.1, 1.08, 0], null, top); rbox(3, .26, 1.7, .12, P, [-.3, 1.3, 0], null, top);
    ext(prof([[-1.85, 1.3], [-.55, 1.3], [-.55, 2.25], [-1.5, 2.2], [-1.95, 1.9]], .22), 1.4, .1, P, [0, 0, 0], null, top); for (const y of [1.6, 1.78, 1.96]) for (const s of [-1, 1]) rbox(.7, .07, .04, .02, dark, [-1.2, y, s * .81], null, top);
    cyl(.07, .07, .6, chrome, [-1.35, 2.45, .4], null, top);
    ext(prof([[-.5, 1.35], [.98, 1.35], [.98, 1.7], [.72, 2.95], [-.45, 2.95]], .22), 1.18, .1, P, [0, 0, .1], null, top); rbox(.1, .9, 1.12, .24, white, [.98, 2.25, .1], [0, 0, .2], top); for (const s of [.79]) rbox(.8, .85, .05, .18, glass, [.12, 2.25, s + .04], null, top);
    const arm = grp(top, [.75, 1.55, -.78]), b1 = ext(prof([[-.15, -.12], [.2, -.2], [1.35, 1.35], [1.2, 1.7], [.85, 1.55]], .15), .22, .05, P, [0, 0, 0], null, arm); const el = grp(arm, [1.18, 1.5, 0]); ext(prof([[-.25, .15], [.1, .22], [1, -1.05], [.85, -1.2]], .1), .2, .05, P, [0, 0, 0], null, el); for (const [o, x, y] of [[arm, 0, 0], [el, 0, 0]]) cyl(.13, .13, .44, gold, [x, y, 0], [1.571, 0, 0], o);
    const bk = grp(el, [.93, -1.12, 0]); ext(prof([[-.12, .1], [.2, .05], [.42, -.45], [.1, -.75], [-.5, -.62], [-.3, -.42], [-.02, -.42]], .08), .7, .05, dark, [0, 0, 0], null, bk); for (const z of [-.25, 0, .25]) mesh(G('kepce', () => new THREE.ConeGeometry(.07, .22, 10)), chrome, [-.55, -.64, z], [0, 0, 1.8], bk); cyl(.09, .09, .5, gold, [0, 0, 0], [1.571, 0, 0], bk);
    rbox(.24, .3, 1.5, .11, chrome, [1.12, 1.35, .1], null, top); lamps(top, 1.05, 1.62, .5, .1); sph(.13, mat(0xff8b1f, { emissive: 0xff6a00, emissiveIntensity: .5 }), [-.1, 3.12, -.38], [1, .9, 1], top);
    Object.assign(g.userData, { arm, elbow: el, bucket: bk, top, wheels: [] });
    return { eyes: (() => { const r = face(top, .93, 2.3, .28, .29, P, 0x3aa55a, 1.62, .5, 1.09); r[0].forEach(e => e.position.x -= .1); r[1].position.z = .1; return r; })(), roof: [.3, 3.05, .1], color: 0xff9a1a };
  },
  itfaiye(g, P) {
    rbox(5, .3, 1.2, .13, dark, [-.1, .78, 0], null, g);
    ext(prof([[.75, .72], [2.45, .72], [2.45, 1.4], [2.2, 2.5], [.75, 2.5]], .24), 1.5, .12, P, [0, 0, 0], null, g); ext(prof([[-2.55, .75], [.6, .75], [.6, 2.1], [-2.55, 2.1]], .16), 1.55, .1, P, [0, 0, 0], null, g);
    rbox(.12, .82, 1.36, .24, white, [2.34, 1.83, 0], [0, 0, .22], g); for (const s of [-1, 1]) { rbox(.8, .62, .06, .18, glass, [1.5, 1.95, s * .87], null, g); rbox(3.1, .16, .06, .03, white, [-1, 1.05, s * .885], null, g); rbox(1.6, .16, .06, .03, white, [1.55, 1.12, s * .885], null, g); for (const x of [-2, -1, 0]) { rbox(.82, .66, .05, .1, mat(0xc9d3de, { roughness: .35, metalness: .5 }), [x, 1.6, s * .885], null, g); rbox(.24, .06, .06, .03, dark, [x, 1.42, s * .92], null, g); } }
    rbox(.34, .32, 1.9, .14, chrome, [2.5, .66, 0], null, g); lamps(g, 2.6, 1.12, .62);
    const lad = grp(g, [-2.2, 2.38, 0]); for (const s of [-1, 1]) rbox(3.5, .13, .1, .05, chrome, [1.6, .05, s * .33], null, lad); for (let i = 0; i < 9; i++) cyl(.04, .04, .66, chrome, [.1 + i * .38, .05, 0], [1.571, 0, 0], lad); cyl(.26, .32, .26, dark, [-2.1, 2.24, 0], null, g);
    const sir = grp(g, [1.85, 2.68, 0]); rbox(.36, .1, 1.1, .05, chrome, [0, 0, 0], null, sir); const sb = [[-1, 0x2b7cff], [1, 0xff3340]].map(([s, c]) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .5, roughness: .2 }); rbox(.26, .22, .46, .1, m, [0, .13, s * .27], null, sir); return m; });
    const noz = grp(g, [.35, 2.3, 0]); cyl(.16, .2, .3, gold, [0, 0, 0], null, noz); const nz = grp(noz, [0, .24, 0]); cyl(.09, .13, .65, chrome, [.28, 0, 0], [0, 0, -1.571], nz);
    tor(.27, .08, mat(0xffd35c), [-2.72, 1.4, 0], [0, 1.571, 0], g); Object.assign(g.userData, { ladder: lad, siren: sb, nozzle: nz }); wheelsFor(g, [[1.62, .92], [-1.6, .92], [1.62, -.92], [-1.6, -.92]], .62, .46, 0xfff3dc);
    return { eyes: face(g, 2.27, 1.88, .31, .33, P, 0x6a4a2a, 1.14, .68, 2.59), roof: [.85, 2.66, 0], color: 0xe8283a };
  },
  canavar(g, P) {
    const b = grp(g, [0, .72, 0]); rbox(3.3, .22, .9, .1, dark, [0, .55, 0], null, b);
    ext(prof([[-2, .72], [2.02, .72], [2.1, 1.2], [1.85, 1.5], [.9, 1.58], [.45, 2.42], [-.72, 2.42], [-.85, 1.56], [-2.05, 1.52]], .2), 1.3, .14, P, [0, 0, 0], null, b);
    const ws = rbox(.12, .92, 1.26, .22, white, [.78, 1.98, 0], [0, 0, .5], b); for (const s of [-1, 1]) rbox(.8, .5, .05, .15, glass, [-.14, 1.98, s * .8], null, b);
    for (const s of [-1, 1]) { const fl = new THREE.Shape(); fl.moveTo(-1.5, 0); fl.bezierCurveTo(-.6, .5, -.9, .1, -.1, .3); fl.bezierCurveTo(.4, .42, .1, .06, 1.1, .1); fl.bezierCurveTo(.3, -.1, -.6, -.35, -1.5, 0); ext(fl, .01, .012, mat(0xffc21a), [.55, 1.12, s * .795], s < 0 ? [0, 0, 0] : null, b); tube([[-.9, 1.55, s * .6], [-.95, 2.3, s * .6], [-1.4, 2.35, s * .6], [-1.85, 1.6, s * .6]], .06, chrome, b); }
    rbox(.7, .22, .7, .1, chrome, [1.35, 1.65, 0], null, b); for (const z of [-.2, .2]) cyl(.09, .11, .3, gold, [1.35, 1.85, z], null, b); rbox(.28, .28, 1.7, .12, chrome, [2.14, .85, 0], null, b); lamps(b, 2.12, 1.24, .56, .13);
    for (const x of [-1.45, 1.4]) { cyl(.1, .1, 1.9, steel, [x, .98, 0], [1.571, 0, 0], g); for (const s of [-1, 1]) { cyl(.07, .07, .85, gold, [x, 1.35, s * .5], [s * .2, 0, 0], g); for (let i = 0; i < 4; i++) tor(.12, .03, red, [x, 1.15 + i * .13, s * (.54 - i * .025)], [1.571, 0, 0], g); } }
    g.userData.body = b; wheelsFor(g, [[1.42, 1.05], [-1.45, 1.05], [1.42, -1.05], [-1.45, -1.05]], .98, .78, 0xff7a1a, true);
    return { eyes: face(b, .72, 2.04, .3, .32, P, 0x9a4be0, 1.12, .66, 2.22), roof: [-.1, 3.25, 0], color: 0x35b84b };
  },
  camasir(g, P) {
    rbox(1.7, 2.7, 2.2, .24, P, [0, 1.5, 0], null, g); rbox(.1, .52, 2, .1, white, [.83, 2.45, 0], null, g); for (const z of [-.8, -.55]) { cyl(.1, .1, .12, gold, [.92, 2.47, z], [0, 0, 1.571], g); } rbox(.08, .26, .6, .08, mat(0x9fe8ff, { emissive: 0x44c8ff, emissiveIntensity: .4 }), [.88, 2.47, .55], null, g);
    const drum = grp(g, [.76, 1.12, 0]); cyl(.68, .68, .4, mat(0x5f6d83, { roughness: .5, metalness: .4 }), [-.08, 0, 0], [0, 0, 1.571], drum); for (let i = 0; i < 3; i++) { const t = i * 2.094; rbox(.3, .1, .3, .05, steel, [.05, Math.cos(t) * .5, Math.sin(t) * .5], [t, 0, 0], drum); }
    tor(.74, .1, chrome, [.88, 1.12, 0], [0, 1.571, 0], g); const door = grp(g, [.95, 1.12, .8]); const gl = sph(.68, glass, [.02, 0, -.8], [.22, 1, 1], door); gl.castShadow = false; tor(.7, .07, P, [0, 0, -.8], [0, 1.571, 0], door);
    for (const x of [-.6, .6]) for (const z of [-.8, .8]) cyl(.13, .16, .2, dark, [x, .1, z], null, g); Object.assign(g.userData, { drum, door, wheels: [] });
    return { eyes: (() => { const r = face(g, .86, 2.1, .23, .33, P, 0x1f9fd0, 1.18, .74, 1.13); return r; })(), roof: [0, 2.87, 0], color: 0x19bfc4 };
  },
  bulasik(g, P) {
    rbox(1.6, 2.7, 2.2, .22, P, [-.05, 1.5, 0], null, g); rbox(.1, .46, 2, .1, white, [.78, 2.48, 0], null, g); for (const z of [-.7, -.45, -.2]) sph(.07, mat([0xe8283a, 0x35b84b, 0x1f7ff0][Math.round((z + .7) * 4)], { roughness: .3 }), [.85, 2.48, z], null, g); rbox(.08, .2, .5, .06, mat(0x9fe8ff, { emissive: 0x44c8ff, emissiveIntensity: .4 }), [.83, 2.48, .6], null, g);
    rbox(.12, 1.85, 1.92, .16, mat(0xf3f7fb, { roughness: .28 }), [.79, 1.22, 0], null, g); cap(.07, 1.2, chrome, [.95, 2.02, 0], [1.571, 0, 0], g); for (const x of [-.6, .5]) for (const z of [-.8, .8]) cyl(.13, .16, .2, dark, [x, .1, z], null, g); g.userData.wheels = [];
    return { eyes: face(g, .84, 1.56, .27, .36, mat(0xf3f7fb, { roughness: .28 }), 0xd0662a, .98, .62, .89), roof: [0, 2.87, 0], color: 0x8a4be0 };
  }
};
const RIMS = [0xfff3dc, 0xff7a1a, 0x3fc1ff, 0xff6fae, 0x5ce07b];
export const makeVehicle = ortakla((id, custom = {}) => {
  const g = new THREE.Group(), holder = new THREE.Group(), P = paintMat(0xffffff); g.add(holder);
  // Kurulduktan sonra yerinde duran eş malzemeli parçalar tek çizime iner
  const r = VEH[id](holder, P), f = g.userData; sikistir(holder, [...r.eyes[0], r.eyes[1]], id); Object.assign(f, holder.userData);
  const col = custom.color ?? r.color; P.color.set(col); P.userData.u.uNew.value.set(col);
  Object.assign(f, { id, paint: P, holder, color: col, defColor: r.color, roof: r.roof });
  holder.traverse(o => { if (o.isMesh && o.material === P && !o.userData.oynar) { (f.panels ||= []).push(o); } });
  alive(g, ...r.eyes); const base = f.tick; let px = null, acc = null, accId = null;
  f.accSet = a => { if (acc) discard(acc); acc = a ? ACC[a]() : null; accId = a; if (acc) { acc.position.set(...r.roof); holder.add(acc); } };
  f.rimSet = i => { const c = RIMS[i % RIMS.length]; for (const w of f.wheels) w.userData.rim.traverse(o => { if (o.isMesh && (o.userData.rimM || o.material.color?.getHex() === RIMS[0] || o.material.color?.getHex() === RIMS[1]) && o.material.metalness === 0) { o.userData.rimM = 1; o.material = mat(c, { roughness: .35 }); } }); };
  let sticks = []; f.stickClear = () => { sticks.forEach(discard); sticks = []; };
  f.stick = ([x, y, z, a, b, c, k]) => { const s = grp(holder, [x + a * .02, y + b * .02, z + c * .02]); s.quaternion.setFromUnitVectors(V(0, 0, 1), V(a, b, c).normalize()); stickerOf(k, s); sticks.push(s); return s; };
  for (const q of custom.cik || []) f.stick(q);
  if (custom.acc) f.accSet(custom.acc); if (custom.rim) f.rimSet(custom.rim);
  f.speed = 0; f.bounce = 1;
  // Süspansiyon: yay ve amortisör, gövde esner, tekerlek yerde kalır
  let sy = 0, sv = 0, pa = 0, pv = 0; f.kick = (v, p = 0) => { sv += v; pv += p; };
  f.tick = (dt, t) => {
    base(dt, t); g.updateMatrixWorld(); P.userData.u.uInv.value.copy(holder.matrixWorld).invert();
    if (f.speed) for (const w of f.wheels) w.rotation.z -= f.speed * dt / w.userData.r * (w.rotation.y ? -1 : 1);
    holder.scale.y = 1 + Math.sin(t * (f.speed ? 16 : 2.2)) * (f.speed ? .007 : .006) * f.bounce;
    for (let n = 0; n < 3; n++) { const h = dt / 3; sv += (-190 * sy - 9 * sv) * h; sy += sv * h; pv += (-130 * pa - 8 * pv) * h; pa += pv * h; } sy = Math.max(-.24, Math.min(.2, sy)); pa = Math.max(-.12, Math.min(.12, pa));
    if (f.wheels.length) { holder.position.y = sy; for (const w of f.wheels) w.position.y = w.userData.wy - sy - w.position.x * Math.sin(pa); } else holder.scale.y *= 1 + sy * .5; holder.rotation.z = pa;
    f.extra?.(dt, t); acc?.userData.tick?.(dt, t); if (f.siren) { const s = f.sirenOn ? (Math.sin(t * 14) > 0) : null; f.siren.forEach((m, i) => m.emissiveIntensity = s === null ? .4 : (s === !!i ? 2.5 : .2)); }
  }; return g;
});
function stickerOf(k, g) {
  if (k === 0) g.add(star3(.24)); else if (k === 1) { for (let i = 0; i < 5; i++) { const t = i * 1.257; sph(.1, mat(0xff8fc0), [Math.cos(t) * .13, Math.sin(t) * .13, 0], [1, 1, .4], g); } sph(.08, gold, [0, 0, .03], [1, 1, .5], g); }
  else if (k === 2) { sph(.21, mat(0xffe257, { roughness: .4 }), [0, 0, 0], [1, 1, .25], g); for (const s of [-1, 1]) sph(.03, black, [s * .07, .05, .05], null, g); tor(.09, .017, black, [0, -.01, .05], [0, 0, 3.5], g, 2.4); }
  else if (k === 3) { const s = new THREE.Shape(), r = .19; s.moveTo(0, -r); s.bezierCurveTo(-r * 1.9, r * .3, -r * .8, r * 1.5, 0, r * .55); s.bezierCurveTo(r * .8, r * 1.5, r * 1.9, r * .3, 0, -r); ext(s, .03, .02, red, [0, 0, 0], null, g); }
  else for (const [i, c] of [0xe8283a, 0xffc21a, 0x35b84b, 0x1f7ff0].entries()) tor(.26 - i * .05, .028, mat(c), [0, -.1, 0], null, g, 3.1416);
}
export const ACC = {
  sapka() { const g = new THREE.Group(); cyl(.5, .5, .07, mat(0x2c2440), [0, .04, 0], null, g); cyl(.36, .32, .5, mat(0x2c2440), [0, .3, 0], null, g); cyl(.34, .335, .12, red, [0, .14, 0], null, g); return g; },
  roket() { const g = new THREE.Group(), b = grp(g, [0, .34, 0], [0, 0, -1.571]); mesh(new THREE.LatheGeometry([[0, .75], [.13, .6], [.23, .3], [.24, -.1], [.16, -.5], [0, -.5]].map(p => new THREE.Vector2(...p)).reverse(), 28), white, [0, 0, 0], null, b); mesh(new THREE.ConeGeometry(.17, .36, 24), red, [0, .68, 0], null, b); for (let i = 0; i < 3; i++) { const t = i * 2.094; rbox(.07, .4, .3, .035, red, [Math.sin(t) * .24, -.38, Math.cos(t) * .24], [0, t, 0], b); } const f = mesh(new THREE.ConeGeometry(.14, .5, 16), mat(0xffc04a, { emissive: 0xff7a00, emissiveIntensity: 1.4 }), [0, -.76, 0], [Math.PI, 0, 0], b); rbox(.4, .2, .16, .06, steel, [0, .1, 0], null, g); g.userData.tick = (d, t) => f.scale.y = 1 + Math.sin(t * 25) * .25; return g; },
  dino() { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const h = .34 + Math.sin((i + .6) / 4 * 3.1) * .24; mesh(new THREE.ConeGeometry(.17, h, 20), mat(0xff7a1a), [.48 - i * .32, h / 2 - .02, 0], null, g).scale.z = .5; } return g; },
  pervane() { const g = new THREE.Group(); mesh(new THREE.SphereGeometry(.3, 24, 12, 0, 6.3, 0, 1.571), red, [0, 0, 0], null, g); cyl(.04, .04, .22, chrome, [0, .38, 0], null, g); const r = grp(g, [0, .5, 0]); rbox(1.2, .05, .16, .02, gold, [0, 0, 0], [.15, 0, 0], r); sph(.07, red, [0, .04, 0], null, r); g.userData.tick = (d) => r.rotation.y += d * 12; return g; },
  tac() { const g = new THREE.Group(); cyl(.36, .32, .2, gold, [0, .12, 0], null, g); for (let i = 0; i < 6; i++) { const t = i * 1.047; mesh(new THREE.ConeGeometry(.1, .28, 14), gold, [Math.cos(t) * .3, .33, Math.sin(t) * .3], null, g); sph(.05, mat([0xe8283a, 0x1f7ff0, 0x35b84b][i % 3], { roughness: .15 }), [Math.cos(t) * .3, .49, Math.sin(t) * .3], null, g); } return g; }
};

// ---------- Dekor ----------
function tex(draw, w = 512, h = 512, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
let floorT, brickT;
export function makeGarage() {
  const g = new THREE.Group(), st = new THREE.Group();
  floorT ||= tex((x, w, h) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#e9b98a' : '#f3cd9f'; x.fillRect(i * w / 2, j * h / 2, w / 2, h / 2); } x.strokeStyle = 'rgba(150,90,50,.25)'; x.lineWidth = 5; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) x.strokeRect(i * w / 2, j * h / 2, w / 2, h / 2); }, 512, 512, 14, 10);
  brickT ||= tex((x, w, h) => { x.fillStyle = '#2d8f96'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const k = ((r * 7 + c * 13 + 40) % 5) * 4; x.fillStyle = `rgb(${52 + k},${158 + k},${164 + k})`; const X = c * 128 + (r % 2) * 64 + 5, Y = r * 64 + 5, R = 14; x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + 118, Y, X + 118, Y + 54, R); x.arcTo(X + 118, Y + 54, X, Y + 54, R); x.arcTo(X, Y + 54, X, Y, R); x.arcTo(X, Y, X + 118, Y, R); x.closePath(); x.fill(); } }, 512, 512, 7, 3);
  const fl = mesh(new THREE.PlaneGeometry(50, 34), new THREE.MeshStandardMaterial({ map: floorT, roughness: .5 }), [0, 0, 6], [-1.571, 0, 0], g); fl.castShadow = false;
  const wl = mesh(new THREE.PlaneGeometry(50, 14), new THREE.MeshStandardMaterial({ map: brickT, roughness: .85 }), [0, 7, -5], null, g); wl.castShadow = false;
  const wood = mat(0xb06a35, { roughness: .7 }), woodL = mat(0xd8924f, { roughness: .7 }), cream = mat(0xfff0d8);
  rbox(50, 1.1, .25, .1, cream, [0, .55, -4.9], null, st); rbox(50, .16, .34, .07, woodL, [0, 1.15, -4.86], null, st);
  // Güneşli pencere
  const sky = new THREE.MeshBasicMaterial({ color: 0xaee6ff }); mesh(new THREE.PlaneGeometry(3.6, 2.6), sky, [-5.6, 4.1, -4.93], null, g).receiveShadow = false; const sun = mesh(new THREE.CircleGeometry(.42, 30), new THREE.MeshBasicMaterial({ color: 0xfff3a8 }), [-4.7, 4.7, -4.92], null, g); for (const [x, y, s] of [[-6.4, 4.3, .4], [-6.1, 4.45, .5], [-5.7, 4.3, .42]]) mesh(new THREE.CircleGeometry(s, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }), [x, y, -4.91], null, g); mesh(new THREE.CircleGeometry(1.5, 30, .35, 2.45), new THREE.MeshBasicMaterial({ color: 0x86d06a }), [-5.6, 2.3, -4.9], null, g);
  for (const [w, h, x, y] of [[4, .24, -5.6, 5.5], [4.3, .3, -5.6, 2.68], [.24, 3, -7.5, 4.1], [.24, 3, -3.7, 4.1], [.12, 2.7, -5.6, 4.1], [3.7, .12, -5.6, 4.1]]) rbox(w, h, .3, .08, white, [x, y, -4.8], null, st);
  // Alet panosu
  rbox(4.6, 2.6, .14, .1, woodL, [4.9, 4.1, -4.85], null, st); for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) cyl(.035, .035, .03, wood, [3.1 + i * .45, 3.2 + j * .45, -4.77], [1.571, 0, 0], st, 8);
  const w1 = grp(st, [3.4, 4.1, -4.68], [0, 0, .3]); cap(.09, 1, chrome, [0, 0, 0], null, w1); tor(.2, .08, chrome, [0, .72, 0], [0, 0, -.9], w1, 4.7); const h1 = grp(st, [4.5, 4, -4.68], [0, 0, -.2]); cap(.08, 1.1, woodL.clone(), [0, -.1, 0], null, h1); h1.children[0].material.color.set(0xe04a3a); rbox(.75, .3, .25, .1, steel, [0, .65, 0], null, h1); const s1 = grp(st, [5.5, 4.1, -4.68]); cap(.13, .4, mat(0xffc21a), [0, .4, 0], null, s1); cyl(.04, .04, .8, chrome, [0, -.2, 0], null, s1); tor(.42, .1, mat(0x5ce07b), [6.4, 4.2, -4.68], null, st);
  // Tezgâh, lastikler, bitki, fıçı
  rbox(4.6, .22, 1.3, .09, wood, [5.2, 1.75, -4], null, st); for (const x of [3.2, 7.2]) rbox(.24, 1.7, 1, .08, woodL, [x, .85, -4], null, st); rbox(1.1, .55, .7, .12, red, [4, 2.13, -4], null, st); tor(.2, .05, chrome, [4, 2.42, -4], null, st, 3.14); for (const [i, c] of [0xe8283a, 0xffc21a, 0x1f7ff0].entries()) { cyl(.22, .22, .45, white, [5.4 + i * .6, 2.08, -3.9], null, st); cyl(.225, .225, .2, mat(c), [5.4 + i * .6, 2.08, -3.9], null, st); }
  for (let i = 0; i < 3; i++) tor(.52, .22, rubber, [-8 + (i % 2) * .06, .22 + i * .42, -3.6], [1.571, 0, 0], st); cyl(.42, .3, .6, mat(0xff8b5a), [-3.1, .3, -4.1], null, st); for (let i = 0; i < 7; i++) { const t = i * .9; const lf = sph(.4, mat(i % 2 ? 0x4fb75a : 0x6acb63, { roughness: .7 }), [-3.1 + Math.cos(t) * .3, 1.05 + (i % 3) * .22, -4.1 + Math.sin(t) * .3], [.32, 1.1, .16], st); lf.rotation.set(Math.sin(t) * .5, t, -Math.cos(t) * .55); }
  cyl(.5, .5, 1.25, mat(0x3f7fe0), [8.7, .63, -3], null, st); for (const y of [.2, .63, 1.06]) tor(.5, .045, mat(0x2f66bd), [8.7, y, -3], [1.571, 0, 0], st);
  // Bayraklar ve lambalar
  for (let i = 0; i < 15; i++) { const x = -9 + i * 1.3, y = 6.6 - Math.sin((i % 5) / 4 * 3.14) * .3, c = [0xff5d73, 0xffc21a, 0x3fc1ff, 0x5ce07b, 0xb98bff][i % 5]; const s = new THREE.Shape(); s.moveTo(-.3, 0); s.lineTo(.3, 0); s.lineTo(0, -.6); ext(s, .02, .02, mat(c), [x, y, -4.5], null, st); }
  for (const x of [-3.4, 3.4]) { cyl(.025, .025, 4, dark, [x, 9, -2], null, st); mesh(new THREE.SphereGeometry(.6, 24, 12, 0, 6.3, 0, 1.4), mat(0xffc21a, { side: THREE.DoubleSide }), [x, 6.6, -2], null, st); sph(.22, lampY, [x, 6.72, -2], null, st); }
  g.add(bake(st)); g.traverse(o => { if (o.isMesh) sakla(o.geometry); }); const pl = grp(g); cyl(3.7, 3.8, .14, mat(0xffe7bd, { roughness: .5 }), [0, .07, 0], null, pl, 64); tor(3.62, .07, mat(0xff8b1f), [0, .13, 0], [1.571, 0, 0], pl); g.userData.floorY = .14; return g;
}
export function tree(h = 1, c = 0x5cc05a) { const g = new THREE.Group(); cyl(.12, .18, .9, mat(0x9a5b32), [0, .45, 0], null, g, 10); for (const [x, y, z, r] of [[0, 1.45, 0, .68], [.4, 1.15, .1, .45], [-.4, 1.2, -.05, .48], [.05, 1.95, 0, .45]]) mesh(new THREE.SphereGeometry(r, 14, 10), mat(c, { roughness: .8 }), [x, y, z], null, g); g.scale.setScalar(h); return g; }
export function pine(h = 1) { const g = new THREE.Group(); cyl(.12, .16, .6, mat(0x8a4f2b), [0, .3, 0], null, g, 10); for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(.75 - i * .18, .9, 16), mat(0x2f9e6b, { roughness: .8 }), [0, .85 + i * .5, 0], null, g); g.scale.setScalar(h); return g; }
export function cloud(s = 1) { const g = new THREE.Group(), m = mat(0xffffff, { roughness: 1, emissive: 0xcfe6ff, emissiveIntensity: .35 }); for (const [x, y, r] of [[-.9, 0, .5], [-.3, .25, .7], [.45, .15, .62], [1, -.05, .42]]) mesh(new THREE.SphereGeometry(r, 16, 12), m, [x, y, 0], null, g).castShadow = false; g.scale.setScalar(s); return bake(g); }
let skyT;
export function skyDome() { skyT ||= tex((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f8fe6'); g.addColorStop(.36, '#7ccaf5'); g.addColorStop(.5, '#ffe9c4'); g.addColorStop(1, '#ffe9c4'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, 16, 512); const o = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, toneMapped: false, depthWrite: false })); return o; }
export function star3(r = .4, m = gold) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * .52 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return ext(s, r * .16, r * .14, m); }
