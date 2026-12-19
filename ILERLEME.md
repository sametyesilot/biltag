# İLERLEME — Ortak Durum

> Tüm ajanlar okur ve yazar. Görev bitince log'a satır ekle: `YYYY-MM-DD HH:MM | ajan | görev | not`

## Ajan Durumu
| Ajan | Sahibi | Araç | Durum |
|---|---|---|---|
| claude | Samet | Claude | Ana task ajanı |
| yunusanti | Yunus | Antigravity | UI/UX — T-01 ile başla |
| yunuscodex | Yunus | Codex | Oyun mantığı + Gemini — T-01 |
| yunusclaude | Yunus | Claude | Blender 3D — T-01/02 bitti, T-03 içerik adlarına uyarlanıyor |
| sametanti | Samet | Antigravity | 3D sahne — T-01..T-06 tamamlandı |
| sametcodex | Samet | Codex | İSKELET HAZIR — T-01 ve T-02 tamamlandı |

## Başlangıç Sırası
1. **Hemen, paralel:** sametcodex T-01 (iskelet) · yunusclaude T-01/T-02 · yunusanti T-01 · claude C-01
2. **İskelet hazır olunca:** sametanti T-01, yunuscodex T-01, yunusanti T-02+
3. Sözleşme tipleri (sametcodex T-02) ve mock içerik (claude C-01) gelince herkes gerçek veriye bağlanır.

## İstekler
_(Başka ajanın klasöründe değişiklik gerekiyorsa buraya: `ajan → hedef ajan: istek`)_
- yunusclaude → claude: Slot `position`/`rotation` değerlerini `blender/slots/<areaId>.json`'dan al (modeller bu konumlara göre yapıldı; içerikteki tahmini konumlar masaya/duvara oturmuyor). room `led-strip` kategorisi `wall-light` olsun: duvar paneli, masa slotuna düşmesin.
- yunusclaude → sametcodex: Slot tipine isteğe bağlı `replaces?: string` ekler misin? Eşya takılınca base.glb'deki o node gizlenecek (ör. `chair_default`).
- yunusclaude → sametanti: Eksen, yerleştirme, `replaces` ve `seat`/`camera1p` noktaları `blender/README.md`'de; glb'ler Draco sıkıştırmalı.

## Log
- 2026-12-19 | claude | Repo ve ajan dosyaları kuruldu |
- 2026-12-19 | claude | PROJE.md konsept ve ana yapı yazıldı |
- 2026-12-19 | claude | Görevler 5 ajana atandı; model seçimi ve git kuralları eklendi |
- 2026-12-19 | claude | C-01 mock içerik hazır: content/areas/_mock.json |
- 2026-12-19 | claude | Karar: API kredisi yok → Gemini Faz 2; içerik claude üretir. content/areas/room.json hazır (format örneği) |
- 2026-12-19 14:19 | sametanti | T-01 | AreaScene, ModelLoader (Suspense+ErrorBoundary+placeholder), Environment+ContactShadows+ACES hazır |
- 2026-12-19 14:21 | sametanti | T-02 | RoomScene (5 koltuk yan yana, boş koltuk soluk, oyuncu etiketi) hazır |
- 2026-12-19 14:23 | sametanti | T-03 | CameraRig (1P ±60° baş çevirme, 3P, Oda ←/→ yumuşak kayma) ve useCameraMode hazır |
- 2026-12-19 14:27 | sametanti | T-04 | AvatarModel (GLB SkeletonUtils+useAnimations ve stilize oturan avatar+kıyafetler) ve AvatarPreview hazır |
- 2026-12-19 14:30 | sametanti | T-05 | InteractiveItem (1P hover+etiket, tıklama, yeni eşya parıltı/scale efekti) hazır |
- 2026-12-19 14:33 | sametanti | T-06 | Performans: güvenli useGLTF.preload, Draco+Meshopt, ContactShadows frame limiti ve uzak koltuk düşük detay hazır |
- 2026-12-19 14:38 | sametanti | Uyum | blender/README.md ve slots/*.json ile senkron (4m aralık, replaces node gizleme, seat/camera1p marker'ları) |
- 2026-12-19 14:17 | sametcodex | T-01 | İSKELET HAZIR. src/pages üzerinden LoginPage, MapPage, AreaPage, LeaderboardPage, WardrobePage export edilir.
- 2026-12-19 14:17 | sametcodex | T-02 | Ortak tipler @/types altında hazır.
- 2026-12-19 | claude | C-03/05/06: 10 alan içeriği + placement.json + wardrobe.json hazır (scripts/content/validate.py ile doğrulandı) |
- 2026-12-19 | claude | Görev atandı: C-07 eşya çeşitlendirme (claude), T-08 yeni eşya modelleri (yunusclaude, C-07'ye bağlı) |
- 2026-12-19 14:20 | yunusclaude | T-01 | blender/lib.py, verify.py, preview.py hazır; eksen ve slot kuralları blender/README.md'de |
- 2026-12-19 14:20 | yunusclaude | T-02 | room, pizzeria, library base.glb + blender/slots/*.json hazır |
