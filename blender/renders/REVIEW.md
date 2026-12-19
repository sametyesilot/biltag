# T-09 render değerlendirmesi (yunusclaude, 2026-12-19)

Işık: oyundakiyle aynı HDRI + yön ışığı, Eevee, 1024 px. Komut: `blender -b --factory-startup --python blender/render_check.py -- <alan> [--items [id]]`.
Sütunlar: **Ö**lçü/oran · **K**enar (bevel) · **P**BR doku · **Y**üzey kusuru · **I**şık/gölge · **S**ahne doluluğu · s**L**ota oturma (blender/slots konumlarıyla). Puanlar kendi değerlendirmemdir.

| Alan | Ö | K | P | Y | I | S | L | Genel | Not |
|---|---|---|---|---|---|---|---|---|---|
| room | 8 | 8 | 8 | 7 | 8 | 7 | 8 | 8 | sol duvar sade |
| pizzeria | 8 | 8 | 9 | 8 | 8 | 8 | 8 | 8 | gerçek tuğla, terakota saksı |
| library | 8 | 8 | 9 | 8 | 8 | 9 | 8 | 8.5 | raflar kitap dolu, taranmış koltuk/avize |
| kitchen | 8 | 8 | 8 | 7 | 7 | 7 | 8 | 7.5 | dawn HDRI'si beyaz duvarı pembeleştiriyor |
| cafe | 8 | 8 | 8 | 7 | 8 | 8 | 8 | 8 | |
| school | 8 | 8 | 7 | 7 | 8 | 7 | 8 | 7.5 | |
| transit | 7 | 8 | 8 | 7 | 7 | 7 | 7 | 7 | ilk tur 6: büfenin yan yüzü düzdü; afiş + çıta eklendi |
| market | 8 | 8 | 7 | 7 | 8 | 8 | 8 | 7.5 | ilk tur 6: raflar boştu; konserve/kutu/kavanoz eklendi |
| gym | 8 | 8 | 7 | 7 | 8 | 8 | 8 | 7.5 | |
| pharmacy | 8 | 8 | 7 | 7 | 7 | 7 | 8 | 7 | gece HDRI'si koyu |

Önce/sonra: `{room,pizzeria,library}_{1p,3p}_before.png` ↔ `{...}_{1p,3p}.png`.

Eşyalar: 12 eşyanın render'ına tek tek, kalanına yalnız thumbnail tablosunda bakıldı (`public/models/thumbs`); eşya başına puan verilmedi.
Düzeltilenler: siyah çıkan meyve/kek/kruvasan (UV katmanı), ters ve opak çerçeve, dev muz, koyu yapraklar.
T-11: coffee-mug, plain-plate ve frozen-peas yeniden modellendi.

Uygulama içi kontrol: 10 alan ve mentor `AreaScene` içinde 3P açıldı, model yükleme hatası yok.

# T-32 yerleşim değerlendirmesi (yunusclaude, 2026-12-19)

Her eşya, kabul eden her slotta 3P ve 1P render'landı: 368 yerleşim, `placement/`. Puan alanın yerleşim geneli içindir (kendi değerlendirmem); 7 altı kalan yok.

| Alan | Yerleşim | Puan | Not |
|---|---|---|---|
| room | 34 | 8 | duvar ve tavan slotları sabit 1P bakışının dışında |
| kitchen | 34 | 8 | `wall-hooks` eşyaları rafın üstüne oturuyor |
| transit | 26 | 7.5 | ilk tur 6: direk "42" ve "BUS" yazısının önündeydi, cam eşyaları solduruyordu; düzeltildi |
| school | 31 | 8 | yakın 3P'de tahtanın üstünü tavan kirişi kapatıyor |
| library | 32 | 8 | vitray raf ile pencere arasına tam sığıyor |
| cafe | 39 | 7.5 | `window-sill` üstünde büyük saksı denizlikten biraz taşıyor |
| pizzeria | 36 | 8 | |
| market | 46 | 7.5 | fırın rafı ve meyve standı raf derinliğini dolduruyor |
| gym | 55 | 8 | yan duvar eşyaları yalnız 3P'de görünür |
| pharmacy | 35 | 7.5 | gece HDRI'si koyu |

Uygulamada: yerel modda 10 alanda 223 eşyanın tamamı mağazadan alınıp yerleştirildi, eksik model ya da küçük resim yok (404 yalnız favicon).
