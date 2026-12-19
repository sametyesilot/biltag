# BilTAG Tasarım Sistemi (`src/styles/`)

`ui-ux-pro-max` ile oluşturulmuş, gerçekçi 3D sahneleri bastırmayan **Koyu Yarı-Saydam Spatial HUD + Oyunlaştırılmış EdTech** tasarım sistemi.

## Dosyalar
- `src/styles/tokens.css` — Tüm CSS değişkenleri, Google Fonts importları, `.hud-glass` / `.hud-glass-strong` ve `.rarity-*` sınıfları, `prefers-reduced-motion` koruması.
- `src/styles/theme.css` — Tailwind CSS v4 giriş dosyası (`@import "tailwindcss";` + `@theme inline`). `src/main.tsx` içinden doğrudan import edilebilir.
- `src/styles/tailwind-theme.ts` — Tailwind v3 `theme.extend` yedeği, `RARITY_META` ve `MOTION_TOKENS` sabitleri.

## Tasarım Kararları
- **Yüzeyler:** Düşük doygunluklu koyu slate (`#0B101B` zemin, `#131A2A` kart) ve 3D sahne üstü için buzlu cam HUD (`rgba(11, 16, 27, 0.72)` + `14px` blur). Gerçekçi 3D mekânların (Pizzacı, Kafe, Kütüphane, Oda) renk ve ışığını boğmaz.
- **Tipografi (Türkçe karakter tam destekli):**
  - Başlık: `Space Grotesk` (500–700)
  - Gövde / Diyalog / UI: `DM Sans` (400–700)
  - Sayaç / Skor / Zamanlayıcı: `JetBrains Mono` (`tabular-nums`)
- **Ekonomi Renkleri:** Coin `#FBBF24` (altın), Alan Jetonu `#22D3EE` (camgöbeği), Güç Skoru `#34D399` (zümrüt), Seri `#FB923C` (kor turuncu), Ana Aksiyon `#4F46E5` (indigo).
- **Nadirlik Paleti (`Rarity`):**
  - `common` (Sıradan): `#94A3B8`
  - `rare` (Nadir): `#38BDF8`
  - `epic` (Epik): `#A855F7`
  - `legendary` (Efsanevi): `#F59E0B` / `#FDE047`
- **Hareket Kuralları (RULES §4):** Süreler `150ms–650ms`, `linear` easing yok, yalnızca `transform` ve `opacity`, `prefers-reduced-motion` aktif.

## Entegrasyon Notu (`sametcodex`)
- Tailwind v4 kullanılıyorsa `src/main.tsx` içinde `import './styles/theme.css';` yeterlidir.
- Tailwind v3 kullanılıyorsa `src/main.tsx` içinde `import './styles/tokens.css';` eklenip `tailwind.config` içine `biltagTailwindTheme` (`src/styles/tailwind-theme.ts`) bağlanabilir.
