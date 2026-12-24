// İkinci ve üçüncü adanın arkadaşları: ön taraf +x (saç kurutma makinesinin yüzü +z)
import { THREE } from './core.js';
import { VEH, G, V, mat, mesh, rbox, sph, cyl, cap, tor, tube, ext, prof, grp, glass, dark, chrome, steel, white, gold, red, rubber, lampY, eye, mouth, wheelsFor, face, lamps } from './models.js';
export const lathe = (pts, m, p, r, g, n = 36) => mesh(G('l' + [n, pts], () => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(q => new THREE.Vector2(...q))).getPoints(28).map(q => { q.x = Math.max(0, q.x); return q; }), n)), m, p, r, g);
const AX = [0, 0, -Math.PI / 2]; // y eksenini +x yönüne yatır
export const cone = (r, h, m, p, r2, g, n = 18) => mesh(G('n' + [r, h, n], () => new THREE.ConeGeometry(r, h, n)), m, p, r2, g);

Object.assign(VEH, {
  araba(g, P) {
    rbox(3.5, .24, 1.2, .1, dark, [0, .52, 0], null, g);
    ext(prof([[-1.95, .5], [1.95, .5], [2.08, .95], [1.85, 1.38], [.95, 1.52], [-1.7, 1.55], [-2.05, 1.1]], .28), 1.46, .15, P, [0, 0, 0], null, g);
    ext(prof([[-1.55, 1.42], [1.08, 1.42], [.5, 2.42], [-1.05, 2.48]], .3), 1.2, .13, P, [0, 0, 0], null, g);
    rbox(.12, .92, 1.22, .24, white, [.9, 1.93, 0], [0, 0, .53], g);
    for (const s of [-1, 1]) { rbox(.72, .5, .05, .16, glass, [.12, 1.95, s * .73], null, g); rbox(.62, .5, .05, .16, glass, [-.72, 1.95, s * .73], null, g); rbox(3.3, .13, .05, .025, white, [-.05, 1.02, s * .885], null, g); rbox(.24, .06, .07, .03, chrome, [-.2, 1.27, s * .89], null, g); sph(.12, P, [.95, 1.62, s * .92], [.7, .8, 1.2], g); }
    for (const x of [-2.02, 2.06]) rbox(.24, .24, 1.7, .11, chrome, [x, .6, 0], null, g); lamps(g, 2.04, 1.02, .6, .16);
    for (const s of [-1, 1]) sph(.12, red, [-2.02, 1.15, s * .58], [.5, 1, 1.2], g);
    wheelsFor(g, [[1.22, .86], [-1.2, .86], [1.22, -.86], [-1.2, -.86]], .52, .42, 0xfff3dc);
    return { eyes: face(g, .84, 1.98, .29, .31, P, 0x3aa55a, .98, .6, 2.21), roof: [-.3, 2.6, 0], color: 0x1f7ff0 };
  },
  cekici(g, P) {
    rbox(4.5, .3, 1.15, .13, dark, [-.1, .8, 0], null, g);
    ext(prof([[.45, .75], [2.12, .75], [2.12, 1.35], [1.72, 2.55], [.5, 2.6]], .26), 1.5, .12, P, [0, 0, 0], null, g);
    rbox(.12, .86, 1.36, .24, white, [2.03, 1.86, 0], [0, 0, .32], g); for (const s of [-1, 1]) rbox(.7, .6, .06, .18, glass, [1.1, 2.02, s * .87], null, g);
    rbox(.34, .32, 1.9, .14, chrome, [2.16, .68, 0], null, g); lamps(g, 2.27, 1.17, .62);
    ext(prof([[-2.5, .85], [.35, .85], [.35, 1.7], [-.2, 1.7], [-.5, 1.3], [-2.5, 1.25]], .12), 1.55, .1, P, [0, 0, 0], null, g);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) rbox(.2, .16, .04, .02, i % 2 ? white : dark, [-2.2 + i * .36, 1.03, s * .89], [0, 0, .35], g);
    const boom = grp(g, [-.55, 1.35, 0], [0, 0, 2.55]); for (const s of [-1, 1]) rbox(2.55, .17, .15, .07, gold, [1.2, 0, s * (.32)], null, boom); for (let i = 0; i < 4; i++) cyl(.05, .05, .66, steel, [.35 + i * .6, 0, 0], [1.571, 0, 0], boom); cyl(.17, .17, .84, dark, [2.4, 0, 0], [1.571, 0, 0], boom); cyl(.24, .24, .9, steel, [-.3, 1.55, 0], [1.571, 0, 0], g);
    const hook = grp(g, [-2.55, 2.68, 0]); const rope = cyl(.03, .03, 1, dark, [0, -.5, 0], null, hook, 8), hk = grp(hook, [0, -1, 0]); sph(.13, red, [0, 0, 0], null, hk); tor(.17, .055, chrome, [0, -.27, 0], [0, 0, 2.6], hk, 4.4);
    g.userData.setHook = l => { rope.scale.y = l; rope.position.y = -l / 2; hk.position.y = -l; }; g.userData.setHook(.75); g.userData.hook = hk;
    const sir = grp(g, [1.42, 2.72, 0]); rbox(.34, .1, 1.1, .05, chrome, [0, 0, 0], null, sir); g.userData.siren = [-1, 1].map(s => { const m = new THREE.MeshStandardMaterial({ color: 0xff9a1f, emissive: 0xff8b00, emissiveIntensity: .5, roughness: .2 }); rbox(.26, .22, .42, .1, m, [0, .13, s * .27], null, sir); return m; });
    wheelsFor(g, [[1.38, .95], [-1.45, .95], [1.38, -.95], [-1.45, -.95]], .64, .5, 0xfff3dc);
    return { eyes: face(g, 1.98, 1.93, .32, .335, P, 0x7a4fd0, 1.18, .72, 2.255), roof: [.62, 2.72, 0], color: 0xff7a1a };
  },
  fon(g, P) {
    cyl(.95, 1.05, .2, dark, [-.35, .12, 0], null, g, 40); ext(prof([[-.75, .2], [.05, .2], [.15, 1.7], [-.85, 1.7]], .2), .55, .14, P, [0, 0, 0], null, g);
    cyl(.72, 1, 1.9, P, [.05, 2.3, 0], AX, g, 44); sph(1, P, [-.9, 2.3, 0], [.62, 1, 1], g); tor(.98, .07, chrome, [-.88, 2.3, 0], [0, 1.571, 0], g); tor(.73, .07, gold, [1, 2.3, 0], [0, 1.571, 0], g);
    cyl(.6, .7, .62, dark, [1.32, 2.3, 0], AX, g, 36); cyl(.5, .5, .04, mat(0xffa65a, { emissive: 0xff6a1a, emissiveIntensity: .7 }), [1.63, 2.3, 0], AX, g, 30); for (const a of [0, 1.571]) rbox(.05, 1, .06, .02, steel, [1.66, 2.3, 0], [a, 0, 0], g);
    for (const r of [.24, .44, .62]) tor(r, .045, dark, [-1.5 + r * r * .28, 2.3, 0], [0, 1.571, 0], g);
    rbox(.34, .62, .1, .05, white, [-.35, .95, .42], null, g); sph(.1, red, [-.35, 1.1, .48], [1, 1, .6], g); sph(.1, mat(0x3fa9ff), [-.35, .8, .48], [1, 1, .6], g);
    tube([[-.85, .35, -.2], [-1.5, .12, -.5], [-1.9, .12, .2], [-2.4, .12, -.1]], .07, dark, g);
    const f = grp(g, [-.12, 2.52, .74]), eyes = [-1, 1].map(s => { const e = eye(.31, 0x9a4be0, P); e.position.set(s * .33, 0, s < 0 ? .06 : 0); f.add(e); return e; }), mo = mouth(.6); mo.position.set(-.1, 1.98, .95); mo.rotation.x = .28; g.add(mo);
    g.userData.wheels = []; g.userData.nozzle = grp(g, [1.7, 2.3, 0]); return { eyes: [eyes, mo], roof: [-.45, 3.25, 0], color: 0xff6fae };
  },
  ucak(g, P) {
    lathe([[0, -2.45], [.2, -2.35], [.42, -1.6], [.7, -.6], [.86, .3], [.86, 1.1], [.7, 1.65], [.4, 1.93], [0, 2]], P, [0, 1.5, 0], AX, g, 40);
    sph(.62, white, [.72, 2.18, 0], [1, .85, 1.02], g); sph(.6, glass, [.05, 2.12, 0], [1.25, .75, .95], g);
    const wing = z => { const s = prof([[-.62, 0], [.6, 0], [.42, 1.75], [-.42, 1.75]], .3), o = ext(s, .1, .05, P, [.05, 1.28, z * .6], [z * 1.571, 0, 0], g); return o; }; wing(1); wing(-1);
    for (const s of [-1, 1]) { rbox(.8, .06, .3, .03, white, [.02, 1.36, s * 2.02], null, g); sph(.1, s > 0 ? red : mat(0x35b84b), [.1, 1.3, s * 2.36], null, g); for (const x of [-.5, -.95, -1.35]) sph(.11, mat(0x9fe0ff, { roughness: .1 }), [x, 1.72, s * (.69 + x * .18)], [1, 1, .35], g); }
    const props = [-1, 1].map(s => { const e = grp(g, [.62, 1.3, s * 1.3]); cyl(.24, .3, .9, white, [-.1, 0, 0], AX, e); const p = grp(e, [.42, 0, 0]); sph(.17, red, [0, 0, 0], [1.4, 1, 1], p); for (const a of [0, 1.571]) rbox(.05, 1.15, .16, .02, gold, [.04, 0, 0], [a, 0, 0], p); return p; });
    ext(prof([[-2.45, 1.6], [-1.45, 1.75], [-1.95, 2.85], [-2.5, 2.85]], .16), .12, .05, P, [0, 0, 0], null, g); rbox(.75, .12, 2.1, .06, P, [-2.05, 1.7, 0], null, g); rbox(.42, .24, .24, .06, white, [-2.2, 2.6, 0], null, g);
    for (const [x, z] of [[.55, .62], [.55, -.62], [-1.75, 0]]) cyl(.05, .05, .6, chrome, [x, .62, z], null, g); wheelsFor(g, [[.55, .74], [-1.75, .14], [.55, -.74]], .3, .22, 0xffc21a);
    g.userData.rpm = 4; g.userData.extra = dt => { for (const p of props) p.rotation.x += dt * g.userData.rpm; };
    return { eyes: face(g, .98, 2.32, .29, .31, P, 0x2f8fe0, 1.52, .62, 2.03), roof: [-.15, 2.6, 0], color: 0xe8283a };
  },
  robot(g, P) {
    const body = grp(g); for (const s of [-1, 1]) { rbox(1.05, .3, .62, .14, dark, [.08, .17, s * .45], null, g); cyl(.17, .17, .6, steel, [0, .55, s * .42], null, g); tor(.18, .05, gold, [0, .5, s * .42], [1.571, 0, 0], g); }
    rbox(1.25, 1.2, 1.65, .24, P, [0, 1.38, 0], null, body); rbox(.1, .72, 1.12, .12, white, [.62, 1.42, 0], null, body); const ch = [0xe8283a, 0xffc21a, 0x35b84b].map((c, i) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .3, roughness: .25 }); sph(.12, m, [.69, 1.6, (i - 1) * .32], [.5, 1, 1], body); return m; }); rbox(.05, .13, .8, .025, dark, [.68, 1.24, 0], null, body);
    cyl(.24, .28, .2, steel, [0, 2.05, 0], null, body); const head = grp(body, [0, 2.12, 0]); rbox(1.15, 1, 1.5, .28, P, [0, .52, 0], null, head); rbox(.1, .78, 1.24, .22, white, [.55, .53, 0], null, head);
    for (const s of [-1, 1]) { cyl(.2, .2, .16, gold, [0, .55, s * .8], [1.571, 0, 0], head); cyl(.03, .03, .42, chrome, [0, .85, s * .86], null, head); sph(.1, red, [0, 1.09, s * .86], null, head); }
    const arms = [-1, 1].map(s => { const a = grp(body, [0, 1.78, s * .95]); sph(.2, gold, [0, 0, 0], null, a); cap(.11, .5, steel, [0, -.42, s * .05], null, a); tor(.17, .065, P, [0, -.95, s * .05], [0, 1.571, 2.2], a, 4.6).userData.oynar = 1; return a; });
    const key = grp(body, [-.78, 1.45, 0]); cyl(.06, .06, .4, gold, [0, 0, 0], AX, key); for (const s of [-1, 1]) tor(.17, .06, gold, [-.22, s * .19, 0], [0, 1.571, 0], key);
    const r = face(head, .56, .62, .25, .32, white, 0x19a8b8, .22, .56, .63);
    g.userData.wheels = []; g.userData.extra = (dt, t) => { key.rotation.x += dt * 1.6; const d = g.userData.dance; arms.forEach((a, i) => { a.rotation.z = d ? 2.4 + Math.sin(t * 9 + i * 3) * .5 : Math.sin(t * 2 + i * 3.1) * .18; }); head.rotation.x = Math.sin(t * (d ? 9 : 1.3)) * .05; ch.forEach((m, i) => { m.emissiveIntensity = Math.floor(t * 2.4) % 3 === i ? 1.3 : .25; }); };
    return { eyes: r, roof: [0, 3.15, 0], color: 0x19bfc4 };
  },
  dev(g, P) {
    const b = grp(g, [0, .74, 0]); rbox(3.4, .22, .9, .1, dark, [0, .55, 0], null, b); const or = mat(0xff8b1f, { roughness: .5 }), cr = mat(0xffe9b8, { roughness: .5 });
    ext(prof([[-2, .7], [2.05, .7], [2.22, 1.15], [2.02, 1.66], [1.05, 1.78], [.6, 2.6], [-.95, 2.6], [-1.3, 1.72], [-2.1, 1.6]], .22), 1.36, .15, P, [0, 0, 0], null, b);
    rbox(.12, .95, 1.3, .24, white, [.93, 2.14, 0], [0, 0, .47], b); for (const s of [-1, 1]) { rbox(.85, .52, .05, .16, glass, [-.3, 2.14, s * .84], null, b); for (const [x, y, r] of [[-1.55, 1.25, .17], [-1.1, 1.05, .11], [.2, 1.3, .14], [.62, 1.05, .1], [-.35, 1.1, .1]]) sph(r, cr, [x, y, s * .84], [1, 1, .2], b); cone(.13, .42, cr, [1.55, 1.95, s * .42], [0, 0, -.35], b); }
    for (let i = 0; i < 5; i++) { const x = -.55 - i * .36, y = [2.78, 2.76, 2.3, 1.92, 1.85][i]; cone(.2, .5 - i * .04, or, [x, y, 0], [0, 0, i > 1 ? .5 : .1], b).scale.z = .45; }
    ext(prof([[-2, .95], [-1.9, 1.5], [-2.55, 1.75], [-3, 2.2], [-2.75, 1.35]], .12), .3, .1, P, [0, 0, 0], null, b); rbox(.24, .24, 1.75, .11, chrome, [2.2, .74, 0], null, b); for (let i = 0; i < 6; i++) cone(.09, .24, white, [2.27, .96, (i - 2.5) * .26], [0, 0, 0], b, 10);
    for (const x of [-1.45, 1.4]) { cyl(.1, .1, 1.9, steel, [x, 1, 0], [1.571, 0, 0], g); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tor(.12, .035, gold, [x, 1.17 + i * .12, s * .52], [1.571, 0, 0], g); }
    g.userData.body = b; wheelsFor(g, [[1.42, 1.08], [-1.45, 1.08], [1.42, -1.08], [-1.45, -1.08]], 1, .8, 0xffc21a, true);
    return { eyes: face(b, .88, 2.2, .31, .33, P, 0xe0a010, 1.35, .7, 2.32), roof: [.1, 3.42, 0], color: 0x8a4be0 };
  },
  tren(g, P) {
    rbox(4.1, .28, 1.35, .1, dark, [-.05, .82, 0], null, g); cyl(.82, .82, 2.5, P, [.62, 1.78, 0], AX, g, 44); for (const x of [-.2, .55, 1.3]) tor(.83, .045, gold, [x, 1.78, 0], [0, 1.571, 0], g); cyl(.74, .78, .14, white, [1.92, 1.78, 0], AX, g, 40); tor(.78, .07, gold, [1.92, 1.78, 0], [0, 1.571, 0], g);
    rbox(1.5, 1.9, 1.75, .18, P, [-1.3, 1.95, 0], null, g); rbox(1.85, .18, 2.05, .09, red, [-1.3, 3, 0], null, g); for (const s of [-1, 1]) { rbox(.8, .68, .06, .16, mat(0xaee6ff, { roughness: .15 }), [-1.3, 2.32, s * .88], null, g); rbox(1.1, .12, .05, .025, gold, [-1.3, 1.6, s * .89], null, g); }
    cyl(.2, .2, .6, dark, [1.32, 2.78, 0], null, g); cyl(.34, .2, .3, red, [1.32, 3.15, 0], null, g); sph(.27, gold, [.4, 2.62, 0], [1, .85, 1], g); cyl(.09, .09, .3, gold, [-.18, 2.72, 0], null, g);
    ext(prof([[1.75, .25], [2.55, .25], [1.95, .9], [1.75, .9]], .08), 1.25, .06, red, [0, 0, 0], null, g); rbox(.16, .2, 1.6, .08, chrome, [2.05, .98, 0], null, g);
    wheelsFor(g, [[1.25, .78], [.05, .78], [-1.25, .78], [1.25, -.78], [.05, -.78], [-1.25, -.78]], .5, .26, 0xffc21a); for (const s of [-1, 1]) rbox(2.7, .11, .07, .035, chrome, [0, .5, s * .96], null, g);
    g.userData.pipe = grp(g, [1.32, 3.35, 0]); return { eyes: face(g, 1.84, 2.02, .27, .3, white, 0x6a4a2a, 1.5, .6, 2.02), roof: [-1.3, 3.08, 0], color: 0x1f7ff0 };
  },
  traktor(g, P) {
    rbox(3.2, .3, .8, .12, dark, [.15, .85, 0], null, g); ext(prof([[0, .85], [1.95, .85], [2.1, 1.25], [1.98, 1.86], [0, 1.98]], .22), .95, .14, P, [0, 0, 0], null, g);
    ext(prof([[-1.45, .95], [.18, .95], [.18, 1.85], [-.02, 2.95], [-1.3, 2.95]], .18), 1.1, .12, P, [0, 0, 0], null, g); rbox(1.75, .16, 1.65, .08, white, [-.65, 3.05, 0], null, g); rbox(.12, .9, 1.12, .24, white, [.14, 2.4, 0], [0, 0, .17], g);
    for (const s of [-1, 1]) { rbox(.85, .8, .05, .16, glass, [-.66, 2.4, s * .68], null, g); for (const y of [1.3, 1.5, 1.7]) rbox(.8, .06, .04, .02, dark, [1.05, y, s * .625], null, g); const fd = tor(1.12, .13, P, [-.85, .98, s * 1], [0, 0, .35], g, 2.5); fd.scale.z = 1.9; }
    cyl(.07, .07, .85, chrome, [1.2, 2.35, .3], null, g); cyl(.1, .1, .2, dark, [1.2, 2.72, .3], null, g); rbox(.24, .26, 1.05, .11, chrome, [2.15, .86, 0], null, g); lamps(g, 2.08, 1.66, .4, .11);
    wheelsFor(g, [[-.85, 1.05], [-.85, -1.05]], .98, .56, 0xffc21a, true); const w = g.userData.wheels; wheelsFor(g, [[1.45, .82], [1.45, -.82]], .54, .38, 0xffc21a); g.userData.wheels = [...w, ...g.userData.wheels];
    return { eyes: face(g, .1, 2.44, .28, .29, P, 0x8a5a2a, 1.26, .56, 2.25), roof: [-.65, 3.13, 0], color: 0x35b84b };
  },
  cop(g, P) {
    rbox(4.7, .3, 1.15, .13, dark, [-.15, .8, 0], null, g); ext(prof([[.75, .75], [2.22, .75], [2.22, 1.35], [1.85, 2.5], [.75, 2.55]], .26), 1.5, .12, P, [0, 0, 0], null, g);
    rbox(.12, .86, 1.36, .24, white, [2.14, 1.84, 0], [0, 0, .3], g); for (const s of [-1, 1]) rbox(.62, .6, .06, .18, glass, [1.3, 1.98, s * .87], null, g); rbox(.34, .32, 1.9, .14, chrome, [2.26, .68, 0], null, g); lamps(g, 2.37, 1.17, .62);
    ext(prof([[-2.1, .95], [.6, .95], [.6, 2.75], [-1.7, 2.75], [-2.25, 2.2]], .24), 1.6, .12, P, [0, 0, 0], null, g); rbox(.55, 1.35, 1.6, .16, dark, [-2.4, 1.6, 0], [0, 0, -.12], g);
    const gr = mat(0x35b84b, { roughness: .4 }); for (const s of [-1, 1]) { rbox(1.7, 1.3, .06, .24, white, [-.7, 1.85, s * .93], null, g); const e = grp(g, [-.7, 1.85, s * .98]); for (let i = 0; i < 3; i++) { const a = grp(e, [0, 0, 0], [0, 0, i * 2.094]); tor(.38, .075, gr, [0, 0, 0], null, a, 1.45); cone(.17, .28, gr, [Math.cos(1.6) * .38 - .04, Math.sin(1.6) * .38, 0], [0, 0, 1.65], a); } }
    wheelsFor(g, [[1.5, .95], [-1.3, .95], [1.5, -.95], [-1.3, -.95]], .64, .5, 0xfff3dc); return { eyes: face(g, 2.09, 1.9, .32, .335, P, 0x35a04b, 1.18, .72, 2.355), roof: [1.25, 2.68, 0], color: 0xff7a1a };
  },
  roket(g, P) {
    lathe([[.45, .75], [.72, 1], [.95, 1.6], [.98, 2.15], [.84, 2.7], [.6, 3.1]], P, [0, 0, 0], null, g, 44); lathe([[.62, 3.08], [.42, 3.4], [.18, 3.65], [0, 3.72]], white, [0, 0, 0], null, g, 40); tor(.62, .06, gold, [0, 3.08, 0], [1.571, 0, 0], g); tor(.74, .06, gold, [0, 1.02, 0], [1.571, 0, 0], g); cyl(.45, .56, .4, dark, [0, .6, 0], null, g);
    const or = mat(0xffc21a, { roughness: .35 }); for (let i = 0; i < 4; i++) { const a = grp(g, [0, 0, 0], [0, i * 1.571 + .785, 0]); ext(prof([[.62, .95], [.9, 1.65], [1.3, .95], [1.45, .14], [1.2, .14], [1, .6]], .1), .12, .05, or, [0, 0, 0], null, a); }
    const fl = grp(g, [0, .42, 0]); [[.42, 1.5, 0xff7a1a], [.28, 1.1, 0xffc21a], [.15, .75, 0xfff6d0]].forEach(([r, h, c]) => { const o = mesh(G('n' + [r, h, 20], () => new THREE.ConeGeometry(r, h, 20)), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), [0, -h / 2, 0], [Math.PI, 0, 0], fl); o.castShadow = false; }); fl.visible = false;
    g.userData.wheels = []; g.userData.flame = fl; g.userData.extra = (dt, t) => { if (fl.visible) fl.scale.set(1 + Math.sin(t * 31) * .1, 1 + Math.sin(t * 24) * .22, 1 + Math.sin(t * 31) * .1); };
    return { eyes: face(g, .73, 2.24, .3, .31, P, 0x2f8fe0, 1.6, .62, .985), roof: [0, 3.55, 0], color: 0xe8283a };
  }
});

