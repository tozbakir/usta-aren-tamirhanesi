// Motor: çizim, kamera, animasyon, dokunma, parçacıklar
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const canvas = document.getElementById('sahne');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.debug.checkShaderErrors = /[?&]test/.test(location.search); // hata sorgusu WebKit'te çizimi bekletir; yalnız testte açık

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 220);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;

export const hemi = new THREE.HemisphereLight(0xd8ecff, 0xffc58a, 0.9);
export const key = new THREE.DirectionalLight(0xffe2b8, 2.6);
key.castShadow = true;
key.shadow.mapSize.set(1536, 1536);
key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 5;
export const rim = new THREE.DirectionalLight(0x8fc4ff, 1.3);
scene.add(hemi, key, key.target, rim, rim.target);
export function lightRig(center = [0, 0, 0], size = 8) {
  const c = new THREE.Vector3(...center);
  key.position.copy(c).add(new THREE.Vector3(6, 12, 9)); key.target.position.copy(c);
  rim.position.copy(c).add(new THREE.Vector3(-8, 6, -7)); rim.target.position.copy(c);
  const s = key.shadow.camera; s.left = s.bottom = -size; s.right = s.top = size; s.near = 1; s.far = 45; s.updateProjectionMatrix();
}
lightRig();

// ---------- Sahne kapsamı: ekrandan çıkınca her şey (animasyon, dokunma, bekleme) birlikte ölür ----------
export let scope = null;
class Scope {
  constructor() { this.root = new THREE.Group(); scene.add(this.root); this.updates = new Set(); this.tweens = new Set(); this.input = null; this.dead = false; this.hint = null; }
  onUpdate(f) { this.updates.add(f); return () => this.updates.delete(f); }
}
// userData.ortak işaretli geometri sahneler arasında paylaşılır, ekran kartında kalır
const free = o => o.traverse(q => { if (q.isInstancedMesh) q.dispose(); if (q.isSkinnedMesh) q.skeleton.dispose(); if (!q.geometry?.userData.ortak) q.geometry?.dispose(); if (q.material?.map && q.material.toneMapped === false) q.material.map.dispose(); });
export const discard = o => { o.removeFromParent(); free(o); };
// Aynı köşeleri bir kez sakla (bit bit karşılaştırır, görüntü değişmez): bellek ve yükleme üçte bire iner
export function dizinle(g) {
  const A = Object.values(g.attributes); if (g.index || g.morphAttributes.position || A.some(a => !(a.array instanceof Float32Array))) return g;
  const n = g.attributes.position.count, B = A.map(a => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)), S = A.map(a => a.itemSize), z = B.length;
  let m = 1; while (m < n * 2) m *= 2; const T = new Int32Array(m).fill(-1), ix = new Uint32Array(n), kal = new Uint32Array(n); let k = 0;
  for (let i = 0; i < n; i++) {
    let h = 0; for (let b = 0; b < z; b++) for (let s = S[b], j = i * s, e = j + s; j < e; j++) { h = Math.imul(h ^ B[b][j], 0x9e3779b1); h ^= h >>> 15; }
    for (h &= m - 1; ; h = (h + 1) & (m - 1)) {
      const q = T[h]; if (q < 0) { T[h] = k; kal[k] = i; ix[i] = k++; break; }
      let ayni = true; for (let b = 0; ayni && b < z; b++) for (let s = S[b], j = i * s, p = kal[q] * s, e = j + s; j < e; j++, p++) if (B[b][j] !== B[b][p]) { ayni = false; break; }
      if (ayni) { ix[i] = q; break; }
    }
  }
  A.forEach((a, b) => { const s = S[b], d = new Float32Array(k * s); for (let i = 0; i < k; i++) for (let j = 0; j < s; j++) d[i * s + j] = a.array[kal[i] * s + j]; a.array = d; a.count = k; });
  g.setIndex(new THREE.BufferAttribute(k < 65535 ? new Uint16Array(ix) : ix, 1)); return g;
}
// Birden çok ekranda kullanılan durağan model: bir kez yüklenir, sahne kapanınca atılmaz.
// `birak`: yüklendikten sonra bellekteki kopyası da bırakılır (yalnız çizilecek, bir daha okunmayacak modeller için)
const bosalt = function () { this.array = null; };
export function ortak(o, birak) {
  o.traverse(q => { const g = q.geometry; if (!g) return; dizinle(g); g.userData.ortak = true; g.computeBoundingSphere(); if (birak) { for (const k in g.attributes) g.attributes[k].onUpload(bosalt); g.index?.onUpload(bosalt); } });
  return o;
}
export const ortakSil = o => o.traverse(q => q.geometry?.dispose());
export function newScope() {
  if (scope) {
    scope.dead = true; scene.remove(scope.root);
    free(scope.root);
  }
  scope = new Scope(); drag = null; pointer = null; clearParticles(); yeniSahne();
  return scope;
}

