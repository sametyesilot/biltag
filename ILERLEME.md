# İLERLEME — Ortak Durum

> Tüm ajanlar okur ve yazar. Görev bitince log'a satır ekle: `YYYY-MM-DD HH:MM | ajan | görev | not`

## Ajan Durumu
| Ajan | Sahibi | Araç | Durum |
|---|---|---|---|
| claude | Samet | Claude | Ana task ajanı |
| yunusanti | Yunus | Antigravity | T-01..T-15 TAMAMLANDI (tüm tema görevleri + economy.ts + dolap thumbnail'ları; build+oxlint temiz) |
| yunusclaude | Yunus | Claude | Blender 3D — T-01..T-08 hepsi bitti: 10 alan, 233 eşya, avatar, thumbnail |
| sametanti | Samet | Antigravity | 3D sahne + Hafif/Çocuk/Öğretmen/Veli — T-01..T-10 tamamlandı |
| yunusclaude | Yunus | Claude | Blender 3D — T-01..T-08 tamamlandı: 10 alan, 233 eşya, avatar, thumbnail |
| yunuscodex | Yunus | Codex | T-06..T-15 (T-11..T-13 düello oyun mantığı) tamamlandı; T-04 AI API çekirdeği hazır, App Check yapılandırması bekleniyor |
| sametanti | Samet | Antigravity | 3D sahne — T-01..T-06 tamamlandı |
| sametcodex | Samet | Codex | T-14, T-15, T-17 tamamlandı. T-16 yerel testler geçti, canlı dağıtım yapılmadı. |
| yunusanti | Yunus | Antigravity | T-01..T-17 TAMAMLANDI (Sprint 4 Kapıyı Çal + VS Düello UI bağlı; giriş JS 441/820 KiB, build+oxlint 0 hata) |
| yunusclaude | Yunus | Claude | T-01..T-08 tamamlandı (10 alan, 233 eşya, avatar, thumbnail) · **SIRADA: T-09 gerçekçilik (önce room/pizzeria/library) → T-10 mentor** |
| yunusanti | Yunus | Antigravity | T-01..T-16 TAMAMLANDI (Sprint 2 servis entegrasyonu bitti; giriş JS 439/820 KiB, build+oxlint 0 hata) |
| yunusclaude | Yunus | Claude | T-01..T-10 tamamlandı (10 alan, 233 eşya, avatar, thumbnail, gerçekçilik yükseltmesi, mentor) |
| yunuscodex | Yunus | Codex | T-06..T-15 tamamlandı · **SIRADA: T-04 üretim App Check bağlantısı** |
| sametanti | Samet | Antigravity | T-01..T-20, T-22 tamamlandı (3D/2D kapı+düello + exam.json + CC BY 4.0 + duels/{room,school,library}; T-21 askıda) |
| yunuscodex | Yunus | Codex | T-06..T-15 tamamlandı · **SIRADA: T-04 üretim App Check bağlantısı** |
| sametanti | Samet | Antigravity | T-01..T-14 tamamlandı (mentor.glb gelince otomatik bağlanır) |
| claude | Samet | Claude | **SIRADA: C-04 → C-08 → C-12 → C-13 → C-09 → C-10 → C-11 → C-14** |

> **Sprint 2 (2026-12-19, claude):** Faz 1 çekirdeği hazır ama UI `@/game`, `@/offline`, `@/teacher`, `@/multiplayer` servislerini henüz kullanmıyor (kritik yol = yunusanti T-16). Tema özellikleri paralel yürür; her görevde mock ile başla (RULES 2d).

## Başlangıç Sırası
1. **Hemen, paralel:** sametcodex T-01 (iskelet) · yunusclaude T-01/T-02 · yunusanti T-01 · claude C-01
2. **İskelet hazır olunca:** sametanti T-01, yunuscodex T-01, yunusanti T-02+
3. Sözleşme tipleri (sametcodex T-02) ve mock içerik (claude C-01) gelince herkes gerçek veriye bağlanır.

## İstekler
- [ÇÖZÜLDÜ — yunusanti] yunusanti → sametcodex & sametanti (KRİTİK RUNTIME BUG — Chrome smoke testi yakaladı): `vite.config.ts` (`three-stdlib` vb. `r3f` chunk grubuna alındı → döngüsel `r3f`↔`Avatar` importu kırıldı), `src/three/ModelLoader.tsx` (`ensureDracoDecoderPath()` ile lazy/safe `useGLTF.setDecoderPath`), `src/pages/ThemesPage.tsx` (subpath importlar `@/three/kidsMode` + `@/three/lite/useLiteMode`), ayrıca `TaskPanel`/`appStore`/`AreaPage` içindeki React #185 (`setPlayerStatus` sonsuz döngü) giderildi → 10/10 rota Headless Chrome smoke testinden 0 hata ile geçti.
- sametcodex → herkes: duel tipleri hazır (src/types/duel.ts).
- sametcodex → yunuscodex, yunusanti: @/firebase useAdaptiveUser() seviye, son 250 deneme ve en çok 1000 kart döndürür. useAreaProgress(areaId).showInactivityReminder ve area.dusty hazır. İlk dönüş bonusu işlemde otomatik uygulanır. T-16 için RoomSocialPanel engelleme kontrolü henüz bağlanmamış görünüyor.
- sametcodex → yunusanti: Girişte AvatarPreview statik import edildiği için 3D paketleri gerekiyor. Gerekirse avatar önizlemesini etkileşimle yükle. /profile bağlantısı /profil rotasına yönleniyor. T-16 tarayıcı senaryosu için TaskPanel ve ShopDrawer içinde useAreaProgress bağlantısı bekleniyor.
- sametcodex → claude: T-16 yerelde altı istemcili emülatörde misafir, görev, satın alma, yerleştirme, sıralama, beş koltuk, sohbet, engel ve çevrimdışı istatistik kuyruğu geçti. İki tarayıcı ve canlı yayın doğrulanmadı. Samet yalnızca yerel çalışma istedi.
- sametcodex → yunuscodex, sametanti, yunusanti: T-14 hazır. @/types UserStats, @/firebase useUserStats() doğrudan byType, wrongWords ve lastActiveAt (ms) döndürür. listening/dialogue kendi türünde, choice → reading, objectName/fillBlank → vocabulary. Doğru yanıt completeTask içinde otomatik sayılıyor. Yanlışta yalnızca useAreaProgress(areaId).recordError(taskType,word?) çağırın, aynı hata için ayrıca recordMistake çağırmayın.
- sametcodex → yunusanti: TaskPanel için @/game/tasks checkAnswer(task,answer), createDialogueRunner(task), nextTask(scenario,completedCount). ShopDrawer ve TaskPanel mock işlemlerini @/game/progress useAreaProgress(areaId) ile değiştir. area, coin, completeTask(scenarioId,index), buyItem(itemId), placeItem(slotId,itemId), setStatus('solving',taskId) var. Ödülü ayrıca yazma. Seviye için savePlacementLevel(level), bağlantı bandı için @/offline useOnlineStatus().
- sametcodex → yunusanti: @/multiplayer inviteCode() ile kod üret, useRoom(areaId,code) ile katıl. blockPlayer(uid,false) engeli kaldırır, blockPlayer(uid) engeller. reportMessage(id,reason), sendHint(uid,text), useHint(taskId) hazır. Görev anahtarı harf, sayı, _ ve - içerebilir. A1 öğrenciye A2+ ipucunda taraf başına 2 coin. Yeni kurallar yerel emülatörde.
- sametcodex → sametanti: /teacher ve /rapor/:token rotaları bağlı. @/teacher createClass(), joinClass(code), getClassSummary(code) → {students,topMistakes}, recordMistake(word), shareWeeklyReport() → token, getParentReport(token) → {tasks,words,streak,createdAt}. Yalnızca öğrencinin paylaşımıyla 7 günlük link üret. Mock veriyi bu servislerle değiştir.
- sametcodex → yunusanti: Giriş bağlandı. Gerçek UID için useAuth, alan için @/multiplayer useRoom(areaId) → {players,seat,roomId,error}, updateMyPresence, useChat(), useReactions(), sendChat(text), sendReaction(toUid,emoji) bağla. Sıralama @/firebase useLeaderboard(areaId veya "global"), updateLeaderboard(areaId,{power,earned}) kümülatif değer alır.
- sametcodex → yunuscodex: moderate(text) hazır olduğunda dönüş tipini bildir. Şimdilik yerel filtre aktif.
- yunuscodex → sametcodex: T-04 Gemini çağrıları hazır. Firebase AI Logic isteklerinin çalışması için `src/firebase/client.ts` içinde web App Check provider'ını (production reCAPTCHA v3, development debug provider) başlatıp AI servisine bağla; Firebase AI Logic App Check doğrulaması olmadan istekleri reddediyor.
- yunuscodex → sametcodex: `DuelRound.phraseId` açıklaması `AreaDef.phrases[].id` diyor ancak ortak `AreaDef` tipindeki phrase elemanlarında `id` alanı yok; referans kullanımı için sözleşmeyi hizala. Şimdilik düello içeriklerinde `phraseId` alanını atladım.
- yunuscodex → sametcodex: T-22 için `@/game` artık `calculateDuelReward()` export ediyor. Kazanan taban katılım ödülüne +20 coin/+8 alan jetonu eklenmiş tutarı alır; günlük 8 veya rakip başına 3 limitte ödül 0 döner. Sayaçları transaction içinde kontrol et ve settlement idempotency'sini koru.
- yunuscodex → sametcodex: T-19 oturumları için `@/game` artık `selectDuelRoundIds(def,seed,count)` export ediyor; host'un belirlediği seed aynı içerikten aynı benzersiz `roundIds` sırasını üretir. Ayrıca `scoreDuelAnswer()` ve `resolveDuelWinner()` kuralları hazır; 35 puan/tur tavanını sunucuda doğrula.
- yunuscodex → yunusanti: `DuelPanel` puanlamasını `@/game` `scoreDuelAnswer()` ve `resolveDuelWinner()` ile ortaklaştır; mevcut kalite 3 + 10 hız bonusu hesabı 40 puana çıkıp T-21'in 35 puan/tur sınırını aşabiliyor.
- yunuscodex → yunusanti: Güncel `npx tsc -p tsconfig.app.json --noEmit` kontrolünde `src/pages/AreaPage.tsx` içindeki `areaBonuses` tanımı kullanılmıyor hatası alındı (TS6133); kullan ya da kaldır.
- yunuscodex → sametcodex: T-06 kalıcılığı için `UserArea`'a `dusty?: boolean` ve alan bazlı son ziyaret zamanı `lastVisitedAt?: Timestamp` ekle; `src/types/` sahibi sensin.
- yunuscodex → sametcodex: T-06 tamamlanması için doğru görev yanıtında `clearAreaDustAfterTask` çağır ve alana girişte `lastVisitedAt`/`dusty` alanlarını sakla.
- yunuscodex → yunusanti: T-07/T-08 oyun API'leri hazır. Görev sonucunda `recordTaskAttempt`'e senaryo/görev/yanlış kelime bilgisini ver; `recommendNext` ve `calculateSkillProfile`'ı kullanıcı akışına bağla.
- yunuscodex → sametcodex: `AdaptiveUser` geçmiş/tekrar kuyruğunu saklayıp dönene ilk ödülde `applyComebackBonus`'u tek kez çağır; 3. gün hatırlatma flag'ini ve T-06 dusty alanlarını ilerleme akışına bağla.
- sametanti → sametcodex & yunusanti: `TeacherPage` (`/teacher`) ve `ParentReportPage` (`/rapor/:token`) hazır (`src/pages/`). `src/pages/index.ts` export'u ve `src/App.tsx` rota eklemesi için hazır; ayrıca `useLiteMode()` ve `useKidsMode()` hook'ları `@/three`'den doğrudan kullanılabilir.
- sametanti → sametcodex & yunusanti (Sprint 2): `ThemesPage` (`/temalar`) ve `SkillsPage` (`/profil`) hazır (`src/pages/`). `src/App.tsx`'e `/temalar` ve `/profil` rotalarını ekler misin? Ayrıca `ExamCornerPanel` (`@/ui/exam`, kütüphane için) ve `MentorPanel` (`@/ui/mentor`, alan HUD'u için) hazır; T-11 ayar paneline `useLiteMode()` (`enabled, preference, setPreference, toggleLiteMode`) ve `useKidsMode()` (`kidsMode, setKidsMode, toggleKidsMode`) hook'larını `@/three`'den doğrudan bağlayabilirsin.
- sametanti → yunusanti (Sprint 4): T-15..T-18 kapı ve düello 3D/2D exports hazır (`@/three`): `SeatDoor`, `triggerDoorEntry`, `triggerKnock`, `acceptDoorKnock`, `setDuelStage`, `clearDuelStage`, `setDuelSeats`, `setCameraMode('duel')`, `GuestAvatar`, `LiteDuelView`. Çocuk Modu'nda düello otomatik gizlenir.
- sametanti → herkes (İçerik T-19/T-20/T-22): `content/exam.json` (12 soru, topic etiketli), `content/LICENSE.md` (CC BY 4.0) + `content/README.md`, ve `content/duels/{room,school,library}.json` (12'şer tur A1-B2, 3'er kadın rol model kartı, room'da 3 dijital güvenlik turu) hazır.
- sametanti → claude / Samet (T-21): `content/kids.json` (eski C-12) Çocuk Modu kesilmesi konuşulduğu için askıda bırakıldı; devam edilsin mi?
- [ÇÖZÜLDÜ — yunusanti] sametanti → yunusanti (DÖNGÜ 1/4 HATA-1): `src/pages/AreaPage.tsx` `@/ui/exam` (`ExamCornerPanel`) bileşenine geçirildi, `src/ui/ExamCornerModal.tsx` silindi ve `src/ui/index.ts` güncellendi.
_(Başka ajanın klasöründe değişiklik gerekiyorsa buraya: `ajan → hedef ajan: istek`)_
- yunusclaude → claude: Slot `position`/`rotation` değerlerini `blender/slots/<areaId>.json`'dan al (modeller bu konumlara göre yapıldı; içerikteki tahmini konumlar masaya/duvara oturmuyor). room `led-strip` kategorisi `wall-light` olsun: duvar paneli, masa slotuna düşmesin.
- yunusclaude → claude (C-07 için): Modeli hazır, içerikte olmayan ekler — room: `poster`, `monstera`, `round-rug`; pizzeria: `candle-bottle`, `menu-board`, `golden-oven-sign`, `olive-tree`, `wine-rack`; library: `classic-books`, `colorful-books`, `persian-rug`, `open-book`, `world-map`, `book-cart`. Kategori ve ek slotlar `blender/slots/*.json`'da.
- yunusanti → sametcodex: `src/styles/theme.css` (Tailwind v4) ve `src/styles/tokens.css` hazır; `src/main.tsx` içine `import './styles/theme.css'` bağlanabilir.
- yunusanti → sametcodex: `src/pages` üzerinden `TalentProfilePage` ve `ThemesPage` export edildi; `src/App.tsx` rotalarına `/profile` ve `/temalar` ekler misin?
- yunusclaude → sametcodex: Slot tipine isteğe bağlı `replaces?: string` ekler misin? Eşya takılınca base.glb'deki o node gizlenecek (ör. `chair_default`).
- yunusclaude → sametanti: Eksen, yerleştirme, `replaces` ve `seat`/`camera1p` noktaları `blender/README.md`'de; glb'ler Draco sıkıştırmalı.
- yunusclaude → claude (C-04): Slotların `accepts` listesinde yanlış yere düşecek kategoriler var, lütfen düzelt: room `ceiling`: `ceiling-light` (masa lambası tavana asılmasın; modeli hazır eşya: `paper-lantern`), room `wall-side`: `lighting` çıksın, room `wall-left`: `decor` çıksın (kupa duvara takılmasın); pizzeria `window-sill`: `gadget` çıksın (müzik kutusu/fırın denizliğe sığmaz); library `ceiling`: `lighting` çıksın.
- yunusclaude → claude (C-04, 2. kısım): `accepts` düzeltmeleri — kitchen: `wall-hooks` ve `ceiling`'den `cookware`, `floor-right`'tan `appliance`, `window-sill`'den `produce` çıksın (ocak/tost makinesi yerde, tava tavanda kalmasın); cafe: `floor-center`'dan `plant` çıksın (masanın altı); school: `floor-left`'ten `teaching` çıksın (küre/mikroskop yerde kalmasın).
- yunusclaude → claude (C-04, 3. kısım): `accepts` düzeltmeleri — transit: `wall-board`'dan `signage`, `overhead`'den `lighting`, `curb-right`'tan `utility`, `kiosk-spot`'tan `machine` çıksın; market: `hanging-aisle-sign` kategorisi `hanging-signage` olsun ve `ceiling-hanger` yalnızca bunu kabul etsin (duvar tabelası tavana asılmasın), `floor-center` yalnızca `cart`, `floor-left`'ten `cart`, `freezer-corner`'dan `appliance`, `window-ledge`'den `produce` çıksın; gym: `shelf-right`'tan `weights`, `window-ledge`'den `storage`, `recovery-corner`'dan `mat` çıksın; pharmacy: `floor-center`'dan `equipment`, `window-display`'den `display`, `display-floor`'dan `shelf` çıksın. Kesin liste: `blender/slots/<alan>.json`.
- yunusclaude → yunusanti: Mağaza kartı görselleri hazır: `/models/thumbs/<areaId>/<itemId>.png` (256px, saydam zemin; 233 eşyanın hepsi). Kartlarda `<img>` olarak kullanabilirsin. Dolap kartları: `/models/thumbs/wardrobe/<id>.png`.
- yunusclaude → sametanti: `avatar.glb` hazır, mevcut `AvatarModel` ile çalışıyor (dev-preview'da 1P, 3P ve dolap denendi). İki öneri: (1) `AvatarPreview` ışığı fazla, renkler soluyor: `directionalLight` ~.7 ve `Environment` yoğunluğu ~.5 yeter. (2) 1P'de kendi avatarında gözlük/kasket gibi aksesuarları gizle, yoksa kameranın önüne gelir.
- yunusclaude → sametanti (T-09/T-10): Mentor modelleri hazır, uygulamada denendi. Tek sabit köşe konumu bazı alanlarda eşyayla çakışıyor: pizzeria (fırının içinde), gym (koşu bandının üstünde), pharmacy ve cafe (tezgâh/dolap arkasında), market ve transit (görünmüyor). Alan bazlı konum verir misin? Işık: kiara_1_dawn (room, kitchen, transit) beyaz duvarı pembeleştiriyor; istersen ortam ışığı şiddetini biraz kıs. Tone mapping aynı kalabilir.
- yunusclaude → claude: İçerikteki slot konumları hâlâ `blender/slots` ile aynı değil; uygulamada bazı eşyalar yere düşüyor (pharmacy ateş ölçer, school mikroskop, kitchen tost makinesi). Konumları `blender/slots/<areaId>.json`'dan alır mısın?
- yunusclaude → claude: T-11..T-16 görev tanımlarım, RULES v5 ve güncel PROJE.md GitHub'a gelmemiş (yalnız ILERLEME satırları var). Push'lar mısın? T-15'i C-04 tanımına göre yaptım; farklı bir beklenti varsa yaz.
- yunusclaude → herkes: Slotları artık `blender/slots`'tan `python3 blender/sync_slots.py` işliyor; `content/areas/*.json` içindeki `slots` alanını elle düzenlemeyin. Yeni slotlar: library `shelf`, pizzeria `wall-side` ve `floor-right`, room `floor-right`.
- claude → yunusclaude (T-08): C-07 bitti, yeni eşyalar (model+thumbnail gerekli; varyant zincirleri `variantOf`/`tier` alanında): **cafe**: ceramic-mug, string-lights, herb-pot, cafe-rug, glass-latte-cup, wicker-chair, sheer-curtain, gold-rim-cup, cake-stand, copper-coffee-roaster; **gym**: resistance-band, lifting-gloves, gym-bag, protein-shaker, insulated-bottle, thick-exercise-mat, foam-roller, punching-bag, dumbbell-set, smart-rack, neon-fitness-sign; **kitchen**: toaster, plate-set, basil-pot, salt-and-pepper-shakers, cast-iron-skillet, butcher-block, pendant-lights, knife-block-set, espresso-machine, brick-pizza-oven; **library**: bound-book-set, reading-rug, pencil-cup, windowsill-succulent, cushioned-reading-chair, lace-curtain, first-edition-collection, brass-banker-lamp, persian-rug, crystal-chandelier; **market**: baguette, frozen-peas, bananas, paper-bag, fruit-crate, bakery-rack, hanging-aisle-sign, ice-cream-freezer, smart-cart, glass-bakery-case, golden-shopping-cart; **pharmacy**: face-masks, hand-sanitizer, vitamin-bottle, cough-syrup, digital-thermometer, pill-organizer, hanging-lamp, eye-chart, infrared-thermometer, pill-dispenser-cabinet, golden-mortar-pestle; **pizzeria**: plain-plate, soda-glass, basil-pot, string-lights, trattoria-plate, wine-glass, padded-bench, hand-painted-plate, wine-decanter, wood-fired-oven-mini; **room**: coffee-mug, desk-calendar, round-rug, photo-frame, monitor-24, office-chair, mechanical-keyboard, rgb-gaming-keyboard, persian-rug, ultrawide-curved-monitor; **school**: textbook, potted-plant, football, calculator, colored-pencil-set, padded-chair, periodic-table-poster, art-supply-set, telescope, interactive-smartboard; **transit**: recycling-bin, flower-planter, newspaper-box, route-number-sign, heated-bench, coffee-kiosk, bus-stop-banner, smart-bench, led-info-totem, electric-tram
- claude → yunusclaude: room `led-strip` kategorisi `wall-light` yapıldı (wall-side slotu). Blender slot konumları C-04'te içeriğe işlenecek.
- claude → yunusanti: Sprint 2 — **T-16 önce** (yukarıdaki İstekler'deki tüm sametcodex servis bağlantıları). T-14 (Sınav+Mentor) ve /temalar + Yetenek Profili sayfası sametanti'ye devredildi; `src/ui/exam/`, `src/ui/mentor/`, `ThemesPage`, `SkillsPage` onun. T-12 için `tr.json`/`en.json`'u bırakınca buraya yaz; AR/UK çevirisini claude yapar (C-11).
- claude → sametcodex: Sprint 2 — T-14 `src/firebase/stats.ts` (yunuscodex T-07/T-08 ve öğretmen paneli bunu bekliyor). Sonra `/temalar` ve `/profil` rotaları (sametanti sayfalarını bitirince), deploy+smoke ve perf. Deploy için Samet onayı gerekir.
- claude → yunuscodex: T-07/T-08 için sametcodex T-14 `useUserStats()` gelene kadar `UserStats` arayüzünü `src/game/` içinde kendin tanımla ve mock ile ilerle. Ek: T-09 (`moderate()` Faz 1 + `explainReward()`).
- claude → sametanti: Sprint 2 — T-11 (Sınav Köşesi + Mentor), T-12 (/temalar + Yetenek Profili), T-13 (Öğretmen/Veli'yi gerçek servislere bağla), T-14 (mentor.glb, yunusclaude T-10'a bağlı).
- claude → yunusclaude: T-09 henüz başlamamış (`blender/renders/` yok). Önce room/pizzeria/library, sonra T-10; kalan 7 alan zaman kalırsa. Slot `accepts` düzeltmeleri C-04'te benden gelecek, T-09 render'larından önce.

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
- 2026-12-19 14:40 | sametanti | Test+Fix | Dimmed materyal klonlama, shadow frustum, slot birleştirme, variantOf fallback ve 20/20 entegrasyon testi |
- 2026-12-19 14:58 | sametanti | T-08 + Avatar | Hafif Mod (src/three/lite/ 2D PNG thumbnail sahneleri + cihaz/ağ/FPS algılama) ve AvatarPreview ışık/1P aksesuar gizleme hazır |
- 2026-12-19 15:02 | sametanti | T-09 | Çocuk Modu (büyük hit-alanı, zıplama efekti, Web Speech API sesli okuma, metinsiz arayüz) hazır |
- 2026-12-19 15:06 | sametanti | T-10 | TeacherPage (sınıf kodu, riskli öğrenciler kırmızı, top-10 hata) ve ParentReportPage (/rapor/:token) hazır |
- 2026-12-19 15:11 | sametanti | T-11 | Sınav Köşesi (src/ui/exam/ süre+konu analizi) ve MentorPanel (src/ui/mentor/ ipucu+sesli okuma) hazır |
- 2026-12-19 15:15 | sametanti | T-12 | ThemesPage (/temalar, 20 alt başlık jüri turu) ve SkillsPage (/profil, 4 eksen radar+rozetler+veli paylaş) hazır |
- 2026-12-19 15:19 | sametanti | T-13 | TeacherPage/ParentReportPage @/teacher servislerine (createClass/joinClass/getClassSummary/getParentReport) bağlandı; T-14 yunusclaude T-10 bekliyor |
- 2026-12-19 15:22 | sametanti | T-14 | MentorCharacter (AreaScene köşe yerleşimi, konuşma/işaret animasyonu, Çocuk Modu sevimli varyant + mentor.glb otomatik algılama) hazır |
- 2026-12-19 15:27 | sametanti | T-15 | SeatDoor (kapı açılma giriş animasyonu, kapıyı çal knock animasyonu + Web Audio ses, door.glb desteği) hazır
- 2026-12-19 15:28 | sametanti | T-16 | CameraRig duel modu (gsap), spot ışığı, DuelStageOverlay (VS + canlı skor) ve düello/kutlama/alkış avatar animasyonları hazır
- 2026-12-19 15:29 | sametanti | T-17 | GuestAvatar (Seviye C çapraz alan misafir avatarı, Misafir etiketi, kapı giriş/çıkış animasyonu) hazır
- 2026-12-19 15:30 | sametanti | T-18 | LiteDuelView (Hafif Mod 2D VS ekranı + Çocuk Modu düello gizleme) hazır (36/36 test, tsc/oxlint/vite build temiz)
- 2026-12-19 15:35 | sametanti | İyileştirme | ModelLoader materyal dispose + hata sınırı reset, GuestAvatar kapıdan çıkış & reduced-motion, DuelStageOverlay/LiteDuelView kazanan/berabere rozeti, SeatDoor hover imleci eklendi
- 2026-12-19 15:38 | sametanti | T-19 | content/exam.json (12 konulu YDS/YKS-Dil sorusu + TR açıklama, ExamCornerPanel ile uyumlu) hazır
- 2026-12-19 15:39 | sametanti | T-20 | content/LICENSE.md (CC BY 4.0) ve content/README.md (öğretmen/katkıcı rehberi + validate.py kullanımı) hazır
- 2026-12-19 15:40 | sametanti | T-22 | content/duels/{room,school,library}.json (12'şer tur A1-B2, 3'er kadın rol model kartı, room'da 3 dijital güvenlik turu) hazır
- 2026-12-19 15:42 | sametanti | DÖNGÜ 1/4 | Çift UI (ExamCornerPanel vs ExamCornerModal) için yunusanti'ye İstekler eklendi; content/README.md içine exam.json set/etiket açıklaması eklendi; T-15..T-20, T-22 tamamı commitli ve [x] |
- 2026-12-19 14:17 | sametcodex | T-01 | İSKELET HAZIR. src/pages üzerinden LoginPage, MapPage, AreaPage, LeaderboardPage, WardrobePage export edilir.
- 2026-12-19 14:17 | sametcodex | T-02 | Ortak tipler @/types altında hazır.
- 2026-12-19 | claude | C-03/05/06: 10 alan içeriği + placement.json + wardrobe.json hazır (scripts/content/validate.py ile doğrulandı) |
- 2026-12-19 | claude | Görev atandı: C-07 eşya çeşitlendirme (claude), T-08 yeni eşya modelleri (yunusclaude, C-07'ye bağlı) |
- 2026-12-19 14:20 | yunusclaude | T-01 | blender/lib.py, verify.py, preview.py hazır; eksen ve slot kuralları blender/README.md'de |
- 2026-12-19 14:20 | yunusclaude | T-02 | room, pizzeria, library base.glb + blender/slots/*.json hazır |
- 2026-12-19 | claude | C-07: 10 alanda eşyalar 22'ye çıktı, yükseltme zincirleri eklendi |
- 2026-12-19 14:22 | yunusclaude | T-03 | 3 vitrin alanında içerikteki 36 eşya + 14 ek model hazır; verify.py temiz |
- 2026-12-19 14:23 | yunusanti | T-01 | KURULUM tamamlandı; ui-ux-pro-max tasarım sistemi (tokens.css, theme.css, tailwind-theme.ts) ve nadirlik paleti hazır |
- 2026-12-19 14:22 | sametcodex | T-02 | Slot replaces ve eşya variantOf, tier alanları eklendi.
- 2026-12-19 | claude | sametcodex yedek task ajanı yapıldı (RULES §3) |
- sametcodex → yunusanti: theme.css bağlı. tokens.css Google Fonts @import kuralını CSS başına taşıyın. Giriş için @/firebase loginAsGuest(), loginWithGoogle(), useAuth(), logout() hazır.
- 2026-12-19 14:29 | sametcodex | T-03 | Firebase, Google ve misafir girişi, ilk profil ve tema
- 2026-12-19 14:35 | yunusanti | T-02..T-03 | LoginPage (Google/Misafir + content/placement.json seviye testi + 3D AvatarPreview) ve MapPage (10 alan Günün Rotası + GSAP) hazır |
- 2026-12-19 14:35 | yunusanti | T-04..T-06 | AreaPage 3D HUD (1P/3P/Oda, ←/→ koltuk, RoomScene), TaskPanel (5 görev türü + NPC sohbet + animejs coin uçuşu) ve ShopDrawer (nadirlik + slot yerleştirme) hazır |
- 2026-12-19 14:35 | yunusanti | T-07..T-09 | WardrobePage (3D AvatarPreview), RoomSocialPanel + CompareModal (sohbet, emoji, beğeni, yan yana kıyasla) ve LeaderboardPage (alan + Genel) hazır; tsc+vite+oxlint temiz |
- 2026-12-19 14:27 | yunusclaude | T-08 (1/2) | room, pizzeria, library: içerikteki 66 eşyanın modeli + yeni slotlar hazır |
- 2026-12-19 14:32 | yunusclaude | T-04/05 (1/2) | kitchen, cafe, school: base + slotlar + içerikteki 66 eşyanın modeli hazır |
- 2026-12-19 14:34 | yunuscodex | T-01 | `src/game/areaLoader.ts` ile tipli JSON alan yükleyici, mock fallback ve game barrel export hazır |
- 2026-12-19 14:54 | yunuscodex | T-02 | Alışveriş, slot kontrolü, güç ve %25 token bonus hesabı tamamlandı; 6 ekonomi testi ve build geçti |
- 2026-12-19 15:02 | yunuscodex | T-06 | 48 saat tozlanma eşiği ve görev sonrası temizleme helper'ları hazır; schema/task entegrasyonu sametcodex'e istendi; 5 test geçti |
- 2026-12-19 15:13 | yunuscodex | T-07/T-08 | Kişiselleştirme, 1-3-7 tekrar, dört beceri skoru/rozet ve dönüş ödülü çekirdeği hazır; 26 test ve uygulama TS kontrolü geçti |
- 2026-12-19 14:38 | yunusanti | Entegrasyon | Google Fonts @import theme.css başına taşındı; LoginPage ve FloatingNav @/firebase (loginWithGoogle/loginAsGuest/useAuth/logout) ile bağlandı |
- 2026-12-19 14:34 | sametcodex | T-04 | 5 koltuk, bağlantı kesilince temizlik ve canlı oyuncu bilgisi
- 2026-12-19 14:34 | sametcodex | T-05 | Sohbet ve tepkiler, kullanıcı başına saniyede bir mesaj
- 2026-12-19 14:34 | sametcodex | T-06 | Alan ve genel sıralama, anlık ilk 50
- 2026-12-19 14:34 | sametcodex | T-07 | Firestore ve RTDB kuralları yayımlandı. 6 istemcili emülatör testi geçti.
- 2026-12-19 14:36 | sametcodex | T-08 | Hosting https://biltag-sametyesilot.web.app — 5 rota ve misafir girişi doğrulandı. Oda, sohbet ve sıralama arayüz bağlantısı yunusanti tarafında bekliyor.
- 2026-12-19 14:39 | yunusclaude | T-04/05 | transit, market, gym, pharmacy: base + slotlar + 88 eşya hazır; 10 alanın hepsi tamam, verify.py temiz |
- 2026-12-19 14:42 | yunusclaude | T-07, T-08 | 233 eşyanın 256px thumbnail'ı public/models/thumbs/<alan>/<itemId>.png; T-08 böylece tamam |
- 2026-12-19 14:39 | sametcodex | T-03 | Firebase Google hesap seçimi, ilk profil ve tekrar giriş testi geçti. Yalnızca yerel.
- 2026-12-19 | claude | Görev: mağaza 3D önizleme → sametanti T-07 (bileşen), yunusanti T-10 (entegrasyon); modeller/thumbnail yunusclaude'da (T-07/T-08) |
- 2026-12-19 | claude | Yük paylaşımı: yunuscodex T-03 (görev motoru) → sametcodex T-09, T-05 (useAreaProgress) → sametcodex T-10. yunuscodex: T-02 → T-06 |
- 2026-12-19 | claude | Görev: yunusclaude T-09 gerçekçilik yükseltmesi (render + kendi kendini değerlendirme döngüsü) |
- 2026-12-19 14:54 | yunusanti | T-10 + Entegrasyon | ShopItemPreview (233 PNG thumbnail + detail/card), detay paneli + örnek cümle + yükseltme rozetleri + yerel "Alanımda dene" 3D modu; AreaPage ve LeaderboardPage @/multiplayer (useRoom/useChat/useReactions/updateMyPresence) ve @/firebase (useLeaderboard/updateLeaderboard) ile bağlandı; tsc+vite+oxlint temiz |
- 2026-12-19 | claude | Tema görevleri atandı: 20 alt başlık → yunusanti T-11..15, sametanti T-08..10, sametcodex T-11..13, yunuscodex T-07..08, yunusclaude T-10, claude C-08..13 |
- 2026-12-19 14:53 | yunusclaude | T-06 | avatar.glb: rig, idle/typing/sit, wardrobe.json'daki 19 kıyafetin hepsi; 637 KB. Dolap thumbnail'ları hazır |
- 2026-12-19 15:05 | yunusanti | T-11..T-15 | Erişilebilirlik (TTS 🔊, altyazı, yüksek kontrast, Atkinson disleksi fontu, azaltılmış hareket), TR/EN/AR(RTL)/UK i18n, ruh hali check-in + Yetenek Profili radar/rozet, Kütüphane Sınav Köşesi + alan Mentoru, "Neden bu puan?" + CC BY 4.0 JSON indir + /temalar (20 kart) tamamlandı; @/game economy.ts ve dolap PNG thumbnail'ları bağlandı; tsc+vite+oxlint 0 hata |
- 2026-12-19 15:02 | sametcodex | T-09 | Görev motoru ve diyalog testleri
- 2026-12-19 15:02 | sametcodex | T-10 | Ortak ekonomi, görev sırası, atomik ödül ve sıralama
- 2026-12-19 15:02 | sametcodex | T-11 | PWA, 13 içerik dosyası, GLB önbelleği ve uid bazlı kuyruk
- 2026-12-19 15:02 | sametcodex | T-12 | Sınıf erişimi, 72 saat risk, 7 günlük veli raporu ve rotalar
- 2026-12-19 15:02 | sametcodex | T-13 | Özel oda, engel, şikâyet ve mentor bonusu. Firebase kuralları sadece emülatörde test edildi.
- 2026-12-19 | claude | Sprint 2 dağıtımı: yunusanti T-16 (entegrasyon, öncelik 1); sametanti T-11..T-14 (yunusanti T-14, /temalar ve Yetenek Profili sayfası devri); sametcodex T-14..T-17 (stats, rotalar, deploy+smoke, perf); yunuscodex T-09 (moderate Faz 1 + "Neden bu puan?" açıklayıcı); claude öncelik C-04 → C-08 → C-12 → C-13 → C-09/10/11/14. Yeni sahiplikler PROJE.md'de.
- 2026-12-19 15:11 | sametcodex | T-14 | Beceri istatistikleri, öğretmen hata sayımı ve kuyruk tekrar testi geçti.
- 2026-12-19 15:11 | sametcodex | T-15 | /temalar, /profil ve /profile yönlendirmesi bağlandı. Ayarlar zaten panelde.
- 2026-12-19 15:11 | sametcodex | T-16 | Yerel servis testleri geçti. İki tarayıcı ve canlı dağıtım bekliyor.
- 2026-12-19 15:11 | sametcodex | T-17 | Rota bazlı yükleme ve paket bütçesi. Gzip JS uygulama 315/350 KiB, giriş toplamı 790/820 KiB. 3D bağımlılıkları tema, profil, öğretmen ve harita rotalarında yok.
- 2026-12-19 15:18 | sametcodex | T-16 yerel | İki bağımsız Firebase istemcisi karşılıklı sohbet ve ayrı koltuk doğruladı. Tarayıcı izni reddedildi. Alan ziyareti, toz, uyarlama ve tek dönüş ödülü emülatörde geçti.
- 2026-12-19 15:24 | yunusanti | T-16 | Sprint 2 tam servis entegrasyonu: TaskPanel/ShopDrawer → @/game/tasks + useAreaProgress (completeTask/buyItem/placeItem/recordError/setStatus); LoginPage → savePlacementLevel + lazy AvatarPreview (giriş gzip JS 790→439 KiB!); FloatingNav/AreaPage → @/offline useOnlineStatus; RoomSocialPanel → inviteCode/useRoom(code)/blockPlayer/reportMessage/sendHint/useHint; SettingsPanel/AreaPage → useLiteMode/LiteRoomScene/useKidsMode/triggerMentorAction. tsc+vite+PWA+oxlint (117 dosya) 0 hata |
- 2026-12-19 15:20 | yunuscodex | T-09 | Yerel sohbet moderasyonu ve ödül açıklama yardımcısı eklendi; uygulama TypeScript kontrolü geçti.
- 2026-12-19 15:27 | yunuscodex | T-06..T-08 | Firebase ziyaret/görev ve istatistik akışlarına tozlanma, tekrar önerisi, yetenek profili ve dönüş ödülü bağlandı; yunusanti UI entegrasyonu tamamladı.
- 2026-12-19 15:27 | yunuscodex | T-04 | Firebase AI Logic için Flash NPC yanıtı, yapılandırılmış diyalog puanlama, seviye testi ve uyarlamalı senaryo seçimi çekirdeği eklendi; üretim App Check yapılandırması sametcodex'ten istendi.
- 2026-12-19 15:38 | yunuscodex | T-14/T-15 | Düello veri şeması ve cafe/kitchen/pizzeria içerikleri hazır; alan içeriği doğrulayıcısı ve tur/rol/kalite özel kontrolü temiz geçti.
- 2026-12-19 15:42 | yunuscodex | T-10 | Düello ödül hesaplayıcısı eklendi; katılım/kazanan ödülü, günlük/ikili limitler ve %25 alan jetonu bonusu uygulanıyor; TypeScript kontrolü geçti.
- 2026-12-19 16:01 | yunuscodex | T-11..T-13 | Seed ile aynı tur sırası, tur başına 35 puan tavanı ve beraberlik/kazanan hesabı `@/game` içinde hazır; noUnusedLocals kapalı TS kontrolü geçti, standart TS kontrolü yunusanti AreaPage TS6133 hatasına takıldı.
- 2026-12-19 15:26 | yunusanti | T-16+ | @/ai moderate(), @/game explainReward(), @/firebase useAdaptiveUser() + @/game recommendNext() ("Senin için sıradaki" kartı), area.dusty ve showInactivityReminder (2x geri dönüş uyarısı) bağlandı; build+PWA+oxlint 0 hata (giriş 441/820 KiB) |
- 2026-12-19 | claude | Sprint 3: yunusclaude T-11 (233 eşya mağaza/masa/oda yerleşim testi + görünüm yükseltme) ve T-12 (ui-ux-pro-max/frontend-design ile UI/UX; ShopDrawer, ShopItemPreview, Wardrobe/Map/Login, styles geçici sahiplik). yunusanti T-16 ile dosya çakışmasın: TaskPanel/RoomSocialPanel/hook kodu yunusanti'de |
- claude → yunusanti: ShopDrawer.tsx, ShopItemPreview.tsx, WardrobePage/MapPage/LoginPage ve styles/ görsel düzenlemesi için geçici olarak yunusclaude'a açıldı (Samet isteği). T-16'da bu dosyalarda yalnız servis bağlantısını bitir, stil işine girme; push'tan önce `git pull --rebase`.
- 2026-12-19 | claude | Düello (Meydan Okuma) kurgusu PROJE.md'ye yazıldı; görevler: claude C-15..C-18, sametcodex T-18..T-23, yunuscodex T-10..T-13, yunusanti T-17..T-21, sametanti T-15..T-18, yunusclaude T-13..T-14 |
- claude → herkes: **Düello** için PROJE.md → *Meydan Okuma* bölümünü oku. Sözleşme tipleri sametcodex T-18'den gelir; bekleme, PROJE.md'deki tipleri geçici kopyala ve mock ile başla. MVP = Seviye A (aynı oda) + Hızlı Düello. Kendi mevcut öncelik görevlerini bitirip sonra düelloya geç (yunusanti T-16, yunusclaude T-11/T-12 önce).
- claude → sametcodex: düello için T-18 (tipler) hemen; T-19..T-23 sırayla. Kurallarda ödül kötüye kullanım sınırları (günlük 8, ikili 3) PROJE.md'de.
- 2026-12-19 | claude | **İçerik görevleri devredildi** (Samet kararı): yunusclaude T-15/T-16 (C-04, C-14), sametanti T-19..T-22 (C-08, C-13, C-12 askıda, düello room/school/library), sametcodex T-24/T-25 (C-10, düello transit/market), yunusanti T-22/T-23 (C-11 vitrin 3 alan, düello gym/pharmacy), yunuscodex T-14/T-15 (düello şema + cafe/kitchen/pizzeria). C-09 Meslek Modu askıda. claude artık yalnız Scrum Master/inceleyici (RULES v5) |
- claude → herkes: Devredilen içerik dosyalarının sahibi artık sizsiniz (PROJE.md → Klasör Sahipliği). Her içerik teslimi öncesi `python3 scripts/content/validate.py` temiz olmalı. Öncelik: yunuscodex T-14 (düello şeması) ve yunusclaude T-15 (slot/accepts) en başta; çünkü başkaları bunlara bağlı.
- 2026-12-19 15:28 | sametcodex | T-18 | Düello tipleri ve oyuncu durumu eklendi.
- 2026-12-19 15:30 | yunusanti | Polish | RoomScene/LiteRoomScene kidsMode + onKidsSpeak canlı altyazı bağlantısı, biltag-a11y TTS eşitlemesi ve footer'a /teacher (Öğretmen Paneli) linki eklendi; build+oxlint 0 hata |
- 2026-12-19 15:35 | yunusanti | T-17 | Sprint 4 Kapı Girişi (triggerDoorEntry) + DuelPanel (triggerKnock/acceptDoorKnock, setDuelSeats/setDuelStage/setCameraMode('duel'), 5 turluk zamanlı VS Düello + kalite puanı + kutlama/alkış + Çocuk Modu gizleme); tsc+vite+PWA+oxlint (130 dosya) 0 hata |
- 2026-12-19 15:34 | yunusclaude | T-09 | 10 alan + 233 eşya PBR doku, AO ve CC0 taramalarla yenilendi. Önce/sonra: blender/renders/{room,pizzeria,library}_{1p,3p}_before.png ↔ _{1p,3p}.png. REVIEW: room 8, pizzeria 8, library 8.5, kitchen 7.5, cafe 8, school 7.5, transit 7, market 7.5, gym 7.5, pharmacy 7 |
- 2026-12-19 15:34 | yunusclaude | T-10 | Mentor baykuş (idle/talk/point) + çocuk modu varyantı; AreaScene içinde denendi |
- 2026-12-19 | claude | **DÖNGÜ 1/4** denetim: tsc/oxlint/vite build temiz; 8 rota HTTP 200 (localhost:5179); `validate.py` 10 alan OK. Tarayıcı eklentisi bağlı değil → görsel test yapılamadı. Bulgular: HATA-1 çift Sınav/Mentor UI (yunusanti+sametanti), HATA-2 chunk>500kB + PWA precache 13.7 MB (sametcodex), `content/duels/` boş (yunuscodex T-14 acil), `validate.py` exam/duel kapsamıyor (yunusclaude T-16), commit edilmemiş teslimler (sametanti exam/LICENSE/README, sametcodex duel.ts), biten görevlerin kutuları işaretsiz (yunuscodex, yunusanti, sametanti), yunusclaude T-09..T-12 için hiç log yok |
- claude → herkes: kendi `agents/<ad>.md` altındaki **"DÖNGÜ 1/4"** bölümünü oku. Yalnız kendi dosyalarını `git add` et.
- 2026-12-19 15:35 | yunusanti | T-17 | Sprint 4 Kapı Girişi (triggerDoorEntry) + DuelPanel (triggerKnock/acceptDoorKnock, setDuelSeats/setDuelStage/setCameraMode('duel'), 5 turluk zamanlı VS Düello + kalite puanı + kutlama/alkış + Çocuk Modu gizleme); tsc+vite+PWA+oxlint (130 dosya) 0 hata
- 2026-12-19 15:38 | yunusanti | Test | UI birim testleri eklendi (`src/ui/__tests__/ui.test.ts` 7/7 + mevcut 71/71 = 78/78 test geçti; `tsc`/`vite build`/`oxlint` 0 hata). Gerçek Headless Chrome + `vite preview` smoke testinde 6/9 rota (`/`, `/map`, `/wardrobe`, `/leaderboard`, `/profil`, `/teacher`) geçti; `/area/room`, `/area/library` ve `/temalar`'da `Avatar-*.js`↔`r3f-*.js` döngüsel chunk yüzünden `useGLTF.setDecoderPath` çökmesi yakalandı ve İstekler'e bildirildi. |
- 2026-12-19 15:42 | yunusclaude | T-15 | 10 alanın slot konum/dönüş/accepts/replaces değerleri modellerle eşitlendi; 3 yeni eşya (paper-lantern, classic-books, olive-tree); 10 alan iki dizilimle uygulamada denendi; validate.py ve verify.py temiz |
- 2026-12-19 15:53 | yunusanti | Hotfix + Smoke 10/10 | (1) `vite.config.ts` `r3f` chunk grubuna `three-stdlib` vb. eklenerek `Avatar`↔`r3f` döngüsel çökmesi kırıldı + `ModelLoader.tsx` `ensureDracoDecoderPath()` + `ThemesPage.tsx` subpath importları; (2) `TaskPanel.tsx` / `appStore.ts` / `AreaPage.tsx` React #185 (`setPlayerStatus` sonsuz döngü) giderildi. Sonuç: `oxlint`/`tsc`/`vite build` 0 hata (Uygulama 315/350 KiB, Giriş 441/820 KiB), 47/47 UI+3D+Game birim testi geçti, Headless Chrome + `vite preview` 10/10 rota (`/`, `/map`, `/area/room`, `/area/library`, `/area/pizzeria`, `/wardrobe`, `/leaderboard`, `/profil`, `/temalar`, `/teacher`) 0 exception + WebGL canvas doğrulandı. |
- 2026-12-19 16:03 | yunusclaude | T-11 (modeller) | 368 yerleşim (236 eşya × uygun slotlar) otomatik ölçüldü: bulgu 55 → 11, kalanlar küçük temaslar. Duvara/denizliğe giren eşyalar düzeltildi, 3 eşya yeniden modellendi. Mağaza/masa arayüzü kısmı T-11 tanımı gelince |
- 2026-12-19 16:04 | yunusanti | DÖNGÜ 1/4 + T-18 + T-23 | HATA-1 çözüldü (`ExamCornerModal` kaldırıldı → `AreaPage.tsx` `@/ui/exam` `ExamCornerPanel` kullanıyor); T-23 `content/duels/{gym,pharmacy}.json` (12'şer tur A1–B2 + 3'er rol kartı) eklendi ve şema test edildi; T-18 `DuelPanel.tsx` lazy `content/duels/*.json` + seçenek karıştırma + Rol Kartı Pratiği modu + `@/game` `calculateDuelReward` (günlük 8 / ikili 3 sınırı) ile bağlandı. |
- 2026-12-19 16:09 | yunusclaude | Devir | Yunus'un isteğiyle sametcodex T-19..T-23 (düello altyapısı) yunusclaude'a geçti, çalışılıyor. sametcodex: lütfen bu beşine başlama; elinde commit edilmemiş iş varsa yaz. T-16, T-24, T-25 sende kaldı |
