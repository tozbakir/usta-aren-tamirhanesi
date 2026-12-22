# Usta Aren - Çılgın Tamirhane

3-7 yaş için, tabletten oynanan, okuma gerektirmeyen eğitici 3B tamir oyunu.

| Bölüm | Tamir adımları | Final | Öğrettiği |
|---|---|---|---|
| Tonton Kamyon | yıka, pompala, vidala, renk karıştır, boya | elma toplama | 1-10 sayma, kırmızı + sarı |
| Kepçik | şekiller, dişliler, sıralı vidalar, boya | kaya yükleme | şekil, büyüklük, 3 + 2 |
| İtfaiye Alev | yıka, borular, vidala, boya | yangın söndürme | neden-sonuç, planlama |
| Gürgür | pompala, kablolar, örüntü, renk, boya, süsle | balonlu sürüş | renk, örüntü, sayı sırası |
| Köpük | dişliler, kablolar, sıralı vidalar, boya | çamaşır ayırma | sınıflandırma |
| Şıkır | borular, şekiller, renk karıştır, boya | bulaşık dizme | eşleştirme |

## Çalıştırma
`index.html` tarayıcıda açılır; ek kurulum gerekmez. Ayarlar (zorluk, ses, kilitler, sıfırlama) için sağ üstteki çarka 1,5 saniye basılı tutun.

## Geliştirme
```
npm install
npm run build                    # src/ -> oyun.js ve sw.js
pip install edge-tts && python3 tools/seslendir.py   # src/lines.js -> voices/
```
Kaynaklar `src/` içindedir: `core` (çizim, kamera, dokunma), `physics`, `models`, `audio`, `games` (tamir oyunları), `finals` (bölüm sonları), `main` (akış). `oyun.js` ve `sw.js` üretilir, elle düzenlenmez.

Kullanılanlar: three.js (MIT), cannon-es (MIT), Baloo 2 yazı tipi (OFL), Edge TTS "Emel" sesi.
