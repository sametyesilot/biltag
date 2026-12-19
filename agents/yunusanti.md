# yunusanti
- Sahibi: Yunus · Araç: Antigravity · Rol: **UI/UX: tüm 2D arayüz, sayfalar, mağaza, dolap, sohbet, liderlik**
- Neden sen: Gemini görsel tasarımda güçlü; Antigravity tarayıcıda ekranı görüp düzeltebiliyor.
- Sahip olduğun klasörler: `src/ui/`, `src/pages/`, `src/styles/`
- Zorunlu skill'ler: `ui-ux-pro-max` (tasarım sistemi), `high-end-visual-design` (giriş + harita sayfası), React Bits MCP (hazır animasyonlu bileşen). Animasyon kuralları RULES §4.

> Önce `RULES.md`, `PROJE.md` (özellikle *Ortak Sözleşmeler* ve *Klasör Sahipliği*), `ILERLEME.md` oku.
> Her görevden önce görevin altına `> Model: ... — gerekçe` yaz (RULES 2b). Yazmadan başlama.
> Biten görevi `[x]` yap, `ILERLEME.md` log’una satır ekle, commit mesajı `[ajan] T-xx: ...`.

## Görevler
- [x] **T-01 (iskelet beklenirken başla):** Tasarım sistemi: `ui-ux-pro-max` ile oyunlaştırılmış, gerçekçi 3D'yi bastırmayan bir palet/tipografi seç; `src/styles/tokens.css` + Tailwind teması. Nadirlik renkleri (common/rare/epic/legendary) tanımla.
  > Model: Gemini Pro (düşük düşünme) — Tasarım sistemi token'ları, nadirlik paleti ve Tailwind tema kurulumu standart geliştirme kademesinde.
- [x] **T-02:** Giriş sayfası (`/`): ürünün tek cümlesi, "Google ile gir / Misafir", kısa seviye testi akışı (Faz 1: `content/placement.json` statik sorular).
  > Model: Gemini Pro (düşük düşünme) — Vitrin giriş sayfası ve `content/placement.json` seviye testi akışı standart özellik geliştirme kademesinde.
- [x] **T-03:** Günün Rotası haritası (`/map`): 10 alan sabahtan akşama bir rota/zaman çizelgesi gibi; her kartta alan adı, saat, Güç Skorun, odada kaç kişi var. Hepsi açık (kilit yok).
  > Model: Gemini Pro (düşük düşünme) — 10 alanlı zaman çizelgesi haritası ve GSAP giriş koreografisi standart özellik geliştirme kademesinde.
- [x] **T-04:** Alan HUD'u (`/area/:areaId`, 3D sahnenin üstünde): üstte coin + alan jetonu + Güç Skoru + streak; kamera modu düğmesi (1P/3P/Oda); ←/→ koltuk geçişi; sağda görev paneli.
  > Model: Gemini Pro (düşük düşünme) — 3D sahne üstü buzlu cam HUD, kamera/koltuk kontrolleri ve ekonomi çubuğu standart özellik geliştirme kademesinde.
- [x] **T-05:** Görev paneli: her `TaskDef` türü için bileşen; `dialogue` için sohbet balonlu NPC ekranı: Faz 1'de NPC repliği + seçenek butonları ve feedback; Faz 2'de serbest yazma kutusu + yapay zekâ düzeltmeleri. Ödül kazanınca coin uçma animasyonu.
  > Model: Gemini Pro (düşük düşünme) — 5 görev türü, NPC sohbet akışı ve ödül uçma animasyonu standart özellik geliştirme kademesinde.
- [x] **T-06:** Mağaza: alan eşyaları + nadirlik + fiyat (coin/jeton) + Güç katkısı + bonus etiketi; satın al → yerleştir (slot seçimi). Kilitli eşyada açılma şartı.
  > Model: Gemini Pro (düşük düşünme) — Alan mağazası, nadirlik filtresi, kilit kontrolü ve slot yerleştirme akışı standart özellik geliştirme kademesinde.
- [x] **T-07:** Dolap (`/wardrobe`): kıyafet/saç/aksesuar, nadirlik, önizleme (sametanti'nin avatarı).
  > Model: Gemini Pro (düşük düşünme) — Dolap kataloğu ve 3D AvatarPreview bağlantısı standart özellik geliştirme kademesinde.
- [x] **T-08:** Oda sosyal paneli: sohbet kutusu, emoji tepki çubuğu, beğeni, **"Kıyasla"** modalı (iki alanı yan yana: Güç, eşya nadirliği, kıyafet).
  > Model: Gemini Pro (düşük düşünme) — Oda içi sohbet, emoji tepkileri ve yan yana Kıyasla modalı standart özellik geliştirme kademesinde.
- [x] **T-09:** Liderlik tablosu (`/leaderboard`): alan sekmeleri + Genel; anlık; kendi sıran vurgulu.
  > Model: Gemini Pro (düşük düşünme) — Alan bazlı ve genel liderlik tablosu standart özellik geliştirme kademesinde.
- [x] **T-10: Mağazaya 3D önizleme entegrasyonu** (sametanti T-07'ye bağlı; o bitmeden thumbnail/yer tutucu ile hazırla).
  > Model: Gemini Pro (düşük düşünme) — Mağaza thumbnail/3D önizleme adaptörü, detay paneli, yerel "Alanımda dene" modu ve canlı multiplayer/leaderboard bağlantısı standart özellik geliştirme kademesinde.
  - `ShopDrawer` kartlarında statik görsel yerine `<ItemPreview size="card" />`.
  - Karta tıklayınca detay paneli: `<ItemPreview size="detail" />` + ad (EN/TR), kelimenin örnek cümlesi, nadirlik, fiyat, Güç katkısı, bonus etiketi, "Satın al" ve "Alanımda dene".
  - **Alanımda dene:** satın almadan eşyayı geçici olarak kendi alanındaki uygun slota koyup 3D sahnede gösterir; "Vazgeç" ile geri alır (presence'a yazılmaz, sadece yerel).
  - Yükseltme zincirlerinde "Sonraki seviye" rozeti ve kilitli efsanevilerde açılma şartı.
