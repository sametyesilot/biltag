# claude — Ana Task Ajanı (Scrum Master)
- Sahibi: Samet · Araç: Claude · Rol: Görev dağıtır, kuralları/projeyi günceller, **içerik üretir**.
- Sahip olduğu klasörler: `content/`, `scripts/content/`

## Sorumluluklar
- `RULES.md`, `PROJE.md`, `agents/*.md` güncel tutmak; `ILERLEME.md` takibi ve *İstekler*'i yanıtlamak.

## Görevler
- [x] **C-01:** `content/areas/_mock.json` (tek alan, sözleşmeye uygun) — diğer ajanlar bunu bekliyor.
- [x] **C-02:** ~~Gemini script~~ İPTAL — API kredisi yok; içerik Samet ile sohbette üretilir.
- [x] **C-03:** (alan başına: ~25 kelime, ~10 kalıp, 3 senaryo A1/A2/B1 × 5 görev, 10 eşya) 10 alanın `content/areas/<id>.json` dosyaları: kelime, kalıp, senaryo, görev, eşya kataloğu (fiyat/nadirlik/power dengesi).
- [ ] ~~**C-04**~~ → **DEVREDİLDİ: yunusclaude T-15.** (eski tanım) **C-04:** Blender slot konumlarını (`blender/slots/`) içerik dosyalarına işle.
- [x] **C-05:** `content/placement.json` — seviye testi (12 soru, A1→B2).
- [x] **C-06:** `content/wardrobe.json` — kıyafet/saç/aksesuar kataloğu.

- [x] **C-19 (Samet'in isteği):** Uçtan uca test; Firebase, düello ve dolap hatalarının düzeltilmesi (ayrıntı: ILERLEME → DEVİR NOTU).
  > Model: Opus 5.5 — Samet oturumu bu modelle açtı; kural, ağ ve React döngüsü hataları zor hata sınıfında.
  > Devamı (gece): eksik listesi, tek sunucu, yeni oda ekranı. Model: Opus 5.5, aynı oturum.

### Tema içerikleri
- [ ] ~~**C-08**~~ → **DEVREDİLDİ: sametanti T-19.** (eski tanım) **C-08 (2.02):** `content/exam.json` — Sınav Köşesi: 3 deneme seti × 20 soru (YDS/YKS-Dil tarzı: kelime, gramer, okuma, cümle tamamlama), konu etiketli.
- [ ] ~~**C-09**~~ → **ASKIDA** (Meslek Modu: konsepte uymuyor önerisi, Samet kararı bekliyor). (eski tanım) **C-09 (2.07):** Meslek Modu — her alana 1 "çalışan rolü" senaryosu (barista, kasiyer, eczane teknisyeni, kütüphaneci, garson, şoför, antrenör, öğretmen asistanı, aşçı, BT destek) `scenarios` içine `role: "worker"` etiketiyle.
- [ ] ~~**C-10**~~ → **DEVREDİLDİ: sametcodex T-24.** (eski tanım) **C-10 (3.03 + 1.05):** Oda alanına dijital güvenlik senaryosu (şifre, oltalama, sahte haber); NPC'lerde kadın rol modeller kontrolü.
- [ ] ~~**C-11**~~ → **DEVREDİLDİ: yunusanti T-22.** (eski tanım) **C-11 (1.04):** Görev feedback/açıklamalarının AR ve UK çevirileri (`tr` yanında `i18n: { ar, uk }`), önce vitrin alanları.
- [ ] ~~**C-12**~~ → **DEVREDİLDİ: sametanti T-21 (ASKIDA).** (eski tanım) **C-12 (1.08):** `content/kids.json` — çocuk modu: alan başına 8 resimli kelime (itemId + en + ses metni).
- [ ] ~~**C-13**~~ → **DEVREDİLDİ: sametanti T-20.** (eski tanım) **C-13 (1.06):** `content/LICENSE.md` (CC BY 4.0) + `content/README.md` (formatı öğretmenler için açıkla).
- [ ] ~~**C-14**~~ → **DEVREDİLDİ: yunusclaude T-16.** (eski tanım) **C-14 (doğrulama):** `scripts/content/validate.py`'a ekle: her `itemId` için `public/models/items/<alan>/<id>.glb` + `public/models/thumbs/<alan>/<id>.png` var mı, slot `accepts` ↔ `blender/slots/*.json` uyumlu mu, `exam.json`/`kids.json` şeması. Hata = çıkış kodu 1.

### Sprint 2 sırası (2026-12-19)
**C-04 → C-08 → C-12 → C-13 → C-09 → C-10 → C-11 → C-14**
- C-04 en başta: yunusclaude T-09 render'ları ve sametanti yerleştirme doğruluğu buna bağlı (İstekler'deki `accepts` düzeltme listeleri + `blender/slots/*.json` konumları).
- C-08 (exam.json) ve C-12 (kids.json): sametanti T-11 ve Çocuk Modu bekliyor.
- C-11: yunusanti T-12 `tr.json`/`en.json` bırakınca AR/UK arayüz çevirisi + görev feedback çevirileri (vitrin alanları önce).

