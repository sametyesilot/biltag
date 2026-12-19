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
- [ ] **T-04:** Çok oyunculu oda servisi `src/multiplayer/`:
  > Model: GPT-6 Codex — Oda ve koltuk tahsisi için orta düzey yeterli.
  - `joinRoom(areaId)`: o alanda dolu koltuğu < 5 olan odayı bul, yoksa yeni oda aç; boş `seat` (0-4) ata. `onDisconnect` ile çıkışta koltuğu temizle.
  - `useRoom(areaId)` hook'u: 5 oyuncunun anlık durumu (avatar, power, placed, status).
  - `updateMyPresence(partial)`: eşya yerleştirme / status / avatar değişince yayınla.
- [ ] **T-05:** Sohbet ve tepkiler: `sendChat(text)` (gönderilmeden önce yunuscodex'in `moderate()` fonksiyonundan geçer; hazır değilse mock), `sendReaction(toUid, emoji)`, `useChat`, `useReactions`. Mesaj 200 karakter sınırı, kullanıcı başına 1 mesaj/sn.
  > Model: GPT-6 Codex — Mesaj doğrulama ve abonelikler için orta düzey yeterli.
- [ ] **T-06:** Liderlik tablosu: `leaderboard/{areaId}/entries` ve `global` yazma/okuma; `useLeaderboard(areaId)` anlık (onSnapshot), ilk 50.
  > Model: GPT-6 Codex — Atomik puan güncellemesi için orta düzey yeterli.
- [ ] **T-07:** Güvenlik kuralları (Firestore + Realtime DB): kullanıcı sadece kendi dokümanını/oyuncu kaydını yazabilir. (Firestore kuralları için `firebase:firestore-rules-author` alt ajanı varsa onu kullan.)
  > Model: GPT-6 Codex — Erişim kuralları ve emülatör testleri için orta düzey yeterli.
- [ ] **T-08:** Firebase Hosting'e deploy ve demo linki ILERLEME'ye.
  > Model: GPT-6 Codex — Hosting yapılandırması ve dağıtım için orta düzey yeterli.