export const ease = {
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, lin: t => t,
  back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2),
  elastic: t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * 2.094) + 1,
  bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }
};
// Kapsam ölürse söz hiç çözülmez; bekleyen akış sessizce durur.
export function anim(dur, fn, e = ease.io) {
  const s = scope;
  return new Promise(res => { s.tweens.add({ t: 0, dur: Math.max(dur, .001), fn, e, res }); });
}
export const wait = d => anim(d, () => {});
export function to(vec, target, dur, e) {
  const a = vec.clone(), b = Array.isArray(target) ? new THREE.Vector3(...target) : target.clone();
  return anim(dur, k => vec.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k), e);
}
export function rot(obj, axis, target, dur, e) { const a = obj.rotation[axis]; return anim(dur, k => obj.rotation[axis] = a + (target - a) * k, e); }
export function pop(obj, dur = .55, s = 1) { obj.visible = true; obj.scale.setScalar(.001); return anim(dur, k => obj.scale.setScalar(Math.max(.001, k * s)), ease.elastic); }
export function shrink(obj, dur = .25) { const a = obj.scale.x; return anim(dur, k => obj.scale.setScalar(Math.max(.001, a * (1 - k))), ease.in).then(() => { obj.visible = false; }); }
export function wiggle(obj, amt = .18) { const a = obj.userData.baseRz ?? (obj.userData.baseRz = obj.rotation.z); return anim(.5, k => obj.rotation.z = a + Math.sin(k * 18) * amt * (1 - k), ease.lin); }
export function hop(obj, h = .4, dur = .5) { const u = obj.userData, y = u.baseY ?? (u.baseY = obj.position.y), id = u.hopId = {}; return anim(dur, k => obj.position.y = y + Math.sin(k * Math.PI) * h, ease.lin).then(() => { if (u.hopId === id) delete u.baseY; }); }
export function arc(obj, target, dur = .6, h = 1.2) {
  const a = obj.position.clone(), b = target.clone ? target.clone() : new THREE.Vector3(...target);
  return anim(dur, k => { obj.position.lerpVectors(a, b, k); obj.position.y += Math.sin(k * Math.PI) * h; });
}

