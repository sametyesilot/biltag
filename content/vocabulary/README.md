# Seviyeli Kelime Listesi

11 yaşam alanı için A1–C2 arası 721 kelime. Kelimeler alan dosyalarındaki `vocabulary[]` ile çakışmaz.
Uygulamada: oda → Mentor → Anahtar Kelimeler (`src/ui/mentor/LevelWords.tsx`); kaynaklar listenin altında ve kartlarda gösterilir.

| Alan | Kaynak |
| :--- | :--- |
| `en`, `pos`, `level` | CEFR-J Wordlist 1.5; C1-C2: Octanove Vocabulary Profile 1.0 (seviye elle atanmadı) |
| `tr` | BilTAG (elle yazıldı) |
| `example`, `exampleTr`, `tatoeba` | Tatoeba cümlesi, Türkçesi; cümle numaraları ve yazarları (`enBy`, `trBy`) |
| `voa?` | Kelimenin geçtiği VOA dersi: replik, ders adı, bağlantı |

## Kaynak gösterme (zorunlu)

- **CEFR-J:** "The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies." Veri: [Open Language Profiles](https://github.com/openlanguageprofiles/olp-en-cefrj). Kaynak gösterilerek ticari kullanım dahil ücretsiz.
- **Octanove (C1-C2 seviyeleri):** Octanove Vocabulary Profile C1/C2 1.0, Octanove Labs; aynı depo, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- **Tatoeba:** Cümleler [tatoeba.org](https://tatoeba.org), [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/), değiştirilmedi. Cümle sayfası: `https://tatoeba.org/sentences/show/<numara>`. Ses alınmadı (lisansı kişiye göre değişir).
- **VOA Learning English:** Replikler [learningenglish.voanews.com](https://learningenglish.voanews.com), Let's Learn English; kamu malı, kaynak gösterilir. Fotoğraf, ses ve video alınmadı.

## Yeniden üretme

`python3 scripts/content/vocabulary/build.py <ham_klasör>` (ham dosyalar betiğin başında yazılı). JSON'ları elle değiştirme:
kelime eklemek için `candidates.txt`, cümle değiştirmek için `overrides.json`.
Sonradan eklenenler `[alan +]` bölümlerinde durur; önceki kelimeleri ve cümleleri değiştirmez. Ardından `npm run voice`.
C1-C2 kelimeleri `[alan ++]` bölümlerindedir, alan başına seviyede 5 kelime; ses kaydı yok, tarayıcı sesiyle okunur (`scripts/voice/collect.mjs`, `advanced`).
