// Usta Aren: ayıcıklı pijama, kabarık ayı terlikleri, dolgun yanaklı yüz, dalgalı kahve saç. Parçalar aren_govde, aren_yuz ve aren_sac içinde.
import { THREE } from './core.js';
import { govdeKur, ORAN } from './aren_govde.js';
import { face, ten, yuzKur } from './aren_yuz.js';
import { sacEkle } from './aren_sac.js';
import { ortakla, sikistir, grp, alive } from './models.js';

export const makeAren = ortakla(() => {
  // kok: karakter levhasındaki oran (baş boyun üçte biri), ayaklar yerde
  const g = new THREE.Group(), kok = grp(g), body = grp(kok); kok.scale.setScalar(ORAN.boy);
  const { arms, legs } = govdeKur(body, ten), neck = grp(body, [0, 1.34, 0]), head = grp(neck, [0, .43, .02]); neck.scale.setScalar(ORAN.bas);
  const { eyes, mo, tick: yuzTick } = yuzKur(head); sacEkle(head, face);
  sikistir(g, [...eyes, mo], 'aren'); alive(g, eyes, mo); const f = g.userData, base = f.tick; Object.assign(f, { head, arms, legs, body, neck, mo, pose: 'idle' }); let hopT = 0;
  // Pozlar: [omuz yana, omuz öne, dirsek]
  f.tick = (dt, t) => {
    base(dt, t); const c = f.pose === 'cheer', w = f.pose === 'wave', br = Math.sin(t * 2.2), k = Math.min(1, dt * 9);
    arms.forEach((a, i) => { const s = i ? 1 : -1, up = c || (w && i), z = c ? 1.95 + Math.sin(t * 11 + i) * .16 : w && i ? 2.0 : .58 + br * .025, x = up ? -.3 : -.1, ez = c ? .5 + Math.sin(t * 11 + i) * .2 : w && i ? .62 + Math.sin(t * 8) * .38 : .02, ex = up ? 0 : -.28; a.rotation.z += (s * z - a.rotation.z) * k; a.rotation.x += (x - a.rotation.x) * k; const e = a.userData.e; e.rotation.z += (s * ez - e.rotation.z) * k; e.rotation.x += (ex - e.rotation.x) * k; });
    hopT = c ? hopT + dt : 0; const j = c ? Math.abs(Math.sin(hopT * 6)) : 0; body.position.y = j * .2; body.scale.set(1 + (c ? (1 - j) * .03 : 0), 1 + br * .006 - (c ? (1 - j) * .05 : 0), 1); body.rotation.z = Math.sin(t * 1.1) * .018;
    neck.rotation.set(Math.sin(t * 1.6) * .025 - (c ? .1 : 0), Math.sin(t * .7) * .12, .05 + Math.sin(t * 1.1) * .035); yuzTick(dt, t, f);
  }; f.tick(.2, 0); return g;
});
