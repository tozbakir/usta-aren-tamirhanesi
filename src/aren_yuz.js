// Aren'in yüzü: baş yüzeyi, göz ve kapak, kaş, burun, ağız, kulak, yanak
import { THREE } from './core.js';
import { V, sakla } from './models.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = (x, c, w) => Math.exp(-((x - c) ** 2) / (w * w)), lerp = (a, b, t) => a + (b - a) * t;
const doku = (w, h, ciz) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const rs = i => (Math.sin(i * 127.1 + 3.7) * 43758.5 % 1 + 1) % 1;

// Ten: `ten` düz, `tenY` yüz ve kulakta köşe renkli (kirpik, dudak, allık aynı örgüde)
export const ten = new THREE.MeshPhysicalMaterial({ color: 0xda9577, roughness: .6, sheen: .35, sheenRoughness: .5, sheenColor: 0xffa07a, emissive: 0xffa27c, emissiveIntensity: .075 });
const tenY = ten.clone(); tenY.vertexColors = true; // koyu kirpik ve ağız içinde kadife parlaması ile sıcak ışıma da renkle söner
tenY.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.sheenColor *= min(vColor.rgb, vec3(1.)) * vColor.g;'); }; tenY.customProgramCacheKey = () => 'arenten';

// ---------- Baş yüzeyi ----------
// Göz küresi büyük ve içerde: önü tenle aynı hizada durur, açıklık dış yana sarar (yandan da ak ve iris görünür)
const GOZ = { x: .18, y: .045, z: .281, r: .185, ac: .235 }, KAPAK = GOZ.r * 1.03, GX = .222, DG = [GX, .05, .182, .168];
const yuk = y => y > 0 ? .5 * y + .19 * y * y : .5 * y - .06 * Math.max(0, -y - .5), en = y => .5 * (1 + .085 * bump(y, -.4, .42) + .1 * bump(y, -.8, .24) + .1 * bump(y, .52, .34));
const yan = y => .09 * bump(y, -.64, .25) + .1 * bump(y, -.86, .2); // kulağın önünde dolgun, alçak yanak ve yumuşak çene
const tepe = (u, v) => Math.max(0, 1 - u * u - v * v) ** 1.65; // kenarı yumuşak kubbe
// Yüzeye yumuşak geçişle elipsoit ekler
const kat = (Z, u, v, cz, rx, ry, rz, k) => { const q = 1 - (u / rx) ** 2 - (v / ry) ** 2; if (q <= 0) return Z; const e = cz + rz * Math.sqrt(q), h = Math.max(0, k - Math.abs(Z - e)) / k; return Math.max(Z, e) + h * h * k * .25; };
// `duz`: göz yuvarlağı olmadan (kapalı gözde kapak tene yatar, şişlik kalmaz)
// Birim küre yönünden baş yüzeyine: yüksek yuvarlak alın, dolgun yanak, küçük çene, kalkık burun, gözün üstünü saran kapak
export function face(x, y, z, duz) {
  const t = Math.max(0, -y - .5), X = x * en(y) * (1 + sm(-.12, .16, z) * yan(y)), Y = yuk(y) + (.06 * t - .23 * t * t) * sm(-.2, .1, z); let Z = z * .47; if (z <= 0) return V(X, Y, Z * (1 - .1 * sm(-.55, -1, y)));
  const f = sm(0, .5, z), ax = Math.abs(x);
  Z += f * (.04 * bump(x, 0, .3) * bump(y, .1, .5) * sm(-.05, .62, y) + .085 * bump(y, .5, y > .5 ? .36 : .25) * bump(x, 0, .8) + .02 * bump(y, .07, .2) * bump(ax, .5, .2) - .014 * bump(y, .3, .12) * bump(ax, .27, .16) + .05 * bump(y, -.52, .27) * bump(ax, .5, .3) + .02 * bump(y, -.2, .13) * bump(ax, .46, .24)
    + .085 * bump(y, -.53, .24) * bump(x, 0, .32) - .027 * bump(y, -.56, .17) * bump(ax, .41, .1) + .145 * bump(y, -.85, .2) * bump(x, 0, .42) + .028 * bump(y, -.88, .1) * bump(x, 0, .22) - .012 * bump(y, -.79, .05) * bump(x, 0, .24) - .005 * bump(y, -.43, .05) * bump(x, 0, .035));
  const aX = Math.abs(X); const gm = duz ? 0 : sm(1, .66, Math.hypot((aX - DG[0]) / DG[2], (Y - DG[1]) / DG[3])) * sm(.035, .085, aX); if (gm) { const Z0 = Z; Z = kat(Z, aX - GOZ.x, Y - GOZ.y, GOZ.z, KAPAK, KAPAK, KAPAK, .026);
  const u = aX - GOZ.x, v = Y - GOZ.y, q = Math.hypot((aX - GX) / 1.2, v - .005), k = sm(.155, .1, q), kz = GOZ.z + Math.sqrt(Math.max(.002, KAPAK * KAPAK - u * u - v * v)) + .003; if (k > 0 && Z > kz) Z -= k * .034 * (1 - Math.exp((kz - Z) / .034)); Z = lerp(Z0, Z, gm); } // açıklık çevresinde ten küreye iner
  if (aX < .16) { const v = Y + .105, a = .094 * (1 - (1 - tepe(X / .078, v / (v > 0 ? .092 : .058))) ** 1.7), b = .029 * tepe((aX - .066) / .048, (Y + .124) / .04), h = Math.max(0, .03 - Math.abs(a - b)) / .03; Z += Math.max(a, b) + h * h * .0075 * sm(0, .012, Math.min(a, b)) - .008 * bump(Y, -.152, .011) * bump(aX, .033, .013); } // burun topu, kanatlar, delikler
  return V(X, Y, Z);
}
// Önden bakışta (X,Y) noktasının yüzeydeki derinliği
const yuzZ = (X, Y, duz) => { const y = Y > 0 ? (-.5 + Math.sqrt(.25 + .76 * Y)) / .38 : Y > -.25 ? 2 * Y : -.5 - (Math.sqrt(.25 + .92 * (-.25 - Y)) - .5) / .46, x = X / (en(y) * (1 + yan(y))); return face(x, y, Math.sqrt(Math.max(1e-4, 1 - x * x - y * y)), duz).z; };
// Ten tonu (çarpan): yanakta ve burun ucunda allık, burun altında sıcak gölge
function ton(X, Y, z, o) {
  let r = 1, g = 1, b = 1; if (z > 0) {
    const ax = Math.abs(X), al = Math.min(1, Math.exp(-((ax - .365) ** 2 / .0125 + (Y + .19) ** 2 / .0105)) + .72 * Math.exp(-(X * X / .0065 + (Y + .112) ** 2 / .0026)) + .12 * Math.exp(-(X * X / .02 + (Y + .47) ** 2 / .004)));
    const go = .28 * Math.exp(-(X * X / .008 + (Y + .176) ** 2 / .0003)), de = .7 * Math.exp(-((ax - .034) ** 2 / .0002 + (Y + .153) ** 2 / .00006));
    const bu = Math.exp(-(X * X / .005 + (Y + .07) ** 2 / .004)); r = 1 - .1 * go - .5 * de - .02 * bu; g = 1 - .33 * al - .24 * go - .72 * de; b = 1 - .24 * al - .3 * go - .74 * de - .12 * bu; g -= .13 * bu;
    const ac = 1 + .07 * Math.exp(-(X * X / .009 + (Y + .155) ** 2 / .0007)) + .08 * Math.exp(-((ax - .2) ** 2 / .03 + (Y - .06) ** 2 / .02)) + .13 * Math.exp(-((ax - .12) ** 2 / .005 + (Y - .15) ** 2 / .005)); r *= ac; g *= ac; b *= ac; // göz çevresi aydınlık
  } return o.set(r, g, b);
}
// Yüzey tablosu: göz ve ağız yaması her karede buradan okur
function tablo(x0, x1, y0, y1, n, duz) {
  const T = new Float32Array((n + 1) ** 2 * 7), dx = (x1 - x0) / n, dy = (y1 - y0) / n, N = V(0, 0, 0), C = V(0, 0, 0), e = 1e-3;
  for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k += 7) { const X = x0 + i * dx, Y = y0 + j * dy; N.set(yuzZ(X - e, Y, duz) - yuzZ(X + e, Y, duz), yuzZ(X, Y - e, duz) - yuzZ(X, Y + e, duz), 2 * e).normalize(); ton(X, Y, 1, C); T.set([yuzZ(X, Y, duz), N.x, N.y, N.z, C.x, C.y, C.z], k); }
  return (X, Y, o) => { const a = Math.min(n - .001, Math.max(0, (X - x0) / dx)), b = Math.min(n - .001, Math.max(0, (Y - y0) / dy)), i = a | 0, j = b | 0, p = a - i, q = b - j, k = (j * (n + 1) + i) * 7, m = k + (n + 1) * 7; for (let c = 0; c < 7; c++) o[c] = (T[k + c] * (1 - p) + T[k + 7 + c] * p) * (1 - q) + (T[m + c] * (1 - p) + T[m + 7 + c] * p) * q; return o; };
}
let D; // bir kez kurulan ortak veri
const DA = [0, -.31, .29, .182, .112], DB = [0, -.1, .138, .092]; // yama dış sınırları (göz, ağız, burun): merkez, yarı en, yarı boy
const icinde = (d, X, Y, k) => ((Math.abs(X) - d[0]) / d[2]) ** 2 + ((Y - d[1]) / (Y > d[1] && d[4] || d[3])) ** 2 < k * k;

