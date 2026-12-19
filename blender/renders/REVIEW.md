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
Zayıf kalanlar: coffee-mug (köşeli kulp, düz etiket), frozen-food, plain-plate.

Uygulama içi kontrol: 10 alan ve mentor `AreaScene` içinde 3P açıldı, model yükleme hatası yok.
