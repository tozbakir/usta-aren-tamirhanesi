import { LINES } from './lines.js';
import { say, talk, sfx } from './audio.js';
import { frameHooks, idle, pointer, scope, toScreen, renderer, scene, camera, THREE, time } from './core.js';
import { makeKediba } from './kediba.js';
export const $ = s => document.querySelector(s);
const I = (d, x = '') => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" ${x}>${d}</svg>`;
export const ICON = {
  home: I('<path d="M7 23 24 8l17 15"/><path d="M12 21v18h24V21" /><path d="M20 39V29h8v10"/>'), play: '<svg viewBox="0 0 48 48"><path d="M15 9.5c0-3 3-4.700 5.500-3.200l21 13.700c2.300 1.500 2.300 5.500 0 7L20.500 41.700C18 43.300 15 41.500 15 38.500z" fill="currentColor"/></svg>',
  gear: I('<circle cx="24" cy="24" r="7"/><path d="M24 5v7M24 36v7M5 24h7M36 24h7M10.500 10.500l5 5M32.500 32.500l5 5M37.500 10.500l-5 5M15.500 32.500l-5 5"/>'), ok: I('<path d="M10 25l10 10 19-22" stroke-width="7"/>'), lock: '<svg viewBox="0 0 48 48"><path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke="currentColor" stroke-width="5"/><rect x="9" y="21" width="30" height="21" rx="6" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 48 48"><path d="M24 4.500c1.500 0 2.500 1 3.200 2.300l4.300 9 9.700 1.400c3 .5 4 3.700 1.900 5.800l-7 7 1.600 9.800c.4 3-2.500 5-5.100 3.600L24 38.700l-8.600 4.700c-2.600 1.400-5.500-.6-5.100-3.600l1.600-9.800-7-7c-2.100-2.100-1.100-5.300 1.900-5.800l9.700-1.400 4.300-9c.7-1.300 1.700-2.300 3.200-2.300z" fill="currentColor"/></svg>',
  horn: I('<path d="M8 20v8h7l15 9V11L15 20z" fill="currentColor"/><path d="M36 17c3 4 3 10 0 14"/>'), mud: '<svg viewBox="0 0 48 48"><path d="M10 30c-6-5 0-12 5-10 0-9 13-11 16-4 8-3 13 5 8 11 4 7-4 12-10 9-4 7-13 5-13-1-3 2-7 0-6-5z" fill="currentColor"/></svg>'
};
let root; const el = (c, h = '', p = root) => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; p.append(e); return e; };
export function press(e, f) { let hot = false; e.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation(); hot = true; idle.t = 0; e.classList.add('bas'); }); e.addEventListener('pointerup', v => { e.classList.remove('bas'); if (!hot) return; hot = false; sfx.tap(); f(v); }); for (const t of ['pointercancel', 'pointerleave']) e.addEventListener(t, () => { hot = false; e.classList.remove('bas'); }); return e; }
export function btn(cls, html, f, label, p) { const b = document.createElement('button'); b.className = 'dg ' + cls; b.innerHTML = html; b.setAttribute('aria-label', label); (p || root).append(b); return press(b, f); }
// Kediba'nın patisi: çizgili kol, beyaz pati. Ucu (32,6) hedefe değer
const PATI = '<svg viewBox="0 0 90 120"><path d="M36 52 58 116h26L62 44z" fill="#e79a4e" stroke="#6b3f1a" stroke-width="4" stroke-linejoin="round"/><path d="M46 74l23-8M53 94l23-8" stroke="#db6a24" stroke-width="7" stroke-linecap="round"/><path d="M24 14c0-11 16-11 16 0v16c5-5 13-3 14 3 7-2 12 3 11 10 1 14-7 23-21 24-12 1-20-5-25-15l-7-13c-4-8 5-14 11-7z" fill="#fffaf0" stroke="#6b3f1a" stroke-width="4" stroke-linejoin="round"/><ellipse cx="32" cy="15" rx="4.500" ry="5.500" fill="#ff93a8"/></svg>';
let rings, yon = [];
let bubble, pips, hand, portraits = [], toolbar, meter, lastIds = [];
export function init() {
  root = $('#arayuz');
  bubble = el('balon'); bubble.innerHTML = '<img alt=""><span></span>'; press(bubble, () => { if (!talk.on && lastIds.length) say(...lastIds); });
  pips = el('adimlar'); toolbar = el('raf'); meter = el('olcer', '<i></i>'); rings = [el('halka'), el('halka hedef')]; hand = el('parmak', PATI);
  talk.onChange = (on, id) => { if (on && id && LINES[id] && !/^(n\d|c_|s_|b_|d_|h_|y_|g_|a_|z_|e_|v_|g2_|g3_)/.test(id)) { const y = bubble.querySelector('span'); if (y.textContent !== LINES[id]) y.textContent = LINES[id]; bubble.classList.add('acik'); } bubble.classList.toggle('konusuyor', on); };
  frameHooks.push(tickHint); addEventListener('resize', olc); addEventListener('orientationchange', () => setTimeout(olc, 260)); olc();
  // Açılış perdesi sönünce tamamen kalksın: görünmeyen çark arkada dönmesin
  const y = $('#yukleniyor'); y.addEventListener('transitionend', () => { if (y.classList.contains('bitti')) y.style.display = 'none'; });
}
export function shotKediba() { const g = makeKediba(); g.userData.tick(.01, 0); const u = snap(g, [.2, .06, 1], 1.25, 1.08); bubble.querySelector('img').src = u; return u; }
// Bir modelin saydam arka planlı küçük resmini üret
export function snap(obj, dir, size, cy, px = 256) {
  const s = new THREE.Scene(); s.environment = scene.environment; s.environmentIntensity = .7; const k = new THREE.DirectionalLight(0xffe8c8, 2.6); k.position.set(3, 5, 6); const r = new THREE.DirectionalLight(0x9cc8ff, 1.6); r.position.set(-5, 4, -3); s.add(k, r, new THREE.HemisphereLight(0xdcecff, 0xffcf9f, .9), obj);
  const c = new THREE.PerspectiveCamera(22, 1, .1, 60), d = size / (2 * Math.tan(11 * Math.PI / 180)); c.position.set(...dir).normalize().multiplyScalar(d).add(new THREE.Vector3(0, cy, 0)); c.lookAt(0, cy, 0);
  // Büyük tuvali yeniden boyutlandırmak iPad'de her resimde yüzlerce MB ayırtır: sığıyorsa tuvalin sol alt köşesine çiz
  const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()), t = renderer.domElement, kose = t.width >= px && t.height >= px; renderer.setClearColor(0, 0);
  if (kose) { renderer.setViewport(0, 0, px / pr, px / pr); renderer.setScissor(0, 0, px / pr, px / pr); renderer.setScissorTest(true); } else { renderer.setPixelRatio(1); renderer.setSize(px, px, false); }
  renderer.render(s, c); const cv = document.createElement('canvas'); cv.width = cv.height = px; cv.getContext('2d').drawImage(t, 0, t.height - px, px, px, 0, 0, px, px); const u = cv.toDataURL();
  if (kose) { renderer.setScissorTest(false); renderer.setViewport(0, 0, sz.x, sz.y); } else { renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false); } s.remove(obj); return u;
}
// Akış konuşması: kapsam öldüyse çözülmez
export async function tell(...ids) { const s = scope; lastIds = ids; yon = []; await say(...ids); if (scope !== s) return new Promise(() => {}); }
export const cue = (...ids) => { say(...ids); };
export function instruct(...ids) { lastIds = yon = ids; same = 0; anlat = 0; say(...ids); }
export function clear() { bubble.classList.remove('acik'); pips.innerHTML = ''; toolbar.innerHTML = ''; toolbar.className = 'raf'; goster(meter, false); hideHint(); yon = []; root.querySelectorAll('.gecici').forEach(e => e.remove()); }
export function steps(n, at) { pips.innerHTML = ''; for (let i = 0; i < n; i++) { const p = el('adim' + (i < at ? ' tamam' : i === at ? ' simdi' : ''), ICON.star, pips); if (i === at - 1) p.classList.add('yeni'); } }
let oran; export function progress(k) { goster(meter, k !== null); if (k === null) return; const t = `scaleX(${Math.min(1, k).toFixed(3)})`; if (t !== oran) meter.firstChild.style.transform = oran = t; }
export function shelf(items, cb, sel) { toolbar.innerHTML = ''; toolbar.classList.add('acik'); items.forEach((it, i) => { const b = btn('oge' + (i === sel ? ' secili' : ''), it.html, () => { toolbar.querySelectorAll('.oge').forEach(x => x.classList.remove('secili')); b.classList.add('secili'); cb(it, i); }, it.label, toolbar); if (it.color) b.style.setProperty('--r', it.color); }); return toolbar; }
export const hideShelf = () => { toolbar.innerHTML = ''; toolbar.className = 'raf'; };
// ---- Yardımcı pati ----
// 3 sn dokunulmazsa, yanlıştan hemen sonra ya da çocuk uzun süre aynı yerde takılırsa görünür
let ht = 0, same = 0, sx = 0, sy = 0, anlat = 0;
// Kare döngüsü DOM'a yalnız değişince yazar; ölçüler önbellekten okunur (her karede yerleşim hesabı olmasın)
let ters = false, EN = 1, BOY = 1, patiBoy = 0, kutEl = null, kut = null, kutT = 0; const acik = new Map(), donus = new Map();
const olc = () => { EN = innerWidth; BOY = innerHeight; patiBoy = 0; kutEl = null; };
const goster = (e, on) => { if (acik.get(e) !== on) { acik.set(e, on); e.classList.toggle('acik', on); } };
const cevir = (e, t) => { if (donus.get(e) !== t) { donus.set(e, t); e.style.transform = t; } };
const kutu = (e, dt) => { if (e !== kutEl || (kutT -= dt) <= 0) { kutEl = e; kutT = .2; kut = e.getBoundingClientRect(); } return kut; };
// style.css pati ve halkayı bu kadar büyük çizer: katman bir kez boyanır, ölçek hep 1'in altında kalır ve bulanmaz
const PB = 1.1, HB = 1.2;
const hideHint = () => { goster(hand, false); goster(rings[0], false); goster(rings[1], false); ht = 0; };
const put = (e, x, y, s, son = '') => { goster(e, true); cevir(e, `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(4)})${son}`); };
function tickHint(dt) {
  if (!scope?.hint) { same = 0; return hideHint(); }
  const h = scope.hint(); if (!h) return hideHint();
  if ('el' in h && !h.el) return hideHint(); const q = h.el && kutu(h.el, dt), a = q ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : toScreen(h.from || h), b = h.to ? toScreen(h.to) : null, clamp = (v, m, q) => Math.max(q, Math.min(m - q, v)); for (const p of [a, b]) if (p) { p.x = clamp(p.x, EN, 24); p.y = clamp(p.y, BOY, 24); }
  if (Math.hypot(a.x - sx, a.y - sy) > EN * .06) { same = 0; sx = a.x; sy = a.y; } else same += dt;
  const erken = time.t < (idle.help || 0) && idle.t > .8, bos = idle.t > (talk.on ? 5 : 3), takildi = same > 10 && !pointer && idle.t > .5;
  if (!(erken || bos || takildi)) return hideHint();
  if (idle.t > 12 + anlat * 14 && yon.length && !talk.on && anlat < 3) { anlat++; const ids = yon; say(...ids); } // yönergeyi yeniden söyle
  ht += dt; let x = a.x, y = a.y, s = 1; const c = ht % 2.4;
  if (b) { const k = Math.min(1, Math.max(0, (c - .5) / 1.3)), e = k * k * (3 - 2 * k); x += (b.x - a.x) * e; y += (b.y - a.y) * e; s = c > .3 && c < 2 ? .88 : 1.06; put(rings[1], b.x, b.y, (1 + .1 * Math.sin(ht * 5)) / HB); } else { s = h.tut ? (c > .4 && c < 2 ? .84 : 1.06) : 1.06 - .2 * Math.max(0, Math.sin(ht * 6)); goster(rings[1], false); }
  if (!patiBoy) { cevir(hand, 'none'); patiBoy = hand.firstElementChild.getBoundingClientRect().height / PB; }
  put(rings[0], a.x, a.y, (1 + .14 * Math.sin(ht * 6)) / HB); const sag = x > EN * .8; if (sag !== ters) hand.classList.toggle('ters', ters = sag);
  put(hand, x, y, s / PB, Math.max(a.y, b ? b.y : 0) > BOY - patiBoy * s * .8 ? ` rotate(${sag ? 105 : -105}deg)` : '');
}