function basGeo() {
  const g = new THREE.SphereGeometry(1, 112, 92, -Math.PI / 2), p = g.attributes.position, n = p.count, uv = g.attributes.uv, N = new Float32Array(n * 3), C = new Float32Array(n * 3), d = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), t = V(0, 0, 0), c = V(0, 0, 0), e = 2e-3;
  for (let i = 0; i < n; i++) {
    const h = uv.getX(i) * 2 * Math.PI - Math.PI, w = h - .62 * Math.sin(h), l0 = 1 - 2 * uv.getY(i), l = l0 - .42 / Math.PI * Math.sin(Math.PI * l0) , L = -l * Math.PI / 2 - .2 * Math.cos(l * Math.PI / 2) ** 2, R = Math.cos(L);
    d.set(Math.sin(w) * R, Math.sin(L), Math.cos(w) * R).normalize(); const v = face(d.x, d.y, d.z);
    a.set(d.z, 0, -d.x); if (a.lengthSq() < 1e-6) a.set(1, 0, 0); a.normalize(); b.crossVectors(d, a).normalize();
    t.copy(d).addScaledVector(a, e).normalize(); const u1 = face(t.x, t.y, t.z); t.copy(d).addScaledVector(a, -e).normalize(); u1.sub(face(t.x, t.y, t.z)); t.copy(d).addScaledVector(b, e).normalize(); const u2 = face(t.x, t.y, t.z); t.copy(d).addScaledVector(b, -e).normalize(); u2.sub(face(t.x, t.y, t.z));
    c.crossVectors(u1, u2).normalize(); c.toArray(N, i * 3); p.setXYZ(i, v.x, v.y, v.z); ton(v.x, v.y, v.z, c).toArray(C, i * 3);
  }
  // Göz ve ağız yamalarının altında kalan üçgenler çıkar
  const o = g.index.array, ix = [], BL = [[...DG, 0, 1], [...DG, 0, -1], DA, DB], ic = (k, q) => p.getZ(q) > 0 && !(k[5] && p.getX(q) * k[5] < 0) && icinde(k, p.getX(q), p.getY(q), .97), del = (a, b, c) => BL.some(k => ic(k, a) && ic(k, b) && ic(k, c)); for (let i = 0; i < o.length; i += 3) if (!del(o[i], o[i + 1], o[i + 2])) ix.push(o[i], o[i + 1], o[i + 2]);
  const dik = new Set(); for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (BL.filter(k => t.some(q => ic(k, q))).length > 1) t.forEach(q => dik.add(q)); } // iki yamaya birden değen köşe: yamanın altına iner
  for (const q of new Set(ix)) if (dik.has(q)) { if (BL.some(k => ic(k, q))) p.setZ(q, p.getZ(q) - .003); } else for (const k of [DG, DA, DB]) { const X = p.getX(q), Y = p.getY(q), mx = Math.sign(X) * k[0]; if (p.getZ(q) <= 0 || !icinde(k, X, Y, .97)) continue; const e = 1e-3, r = .975 / Math.hypot((X - mx) / k[2], (Y - k[1]) / (Y > k[1] && k[4] || k[3])), x = mx + (X - mx) * r, y = k[1] + (Y - k[1]) * r; p.setXYZ(q, x, y, yuzZ(x, y)); c.set(yuzZ(x - e, y) - yuzZ(x + e, y), yuzZ(x, y - e) - yuzZ(x, y + e), 2 * e).normalize().toArray(N, q * 3); ton(x, y, 1, c).toArray(C, q * 3); }
  // Burun daha sık bir disk örgüyle kurulur, kanat ve uç yuvarlağı pürüzsüz çıkar
  const P = [...p.array], NN = [...N], CC = [...C], A = 72, H = 20, b0 = n; for (let j = 0; j <= H; j++) for (let i = 0; i < A; i++) { const r = Math.max(.001, j / H), h = i / A * 6.28318, x = DB[0] + Math.cos(h) * r * DB[2], y = DB[1] + Math.sin(h) * r * DB[3], q = 8e-4; P.push(x, y, yuzZ(x, y)); c.set(yuzZ(x - q, y) - yuzZ(x + q, y), yuzZ(x, y - q) - yuzZ(x, y + q), 2 * q).normalize(); NN.push(c.x, c.y, c.z); ton(x, y, 1, c); CC.push(c.x, c.y, c.z); if (j) { const k = b0 + (j - 1) * A, i2 = (i + 1) % A; ix.push(k + i, k + A + i, k + A + i2, k + i, k + A + i2, k + i2); } }
  const o2 = new THREE.BufferGeometry(); [['position', P], ['normal', NN], ['color', CC]].forEach(([k, v]) => o2.setAttribute(k, new THREE.Float32BufferAttribute(v, 3))); o2.setIndex(ix); return o2;
}

