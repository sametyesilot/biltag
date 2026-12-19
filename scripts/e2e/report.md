# BilTAG E2E Duman Testi & 3D Performans Raporu (T-30, T-32)

- Tarih: 2026-12-19T13:10:08.019Z
- Hedef URL: http://127.0.0.1:4174
- Toplam Rota: 17 · Başarılı: 17

## 1. Rota Duman Testi (T-30)

| Rota | Durum | Metin Uzunluğu | Canvas | Hata |
| :--- | :--- | :---: | :---: | :--- |
| `/` | ✅ OK | 866 | Hayır | Yok |
| `/map` | ✅ OK | 1965 | Hayır | Yok |
| `/area/room` | ✅ OK | 554 | Evet | Yok |
| `/area/kitchen` | ✅ OK | 552 | Evet | Yok |
| `/area/transit` | ✅ OK | 593 | Evet | Yok |
| `/area/school` | ✅ OK | 562 | Evet | Yok |
| `/area/library` | ✅ OK | 672 | Evet | Yok |
| `/area/cafe` | ✅ OK | 586 | Evet | Yok |
| `/area/pizzeria` | ✅ OK | 620 | Evet | Yok |
| `/area/market` | ✅ OK | 561 | Evet | Yok |
| `/area/gym` | ✅ OK | 620 | Evet | Yok |
| `/area/pharmacy` | ✅ OK | 610 | Evet | Yok |
| `/leaderboard` | ✅ OK | 859 | Hayır | Yok |
| `/wardrobe` | ✅ OK | 1532 | Evet | Yok |
| `/teacher` | ✅ OK | 1454 | Hayır | Yok |
| `/temalar` | ✅ OK | 4274 | Hayır | Yok |
| `/profil` | ✅ OK | 559 | Hayır | Yok |

## 2. 3D Performans Ölçümü (T-32)

- Sahne: `/area/room`
- Ölçülen Ortalama FPS (2 sn): **60 FPS** (121 kare, 1 Canvas)
- Hedef Bütçe (≥ 40 FPS): ✅ Hedefin üzerinde

## 3. `--disable-gpu` & Emülatör Kontrolleri

- `--disable-gpu --disable-webgl` ile `/area/room`: WebGL=Kapalı, Canvas=Hayır (2D Hafif Mod), Sayfa Metin=453 karakter (✅ Hafif Mod aktif)
- Yerel Firebase Emülatörü (Düello 2-istemci akışı): ⏭️ ATLANDI (yerel emülatör çalışmıyor)
