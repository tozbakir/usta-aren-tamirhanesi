// Aren'in başından aşağısı: ayıcıklı muslin pijama, tombul kollar, eller, bacaklar ve tüylü ayıcık terlikler
import { THREE } from './core.js';
import { V, sakla, mat, mesh, grp, birles } from './models.js';

// Karakter levhasındaki oran: baş boyun üçte biri. bas: boyun grubunun, boy: bütün gövdenin ölçeği (ayaklar yerde kalır).
export const ORAN = { bas: .64, boy: 1.18 };

// ---------- Küçük araçlar ----------
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, tepe = (x, c, w) => Math.exp(-((x - c) ** 2) / (w * w));
const rs = i => (Math.sin(i * 127.1 + 3.7) * 43758.5 % 1 + 1) % 1;
// Kendi deposu: models.js içindeki G() uv siler, desen bu yüzden bembeyaz çıkıyordu
const depo = new Map(), D = (k, f) => { let g = depo.get(k); if (!g) depo.set(k, g = sakla(f())); return g; };
// [x, y1, y2, ...] satırlarından yumuşak (tek yönlü Hermite) profil okuyucu
const profil = T => { const n = T.length, K = T[0].length - 1, d = T.map((_, i) => Array.from({ length: K }, (_, k) => { const e = j => (T[j + 1][k + 1] - T[j][k + 1]) / (T[j + 1][0] - T[j][0]); if (!i) return e(0); if (i === n - 1) return e(n - 2); const a = e(i - 1), b = e(i); return a * b <= 0 ? 0 : 2 * a * b / (a + b); })); return x => { let i = 0; while (i < n - 2 && x > T[i + 1][0]) i++; const h = T[i + 1][0] - T[i][0], t = Math.min(1, Math.max(0, (x - T[i][0]) / h)), t2 = t * t, t3 = t2 * t; return Array.from({ length: K }, (_, k) => (2 * t3 - 3 * t2 + 1) * T[i][k + 1] + (t3 - 2 * t2 + t) * h * d[i][k] + (3 * t2 - 2 * t3) * T[i + 1][k + 1] + (t3 - t2) * h * d[i + 1][k]); }; };
// Parçaları tek örgüde toplar: f(i,j) => [x,y,z,u,v,koyuluk]
class Orgu {
  constructor() { this.p = []; this.t = []; this.c = []; this.i = []; }
  izgara(nu, nv, f, ters = false, renk = [1, 1, 1]) { const b = this.p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv, i, j), k = q[5] ?? 1; this.p.push(q[0], q[1], q[2]); this.t.push(q[3] ?? 0, q[4] ?? 0); this.c.push(renk[0] * k, renk[1] * k, renk[2] * k); if (i && j) { const m = b + j * (nu + 1) + i, a = m - 1, d = m - nu - 1, e = d - 1; ters ? this.i.push(m, d, a, d, e, a) : this.i.push(m, a, d, d, a, e); } } return this; }
  // Yarıçapı değişen boru; uçları sivrilip kapanır
  boru(pts, r, yan = 6, renk, kapali = false) { const n = pts.length - 1, T = V(0, 0, 0), N = V(0, 1, 0), B = V(0, 0, 0), F = []; pts.forEach((p, i) => { T.copy(pts[kapali && i === n ? 1 : Math.min(n, i + 1)]).sub(pts[kapali && !i ? n - 1 : Math.max(0, i - 1)]).normalize(); if (!i && Math.abs(T.y) > .9) N.set(1, 0, 0); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N); F.push([N.clone(), B.clone()]); }); return this.izgara(yan, n, (u, v, i, j) => { const R = (typeof r === 'function' ? r(v) : r) * (kapali || (j && j < n) ? 1 : .05), a = u * 2 * Math.PI, p = pts[j], [x, y] = F[j], c = Math.cos(a) * R, s = Math.sin(a) * R; return [p.x + x.x * c + y.x * s, p.y + x.y * c + y.y * s, p.z + x.z * c + y.z * s]; }, false, renk); }
  kat(g, renk, m) { const q = m ? g.clone().applyMatrix4(m) : g, P = q.attributes.position, b = this.p.length / 3; for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.t.push(0, 0); this.c.push(...(typeof renk === 'function' ? renk(P.getX(i), P.getY(i), P.getZ(i)) : renk)); } for (const i of q.index.array) this.i.push(i + b); return this; }
  // Üst üste gelen köşelerin normallerini ortalar: dikişte gölge kırılması olmaz
  bitir(uv = true, aci = .4) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals();
    const N = g.attributes.normal.array, P = this.p, M = new Map(); for (let i = 0; i < P.length; i += 3) { const k = Math.round(P[i] * 2e4) + ',' + Math.round(P[i + 1] * 2e4) + ',' + Math.round(P[i + 2] * 2e4); (M.get(k) || M.set(k, []).get(k)).push(i); }
    const Y = N.slice(); for (const l of M.values()) if (l.length > 1) for (const a of l) { let x = 0, y = 0, z = 0; for (const b of l) if (N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2] > aci) { x += N[b]; y += N[b + 1]; z += N[b + 2]; } const n = Math.hypot(x, y, z) || 1; Y[a] = x / n; Y[a + 1] = y / n; Y[a + 2] = z / n; } N.set(Y); return g;
  }
}
// Uzaklık alanından pürüzsüz yüzey (surface nets); X, Y, Z ızgara çizgileri
function netle(f, X, Y, Z) {
  const a = X.length, b = Y.length, c = Z.length, F = new Float32Array(a * b * c), id = (i, j, k) => i + a * (j + b * k), H = new Int32Array(a * b * c).fill(-1), p = [], ix = [], nr = [];
  for (let k = 0; k < c; k++) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) F[id(i, j, k)] = f(X[i], Y[j], Z[k]);
  for (let k = 0; k < c - 1; k++) for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) {
    let n = 0, x = 0, y = 0, z = 0; const q = (A, B, C, d) => { const u = F[id(i + A, j + B, k + C)], v = F[id(i + A + (d === 0), j + B + (d === 1), k + C + (d === 2))]; if (u < 0 === v < 0) return; const t = u / (u - v), P = [A, B, C]; P[d] = t; x += P[0]; y += P[1]; z += P[2]; n++; };
    for (const A of [0, 1]) for (const B of [0, 1]) { q(0, A, B, 0); q(A, 0, B, 1); q(A, B, 0, 2); } if (!n) continue;
    H[id(i, j, k)] = p.length / 3; p.push(lerp(X[i], X[i + 1], x / n), lerp(Y[j], Y[j + 1], y / n), lerp(Z[k], Z[k + 1], z / n));
  }
  const dik = (i, j, k, d) => { const u = F[id(i, j, k)], v = F[id(i + (d === 0), j + (d === 1), k + (d === 2))]; if (u < 0 === v < 0) return; const s = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], e = (d + 1) % 3, h = (d + 2) % 3; s[1][e] = s[2][e] = s[2][h] = s[3][h] = -1; const q = s.map(o => H[id(i + o[0], j + o[1], k + o[2])]); if (q.some(o => o < 0)) return; u < 0 ? ix.push(q[0], q[1], q[2], q[0], q[2], q[3]) : ix.push(q[0], q[2], q[1], q[0], q[3], q[2]); };
  for (let k = 1; k < c - 1; k++) for (let j = 1; j < b - 1; j++) for (let i = 1; i < a - 1; i++) for (let d = 0; d < 3; d++) dik(i, j, k, d);
  const e = 1e-3; for (let i = 0; i < p.length; i += 3) { let [x, y, z] = [p[i], p[i + 1], p[i + 2]]; for (let q = 0; q < 2; q++) { const w = f(x, y, z), gx = f(x + e, y, z) - w, gy = f(x, y + e, z) - w, gz = f(x, y, z + e) - w, n = Math.hypot(gx, gy, gz) || 1; if (q) nr.push(gx / n, gy / n, gz / n); else { const t = Math.max(-.003, Math.min(.003, w)); x -= gx / n * t; y -= gy / n * t; z -= gz / n * t; p[i] = x; p[i + 1] = y; p[i + 2] = z; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(ix); return g;
}
const aralik = (a, b, h) => { const n = Math.ceil((b - a) / h); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const kap = (x, y, z, A, B, r, R) => { const a = B[0] - A[0], b = B[1] - A[1], c = B[2] - A[2], p = x - A[0], q = y - A[1], s = z - A[2], t = Math.min(1, Math.max(0, (p * a + q * b + s * c) / (a * a + b * b + c * c))); return Math.hypot(p - a * t, q - b * t, s - c * t) - r - (R - r) * t; };
const elp = (x, y, z, C, R) => { const a = (x - C[0]) / R[0], b = (y - C[1]) / R[1], c = (z - C[2]) / R[2], k = Math.hypot(a, b, c), m = Math.hypot(a / R[0], b / R[1], c / R[2]); return m < 1e-6 ? -Math.min(...R) : k * (k - 1) / m; };

// ---------- Kumaş ----------
const EN = .2, BOYU = .21; // desen karosu, dünya ölçüsünde: ayıcıklar her parçada aynı boy ve dik
const tuval = (w, h, ciz, renkli) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (renkli) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const dokuma = (x, w, h, a, tek) => { for (let i = 0; i < 46; i++) { const d = rs(i * 3) > .5, e = rs(i + 40), q = (i % 23) / 23 + e * .02, o = a * (.35 + e * .65); x.fillStyle = tek || rs(i * 7) > .4 ? `rgba(176,146,104,${o})` : `rgba(255,255,255,${o * 1.4})`; d || i % 2 ? x.fillRect(q * w, 0, 1 + e * 2.4, h) : x.fillRect(0, q * h, w, 1 + e * 2.4); } };
const ayiT = tuval(512, 538, (x, W, H) => {
  x.fillStyle = '#e6d3b3'; x.fillRect(0, 0, W, H); dokuma(x, W, H, .2);
  const o = (c, a, b, p, q = p) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, p, q, 0, 0, 7); x.fill(); }, kafa = '#956b49', acik = '#b88d68';
  for (const [a, b] of [[.25, .75], [.75, .25]]) { x.save(); x.translate(a * W, b * H + 8); x.scale(3.2, 3.2); for (const s of [-1, 1]) { o(kafa, s * 25, -23, 11.5); o(acik, s * 24.5, -21.5, 6.2); } o(kafa, 0, 0, 36, 30); o('#ead3b2', 0, 12, 15.5, 12.5); for (const s of [-1, 1]) o('#3a2217', s * 14.5, -3, 3.5, 4); x.fillStyle = '#3a2217'; x.beginPath(); x.moveTo(-6, 5); x.quadraticCurveTo(0, 2.5, 6, 5); x.quadraticCurveTo(4, 11, 0, 11.5); x.quadraticCurveTo(-4, 11, -6, 5); x.fill(); x.strokeStyle = '#3a2217'; x.lineWidth = 1.7; x.lineCap = 'round'; x.beginPath(); x.moveTo(-6, 15.5); x.quadraticCurveTo(-3, 19, 0, 15.5); x.quadraticCurveTo(3, 19, 6, 15.5); x.moveTo(0, 11); x.lineTo(0, 15.5); x.stroke(); x.restore(); }
}, true);
const dokuT = tuval(256, 256, (x, w, h) => { x.fillStyle = '#999'; x.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) { x.fillStyle = `rgba(${i % 2 ? '40,40,40' : '235,235,235'},.16)`; x.fillRect(i * 4, 0, 2, h); x.fillRect(0, i * 4, w, 2); } dokuma(x, w, h, .5, true); });
const kumasM = () => new THREE.MeshStandardMaterial({ map: ayiT, bumpMap: dokuT, bumpScale: .7, vertexColors: true, roughness: .92, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
const kumas = kumasM(), kumasS = kumasM(); // S: kemikli parçalar için ayrı kopya, gölgelendirici değişip durmasın
const boyali = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 }), tuyM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }); // ince tüyün arkası da zeminin normaliyle aydınlanır
tuyM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; tuyM.customProgramCacheKey = () => 'tuy';
const dugmeM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 }), goz = mat(0x24130c, { roughness: .18 });
const R = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, BIYE = R(0x573726);