// ---------- Göz ----------
// Düz bakışta küreye izdüşen boyama: akı yumuşak gölgeli, iris ışınlı, altta sıcak hilal
const irisCiz = x => {
  const S = 512, c = S / 2, I = c * .495, P = I * .72, rad = (r0, r1, l, a = c, b = c) => { const g = x.createRadialGradient(a, b, r0, a, b, r1); l.forEach(([t, k]) => g.addColorStop(t, k)); return g; }, daire = (r, f, a = c, b = c) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  x.fillStyle = rad(0, c, [[0, '#ffffff'], [.8, '#fdfaf7'], [.95, '#f3e6df'], [1, '#e2c8bc']]); x.fillRect(0, 0, S, S);
  daire(I * 1.07, rad(I * .94, I * 1.07, [[0, 'rgba(34,16,10,1)'], [.35, 'rgba(34,16,10,.9)'], [1, 'rgba(60,30,20,0)']]));
  daire(I * .98, rad(P * .8, I * .98, [[0, '#38190e'], [.45, '#5e3a28'], [.78, '#4c2c1b'], [1, '#210e08']]));
  x.save(); x.beginPath(); x.arc(c, c, I * .95, 0, 7); x.clip();
  for (let i = 0; i < 150; i++) { const a = i / 150 * 6.2832 + rs(i) * .05, q = rs(i + 300), alt = .5 + .5 * Math.sin(a), r1 = I * (.8 + .16 * q); x.strokeStyle = q > .45 ? `rgba(${170 + 40 * alt | 0},${104 + 30 * alt | 0},${60},${.06 + .2 * alt * q})` : `rgba(28,12,6,${.12 + .2 * q})`; x.lineWidth = 1 + 2.4 * rs(i + 90); x.beginPath(); x.moveTo(c + Math.cos(a) * P * .9, c + Math.sin(a) * P * .9); x.lineTo(c + Math.cos(a + .03) * r1, c + Math.sin(a + .03) * r1); x.stroke(); }
  x.globalCompositeOperation = 'lighter'; x.fillStyle = rad(0, I * .85, [[0, 'rgba(112,66,42,.55)'], [.5, 'rgba(110,58,32,.4)'], [1, 'rgba(110,50,20,0)']], c, c + I * .82); x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'source-over';
  const g = x.createLinearGradient(0, c - I, 0, c + I * .2); g.addColorStop(0, 'rgba(14,6,4,.75)'); g.addColorStop(1, 'rgba(14,6,4,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.restore();
  daire(P * 1.08, rad(P * .9, P * 1.08, [[0, '#0b0605'], [1, 'rgba(14,6,4,0)']])); daire(P * .92, '#0b0605');
};
// Kornea: kapağın göze düşen gölgesi ve parıltılar (gözle dönmez, ışık sabittir)
const korneaCiz = x => {
  const S = 512, c = S / 2, I = c * .495; x.clearRect(0, 0, S, S); const g = x.createLinearGradient(0, c * .28, 0, c * .92); g.addColorStop(0, 'rgba(26,10,8,.26)'); g.addColorStop(.4, 'rgba(26,10,8,.05)'); g.addColorStop(1, 'rgba(26,10,8,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  const par = (a, b, r, k, y) => { const q = x.createRadialGradient(a, b, r * y, a, b, r); q.addColorStop(0, `rgba(255,255,255,${k})`); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  par(c - I * .32, c - I * .4, I * .25, 1, .86); par(c + I * .3, c + I * .42, I * .1, .4, .3); par(c, c + I * .55, I * .55, .1, 0);
};
const kureUV = (r, a, n, m) => { const g = new THREE.SphereGeometry(r, n, m, 0, 6.2832, 0, a).rotateX(Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { let X = p.getX(i) / r, Y = p.getY(i) / r; if (p.getZ(i) < 0) { const h = Math.hypot(X, Y) || 1; X /= h; Y /= h; } u.setXY(i, .5 + X * .498, .5 + Y * .498); } return g; };
// Göz aralığı: u -1 iç köşe, 1 dış köşe. o açıklık, gul: gülerek yay gibi kapanma
const YE = .137, UST = .1, ALT = .086;
const kapali = (u, gul) => lerp(-.05 * (1 - u * u) - .004, (.05 * (1 - u * u) - .02), gul);
const ustC = u => UST * Math.pow(Math.max(0, 1 - Math.abs(u - .02) ** 2.2), .62), altC = u => -ALT * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.2), .62);
const KN = 72, KS = [0, 0, 0, 0, 0, .1, .2, .3, .42, .56, .72, .87, 1], KM = KS.length, KIR = [.035, .1, .17];
const GERI = .055;
function gozYama(s) {
  const nk = KN * KM + KIR.length * 10, P = new Float32Array(nk * 3), C = new Float32Array(nk * 3), ix = [], ek = (a, b, c) => s > 0 ? ix.push(a, b, c) : ix.push(a, c, b), g = new THREE.BufferGeometry();
  for (let j = 0; j < KM - 1; j++) for (let i = 0; i < KN; i++) { const a = j * KN + i, b = a + KN, c = j * KN + (i + 1) % KN, d = c + KN; ek(a, b, d); ek(a, d, c); }
  KIR.forEach((_, q) => { const b = KN * KM + q * 10; for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { const a = b + k * 3 + j, c = b + k * 3 + (j + 1) % 3; if (k < 2) { ek(a, c, c + 3); ek(a, c + 3, a + 3); } else ek(a, c, b + 9); } });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nk * 3), 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(V(0, 0, .1), .3);
  const S = new Float32Array(7), Sd = new Float32Array(7), nS = new Float32Array(KN * 6), top = V(0, 0, 0), q = V(0, 0, 0), nv = V(0, 0, 0), tv = V(0, 0, 0);
  const kon = (th, o, gul) => { const c = Math.cos(th), u = Math.sign(c) * Math.pow(Math.abs(c), .9), ust = th <= Math.PI, k = kapali(u, gul); return [DG[0] + u * YE, GOZ.y + (ust ? Math.max(k, lerp(k, ustC(u), o)) : Math.min(k, lerp(k, altC(u), lerp(o, Math.min(1, o * 1.5), .5)))), u]; };
  // Göz kapandıkça yüzey düz tene yatar, küre geri çekilir
  let kp = 0; const oku = (X, Y) => { D.gz(X, Y, S); if (kp) { D.gd(X, Y, Sd); for (let c = 0; c < 7; c++) S[c] += (Sd[c] - S[c]) * kp; } };
  const yaz = (o, gul) => {
    kp = 1 - o; const gz = GOZ.z - GERI * kp;
    for (let i = 0; i < KN; i++) {
      const th = i / KN * 2 * Math.PI, [cx, cy, u] = kon(th, o, gul), ust = th <= Math.PI + 1e-6, si = Math.sin(th), ox = DG[0] + Math.cos(th) * DG[2], oy = DG[1] + si * DG[3]; let dx = ox - cx, dy = oy - cy; const L = Math.hypot(dx, dy); dx /= L; dy /= L;
      const kal = ust ? (gul * .012 + (1 - gul) * (1 - o) * .005) * si + .0012 + .0052 * Math.pow(Math.max(0, si), .7) * sm(-1.05, -.2, u) * (1 + .4 * u) + .003 * sm(.6, 1, u) : .0022 + .002 * sm(.2, .9, u), kat = ust ? .021 * Math.pow(si, .5) : .02, kg = ust ? .55 * sm(.12, .5, si) * o : 0;
      for (let j = 0; j < KM; j++) {
        const m = (j * KN + i) * 3, d = j < 2 ? 0 : j === 2 ? kal * .55 : j === 3 ? kal : j === 4 ? kal + .0022 : lerp(kal + .0022, L, KS[j]), X = cx + dx * d, Y = cy + dy * d; oku(X, Y); let x = X - GOZ.x, y = Y - GOZ.y, z = S[0] - GOZ.z, h = 0;
        if (j < 2) { top.set(x, y, S[0] - gz).setLength(GOZ.r * (j ? 1.02 : .985)); x = top.x; y = top.y; z = top.z - GERI * kp; } else { const kv = bump(d, kat + kal, .0065) * kg; h = (j < 4 ? (ust ? .0035 : .002) : 0) - .006 * kv + .003 * bump(d, kat * .5 + kal, .012) * (ust ? kg : 0); const kr = 1 - .3 * kv, kk = 1 - .36 * kv; C[m] = S[4] * (1 - .15 * kv); C[m + 1] = S[5] * kr; C[m + 2] = S[6] * kk; }
        if (j < 4) { if (ust) { const kv = sm(-.95, -.35, u) * (1 - .4 * sm(.93, 1, u)); C[m] = lerp(.86, .055, kv); C[m + 1] = lerp(.6, .026, kv); C[m + 2] = lerp(.56, .02, kv); } else { const a = j < 2 ? 1 : .55 + .2 * u; C[m] = lerp(1, .72, a * .8); C[m + 1] = lerp(1, .46, a * .85); C[m + 2] = lerp(1, .4, a * .85); } }
        P[m] = s * (x + S[1] * h); P[m + 1] = y + S[2] * h; P[m + 2] = z + S[3] * h; if (j > KM - 3) { const w = ((j - KM + 2) * KN + i) * 3; nS[w] = s * S[1]; nS[w + 1] = S[2]; nS[w + 2] = S[3]; }
      }
    }
    // Uçları dışa kıvrılan birkaç ince kirpik
    KIR.forEach((a, k) => { const th = a * Math.PI, [cx, cy, u] = kon(th, o, gul), b = (KN * KM + k * 10) * 3, boy = (.0185 - .04 * Math.abs(a - .08)) * (.9 + .2 * rs(k)), yx = Math.cos(th) * .95 + .12, yy = lerp(-.55 - .1 * u, .75, o) * (1 - gul * .4); oku(cx, cy); top.set(cx - GOZ.x, cy - GOZ.y, S[0] - GOZ.z); nv.set(S[1], S[2], S[3]); tv.set(1, 0, 0);
      for (let r = 0; r < 4; r++) { const t = r / 3, e = .0032 * (1 - t * .6); q.copy(top).addScaledVector(nv, .003 + boy * .35 * t); q.x += yx * boy * t * (.6 + .5 * t); q.y += yy * boy * t * (.45 + .75 * t); for (let j = 0; j < (r < 3 ? 3 : 1); j++) { const w = b + (r * 3 + j) * 3, A = j * 2.0944, X = q.x + (r < 3 ? Math.cos(A) * e : 0); P[w] = s * X; P[w + 1] = q.y + (r < 3 ? Math.sin(A) * e * .7 : 0); P[w + 2] = q.z + (r < 3 ? Math.sin(A) * e * .7 : 0); C[w] = .055; C[w + 1] = .026; C[w + 2] = .02; } } });
    g.computeVertexNormals(); const N = g.attributes.normal.array; for (let j = 0; j < 2; j++) for (let i = 0; i < KN; i++) { const w = (j * KN + i) * 3, m = ((KM - 2 + j) * KN + i) * 3; for (let c = 0; c < 3; c++) N[m + c] = j ? nS[w + c] : (N[m + c] + nS[w + c]) / 2; }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return [g, yaz];
}
function goz(s) {
  const g = new THREE.Group(), ball = new THREE.Group(), [geo, yaz] = gozYama(s), ek = (q, m, k) => { const o = new THREE.Mesh(q, m); k.add(o); return o; }; g.add(ball); g.position.set(s * GOZ.x, GOZ.y, GOZ.z);
  ek(D.kure, D.akM, ball).rotation.y = s * GOZ.ac; const kr = ek(D.kornea, D.korM, g); kr.rotation.y = s * GOZ.ac; const y = ek(geo, tenY, g); y.receiveShadow = true; let so = -1, sg = -1;
  g.userData = { ball, gul: 0, /* yarı kapalı an uykulu durmasın: kapak hızla iner, kalkar */ set(o) { const u = g.userData, k = u.gul; o = sm(.35, .53, o) * lerp(.9, 1, sm(.55, 1, o)) * (1 - k); if (Math.abs(o - so) < .004 && Math.abs(k - sg) < .004) return; so = o; sg = k; ball.position.z = kr.position.z = GERI * (o - 1); ball.visible = kr.visible = o > .01; yaz(o, k); } }; g.userData.set(1); return g;
}

// ---------- Kaş: yüzeyi izleyen, kıl dokulu yumuşak şerit ----------
const kasCiz = x => {
  const W = 512, H = 128; x.clearRect(0, 0, W, H); x.lineCap = 'round'; const orta = t => .5, kal = t => Math.min(1, .62 + 1.6 * t) * Math.pow(Math.max(0, 1 - t ** 2.6), .8) * .4;
  x.filter = 'blur(5px)'; x.fillStyle = 'rgba(76,48,35,.92)'; x.beginPath(); for (let i = 0; i <= 40; i++) { const t = .13 + i / 40 * .82; x.lineTo(t * W, (orta(t) - kal(t) * .82) * H); } for (let i = 40; i >= 0; i--) { const t = .13 + i / 40 * .82; x.lineTo(t * W, (orta(t) + kal(t) * .82) * H); } x.fill(); x.filter = 'none';
  for (let i = 0; i < 520; i++) { const t = .012 + rs(i) * .9, v = (rs(i + 999) * 2 - 1), k = kal(t), y0 = (orta(t) + v * k * .95) * H, uz = 34 + 34 * rs(i + 77), eg = lerp(-.75, .12, sm(0, .3, t)) + v * -.28 * sm(.05, .5, t); const c = rs(i + 40); x.strokeStyle = `rgba(${60 + 44 * c | 0},${38 + 30 * c | 0},${27 + 24 * c | 0},${t < .12 ? .5 : .75})`; x.lineWidth = 1.6 + 1.6 * rs(i + 5); x.beginPath(); x.moveTo(t * W, y0); x.quadraticCurveTo(t * W + uz * .5, y0 + eg * uz * .6, t * W + uz, y0 + eg * uz * .6 - v * 3); x.stroke(); }
};
const KX = [[.108, .285], [.185, .295], [.27, .287], [.352, .255], [.418, .204]];
function kasGeo(s) {
  const c = new THREE.CatmullRomCurve3(KX.map(p => V(p[0], p[1], 0))), n = 28, m = 6, P = [], U = [], N = [], ix = [], a = V(0, 0, 0), t = V(0, 0, 0), S = new Float32Array(7);
  for (let i = 0; i <= n; i++) { c.getPoint(i / n, a); c.getTangent(i / n, t); for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1, X = a.x - t.y * v * .037, Y = a.y + t.x * v * .037, e = 2e-3, h = .003 + .008 * (1 - v * v) * Math.min(1, i / n * 6) * (1 - (i / n) ** 3), z = yuzZ(X, Y); a.z = 0; const nn = V(yuzZ(X - e, Y) - yuzZ(X + e, Y), yuzZ(X, Y - e) - yuzZ(X, Y + e), 2 * e).normalize(); P.push(s * (X + nn.x * h), Y + nn.y * h, z + nn.z * h); nn.x += -t.y * v * .45; nn.y += t.x * v * .45; nn.normalize(); N.push(s * nn.x, nn.y, nn.z); U.push(i / n, j / m); if (i && j) { const q = i * (m + 1) + j, k = [q, q - 1, q - m - 2, q, q - m - 2, q - m - 1]; if (s > 0) ix.push(...k.reverse()); else ix.push(...k); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); return g;
}

// ---------- Ağız: dudak yüzün kendi yaması, içi boşluk, üst diş sırası, dil ----------
// en, köşe y, üst orta y, alt orta y, dudak kalınlığı, diş boyu
const HAL = { gulen: [.205, -.236, -.284, -.37, 1, 0], duz: [.14, -.27, -.29, -.291, 1, 0], uzgun: [.122, -.318, -.289, -.29, 1, 0], konus: [.16, -.25, -.274, -.4, 1.05, .016], kah: [.22, -.228, -.281, -.455, .95, .026], sasir: [.06, -.33, -.285, -.392, 1.2, 0] };
const AN = 72, AS = [.12, .26, .42, .6, .8, 1], AM = 7 + AS.length, DN = 22, DM = 4, LN = 14, LM = 6;
const dudakR = [.85, .53, .52], icR = [.17, .045, .05], icU = [.13, .035, .04], disR = [1.12, 2.35, 3.5], dilR = [.56, .23, .25];
function agiz() {
  const g = new THREE.Group(), n1 = AN * AM + 1, n2 = n1 + (DN + 1) * (DM + 1), nk = n2 + (LN + 1) * (LM + 1), P = new Float32Array(nk * 3), C = new Float32Array(nk * 3), ix = [], geo = new THREE.BufferGeometry(), nS = new Float32Array(AN * 6), S = new Float32Array(7);
  for (let i = 0; i < AN; i++) { const c = (i + 1) % AN; ix.push(n1 - 1, i, c); for (let j = 0; j < AM - 1; j++) { const a = j * AN + i, b = a + AN, e = j * AN + c, d = e + AN; ix.push(a, b, d, a, d, e); } }
  const izgara = (b, n, m) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * (m + 1) + j; ix.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1); } }; izgara(n1, DN, DM); izgara(n2, LN, LM);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nk * 3), 3)); geo.setIndex(ix); geo.boundingSphere = new THREE.Sphere(V(0, -.3, .42), .4);
  const koy = (k, x, y, z, r, q, b) => { k *= 3; P[k] = x; P[k + 1] = y; P[k + 2] = z; C[k] = r; C[k + 1] = q; C[k + 2] = b; };
  const yaz = ([W, yc, yu, yl, kl, di]) => {
    const ust = u => { const a = Math.abs(u); return yu + (yc - yu) * a ** 1.9; }, alt = u => yl + (yc - yl) * Math.abs(u) ** 2.4, gz = Math.min(1, Math.max(0, (yc - yu) / .03));
    for (let i = 0; i < AN; i++) {
      const th = i / AN * 2 * Math.PI, c = Math.cos(th), si = Math.sin(th), u = Math.sign(c) * Math.pow(Math.abs(c), .85), yk = si >= -1e-6, cx = u * W, cy = yk ? Math.max(ust(u), alt(u)) : Math.min(alt(u), ust(u)), ox = DA[0] + c * DA[2], oy = DA[1] + si * DA[si > 0 ? 4 : 3]; let dx = ox - cx, dy = oy - cy; const L = Math.hypot(dx, dy); dx /= L; dy /= L;
      const ky = Math.abs(u) ** 6, t = kl * (yk ? .0095 : .007) * Math.pow(1 - Math.abs(u) ** 3, .6) + .0035, my = (yu + yl) / 2;
      for (let j = 0; j < AM; j++) {
        const m = j * AN + i; let d, h, r = 1, q = 1, b = 1;
        if (j === 0) { D.az(cx * .97, lerp(cy, my, .1), S); koy(m, cx * .95, cy - Math.sign(si) * .004 - dy * -.012, S[0] - .036, ...(si > 0 ? icU : icR)); continue; }
        // dudak kesiti: içe dönen kenar, dolgun orta, tene karışan sınır
        if (j < 7) { d = t * [0, 0, .22, .5, .8, 1.15][j - 1]; d *= yk ? 1 + .22 * bump(Math.abs(u), .2, .14) - .2 * bump(u, 0, .08) : 1; h = [-.014, -.003, .002, .0035, .0025, .0005][j - 1] * (1 - .75 * ky); const e = [1.1, 1, .92, .78, .42, .08][j - 1]; r = lerp(1, dudakR[0], Math.min(1, e)); q = lerp(1, dudakR[1], Math.min(1, e)); b = lerp(1, dudakR[2], Math.min(1, e)); if (j < 3) { const k = j < 2 ? .5 : .8; r *= k; q *= k * .85; b *= k * .8; } if (!yk && j > 3) { const k = .42; r = lerp(r, 1, k); q = lerp(q, 1, k); b = lerp(b, 1, k); } }
        else { const s = AS[j - 7]; d = lerp(t * 1.15, L, s); h = 0; const kos = ky * (1 - sm(0, .5, s)); r = 1 - .05 * kos; q = 1 - .13 * kos; b = 1 - .13 * kos; h = 0; }
        const X = cx + dx * d, Y = cy + dy * d; D.az(X, Y, S); h += lerp(.026, .014, sm(-.7, .5, si)) * bump(X, 0, .13) * (j < 7 ? 1 : 1 - sm(0, .7, AS[j - 7])); h -= .004 * gz * bump(Math.abs(X), W + .012, .04) * bump(Y, yc + .002, .032) * (j < AM - 1 ? 1 : 0);
        koy(m, X + S[1] * h, Y + S[2] * h, S[0] + S[3] * h, S[4] * r, S[5] * q, S[6] * b); if (j > AM - 3) nS.set([S[1], S[2], S[3]], ((j - AM + 2) * AN + i) * 3);
      }
    }
    D.az(0, (yu + yl) / 2, S); koy(n1 - 1, 0, (yu + yl) / 2, S[0] - .044, ...icU);
    for (let i = 0; i <= DN; i++) { const u = (i / DN * 2 - 1) * .8, X = u * W, a = Math.abs(u) / .8, Y0 = ust(u) + .012, hh = (di > .003 ? .012 : 0) + di * Math.pow(Math.max(0, 1 - a ** 4), .5) ; D.az(X, ust(u), S); for (let j = 0; j <= DM; j++) { const v = j / DM; koy(n1 + i * (DM + 1) + j, X, Y0 - hh * v, S[0] - .02 + (di > .003 ? .007 : -.02) * Math.sin(v * 2.4) , disR[0] * (.82 + .18 * v), disR[1] * (.76 + .24 * v), disR[2] * (.72 + .28 * v)); } }
    const dw = W * .62, dh = Math.max(.004, (yu - yl) * .5); for (let i = 0; i <= LN; i++) { const u = i / LN * 2 - 1, X = u * dw; D.az(X, yl, S); const kk = Math.sqrt(Math.max(0, 1 - u * u)), z0 = S[0]; for (let j = 0; j <= LM; j++) { const v = j / LM; koy(n2 + i * (LM + 1) + j, X, yl - .004 + (yc - yl) * Math.abs(u * .62) ** 2.5 + dh * kk * (1 - v) + .002 * bump(u, 0, .12) * -1, z0 - .04 + .028 * Math.sin(v * 1.7) * kk, dilR[0] * (.62 + .38 * v), dilR[1] * (.55 + .45 * v), dilR[2] * (.55 + .45 * v)); } }
    geo.computeVertexNormals(); const N = geo.attributes.normal.array; for (let j = 0; j < 2; j++) for (let i = 0; i < AN; i++) { const w = (j * AN + i) * 3, m = ((AM - 2 + j) * AN + i) * 3; for (let c = 0; c < 3; c++) N[m + c] = j ? nS[w + c] : (N[m + c] + nS[w + c]) / 2; }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.normal.needsUpdate = true;
  };
  const o = new THREE.Mesh(geo, tenY); o.receiveShadow = true; g.add(o); let cur = null; const hed = [];
  g.userData = { mood: 1, talk: 0, gul: 0, upd() {
    const u = g.userData, m = u.mood, A = m >= 2 ? HAL.sasir : m >= .5 ? HAL.gulen : m >= 0 ? HAL.duz : HAL.uzgun; for (let i = 0; i < 6; i++) hed[i] = lerp(lerp(A[i], HAL.kah[i], u.gul), HAL.konus[i], Math.min(1, u.talk * 1.35) * (1 - .7 * u.gul));
    if (!cur) cur = [...hed]; else { let f = 0; for (let i = 0; i < 6; i++) { const e = (hed[i] - cur[i]) * .4; cur[i] += e; f += Math.abs(e); } if (f < 1e-4) return; } yaz(cur);
  } }; g.userData.upd(); return g;
}

