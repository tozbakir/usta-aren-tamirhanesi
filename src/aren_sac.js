// Aren'in saçı. İki kat: 'sac' ince telli alçak taban (kenarı deriye erir, bere bunun üstüne oturur), 'lule' onu örten kabarık tutam ve lüleler.
// Lüleler levhanın ön, üst, yan ve arka görünüşünde 2B çizgi olarak yazılır; aşağıdaki `iz` onları saç yüzeyine düşürür, siluet dışına taşan uçlar kancaya dönüşür.
// Lüleler opaktır (alphaTest yok): kenarı MSAA yumuşatır, uzakta karıncalanmaz, tablette ucuzdur.
// G() deposu uv'yi siler; dokulu geometri bu yüzden doğrudan sakla() ile tutulur.
import { THREE } from './core.js';
import { V, sakla, mesh } from './models.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, kar = (a, b, t) => a + (b - a) * t;
const zar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// ---------- Tel dokusu: boyuna akan ince açık-koyu teller, aralarında birkaç belirgin demet çizgisi ----------
function telDoku() {
  const r = zar(7), W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#a2a2a2'; x.fillRect(0, 0, W, H);
  const cek = (a, k, v, al, d, y0, y1) => { x.strokeStyle = `rgba(${v | 0},${v | 0},${v | 0},${al})`; x.lineWidth = k; for (const o of [-W, 0, W]) { x.beginPath(); x.moveTo(a + o, y0); x.bezierCurveTo(a + o + d, kar(y0, y1, .33), a + o - d, kar(y0, y1, .66), a + o, y1); x.stroke(); } };
  for (let i = 0; i < 40; i++) cek(r() * W, 16 + 30 * r(), i % 2 ? 205 : 110, .16, (r() - .5) * 16, -4, H + 4);
  for (let i = 0; i < 760; i++) { const tam = r() < .55, y0 = tam ? -4 : r() * H * .6; cek(r() * W, 1 + 1.5 * r() ** 2, i % 3 ? 160 + 80 * r() : 70 + 50 * r(), (.2 + .4 * r()) * .5, (r() - .5) * 14, y0, tam ? H + 4 : y0 + H * (.3 + .3 * r())); }
  for (let i = 0; i < 16; i++) cek((i + r() * .8) / 16 * W, 1.6 + 1.2 * r(), 60, .3, (r() - .5) * 12, -4, H + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// `sira`: üstteki tutam derinlikte kameraya biraz yaklaşır; iç içe geçen tutamlar kırık değil, boyanmış gibi üst üste biner
// ---------- Malzeme: tel kabartısı ve tel boyunca uzayan yumuşak parıltı (Kajiya-Kay) ----------
function sacMalzeme(map, erir) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .85, envMapIntensity: .5, side: THREE.DoubleSide, transparent: erir, ...(erir && { bumpMap: map, bumpScale: 1 }) });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tel; attribute float sira; varying vec3 vTel;').replace('#include <project_vertex>', erir ? '#include <project_vertex>' : '#include <project_vertex>\n{ vec4 on=projectionMatrix*vec4(mvPosition.xyz+vec3(0.,0.,sira),1.); gl_Position.z=on.z/on.w*gl_Position.w; }').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvTel=normalMatrix*tel;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTel;')
      .replace('#include <normal_fragment_begin>', erir ? 'vec3 vT=normalize(vTel);\n#include <normal_fragment_begin>' : `vec3 vT=normalize(vTel), normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;
 { float e=.0045, g=texture2D(map,vMapUv+vec2(e,0.)).g-texture2D(map,vMapUv-vec2(e,0.)).g; normal=normalize(normal-normalize(cross(vT,normal))*g*.26); }`)
      .replace('#include <alphatest_fragment>', erir ? 'diffuseColor.a = smoothstep(.12, .5, vColor.a * 1.3 + (texture2D(map, vMapUv).g - .62) * .9 * (1. - vColor.a)); if (diffuseColor.a < .02) discard;' : '')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ vec3 vd=normalize(vViewPosition); float ton=texture2D(map,vMapUv).g; vec3 T=normalize(vT+nonPerturbedNormal*(ton-.4)*.35); vec3 pr=vec3(0.);
 for(int i=0;i<NUM_DIR_LIGHTS;i++){ vec3 L=directionalLights[i].direction, H=normalize(L+vd); float th=dot(T,H), sn=sqrt(max(0.,1.-th*th)), k=smoothstep(-.1,.8,dot(nonPerturbedNormal,L)); pr+=dot(directionalLights[i].color,vec3(.33))*k*(pow(sn,70.)*vec3(.12,.08,.048)+pow(sn,18.)*vec3(.04,.023,.012)); }
 reflectedLight.directSpecular+=pr*(.35+1.1*ton)*smoothstep(.0,.16,vColor.r); reflectedLight.indirectDiffuse+=diffuseColor.rgb*.2; }