// ---------- Kamera: verilen genişlik/yükseklik her ekran oranında görünür ----------
const cam = { target: new THREE.Vector3(), dir: new THREE.Vector3(0, .2, 1), w: 8, h: 5, up: 0 };
let camGoal = null, shakeAmt = 0;
export function shot(target, dir, w, h, dur = 1.1) {
  if (!dur) { cam.target.fromArray(target); cam.dir.fromArray(dir).normalize(); cam.w = w; cam.h = h; camGoal = null; placeCamera(time.t); return Promise.resolve(); }
  const g = { target: new THREE.Vector3(...target), dir: new THREE.Vector3(...dir).normalize(), w, h };
  const a = { target: cam.target.clone(), dir: cam.dir.clone(), w: cam.w, h: cam.h };
  const id = camGoal = {};
  return anim(dur, k => { if (camGoal !== id) return; cam.target.lerpVectors(a.target, g.target, k); cam.dir.lerpVectors(a.dir, g.dir, k).normalize(); cam.w = a.w + (w - a.w) * k; cam.h = a.h + (h - a.h) * k; });
}
export const shake = a => { shakeAmt = Math.max(shakeAmt, a); };
let W = 1, H = 1, dpr = 1, kare60 = 1; // kare60: bu adım kaç adet 1/60 sn
function placeCamera(t) {
  const th = Math.tan(camera.fov * Math.PI / 360);
  // Üstteki ve alttaki arayüz payı
  const d = Math.max(cam.h * 1.22 / (2 * th), cam.w * 1.04 / (2 * th * camera.aspect));
  camera.position.copy(cam.target).addScaledVector(cam.dir, d);
  camera.position.x += Math.sin(t * .5) * .012 * d * .3; camera.position.y += Math.sin(t * .37) * .004 * d;
  if (shakeAmt > .001) { camera.position.x += (Math.random() - .5) * shakeAmt; camera.position.y += (Math.random() - .5) * shakeAmt; shakeAmt *= Math.pow(.88, kare60); }
  camera.lookAt(cam.target);
  camera.updateMatrixWorld();
}
const DPR = Math.min(devicePixelRatio || 1, 2); dpr = DPR;
let boy = ''; // aynı boyuta yeniden kurma: tampon boşuna silinip ayrılmasın
function resize() {
  const b = innerWidth + 'x' + innerHeight + 'x' + dpr; if (b === boy) return; boy = b;
  W = innerWidth; H = innerHeight;
  camera.aspect = W / H; camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); resize();
// Küçük resimler ana tuvalde çekilir; hepsi bitene dek tuval küçük kalsın, her resimde tam ekran tampon ayrılmasın
export function resimCek(f) { renderer.setPixelRatio(1); renderer.setSize(64, 64, false); try { f(); } finally { boy = ''; resize(); } }