// ---------- Kulak: kıvrık kenar, iç kıvrım, çukur, meme ----------
function kulakGeo(s) {
  const n = 44, m = 20, P = [], C = [], ix = [], dis = a => { const c = Math.cos(a), q = Math.sin(a); return [c * (.098 + .022 * q) * (c < 0 ? .85 : 1) - .012 * (q < -.3 ? (-q - .3) * 2.2 : 0), q * (q > 0 ? .148 : .152)]; };
  const w = (r, a, x, y) => { const ark = sm(-.75, -.15, Math.cos(a)) * .9 + .1; return .03 * bump(r, .87, .12) * ark - .012 * bump(r, .68, .1) * ark + .012 * bump(r, .5, .1) * sm(-.3, .4, Math.cos(a)) - .02 * Math.exp(-((x + .012) ** 2 / .0016 + (y - .0) ** 2 / .0034)) + .016 * Math.exp(-((x + .06) ** 2 / .0005 + (y + .02) ** 2 / .0009)) + .012 * Math.exp(-((x + .02) ** 2 / .002 + (y + .11) ** 2 / .0012)); };
  for (let k = 0; k < 2; k++) for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, r = j / m, R = k ? r : r, [X, Y] = dis(a), x = X * R, y = Y * R, yuv = Math.sqrt(Math.max(0, 1 - r ** 8)), z = k ? -.03 * yuv - .045 * (1 - r * r) : w(r, a, x, y) * yuv; P.push(s * x, y, z); const de = k ? 0 : Math.min(1, .95 * Math.exp(-((x + .012) ** 2 / .0018 + (y - .002) ** 2 / .0038)) + .5 * bump(r, .69, .1) * sm(-.4, .2, Math.cos(a))), al = k ? .1 : .22; C.push(1 - .22 * de, 1 - .42 * de - al * .5, 1 - .45 * de - al * .5); }
  const q = (a, b, c, k) => (s > 0) !== !!k ? ix.push(a, b, c) : ix.push(a, c, b); for (let k = 0; k < 2; k++) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = k * (m + 1) * n, a = o + j * n + i, b = a + n, c = o + j * n + (i + 1) % n, d = c + n; q(a, b, d, k); if (j) q(a, d, c, k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; // ön ve arka kabuk kenarda aynı normalle birleşir
  const t = V(0, 0, 0), u = V(0, 0, 0); for (let i = 0; i < n; i++) { const a = m * n + i, b = a + (m + 1) * n; t.fromBufferAttribute(N, a).add(u.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, t.x, t.y, t.z); N.setXYZ(b, t.x, t.y, t.z); } for (const k of [0, (m + 1) * n]) { t.set(0, 0, 0); for (let i = 0; i < n; i++) t.add(u.fromBufferAttribute(N, k + i)); t.normalize(); for (let i = 0; i < n; i++) N.setXYZ(k + i, t.x, t.y, t.z); }
  return g;
}

