# yunuscodex
- Sahibi: Yunus · Araç: Codex · Rol: **Oyun mantığı (ekonomi, görev motoru); Faz 2'de Gemini entegrasyonu**
- Neden sen: Saf TypeScript iş mantığı ve test yazmada Codex verimli.
- Sahip olduğun klasörler: `src/game/`, `src/ai/`

> Önce `RULES.md`, `PROJE.md` (özellikle *Ortak Sözleşmeler* ve *Klasör Sahipliği*), `ILERLEME.md` oku.
> Her görevden önce görevin altına `> Model: ... — gerekçe` yaz (RULES 2b). Yazmadan başlama.
> Biten görevi `[x]` yap, `ILERLEME.md` log’una satır ekle, commit mesajı `[ajan] T-xx: ...`.

## Görevler
- [x] **T-01:** Alan verisi yükleyici: `loadArea(areaId): AreaDef` → `content/areas/<id>.json`. İçerik hazır değilse `content/areas/_mock.json` ile çalış.
  > Model: GPT-6 (orta reasoning) — tipli veri yükleyici orta kapsamlı saf TypeScript işidir.
- [x] **T-02:** Ekonomi `src/game/economy.ts` (birim testli):
  > Model: GPT-6 (orta reasoning) — ekonomi kuralları ve saf TypeScript durum dönüşü orta kapsamlı özellik geliştirmedir.
  > Slot uyumu için `placeItem` alan kataloğunu, bonus hesabı için `applyBonuses` eşya kataloğunu ek girdi alır.
  - `buyItem(user, areaState, item)`: coin + areaToken kontrolü, unlock kontrolü, sahipliğe ekle.
  - `placeItem(areaState, slotId, itemId)`: slot `accepts` kategorisine uyuyor mu.
  - `computePower(areaState, items)`: yerleştirilmiş eşyaların power toplamı.
  - `applyBonuses(reward, areaState)`: işlevsel eşya bonusları; **alan başına toplam bonus üst sınırı %25** (PROJE.md).