### Düello içerikleri (PROJE.md → *Meydan Okuma*) — Sprint 4
> Sıra: **C-15 şema → C-16 vitrin 3 alan → C-17 kalan 7 alan → C-18 davet/rol kalıpları**. sametcodex T-18 (tipler) ile aynı anda başla; şemayı PROJE.md'deki `DuelDef`'ten ayırma.
- [ ] ~~**C-15**~~ → **DEVREDİLDİ: yunuscodex T-14.** (eski tanım) **C-15:** `content/duels/_schema.md` + `scripts/content/validate.py`'a düello doğrulaması: `rounds ≥ 12`, her turda 4 seçenek, tam olarak 1 adet `quality: 3`, en az 1 adet `quality: 0`, seviye dağılımı A1/A2/B1/B2 dengeli (≥ 3'er tur), `phraseId` varsa alanda var, `roleCards ≥ 3`, `targetPhrases` alanın `phrases`'inden, davet/kabul/ret kalıpları ≥ 4'er.
- [ ] ~~**C-16**~~ → **DEVREDİLDİ: yunuscodex T-15.** (eski tanım) **C-16 (vitrin: cafe, kitchen, pizzeria):** `content/duels/<areaId>.json`. Tema örnekleri — cafe: günlük small talk, sipariş, buluşma; kitchen: malzeme/tarif/pişirme fiilleri ("How long do I boil it?"); pizzeria: sipariş, şikâyet, hesap. Yanlış seçenekler "gülünç" değil **inandırıcı** olsun (ayırt etmeyi öğretir); `feedback` tek cümle, olumlu ton.
- [ ] ~~**C-17**~~ → **DEVREDİLDİ: sametanti T-22 · sametcodex T-25 · yunusanti T-23.** (eski tanım) **C-17 (kalan 7 alan):** room, transit, school, library, market, gym, pharmacy aynı şema. Oda alanında tur içeriklerinden 3'ü dijital güvenlik (oltalama mesajı) olsun (3.03 ile çakışır).
- [ ] ~~**C-18**~~ → **DEVREDİLDİ: her alan sahibi kendi dosyasında.** (eski tanım) **C-18:** `inviteLines`/`acceptLines`/`declineLines` — davet bir **İngilizce öğretisidir** ("Care to challenge me to a game?", "Maybe next time, I'm in the middle of something."). Rol kartlarında kadın rol modeller (mühendis, doktor, kaptan) ve çeşitli isimler kullan (1.05). Kopyalar: yalnız `en` + `tr`.

### DEVİR (Samet kararı, 2026-12-19)
claude artık **yalnızca Scrum Master**: görev dağıtır, `RULES.md`/`PROJE.md`/`agents/*.md`'yi günceller, *İstekler*'i yanıtlar, devredilen işleri **inceler ve revize ister**. İçerik üretimi aşağıdaki ajanlara devredildi; ilgili `content/` dosyalarının sahibi artık o ajandır (PROJE.md → Klasör Sahipliği).
| Eski görev | Yeni sahip |
|---|---|
| C-04 slot/accepts işleme, C-14 varlık doğrulaması | yunusclaude |
| C-08 exam.json, C-13 lisans/README, C-12 kids.json (askıda), düello: room/school/library | sametanti |
| C-10 dijital güvenlik + kadın rol modeller, düello: transit/market | sametcodex |
| C-11 AR/UK çeviri, düello: gym/pharmacy | yunusanti |
| C-15 düello şema+doğrulama, düello: cafe/kitchen/pizzeria | yunuscodex |
| C-09 Meslek Modu | ASKIDA |
