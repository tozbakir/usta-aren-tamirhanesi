// Masal dekoru: yumuşak, soluk renkli gökyüzü, tepeler, bitkiler. Hepsi kodla modellenir.
import { THREE, scene } from '../core.js';
import { pet as petYap } from '../models2.js';
import { mat, mesh, grp, rbox, sph, cyl, cap, tor, ext, tube, V } from '../models.js';
let sd = 7; export const tohum = n => { sd = n * 7919 + 13; }; export const ras = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * sd / 2147483647; }; // her açılışta aynı kalan rastgelelik
export const mt = (c, r = .9) => mat(c, { roughness: r });
export const isik = (c, g = .7) => mat(c, { emissive: c, emissiveIntensity: g, roughness: .4 });

// ---------- Birleştirme ----------
// Ağ listesini malzeme başına tek ağa kaynatır. Köşe dizini korunur: aynı üçgenler 3-4 kat az bellekle ve köşe işlemiyle çizilir.
// renk: yalnız rengi farklı düz malzemeler de köşe rengiyle birleşir (aynı görüntü, çok daha az çizim). ters: hedef grubun ters dünya matrisi
// birak: ekran kartına geçince ana bellekteki eş bırakılır (bir daha okunmayacak durağan parçalar için)
const kutuDizin = new THREE.BoxGeometry(1, 1, 1, 9, 9, 9).index.array; // rbox köşeleri bu sırayla açılmıştır; geri toplanınca birebir aynıdır
const duz = m => m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.transparent && !m.map && m.side === THREE.FrontSide && !m.flatShading && !m.emissive.getHex() && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
const BEYAZ = new THREE.Color(1, 1, 1);
export function kaynat(l, ters, { renk, birak } = {}) {
  const by = new Map(), A = new THREE.Matrix4(), N = new THREE.Matrix3();
  for (const o of l) {
    const m = o.material, d0 = renk && duz(m), k = d0 ? m.roughness + '|' + m.metalness : m; let e = by.get(k); if (!e) by.set(k, e = { m: d0 ? mat(0xffffff, { roughness: m.roughness, metalness: m.metalness, vertexColors: true }) : m, d0, l: [], nk: 0, ni: 0 });
    const q = o.geometry, n = q.attributes.position.count, kutu = !q.index && q.type === 'RoundedBoxGeometry' && n === kutuDizin.length, d = q.index?.array || (kutu ? kutuDizin : null), tek = kutu ? 600 : n; e.l.push({ o, q, n, d, kutu, tek }); e.nk += tek; e.ni += d ? d.length : n;
  }
  return [...by.values()].map(({ m, d0, l, nk, ni }) => {
    const P = new Float32Array(nk * 3), R = new Float32Array(nk * 3), C = m.vertexColors && new Float32Array(nk * 3), U = m.map && new Float32Array(nk * 2), D = new (nk > 65535 ? Uint32Array : Uint16Array)(ni); let b = 0, i0 = 0;
    for (const { o, q, n, d, kutu, tek } of l) {
      const p = q.attributes.position.array, r = q.attributes.normal.array, c = o.material.vertexColors && q.attributes.color?.array, u = U && q.attributes.uv.array, ana = d0 ? o.material.color : BEYAZ;
      const a = A.multiplyMatrices(ters, o.matrixWorld).elements, e = N.getNormalMatrix(A).elements;
      for (let i = 0; i < n; i++) { // sıcak döngü: dizilerle açık hesap
        const y = b + (kutu ? d[i] : i), j = y * 3, k = i * 3; let x = p[k], h = p[k + 1], z = p[k + 2];
        P[j] = a[0] * x + a[4] * h + a[8] * z + a[12]; P[j + 1] = a[1] * x + a[5] * h + a[9] * z + a[13]; P[j + 2] = a[2] * x + a[6] * h + a[10] * z + a[14];
        x = r[k]; h = r[k + 1]; z = r[k + 2]; const nx = e[0] * x + e[3] * h + e[6] * z, ny = e[1] * x + e[4] * h + e[7] * z, nz = e[2] * x + e[5] * h + e[8] * z, l1 = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        R[j] = nx * l1; R[j + 1] = ny * l1; R[j + 2] = nz * l1; if (C) { C[j] = ana.r * (c ? c[k] : 1); C[j + 1] = ana.g * (c ? c[k + 1] : 1); C[j + 2] = ana.b * (c ? c[k + 2] : 1); } if (U) { U[y * 2] = u[i * 2]; U[y * 2 + 1] = u[i * 2 + 1]; }
      }
      const t = d ? d.length : n; for (let i = 0; i < t; i++) D[i0 + i] = b + (d ? d[i] : i); b += tek; i0 += t;
    }
    const q = new THREE.BufferGeometry(); for (const [ad, a, s] of [['position', P, 3], ['normal', R, 3], ['color', C, 3], ['uv', U, 2]]) if (a) q.setAttribute(ad, new THREE.BufferAttribute(a, s)); q.setIndex(new THREE.BufferAttribute(D, 1)); q.computeBoundingSphere();
    if (birak) for (const a of [q.index, ...Object.values(q.attributes)]) a.onUpload(function () { this.array = null; });
    return new THREE.Mesh(q, m);
  });
}
const BIR = new THREE.Matrix4(), sil = g => g.traverse(q => { if (!q.geometry?.userData.ortak) q.geometry?.dispose(); });
// Durağan grubu dünya konumuyla (ters verilirse ona göre) tek parçalara indirir; kaynak geometriler bırakılır.
// golge: true, false ya da (malzeme, o malzemeli ağlar) => gölge düşürsün mü
export function birlestir(g, { golge = true, ters = BIR } = {}) {
  g.updateMatrixWorld(true); const by = new Map(), l = [[], []], out = new THREE.Group(); g.traverseVisible(o => { if (o.isMesh) (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o); });
  for (const [m, q] of by) l[golge && !m.transparent && (golge === true || golge(m, q)) ? 1 : 0].push(...q);
  l.forEach((q, i) => { for (const o of kaynat(q, ters, { renk: true, birak: true })) { o.castShadow = !!i; o.receiveShadow = true; out.add(o); } }); sil(g); return out;
}
// Yerinde duran modeli kendi konumunda tek parçaya indirir
export function tekParca(g) { g.updateMatrixWorld(true); const o = birlestir(g, { ters: g.matrixWorld.clone().invert() }); o.position.copy(g.position); o.rotation.copy(g.rotation); o.scale.copy(g.scale); return o; }
// Oynayan modellerde aynı grubun aynı malzemeli parçalarını birleştirir; atla: kendi başına kalan göz ve ağızlar
export function sikistir(kok, atla = []) {
  kok.updateMatrixWorld(true); const gez = g => {
    if (atla.includes(g)) return; const by = new Map();
    for (const c of [...g.children]) { if (c.isMesh && !c.children.length && !c.material.map && !c.material.transparent) { const k = c.material.uuid + (c.castShadow ? 1 : 0); (by.get(k) || by.set(k, []).get(k)).push(c); } else if (!c.isMesh) gez(c); }
    for (const l of by.values()) if (l.length > 1) { const [m] = kaynat(l, g.matrixWorld.clone().invert()); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; for (const o of l) { g.remove(o); sil(o); } g.add(m); }
  }; gez(kok); return kok;
}

