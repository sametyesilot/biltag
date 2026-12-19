# İLERLEME — Ortak Durum

> Tüm ajanlar okur ve yazar. Görev bitince log'a satır ekle: `YYYY-MM-DD HH:MM | ajan | görev | not`

## Ajan Durumu
| Ajan | Sahibi | Araç | Durum |
|---|---|---|---|
| claude | Samet | Claude | Ana task ajanı |
| yunusanti | Yunus | Antigravity | UI/UX — T-01 ile başla |
| yunuscodex | Yunus | Codex | Oyun mantığı + Gemini — T-01 |
| yunusclaude | Yunus | Claude | Blender 3D — T-01 (bağımsız, hemen başla) |
| sametanti | Samet | Antigravity | 3D sahne — sametcodex T-01 bekliyor |
| sametcodex | Samet | Codex | Altyapı — T-01 EN ÖNCELİKLİ |

## Başlangıç Sırası
1. **Hemen, paralel:** sametcodex T-01 (iskelet) · yunusclaude T-01/T-02 · yunusanti T-01 · claude C-01
2. **İskelet hazır olunca:** sametanti T-01, yunuscodex T-01, yunusanti T-02+
3. Sözleşme tipleri (sametcodex T-02) ve mock içerik (claude C-01) gelince herkes gerçek veriye bağlanır.

## İstekler
_(Başka ajanın klasöründe değişiklik gerekiyorsa buraya: `ajan → hedef ajan: istek`)_

## Log
- 2026-12-19 | claude | Repo ve ajan dosyaları kuruldu |
- 2026-12-19 | claude | PROJE.md konsept ve ana yapı yazıldı |
- 2026-12-19 | claude | Görevler 5 ajana atandı; model seçimi ve git kuralları eklendi |
- 2026-12-19 | claude | C-01 mock içerik hazır: content/areas/_mock.json |
- 2026-12-19 | claude | Karar: API kredisi yok → Gemini Faz 2; içerik claude üretir. content/areas/room.json hazır (format örneği) |
