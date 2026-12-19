# sametcodex
- Sahibi: Samet · Araç: Codex · Rol: **Altyapı + Firebase + Çok oyunculu**
- **Ek rol: Yedek task ajanı** (RULES §3 *Yedek Devir Kuralı*). "sametcodex task moduna geç" denince görev dağıtımını claude'dan devralırsın; o zamana kadar kendi görevlerine devam.
- Neden sen: Codex backend mantığı, yapılandırma ve veri katmanında hızlı ve tutarlı.
- Sahip olduğun klasörler: kök config, `src/main.tsx`, `src/App.tsx`, `src/types/`, `src/firebase/`, `src/multiplayer/`, `firebase.json`, `*.rules`

> Önce `RULES.md`, `PROJE.md` (özellikle *Ortak Sözleşmeler* ve *Klasör Sahipliği*), `ILERLEME.md` oku.
> Her görevden önce görevin altına `> Model: ... — gerekçe` yaz (RULES 2b). Yazmadan başlama.
> Biten görevi `[x]` yap, `ILERLEME.md` log’una satır ekle, commit mesajı `[ajan] T-xx: ...`.

## Görevler
- [x] **T-01 (EN ÖNCELİKLİ — herkes bunu bekliyor, ilk 30 dk):** Proje iskeleti.
  > Model: GPT-6 Codex — Standart Vite kurulumu ve yönlendirme için orta düzey yeterli.
  - `npm create vite@latest` → React + TypeScript, repo köküne. Tailwind v4, React Router, `three`, `@react-three/fiber`, `@react-three/drei`, `firebase`, `motion gsap @gsap/react animejs` kur.
  - shadcn init + `components.json` içine React Bits registry'sini ekle (KURULUM.md §3).
  - PROJE.md'deki klasörleri boş `index.ts` ile oluştur; `.env.example` (Firebase config + `VITE_` anahtar isimleri, değersiz); `.gitignore`'da `.env*` (`.env.example` hariç).
  - Router iskeleti: `/` giriş, `/map` günün rotası, `/area/:areaId` alan, `/leaderboard`, `/wardrobe`. Sayfa bileşenleri yunusanti'nin `src/pages/` klasöründen import edilir; şimdilik placeholder koy.
  - `npm run build` çalışıyor olmalı. Push et ve ILERLEME'ye "İSKELET HAZIR" yaz.
- [x] **T-02:** `src/types/` → PROJE.md *Ortak Sözleşmeler*'deki tüm tipleri birebir yaz ve export et.
  > Model: GPT-6 Codex — Mevcut sözleşmenin TypeScript tiplerine aktarımı için düşük düzey yeterli.
- [x] **T-03:** Firebase: `src/firebase/` init (Auth, Firestore, Realtime DB, AI Logic). Auth: Google ile giriş + misafir (anonim) giriş. İlk girişte `users/{uid}` dokümanı oluştur (coin: 100, level: null).
  > Model: GPT-6 Codex — Oturum ve profil işlemleri için orta düzey yeterli.
  - Firebase projesini Samet ile birlikte oluştur; config'i `.env.local`'a Samet koyar.
- [x] **T-04:** Çok oyunculu oda servisi `src/multiplayer/`:
  > Model: GPT-6 Codex — Oda ve koltuk tahsisi için orta düzey yeterli.
  - `joinRoom(areaId)`: o alanda dolu koltuğu < 5 olan odayı bul, yoksa yeni oda aç; boş `seat` (0-4) ata. `onDisconnect` ile çıkışta koltuğu temizle.
  - `useRoom(areaId)` hook'u: 5 oyuncunun anlık durumu (avatar, power, placed, status).
  - `updateMyPresence(partial)`: eşya yerleştirme / status / avatar değişince yayınla.