// ---------- Pijama üstü ----------
// y: yarı en, ön derinlik, arka derinlik
const UST = profil([[.58, .334, .268, .242], [.72, .32, .268, .23], [.85, .298, .26, .208], [.96, .28, .243, .188], [1.07, .268, .213, .172], [1.15, .263, .18, .158], [1.2, .252, .153, .147], [1.25, .217, .128, .134], [1.285, .173, .112, .122], [1.31, .14, .103, .113], [1.345, .115, .096, .106]]);
const kesit = (P, a, y, k = 0) => { const [w, f, b] = P(y), s = Math.sin(a), c = Math.cos(a), r = Math.pow(Math.abs(s) ** 2.35 + Math.abs(c) ** 2.35, -1 / 2.35), d = c > 0 ? f : b, n = Math.hypot(s / w, c / d) || 1; return [s * r * w + s / w / n * k, y, c * r * d + c / d / n * k]; };
// Birkaç büyük yumuşak kıvrım: etekte dalga, koltuk altından çekilme, göbek üstünde gevşeklik
const kivrim = (a, y) => { const s = Math.sin(a), e = sm(.95, .6, y), A = Math.abs(a); return .014 * e * Math.sin(a * 6 + 1.2 * Math.sin(a * 2)) + .009 * tepe(A, 1.25, .45) * Math.sin((y - A * .16) * 46) * sm(1.16, 1.02, y) * sm(.7, .86, y) - .005 * tepe(y, 1.02 - .1 * Math.abs(s), .03) * sm(.5, .9, A) * sm(2.6, 2, A) + .004 * Math.cos(a) * tepe(y, .8, .1); };
const xAci = (x, y) => { let a = 0, b = Math.PI / 2; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; kesit(UST, m, y)[0] < Math.abs(x) ? a = m : b = m; } return a * Math.sign(x); };
const sar = a => Math.atan2(Math.sin(a), Math.cos(a)), ustN = (a, y, k = 0) => (a = sar(a), kesit(UST, a, y, k + kivrim(a, y)));
const onde = (x, y, k) => { const p = ustN(xAci(x, y), y, k); return V(...p); };
// Yaka açıklığı: göğüste V, ensede yuvarlak
const yakaY = (x, on) => on ? Math.min(1.338, 1.136 + Math.abs(x) * 1.62) : 1.338;
const etek = a => .625 - .03 * tepe(Math.abs(a), 0, .7) + .022 * tepe(Math.abs(a), Math.PI / 2, .5);
const kenarX = (s, y) => s < 0 ? lerp(.013, -.016, sm(.735, .6, y)) : lerp(-.03, .026, sm(.75, .61, y)); // sağ ön, sol önün üstüne biner; etekte aralanır
function ustGeo() {
  const o = new Orgu(), NV = 20;
  const yanU = [], arkaEn = (st, j) => { let l = 0; for (let i = 1; i < st.length; i++) l += Math.hypot(st[i][j][0] - st[i - 1][j][0], st[i][j][2] - st[i - 1][j][2]); return l; };
  const parca = (nu, aci, faz, yon, k) => {
    const st = []; for (let i = 0; i <= nu; i++) { const u = i / nu; let a = .9, b = 1.338; for (let q = 0; q < 16; q++) { const m = (a + b) / 2, A = aci(u, m), p = ustN(A, m); m < yakaY(p[0], Math.cos(A) > 0) ? a = m : b = m; } const y1 = a, y0 = etek(sar(aci(u, .62))), s = []; for (let j = -2; j <= NV; j++) { const t = Math.max(0, j) / NV, y = j === -2 ? y0 + .05 : lerp(y0, y1, t), A = aci(u, y), kk = k(A, y); s.push([...ustN(A, y, j < 0 ? kk - .013 : kk), sar(A), y]); } st.push(s); }
    // Kumaş boyunca ölçülen yatay uzunluk: ayıcıklar gövde daralınca basılmaz
    const L = Array.from({ length: NV + 3 }, (_, j) => { const l = [st[0][j][0]]; for (let i = 1; i <= nu; i++) l.push(l[i - 1] + Math.hypot(st[i][j][0] - st[i - 1][j][0], st[i][j][2] - st[i - 1][j][2]) * yon); return faz ? l.map(q => (q - faz[0]) / EN + .25) : l.map(q => (q - l[nu / 2]) / (l[nu / 2] - l[0])); }), ORT = 2; // desen yan dikişte bel hizasında tutar
    if (faz) yanU.push(L[ORT][nu]); else { const [a, b] = yanU, B = a + Math.round(b + arkaEn(st, ORT) / EN - a); for (const l of L) { const orta = (b + B) / 2, yr = (B - b) / 2, bu = arkaEn(st, L.indexOf(l)) / arkaEn(st, ORT); l.forEach((q, i) => { l[i] = orta + q * yr * bu; }); } }
    o.izgara(nu, NV + 2, (u, v, i, j) => { const q = st[i][j], y = q[4], a = q[3], kol = Math.hypot(q[0] - Math.sign(q[0]) * .25, (q[1] - 1.1) * .8, q[2]), kv = kivrim(a, y); return [q[0], q[1], q[2], L[j][i], (y - .977) / BOYU + .25, (j < 2 ? .5 : 1) * (1 - .32 * sm(.14, .05, kol)) * Math.min(1.04, 1 + kv * 14)]; }, yon < 0);
  };
  const kat = s => (a, y) => s < 0 ? .01 * sm(-.1, 0, kesit(UST, a, y)[0]) : -.002 * sm(.06, 0, kesit(UST, a, y)[0]);
  for (const s of [-1, 1]) parca(18, (u, y) => { const a0 = xAci(kenarX(s, y), y); return lerp(a0, s * Math.PI / 2, u ** .92); }, s < 0 ? [-.114] : [.145], s, kat(s));
  parca(28, u => Math.PI * (.5 + u), null, 1, () => 0);
  // Yaka: katlanan kenar (iç) ile dış kenar arasında kabaran devrik kumaş; anahtar noktalar levhadan
  const { ic, dis } = yakaEgri(), M = 60, S = 6;
  for (const s of [-1, 1]) { const I = ic.getPoints(M), O = dis.getPoints(M); let l = 0; const U = [0]; for (let i = 1; i <= M; i++) { l += I[i].clone().add(O[i]).sub(I[i - 1]).sub(O[i - 1]).length() / 2; U.push(l); }
    o.izgara(M, S + 2, (u, v, i, j) => { const a = I[i], b = O[i], w = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (j < 2) { const q = j ? .004 : .03; return [s * (a.x - a.x * q * 2), a.y - q, a.z * (1 - q * .8), s * (U[i] - .13) / EN + .25, (w + .055 + q * .5) / BOYU, .7]; } const t = (j - 1) / (S + 1), k = Math.sin(Math.PI * Math.min(1, t * 1.06)) * w * .17, nx = a.x + b.x, nz = a.z + b.z + .03, n = Math.hypot(nx, nz, .12); return [s * (lerp(a.x, b.x, t) + nx / n * k), lerp(a.y, b.y, t) + .12 / n * k, lerp(a.z, b.z, t) + nz / n * k, s * (U[i] - .13) / EN + .25, (lerp(w, 0, t) + .055) / BOYU, 1]; }, s < 0); }
  return o.bitir();
}
let yk; const yakaEgri = () => yk ||= (() => {
  const K = [[[0, 1.14], [.0, 1.133]], [[.028, 1.184], [.058, 1.143]], [[.05, 1.22], [.108, 1.158]], [[.058, 1.232], [.134, 1.174]], [[.063, 1.241], [.135, 1.187]], [[.068, 1.249], [.125, 1.218]], [[.071, 1.254], [.122, 1.226]], [[.074, 1.259], [.13, 1.226]], [[.082, 1.272], [.175, 1.221]], [[.088, 1.282], [.196, 1.23]], [[.095, 1.294], [.204, 1.25]]], ic = [], dis = [];
  for (const [a, b] of K) { ic.push(onde(a[0], a[1], .006)); dis.push(onde(b[0], b[1], .016)); }
  for (const [q, y, d] of [[1.35, 1.318, 1.272], [1.75, 1.34, 1.285], [2.15, 1.349, 1.285], [2.6, 1.352, 1.284], [3.1416, 1.353, 1.283]]) { ic.push(V(Math.sin(q) * .121, y, Math.cos(q) * .108)); const p = ustN(q, d, .02); dis.push(V(...p)); }
  return { ic: new THREE.CatmullRomCurve3(ic, false, 'centripetal'), dis: new THREE.CatmullRomCurve3(dis, false, 'centripetal') };
})();
function biyeGeo() { // yaka, ön kenar ve etek biyesi tek parça
  const o = new Orgu(), { dis } = yakaEgri(), P = dis.getPoints(54); o.boru([...P.slice(1).reverse().map(p => V(-p.x, p.y, p.z)), ...P], .0078, 5, BIYE, true);
  const yol = [], kn = (s, y, k) => { const a = xAci(kenarX(s, y), y); return V(...ustN(a, y, k)); }; for (let i = 0; i <= 14; i++) yol.push(kn(-1, lerp(1.142, etek(0) + .004, i / 14), .01)); const a0 = xAci(kenarX(-1, .6), .6), a1 = xAci(kenarX(1, .6), .6); for (let i = 1; i < 50; i++) { const a = a0 - (2 * Math.PI + a0 - a1) * i / 50, A = Math.atan2(Math.sin(a), Math.cos(a)); yol.push(V(...ustN(A, etek(A), -.004 + .012 * sm(.12, 0, Math.abs(A))))); } for (let i = 0; i <= 8; i++) yol.push(kn(1, lerp(etek(0) + .004, .76, i / 8), .001));
  o.boru(yol, v => v < .2 ? 0.0078 : .0052, 6, BIYE); return o.bitir(false);
}
function dugmeGeo() { const o = new Orgu(), a = R(0x83532c), k = R(0x4a2a17), T = new THREE.LatheGeometry([[.0001, .0045], [.0095, .0045], [.012, .0085], [.0155, .0085], [.0185, .005], [.0185, 0]].reverse().map(p => new THREE.Vector2(...p)), 13), N = new THREE.CylinderGeometry(.0024, .0024, .002, 6); for (const y of [1.075, .959, .831, .722]) { const p = onde(-.016, y, .011), q = onde(-.016, y + .02, .011), m = new THREE.Matrix4().makeRotationX(Math.PI / 2 - Math.atan2(p.z - q.z, .02)).setPosition(p.x, p.y, p.z); o.kat(T, (x, yy, z) => Math.hypot(x - p.x, yy - p.y) < .0115 ? a.map(c => c * .72) : a, m); for (const s of [-1, 1]) o.kat(N, k, m.clone().multiply(new THREE.Matrix4().makeTranslation(s * .0042, .0048, 0))); } return o.bitir(false, .75); }

