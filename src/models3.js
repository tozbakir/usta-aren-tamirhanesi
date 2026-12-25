// 4. ada arkadaşları: top, pota, yarış arabası, ambulans, diş fırçası ve Kediba
import { THREE } from './core.js';
import * as M from './models.js';
import { VEH, mesh, rbox, sph, cap, cyl, tor, tube, ext, prof, grp, mat, V, face, lamps, wheelsFor, label } from './models.js';
import { makeKediba } from './kediba.js';
const { white, dark, chrome, gold, glass, steel, red, rubber, lampY } = M;
export const kalpS = r => { const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.9, r * .3, -r * .8, r * 1.5, 0, r * .55); s.bezierCurveTo(r * .8, r * 1.5, r * 1.9, r * .3, 0, -r); return s; };
const phi = 1.618, IKO = []; for (const a of [-1, 1]) for (const b of [-phi, phi]) IKO.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize());
const bes = r => { const g = new THREE.SphereGeometry(1, 40, 4, 0, 6.2832, 0, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), a = Math.atan2(v.z, v.x), h = Math.acos(Math.min(1, v.y)) * .39 * Math.cos(.6283) / Math.cos(((a + 6.2832) % 1.2566) - .6283); p.setXYZ(i, r * Math.sin(h) * Math.cos(a), r * Math.cos(h), r * Math.sin(h) * Math.sin(a)); } g.computeVertexNormals(); return g; };
// Futbol topu: beyaz küre, koyu beşgenler
export function futbol(r = 1, m = white, bos = null) {
  const g = new THREE.Group(), k = mat(0x3a3f55, { roughness: .5 }), q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), .36); sph(r, m, [0, 0, 0], null, g);
  for (const d0 of IKO) { const d = d0.clone().applyQuaternion(q); if (bos && d.dot(bos) > .66) continue; const c = mesh(M.G('bes' + r, () => bes(r * 1.012)), k, [0, 0, 0], null, g); c.quaternion.setFromUnitVectors(V(0, 1, 0), d); }
  return g;
}
export function basket(r = 1) { const g = new THREE.Group(), k = mat(0x5a3528, { roughness: .8 }); sph(r, mat(0xf0813a, { roughness: .75 }), [0, 0, 0], null, g); for (const a of [[0, 0, 0], [1.571, 0, 0], [0, 1.571, 0]]) tor(r * .995, r * .03, k, [0, 0, 0], a, g); return g; }
export function tenis(r = 1) { const g = new THREE.Group(); sph(r, mat(0xd8e84a, { roughness: 1 }), [0, 0, 0], null, g); for (const s of [-1, 1]) tor(r * .8, r * .045, white, [s * r * .62, 0, 0], [0, 1.571, 0], g); return g; }
export function ag(r, h, p, at) { const g = grp(p, at), m = mat(0xffffff, { roughness: .9 }); for (let i = 0; i < 10; i++) { const a = i * .6283, b = a + .32; tube([[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(b) * r * .8, -h * .5, Math.sin(b) * r * .8], [Math.cos(a) * r * .66, -h, Math.sin(a) * r * .66]], .022, m, g, 6); tube([[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a - .32) * r * .8, -h * .5, Math.sin(a - .32) * r * .8], [Math.cos(a) * r * .66, -h, Math.sin(a) * r * .66]], .022, m, g, 6); } return g; }
Object.assign(VEH, {
  top(g, P) {
    const b = grp(g, [0, 1.72, 0]); b.add(futbol(1.25, P, V(1, 0, 0)));
    for (const s of [-1, 1]) { cap(.13, .2, white, [0, .52, s * .5], null, g); tor(.15, .035, red, [0, .58, s * .5], [1.571, 0, 0], g); rbox(.95, .3, .5, .15, red, [.14, .17, s * .52], null, g); rbox(.9, .1, .46, .04, white, [.14, .05, s * .52], null, g); for (const x of [.2, .36]) rbox(.05, .05, .3, .02, white, [x, .33, s * .52], null, g); }
    for (const s of [-1, 1]) { const a = grp(g, [.05, 1.6, s * 1.2], [s * .5, 0, 0]); cap(.1, .34, white, [0, -.2, s * .1], null, a); sph(.19, white, [0, -.45, s * .12], null, a); }
    g.userData.wheels = []; const r = face(b, 1.0, .22, .3, .34, P, 0x3b8fe0, -.32, .62, 1.24); return { eyes: r, roof: [0, 2.92, 0], color: 0xffffff };
  },
  pota(g, P) {
    cyl(.95, 1.05, .22, dark, [-.35, .11, 0], null, g, 40); rbox(.34, 2.5, .34, .12, steel, [-.45, 1.35, 0], null, g);
    rbox(.24, 2, 2.9, .22, P, [-.1, 2.55, 0], null, g); rbox(.14, 1.62, 2.5, .16, mat(0xfffaf0), [.02, 2.55, 0], null, g);
    rbox(.5, .1, .4, .04, red, [.25, 1.62, 0], null, g); tor(.52, .07, mat(0xf0642a, { roughness: .4 }), [.98, 1.62, 0], [1.571, 0, 0], g); ag(.52, .7, g, [.98, 1.6, 0]);
    g.userData.wheels = []; return { eyes: face(g, .1, 2.82, .3, .4, mat(0xfffaf0), 0x8a5a2a, 2.22, .62, .1), roof: [-.1, 3.55, 0], color: 0xff8b3a };
  },
  yaris(g, P) {
    rbox(4.3, .16, 1.5, .07, dark, [.05, .42, 0], null, g); ext(prof([[-2.05, .48], [2.35, .48], [2.4, .78], [1.35, 1.12], [.62, 1.78], [-.55, 1.8], [-1.25, 1.2], [-2.05, 1.12]], .16), 1.42, .1, P, [0, 0, 0], null, g);
    const w = rbox(.12, .72, 1.3, .2, white, [1.0, 1.44, 0], [0, 0, .82], g); for (const s of [-1, 1]) { rbox(.85, .42, .05, .14, glass, [0, 1.45, s * .82], null, g); rbox(3.6, .12, .05, .03, white, [.1, .66, s * .82], null, g); cyl(.3, .3, .05, white, [-.95, .92, s * .83], [1.571, 0, 0], g, 30); const l = label('1', { color: '#e8483a', size: 170 }); l.scale.setScalar(.5); l.position.set(-.95, .92, s * .87); if (s < 0) l.rotation.y = Math.PI; g.add(l); cyl(.07, .07, .4, chrome, [-2.15, .55, s * .4], [0, 0, 1.571], g); }
    rbox(1.4, .06, .36, .03, white, [.02, 1.83, 0], null, g);
    const kanat = grp(g, [-1.75, 1.15, 0]); for (const s of [-1, 1]) rbox(.2, .5, .1, .04, dark, [0, .22, s * .5], null, kanat); rbox(.62, .12, 1.9, .05, P, [-.05, .52, 0], [0, 0, .12], kanat); for (const s of [-1, 1]) rbox(.7, .36, .08, .04, red, [-.05, .54, s * .95], null, kanat);
    lamps(g, 2.18, .86, .58, .11); wheelsFor(g, [[1.42, .92], [-1.3, .92], [1.42, -.92], [-1.3, -.92]], .56, .52, 0xffc21a); g.userData.kanat = kanat;
    return { eyes: face(g, .98, 1.5, .28, .31, P, 0x3aa55a, .72, .58, 2.42), roof: [-.05, 1.86, 0], color: 0x2f7fe8 };
  },
  ambulans(g, P) {
    rbox(4.5, .28, 1.2, .12, dark, [-.05, .72, 0], null, g); ext(prof([[-2.2, .7], [2.2, .7], [2.25, 1.3], [1.75, 1.6], [1.2, 2.5], [.7, 2.75], [-2.2, 2.75]], .24), 1.5, .12, P, [0, 0, 0], null, g);
    rbox(.12, .9, 1.36, .24, white, [1.56, 2.02, 0], [0, 0, .5], g); for (const s of [-1, 1]) { rbox(.62, .56, .05, .15, glass, [.72, 2.05, s * .87], null, g); rbox(4.2, .22, .05, .03, red, [-.02, 1.2, s * .88], null, g); const d = grp(g, [-.95, 1.95, s * .88]); cyl(.46, .46, .05, white, [0, 0, 0], [1.571, 0, 0], d, 36); ext(kalpS(.27), .03, .02, red, [0, 0, s * .03], null, d); }
    rbox(.32, .3, 1.8, .13, chrome, [2.28, .66, 0], null, g); lamps(g, 2.3, 1.06, .6, .13);
    const sir = grp(g, [.35, 2.92, 0]); rbox(.34, .1, 1, .05, chrome, [0, 0, 0], null, sir); g.userData.siren = [[-1, 0x2b7cff], [1, 0xff3340]].map(([s, c]) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .5, roughness: .2 }); rbox(.26, .22, .42, .1, m, [0, .13, s * .25], null, sir); return m; });
    wheelsFor(g, [[1.4, .92], [-1.35, .92], [1.4, -.92], [-1.35, -.92]], .58, .44, 0xfff3dc); return { eyes: face(g, 1.52, 2.05, .3, .33, P, 0x3b8fe0, 1.2, .66, 2.3), roof: [-.75, 2.86, 0], color: 0xfff0e4 };
  },
  dis(g, P) {
    cyl(.8, .9, .22, dark, [0, .11, 0], null, g, 40); rbox(.62, 2.35, 1.35, .3, P, [0, 1.4, 0], null, g); rbox(.3, .7, .5, .14, P, [-.02, 2.75, 0], null, g); rbox(.34, 1.25, .95, .16, white, [-.04, 3.35, 0], null, g);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) cap(.11, .22, mat(i % 2 ? 0x7cc7f0 : 0xffffff, { roughness: .8 }), [.3, 2.92 + i * .28, (j - 1) * .28], [0, 0, 1.571], g);
    rbox(.06, .34, .9, .03, mat(0xffc42e), [.31, .6, 0], null, g); g.userData.wheels = []; return { eyes: face(g, .3, 1.98, .28, .33, P, 0x3aa55a, 1.35, .6, .33), roof: [-.04, 3.98, 0], color: 0x3dbb9e };
  },
  kediba(g, P) {
    const k = makeKediba(P); k.rotation.y = Math.PI / 2; k.scale.setScalar(1.85); g.add(k); g.userData.wheels = []; g.userData.kedi = k; g.userData.extra = (dt, t) => { k.userData.oyna(dt, t); if (g.userData.uyu ?? g.parent?.userData.uyu) k.userData.yuz[0].forEach(e => e.userData.set(0)); }; return { eyes: k.userData.yuz, roof: [.36, 2.78, 0], color: 0xd42a3a };
  }
});