// ---------- Dokunma: tek parmak, diğer parmaklar yok sayılır ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), duz = new THREE.Plane();
// Çok üçgenli modelde ışın önce 256 üçgenlik öbeklerin kutusuna bakar; sonuç üçgen üçgen taramayla aynıdır
const DILIM = 768, obekler = new WeakMap(), tara = THREE.Mesh.prototype.raycast, yRay = new THREE.Ray(), yMat = new THREE.Matrix4();
function obek(g, n) {
  const p = g.attributes.position; let o = obekler.get(g); if (o && o.p === p && o.v === p.version && o.n === n) return o.k;
  const k = []; for (let i = 0; i < n; i += DILIM) { const b = new THREE.Box3(); for (let j = i, e = Math.min(n, i + DILIM); j < e; j++) b.expandByPoint(v1.fromBufferAttribute(p, g.index ? g.index.getX(j) : j)); k.push(b.expandByScalar(1e-4)); }
  obekler.set(g, { p, v: p.version, n, k }); return k;
}
THREE.Mesh.prototype.raycast = function (r, out) {
  const g = this.geometry, d = g.drawRange, n = (g.index || g.attributes.position)?.count;
  if (!(n > 3 * DILIM) || d.start || d.count !== Infinity || Array.isArray(this.material) || g.morphAttributes.position || this.isSkinnedMesh) return tara.call(this, r, out);
  if (!g.boundingSphere) g.computeBoundingSphere(); yRay.copy(r.ray).applyMatrix4(yMat.copy(this.matrixWorld).invert()); if (!yRay.intersectsSphere(g.boundingSphere)) return;
  const k = obek(g, n); try { for (let i = 0; i < k.length; i++) if (yRay.intersectsBox(k[i])) { d.start = i * DILIM; d.count = DILIM; tara.call(this, r, out); } } finally { d.start = 0; d.count = Infinity; }
};
export let pointer = null; let drag = null, pid = null, trav = 0, px = 0, py = 0;
export const idle = { t: 0 };
export function aim(x, y) { ndc.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ndc, camera); return ray; }
export function hit(x, y, objs) {
  aim(x, y); const h = ray.intersectObjects(objs, true); return h[0] || null;
}
export function toScreen(v) { const p = v2.copy(v).project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, front: p.z < 1 }; }
export function onPlane(x, y, point, normal) {
  const n = normal || camera.getWorldDirection(v1);
  aim(x, y); return ray.ray.intersectPlane(duz.setFromNormalAndCoplanarPoint(n, point), new THREE.Vector3());
}
// Küçük parmaklar için: nesneye tam denk gelmese de en yakın hedefi seç
export function nearest(x, y, objs, maxPx = 90) {
  const v = v1; let best = null, bd = maxPx * Math.max(1, Math.min(W, H) / 800);
  for (const o of objs) { o.getWorldPosition(v); const s = toScreen(v); const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = o; } }
  return best;
}
// input: {down(x,y), move(x,y), up(x,y)}
const pt = e => [e.clientX, e.clientY];
canvas.addEventListener('pointerdown', e => {
  e.preventDefault(); idle.t = 0;
  // Dinlenen parmak ya da avuç oyunu kilitlemesin: kımıldamayan parmağın yerini yenisi alır, süren sürükleme korunur
  if (pid !== null) { if (trav > 12 || scope?.input?.keep?.()) return; const p = pointer; pid = null; pointer = null; const i = scope?.input; if (p && i && drag === scope) i.cancel ? i.cancel() : i.up?.(p.x, p.y); }
  pid = e.pointerId; trav = 0; px = e.clientX; py = e.clientY;
  try { canvas.setPointerCapture(pid); } catch (_) {}
  pointer = { x: e.clientX, y: e.clientY }; drag = scope; scope?.input?.down?.(...pt(e));
});
canvas.addEventListener('pointermove', e => { if (e.pointerId !== pid || !pointer) return; idle.t = 0; trav = Math.max(trav, Math.hypot(e.clientX - px, e.clientY - py)); pointer.x = e.clientX; pointer.y = e.clientY; if (drag === scope) scope?.input?.move?.(...pt(e)); });
const end = e => { if (e.pointerId !== pid) return; pid = null; const live = pointer && drag === scope; pointer = null; if (live) scope?.input?.up?.(...pt(e)); };
canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('lostpointercapture', end);
for (const t of ['gesturestart', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.kaydir')) e.preventDefault(); }, { passive: false });

// ---------- Parçacıklar (tek InstancedMesh, tek çizim) ----------
const N = 260, geo = new THREE.SphereGeometry(1, 10, 8), parts = [];
const pmesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .25, metalness: 0 }), N);
pmesh.frustumCulled = false; pmesh.count = 0; scene.add(pmesh);
const boxMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 1.1, .12), new THREE.MeshStandardMaterial({ roughness: .5 }), N);
boxMesh.frustumCulled = false; boxMesh.count = 0; scene.add(boxMesh);
const bubMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ roughness: .05, transparent: true, opacity: .55, clearcoat: 1, color: 0xffffff, iridescence: 1 }), N);
bubMesh.frustumCulled = false; bubMesh.count = 0; scene.add(bubMesh);
const meshes = { ball: pmesh, conf: boxMesh, bub: bubMesh };
for (const k in meshes) { const m = meshes[k]; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } // renk kanalı baştan var: ilk parıltıda yeniden derleme olmaz
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), C = new THREE.Color();
function clearParticles() { parts.length = 0; }
export function emit(kind, pos, n, o = {}) {
  const { colors = [0xffd23f, 0xff5d73, 0x3fc1ff, 0x5ce07b, 0xb98bff], speed = 3, up = 2, size = .07, life = 1, g = 7, spread = .1, dir } = o;
  for (let i = 0; i < n && parts.length < N; i++) {
    const a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), sp = speed * (.4 + Math.random() * .8);
    const v = dir ? new THREE.Vector3(dir.x + (Math.random() - .5) * (o.cone ?? .2), dir.y + (Math.random() - .5) * (o.cone ?? .2), dir.z + (Math.random() - .5) * (o.cone ?? .2)).multiplyScalar(sp) : new THREE.Vector3(r * Math.cos(a) * sp, z * sp + up, r * Math.sin(a) * sp);
    parts.push({ kind, p: new THREE.Vector3(pos.x + (Math.random() - .5) * spread, pos.y + (Math.random() - .5) * spread, pos.z + (Math.random() - .5) * spread), v, s: size * (.5 + Math.random()), t: 0, life: life * (.6 + Math.random() * .7), g, c: colors[Math.random() * colors.length | 0], r: Math.random() * 6 });
  }
}
export const sparkle = (p, n = 14) => emit('ball', p, n, { colors: [0xfff3a0, 0xffd23f, 0xffffff], speed: 2.4, up: 1, size: .055, life: .7, g: 2 });
export const foam = (p, n = 3) => emit('bub', p, n, { colors: [0xffffff, 0xdff5ff], speed: .7, up: .7, size: .1, life: 1, g: -.6, spread: .3 });
export const confetti = (p = cam.target, n = 110) => { for (const sx of [-1, 1]) emit('conf', new THREE.Vector3(p.x + sx * cam.w * .3, p.y + cam.h * .45, p.z + .5), n / 2, { speed: 3.2, up: 1.5, size: cam.w * .011, life: 2.6, g: 3, spread: cam.w * .3 }); };
const cnt = { ball: 0, conf: 0, bub: 0 }, yukle = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
function stepParticles(dt) {
  cnt.ball = cnt.conf = cnt.bub = 0; const s1 = Math.pow(.99, kare60), s2 = Math.pow(.97, kare60);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt;
    if (p.t > p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    p.v.y -= p.g * dt; p.v.multiplyScalar(p.kind === 'ball' ? s1 : s2); p.p.addScaledVector(p.v, dt);
  }
  for (const p of parts) {
    const k = p.t / p.life, s = p.s * (k < .1 ? k * 10 : k > .7 ? (1 - k) / .3 : 1), m = meshes[p.kind], i = cnt[p.kind]++;
    E.set(p.r + p.t * 5, p.r + p.t * 7, p.t * 3); Q.setFromEuler(E); M.compose(p.p, Q, S.setScalar(Math.max(s, .0001)));
    m.setMatrixAt(i, M); m.setColorAt(i, C.set(p.c));
  }
  // Yeni sahnenin ilk karesinde sıfır boyda bir tane çizilir: ekran kartı hazırlığı ilk parıltıya kalmaz
  for (const k in meshes) { const m = meshes[k]; if (yeni && !cnt[k]) m.setMatrixAt(cnt[k]++, M.makeScale(0, 0, 0)); m.count = cnt[k]; m.visible = cnt[k] > 0; if (cnt[k]) { yukle(m.instanceMatrix, cnt[k]); yukle(m.instanceColor, cnt[k]); } }
}