// Hayvan dostlar: gövde parçaları tek çizimlerde, gözler ayrı (kırpılabilir)
export const pet = k => { const g = petYap(k); return sikistir(g, g.children.filter(c => c.userData.ball)); };

// Renk geçişli gökyüzü. renkler: [tepe, orta, ufuk, alt]
export function gokKubbe(renkler) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512), h = n => '#' + n.toString(16).padStart(6, '0'); [0, .34, .5, .62].forEach((k, i) => g.addColorStop(k, h(renkler[i] ?? renkler.at(-1)))); x.fillStyle = g; x.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.SphereGeometry(130, 24, 20), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, toneMapped: false, depthWrite: false, fog: false })); o.renderOrder = -1; return o;
}
export function tepe(r, c, yas = .62) { const g = new THREE.Group(); sph(r, mt(c, 1), [0, 0, 0], [1.5, yas, 1], g); return g; }
export function cicek(c = 0xff9fb8, s = 1) { const g = new THREE.Group(); cyl(.025, .03, .42, mt(0x6fb85a), [0, .21, 0], null, g, 6); for (let i = 0; i < 5; i++) { const a = i * 1.2566; mesh(new THREE.SphereGeometry(.09, 10, 8), mt(c), [Math.cos(a) * .1, .46 + Math.sin(a) * .1, 0], null, g).scale.z = .5; } mesh(new THREE.SphereGeometry(.07, 10, 8), mt(0xffd257), [0, .46, .04], null, g); g.scale.setScalar(s); return g; }
export function ot(s = 1, c = 0x7cc25e) { const g = new THREE.Group(); for (const [x, r, h] of [[-.1, .35, .3], [0, 0, .42], [.1, -.35, .32]]) mesh(new THREE.ConeGeometry(.045, h, 6), mt(c), [x, h / 2, 0], [0, 0, r], g); g.scale.setScalar(s); return g; }
export function mantar(s = 1, c = 0xf0685a) { const g = new THREE.Group(); cyl(.13, .19, .45, mt(0xfff3df), [0, .22, 0], null, g, 18); const k = mesh(new THREE.SphereGeometry(.42, 26, 14, 0, 6.2832, 0, 1.65), mt(c, .6), [0, .38, 0], null, g); k.scale.y = .85; for (const [a, b, r] of [[0, .25, .09], [1.3, .75, .075], [2.7, .8, .07], [4, .75, .08], [5.2, .8, .065]]) mesh(new THREE.SphereGeometry(r, 10, 8), mt(0xfffaf0), [Math.sin(b) * Math.sin(a) * .41, .38 + Math.cos(b) * .35, Math.sin(b) * Math.cos(a) * .41], null, g).scale.y = .6; g.scale.setScalar(s); return g; }
export function cali(s = 1, c = 0x74bf62) { const g = new THREE.Group(); for (const [x, y, z, r] of [[-.42, .28, 0, .36], [0, .42, 0, .46], [.42, .28, .05, .36], [.12, .26, .28, .32]]) mesh(new THREE.SphereGeometry(r, 14, 10), mt(c), [x, y, z], null, g); g.scale.setScalar(s); return g; }
export function kaya(s = 1, c = 0xb9b3ad) { const g = new THREE.Group(), q = new THREE.IcosahedronGeometry(.5, 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .13 * Math.sin(p.getX(i) * 7 + p.getY(i) * 5) * Math.cos(p.getZ(i) * 6); p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * .8, p.getZ(i) * k); } q.computeVertexNormals(); mesh(q, mt(c), [0, .28, 0], null, g); g.scale.setScalar(s); return g; }
// Tombul gövdeli, yumuşak yapraklı masal ağacı
export function agac(s = 1, c = 0x79c267, c2 = 0x92d47a) { const g = new THREE.Group(), pr = [[.42, 0], [.27, .28], [.2, .8], [.2, 1.5], [.24, 1.9]].map(p => new THREE.Vector2(...p)); mesh(new THREE.LatheGeometry(pr, 14), mt(0xa8714a), [0, 0, 0], null, g); for (const [x, y, z, r, k] of [[0, 2.55, 0, .95, 0], [-.68, 2.15, .1, .62, 0], [.7, 2.2, .05, .64, 1], [.15, 3.15, .1, .62, 1], [-.35, 2.9, .3, .5, 1], [.25, 2.1, .45, .5, 0]]) mesh(new THREE.SphereGeometry(r, 16, 12), mt(k ? c2 : c), [x, y, z], null, g); g.scale.setScalar(s); return g; }
export function yildizG(r = .3) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * .55 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: r * .2, bevelEnabled: true, bevelSize: r * .16, bevelThickness: r * .14, bevelSegments: 3, curveSegments: 4 }).translate(0, 0, -r * .1); }
export { grp, rbox, sph, cyl, cap, tor, ext, tube, V, mesh };
