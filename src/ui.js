import { LINES } from './lines.js';
import { say, talk, sfx } from './audio.js';
import { frameHooks, idle, scope, toScreen, renderer, scene, camera, THREE, time } from './core.js';
import { makeRobot } from './models.js';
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
let bubble, pips, hand, portraits = [], toolbar, meter, lastIds = [];
export function init() {
  root = $('#arayuz');
  bubble = el('balon'); bubble.innerHTML = '<img alt=""><span></span>'; press(bubble, () => { if (!talk.on && lastIds.length) say(...lastIds); });
  pips = el('adimlar'); toolbar = el('raf'); meter = el('olcer', '<i></i>'); hand = el('parmak', '<svg viewBox="0 0 64 80"><path d="M22 40V13c0-8 12-8 12 0v19c1-4 10-4 11 1 3-3 9-1 9 4 5-2 8 1 8 6v11c0 13-7 21-20 21-9 0-14-4-18-11L12 49c-4-7 4-13 10-9z" fill="#fff" stroke="#5a3319" stroke-width="4" stroke-linejoin="round"/></svg>');
  talk.onChange = (on, id) => { if (on && id && LINES[id] && !/^(n\d|c_|s_|b_|d_|h_|y_|g_|a_|z_|e_|v_)/.test(id)) { bubble.querySelector('span').textContent = LINES[id]; bubble.classList.add('acik'); } bubble.classList.toggle('konusuyor', on); };
  frameHooks.push(tickHint);
}
export function shotRobot() { const g = makeRobot(); g.userData.tick(.01, 0); const u = snap(g, [.35, .12, 1], 1.45, 1.13); bubble.querySelector('img').src = u; return u; }
// Bir modelin saydam arka planlı küçük resmini üret
export function snap(obj, dir, size, cy, px = 256) {
  const s = new THREE.Scene(); s.environment = scene.environment; s.environmentIntensity = .7; const k = new THREE.DirectionalLight(0xffe8c8, 2.6); k.position.set(3, 5, 6); const r = new THREE.DirectionalLight(0x9cc8ff, 1.6); r.position.set(-5, 4, -3); s.add(k, r, new THREE.HemisphereLight(0xdcecff, 0xffcf9f, .9), obj);
  const c = new THREE.PerspectiveCamera(22, 1, .1, 60), d = size / (2 * Math.tan(11 * Math.PI / 180)); c.position.set(...dir).normalize().multiplyScalar(d).add(new THREE.Vector3(0, cy, 0)); c.lookAt(0, cy, 0);
  const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()); renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.setClearColor(0, 0); renderer.render(s, c);
  const cv = document.createElement('canvas'); cv.width = cv.height = px; cv.getContext('2d').drawImage(renderer.domElement, 0, 0); const u = cv.toDataURL(); renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false); s.remove(obj); return u;
}
// Akış konuşması: kapsam öldüyse çözülmez
export async function tell(...ids) { const s = scope; lastIds = ids; await say(...ids); if (scope !== s) return new Promise(() => {}); }
export const cue = (...ids) => { say(...ids); };
export function instruct(...ids) { lastIds = ids; say(...ids); }
export function clear() { bubble.classList.remove('acik'); pips.innerHTML = ''; toolbar.innerHTML = ''; toolbar.className = 'raf'; meter.classList.remove('acik'); hand.classList.remove('acik'); root.querySelectorAll('.gecici').forEach(e => e.remove()); }
export function steps(n, at) { pips.innerHTML = ''; for (let i = 0; i < n; i++) { const p = el('adim' + (i < at ? ' tamam' : i === at ? ' simdi' : ''), ICON.star, pips); if (i === at - 1) p.classList.add('yeni'); } }
export function progress(k) { meter.classList.toggle('acik', k !== null); if (k !== null) meter.firstChild.style.transform = `scaleX(${Math.min(1, k)})`; }
export function shelf(items, cb, sel) { toolbar.innerHTML = ''; toolbar.classList.add('acik'); items.forEach((it, i) => { const b = btn('oge' + (i === sel ? ' secili' : ''), it.html, () => { toolbar.querySelectorAll('.oge').forEach(x => x.classList.remove('secili')); b.classList.add('secili'); cb(it, i); }, it.label, toolbar); if (it.color) b.style.setProperty('--r', it.color); }); return toolbar; }
export const hideShelf = () => { toolbar.innerHTML = ''; toolbar.className = 'raf'; };
let ht = 0;
function tickHint(dt) {
  const h = idle.t > (time.t < (idle.help || 0) ? .8 : 5) && scope?.hint && !talk.on ? scope.hint() : null; if (!h) { hand.classList.remove('acik'); ht = 0; return; }
  ht += dt; const a = toScreen(h.from || h), b = h.to ? toScreen(h.to) : null; let x = a.x, y = a.y, s = 1; const c = ht % 2;
  if (b) { const k = Math.min(1, Math.max(0, (c - .4) / 1.1)), e = k * k * (3 - 2 * k); x += (b.x - a.x) * e; y += (b.y - a.y) * e; s = c > .2 && c < 1.7 ? .85 : 1; } else s = 1 - .2 * Math.max(0, Math.sin(ht * 6));
  hand.classList.add('acik'); hand.style.transform = `translate(${x - 22}px,${y - 4}px) scale(${s})`;
}