// ---------- Döngü ----------
let last = 0; export const time = { t: 0 };
export const frameHooks = [];
let lost = false;
export const onLost = { f: null }; // sayfa yenilenmeden önce kalınan yeri sakla
const revive = () => { if (lost && !document.hidden) location.reload(); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; onLost.f?.(); setTimeout(revive, 2000); });
document.addEventListener('visibilitychange', () => { if (lost) setTimeout(revive, 1000); });
canvas.addEventListener('webglcontextrestored', () => location.reload());
const isler = []; // o anki işlerin kopyası; her karede yeni dizi açma
export function step(dt) {
  time.t += dt; idle.t += dt; kare60 = dt * 60;
  const s = scope;
  if (s) {
    isler.length = 0; for (const w of s.tweens) isler.push(w);
    for (const w of isler) {
      w.t += dt; const k = Math.min(1, w.t / w.dur); w.fn(w.e(k));
      if (k >= 1) { s.tweens.delete(w); w.res(); }
      if (s.dead) break;
    }
    if (!s.dead) { isler.length = 0; for (const f of s.updates) isler.push(f); for (const f of isler) f(dt, time.t); }
  }
  stepParticles(dt); placeCamera(time.t);
  for (const f of frameHooks) f(dt);
}
// ---------- Uyarlanır kalite ----------
// Kademe 0 tam kalite. Yük sürerse önce gölge haritası iki karede bir yenilenir, sonra çözünürlük küçük adımlarla iner (2 -> 1,5); yük kalkınca geri çıkar.
const KADEME = [1, 1, .93, .85, .76], SON = KADEME.length - 1;
let kademe = 0, kareSay = 0, topla = 0, enAz = 1, enCok = 0, dur = 2, ilkOrt = 0, tavan = 0, iyi = 0, sabir = 8, denendi = false, golgeKare = 0;
const kademeKur = k => { kademe = k; dpr = DPR * KADEME[k]; renderer.shadowMap.autoUpdate = !k; resize(); dur = .5; iyi = 0; };
export function kaliteOlc(raw) {
  if (!(raw > 0 && raw < .1)) return; // sahne kurulumu, sekme dönüşü: tek seferlik uzun kare sayılmaz
  if (dur > 0) { dur -= raw; return; }
  topla += raw; enAz = Math.min(enAz, raw); enCok = Math.max(enCok, raw); if (++kareSay < 90) return;
  const ort = topla / kareSay, sabit = ort > .03 && enCok - enAz < .005; kareSay = topla = enCok = 0; enAz = 1;
  if (ort < .021) tavan = 0;
  if (ort > .021 && ort > tavan * 1.12) {
    if (denendi) { sabir = Math.min(240, sabir * 2); denendi = false; } // yükseltmek tutmadı: bir dahakine daha çok bekle
    if (!kademe) ilkOrt = ort;
    if (kademe < SON) kademeKur(sabit ? SON : kademe + 1); // dümdüz 30 fps güç tasarrufu olabilir: tek denemede anla
    else if (ort > ilkOrt * .92) { tavan = ort; kademeKur(0); } // düşürmek işe yaramadı: tam kaliteye dön
  } else if (ort < .0178) { iyi += ort * 90; if (denendi && iyi > 6) denendi = false; if (kademe && iyi >= sabir) { kademeKur(kademe - 1); denendi = true; } } else iyi = 0;
}
export const kalite = () => ({ kademe, dpr, sabir, tavan });

