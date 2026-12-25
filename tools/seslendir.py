#!/usr/bin/env python3
"""src/lines.js ve src/masal/soz_*.js içindeki metinleri voices/ klasörüne seslendirir (Edge TTS, Emel; anahtar gerekmez).
Kurulum: pip install edge-tts   Kullanım: python3 tools/seslendir.py
Yalnızca yeni ya da değişen cümleler üretilir."""
import asyncio, hashlib, json, os, re, pathlib
import edge_tts
root = pathlib.Path(__file__).resolve().parent.parent; out = root / 'voices'; out.mkdir(exist_ok=True)
lines = {}
for f in [root / 'src/lines.js', *sorted((root / 'src/masal').glob('soz_*.js'))]: lines.update(re.findall(r"(\w+): '([^']+)'", f.read_text('utf8')))
mf = out / 'liste.json'; old = json.loads(mf.read_text()) if mf.exists() else {}
VOICE, RATE, PITCH = 'tr-TR-EmelNeural', '-4%', '+12Hz'
h = lambda t: hashlib.sha1(f'{VOICE}{RATE}{PITCH}{t}'.encode()).hexdigest()[:10]
async def one(sem, k, t):
    async with sem:
        for i in range(4):
            try:
                await edge_tts.Communicate(t, VOICE, rate=RATE, pitch=PITCH, proxy=os.environ.get('HTTPS_PROXY')).save(str(out / f'{k}.mp3')); old[k] = h(t); return
            except Exception as e:
                err = e; await asyncio.sleep(1 + i)
        print('HATA', k, err)
async def main():
    sem = asyncio.Semaphore(6); todo = [(k, t) for k, t in lines.items() if old.get(k) != h(t) or not (out / f'{k}.mp3').exists()]
    await asyncio.gather(*[one(sem, k, t) for k, t in todo]); mf.write_text(json.dumps({k: old[k] for k in lines if k in old}, indent=0)); print(len(todo), 'cümle işlendi, toplam', len(lines))
asyncio.run(main())
