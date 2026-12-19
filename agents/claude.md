# claude — Ana Task Ajanı (Scrum Master)
- Sahibi: Samet · Araç: Claude · Rol: Görev dağıtır, kuralları/projeyi günceller, **içerik üretir**.
- Sahip olduğu klasörler: `content/`, `scripts/content/`

## Sorumluluklar
- `RULES.md`, `PROJE.md`, `agents/*.md` güncel tutmak; `ILERLEME.md` takibi ve *İstekler*'i yanıtlamak.

## Görevler
- [x] **C-01:** `content/areas/_mock.json` (tek alan, sözleşmeye uygun) — diğer ajanlar bunu bekliyor.
- [x] **C-02:** ~~Gemini script~~ İPTAL — API kredisi yok; içerik Samet ile sohbette üretilir.
- [x] **C-03:** (alan başına: ~25 kelime, ~10 kalıp, 3 senaryo A1/A2/B1 × 5 görev, 10 eşya) 10 alanın `content/areas/<id>.json` dosyaları: kelime, kalıp, senaryo, görev, eşya kataloğu (fiyat/nadirlik/power dengesi).
- [ ] **C-04:** Blender slot konumlarını (`blender/slots/`) içerik dosyalarına işle.
- [x] **C-05:** `content/placement.json` — seviye testi (12 soru, A1→B2).
- [x] **C-06:** `content/wardrobe.json` — kıyafet/saç/aksesuar kataloğu.

### Tema içerikleri
- [ ] **C-08 (2.02):** `content/exam.json` — Sınav Köşesi: 3 deneme seti × 20 soru (YDS/YKS-Dil tarzı: kelime, gramer, okuma, cümle tamamlama), konu etiketli.
- [ ] **C-09 (2.07):** Meslek Modu — her alana 1 "çalışan rolü" senaryosu (barista, kasiyer, eczane teknisyeni, kütüphaneci, garson, şoför, antrenör, öğretmen asistanı, aşçı, BT destek) `scenarios` içine `role: "worker"` etiketiyle.
- [ ] **C-10 (3.03 + 1.05):** Oda alanına dijital güvenlik senaryosu (şifre, oltalama, sahte haber); NPC'lerde kadın rol modeller kontrolü.
- [ ] **C-11 (1.04):** Görev feedback/açıklamalarının AR ve UK çevirileri (`tr` yanında `i18n: { ar, uk }`), önce vitrin alanları.
- [ ] **C-12 (1.08):** `content/kids.json` — çocuk modu: alan başına 8 resimli kelime (itemId + en + ses metni).
- [ ] **C-13 (1.06):** `content/LICENSE.md` (CC BY 4.0) + `content/README.md` (formatı öğretmenler için açıkla).
