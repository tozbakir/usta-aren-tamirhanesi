// Masal dünyasının iki kahramanı: yürüyen, zıplayan, yüzen Aren ve peşinden gelen Kediba
import { THREE } from '../core.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, mesh, grp, tor, sph, V } from '../models.js';
import { makeAren } from '../aren.js';
import { makeKediba } from '../kediba.js';

// Aynı grupta duran, aynı malzemeli parçaları birleştirir (tablette çizim sayısı düşer). Göz ve ağız gibi oynayanlara dokunmaz.
export function sikistir(kok, atla = []) {
  const gez = g => {
    if (atla.includes(g)) return; const by = new Map();
    for (const c of [...g.children]) { if (c.isMesh && !c.children.length && !c.material.map && !c.material.transparent) { const k = c.material.uuid + (c.castShadow ? 1 : 0); (by.get(k) || by.set(k, []).get(k)).push(c); } else if (!c.isMesh) gez(c); }
    for (const l of by.values()) {
      if (l.length < 2) continue; const renkli = l[0].material.vertexColors;
      const q = l.map(o => { o.updateMatrix(); let e = o.geometry.clone(); if (e.index) e = e.toNonIndexed(); for (const k of Object.keys(e.attributes)) if (!['position', 'normal', ...(renkli ? ['color'] : [])].includes(k)) e.deleteAttribute(k); return e.applyMatrix4(o.matrix); });
      const m = new THREE.Mesh(mergeGeometries(q), l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; for (const o of l) g.remove(o); g.add(m);
    }
  }; gez(kok); return kok;
}

// hiz: 0-1 yürüme, hava: zıplıyor, yuz: yüzüyor. Bunları motor her karede yazar.
export function masalAren({ pelerin = true } = {}) {
  const g = makeAren(), f = g.userData, base = f.tick; sikistir(g, [...f.eyes, f.mo]);
  Object.assign(f, { hiz: 0, hava: false, yuz: false, faz: 0 }); let pel;
  if (pelerin) { // kırmızı kahraman pelerini
    pel = grp(f.body, [0, 1.24, -.2]); const s = new THREE.PlaneGeometry(.62, .86, 8, 10); s.translate(0, -.43, 0); const m = new THREE.MeshStandardMaterial({ color: 0xd8324a, roughness: .8, side: THREE.DoubleSide }); f.pel = mesh(s, m, [0, 0, 0], null, pel); s.userData.b = s.attributes.position.array.slice(); tor(.15, .03, mat(0xffc42e, { roughness: .35, metalness: .3 }), [0, .04, .13], [1.45, 0, 0], pel);
  }
  let n = 0; f.tick = (dt, t) => {
    base(dt, t); const h = f.hiz, k = Math.min(1, dt * 14); f.faz += dt * (5 + 6 * h) * (h > .03 ? 1 : 0); const s = Math.sin(f.faz);
    f.legs.forEach((l, i) => { const y = i ? 1 : -1, q = f.yuz ? Math.sin(t * 7) * .45 * y : f.hava ? (i ? -.75 : .5) : s * .72 * h * y; l.rotation.x += (q - l.rotation.x) * k; });
    if (f.pose === 'idle' || f.pose === 'uzat') f.arms.forEach((a, i) => { const y = i ? 1 : -1; if (f.pose === 'uzat') { a.rotation.x += (-1.35 - a.rotation.x) * k; a.rotation.z += (y * .1 - a.rotation.z) * k; } else if (f.yuz) { a.rotation.x += (-1.6 + Math.sin(t * 3.4) * .7 - a.rotation.x) * k; a.rotation.z += (y * (.5 + Math.cos(t * 3.4) * .45) - a.rotation.z) * k; } else if (f.hava) { a.rotation.z += (y * 2.1 - a.rotation.z) * k; } else if (h > .05) a.rotation.x += (-s * .8 * h * y - .15 - a.rotation.x) * k; });
    if (h > .05 && !f.hava && !f.yuz) { f.body.position.y = Math.abs(Math.cos(f.faz)) * .05 * h; f.body.rotation.x = .07 * h; } else f.body.rotation.x *= .85;
    if (pel && (n++ & 1)) { const p = f.pel.geometry.attributes.position, b = f.pel.geometry.userData.b, w = f.hava || f.yuz ? 1 : h * .8 + .1; for (let i = 0; i < p.count; i++) { const y = -b[i * 3 + 1]; p.setXYZ(i, b[i * 3] * (1 + y * .35), b[i * 3 + 1] + y * y * w * .42, -y * (.12 + w * .75) + Math.sin(t * 7 - y * 5 + b[i * 3] * 3) * .05 * y * (1 + w)); } p.needsUpdate = true; f.pel.geometry.computeVertexNormals(); }
  }; return g;
}

export function masalKediba() {
  const g = makeKediba(), u = g.userData, base = u.tick, b = g.children[0], ayak = b.children.filter(c => c.isGroup && Math.abs(c.position.y - .47) < .02), on = ayak.filter(c => c.position.z > -.2), arka = ayak.filter(c => c.position.z <= -.2);
  sikistir(g, [...u.yuz[0], u.yuz[1]]); u.yuz[0].forEach(e => sikistir(e.userData.ball));
  // Binlerce tüyün gölgesi yerine tüyün içinde kalan iki sade küre gölge düşürür
 Object.assign(u, { hiz: 0, hava: false, yuz: false, faz: 0, kafa: u.kafa });
  u.tick = (dt, t) => {
    base(dt, t); const h = u.hiz; if (h < .05 && !u.hava && !u.yuz) { arka.forEach(l => { l.rotation.x *= .8; }); return; } u.faz += dt * 13 * Math.max(h, .4); const s = Math.sin(u.faz);
    if (u.hava) { on.forEach(l => { l.rotation.x = -1; }); arka.forEach(l => { l.rotation.x = .95; }); } else { on.forEach((l, i) => { l.rotation.x = s * .75 * (i ? 1 : -1); }); arka.forEach((l, i) => { l.rotation.x = s * .75 * (i ? -1 : 1); }); b.position.y += Math.abs(s) * .05; }
  }; return g;
}
