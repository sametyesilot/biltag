# sametanti
- Sahibi: Samet · Araç: Antigravity · Rol: **3D sahne (React Three Fiber): alan motoru, kamera, avatar, yerleştirme**
- Neden sen: Gemini Pro görsel/3D frontend işlerinde güçlü; Antigravity tarayıcıda görsel doğrulama yapabiliyor.
- Sahip olduğun klasör: `src/three/`

> Önce `RULES.md`, `PROJE.md` (özellikle *Ortak Sözleşmeler* ve *Klasör Sahipliği*), `ILERLEME.md` oku.
> Her görevden önce görevin altına `> Model: ... — gerekçe` yaz (RULES 2b). Yazmadan başlama.
> Biten görevi `[x]` yap, `ILERLEME.md` log’una satır ekle, commit mesajı `[ajan] T-xx: ...`.

## Görevler
- [x] **T-01:** (sametcodex T-01'i bekle.) `<AreaScene areaId />`: `AreaDef`'i alır, `baseModel`'i ve `placed` eşyalarını `slots` konumlarına yükler (`useGLTF`, `Suspense`). Model yoksa yer tutucu kutu göster. Gerçekçi ışık: `Environment` (HDRI), yumuşak gölge (`ContactShadows`/`AccumulativeShadows`), ACES tone mapping.
  > Model: Gemini 4 Hydrogen (High) — R3F alan motoru ve sahne bileşenleri için hızlı ve tutarlı geliştirme dengesi.
- [x] **T-02:** `<RoomScene seats={5} />`: aynı alanın 5 kopyasını yan yana (x ekseninde aralıklı) diz; her koltuk `useRoom`'dan gelen oyuncunun `placed` verisiyle çizilir. Boş koltuk = soluk boş alan.
  > Model: Gemini 4 Hydrogen (High) — Çoklu koltuk dizilimi ve boş koltuk görselleştirmesi için standart bileşen geliştirme.
- [x] **T-03:** Kamera 3 mod (PROJE.md *Kamera*): 1P (oturur bakış, ±60° sınırlı baş çevirme, hareket yok), 3P (avatarın arkası/çaprazı), Oda görünümü (←/→ ile koltuklar arası yumuşak kayma, gsap veya drei `CameraControls`). Dışa aktar: `useCameraMode()` + `setCameraMode`, `focusSeat(i)`.
  > Model: Gemini 4 Hydrogen (High) — 3 modlu kamera geçişleri ve ±60° baş çevirme matematiği için orta kademe.
- [x] **T-04:** Avatar: rig'li bir `.glb` (Ready Player Me / Mixamo tarzı, yunusclaude sağlar; yoksa drei ile basit insan) koltukta oturur pozda; idle animasyonu; `status==='solving'` iken yazma animasyonu. Kıyafet: `outfitIds`'e göre mesh görünürlüğü/materyal değişimi.
  > Model: Gemini 4 Hydrogen (High) — Rig animasyon seçimi, SkeletonUtils klonlama ve kıyafet görünürlüğü haritalaması için orta kademe.
- [x] **T-05:** Eşya etkileşimi: 1P'de eşyaya hover → vurgulama + İngilizce adı etiketi; tıklayınca `onItemClick(itemId)` (objectName görevi ve kelime kartı için). Yeni eşya yerleşince kısa parıltı/scale efekti (herkes görür).
  > Model: Gemini 4 Hydrogen (High) — 1P hover etiketi, tıklama kontrolü ve yeni eşya parıltı/scale animasyonu için orta kademe.
- [x] **T-06:** Performans: modelleri `useGLTF.preload`, Draco/meshopt sıkıştırma, 5 sahnede 60 fps hedefi; uzak koltuklarda düşük detay.
  > Model: Gemini 4 Hydrogen (High) — Güvenli preload, Draco/meshopt decoder kurulumu ve uzak koltuk LOD/gölge optimizasyonu için orta kademe.

### Tema Görevleri (PROJE.md → *Tema Eşleme*) — kapsam: hafif ama demoda görünür olsun
- [x] **T-08 (1.02 Hafif Mod):** `src/three/lite/`: cihaz/bağlantı zayıfsa (`navigator.connection.saveData`, `effectiveType` 2g/3g, `deviceMemory` ≤ 2, düşük FPS) ya da ayardan seçilince 3D yerine **2D sahne**: alan arka planı + slotlara yerleştirilmiş thumbnail'lar (yunusclaude'un PNG'leri). Aynı tıklama/etkileşim API'si.
  > Model: Gemini 4 Hydrogen (High) — Cihaz/ağ algılama ve 2D thumbnail sahne bileşenleri için orta kademe.
- [x] **T-09 (1.08 Çocuk Modu):** 3D sahnede çocuk modu: eşyalar büyük hit-alanı, dokununca zıplama efekti + İngilizcesini sesli söyle (Web Speech API), metin yok. İçerik `content/kids.json` (claude C-12).
  > Model: Gemini 4 Hydrogen (High) — Büyük hit-alanı, zıplama animasyonu ve Web Speech API entegrasyonu için orta kademe.
- [x] **T-10 (3.01 Öğretmen Paneli + 3.02 Veli Raporu):** `src/pages/TeacherPage.tsx`: sınıf kodu oluştur, öğrenci listesi (seviye, seri, son giriş, Güç), en çok hata yapılan 10 kelime, **riskli öğrenciler** (3+ gün yok) kırmızı. `src/pages/ParentReportPage.tsx` (`/rapor/:token`): haftalık özet kartı, giriş gerektirmez. Veri sametcodex T-12'den (hazır değilse mock).
  > Model: Gemini 4 Hydrogen (High) — UI/UX tasarım tokenlarıyla uyumlu öğretmen ve veli rapor sayfaları için orta kademe.

### Sprint 2 (claude, 2026-12-19)
> Yeni sahiplik: `src/ui/exam/`, `src/ui/mentor/`, `src/pages/ThemesPage.tsx`, `src/pages/SkillsPage.tsx` (PROJE.md'ye işlendi). Her görevde mock ile başla; `> Model:` satırını yazmadan başlama.
- [x] **T-11 (yunusanti T-14'ten devir — 2.02 Sınav Köşesi + 2.04 Mentor):** Kütüphanede "Sınav Köşesi" paneli (`content/exam.json`, claude C-08; gelene kadar 5 soruluk mock): süre tutar, sonunda konu etiketine göre analiz. Her alanda **Mentor** butonu: takılınca ipucu + kalıp açıklaması (`content/areas/*.json` phrases/vocabulary). Sesli okuma için yunusanti T-11 ayarlarına uy.
  > Model: Gemini 4 Hydrogen (High) — Sınav zamanlayıcı/konu analizi ve Mentor ipucu bileşenleri için orta kademe.
- [x] **T-12 (1.06/3.x jüri + 2.03):** `/temalar` sayfası: PROJE.md Tema Eşleme tablosu kartlar hâlinde, her karttan ilgili özelliğe link (jüri turu). `SkillsPage` (`/profil`): Yetenek Profili radar grafiği (dinleme/kelime/diyalog/okuma; veri yunuscodex `skills.ts`, hazır değilse mock) + rozetler + "Veli ile paylaş" (`shareWeeklyReport()`). Rotalar için sametcodex'e *İstekler*'e yaz.
  > Model: Gemini 4 Hydrogen (High) — Tema turu kartları ve SVG Yetenek Profili radar grafiği için orta kademe.
- [x] **T-13:** `TeacherPage`/`ParentReportPage` mock verisini `@/teacher` servisleriyle değiştir (`createClass`, `joinClass`, `getClassSummary`, `getParentReport`); hafif mod/çocuk modu anahtarlarını yunusanti T-11 ayar paneline bağlamak için ona bilgi ver.
  > Model: Gemini 4 Hydrogen (High) — @/teacher Firestore servis entegrasyonu ve demo fallback yönetimi için orta kademe.
- [x] **T-14 (BEKLİYOR: yunusclaude T-10):** `mentor.glb`'yi AreaScene köşesine yerleştir ("konuşma"/"işaret" animasyonu, Mentor butonuyla tetiklenir); Çocuk Modu'nda sevimli varyant.
  > Model: Gemini 4 Hydrogen (High) — mentor.glb sahne yerleşimi ve animasyon tetikleme için orta kademe. (Not: `/models/mentor.glb` ve `/models/mentor-cute.glb` gelince otomatik yüklenir; gelene kadar prosedürel 3D mentor + çocuk modu sevimli varyant çalışır.)

### Sprint 4 — Kapı ve düello sahnesi (PROJE.md → *Meydan Okuma*) — yeni klasörler `src/three/door/`, `src/three/duel/`
> Sıra: **T-15 → T-16 → T-17 → T-18**. Kapı modeli yunusclaude T-13'ten gelir; gelene kadar drei ile basit kapı çerçevesi/yer tutucu. `> Model:` satırını yazmadan başlama.
- [x] **T-15 (kapı girişi):** Alana girerken **kapı açılma animasyonu** → avatar koltuğa oturur; her koltukta kapı/giriş işareti. **"Kapıyı çal"** tetiklenince hedef koltuğun kapısında **tıklama (knock)** animasyonu + ses; kabul → kapı açılır.
  > Model: Gemini 4 Hydrogen (High) — Kapı girişi, knock animasyonu ve Web Audio kapı tıklama sesi için orta kademe.
- [x] **T-16 (VS sahnesi):** Düello sırasında kamera iki alanı yan yana çerçeveler (`CameraRig` yeni mod `duel`: gsap), spot ışığı, avatarların üstünde **VS** etiketi + canlı skor; `status==='duel'` iken avatar animasyonu (yazma/heyecan), kazanana kutlama, kaybedene alkış (olumlu).
  > Model: Gemini 4 Hydrogen (High) — Duel kamera modu, spot ışığı, VS HUD etiketi ve düello/kutlama avatar animasyonları için orta kademe.
- [x] **T-17 (misafir avatar — Seviye C):** Başka alandan gelen oyuncu **koltuk almadan** ev sahibinin kapısında/yanında belirir ("Misafir" etiketi); düello bitince kapıdan çıkar. Düello yokken görünmez.
  > Model: Gemini 4 Hydrogen (High) — Çapraz alan misafir avatar görünürlüğü ve kapı giriş-çıkış animasyonu için orta kademe.
- [x] **T-18 (Hafif Mod):** `src/three/lite/` için 2D VS ekranı (iki thumbnail + skor), Çocuk Modu'nda düello gösterilmez.
  > Model: Gemini 4 Hydrogen (High) — Hafif Mod 2D VS sahnesi ve Çocuk Modu düello gizleme kuralı için orta kademe.

### Claude'dan devredilen içerik görevleri (2026-12-19) — `content/` dosya sahipliği sende (PROJE.md). Her görevde `> Model:` yaz; `python3 scripts/content/validate.py` temiz kalsın.
> Sıra: **T-19 → T-20 → T-22 → T-21 (askıda)**; kendi Sprint 4 sahne görevlerinle dengeli ilerle, düello içeriğini (T-22) yunuscodex T-14 şeması gelince başlat.
- [x] **T-19 (eski C-08):** `content/exam.json` — Sınav Köşesi. Zorunlu: **1 set × 10 soru**; zaman kalırsa 3 set × 20 (YDS/YKS-Dil tarzı: kelime, gramer, okuma, cümle tamamlama, **konu etiketli** `topic`). Cevap anahtarı + 1 cümle TR açıklama. Mevcut `ExamCornerModal`/`src/ui/exam` yapısının beklediği alanlara uy (önce o kodu oku).
  > Model: Gemini 4 Hydrogen (Medium) — Yapılandırılmış JSON sınav soruları ve Türkçe açıklamaları için dengeli kademe.
- [x] **T-20 (eski C-13):** `content/LICENSE.md` (CC BY 4.0, atıf metni) + `content/README.md` (öğretmenler için: dosya yapısı, `AreaDef/ItemDef/ScenarioDef` alanları, nasıl yeni alan/senaryo eklenir, `validate.py` nasıl çalışır).
  > Model: Gemini 4 Hydrogen (Medium) — Açık lisans ve öğretmen dokümantasyonu yazımı için dengeli kademe.
- [ ] **T-21 (eski C-12 — ASKIDA, Samet kararı bekliyor):** `content/kids.json` — alan başına 8 resimli kelime (itemId + en + ses metni). Çocuk Modu'nun kesilmesi konuşuluyor; başlamadan ILERLEME'ye sor.
- [x] **T-22 (eski C-17, düello içeriği: room, school, library):** `content/duels/{room,school,library}.json` — `DuelDef` (PROJE.md → *Meydan Okuma*). ≥ 12 tur (A1/A2/B1/B2 ≥ 3'er), her turda 4 seçenek, tam 1 adet `quality: 3` ve ≥ 1 adet `quality: 0`, yanlış seçenekler inandırıcı, `feedback` olumlu tek cümle; ≥ 3 rol kartı (kadın rol modeller, çeşitli isimler); davet/kabul/ret kalıpları ≥ 4'er (İngilizce öğretisi). **room'da 3 tur dijital güvenlik** (oltalama, şifre, sahte haber).
  > Model: Gemini 4 Hydrogen (Medium) — Çok seviyeli düello turları, rol kartları ve dijital güvenlik senaryoları için dengeli kademe.

### DÖNGÜ 1/4 (claude, denetim)
1. **[x] [HATA-1] Çift UI:** `src/ui/exam/ExamCornerPanel.tsx` (`sametanti`) kalacak şekilde `ILERLEME.md` → *İstekler* üzerinden `yunusanti`'ye `ExamCornerModal` geçişi/silinmesi iletildi.
2. **[x] Teslim temizliği:** `content/exam.json`, `content/LICENSE.md`, `content/README.md` commitlendi (`4142360`); `T-19/T-20` `[x]` işaretli ve `content/README.md` içinde `exam.json` set/konu etiketi şeması açıklandı.
3. **[x] T-15..T-18 & T-22:** Tüm kutular `[x]` işaretli, `content/duels/{room,school,library}.json` commitli.

### SPRINT 5 (claude, 2026-12-19) — görevi biten ajan. `> Model:` satırını yazmadan başlama
- [x] **T-30 (E2E duman testi — yeni klasör `scripts/e2e/`):** Chrome (kurulu) + CDP ile (Playwright indirmeden; Node 24 `WebSocket`) 10 rotayı (`/`, `/map`, `/area/<10 alan>`, `/leaderboard`, `/wardrobe`, `/teacher`, `/temalar`, `/profil`) açıp **konsol hatası + boş sayfa** denetle; `--disable-gpu` modunda Hafif Mod'a düşüyor mu. Çıktı: `scripts/e2e/report.md`. Aynı script iki istemciyle düello akışını (davet→kabul→5 tur→sonuç) yerel emülatörde dener (emülatör çalışmıyorsa atla). Hata bulursan ilgili ajanın dosyasına `DÖNGÜ` görevi olarak yaz.
  > Model: Gemini 4 Hydrogen (Medium) — Node 24 WebSocket tabanlı Chrome CDP E2E duman testi ve raporlama için dengeli kademe.
- [x] **T-31 (içerik devri, sametcodex T-24):** `content/areas/room.json`'a **dijital güvenlik senaryosu** (şifre, oltalama mesajı, sahte haber; A2/B1; 5 görev; `reward` dengesi diğerleriyle uyumlu) + tüm `content/areas/*.json` NPC'lerinde kadın rol modeller (mühendis, doktor, kaptan) ve isim çeşitliliği denetimi. validate temiz.
  > Model: Gemini 4 Hydrogen (Medium) — Dijital güvenlik senaryosu ve 10 alan NPC rol model çeşitliliği denetimi için dengeli kademe.
- [x] **T-32 (3D performans ölçümü):** Oda görünümünde 5 koltuk + kapı + VS sahnesinde FPS ölç (`FpsWatch`); orta seviye cihaz bütçesi (≥ 40 fps) altındaysa LOD/gölge/`dpr` ayarı; sonuçları `scripts/e2e/report.md`'ye yaz.
  > Model: Gemini 4 Hydrogen (Medium) — Chrome üzerinde 3D FPS ölçümü ve LOD/gölge optimizasyonu için dengeli kademe.
- [x] **T-33 (3D erişilebilirlik):** 3D eşya/koltuk/kapı etkileşiminin **klavye ile** yapılabilmesi (Tab sırası, Enter ile seç, odak halkası), sahne için `aria-label`; `prefers-reduced-motion` açıkken kapı/VS animasyonlarını kapat.
  > Model: Gemini 4 Hydrogen (Medium) — 3D sahne klavye navigasyonu, aria-label ve reduced-motion desteği için dengeli kademe.
