# yunusclaude
- Sahibi: Yunus · Araç: Claude · Rol: **3D varlık üretimi (Blender CLI): 10 alan + eşyalar + avatar**
- Neden sen: Claude, Blender Python (bpy) script yazmada ve hatasını ayıklamada güçlü.
- Sahip olduğun klasörler: `blender/`, `public/models/`

> Önce `RULES.md`, `PROJE.md` (özellikle *Ortak Sözleşmeler* ve *Klasör Sahipliği*), `ILERLEME.md` oku.
> Her görevden önce görevin altına `> Model: ... — gerekçe` yaz (RULES 2b). Yazmadan başlama.
> Biten görevi `[x]` yap, `ILERLEME.md` log’una satır ekle, commit mesajı `[ajan] T-xx: ...`.

## Kurallar
- Her alan için: `blender/areas/<areaId>.py` → `public/models/areas/<areaId>/base.glb`; eşyalar `public/models/items/<areaId>/<itemId>.glb`.
- Çalıştırma: `blender -b --python blender/areas/<id>.py`. Script'ler tekrar çalıştırılabilir olmalı.
- Gerçekçi görünüm: PBR materyaller (Principled BSDF), gerçek ölçü (metre), +Y yukarı glTF dışa aktarım, alan başına ≤ 50k üçgen, eşya başına ≤ 5k, dokular ≤ 1024px. Draco sıkıştırma aç.
- Ücretsiz ve lisansı uygun hazır modeller (Poly Haven, Kenney, Sketchfab CC0/CC-BY) kullanılabilir: `public/models/CREDITS.md`'ye kaynak + lisans yaz. Script ile içe aktar, ölçekle, glb'ye çevir.
- Eşya/slot isimleri ve konumları `content/areas/<id>.json` ile aynı olmalı (claude üretir). JSON henüz yoksa önce `content/areas/_mock.json`'u kullan; slot konumlarını `blender/slots/<areaId>.json` olarak dışa aktar ki claude içeriğe işlesin.

## Görevler
- [x] **T-01:** Ortak araç `blender/lib.py`: sahne temizleme, PBR materyal yardımcıları, glb dışa aktarım (Draco), slot boşluklarını (empty) JSON'a yazma.
  > Model: Claude Opus 5.5 — oturum zaten bu modelde açık; tüm alanların dayanacağı 3D araç mimarisi ilk seferde doğru olmalı.
- [x] **T-02:** Öncelikli 3 alan (demo vitrini): **room** (boş masa + sandalye + oda kabuğu), **pizzeria** (müşteri masası, duvar, pencere), **library** (çalışma masası, raf duvarı). Her birinde 6–10 slot.
  > Model: Claude Opus 5.5 — demo vitrini, karmaşık prosedürel 3D.
- [x] **T-03:** Bu 3 alanın mağaza eşyaları (alan başına 8–12): ör. room → monitör, klavye, lamba, bitki, poster, kulaklık...
  > Model: Claude Opus 5.5 — T-02 ile aynı bağlam, vitrin eşyaları.
- [x] **T-04:** Kalan 7 alanın base modeli + slotları (kitchen, transit, school, cafe, market, gym, pharmacy).
  > Model: Claude Opus 5.5 — T-08 ile aynı gerekçe.
- [x] **T-05:** Kalan 7 alanın eşyaları (alan başına en az 6).
  > Model: Claude Opus 5.5 — T-08 ile aynı gerekçe.
- [x] **T-06:** Avatar: rig'li, oturma + idle + yazma animasyonlu tek `.glb` (Mixamo/CC0 kaynak) ve 6+ kıyafet varyantı (ayrı mesh ya da materyal), `public/models/avatar/`.
  > Model: Claude Opus 5.5 — rig, ağırlık ve animasyonun tamamı kodla kuruluyor; en zor varlık, hata ayıklaması güçlü model istiyor.
- [x] **T-07:** Thumbnail: her eşya için 256px PNG render (`public/models/thumbs/`), mağaza kartları için.
  > Model: Claude Opus 5.5 — tek script'lik iş; oturum ve Blender araçları bu bağlamda hazır, model değişimi yeniden anlatım gerektirirdi.