// ---------- Sevimli hayvanlar: ön taraf +z ----------
const HUE = { kedi: 0xff9f43, kuzu: 0xd9b494, kopek: 0xc98a52, tavsan: 0xcfd3e6, aslan: 0xffbe55, ordek: 0xffd23f, ayi: 0xa9714a, panda: 0xfff6ea };
export const PETS = Object.keys(HUE);
export function pet(k) {
  const g = new THREE.Group(), o = mat(HUE[k], { roughness: .85 }), wd = mat(0x3a3340, { roughness: .8 }), limb = k === 'panda' ? wd : k === 'ordek' ? mat(0xff8b1f) : o; sph(.32, o, [0, .33, 0], [1, 1, .9], g); sph(.32, o, [0, .84, .04], [1.08, .95, .96], g); if (k !== 'ordek') sph(.17, white, [0, .3, .19], [1, 1.2, .6], g);
  for (const s of [-1, 1]) {
    sph(.095, limb, [s * .17, .07, .17], [1, .8, 1.3], g); if (k === 'panda') sph(.14, wd, [s * .14, .88, .27], [.9, 1.1, .4], g); const e = eye(.095, k === 'ordek' ? 0x2f8fe0 : 0x6a4a2a, o); e.position.set(s * .135, .9, .3); g.add(e);
    if (k === 'kedi') cone(.11, .25, o, [s * .2, 1.14, .02], [0, 0, -s * .25], g, 14); else if (k === 'tavsan') { cap(.075, .34, o, [s * .13, 1.32, 0], [0, 0, -s * .14], g); cap(.04, .26, mat(0xffb3c8), [s * .13, 1.32, .055], [0, 0, -s * .14], g); } else if (k === 'kopek') sph(.13, mat(0x8a5a34), [s * .33, .84, .03], [.55, 1.5, .9], g); else if (k === 'kuzu') sph(.12, mat(0x8a6a58), [s * .4, .92, .04], [1.5, .6, .5], g).rotation.z = -s * .45; else if (k !== 'ordek') { sph(.105, k === 'panda' ? wd : o, [s * .25, 1.1, 0], [1, 1, .6], g); }
    if (k === 'ordek') sph(.18, o, [s * .3, .38, -.02], [.35, .8, 1.1], g);
  }
  if (k === 'ordek') sph(.13, mat(0xff8b1f), [0, .78, .36], [1.2, .5, 1], g); else { sph(.12, white, [0, .75, .29], [1.15, .8, .7], g); sph(.045, k === 'kedi' || k === 'tavsan' ? mat(0xff6fae) : wd, [0, .8, .385], [1.2, .9, .8], g); }
  // Kabaran tüyler: ıslakken küçük, kuruyunca pofuduk
  const hair = grp(g), hm = mat({ kuzu: 0xffffff, aslan: 0xd9762b, kopek: 0x8a5a34 }[k] || HUE[k], { roughness: 1 }), add = (x, y, z, r) => { const q = sph(r, hm, [x, y, z], null, hair); q.userData.p = q.position.clone(); };
  if (k === 'aslan') for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283; add(Math.cos(t) * .42, .84 + Math.sin(t) * .42, -.06, .17); } else if (k === 'kuzu') { for (let i = 0; i < 7; i++) { const t = i / 6 * 3.1416; add(Math.cos(t) * .34, .98 + Math.sin(t) * .22, -.02, .16); } for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283; add(Math.cos(t) * .33, .34 + (i % 2) * .16, Math.sin(t) * .3 - .06, .17); } } else if (k === 'kopek') { for (const [x, y, z] of [[0, 1.16, .06], [-.13, 1.12, 0], [.13, 1.12, 0], [-.36, .72, .04], [.36, .72, .04]]) add(x, y, z, .14); }
  g.userData.fluff = q => { for (const h of hair.children) { h.position.copy(h.userData.p).multiply(V(.72 + .28 * q, 1, .72 + .28 * q)); h.position.y -= (1 - q) * .1; h.scale.set(.45 + .65 * q, .8 + .3 * q, .45 + .65 * q); } }; g.userData.fluff(.85); if (!hair.children.length) g.remove(hair); return g;
}
