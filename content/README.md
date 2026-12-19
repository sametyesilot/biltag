# BilTAG İçerik Kataloğu — Öğretmen ve Katkıcı Rehberi

BilTAG’ın tüm İngilizce öğrenme içerikleri bu klasörde JSON formatında tutulur ve **CC BY 4.0** ([LICENSE.md](./LICENSE.md)) lisansı altındadır. Öğretmenler ve içerik geliştiriciler mevcut alanları düzenleyebilir, yeni senaryolar ekleyebilir veya içerikleri dışa aktarabilir.

---

## 1. Klasör ve Dosya Yapısı

- `content/areas/<alanId>.json`: 10 yaşam alanının (`room`, `kitchen`, `transit`, `school`, `library`, `cafe`, `pizzeria`, `market`, `gym`, `pharmacy`) eşya, kelime, kalıp ve senaryo tanımları.
- `content/duels/<alanId>.json`: Meydan Okuma (düello) turları, rol kartları ve davet/kabul/ret kalıpları.
- `content/exam.json`: Kütüphane Sınav Köşesi için konu etiketli YDS / YKS-Dil deneme soruları (`1 set × 12 soru`).
  - `title` / `description`: Deneme seti başlığı ve özeti.
  - `questions[]`: `id`, `topic` (`Tense`, `Vocabulary`, `Preposition`, `Phrasal Verb`, `Conjunction`, `Sentence Completion`, `Relative Clause`, `Modal`, `Reading`), `level` (`A1`–`B2`), `question`, `options[]` (4 seçenek), `answer` (0-tabanlı doğru indeks), `explanation` (1 cümle Türkçe açıklama).
- `content/placement.json`: Girişteki seviye belirleme testi soruları (`A1`–`C2`).
- `content/wardrobe.json`: Avatar kıyafet ve aksesuar kataloğu.
- `content/LICENSE.md`: CC BY 4.0 açık lisans ve atıf metni.

---

## 2. Temel Veri Yapıları

### `AreaDef` (`content/areas/<alanId>.json`)
| Alan | Açıklama |
| :--- | :--- |
| `id` | Sabit alan kimliği (`room`, `kitchen`, `transit`, `school`, `library`, `cafe`, `pizzeria`, `market`, `gym`, `pharmacy`). |
| `name` / `nameEn` | Türkçe ve İngilizce alan adı. |
| `timeOfDay` | Sahne aydınlatma zamanı (ör. `morning`, `noon`, `evening`). |
| `tokenName` | Alana özel jeton adı (ör. `"Pizza Dilimi"`). |
| `baseModel` | Boş alan 3D modeli yolu (`/models/areas/<id>/base.glb`). |
| `slots[]` | Eşya yerleştirme noktaları (`id`, `position: [x, y, z]`, `rotation?`, `accepts[]`, `replaces?`). |
| `items[]` | Alanda satın alınabilen 20–24 adet `ItemDef` nesnesi. |
| `vocabulary[]` | En az 20 kelime (`en`, `tr`, `example`, opsiyonel `itemId`). |
| `phrases[]` | En az 8 günlük kalıp (`en`, `tr`, `context`). |
| `scenarios[]` | Tam 3 adet `ScenarioDef` (ör. `A1`, `A2`, `B1`/`B2`). |

### `ItemDef` (Alan Eşyası)
- `id`, `areaId`, `nameEn`, `nameTr`, `category` (en az bir `slot.accepts` ile eşleşmeli).
- `model`: `/models/items/<areaId>/<id>.glb`.
- `rarity`: `common` | `rare` | `epic` | `legendary` (her alanda tam **2** adet `legendary` bulunmalı ve `unlock` içermelidir).
- `price`: `{ coin, areaToken }`, `power`: Güç Skoru katkısı.
- `variantOf?` / `tier?`: Yükseltme zinciri desteği (`1`–`4`).
- `effect?`: `{ type: 'tokenBoost' | 'extraTime' | 'dailyHint' | 'streakShield', value }` (alan başına en fazla 3 eşyada).

### `ScenarioDef` ve `TaskDef`
Her senaryoda `id`, `areaId`, `level` (`A1`–`B2`), `title`, `npc` (`{ role, name, persona }`), `goal` ve `tasks[]` bulunur. Her senaryoda en az bir `dialogue` görevi olmalıdır.

Desteklenen 5 görev türü:
1. `dialogue`: `prompt`, `successCriteria`, `reward`, `script[]` (her adımda tam 1 `correct: true` seçeneği, en az 3 adım).
2. `choice`: `question`, `options[]`, `answer` (0-tabanlı indeks), `explanation`, `reward`.
3. `objectName`: `itemId` (`items[]` içinde tanımlı), `answer[]` (kabul edilen İngilizce yanıtlar), `reward`.
4. `listening`: `audioText`, `question`, `options[]`, `answer`, `reward`.
5. `fillBlank`: `sentence` (`___` boşluk işaretini içermelidir), `answer[]`, `reward`.

---

## 3. Yeni Alan veya Senaryo Nasıl Eklenir?

1. **Senaryo veya Kelime Ekleme:** İlgili `content/areas/<alanId>.json` dosyasını açın, `vocabulary[]` veya `scenarios[]` dizisine yeni öğeyi ekleyin. `dialogue` adımında tam 1 doğru cevap (`correct: true`) ve `fillBlank` cümlesinde `___` olmasına dikkat edin.
2. **Eşya Ekleme:** Eşyanın `category` değerinin `slots[]` içindeki `accepts` listelerinden en az birinde yer aldığından ve `model` yolunun `/models/items/<areaId>/<id>.glb` biçiminde olduğundan emin olun.
3. **Doğrulama:** Her düzenlemeden sonra mutlaka doğrulama betiğini çalıştırın.

---

## 4. Doğrulama (`validate.py`)

`scripts/content/validate.py`, tüm alan JSON dosyalarını sözleşmeye göre kontrol eder:

```bash
# Tüm alan dosyalarını doğrula
python3 scripts/content/validate.py

# Tek bir dosyayı doğrula
python3 scripts/content/validate.py content/areas/room.json
```

Betik; eksik alanları, yanlış model yollarını, `slot.accepts` uyumsuzluklarını, `legendary` sayısını (tam 2), `vocabulary` (≥ 20) ve `phrases` (≥ 8) alt sınırlarını, `dialogue` adımlarındaki doğru cevap sayısını ve `fillBlank` boşluk (`___`) kurallarını denetler. Hata yoksa her dosya için `OK` çıktısı verir ve `0` koduyla sonlanır.
