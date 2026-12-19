# yunusanti
- Sahibi: Yunus · Araç: Antigravity · Rol: **UI/UX: tüm 2D arayüz, sayfalar, mağaza, dolap, sohbet, liderlik**
- Neden sen: Gemini görsel tasarımda güçlü; Antigravity tarayıcıda ekranı görüp düzeltebiliyor.
- Sahip olduğun klasörler: `src/ui/`, `src/pages/`, `src/styles/`
- Zorunlu skill'ler: `ui-ux-pro-max` (tasarım sistemi), `high-end-visual-design` (giriş + harita sayfası), React Bits MCP (hazır animasyonlu bileşen). Animasyon kuralları RULES §4.

> Önce `RULES.md`, `PROJE.md` (özellikle *Ortak Sözleşmeler* ve *Klasör Sahipliği*), `ILERLEME.md` oku.
> Her görevden önce görevin altına `> Model: ... — gerekçe` yaz (RULES 2b). Yazmadan başlama.
> Biten görevi `[x]` yap, `ILERLEME.md` log’una satır ekle, commit mesajı `[ajan] T-xx: ...`.

## Görevler
- [x] **T-01 (iskelet beklenirken başla):** Tasarım sistemi: `ui-ux-pro-max` ile oyunlaştırılmış, gerçekçi 3D'yi bastırmayan bir palet/tipografi seç; `src/styles/tokens.css` + Tailwind teması. Nadirlik renkleri (common/rare/epic/legendary) tanımla.
  > Model: Gemini Pro (düşük düşünme) — Tasarım sistemi token'ları, nadirlik paleti ve Tailwind tema kurulumu standart geliştirme kademesinde.
- [x] **T-02:** Giriş sayfası (`/`): ürünün tek cümlesi, "Google ile gir / Misafir", kısa seviye testi akışı (Faz 1: `content/placement.json` statik sorular).
  > Model: Gemini Pro (düşük düşünme) — Vitrin giriş sayfası ve `content/placement.json` seviye testi akışı standart özellik geliştirme kademesinde.
- [x] **T-03:** Günün Rotası haritası (`/map`): 10 alan sabahtan akşama bir rota/zaman çizelgesi gibi; her kartta alan adı, saat, Güç Skorun, odada kaç kişi var. Hepsi açık (kilit yok).
  > Model: Gemini Pro (düşük düşünme) — 10 alanlı zaman çizelgesi haritası ve GSAP giriş koreografisi standart özellik geliştirme kademesinde.
- [x] **T-04:** Alan HUD'u (`/area/:areaId`, 3D sahnenin üstünde): üstte coin + alan jetonu + Güç Skoru + streak; kamera modu düğmesi (1P/3P/Oda); ←/→ koltuk geçişi; sağda görev paneli.
  > Model: Gemini Pro (düşük düşünme) — 3D sahne üstü buzlu cam HUD, kamera/koltuk kontrolleri ve ekonomi çubuğu standart özellik geliştirme kademesinde.
- [x] **T-05:** Görev paneli: her `TaskDef` türü için bileşen; `dialogue` için sohbet balonlu NPC ekranı: Faz 1'de NPC repliği + seçenek butonları ve feedback; Faz 2'de serbest yazma kutusu + yapay zekâ düzeltmeleri. Ödül kazanınca coin uçma animasyonu.
  > Model: Gemini Pro (düşük düşünme) — 5 görev türü, NPC sohbet akışı ve ödül uçma animasyonu standart özellik geliştirme kademesinde.
- [x] **T-06:** Mağaza: alan eşyaları + nadirlik + fiyat (coin/jeton) + Güç katkısı + bonus etiketi; satın al → yerleştir (slot seçimi). Kilitli eşyada açılma şartı.
  > Model: Gemini Pro (düşük düşünme) — Alan mağazası, nadirlik filtresi, kilit kontrolü ve slot yerleştirme akışı standart özellik geliştirme kademesinde.