// ---------- Kol yeni ----------
const YEN = profil([[-.198, .101], [-.15, .1], [-.09, .098], [0, .094], [.05, .079], [.082, .044], [.0945, .001]]);
const yenR = (y, a, m) => YEN(y)[0] + (m ? .0065 : 0) + (y < .02 ? .0055 * Math.sin(a * 3 + y * 18 + 1) * sm(.02, -.06, y) * sm(-.15, -.12, y) : 0) + .006 * tepe(y, -.06 + .03 * Math.sin(a), .02) * Math.sin(a * 2);
function yenGeo(s) {
  const o = new Orgu(), Y = [-.15, -.199, -.196, -.17, -.147, -.1455, -.125, -.1, -.075, -.05, -.025, 0, .022, .044, .062, .076, .087, .0945], N = 26;
  o.izgara(N, Y.length - 1, (u, v, i, j) => { const y = Y[j], a = u * 2 * Math.PI, m = j > 0 && j < 5, r = yenR(y, a, m) + (j < 1 ? -.012 : 0), x = Math.sin(a) * r * .98, z = Math.cos(a) * r; return [x, y, z, (u - .25) * 3 + .25, (y + .062) / BOYU + .25, (j < 1 ? .5 : 1) * (1 + 18 * Math.min(.002, r - YEN(y)[0] - (m ? .0065 : 0))) * (1 - .3 * sm(.02, .06, y))]; });
  const c = []; for (let i = 0; i <= 24; i++) { const a = -i / 24 * 2 * Math.PI, r = yenR(-.144, a) + .0055; c.push(V(Math.sin(a) * r * .98, -.145, Math.cos(a) * r)); } return [o.bitir(), new Orgu().boru(c, 0.0078, 6, BIYE, true).bitir(false)];
}