const hazirla = () => D ||= {
  gz: tablo(.03, .42, -.13, .23, 110), gd: tablo(.03, .42, -.13, .23, 60, 1), az: tablo(-.31, .31, -.5, -.18, 120), bas: sakla(basGeo()), kulak: [-1, 1].map(s => sakla(kulakGeo(s))), kas: [-1, 1].map(s => sakla(kasGeo(s))), kure: sakla(kureUV(GOZ.r, 1.75, 44, 20)), kornea: sakla(kureUV(GOZ.r * 1.012, 1.35, 28, 9)),
  akM: new THREE.MeshPhysicalMaterial({ map: doku(512, 512, irisCiz), roughness: .5, specularIntensity: .2 }), korM: new THREE.MeshBasicMaterial({ map: doku(512, 512, korneaCiz), transparent: true, depthWrite: false, toneMapped: false }), kasM: new THREE.MeshStandardMaterial({ map: doku(512, 128, kasCiz), transparent: true, depthWrite: false, roughness: .85 })
};
// Yüzü baş grubuna kurar. eyes ve mo alive()'a verilir; tick her karede kaş, kahkaha ve yanak hareketini sürer.
export function yuzKur(head) {
  hazirla(); const ek = (q, m, golge) => { const o = new THREE.Mesh(q, m); o.receiveShadow = true; o.castShadow = golge; head.add(o); return o; };
  ek(D.bas, tenY, true); [-1, 1].forEach((s, i) => { const e = ek(D.kulak[i], tenY, true); e.scale.setScalar(1.1); e.position.set(s * .578, -.1, -.13); e.rotation.set(0, s * .68, s * -.1, 'YXZ'); });
  const eyes = [-1, 1].map(s => { const e = goz(s); head.add(e); return e; }), brows = [0, 1].map(i => { const b = ek(D.kas[i], D.kasM, false); b.receiveShadow = false; return b; }), mo = agiz(); head.add(mo); let gul = 0;
  return { eyes, brows, mo, tick(dt, t, f) {
    const c = f.pose === 'cheer', k = Math.min(1, dt * 10); gul += ((c ? 1 : 0) - gul) * k; if (gul < .002) gul = 0; if (gul > .995) gul = 1; for (const e of eyes) e.userData.gul = gul; mo.userData.gul = gul;
    brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = .014 * gul + (f.pose === 'wave' ? .01 : 0) + (f.talking ? Math.sin(t * 5) * .006 : 0) + s * .002; });
  } };
}
