# BilTAG Tasarım Sistemi (`src/styles/`)

Giriş sayfasının (`src/pages/landing/`) dili uygulamanın içinde de geçerlidir: düz koyu zemin, büyük sıkı yazı, beyaz ana düğme, çerçevesiz sayılar, odaların kendi görüntüleri.

## Dosyalar
- `src/styles/tokens.css` — Tüm CSS değişkenleri, Google Fonts importları, `.hud-glass` / `.hud-glass-strong` ve `.rarity-*` sınıfları, `prefers-reduced-motion` koruması.
- `src/styles/theme.css` — Tailwind CSS v4 giriş dosyası (`@import "tailwindcss";` + `@theme inline`). `src/main.tsx` içinden doğrudan import edilebilir.
- `src/styles/tailwind-theme.ts` — Tailwind v3 `theme.extend` yedeği, `RARITY_META` ve `MOTION_TOKENS` sabitleri.

## Tasarım Kararları
- **Zemin:** `.bg-day` ve menü sayfalarında `<DayBackdrop area="…" />` (arkada sabit bir oda görüntüsü, kaydıkça kararır). Günün Rotası halkasında `.day-horizon`: renk öndeki mekânın saatinden gelir (`src/ui/daySky.ts`). Bulanık renk lekesi, mor düğme, başlık üstü etiket ve yıldız simgesi kullanılmaz.
- **Ortak parçalar:** `src/ui/PageHeader.tsx` (`PageHeader`, `Stat`, `chip`, `cta`). Yeni sayfa bunlarla başlar.
- **Ana düğme:** beyaz zemin, `#14102a` yazı. İkincil: `bg-white/10`. Seçili süzgeç de beyazdır.
- **Liste:** iç içe kart yerine ince çizgiyle ayrılmış satırlar.
- **Tipografi:** tek aile, `Geist Variable`; büyük başlık `.display`; sayılar `tabular-nums`. Disleksi modunda Atkinson Hyperlegible.
- **Ekonomi Renkleri:** Coin `#FBBF24` (altın), Alan Jetonu `#22D3EE` (camgöbeği), Güç Skoru `#34D399` (zümrüt), Seri `#FB923C` (kor turuncu).
- **Nadirlik Paleti (`Rarity`):**
  - `common` (Sıradan): `#94A3B8`
  - `rare` (Nadir): `#38BDF8`
  - `epic` (Epik): `#A855F7`
  - `legendary` (Efsanevi): `#F59E0B` / `#FDE047`
- **Hareket Kuralları (RULES §4):** Süreler `150ms–650ms`, `linear` easing yok, yalnızca `transform` ve `opacity`, `prefers-reduced-motion` aktif.

## Entegrasyon Notu (`sametcodex`)
- Tailwind v4 kullanılıyorsa `src/main.tsx` içinde `import './styles/theme.css';` yeterlidir.
- Tailwind v3 kullanılıyorsa `src/main.tsx` içinde `import './styles/tokens.css';` eklenip `tailwind.config` içine `biltagTailwindTheme` (`src/styles/tailwind-theme.ts`) bağlanabilir.