// ---------- Şort ----------
// Belde yarım elips, ağdan sonra paça borusu; iki yarı ortada dikişle buluşur
const KALCA = profil([[.36, .33, .19, .168], [.5, .322, .214, .192], [.6, .308, .234, .214], [.72, .285, .225, .205]]), PACA = [.176, .149, .158, .012]; // merkez x, yarı en, yarı derinlik, merkez z
const sortP = (s, f, y, k) => {
  const m = sm(.545, .435, y) ** .8, [w, on, ar] = KALCA(y), sn = Math.sin(f), cs = Math.cos(f), d = cs > 0 ? on : ar, r = Math.pow(Math.abs(sn) ** 2.2 + Math.abs(cs) ** 2.2, -1 / 2.2);
  const hx = sn > 0 ? sn * r * w : 0, hz = cs * r * d, tx = PACA[0] + sn * PACA[1], tz = PACA[3] + cs * PACA[2], n = [sn * (sn > 0 ? 1 : m), cs], q = k + .005 * Math.sin(f * 3 + 1 + s) * sm(.6, .45, y) + .006 * tepe(y, .5 + .05 * sn, .035) * Math.max(0, cs) * sm(0, .5, m);
  return [s * (lerp(hx, tx, m) + n[0] * q), y, lerp(hz, tz, m) + n[1] * q];
};
function sortGeo() {
  const o = new Orgu(), Y = [.44, .376, .379, .4, .4235, .425, .44, .458, .474, .49, .507, .526, .56, .6, .69], K = [-.014, -.006, .0075, .0085, .0075, 0];
  // Üç parça: ön, arka, bacak içi. İç parça desensizdir ki bacak açılınca ayıcıklar esnemesin
  const IC_A = .942, bol = [[-IC_A, Math.PI / 2, 16], [Math.PI / 2, Math.PI + .55, 16], [Math.PI + .55, 2 * Math.PI - IC_A, 7]];
  for (const s of [-1, 1]) { let yan = 0; bol.forEach(([f0, f1, N], q) => {
    const f = i => lerp(f0, f1, i / N), J = Y.length - 5, U = Y.map((y, j) => { const p = Array.from({ length: N + 1 }, (_, i) => sortP(s, f(i), y, K[j] ?? 0)), l = [0]; for (let i = 1; i <= N; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])); return q ? l.map(e => e * s) : l.map(e => (e - l[6] + Math.abs(p[6][0])) * s); }), dk = q ? yan - U[J][0] / EN : 0; if (!q) yan = U[J][N] / EN; // yan dikişte desen tutar
    o.izgara(N, Y.length - 1, (u, v, i, j) => { const y = Y[j], p = sortP(s, f(i), y, K[j] ?? 0), ic = Math.max(0, -Math.sin(f(i))), duz = q > 1 || y < .43 && j < 5; return [...p, U[j][i] / EN + dk, duz ? .5 + (y - .4) * .1 : (y - .535) / BOYU + .5, (j < 1 ? .5 : 1) * (1 - .28 * ic * sm(.38, .5, y)) * (1 - .3 * sm(.6, .68, y))]; }, s < 0);
  }); }
  const g = o.bitir(), P = g.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const x = P.getX(i), w = 1 - sm(.5, .7, P.getY(i)), k = .5 + .5 * Math.sign(x) * sm(0, .07, Math.abs(x) + (P.getY(i) < .49 ? .07 : 0)); si.set([0, 1, 2, 0], i * 4); sw.set([1 - w, w * (1 - k), w * k, 0], i * 4); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}

