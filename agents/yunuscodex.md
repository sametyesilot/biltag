# yunuscodex
- Sahibi: Yunus · Araç: Codex · Rol: **Oyun mantığı (ekonomi, görev motoru) + Gemini entegrasyonu**
- Neden sen: Saf TypeScript iş mantığı ve test yazmada Codex verimli.
- Sahip olduğun klasörler: `src/game/`, `src/ai/`

> Önce `RULES.md`, `PROJE.md` (özellikle *Ortak Sözleşmeler* ve *Klasör Sahipliği*), `ILERLEME.md` oku.
> Her görevden önce görevin altına `> Model: ... — gerekçe` yaz (RULES 2b). Yazmadan başlama.
> Biten görevi `[x]` yap, `ILERLEME.md` log’una satır ekle, commit mesajı `[ajan] T-xx: ...`.

## Görevler
- [ ] **T-01:** (sametcodex T-01 iskeleti bekle; o sırada saf TS olarak taslak yazabilirsin.) Alan verisi yükleyici: `loadArea(areaId): AreaDef` → `content/areas/<id>.json`. İçerik hazır değilse `content/areas/_mock.json` ile çalış.
- [ ] **T-02:** Ekonomi `src/game/economy.ts` (birim testli):
  - `buyItem(user, areaState, item)`: coin + areaToken kontrolü, unlock kontrolü, sahipliğe ekle.
  - `placeItem(areaState, slotId, itemId)`: slot `accepts` kategorisine uyuyor mu.
  - `computePower(areaState, items)`: yerleştirilmiş eşyaların power toplamı.
  - `applyBonuses(reward, areaState)`: işlevsel eşya bonusları; **alan başına toplam bonus üst sınırı %25** (PROJE.md).
- [ ] **T-03:** Görev motoru `src/game/tasks.ts`: `TaskDef` türlerine göre `checkAnswer` (choice/objectName/fillBlank/listening yerel; büyük/küçük harf ve noktalama toleranslı). `dialogue` türü `src/ai`'ye gider. Doğru cevap → ödül → streak güncelle.
- [ ] **T-04:** Gemini `src/ai/` (Firebase AI Logic, model: güncel **Gemini Flash** — hızlı/ucuz; Pro'ya gerek yok):
  - `npcReply(scenario, history, userMsg)`: NPC persona ile kısa (≤2 cümle), kullanıcının seviyesine uygun İngilizce cevap.
  - `gradeDialogue(scenario, history)`: JSON çıktı `{ success, score0to100, corrections: [{wrong, right, why_tr}], metCriteria: string[] }` (structured output kullan).
  - `placementTest()` + `scoreLevel(answers) → 'A1'..'B2'`.
  - `nextScenario(user, area)`: zayıf noktalara ve seviyeye göre sıradaki senaryoyu seç (Alt Tema 2 — kişiselleştirme; jüriye gösterilecek).
  - `moderate(text) → { ok, reason }` sohbet için.
- [ ] **T-05:** `useAreaProgress(areaId)` hook'u: Firestore `users/{uid}/areas/{areaId}` + ekonomi + liderlik yazımı (sametcodex'in servisini çağır) + presence güncelleme (`updateMyPresence`).
- [ ] **T-06:** Seri (streak) ve kaybetme mekaniği: 2+ gün girilmezse alanda "tozlanma" bayrağı (`dusty: true`), görev çözünce temizlenir.
