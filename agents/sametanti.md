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