// ---------- Ten: boyun, kol ve el, baldır ----------
const TEN = [.96, .83, .75], ALLIK = (k, c = [1, .7, .64]) => TEN.map((t, i) => t * lerp(1, c[i], k)); // başla aynı ten, biraz daha sıcak
const BOYUN = profil([[1.02, .225, .195, .15], [1.12, .22, .172, .14], [1.18, .195, .148, .13], [1.23, .15, .118, .112], [1.28, .104, .092, .094], [1.33, .088, .08, .086], [1.42, .086, .08, .085]]);
const boyunGeo = () => { const o = new Orgu(); o.izgara(28, 9, (u, v) => { const y = lerp(1.02, 1.42, v), a = u * 2 * Math.PI, p = kesit(BOYUN, a, y), k = sm(1.22, 1.33, y); p[2] += .004 * tepe(Math.abs(p[0]), .045, .03) * tepe(y, 1.225 + Math.abs(p[0]) * .3, .012) * (Math.cos(a) > 0 ? 1 : 0); return [...p, 0, 0, 1 - .16 * k]; }, false, [.97, .86, .8]); return o.bitir(false); };
const DIRSEK = -.25, BILEK = -.4;
function kolSdf(x, y, z) {
  let d = kap(x, y, z, [0, .0, 0], [0, -.2, .002], .074, .073); d = smin(d, kap(x, y, z, [0, -.2, .002], [0, -.32, .003], .073, .064), .03); d = smin(d, kap(x, y, z, [0, -.32, .003], [0, -.402, 0], .063, .046), .035);
  if (y > -.3) return d; // el: dolgun aya, gevşek ve ucu incelen dört parmak, başparmak öne bakar
  let e = elp(x, y, z, [.001, -.445, -.002], [.034, .052, .054]); e = smin(e, elp(x, y, z, [-.012, -.432, .034], [.026, .036, .027]), .02); d = smin(d, e, .03);
  const P = [[-.04, -.476, -.05, -.523, .0135, .0115], [-.0145, -.484, -.0185, -.545, .0148, .0122], [.013, -.484, .0135, -.549, .015, .0123], [.0395, -.478, .0455, -.538, .0148, .0122]]; let q = 9; P.forEach(([z0, y0, z1, y1, r, R], i) => { const m = [-.009, lerp(y0, y1, .55), lerp(z0, z1, .55)], a = Math.min(kap(x, y, z, [.002, y0, z0], m, r, r * .97), kap(x, y, z, m, [-.022 - (3 - i) * .003, y1, z1], r * .97, R)); q = smin(q, a, .007); }); d = smin(d, q, .014);
  const b = Math.min(kap(x, y, z, [-.012, -.432, .046], [-.02, -.464, .076], .0185, .0165), kap(x, y, z, [-.02, -.464, .076], [-.024, -.498, .084], .0165, .013)); return smin(d, b, .014);
}
function kolGeo(s) {
  // Kol seyrek, el sık ağla örülür; bilekte aynı yüzey üstünde üst üste biner
  const h = .0077, I4 = new THREE.Matrix4(), g = birles([[netle(kolSdf, aralik(-.105, .105, .0135), [...aralik(-.395, .0, .019), .03, .055, .075, .09, .105], aralik(-.105, .11, .0135)), I4], [netle(kolSdf, aralik(-.08, .075, h), aralik(-.578, -.352, h), aralik(-.08, .108, h)), I4]]), P = g.attributes.position, N = g.attributes.normal, n = P.count, c = [], si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = sm(DIRSEK + .05, DIRSEK - .05, y), uc = sm(-.505, -.545, y) * .4 + tepe(y, -.475, .012) * sm(0, .03, x) * .3 + tepe(y, DIRSEK, .035) * sm(.2, -.8, N.getZ(i)) * .4, bk = tepe(y, BILEK + .002, .006) * .22; c.push(...ALLIK(Math.min(1, uc + bk))); si.set([0, 1, 0, 0], i * 4); sw.set([1 - w, w, 0, 0], i * 4); if (s < 0) { P.setX(i, -x); N.setX(i, -N.getX(i)); } }
  if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 2]; I[i + 2] = t; } }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