#endif`);
  };
  m.customProgramCacheKey = () => 'arensac' + erir; return m;
}
// ---------- Saç çizgisi: açık yuvarlak alın, şakak, favori, kulak üstü, kulak arkası, ense (derece, birim küre yüksekliği) ----------
const CZ = [[0, .8], [30, .79], [47, .74], [62, .57], [73, .32], [79, .04], [84, -.12], [91, -.04], [97, .16], [110, .14], [120, -.08], [136, -.44], [155, -.58], [180, -.6]];
const cizgi = (x, z) => { const a = Math.abs(Math.atan2(x, z)) * 57.2958; let i = 1; while (i < CZ.length - 1 && a > CZ[i][0]) i++; const [p, q] = [CZ[i - 1], CZ[i]]; return kar(p[1], q[1], sm(p[0], q[0], a)) - (x < 0 ? .13 * sm(6, 20, a) * sm(64, 46, a) : .06 * sm(34, 46, a) * sm(68, 58, a)); }, ust = p => p.y - cizgi(p.x, p.z);
const DON = V(.26, .77, -.58).normalize(); // tepe döneği
// Saç hacmi levhadaki siluetten: köşeleri dolgun bir süper elipsoit; kalınlık, baş yüzeyiyle arasındaki farktır
let yuz; const HAC = (x, y, z) => Math.pow(Math.pow(Math.abs(x) / .625, 2.6) + Math.pow(Math.abs(y) / (y > 0 ? .86 : .63), 2.6) + Math.pow(Math.abs(z) / (z > 0 ? .56 : .64), 2.6), -1 / 2.6);
const dolgu = p => { const b = yuz(p.x, p.y, p.z), L = b.length(); return Math.max(.045, HAC(b.x / L, b.y / L, b.z / L) - L); };
const taban = p => { const u = ust(p); return sm(-.06, kar(.4, .2, sm(.6, .9, p.y)), u) * dolgu(p) + .004; };
const kabuk0 = p => kar(.03 + sm(-.6, .06, ust(p)) * (dolgu(p) - .03), Math.max(.012, taban(p)) + .008, sm(.15, -.25, p.z)); // lülelerin yaslandığı yüzey: önde çizginin altına da yumuşakça iner
// Lülelerin yüzeyi tabandan kabarıktır: tepe yüksek, yanlar ve arka dolgun, hafif dalgalı; saç çizgisine doğru deriye iner
const kabuk = p => kar(kabuk0(p), Math.min(kabuk0(p), .1), sm(-.15, -.6, p.y)) + sm(0, .5, ust(p)) * (.018 + .05 * sm(.35, .9, p.y) + .016 * Math.sin(p.x * 6.1 + p.z * 3.7 + 1) * Math.sin(p.z * 5.3 - p.y * 4.9));
const ORTA = 0x4a3024, isik = y => 1 + .06 * sm(.1, .6, y) + .34 * sm(.15, -.35, y); // ensenin altı kararmasın
// Dönek çevresinde kutupsal yön: f açı (0 öne), t dönekten uzaklık (radyan)
const E1 = V(0, 0, 1).addScaledVector(DON, -DON.z).normalize(), E2 = V(0, 0, 0).crossVectors(DON, E1);
const kutup = (f, t, o = V(0, 0, 0)) => o.copy(DON).multiplyScalar(Math.cos(t)).addScaledVector(E1, Math.sin(t) * Math.cos(f)).addScaledVector(E2, Math.sin(t) * Math.sin(f));
const RD = 2.62, PX = .00265, Y = y => (382 - y) * PX, Z = x => (x - 334) * .0025, X = x => (x - 305) * PX; // levha pikselinden baş ölçüsüne

