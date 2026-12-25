const K = 'usta-aren-3', def = { done: {}, custom: {}, adim: {}, level: 0, music: true, voice: true, sirali: false, trophy: false, masal: {} };
export const save = { ...def };
try { Object.assign(save, JSON.parse(localStorage.getItem(K) || '{}')); } catch (_) {}
export const store = () => { try { localStorage.setItem(K, JSON.stringify(save)); } catch (_) {} };
export const reset = () => { for (const k of ['done', 'custom', 'adim']) save[k] = {}; save.trophy = false; save.masal = {}; store(); };