const BALDIR = profil([[-.66, .072, .074, .074], [-.58, .077, .079, .082], [-.52, .087, .085, .098], [-.45, .097, .09, .11], [-.38, .1, .096, .102], [-.33, .098, .1, .094], [-.26, .104, .106, .1]]);
const baldirGeo = () => { const o = new Orgu(); o.izgara(20, 14, (u, v) => { const y = lerp(-.655, -.25, v), a = u * 2 * Math.PI, on = Math.max(0, Math.cos(a)), p = kesit(BALDIR, a, y, .008 * on * tepe(y, -.365, .03) - .005 * on ** 3 * tepe(y, -.405, .014)); return p; }); const g = o.bitir(false), P = g.attributes.position, C = g.attributes.color; for (let i = 0; i < P.count; i++) C.setXYZ(i, ...ALLIK(.6 * tepe(P.getY(i), -.37, .035) * sm(.03, .08, P.getZ(i)))); return g; };

// ---------- Tüylü ayıcık terlik ----------
// Yerel eksen: taban y=0, burun +z
const TA = R(0x9b6c45), TK = R(0x704629), TI = R(0xc2946a), IC = R(0xc08d66), AGIZ = R(0xe6c39a), TABAN = R(0x6b3f28), KOYU = R(0x2a150d);
function terlikSdf(x, y, z) {
  const yy = Math.max(y, .02); let d = elp(x, yy, z, [0, .07, .098], [.121, .108, .134]);
  const a = Math.atan2(x / .08, (z + .015) / .09), q = Math.hypot(x - Math.sin(a) * .08, (y - .066) * .9, z + .015 - Math.cos(a) * .09) - .039; d = smin(d, q, .035);
  for (const s of [-1, 1]) d = smin(d, elp(x, y, z, [s * .089, .163, .062], [.038, .038, .02]), .008);
  return Math.max(d, .02 - y);
}
function terlikGeo(s) {
  const g = netle(terlikSdf, aralik(-.15, .15, .0178), aralik(.004, .225, .0165), aralik(-.187, .258, .0178)), P = g.attributes.position, N = g.attributes.normal, o = new Orgu(), I = g.index.array;
  const kulakIc = (x, y, z) => { const e = Math.hypot((Math.abs(x) - .089) / .021, (y - .163) / .021); return z > .062 && z < .1 && y > .142 && e < 1.05; };
  o.kat(g, (x, y, z) => { const k = .8 + .2 * sm(.02, .09, y); return (kulakIc(x, y, z) ? IC : TK.map((c, i) => lerp(c, TA[i], .6))).map(c => c * k); });
  // Kısa tüyler: yüzeye yatık, uçları açık renkli yapraklar; normalleri zeminden gelir ki gölge yumuşak kalsın
  const alan = [], A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), n = V(0, 0, 0), T = V(0, 0, 0), S = V(0, 0, 0), G = V(0, 0, 0); let top = 0; for (let i = 0; i < I.length; i += 3) { A.fromBufferAttribute(P, I[i]); B.fromBufferAttribute(P, I[i + 1]).sub(A); C.fromBufferAttribute(P, I[i + 2]).sub(A); top += B.cross(C).length(); alan.push(top); }
  const tp = [], tn = [], tc = [], ti = [], M = 1250; let q = 0; for (let k = 0; k < M; k++) {
    const h = (k + rs(k)) / M * top; while (alan[q] < h && q < alan.length - 1) q++; let a = rs(k + 9e3), b = rs(k + 2e4); if (a + b > 1) { a = 1 - a; b = 1 - b; } const w = [1 - a - b, a, b]; T.set(0, 0, 0); n.set(0, 0, 0); for (let j = 0; j < 3; j++) { A.fromBufferAttribute(P, I[q * 3 + j]); T.addScaledVector(A, w[j]); A.fromBufferAttribute(N, I[q * 3 + j]); n.addScaledVector(A, w[j]); } n.normalize();
    if (T.y < .024 || kulakIc(T.x, T.y, T.z) || Math.hypot(T.x / .061, (T.y - .078) / .045) < 1 && T.z > .15) continue; const gz = Math.hypot(Math.abs(T.x) - .047, T.y - .124); if (T.z > .1 && gz < .021) continue; const kulak = T.y > .15 && T.z < .085 && Math.abs(T.x) > .055;
    G.set(T.x * 1.4, kulak ? .5 : .05 - (T.z < .02 ? 0 : .35), T.z - .24).normalize(); if (T.z < .02) G.set(T.x, .8, T.z).normalize(); if (kulak) G.set(T.x - Math.sign(T.x) * .089, T.y - .163, 0).normalize(); if (T.z > .1 && gz < .038) G.y += 1; if (T.y < .055) G.y = Math.max(G.y, .1); G.x += (rs(k + 77) - .5) * (kulak ? .5 : 1.1); G.y += (rs(k + 177) - .5) * (kulak ? .5 : .9); G.addScaledVector(n, -G.dot(n)).normalize(); S.crossVectors(n, G);
    const L = (.021 + rs(k + 5) * .011) * (T.z > .1 && gz < .045 ? .65 : 1) * (kulak ? .62 : 1) * (T.y < .05 ? .7 : 1), W = (.0082 + rs(k + 6) * .003) * (kulak ? .8 : 1), m0 = tp.length / 3, kk = rs(k + 31), dip = .84 + .16 * sm(.02, .1, T.y);
    for (const [t, e, y] of [[0, -.7, -.002], [0, .7, -.002], [.5, -1, .0075], [.5, 1, .0075], [1, 0, .0085]]) { tp.push(T.x + G.x * L * t + S.x * W * e + n.x * y, T.y + G.y * L * t + S.y * W * e + n.y * y, T.z + G.z * L * t + S.z * W * e + n.z * y); A.copy(n).addScaledVector(S, e * .35).addScaledVector(G, t * .3).normalize(); tn.push(A.x, A.y, A.z); const f = t * (.45 + .55 * kk); for (let i = 0; i < 3; i++) tc.push(lerp(lerp(TK[i], TA[i], .62 + .38 * t), TI[i], f * .55) * dip); }
    ti.push(m0, m0 + 1, m0 + 3, m0, m0 + 3, m0 + 2, m0 + 2, m0 + 3, m0 + 4);
  }
  // Açık renkli burunluk, ağız çizgisi, kahverengi taban, içteki yumuşak astar
  const yz = new THREE.SphereGeometry(1, 16, 10), yer = (x, y, z, a, b, c, r = 0) => new THREE.Matrix4().makeRotationX(r).setPosition(x, y, z).multiply(new THREE.Matrix4().makeScale(a, b, c));
  o.kat(yz, (x, y, z) => AGIZ.map(c => c * (.86 + .14 * sm(.045, .09, y))), yer(0, .078, .203, .057, .041, .041, -.15));
  const agiz = l => { o.boru(new THREE.CatmullRomCurve3(l.map(([x, y]) => V(x, y, .203 + .0415 * Math.sqrt(Math.max(0, 1 - (x / .057) ** 2 - ((y - .078) / .041) ** 2)) + .0015 - (y - .078) * .1))).getPoints(8), .0017, 5, KOYU); }; agiz([[0, .084], [0, .07]]); for (const e of [-1, 1]) agiz([[0, .07], [e * .008, .062], [e * .017, .064], [e * .02, .069]]);
  const tb = new THREE.SphereGeometry(1, 28, 6), tq = tb.attributes.position; for (let i = 0; i < tq.count; i++) { const x = tq.getX(i), y = tq.getY(i), z = tq.getZ(i), r = Math.hypot(x, z) || 1, e = Math.min(1, r * 1.5), c = z / r; tq.setXYZ(i, x / r * e * lerp(.108, .121, sm(-.6, .4, c)), .0155 + Math.max(-.7, Math.min(.7, y * 1.1)) * .0215, c * e * lerp(.142, .19, sm(-.2, .2, c)) + lerp(.0, .042, .5 + .5 * c)); } o.kat(tb, TABAN); o.kat(yz, IC.map(c => c * .75), yer(0, .055, -.01, .078, .022, .085));
  const u = o.bitir(false, .75), t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3)); t.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); t.setIndex(ti);
  const gk = new THREE.SphereGeometry(1, 12, 8); let gozZ = .26; while (terlikSdf(.047, .124, gozZ) > .003) gozZ -= .001;
  return [u, t, birles([[gk, yer(0, .099, .239, .0155, .0105, .009, -.5)], ...[-1, 1].map(e => [gk, yer(e * .047, .124, gozZ, .0098, .0113, .008, -.35)])])];
}