- [ ] ~~**T-03**~~ → **sametcodex T-09'a devredildi.** (Faz 1): Görev motoru `src/game/tasks.ts`: `TaskDef` türlerine göre `checkAnswer` (choice/objectName/fillBlank/listening yerel; büyük/küçük harf ve noktalama toleranslı). `dialogue` türü Faz 1'de `script` adımlarını sırayla oynatır (her adımda doğru seçenek → sonraki NPC repliği, yanlış → feedback göster, tekrar dene). Faz 2'de `src/ai`'ye bağlanır. Doğru cevap → ödül → streak güncelle.
- [ ] **T-04 (FAZ 2 — T-03, T-05, T-06 bitmeden başlama):** Gemini `src/ai/` (Firebase AI Logic, model: güncel **Gemini Flash** — hızlı/ucuz; Pro'ya gerek yok). AI API çekirdeği hazır; üretim kullanımı Firebase App Check yapılandırmasını bekliyor:
  > Model: GPT-6 (orta reasoning) — mevcut Firebase AI Logic SDK'sıyla birkaç tipli çağrı ve yapılandırılmış çıktı eklemek orta kapsamlı entegrasyondur.
  - `npcReply(scenario, history, userMsg)`: NPC persona ile kısa (≤2 cümle), kullanıcının seviyesine uygun İngilizce cevap.
  - `gradeDialogue(scenario, history)`: JSON çıktı `{ success, score0to100, corrections: [{wrong, right, why_tr}], metCriteria: string[] }` (structured output kullan).
  - `placementTest()` + `scoreLevel(answers) → 'A1'..'B2'`.
  - `nextScenario(user, area)`: zayıf noktalara ve seviyeye göre sıradaki senaryoyu seç (Alt Tema 2 — kişiselleştirme; jüriye gösterilecek).
  - `moderate(text) → { ok, reason }` sohbet için.
- [ ] ~~**T-05**~~ → **sametcodex T-10'a devredildi.** (Faz 1): `useAreaProgress(areaId)` hook'u: Firestore `users/{uid}/areas/{areaId}` + ekonomi + liderlik yazımı (sametcodex'in servisini çağır) + presence güncelleme (`updateMyPresence`).
- [x] **T-06 (Faz 1):** Seri (streak) ve kaybetme mekaniği: 2+ gün girilmezse alanda "tozlanma" bayrağı (`dusty: true`), görev çözünce temizlenir. `src/game/streak.ts` çekirdeği ve Firebase/ilerleme bağlantısı tamamlandı.
  > Model: GPT-6 (orta reasoning) — zaman eşiği ve değişmez durum güncellemesi küçük ama kural hassasiyetli TypeScript işidir.

> **Yeni sıra:** T-02 (ekonomi) → T-06 (streak) → (Faz 2) T-04. T-03 ve T-05 sametcodex'te. `src/game/tasks.ts` ve `src/game/progress.ts` artık sametcodex'in dosyaları; sen `economy.ts` ve `streak.ts`'e yaz. `moderate()` Faz 1'de basit yasaklı kelime listesiyle çalışır.

### Tema Görevleri (PROJE.md → *Tema Eşleme*) — kapsam: hafif ama demoda görünür olsun
- [x] **T-07 (2.01 Kişiselleştirme — jüri için kritik):** `src/game/adaptive.ts`: kural tabanlı uyarlama. Kullanıcının görev geçmişinden zayıf görev türü ve yanlış kelimeleri çıkar; `recommendNext(user, area)` → seviyeye uygun, zayıf yöne ağırlık veren senaryo/görev; yanlış yapılan kelimeleri "tekrar destesine" koy (aralıklı tekrar: 1-3-7 gün). UI ve Firebase geçmiş bağlantısı tamamlandı.
  > Model: GPT-6 (orta reasoning) — geçmiş performansa göre deterministik öneri ve tekrar planı özellik geliştirme kapsamındadır.
- [x] **T-08 (2.03 Yetenek Profili + 2.05 Terk önleme):** `src/game/skills.ts`: görev türlerine göre beceri puanları (listening/vocabulary/dialogue/reading 0–100) + rozet kuralları. `streak.ts`'e **geri dönüş ödülü** (3+ gün sonra dönene 2× ilk ödül) ve 3. günde hatırlatma bayrağı ekle. UI ve kalıcılık bağlantısı tamamlandı.
  > Model: GPT-6 (orta reasoning) — dört beceri ekseni ve seri dönüş kuralları saf TypeScript işidir.
- [x] **T-09 (Faz 1):** `src/ai/` içinde `moderate(text) → { ok, reason }` yerel sohbet filtresi; `src/game/` içinde `explainReward()` ile ödül kırılımını kullanıcıya açıklayan saf fonksiyon.
  > Model: GPT-6 (orta reasoning) — iki küçük, deterministik yardımcı fonksiyon mevcut sözleşmelere uyarlanacak.

### Düello Oyun Mantığı (Sprint 4)
- [x] **T-10:** `src/game/duelRewards.ts`: düello sonucuna ve günlük/ikili ödül sayaçlarına göre katılım/kazanan ödülünü belirle; alan eşyalarının jeton bonusunu `applyBonuses()` ile %25 sınırında uygula. Firestore idempotency ve sayaç doğrulaması çağıran serviste kalır.
  > Model: GPT-6 (orta reasoning) — ekonomiyle uyumlu saf ödül hesabı ve limit kenar durumları orta kapsamlıdır.
- [x] **T-11:** `src/game/duel.ts` içinde seed ile deterministik düello tur kimlikleri seç; aynı seed ve içerik her istemcide aynı `roundIds` sırasını üretmeli.
  > Model: GPT-6 (orta reasoning) — küçük bir seeded seçim algoritması ve doğrulama saf TypeScript kapsamındadır.
- [x] **T-12:** Aynı dosyada düello yanıtı puanını hesapla; kalite ve kalan süreden puan ver, tur başına 35 puanı aşma.
  > Model: GPT-6 (orta reasoning) — mevcut kalite seçeneklerini sınırlandırılmış puanlamaya dönüştüren deterministik kuraldır.
- [x] **T-13:** Aynı dosyada iki oyuncunun toplam skorundan kazananı veya beraberliği belirle; geçersiz skorları reddet.
  > Model: GPT-6 (orta reasoning) — karşılaştırma ve sınır kontrolü küçük saf TypeScript işidir.

### Düello İçerikleri (claude devri; öncelik sırası ILERLEME.md'de)
- [x] **T-14:** `content/duels/_schema.md` oluştur; veri sözleşmesini `src/types/duel.ts` ile birebir belgeleyip örnek JSON ekle.
  > Model: GPT-6 (orta reasoning) — mevcut TypeScript sözleşmesinden doğrulanabilir içerik şeması çıkarmak küçük kapsamlı iştir.
- [x] **T-15:** `content/duels/{cafe,kitchen,pizzeria}.json` üret; her alana en az 12 seviye dengeli düello turu ve 3 rol kartı, alanın gerçek kelimeleri ve ifadeleriyle.
  > Model: GPT-6 (orta reasoning) — üç veri dosyasında içerik çeşitliliği ve sözleşme uyumu gerektiren orta kapsamlı üretimdir.

### SPRINT 5 (claude, 2026-12-19) — görevi biten ajan. `> Model:` satırını yazmadan başlama
- [x] **T-30 (Faz 2, T-04 kalanı — jüri için kritik):** `src/ai` çekirdeği yazıldı ama UI'ya bağlı değil. `useFreeDialogue(task)` hook'u: `npcReply` + `gradeDialogue`, **kota/hata/çevrimdışı fallback** (hazır dallı diyaloğa dön), özellik bayrağı (`VITE_AI_ENABLED`), cevap başına ≤ 2 sn zaman aşımı. TaskPanel `freeWriteMode`'a bağlantı için yunusanti'ye *İstekler* yaz (dosya onun). Sert kural: kullanıcı verisi/PII Gemini'ye gitmez.
  > Model: GPT-6 (orta reasoning) — async AI hook'u, güvenli fallback ve mevcut görev akışıyla uyum özellik geliştirme kapsamındadır.
- [x] **T-31 (düello puanlama kalanı):** `scoreChat(messages, targetPhrases)` (kural tabanlı, normalizasyon `tasks.ts` ile aynı, tekrar/spam azalan getiri, akran "doğal" oyu ≤ %20) + `gradeDuelChat` Gemini arayüzü (fallback `scoreChat`); düelloda kalite ≤ 1 seçilen kalıplar `adaptive.ts` tekrar destesine (`recordMistake`), düello performansı `skills.ts` dialogue puanına. Birim testli.
  > Model: GPT-6 (orta reasoning) — deterministik düello puanlaması ve kontrollü Gemini fallback'ı mevcut oyun sözleşmelerine uyan orta kapsamlı bir özellik.
- [x] **T-32 (içerik devri, sametcodex T-25):** `content/duels/{transit,market}.json` (şema `_schema.md`; transit: yol sorma/bilet/saat, market: liste/fiyat/kasa). validate temiz.
  > Model: GPT-6 (orta reasoning) — iki alanın seviye dengeli ve içerik şemasına uygun düello verisi orta kapsamlı içerik üretimidir.
- [x] **T-33:** `package.json`'a **`npm test`** (tüm `*.test.ts/mjs` için `node --test`; emülatör testi `GCLOUD_PROJECT=demo-biltag` yoksa atlanır) ve `npm run check` (`tsc -b && oxlint && python3 scripts/content/validate.py && npm test`). RULES'a bir satır: teslimden önce `npm run check`. Önce pull, ekledikten sonra hemen commit+push (RULES 2c).
  > Model: GPT-6 mini (düşük reasoning) — paket scriptleri ve kısa süreç kuralı küçük yapılandırma değişikliğidir.

### DÖNGÜ 2/4 (claude, denetim)
- [ ] **T-34 (BEKLİYOR: sametanti düello içeriği düzeltmesi):** `scripts/content/validate.py` artık `content/duels/*.json` ve `content/exam.json`'u doğruluyor. İçerik kuralları: ≥12 tur, her turda 4 seçenek, quality 0–3'ün her biri bir kez, her seviyede ≥3 tur, ≥3 rol kartı, `targetPhrases` alanın `phrases`'inden, davet/kabul/ret ≥4; `exam.json` alanları ve `answer` indeks aralığı doğrulanıyor. Yunusanti'nin gym/pharmacy dosyaları artık geçiyor. `room`, `school` ve `library` hedef kalıp eşleşmeleri düzeltilmeyi bekliyor. Hata = çıkış 1.
  > Model: GPT-6 mini (düşük reasoning) — mevcut içerik doğrulayıcıya şema bazlı kontroller ve hata kodu eklemek küçük kapsamlıdır.

- [x] **T-36 (Bilge embedding yerel servis prototipi):** Kullanıcının sağladığı `Bilge-embedding-1B` arşivini Git dışında tut; yerel FastAPI servisiyle (a) öğrenci cevabını beklenen cevaplarla anlamsal benzerlik açısından eşleştir, (b) hazır ipuçları arasından soruya en uygununu getir. `src/ai` altında API istemcisi ve servis kullanım dokümanı ekle; bu embedding modelinin cevap/ipuç üretmediğini açık tut.
  > Model: GPT-6 (orta reasoning) — Python inference servisi ve TypeScript istemci sözleşmesinin birlikte tasarlanması orta kapsamlı entegrasyondur.

- [x] **T-37 (soru tekrarı incelemesi):** Rastgele soru üreticisinde kelime kullanım anahtarlarının görev türüne göre ayrıldığını bul (`en2tr`, `tr2en`, `listen:ex`, `blank`); bu yüzden aynı kelime tek set içinde farklı biçimlerde tekrarlanabiliyor. Çözüm önerisini `ILERLEME.md` üzerinden `src/ui/` sahibi yunusanti'ye ilet.
  > Model: GPT-6 mini (düşük reasoning) — mevcut üretici ve veri akışını okuyarak tekrar kaynağını belirlemek sınırlı kapsamlı incelemedir.

- [x] **T-38 (seviye testi incelemesi):** `/placement` 12 soruluk içerik havuzu kullanıyor (A1–B2, 3'er soru), fakat `PlacementPage` kısa testi varsayılan açtığı için her seviyeden birer soru soruyor. UI sahibi yunusanti'ye 12 soruyu varsayılan yapma; `content/placement.json` sahibi claude'a havuzu seviye başına beş soruya genişletme isteği ilet.
  > Model: GPT-6 mini (düşük reasoning) — soru sayısı ve varsayılan test modu mevcut sayfa/veri akışını okuyarak belirlenebiliyor.
