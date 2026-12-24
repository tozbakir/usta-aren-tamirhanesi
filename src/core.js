// Motor: çizim, kamera, animasyon, dokunma, parçacıklar
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const canvas = document.getElementById('sahne');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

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
const free = o => o.traverse(q => { q.geometry?.dispose(); if (q.material?.map && q.material.toneMapped === false) q.material.map.dispose(); });
export const discard = o => { o.removeFromParent(); free(o); };
export function newScope() {
  if (scope) {
    scope.dead = true; scene.remove(scope.root);
    free(scope.root);
  }
  scope = new Scope(); drag = null; pointer = null; clearParticles();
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
  const g = { target: new THREE.Vector3(...target), dir: new THREE.Vector3(...dir).normalize(), w, h };
  if (!dur) { cam.target.copy(g.target); cam.dir.copy(g.dir); cam.w = w; cam.h = h; camGoal = null; placeCamera(time.t); return Promise.resolve(); }
  const a = { target: cam.target.clone(), dir: cam.dir.clone(), w: cam.w, h: cam.h };
  const id = camGoal = {};
  return anim(dur, k => { if (camGoal !== id) return; cam.target.lerpVectors(a.target, g.target, k); cam.dir.lerpVectors(a.dir, g.dir, k).normalize(); cam.w = a.w + (w - a.w) * k; cam.h = a.h + (h - a.h) * k; });
}
export const shake = a => { shakeAmt = Math.max(shakeAmt, a); };
let W = 1, H = 1, dpr = 1;
function placeCamera(t) {
  const th = Math.tan(camera.fov * Math.PI / 360);
  // Üstteki ve alttaki arayüz payı
  const d = Math.max(cam.h * 1.22 / (2 * th), cam.w * 1.04 / (2 * th * camera.aspect));
  camera.position.copy(cam.target).addScaledVector(cam.dir, d);
  camera.position.x += Math.sin(t * .5) * .012 * d * .3; camera.position.y += Math.sin(t * .37) * .004 * d;
  if (shakeAmt > .001) { camera.position.x += (Math.random() - .5) * shakeAmt; camera.position.y += (Math.random() - .5) * shakeAmt; shakeAmt *= .88; }
  camera.lookAt(cam.target);
  camera.updateMatrixWorld();
}
function resize() {
  W = innerWidth; H = innerHeight;
  camera.aspect = W / H; camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
}
dpr = Math.min(devicePixelRatio || 1, 2);
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); resize();

// ---------- Dokunma: tek parmak, diğer parmaklar yok sayılır ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
export let pointer = null; let drag = null, pid = null, trav = 0, px = 0, py = 0;
export const idle = { t: 0 };
export function aim(x, y) { ndc.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ndc, camera); return ray; }
export function hit(x, y, objs) {
  aim(x, y); const h = ray.intersectObjects(objs, true); return h[0] || null;
}
export function toScreen(v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, front: p.z < 1 }; }
export function onPlane(x, y, point, normal) {
  const n = normal || camera.getWorldDirection(new THREE.Vector3());
  aim(x, y); return ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, point), new THREE.Vector3());
}
// Küçük parmaklar için: nesneye tam denk gelmese de en yakın hedefi seç
export function nearest(x, y, objs, maxPx = 90) {
  const v = new THREE.Vector3(); let best = null, bd = maxPx * Math.max(1, Math.min(W, H) / 800);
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
function stepParticles(dt) {
  const cnt = { ball: 0, conf: 0, bub: 0 };
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt;
    if (p.t > p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    p.v.y -= p.g * dt; p.v.multiplyScalar(p.kind === 'ball' ? .99 : .97); p.p.addScaledVector(p.v, dt);
  }
  for (const p of parts) {
    const k = p.t / p.life, s = p.s * (k < .1 ? k * 10 : k > .7 ? (1 - k) / .3 : 1), m = meshes[p.kind], i = cnt[p.kind]++;
    E.set(p.r + p.t * 5, p.r + p.t * 7, p.t * 3); Q.setFromEuler(E); M.compose(p.p, Q, S.setScalar(Math.max(s, .0001)));
    m.setMatrixAt(i, M); m.setColorAt(i, C.set(p.c));
  }
  for (const k in meshes) { const m = meshes[k]; m.count = cnt[k]; m.visible = cnt[k] > 0; if (cnt[k]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}

// ---------- Döngü ----------
let last = 0, slow = 0, frames = 0, before = 0, capped = false; export const time = { t: 0 };
export const frameHooks = [];
let lost = false;
export const onLost = { f: null }; // sayfa yenilenmeden önce kalınan yeri sakla
const revive = () => { if (lost && !document.hidden) location.reload(); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; onLost.f?.(); setTimeout(revive, 2000); });
document.addEventListener('visibilitychange', () => { if (lost) setTimeout(revive, 1000); });
canvas.addEventListener('webglcontextrestored', () => location.reload());
export function step(dt) {
  time.t += dt; idle.t += dt;
  const s = scope;
  if (s) {
    for (const w of [...s.tweens]) {
      w.t += dt; const k = Math.min(1, w.t / w.dur); w.fn(w.e(k));
      if (k >= 1) { s.tweens.delete(w); w.res(); }
      if (s.dead) break;
    }
    if (!s.dead) for (const f of [...s.updates]) f(dt, time.t);
  }
  stepParticles(dt); placeCamera(time.t);
  for (const f of frameHooks) f(dt);
}
function loop(now) {
  requestAnimationFrame(loop);
  if (lost || document.hidden) { last = now; return; }
  const raw = (now - last) / 1000; last = now;
  if (window.__fast) { for (let i = 0; i < window.__fast; i++) step(1 / 30); return; } // yalnız otomatik test
  step(Math.min(raw, .05));
  renderer.render(scene, camera);
  // Yavaş tablette çözünürlüğü kademeli düşür
  // Düşürmek işe yaramıyorsa (ör. 30 fps güç tasarrufu) geri al.
  if (raw < .25 && ++frames > 60) {
    slow = slow ? slow * .95 + raw * .05 : raw;
    if (frames > 160 && slow > .027 && !capped && (before || dpr > 1)) {
      if (before && slow > before * .92) { capped = true; dpr = Math.min(dpr + .25, devicePixelRatio || 1, 2); resize(); renderer.render(scene, camera); frames = slow = 0; }
      else if (dpr > 1) { before = slow; dpr = Math.max(1, dpr - .25); resize(); renderer.render(scene, camera); frames = slow = 0; } else capped = true;
    } else if (frames > 200 && slow > (capped ? .042 : .034)) key.castShadow = false;
  }
}
export const start = () => requestAnimationFrame(t => { last = t; loop(t); });
export { THREE };