// ---------- Kurulum ----------
// Kemikli parça: kemik olarak sahnedeki gruplar kullanılır, ek yerleri kıvrılınca açılmaz
function kemikli(geo, m, kemik, ters, parent) { const o = new THREE.SkinnedMesh(geo, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o); o.bind(new THREE.Skeleton(kemik, ters), new THREE.Matrix4()); return o; }
const tersi = o => { o.updateMatrix(); return o.matrix.clone().invert(); };
let tenK, tenKol;
// body grubuna gövdeyi kurar; { arms, legs } döndürür. skin: başla aynı ten malzemesi
export function govdeKur(body, skin) {
  if (!tenK) { tenK = skin.clone(); tenK.vertexColors = true; tenKol = tenK.clone(); }
  mesh(D('boyun', boyunGeo), tenK, [0, 0, 0], null, body); mesh(D('ust', ustGeo), kumas, [0, 0, 0], null, body); mesh(D('biye', biyeGeo), boyali, [0, 0, 0], null, body).castShadow = false; mesh(D('dugme', dugmeGeo), dugmeM, [0, 0, 0], null, body);
  const legs = [-1, 1].map(s => {
    const l = grp(body, [s * .155, .72, 0], [0, 0, s * .035]); mesh(D('baldir', baldirGeo), tenK, [0, 0, 0], null, l);
    const t = grp(l, [s * .008, -.719, .0], [0, s * .13, -s * .035]), T = [0, 1, 2].map(i => D('terlik' + i, () => (terlikT ||= terlikGeo())[i])); mesh(T[0], boyali, [0, 0, 0], null, t); mesh(T[1], tuyM, [0, 0, 0], null, t).castShadow = false; mesh(T[2], goz, [0, 0, 0], null, t).castShadow = false;
    const ters = tersi(l); mesh(D('paca' + s, () => { const c = []; for (let i = 0; i <= 26; i++) c.push(V(...sortP(s, -i / 26 * 2 * Math.PI * s, .4265, .0065)).applyMatrix4(ters)); return new Orgu().boru(c, 0.0078, 6, BIYE, true).bitir(false); }), boyali, [0, 0, 0], null, l); return l;
  });
  kemikli(D('sort', sortGeo), kumasS, [body, ...legs], [new THREE.Matrix4(), ...legs.map(tersi)], body);
  const arms = [-1, 1].map(s => {
    const a = grp(body, [s * .25, 1.158, -.004]), e = grp(a, [0, DIRSEK, 0]), Y = i => D('yen' + s + i, () => yenGeo(s)[i]); mesh(Y(0), kumas, [0, 0, 0], null, a); mesh(Y(1), boyali, [0, 0, 0], null, a); kemikli(D('kol' + s, () => kolGeo(s)), tenKol, [a, e], [new THREE.Matrix4(), tersi(e)], a);
    grp(e, [0, BILEK - DIRSEK, 0]); a.userData.e = e; return a; // boş el grubu: masalda eldiven buraya takılır
  });
  return { arms, legs };
}
let terlikT;
