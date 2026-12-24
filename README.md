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
| **2. ada** | | | |
| Fıstık (araba) | benzin, büyük-küçük, boya | trafik ışıkları | boş-dolu, büyüklük, trafik kuralı |
| Kanca (çekici) | alet bulma, boy sıralama, çıkartma | arabaları garaja çekme | alet adları, sıralama, renk |
| Fön (saç kurutma makinesi) | sıcak-soğuk, eş bulma, süsle | ıslak dostları kurutma | zıtlık, hafıza |
| Pırpır (uçak) | yapboz, renkli balonlar, boya | uçup yıldız toplama | parça-bütün, renk, yukarı-aşağı |
| Bip (oyuncak robot) | kol çevirme, ses-ışık sırası, çıkartma | oklarla yürütme | sıra hatırlama, yön, ilk kodlama |
| **3. ada** | | | |
| Kükrer (canavar kamyon) | yol çizme, sayma, süsle | kulelere zıplama | çizgi izleme, sayı, çok-az |
| Çufçuf (tren) | sayıyla kömür, duygular, boya | yolcu bindirme | sayı kadar verme, duygular |
| Toprak (traktör) | saklambaç, gölge eşleme, çıkartma | ekme, sulama, toplama | hayvanlar, biçim, büyüme |
| Tombik (çöp kamyonu) | farklı olan, yarım resimler, boya | geri dönüşüm | ayırt etme, bütünleme, çevre |
| Işık (roket) | buğulu cam, harfler, süsle | geri sayım, gezegenler | harf, geriye sayma, sıralama |

## Masal dünyası
Açılışta çocuk iki dünyadan birini seçer: **tamirhane** ya da **masal dünyası**. Masal dünyasında Aren ve oyuncak kedisi Kediba, sihirli kitaptaki masallarda dolaşır. Dokunulan yere yürünür, uçurumda tek dokunuşla karşıya zıplanır; düşme, süre ve kaybetme yoktur.

| Masal | Öğrettiği |
|---|---|
| Üç Ayıcık Ormanı | büyük, orta, küçük; nazik davranma |
| Sihirli Fasulye | büyüme sırası, bire bir sayma, yukarı-aşağı |
| Denizaltı Ülkesi | desen eşleştirme, yardımlaşma |
| Karlar Ülkesi | havaya göre giyinme, yüzün parçaları |
| Küçük Ejderha | duyguları tanıma, derin nefesle sakinleşme, nezaket |
| Dinozor Vadisi | yüksek-alçak, uzun-kısa, anne-yavru |

## Çalıştırma
`index.html` tarayıcıda açılır; ek kurulum gerekmez. Ayarlar (zorluk, ses, kilitler, sıfırlama) için sağ üstteki çarka 1,5 saniye basılı tutun.

## Geliştirme
```
npm install
npm run build                    # src/ -> oyun.js ve sw.js
pip install edge-tts && python3 tools/seslendir.py   # src/lines.js ve src/masal/soz_*.js -> voices/
```
Kaynaklar `src/` içindedir: `core` (çizim, kamera, dokunma), `physics`, `models`, `models2`, `audio`, `games`, `games2`, `games3` (tamir oyunları), `finals`, `finals2` (bölüm sonları), `main` (akış). Masal dünyası `src/masal/` içindedir: `motor` (platform oyunu), `oyuncu` (Aren ve Kediba), `dekor`, `index` (dünya seçimi, kitap), `d_*` (masallar), `soz_*` (sözleri). `oyun.js` ve `sw.js` üretilir, elle düzenlenmez.

Kullanılanlar: three.js (MIT), cannon-es (MIT), Baloo 2 yazı tipi (OFL), Edge TTS "Emel" sesi.