// Taban dokusu: disk haritası, dönekten dışarı dökülen ince teller; tutam sınırı yok
function tabanDoku() {
  const r = zar(5), S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), K = S / 2 / RD, O = S / 2; x.fillStyle = '#8c8c8c'; x.fillRect(0, 0, S, S); x.lineCap = 'round';
  for (let i = 0; i < 5200; i++) { const f = r() * 6.28319, a = r() * 2.3, y = f < Math.PI ? 1 : -1, d = y * (.1 + .3 * r()), v = i % 2 ? 150 + 70 * r() : 62 + 50 * r(), n = .3 + .5 * r(); x.strokeStyle = `rgba(${v | 0},${v | 0},${v | 0},${.2 + .25 * r()})`; x.lineWidth = .7 + 1.5 * r() * r(); x.beginPath(); for (let j = 0; j <= 6; j++) { const q = a + j / 6 * n, F = f + d * (j / 6) ** 2 / Math.max(.6, q); x.lineTo(O + Math.sin(F) * q * K, O + Math.cos(F) * q * K); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function tabanGeo() {
  const NF = 90, NT = 44, P = [], T = [], U = [], C = [], I = [], us = [], v = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), rk = new THREE.Color(ORTA);
  for (let i = 0; i <= NT; i++) for (let j = 0; j <= NF; j++) { const t = .002 + i / NT * 2.55, f = j / NF * 6.28319; kutup(f, t, v); const X = Math.sin(f) * t, Y = Math.cos(f) * t, k = taban(v), y = yuz(v.x, v.y, v.z); us.push(ust(v)); P.push(y.x + v.x * k, y.y + v.y * k, y.z + v.z * k); kutup(f, t + .02, a); kutup(f, t - .02, b); a.sub(b).normalize(); T.push(a.x, a.y, a.z); U.push(.5 + X / RD / 2, .5 - Y / RD / 2); const g = isik(y.y) * (1 + .3 * sm(0, -.3, y.y)), az = Math.abs(Math.atan2(v.x, v.z)) * 57.3; C.push(rk.r * g, rk.g * g, rk.b * g, sm(-.02, .16, ust(v) + .01 * sm(58, 44, az) - .1 * sm(52, 66, az) * sm(100, 86, az) - .03 * sm(38, 56, az) * Math.sin(Math.atan2(v.x, v.z) * 23) * Math.sin(Math.atan2(v.x, v.z) * 9 + 1))); }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NF; j++) { const q = i * (NF + 1) + j, w = q + NF + 1; if (Math.max(us[q], us[q + 1], us[w], us[w + 1]) > -.05) I.push(q, w, q + 1, q + 1, w, w + 1); }
  const g = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', P, 3], ['tel', T, 3], ['uv', U, 2], ['color', C, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); g.setIndex(I); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i <= NT; i++) { const p = i * (NF + 1), q = p + NF; a.fromBufferAttribute(n, p).add(b.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, a.x, a.y, a.z); n.setXYZ(q, a.x, a.y, a.z); } return g;
}
// ---------- Levhadan izler ----------
// Görünüş (o ön, u üst, y çocuğun sağ yanı, s sol yanı, i iki yan, a arka: levha pikseli; k: baş ölçüsünde 3B nokta), yarı genişlik, kat, ton, noktalar
const IZ = [
  // Üst: ayrım çizgisinden çocuğun sağına yatan geniş dalgalar
  ['u', 34, 1, .5, [384, 168, 322, 142, 250, 152, 188, 194, 146, 250]], ['u', 34, 2, .55, [398, 205, 340, 186, 268, 206, 208, 254, 176, 312]], ['u', 34, 3, .52, [408, 252, 350, 232, 284, 254, 226, 304, 196, 356]], ['u', 32, 4, .56, [416, 304, 362, 282, 300, 306, 246, 352, 214, 398]],
  // Ön üst sıra: ayrımdan savrulan geniş S dalgalar, uçları kıvrık
  ['o', 25, 6, .62, [420, 146, 384, 100, 332, 80, 286, 94, 250, 120, 212, 124, 186, 106]],
  ['o', 21, 5, .54, [420, 150, 386, 116, 336, 100, 292, 114, 258, 140, 222, 150, 192, 136, 178, 112]],
  // Ön ikinci sıra: alnın üstüne inen dalgalar
  ['o', 24, 6, .6, [352, 118, 304, 124, 264, 150, 234, 186, 200, 202, 170, 188, 162, 160, 178, 140, 196, 146]],
  ['o', 21, 8, .64, [416, 156, 374, 124, 328, 116, 294, 138, 276, 174, 258, 206, 236, 226, 214, 222]],
  ['o', 15, 7, .52, [414, 160, 376, 140, 336, 134, 306, 154, 290, 186, 270, 216, 244, 232]],
  ['o', 17, 4, .46, [420, 156, 382, 150, 346, 142, 318, 156, 300, 180]],
  ['o', 13, 6, .56, [372, 126, 382, 148, 386, 172, 374, 196, 350, 206, 326, 201]],
  ['o', 10, 8, .52, [178, 190, 170, 212, 160, 228, 146, 238]], ['o', 8, 8, .56, [196, 196, 192, 216, 178, 232]],
  // Ön: çocuğun sağ yanındaki lüle ve kancalar
  ['o', 15, 6, .55, [150, 158, 112, 184, 94, 216, 84, 244, 68, 258, 54, 248, 52, 230]],
  ['o', 13, 6, .5, [106, 246, 94, 280, 88, 306, 78, 322, 64, 318, 57, 298]],
  // Ön: ayrımın öteki yanı, şakağa düşen parlak lob ve kancalar
  ['o', 26, 6, .54, [416, 144, 444, 164, 464, 200, 480, 234, 494, 258]], ['o', 16, 7, .6, [414, 150, 424, 186, 438, 216, 458, 240]], ['o', 7, 8, .5, [412, 156, 416, 190, 430, 216, 450, 234]],
  ['o', 20, 7, .52, [420, 138, 460, 136, 494, 160, 514, 196, 522, 232, 536, 256, 552, 246, 552, 224]],
  ['o', 14, 6, .5, [506, 244, 520, 280, 524, 308, 534, 322, 546, 314, 549, 296]],
  // Yan: şakakta büyük sarmal lüleler, kulağın üstünde yatan loblar, favori
  ['y', 17, 9, .6, [520, 140, 480, 126, 436, 132, 408, 162, 412, 204, 444, 226, 478, 216, 494, 188]], ['y', 14, 10, .64, [490, 154, 456, 146, 434, 164, 436, 190, 458, 200, 474, 184]],
  ['y', 16, 7, .54, [430, 124, 386, 126, 350, 148, 344, 184, 366, 208, 398, 198]], ['y', 11, 8, .6, [410, 142, 378, 148, 368, 170, 384, 184, 398, 172]],
  ['i', 18, 7, .56, [456, 200, 416, 236, 376, 252, 338, 244, 316, 222, 314, 194]], ['i', 13, 8, .6, [436, 186, 402, 220, 370, 230, 344, 220, 336, 200]],
  ['i', 18, 6, .52, [396, 206, 368, 254, 324, 282, 276, 286, 240, 264]],
  ['i', 17, 5, .5, [330, 262, 300, 306, 262, 334, 226, 338, 198, 318]],
  ['i', 17, 6, .52, [366, 262, 356, 306, 328, 342, 288, 358, 252, 336]],
  ['a', 24, 5, .6, [210, 164, 166, 188, 146, 234, 154, 280, 190, 310]], ['a', 22, 6, .56, [216, 170, 190, 212, 198, 262, 232, 300, 262, 310]], ['a', 22, 6, .62, [226, 170, 230, 222, 256, 278, 300, 318]], ['a', 30, 7, .6, [226, 162, 246, 116, 292, 96, 338, 114, 364, 160, 362, 208, 342, 246]], ['a', 24, 8, .66, [230, 166, 262, 138, 302, 142, 330, 172, 338, 212, 322, 252]],
  // Şakak kenarı: alın köşesinden favoriye, tenin üstüne düşen kancalar
  ['i', 13, 8, .56, [360, 186, 392, 204, 414, 226, 410, 248, 394, 250]], ['i', 14, 9, .52, [350, 210, 384, 236, 398, 268, 388, 292, 368, 290]], ['i', 13, 8, .56, [336, 254, 372, 276, 390, 306, 380, 332, 360, 332]], ['i', 12, 9, .52, [326, 300, 358, 318, 374, 346, 362, 370, 344, 368]],
  ['i', 13, 7, .54, [346, 256, 368, 280, 370, 316, 344, 346]], ['i', 13, 5, .5, [286, 334, 308, 372, 322, 412]],
  ['y', 9, 8, .56, [404, 222, 418, 238, 400, 256]], ['y', 9, 8, .54, [492, 200, 502, 228, 470, 240]],
  ['i', 24, 4, .6, [226, 146, 184, 176, 176, 220, 200, 258, 250, 256]], ['i', 22, 5, .58, [250, 146, 276, 184, 262, 226, 228, 250]],
  ['i', 22, 4, .48, [226, 236, 176, 262, 158, 300, 176, 340, 214, 352]], ['i', 20, 4, .48, [178, 330, 178, 372, 200, 408, 232, 420]],
  // Havada duran kıvrımlar: çapraz düzlemde dönerler, önden de yandan da kanca okunur
  ['k', .082, 0, .6, [.12, .84, .12, -.1, .86, .26, -.25, .82, .34, -.345, .85, .35, -.365, .93, .3, -.31, .985, .22, -.22, .985, .15]],
  ['k', .042, 0, .54, [.02, .84, .2, -.12, .85, .34, -.2, .84, .43, -.235, .88, .46, -.21, .93, .42, -.16, .94, .37]],
  ['k', .052, 0, .56, [-.3, .62, .3, -.44, .64, .32, -.545, .69, .28, -.585, .77, .19, -.53, .84, .11, -.45, .83, .06]],
  ['k', .05, 0, .55, [.22, .72, -.28, .33, .8, -.38, .39, .9, -.42, .35, .98, -.37, .26, .99, -.31]],
  ['k', .032, 0, .52, [.22, .7, -.3, .32, .77, -.46, .37, .75, -.58, .42, .65, -.66]], ['k', .024, 0, .52, [.3, .72, -.15, .42, .79, -.2, .51, .77, -.26, .58, .69, -.3]], ['k', .02, 0, .55, [.27, .78, -.2, .18, .95, -.1, .04, .99, .02, -.08, .95, .1]],
  // Arka orta çizgide profilden okunan yumuşak uçlar
  ...[[.05, [-.1, .34, -.6, -.12, .2, -.68, -.1, .11, -.735, -.07, .12, -.79, -.05, .17, -.805]], [.05, [.12, .1, -.62, .14, -.04, -.66, .12, -.12, -.7, .1, -.13, -.745, .08, -.09, -.765]], [.05, [-.12, -.08, -.58, -.13, -.2, -.585, -.1, -.28, -.6, -.07, -.3, -.645, -.05, -.27, -.67]]].map(([w, p]) => ['k', w, 0, .5, p]),
  // Kulak arkasında dışa dönen uçlar
  ...[-1, 1].flatMap(s => [[.036, [.52, .22, .04, .58, .1, .02, .63, .04, -.01, .67, .045, -.04, .69, .09, -.06]], [.044, [.46, .14, -.36, .53, -.0, -.38, .585, -.075, -.385, .635, -.08, -.38, .655, -.035, -.37]], [.046, [.36, -.06, -.46, .43, -.17, -.45, .485, -.24, -.44, .535, -.25, -.43, .56, -.205, -.42]]].map(([w, p]) => ['k', w, 0, .52, p.map((v, i) => i % 3 ? v : v * s)])),
];