- [x] **T-05:** Sohbet ve tepkiler: `sendChat(text)` (gönderilmeden önce yunuscodex'in `moderate()` fonksiyonundan geçer; hazır değilse mock), `sendReaction(toUid, emoji)`, `useChat`, `useReactions`. Mesaj 200 karakter sınırı, kullanıcı başına 1 mesaj/sn.
  > Model: GPT-6 Codex — Mesaj doğrulama ve abonelikler için orta düzey yeterli.
- [x] **T-06:** Liderlik tablosu: `leaderboard/{areaId}/entries` ve `global` yazma/okuma; `useLeaderboard(areaId)` anlık (onSnapshot), ilk 50.
  > Model: GPT-6 Codex — Atomik puan güncellemesi için orta düzey yeterli.
- [x] **T-07:** Güvenlik kuralları (Firestore + Realtime DB): kullanıcı sadece kendi dokümanını/oyuncu kaydını yazabilir. (Firestore kuralları için `firebase:firestore-rules-author` alt ajanı varsa onu kullan.)
  > Model: GPT-6 Codex — Erişim kuralları ve emülatör testleri için orta düzey yeterli.
- [x] **T-08:** Firebase Hosting'e deploy ve demo linki ILERLEME'ye.
  > Model: GPT-6 Codex — Hosting yapılandırması ve dağıtım için orta düzey yeterli.
- [x] **T-09 (yunuscodex'ten devir — öncelikli):** Görev motoru `src/game/tasks.ts` (birim testli).
  > Model: GPT-6 Codex — Yanıt ve diyalog kuralları için orta düzey muhakeme yeterli.
  - `checkAnswer(task, answer)`: choice/listening → index; objectName/fillBlank → büyük/küçük harf, baş/son boşluk, noktalama ve kesme işareti toleranslı (`I'm` = `I am` dahil) eşleşme.
  - `dialogue`: `createDialogueRunner(task)` → `{ step, npcLine, choices, choose(i) → { correct, feedback, done } }`. Yanlışta aynı adımda kalır; 3 adım doğru → `done`.
  - Senaryo ilerlemesi: `nextTask(scenario, completed)`; senaryo bitince `completedScenarios`'a ekle.
  - Ödül: `reward`'ı yunuscodex'in `applyBonuses()`'ından geçir (hazır değilse bonusuz döndür, TODO bırak).
  - yunusanti'nin `src/ui/TaskPanel.tsx` arayüzünün beklediği imzaya uy (önce o dosyayı oku).
- [x] **T-10 (yunuscodex'ten devir):** `useAreaProgress(areaId)` hook'u `src/game/progress.ts`.
  > Model: GPT-6 Codex — Atomik ilerleme ve eşzamanlı değişiklikler için orta düzey muhakeme yeterli.
  - Firestore `users/{uid}/areas/{areaId}` oku/yaz (tokens, power, placed, owned, completedScenarios), `users/{uid}.coin`.
  - Görev ödülü → coin/token ekle (transaction); satın alma/yerleştirme → yunuscodex'in `buyItem`/`placeItem`/`computePower`'ını çağır (hazır değilse basit yerel sürüm, TODO).
  - Her değişiklikte liderlik tablosu (`leaderboard/{areaId}` + `global`) ve `updateMyPresence({ power, placed, status })`.
  - Bitince ShopDrawer ve TaskPanel'in mock verisini gerçek hook'a bağlamak için yunusanti'ye *İstekler*'e not yaz.

### Tema Görevleri (PROJE.md → *Tema Eşleme*) — kapsam: hafif ama demoda görünür olsun
- [x] **T-11 (1.03 Çevrimdışı mod):** `src/offline/`: PWA (`vite-plugin-pwa`): `content/`, thumbnail'lar ve ziyaret edilen alanların `.glb`'leri önbelleğe; Firestore offline persistence; çevrimdışıyken görev çözülebilir, ilerleme kuyruğa yazılır, bağlantı gelince senkron. Üstte "Çevrimdışısın — ilerlemen kaydediliyor" bandı için `useOnlineStatus()` export et.
  > Model: GPT-6 Codex — Önbellek ve gecikmeli senkronizasyon için orta düzey muhakeme yeterli.
- [x] **T-12 (3.01/3.02 + 2.05):** `src/teacher/`: `classes/{code}` (öğretmen uid, öğrenci uid listesi), öğrencinin sınıfa kodla katılması; öğretmen için öğrenci özeti sorgusu; **risk** = 3+ gün girmemiş. Veli raporu: öğrenci "paylaş" deyince `reports/{token}` (salt-okunur haftalık özet). Güvenlik kurallarına ekle.
  > Model: GPT-6 Codex — Sınıf ve rapor erişim kuralları için orta düzey muhakeme yeterli.
- [x] **T-13 (1.05 Güvenli oda + 2.04 Akran mentor):** Sohbette engelle/şikâyet et (`rooms/.../reports`), engellenen kişinin mesajı gizlenir; "sadece arkadaşlar" özel oda (davet kodu). Akran mentor: A2+ oyuncu odadaki A1 oyuncunun görevine "ipucu gönder" diyebilir → ikisine de bonus coin, mentora rozet sayacı.
  > Model: GPT-6 Codex — Özel oda ve çift taraflı ödül doğrulaması için orta düzey muhakeme yeterli.

### Sprint 2 (claude, 2026-12-19) — `> Model:` satırını yazmadan başlama
- [x] **T-14 (ÖNCELİK 1 — yunuscodex T-07/T-08 ve öğretmen paneli bekliyor):** `src/firebase/stats.ts` + kurallar: `users/{uid}/stats/summary`. API: `recordTaskResult({ areaId, taskType, correct, word? })` (`progress.completeTask`/hata yolundan çağrılır, çevrimdışı kuyruğa dahil, `teacher.recordMistake` ile birleşik), `useUserStats()` → `{ byType: Record<'listening'|'vocabulary'|'dialogue'|'reading', {ok,total}>, wrongWords: {word,count,lastAt,nextReviewAt}[], lastActiveAt }`. Tipi `src/types/`'a ekle; *İstekler*'e yunuscodex için not düş. Emülatör testi.
  > Model: GPT-6 Codex — İstatistiklerin atomik güncellenmesi için orta düzey yeterli.
- [x] **T-15 (sametanti T-12 hazır):** `App.tsx` rotaları `/temalar`, `/profil`; `/ayarlar` gerekiyorsa yunusanti ile.
  > Model: GPT-6 Codex — Rotaların bağlanması için orta düzey yeterli.
- [ ] **T-16:** Canlı doğrulama + deploy (**Samet onayı alınmadan deploy etme**): kurallar + hosting; misafir giriş → görev → mağaza → sıralama; iki tarayıcıyla çok oyunculu oda (5 koltuk, sohbet, engelle); PWA/çevrimdışı. Bulguları *İstekler*'e ve ilgili ajana yaz.
  > Model: GPT-6 Codex — Yerel emülatör ve tarayıcı kontrolleri için orta düzey yeterli.
- [x] **T-17:** Performans: route bazlı lazy-load (three/R3F ayrı chunk), bundle analizi, ilk yükleme bütçesi; sametanti `performanceUtils` ile çakışma yok.
  > Model: GPT-6 Codex — Paket boyutu ve yükleme analizi için orta düzey yeterli.

### Sprint 2 — İstekler (yunuscodex T-06/07/08)
- [x] Alan ziyaretlerini, tozu, uyarlamalı tekrar geçmişini ve ilk geri dönüş ödülünü ilerleme servisine bağla.
  > Model: GPT-6 Codex — Eşzamanlı ödül ve kayıt testleri için orta düzey yeterli.
