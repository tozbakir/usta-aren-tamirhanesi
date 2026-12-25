// Ses: Web Audio efektleri, yumuşak müzik ve kayıtlı Türkçe seslendirme
import { LINES } from './lines.js';
import { save } from './save.js';
let ctx, master, music, noiseBuf; const bufs = new Map(); let cur = null, token = 0;
export const talk = { on: false, id: null, onChange: null };
export function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A();
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination); master = ctx.createGain(); master.gain.value = .55; master.connect(comp); music = ctx.createGain(); music.gain.value = .0; music.connect(comp);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.onstatechange = () => { if (ctx.state === 'interrupted') setTimeout(uyan, 400); }; setInterval(song, 120); preload();
  }
  uyan();
}
// iOS arama, Siri ya da sekme gizlenince sesi 'interrupted' yapar: sayfa görünürken yeniden başlat
const uyan = () => { if (ctx && !document.hidden && ctx.state !== 'running') ctx.resume().catch(() => {}); };
addEventListener('pointerdown', unlock, true); addEventListener('pointerup', unlock, true);
document.addEventListener('visibilitychange', () => { document.hidden ? ctx?.suspend().catch(() => {}) : uyan(); });
addEventListener('pageshow', uyan); addEventListener('focus', uyan);

// Bellek sınırlı: son 160 ses sıkıştırılmış (~4 MB), son 20 ses açılmış durur. Hepsinin cihazdaki yeri servis işçisinin önbelleği (sw.js).
const raw = new Map();
const tut = (m, id, n, yap) => { const p = m.get(id) || yap(); m.delete(id); m.set(id, p); if (m.size > n) m.delete(m.keys().next().value); return p; };
const bytes = id => tut(raw, id, 160, () => fetch(`voices/${id}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { raw.delete(id); return null; }));
const load = id => tut(bufs, id, 20, () => bytes(id).then(b => { if (!b) throw 0; return new Promise((ok, no) => ctx.decodeAudioData(b.slice(0), ok, no)); }).catch(() => { bufs.delete(id); return null; }));
// Kısa ve sık sözler (sayı, renk, övgü) baştan, masal sesleri o masala girince belleğe alınır; sonra eksikler cihaza iner
const ilk = Object.keys(LINES); export async function hazirla(l) { for (let i = 0; i < l.length; i += 3) await Promise.all(l.slice(i, i + 3).map(bytes)); try { navigator.serviceWorker?.controller?.postMessage('sesler'); } catch (_) {} }
const preload = () => hazirla([...ilk, 'secim', 'secim_usta', 'secim_masal'].sort((a, b) => (LINES[a] || '').length - (LINES[b] || '').length).slice(0, 90));
const setTalk = (on, id = null) => { talk.on = on; talk.id = id; talk.onChange?.(on, id); if (ctx) music.gain.setTargetAtTime(save.music ? (on ? .07 : .17) : 0, ctx.currentTime, .15); };
export function hush() { token++; if (cur) { try { cur.stop ? cur.stop() : cur.pause(); } catch (_) {} cur = null; } setTalk(false); }
export function say(...ids) {
  hush(); const my = token, hazir = save.voice && ctx && !window.__fast; if (hazir) ids.slice(1).forEach(bytes);
  return (async () => { for (const [i, id] of ids.entries()) { if (my !== token) return; const p = one(id, my); if (hazir && ids[i + 1]) load(ids[i + 1]); await p; } if (my === token) setTalk(false); })();
}
async function one(id, my) {
  const est = 500 + (LINES[id] || '').length * 65; setTalk(true, id); if (window.__fast) { (window.__said ||= []).push(id); return new Promise(r => setTimeout(r, 5)); }
  if (!save.voice || !ctx) return new Promise(r => setTimeout(r, Math.min(est, 2200)));
  const b = await Promise.race([load(id), new Promise(r => setTimeout(r, 2500))]); if (my !== token) return; cur?.pause?.();
  return new Promise(res => {
    // Her durumda biter: ses hiç başlamasa da oyun takılmaz
    let left = (b ? b.duration * 1000 : est) + 700, t; const tick = () => { if (!document.hidden) left -= 250; if (left <= 0) res(); else t = setTimeout(tick, 250); }; t = setTimeout(tick, 250); const done = () => { clearTimeout(t); res(); };
    if (b) { const s = cur = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 1.25; s.buffer = b; s.connect(g).connect(ctx.destination); s.onended = done; s.start(); }
    else { const a = cur = new Audio(`voices/${id}.mp3`); a.onended = done; a.play().catch(done); }
  });
}

function tone(f, d = .15, o = {}) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + (o.at || 0), s = ctx.createOscillator(), g = ctx.createGain();
  s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
  const v = o.v ?? .3; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.a || .008)); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(g).connect(o.out || master); s.onended = () => g.disconnect(); s.start(t); s.stop(t + d + .02);
}
function noise(d = .2, f = 1500, o = {}) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + (o.at || 0), s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true;
  q.type = o.type || 'bandpass'; q.Q.value = o.q || 1; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.v ?? .3, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q).connect(g).connect(master); s.onended = () => g.disconnect(); s.start(t, Math.random() * .5); s.stop(t + d + .02);
}
const last = {}; const lim = (k, ms, f) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return; last[k] = n; f(); };
export const sfx = {
  tap: () => tone(520, .09, { to: 780, v: .22 }), pick: () => tone(420, .12, { to: 640, v: .22, type: 'triangle' }), drop: () => { tone(200, .12, { to: 110, v: .4 }); tone(880, .18, { at: .04, v: .16 }); },
  good: () => [659, 880, 1175].forEach((f, i) => tone(f, .3, { at: i * .07, v: .2, type: 'triangle' })), nope: () => { tone(300, .16, { to: 240, v: .2, type: 'triangle' }); tone(240, .2, { at: .13, to: 190, v: .2, type: 'triangle' }); },
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .4, { at: i * .1, v: .22, type: 'triangle' })), star: i => tone(784 * Math.pow(1.122, i || 0), .5, { v: .25, type: 'triangle' }),
  scrub: () => lim('s', 95, () => noise(.11, 2200 + Math.random() * 1600, { v: .13 })), water: () => lim('w', 110, () => noise(.2, 1100, { v: .14, to: 700 })), spray: () => lim('p', 90, () => noise(.14, 5200, { v: .09, type: 'highpass' })),
  drill: () => { tone(110, .55, { to: 210, type: 'sawtooth', v: .1 }); tone(330, .55, { to: 620, type: 'square', v: .035 }); noise(.5, 3000, { v: .05 }); }, pump: k => { noise(.24, 700, { to: 2200, v: .25 }); tone(150 + k * 90, .22, { to: 210 + k * 140, v: .25 }); },
  mirr: () => lim('mr', 260, () => { for (let i = 0; i < 5; i++) tone(62 + (i % 2) * 9, .06, { at: i * .05, v: .22, type: 'sawtooth' }); }),
  clank: () => { [1240, 1870, 2650].forEach(f => tone(f, .16, { v: .07 })); tone(170, .1, { v: .3 }); }, turn: () => { tone(620, .06, { v: .15, type: 'triangle' }); tone(930, .08, { at: .05, v: .13, type: 'triangle' }); }, zap: () => { noise(.12, 4500, { v: .14 }); tone(900, .16, { to: 1800, v: .1, type: 'square' }); },
  splash: () => { noise(.4, 900, { to: 400, v: .3 }); tone(320, .15, { to: 700, v: .2 }); tone(420, .15, { at: .1, to: 900, v: .16 }); }, jump: () => tone(240, .3, { to: 760, v: .22, type: 'triangle' }), land: () => { tone(120, .16, { to: 60, v: .45 }); noise(.1, 500, { v: .15 }); }, crash: () => { noise(.3, 900, { v: .3, to: 300 }); tone(220, .16, { to: 90, v: .3 }); },
  horn: () => { for (const f of [392, 494]) { tone(f, .16, { type: 'square', v: .09 }); tone(f, .36, { at: .22, type: 'square', v: .09 }); } }, engine: () => lim('e', 170, () => tone(72, .2, { type: 'sawtooth', to: 80, v: .05 })), rock: () => { tone(90, .22, { to: 50, v: .5 }); noise(.2, 420, { v: .3 }); }, meow: () => { tone(620, .22, { to: 880, v: .16, type: 'triangle' }); tone(880, .35, { at: .2, to: 520, v: .16, type: 'triangle' }); }, whoosh: () => noise(.4, 500, { to: 2400, v: .14 }), drum: () => lim('d', 230, () => { noise(.22, 380, { v: .12 }); tone(88, .2, { v: .14 }); })
};
// Yumuşak, tekrar eden ksilofon müziği
const USTA = [[48, 64, 67, 72], [45, 60, 64, 69], [41, 57, 60, 65], [43, 59, 62, 67]], USTA_M = [76, 0, 79, 0, 81, 79, 76, 0, 72, 0, 76, 0, 74, 0, 0, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0];
// Masal: üç vuruşlu, yavaş müzik kutusu
const MASAL = [[53, 65, 69, 72], [50, 62, 65, 69], [46, 58, 62, 65], [48, 60, 64, 67]], MASAL_M = [81, 0, 84, 0, 81, 0, 77, 0, 0, 79, 81, 0, 74, 0, 77, 0, 82, 0, 81, 0, 79, 0, 76, 0, 77, 0, 0, 0, 0, 0, 0, 0]; let CH = USTA, ME = USTA_M, vur = .235;
export function ezgi(k) { const m = k === 'masal'; if (m === (CH === MASAL)) return; CH = m ? MASAL : USTA; ME = m ? MASAL_M : USTA_M; vur = m ? .3 : .235; si = 0; }
let nt = 0, si = 0;
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function song() {
  if (!ctx || ctx.state !== 'running' || !save.music) { if (ctx) { nt = 0; music.gain.value = 0; } return; }
  if (nt < ctx.currentTime) { nt = ctx.currentTime + .05; if (!talk.on) music.gain.setTargetAtTime(.17, ctx.currentTime, .3); }
  while (nt < ctx.currentTime + .4) {
    const at = nt - ctx.currentTime, c = CH[(si >> 3) % 4], b = si % 8; if (b % 4 === 0) tone(hz(c[0]), .5, { at, type: 'triangle', v: .5, out: music }); if (b % 2) tone(hz(c[1 + (b >> 1) % 3]), .22, { at, v: .2, out: music });
    const m = ME[si % 32]; if (m && (si >> 5) % 3 !== 2) { tone(hz(m), .4, { at, v: .32, out: music }); tone(hz(m) * 4, .08, { at, v: .05, out: music }); } nt += vur; si++;
  }
}