let yeni = true, cizimBekle = [];
function yeniSahne() { yeni = true; sabir = 8; denendi = false; dur = Math.max(dur, 1); kareSay = topla = enCok = 0; enAz = 1; }
// Sonraki kare çizilince çözülür: perde, sahne gerçekten ekrana gelince açılsın
export const cizildi = () => new Promise(r => cizimBekle.push(r));
const bitti = () => { if (!cizimBekle.length) return; const l = cizimBekle; cizimBekle = []; for (const r of l) r(); };
// Ekran saati milisaniyeye yuvarlanır (16, 17, 17...): 1/120 sn katına oturt ki hareket ve fizik titremesin
const oturt = d => { const n = Math.round(d * 120); return n && Math.abs(d - n / 120) < .0013 ? n / 120 : d; };
function loop(now) {
  requestAnimationFrame(loop);
  if (lost || document.hidden) { last = now; return; }
  const raw = (now - last) / 1000; last = now;
  if (window.__fast) { for (let i = 0; i < window.__fast; i++) step(1 / 30); yeni = false; bitti(); return; } // yalnız otomatik test
  step(Math.min(oturt(raw), .05)); kaliteOlc(raw);
  if (kademe) renderer.shadowMap.needsUpdate = yeni || !(golgeKare ^= 1);
  if (yeni) renderer.compile(scene, camera); // bütün gölgelendiriciler birlikte derlensin, ilk çizim tek tek beklemesin
  renderer.render(scene, camera); yeni = false; bitti();
}
// Gölgelendiricileri nesne görünmeden önce derle: ilk göründüğü karede takılma olmaz. En çok `sn` saniye bekler.
export const isit = (o = scene, sn = 1.5) => Promise.race([renderer.compileAsync(o, camera, scene).catch(() => {}), new Promise(r => setTimeout(r, sn * 1000))]);
export const start = () => requestAnimationFrame(t => { last = t; loop(t); });
export { THREE };