function luleGeo() {
  const r = zar(41), P = [], N = [], T = [], U = [], C = [], SR = [], I = [], koyu = new THREE.Color(0x3a2116), acik = new THREE.Color(0x65402d), rk = new THREE.Color(), rr = (a, b) => kar(a, b, r());
  const tepe = yuz(0, 1, 0).y, on = .47, q = V(0, 0, 0);
  const yon = (x, o = q) => o.set(x.x / .5, x.y / tepe, x.z / on).normalize(), R = p => yuz(p.x, p.y, p.z).length() + kabuk(p), deri = (p, h) => yuz(p.x, p.y, p.z).addScaledVector(p, h);
  const uc = u => 1 - (1 - u) ** 1.35; // uca doğru sıklaşan örnekleme: uç incecik biter
  const yan = s => [V(s, 0, 0), (x, y, o) => o.set(0, Y(y), Z(x))];
  const GOR = { o: [V(0, 0, 1), (x, y, o) => o.set(X(x) * (1 + .1 * sm(.45, .6, Math.abs(X(x)))), Y(y + 7) + .05 * sm(.55, .8, Y(y + 7)), 0)], u: [V(0, 1, 0), (x, y, o) => o.set(X(x), 0, (y - 300) * .00265)], y: yan(-1), s: yan(1), a: [V(0, 0, -1), (x, y, o) => o.set(-X(x + 8), Y(y), 0)] };
  let kt = 0, no = 0; // katın sırası; kulak çevresinde söner ki saç kulağın önüne çıkmasın
  const yaz = (x, n, t, u, v, g) => { SR.push((kt + no) * Math.max(sm(0, .16, x.y), sm(-.2, -.36, x.z))); P.push(x.x, x.y, x.z); N.push(n.x, n.y, n.z); T.push(t.x, t.y, t.z); U.push(u, v); C.push(rk.r * g, rk.g * g, rk.b * g); };
  const t0 = V(0, 0, 0), b0 = V(0, 0, 0), n0 = V(0, 0, 0), nn = V(0, 0, 0), x0 = V(0, 0, 0), KG = [-1, -.84, -.46, 0, .46, .84, 1], KD = [-1, -.6, 0, .6, 1];
  const cerceve = (k, i) => { t0.copy(k.x[Math.min(k.x.length - 1, i + 1)]).sub(k.x[Math.max(0, i - 1)]).normalize(); b0.crossVectors(t0, k.n[i]).normalize(); n0.crossVectors(b0, t0); };
  // Tutam gövdesi: yüzeye yaslanan tutam geniş ve basık yay (kökü saça gömülür), havaya kalkan kanca yuvarlak mercek kesitlidir. `ay`: telin uca doğru demetten ayrılması
  const govde = (k, W, ton, { of = 0, en = 1, son = 1, up = 0, kal = .3, ay = 0 } = {}) => {
    const d = P.length / 3, M = k.x.length - 1, E = Math.max(4, Math.round(M * son)), kp = k.kanca, ince = en < .6, KX = ince ? KD : KG, HK = ince ? 6 : 8, L = kp ? HK : KX.length, su = r(), us = Math.max(.07, W * en * 2.4); rk.copy(koyu).lerp(acik, ton);
    for (let i = 0; i <= E; i++) {
      const t = i / E, h = k.h[i]; cerceve(k, i); const g = (.03 + .97 * sm(0, .36, t)) * Math.max(0, 1 - t * t), w = W * en * g, ka = kar(kal, .72, h), c = (of * kar(1, .2, sm(.4, 1, t)) + ay * sm(.45, 1, t)) * W * sm(0, .3, t), y0 = k.x[i];
      const is = isik(y0.y) * kar(.86, 1, sm(0, .3, t)) * (1 + (k.par ?? .24) * Math.exp(-((t - .45) ** 2) / .03)) * kar(1, .88, sm(.7, 1, t));
      if (i === E) { yaz(x0.copy(y0).addScaledVector(b0, c), n0, t0, su + us / 2, t, is); break; }
      for (let j = 0; j < L; j++) {
        let x, y; if (kp) { const a = j / HK * 6.28319; x = Math.cos(a); y = Math.sin(a); if (y < 0) y *= .8; } else { x = KX[j]; y = Math.sqrt(1 - x * x) * 1.3 - .3; }
        x0.copy(y0).addScaledVector(b0, x * w + c).addScaledVector(n0, y * w * ka + up * g); nn.copy(b0).multiplyScalar(x * kar(.5, 1, h)).addScaledVector(n0, kp ? kar(.8, y, sm(0, .6, h)) : .8); if (kp) nn.addScaledVector(q.copy(x0).normalize(), .45 * h); nn.normalize();
        yaz(x0, nn, t0, su + us * (.5 + x * .5 * kar(1, .7, t)), t * .9, is * (kp && y < 0 ? .85 : !kp && ince ? (j % 4 ? 1 : .7) : [.5, .8, .97, 1.06, .97, .8, .5][j]));
      }
    }
    const S = kp ? HK : L - 1; for (let i = 0; i < E; i++) for (let j = 0; j < S; j++) { const a = d + i * L + j, b = d + i * L + (kp ? (j + 1) % HK : j + 1); if (i === E - 1) I.push(a, d + E * L, b); else I.push(a, a + L, b, b, a + L, b + L); }
  };
  // Tutam: gövde ile üstüne binen, ucu ayrılan bir iki ince demet
  const tutam = (k, W, ton, kal, cok = 1, ac = 1) => { no = (no + .0011) % .022; govde(k, W, ton, { kal }); if (W < .03) return; const s = r() < .5 ? -1 : 1; no += .004; if (cok) govde(k, W, ton + .05, { of: s * .5, en: .42, up: W * kal * .5, son: rr(.84, .95), kal, ay: ac * s * (k.kanca ? rr(.4, .7) : rr(.1, .45)) }); if (cok > 1) govde(k, W, ton - .04, { of: -s * .58, en: .36, up: W * kal * .4, son: rr(.74, .9), kal, ay: -ac * s * (k.kanca ? rr(.5, .9) : rr(.2, .55)) }); no -= .004; };
  // Levha izini saç yüzeyine düşürür; yüzeyi ıskalayan noktalar siluet derinliğinde kalır ve kanca sayılır
  const iz = (g, W, kat, pts) => {
    const [d, f] = GOR[g], c = [], a = V(0, 0, 0), x = V(0, 0, 0), p = V(0, 0, 0); for (let i = 0; i < pts.length; i += 2) c.push(V(pts[i], pts[i + 1], 0)); const eg = new THREE.CatmullRomCurve3(c, false, 'centripetal'), M = Math.max(10, Math.min(24, Math.round(eg.getLength() / (W < 16 ? 7.5 : 10)))), D2 = [], K = [], h = [];
    const uz = s => { x.copy(a).addScaledVector(d, s); yon(x, p); return x.length() - R(p); };
    for (let i = 0; i <= M; i++) { eg.getPointAt(uc(i / M), x); f(x.x, x.y, a); let s = 1, e = uz(s), bs = s, be = e, bul = 0; K.push(a.clone()); for (s = 1.1; s > -.2; s -= .06) { const y = uz(s); if (y < 0) { let lo = s, hi = s + .06; for (let m = 0; m < 6; m++) { const o = (lo + hi) / 2; uz(o) < 0 ? lo = o : hi = o; } bs = hi; bul = 1; break; } if (y < be) { be = y; bs = s; } } if (!bul) for (let w = .03; w > .001; w /= 2) for (const o of [bs - w, bs + w]) { const y = uz(o); if (y < be) { be = y; bs = o; } } if (!bul && i) bs = kar(D2[i - 1], bs, .12); D2.push(bs); h.push(bul ? 0 : sm(0, .05, be)); }
    const ham = [...D2], duz = l => l.map((v, i) => (l[Math.max(0, i - 1)] + 2 * v + l[Math.min(M, i + 1)]) / 4); let S = D2, hh = h; for (let n = 0; n < 9; n++) { S = duz(S).map((v, i) => h[i] ? v : Math.max(v, ham[i] - .02)); hh = duz(hh); }
    const kp = Math.max(...hh) > .25, xx = [], NN = [], yn = g === 'y' || g === 's'; if (kp) { const c = Math.round(M * .6); for (let i = c + 1; i <= M; i++) S[i] = Math.max(S[i], S[c] - .05); } // kalkan uç geriye yatmasın, kancası her yandan okunsun
    for (let i = 0; i <= M; i++) { const t = i / M, y = K[i].addScaledVector(d, S[i] + hh[i] * (.07 * Math.sin(t * 3.1) - .06 * t * t)); yon(y, p); y.addScaledVector(p, ((kat * .007 - .014) * sm(.02, .34, t) + (yn ? .02 * t : 0) - .05 * (1 - sm(.3, .56, p.dot(d)))) * (1 - hh[i]) - (1 - sm(0, .3, t)) * .025); xx.push(y); NN.push(p.clone().multiplyScalar(1 - .8 * hh[i]).addScaledVector(d, .12 + .8 * hh[i]).normalize()); }
    return { x: xx, n: NN, h: hh, W: W * (kp && W > 6 ? .0034 : .0033), kanca: kp };
  };
  // Baş ölçüsünde verilen, havada dönen kıvrım
  const hava = (W, pts) => { const c = []; for (let i = 0; i < pts.length; i += 3) c.push(V(pts[i], pts[i + 1], pts[i + 2])); const eg = new THREE.CatmullRomCurve3(c, false, 'centripetal'), M = 20, xx = [], n = [], h = [], a = V(0, 0, 0), z = V(0, 0, 0); for (let i = 1; i < c.length - 1; i++) z.add(a.copy(c[i]).sub(c[i - 1]).cross(q.copy(c[i + 1]).sub(c[i]))); z.normalize(); if (z.z < 0) z.negate(); for (let i = 0; i <= M; i++) { const y = eg.getPointAt(uc(i / M)), l = R(yon(y)) + .02 * i / M - .008; if (y.length() < l) y.setLength(l); y.addScaledVector(yon(y), -.075 * (1 - sm(0, .3, i / M))); xx.push(y); n.push(y.clone().normalize().multiplyScalar(.5).add(z).normalize()); h.push(sm(.0, .3, i / M)); } return { x: xx, n, h, W, kanca: true }; };
  // Dönekten aşağı taranan tutam: f açı, a-b döneğe uzaklık, ds dalga, kan uç kıvrımı, kalk ucun kalkması
  const ort = (f, a, b, ds, kan, kalk, kat = 0, M = 13) => { const x = [], n = [], h = [], p = V(0, 0, 0); for (let i = 0; i <= M; i++) { const t = uc(i / M); kutup(f + (ds * Math.sin(t * 4.6) + kan * sm(.4, 1, t) ** 1.7) / Math.max(.45, Math.sin(kar(a, b, t))), kar(a, b, t) - .35 * sm(.72, 1, t) * Math.abs(kan), p); x.push(deri(p, kabuk(p) + (kat - .014) * sm(0, .3, t) + kalk * sm(.5, 1, t) ** 1.5 - (1 - sm(0, .28, t)) * .03)); n.push(p.clone()); h.push(0); } return { x, n, h, par: .1 }; };
  const sinir = f => { let t = .3; const p = V(0, 0, 0); while (t < 2.7 && ust(kutup(f, t, p)) > 0) t += .02; return t; };
  // Çizgi boyunca eşit aralık (uzunluğa göre f)
  const CEV = []; { let L = 0; const p = V(0, 0, 0), o = V(0, 0, 0); for (let i = 0; i <= 360; i++) { const f = i / 360 * 6.28319; kutup(f, sinir(f), p); if (i) L += p.distanceTo(o); CEV.push([f, L]); o.copy(p); } }
  const cev = t => { const L = t * CEV[360][1]; let i = 1; while (i < 360 && CEV[i][1] < L) i++; const [f0, l0] = CEV[i - 1], [f1, l1] = CEV[i]; return kar(f0, f1, (L - l0) / (l1 - l0 || 1)); };
  // 0) Tutamların altındaki kabarık dolgu: aralardan taban değil saç görünür
  { const NF = 52, NT = 21, v = V(0, 0, 0), a = V(0, 0, 0), d = P.length / 3; rk.copy(koyu).lerp(acik, .4); const us = [];
    for (let i = 0; i <= NT; i++) for (let j = 0; j <= NF; j++) { const t = .01 + i / NT * 2.3, f = j / NF * 6.28319; kutup(f, t, v); kutup(f, t + .03, a); a.sub(v).normalize(); const u = ust(v) - .12 * sm(48, 62, Math.abs(Math.atan2(v.x, v.z)) * 57.3); us.push(u); const x = deri(v, kabuk(v) - .022 - .06 * sm(.2, .04, u)); yaz(x, v, a, f * 1.4, t * .5, isik(x.y)); }
    for (let i = 0; i < NT; i++) for (let j = 0; j < NF; j++) { const q = i * (NF + 1) + j, w = q + NF + 1; if (Math.min(us[q], us[q + 1], us[w], us[w + 1]) > .03) I.push(d + q, d + w, d + q + 1, d + q + 1, d + w, d + w + 1); } }
  // 1) Dönekten dökülen uzun tutamlar, üç kat: ense ve yan uçları, orta, tepe. Ensede uçlar düzensizce dışa kıvrılır
  kt = .012; for (let i = 0; i < 27; i++) { const f = cev((i + rr(-.3, .3)) / 27), s = sinir(f), o = Math.cos(f), y = (f < Math.PI ? 1 : -1) * (r() < .25 ? -1 : 1), e = sm(-.2, -.75, o); const kn = y * rr(.1, .34); tutam(ort(f, s * rr(.36, .5), s * (o > .2 ? .9 : rr(.97, 1.03) + .12 * Math.abs(kn)), y * rr(.03, .08), kn, .006 + .04 * e * r()), rr(.08, .105), rr(.42, .5), .26, 1 + (e > .3 & r() < .6)); }
  for (const [n, a, b, W, kat] of [[16, .26, 1.72, .13, .012], [12, .04, 1.2, .125, .022]]) for (let i = 0; i < n; i++) { kt = .012 + kat * 1.8; const f = (i + rr(-.25, .25)) / n * 6.28319, s = sinir(f), y = f < Math.PI ? 1 : -1; tutam(ort(f, a, Math.min(s * .86, b * rr(.82, 1.16)), y * rr(.04, .12), y * rr(.12, .36), .004, kat, 15), W * rr(.8, 1.15), rr(.46, .54), .24, 2); }
  // Ayrımın solunda şakağa dökülen geniş, parlak lob
  [[.3, .5, .1, -.1], [.62, .4, .115, .1], [.95, .3, .12, .16], [1.3, .26, .12, .2], [1.62, .3, .11, .24]].forEach(([f, a, W, kn], i) => { kt = .075; const k = ort(f, a, sinir(f) * (i % 2 ? .86 : .95), .07, kn, .006, .03, 16); k.par = .3; tutam(k, W, .56, .24, 2); });
  // Şakak ve favori: çizgiyi aşan, boyu ve yönü düzensiz küçük kıvrımlar deriye biner
  for (const y of [1, -1]) for (let i = 0; i < 6; i++) { kt = .03; const A = y * kar(.66, 1.42, (i + rr(-.35, .35)) / 5.5), v = V(Math.sin(A), 0, Math.cos(A)), u = cizgi(v.x, v.z); v.multiplyScalar(Math.sqrt(1 - u * u)).setY(u); const f = Math.atan2(v.dot(E2), v.dot(E1)), s = Math.acos(v.dot(DON)); const kv = y * rr(-.36, .32); tutam(ort(f, s * rr(.62, .78), s + rr(.02, .1) + .35 * Math.abs(kv), -y * rr(.02, .1), kv, .012, .012 + .012 * r(), 11), rr(.038, .064), rr(.42, .56), .34, 1); }
  // 2) Levhadaki lüleler
  for (const [g, W, kat, ton, pts] of IZ) for (const G of g === 'i' ? ['y', 's'] : [g]) { kt = .055 + kat * .009; const k = g === 'k' ? hava(W, pts) : iz(G, W, kat, pts); tutam(k, k.W, ton, .3, W > 19 || g === 'k' && W > .045 ? 2 : 1, G === 'y' || G === 's' ? .3 : 1); }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['tel', T, 3], ['uv', U, 2], ['color', C, 3], ['sira', SR, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); return g;
}

let hazir = null;
// Başa saçı ekler. `yuz(x,y,z)`: birim küreden baş yüzeyine götüren işlev (aren_yuz.js'teki face).
export function sacEkle(head, yuzey) {
  if (!hazir) { yuz = yuzey; const d = telDoku(); hazir = [[tabanGeo(), sacMalzeme(tabanDoku(), true)], [luleGeo(), sacMalzeme(d, false)]]; hazir.forEach(h => sakla(h[0])); }
  return hazir.map(([g, m], i) => { const o = mesh(g, m, [0, 0, 0], null, head); o.castShadow = !i; o.name = i ? 'lule' : 'sac'; return o; });
}