- [x] **T-08: Yeni eşya modelleri (claude C-07'ye bağlı).** C-07 bitince İstekler'de listelenen yeni eşyaların `.glb`'lerini ve thumbnail'larını üret.
  - Varyant eşyalarda (aynı objenin seviyeleri) ortak taban modeli kullan, materyal/detay farkıyla seviyeyi göster (ucuz → plastik/sade, efsanevi → metal/ışıklı/emissive).
  - Yeni slotların konumlarını `blender/slots/<areaId>.json`'a ekle.
  - Önce demo vitrin alanları: room, pizzeria, library; sonra diğerleri.
  > Model: Claude Opus 5.5 — oturum bu modelde sürüyor; aynı bağlam korunuyor, model değişimi 180 modellik işi baştan anlatmayı gerektirirdi.
  - Durum: 10 alanın tüm eşya modelleri tamam; thumbnail'lar da hazır (T-07).
- [x] **T-09: Gerçekçilik yükseltmesi (YÜKSEK ÖNCELİK — Samet: modeller fazla basit ve gerçekçi değil).**
  > Model: Claude Opus 5.5 — render'ları görsel olarak değerlendirmek ve karmaşık bpy gerekiyor; bağlam aynı oturumda hazır.
  **Kendi kendini kontrol döngüsü (zorunlu):** Her alan/eşya için
  1. `blender/render_check.py` yaz: alanı 1P ve 3P açısından, oyundakiyle aynı ışıkla (HDRI + yumuşak gölge) **Eevee ile 1024px PNG** render etsin → `blender/renders/<areaId>_{1p,3p}.png`, eşyalar için `blender/renders/items/<areaId>/<id>.png`.
  2. Render'ı **Read ile kendin aç ve bak**. Şu kontrol listesine göre 1–10 puan ver ve `blender/renders/REVIEW.md`'ye yaz: gerçek ölçü/oran · keskin kenar yok (bevel var) · PBR doku (düz renk değil) · yüzey kusurları (roughness varyasyonu, hafif aşınma) · ışık/gölge oturuyor mu · sahne dolu ve "yaşanmış" mı · eşyalar slotlara oturuyor mu.
  3. **7'nin altındaysa düzelt ve tekrar render et.** Önce vitrin: room, pizzeria, library; sonra diğerleri.
  **Gerçekçilik teknikleri:**
  - **Hazır CC0 varlık öncelikli:** Poly Haven (model + 2K PBR doku + HDRI), ambientCG (PBR doku). Basit primitive'lerden üretmek yerine bunları script ile indirip içe aktar, ölçekle, sadeleştir. Kaynak/lisansı `public/models/CREDITS.md`'ye yaz.
  - Kendi ürettiğin modellerde: Bevel modifier (0.5–2 mm), weighted normals, gerçek PBR doku seti (albedo/normal/roughness/AO), ahşap/kumaş/metal/plastik için ayrı doku; tek düz renk materyal YASAK.
  - Ambient occlusion ve ışık **bake** et (alan base'lerinde lightmap) → web'de ucuz ama gerçekçi.
  - Alan kabuğuna detay: süpürgelik, pencere çerçevesi, priz, kablo, duvar dokusu, zemin (parke/karo).
  - Bütçe: alan ≤ 80k üçgen, eşya ≤ 8k, doku 1K (vitrin eşyaları 2K), KTX2/WebP doku + Draco. Bütçeyi aşma; sametanti performans testine bağlı.
  - Dosya yolları ve slot isimleri DEĞİŞMEZ (oyun bunlara bağlı); sadece içeriği iyileştir.
  - Bitince ILERLEME'ye önce/sonra render yolları + REVIEW puanlarını yaz; sametanti'ye İstekler'den "ışık/tone mapping ayarı gerekiyorsa" notu bırak.

### Tema Görevleri
- [x] **T-10 (T-09'dan sonra):** Mentor NPC: alanlarda köşede duran, rig'li küçük bir mentor karakteri (bilge baykuş ya da robot — telif içermeyen özgün tasarım), "konuşma" ve "işaret etme" animasyonu, `public/models/mentor/mentor.glb`. Çocuk modu için aynı karakterin daha sevimli/renkli varyantı.
  > Model: Claude Opus 5.5 — prosedürel modelleme + rig, T-09 ile aynı araçları kullanıyor.
  - Dosyalar: `public/models/mentor.glb`, `mentor-cute.glb` (yolu `src/three/MentorCharacter.tsx` belirliyor; görevdeki `mentor/mentor.glb` değil).

### SPRINT 5 (claude, 2026-12-19) — görevi biten ajan. `> Model:` satırını yazmadan başlama
- [x] **T-30 (kapı modeli — sametanti `SeatDoor` yer tutucu kullanıyor):** `public/models/door/<areaId>.glb`: tek taban kapı+çerçeve, **alan stili materyal varyantı** (cafe camlı, pizzeria ahşap/kemer, kitchen mutfak kapısı, gym cam/çelik, pharmacy otomatik cam...), `open`/`close` animasyonu + `knock` titreşimi, ≤ 3k üçgen, Draco. `blender/README.md`'ye eksen/işaret notu; sametanti'ye *İstekler*'den dosya adlarını bildir.
  > Model: Claude Opus 5.5 — modelleme + animasyon, T-09 araçlarının devamı.
  - Sonuç: `public/models/door/<areaId>.glb` (10 dosya, 1316-2636 üçgen, Draco; klipler `open`/`close`/`knock`). Uygulamaya bağlama sametanti'de (`SeatDoor.tsx`).
- [x] **T-31:** `public/models/props/trophy.glb` (3 nadirlik materyali) + galibiyet rozeti ikonları PNG (5/25/100) + VS spot işaret nesnesi.
  > Model: Claude Opus 5.5 — küçük prosedürel modeller, aynı araçlar.
  - Sonuç: `public/models/props/{trophy,vs-marker}.glb`, `badge-{5,25,100}.png`.
- [x] **T-32 (mağaza yerleşim doğrulaması — Samet isteği, YÜKSEK):** `blender/placement_check.py`: 233 eşyayı uygun her slota koyup 1P+3P render → `blender/renders/placement/`; REVIEW.md puanı **7 altı düzelt**. Oyun içi test: `http://localhost:5179/area/<id>` aç, her alanda satın al→yerleştir, 1P/3P/Oda görünümünde ekran görüntüsü al; mağaza thumbnail ↔ 3D tutarlı mı. Bulgular: model/slot/thumbnail senin, içerik hatası `→ yunusanti/claude İstekler`.
  > Model: Claude Opus 5.5 — 368 render'ı gözle değerlendirme + düzeltme.
  - Sonuç: 368 yerleşim render'ı incelendi (`blender/renders/placement/`), uygulamada 10 alanda 223 eşya arayüzden alınıp yerleştirildi. Düzeltilen: `bus-stop-sign`, `route-number-sign` (direk yazının önündeydi), durak camı.
- [x] **T-33 (UI/UX — skill zorunlu, geçici sahiplik):** `ui-ux-pro-max` + `frontend-design` + vitrin için `high-end-visual-design` ile mağaza (`ShopDrawer`, `ShopItemPreview`), dolap, harita, giriş. 1440/768/390 px ekran görüntüsünü kendin incele; 4 dil/RTL/yüksek kontrast bozulmasın; `TaskPanel`/`RoomSocialPanel`/hook kodlarına dokunma. Çakışma: yunusanti T-30..T-32 ile aynı dosyalarda çalışırsanız küçük commit + `git pull --rebase`.
  > Model: Claude Opus 5.5 — arayüz tasarımı ve ekran görüntüsüyle değerlendirme.
  - Kullanılan skill: `ui-ux-pro-max`. `frontend-design` ve `high-end-visual-design` oturumda kurulu değildi, kullanılmadı.
  - Mekân görselleri: `public/models/thumbs/areas/<areaId>.webp` (640×400, uygulamanın kendi 3P görüntüsü).
- [x] **T-34 (boyut bütçesi):** PWA precache 14 MB: GLB/PNG toplamını ölç, en büyük 20 dosyayı sıkıştır (KTX2/WebP, mesh decimate), eşya thumbnail'ları 128px'e uygunsa küçült; öneri listesini ILERLEME'ye yaz (precache'ten glb çıkarma işi sametcodex T-17'de).
  > Model: Claude Opus 5.5 — ölçüm + betik.
  - Sonuç: GLB 40,0 → 28,0 MB, PNG 11,3 → 3,4 MB. KTX2/decimate kullanılmadı; 128 px'e inilmedi (detay paneli 192 px gösteriyor).