- [x] **T-07:** Dolap (`/wardrobe`): kıyafet/saç/aksesuar, nadirlik, önizleme (sametanti'nin avatarı).
  > Model: Gemini Pro (düşük düşünme) — Dolap kataloğu ve 3D AvatarPreview bağlantısı standart özellik geliştirme kademesinde.
- [x] **T-08:** Oda sosyal paneli: sohbet kutusu, emoji tepki çubuğu, beğeni, **"Kıyasla"** modalı (iki alanı yan yana: Güç, eşya nadirliği, kıyafet).
  > Model: Gemini Pro (düşük düşünme) — Oda içi sohbet, emoji tepkileri ve yan yana Kıyasla modalı standart özellik geliştirme kademesinde.
- [x] **T-09:** Liderlik tablosu (`/leaderboard`): alan sekmeleri + Genel; anlık; kendi sıran vurgulu.
  > Model: Gemini Pro (düşük düşünme) — Alan bazlı ve genel liderlik tablosu standart özellik geliştirme kademesinde.
- [x] **T-10: Mağazaya 3D önizleme entegrasyonu** (sametanti T-07'ye bağlı; o bitmeden thumbnail/yer tutucu ile hazırla).
  > Model: Gemini Pro (düşük düşünme) — Mağaza thumbnail/3D önizleme adaptörü, detay paneli, yerel "Alanımda dene" modu ve canlı multiplayer/leaderboard bağlantısı standart özellik geliştirme kademesinde.
  - `ShopDrawer` kartlarında statik görsel yerine `<ItemPreview size="card" />`.
  - Karta tıklayınca detay paneli: `<ItemPreview size="detail" />` + ad (EN/TR), kelimenin örnek cümlesi, nadirlik, fiyat, Güç katkısı, bonus etiketi, "Satın al" ve "Alanımda dene".
  - **Alanımda dene:** satın almadan eşyayı geçici olarak kendi alanındaki uygun slota koyup 3D sahnede gösterir; "Vazgeç" ile geri alır (presence'a yazılmaz, sadece yerel).
  - Yükseltme zincirlerinde "Sonraki seviye" rozeti ve kilitli efsanevilerde açılma şartı.

### Tema Görevleri (PROJE.md → *Tema Eşleme*) — kapsam: hafif ama demoda görünür olsun
- [x] **T-11 (1.01 Erişilebilirlik):** Ayarlar paneli: sesli okuma (Web Speech API, `en-US`; her NPC repliği/kelime/seçenek yanında 🔊), altyazı aç/kapa, yüksek kontrast teması, disleksi dostu font (OpenDyslexic/Atkinson Hyperlegible), azaltılmış hareket (motion/gsap kapat), tam klavye gezinme + görünür focus. Ayarlar `localStorage`.
  > Model: Gemini Pro (düşük düşünme) — Erişilebilirlik ayarları, Web Speech TTS/altyazı ve tema/font anahtarları standart özellik geliştirme kademesinde.
- [x] **T-12 (1.04 Dil Bariyeri):** i18n altyapısı (`react-i18next` ya da basit sözlük): arayüz dili **TR / EN / AR (sağdan sola) / UK**. Metinler `src/ui/i18n/<dil>.json`. Görev açıklaması/feedback ana dilde gösterilir (çeviri metinlerini claude C-11'de sağlar; yoksa TR'ye düş).
  > Model: Gemini Pro (düşük düşünme) — 4 dilli i18n sözlük altyapısı ve AR RTL desteği standart özellik geliştirme kademesinde.
- [x] **T-13 (2.06 Duygusal destek + 2.03 Yetenekler):** Girişte ruh hali check-in'i (5 emoji) → kötü günde "kolay görevle başla" önerisi + cesaretlendirici mesaj. **Yetenek Profili** sayfası: radar grafik (dinleme/kelime/diyalog/okuma; veri yunuscodex T-08) + rozetler.
  > Model: Gemini Pro (düşük düşünme) — Ruh hali check-in bileşeni, SVG radar grafik ve rozet sayfası standart özellik geliştirme kademesinde.
- [x] **T-14 (2.02 Sınav Köşesi + 2.04 Mentor):** Kütüphane alanında "Sınav Köşesi" paneli (`content/exam.json`, süre tutar, sonunda konu analizi). Her alanda **Mentor** butonu: takılınca ipucu + kalıp açıklaması (`content/areas/*.json` → phrases/vocabulary'den).
  > Model: Gemini Pro (düşük düşünme) — Kütüphane Sınav Köşesi zamanlayıcı/analiz paneli ve alan Mentor yardımcısı standart özellik geliştirme kademesinde.
- [x] **T-15 (3.04 Adil YZ + 1.06 Açık kaynak + jüri):** Her ödülde "Neden bu puan?" açılır açıklaması (taban ödül + bonuslar + %25 sınırı). Footer'da "İçerik CC BY 4.0 — İndir" linki. **`/temalar` sayfası:** PROJE.md Tema Eşleme tablosu kartlar hâlinde, her karttan ilgili özelliğe link (jüri turu için).
  > Model: Gemini Pro (düşük düşünme) — Şeffaf puan açıklaması, CC BY 4.0 dışa aktarım ve 20 kartlı `/temalar` jüri sayfası standart özellik geliştirme kademesinde.
- [x] **T-16 (Sprint 2 — Servis Entegrasyonu, Öncelik 1):** `TaskPanel` ve `ShopDrawer`'ı `@/game/tasks` + `@/game/progress` (`useAreaProgress`, `recordError`, `savePlacementLevel`), `FloatingNav`/`AreaPage`'i `@/offline` (`useOnlineStatus`), `RoomSocialPanel`'ı `@/multiplayer` (`inviteCode`, `blockPlayer`, `reportMessage`, `sendHint`, `useHint`), `SettingsPanel`/`AreaPage`'i `@/three` (`useLiteMode`, `useKidsMode`, `LiteRoomScene`, `triggerMentorAction`) ile bağla; `LoginPage` `AvatarPreview`'u lazy-load yap.
  > Model: Gemini Pro (düşük düşünme) — Mevcut sözleşmelere uygun servis, güvenlik ve performans entegrasyonu standart özellik geliştirme kademesinde.
- [x] **T-17 (Sprint 4 — Kapı Girişi & VS Düello Arayüzü):** `@/three` (`triggerDoorEntry`, `triggerKnock`, `acceptDoorKnock`, `setDuelStage`, `clearDuelStage`, `setDuelSeats`, `setCameraMode('duel')`) ve `src/types/duel.ts` sözleşmesiyle "Kapıyı Çal" davet akışı, 5 turluk VS Düello HUD'u (süre + kalite puanlama + kutlama/alkış) ve Çocuk Modu gizleme bağlantısı.
  > Model: Gemini Pro (düşük düşünme) — Mevcut 3D düello sahne store'una ve `DuelDef` sözleşmesine bağlanan interaktif düello HUD'u standart özellik geliştirme kademesinde.
- [x] **T-18 (Sprint 4 — Gerçek Düello İçeriği, Rol Kartı Modu & Ödül Limitleri):** `DuelPanel`'i lazy `content/duels/*.json` yükleyicisine, seçenek karıştırmaya, Rol Kartı Pratiği moduna (`roleCards` + 🔊 TTS) ve `@/game` `calculateDuelReward` (günlük 8 / ikili 3 ödül sınırı + %25 bonus tavanı) hesabına bağla.
  > Model: Gemini Pro (düşük düşünme) — Mevcut `DuelDef` şeması ve `calculateDuelReward` sözleşmesine UI bağlantısı standart özellik geliştirme kademesinde.
- [x] **T-23 (İçerik Devri — `gym` & `pharmacy` Düello İçerikleri):** `content/duels/gym.json` ve `content/duels/pharmacy.json` dosyalarını `content/duels/_schema.md` sözleşmesine göre (12'şer tur A1–B2, 0–3 kalite skalası, 15sn süre, 3'er rol kartı) üret ve doğrula.
  > Model: Gemini Pro (düşük düşünme) — Şema tanımlı pedagojik A1–B2 İngilizce düello içeriği üretimi standart geliştirme kademesinde.

### DÖNGÜ 1/4 (claude, denetim)
- [x] **[HATA-1] Çift Sınav Köşesi UI:** `AreaPage.tsx` içinde `ExamCornerModal` yerine `sametanti`'nin `@/ui/exam` (`ExamCornerPanel`) bileşenine geçildi; `src/ui/ExamCornerModal.tsx` kaldırıldı ve `src/ui/index.ts` güncellendi.

### SPRINT 5
- [x] **T-30 (Canlı Düello Servisi & Lobi Entegrasyonu):** `DuelPanel` + `AreaPage` içinde `@/multiplayer` (`usePlayersInArea`, `sendInvite`, `cancelInvite`, `useDuelInbox`, `respondInvite`, `useDuel`, `submitAnswer` orijinal indeksle, `forfeitDuel`, `setDnd`, `useDuelGuests`, `serverNow`), `@/game/progress` (`settleDuel` otomatik tekrar denemeli), ve `@/game` (`scoreDuelAnswer` 35 puan tavanı, `resolveDuelWinner`) bağlantıları tamamlandı.
  > Model: Gemini Pro (düşük düşünme) — Mevcut RTDB/Firestore düello servis sözleşmelerine arayüz, gelen kutusu, lobi ve DND bağlantısı standart geliştirme kademesinde.
- [x] **T-31 (AreaPage ErrorBoundary + WebGL Otomatik Hafif Mod):** `src/ui/AreaErrorBoundary.tsx` eklendi (`AreaErrorBoundary` + `detectWebGLAvailable`); `AreaPage` 3D sahnesi ve panelleri hata sınırıyla sarıldı, WebGL yoksa otomatik `LiteRoomScene` açılıyor; `AreaPage` `progress` callback'leri sabitlendi.
  > Model: Gemini Pro (düşük düşünme) — React ErrorBoundary ve WebGL özellik algılama dayanıklılık katmanı standart geliştirme kademesinde.
- [x] **T-32 (Düello Sıralaması & Rozetler):** `LeaderboardPage` içine `@/firebase` `useLeaderboard('duel')` ve `useDuelStats()` (5/25/100 galibiyet rozetleri `/models/props/badge-{5,25,100}.png` + Rating/Galibiyet/Seri kartı) bağlandı.
  > Model: Gemini Pro (düşük düşünme) — Liderlik tablosuna yeni düello sekmesi ve rozet ilerleme kartı eklenmesi standart geliştirme kademesinde.
- [x] **T-34 (4 Dil Denetimi + Gemini Serbest Diyalog UI):** `src/ui/i18n/{tr,en,ar,uk}.json` sözlükleri 99 ortak anahtara genişletildi (`MapPage`, `WardrobePage`, `ShopDrawer`, `LeaderboardPage` 4 dilde + AR RTL tam bağlı); `FreeDialogueBox` üzerinden `yunuscodex` `@/ai` `useFreeDialogue(task, scenario)` (2 sn timeout + PII koruması + çevrimdışı/hata fallback) `TaskPanel`'e bağlandı.
  > Model: Gemini Pro (düşük düşünme) — 4 dilli i18n kapsam genişletmesi ve mevcut `useFreeDialogue` hook'una UI entegrasyonu standart geliştirme kademesinde.

- [x] **T-35 (Rastgele Senaryo & Dinamik Kelime/Görev Üretici):** Alan içi senaryoların her girişte ve geçişte rastgele sırayla ve karıştırılmış seçeneklerle gelmesi; ayrıca `content/vocabulary/*.json`, `areaDef.vocabulary`, `areaDef.phrases`, `areaDef.items` ve `content/duels/*.json` havuzundan tekrar etmeyen dinamik rastgele senaryolar üreten "🎲 Rastgele" modu (`src/ui/randomScenario.ts` + `TaskPanel.tsx`).
  > Model: Gemini Pro (düşük düşünme) — Mevcut içerik havuzlarından rastgele senaryo/kelime görevi üretimi ve TaskPanel entegrasyonu standart özellik geliştirme kademesinde.
- [x] **T-36 (Rastgele Görevlerde Görev Türleri Arası Ortak Tekrar Kontrolü):** `src/ui/randomScenario.ts` içinde çeviri (EN→TR / TR→EN), dinleme, boşluk doldurma, durum ve 3D nesne soruları arasında ortak kelime/kalıp anahtarları + set içi tekrar koruması ekle ve birim testlerle doğrula.
  > Model: Gemini Pro (düşük düşünme) — Mevcut rastgele görev üreticisinde ortak anahtar bazlı tekrar kontrolü ve test ekleme standart geliştirme kademesinde.
- [x] **T-37 (Yanlışlarım Bölümü & Seviye Testi Varsayılan 12 Soru — yunuscodex istekleri):** `PlacementPage.tsx` varsayılanını tam 12 soruluk teste çevir (kısa test seçeneği korunur); `reviewQueue`/`wrongWords` verilerini birleştirip her yerden erişilebilen **Yanlışlarım** paneli (`src/ui/mistakesModel.ts`, `src/ui/MistakesPanel.tsx`, `FloatingNav.tsx`) ve `recordReviewAnswer` + `recordTaskResult` tekrar pratiği akışını kur.
  > Model: Gemini Pro (düşük düşünme) — Mevcut `reviewQueue`/`wrongWords`/`recordReviewAnswer` servislerine arayüz bağlantısı ve seviye testi varsayılan ayarı standart geliştirme kademesinde.
