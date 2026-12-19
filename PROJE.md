# PROJE — Genel Tanım (CANLI DOKÜMAN)

> Bu dosya sürekli güncellenir. Ajanlar her işe başlamadan **tamamını** tekrar okur.
> `[KARAR BEKLİYOR]` etiketli maddeler henüz kesinleşmedi: bunlara göre kod yazma, ana ajana sor.

## Hackathon Bağlamı
- Tema: Yapay zekâ ile eğitimde eşitlik. Ana odak **Alt Tema 2 — Her Öğrenciye Kendi Yolu** (diğer alt temalara da dokunulabilir).
- Odak sorusu: *Öğrenci nasıl başarılı olur ve sistemden kopmaz?*
- Süre: **1 gün**. Önce **web**, zaman kalırsa mobil.

## Ürün — Tek Cümle
İngilizceyi **gerçek hayatı sanala taşıyarak** öğreten, çok oyunculu, 3D bir platform: Kullanıcılar gerçek mekânların (oda/setup, okul, kütüphane, pizzacı...) sanal kopyalarında İngilizce görevler çözer, kazandıkları puanlarla kendi alanlarını ve karakterlerini geliştirir, aynı sunucudaki diğer oyuncularla anlık olarak kıyaslanıp yarışır.

## Temel Fikir
- Dopamin kaynağı: **gözle görülen fiziksel ilerleme.** Her alan başta boştur (setup'ta sadece masa), kullanıcı çözdükçe doldurur ve güçlendirir.
- Sadece Duolingo tipi soru (boşluk doldurma vb.) **değil**: gerçek hayat senaryoları (sipariş verme, kitap ödünç alma, sınıfta konuşma...) üzerinden öğrenme.
- Hırs döngüsü: çöz → puan kazan → eşya/kıyafet al → başkalarıyla kıyasla → daha çok çöz.

## Sanal Alanlar
Her alanın **kendine özgü soruları/senaryoları** ve **kendine özgü mağaza eşyaları** vardır.

| # | Alan | Gerçek hayat senaryosu (örnek) | Mağaza eşyası (örnek) |
|---|---|---|---|
| 1 | **Setup / Çalışma Odası** | Kendini tanıtma, günlük rutin, teknoloji kelimeleri | Monitör, klavye, lamba, bitki, sandalye, poster |
| 2 | **Okul / Sınıf** | Derste soru sorma, ödev konuşma, öğretmenle diyalog | Sıra, tahta, harita, kalemlik, dolap |
| 3 | **Kütüphane** | Kitap ödünç alma, okuma-anlama, sessiz çalışma diyaloğu | Kitaplık, kitaplar, okuma lambası, koltuk |
| 4 | **Pizzacı** | Sipariş verme/alma, menü okuma, ödeme, şikâyet | Fırın, tezgâh, tabela, masa-sandalye, malzeme rafı |
| 5 | **Kafe** | Kahve siparişi, küçük sohbet (small talk) | Kahve makinesi, bar taburesi, vitrin |
| 6 | **Mutfak (Ev)** | Tarif okuma, ölçü birimleri, yemek fiilleri | Buzdolabı, ocak, tencere seti |
| 7 | **Market** | Alışveriş listesi, fiyat sorma, miktarlar | Raf, kasa, sepet, ürün dizisi |
| 8 | **Havalimanı** | Check-in, pasaport kontrolü, anons dinleme | Bavul, bilet bankosu, kalkış ekranı |
| 9 | **Otel Resepsiyonu** | Rezervasyon, oda şikâyeti, yol tarifi | Resepsiyon masası, anahtar panosu |
| 10 | **Doktor / Eczane** | Şikâyet anlatma, ilaç talimatı okuma | Muayene masası, ilaç rafı |

**1 günlük demo kapsamı (MVP):** `[KARAR BEKLİYOR]` Öneri → **Setup, Pizzacı, Kütüphane** (3 alan). Diğerleri vitrinde "yakında" kilitli kart olarak görünür.

## Görev (Soru) Türleri
Alan senaryosuna bağlı, karışık türler:
- **Diyalog / rol yapma:** Yapay zekâ karakteri (garson, kütüphaneci, öğretmen) ile yazılı ya da sesli konuşma; yapay zekâ cevabı puanlar.
- **Senaryo seçimi:** "Pizzanı soğuk getirdiler, ne dersin?" → en doğal cevabı seç.
- **Nesne tanıma:** Alandaki 3D eşyaya tıkla → İngilizcesini söyle/yaz.
- **Dinleme:** Anons/sipariş dinle → doğru bilgiyi seç.
- **Klasik (az oranda):** Boşluk doldurma, kelime eşleştirme.
- **Kişiselleştirme:** Başta kısa seviye testi; yapay zekâ zayıf olunan konuya göre görev seçer (Alt Tema 2 bağlantısı).

## Ekonomi
- **Ortak puan — Coin:** Her alanda kazanılır, **her alanın** mağazasında harcanır.
- **Alan puanı — her alana özel jeton** (ör. Pizza Dilimi, Kitap Ayracı, Setup Çipi): Sadece o alanda kazanılır ve **sadece o alanın** mağazasında harcanır. Nadir/özel eşyalar alan puanı ister.
- Görev zorluğu ve doğruluğu ↔ kazanılan puan. Seri (streak) bonusu.

### Eşyaların Etkisi (ana ajan kararı)
- **Eşyaların çoğu kozmetiktir** ve alanın **Güç Skoru**'nu artırır (kıyaslama bu skorla yapılır). Nadirlik: Sıradan / Nadir / Epik / Efsanevi.
- **Az sayıda "işlevsel" eşya** küçük, sınırlı bonus verir (oyunu satın alınabilir hâle getirmemek için):
  - Masa lambası → o alanda **+%10 alan puanı**
  - Duvar saati → zamanlı sorularda **+5 sn**
  - Kitaplık → günde **1 ipucu** hakkı
  - Kahve makinesi → seri bozulduğunda **1 kez koruma**
  - Kural: Toplam bonus bir alanda **en fazla %25**; bonuslar birikerek sınırsız büyümez.
- **Kilitli eşyalar:** Bazı eşyalar puanla değil başarıyla açılır (7 gün seri, alan ünitesini bitirme vb.).

## Karakter ve Kıyafet Dolabı
- Her oyuncunun 3D avatarı var. Dolap: kıyafet, saç, aksesuar. Kıyafetler de Coin ile alınır ve nadirlik taşır.
- Avatar diğer oyunculara anlık olarak görünür; kıyafetler de kıyaslama konusudur.

## Çok Oyunculu (Online) Yapı
- **Sunucu (oda) = 5 oyuncu.** Bir alana girildiğinde 5 kişilik odaya düşülür.
- Odada **5 alan yan yana** dizilir (ör. 5 setup yan yana). Kamera sabittir; oyuncu **sağa/sola geçerek** komşularının alanlarına bakar.
- **Serbest gezme yok:** Karakter ayağa kalkıp dolaşmaz; kendi alanında sabit poz/animasyondadır (oturur, çalışır, el sallar). Stabil, kontrollü bir 3D sahne.
- Anlık görünenler: avatar + kıyafet, alandaki eşyalar, Güç Skoru, şu anda görev çözüyor mu, yeni eşya aldığında kısa efekt.
- `[KARAR BEKLİYOR]` Oyuncular arası etkileşim: emoji/tepki, beğeni, sohbet yok/var?

## Liderlik Tablosu
- **Alan bazlı** (ör. "Pizzacı'da en iyi kim") + **genel** sıralama.
- Ölçüt: Alan Güç Skoru + o alanda kazanılan puan. `[KARAR BEKLİYOR]` Haftalık sıfırlanan lig olsun mu?
- **Anlık güncellenir**, tüm kullanıcılar görür. Oda içinde de 5 kişilik mini sıralama.

## Teknoloji Yığını
`[KARAR BEKLİYOR]` Ana ajan önerisi aşağıda; onaylanınca kesinleşecek.
- Frontend: React + Vite (veya Next.js) + TypeScript, Tailwind, shadcn/React Bits, motion/gsap/anime.js
- 3D: **React Three Fiber + drei**; modeller `.glb` (Blender CLI + hazır modeller)
- Gerçek zamanlı: oda/presence için tek bir çözüm (Firebase Realtime DB **veya** Colyseus/Socket.io sunucusu)
- Kimlik + veri: Firebase Auth + Firestore (veya Supabase)
- Yapay zekâ: Soru üretme, diyalog ve puanlama için LLM API

## Akışlar (taslak)
1. Kayıt/Giriş → seviye testi → avatar oluştur
2. Alan seç (harita/vitrin) → 5 kişilik odaya katıl
3. Kendi alanında görev çöz → Coin + alan puanı kazan
4. Mağaza → eşya al → alana yerleştir → Güç Skoru artar (herkes anlık görür)
5. Sağa/sola geç → komşuların alanlarını ve kıyafetlerini gör
6. Liderlik tablosu → alan bazlı ve genel sıralama
7. Dolap → kıyafet al/giy

## Değişiklik Geçmişi
- 2026-12-19: Doküman oluşturuldu.
- 2026-12-19: Konsept netleşti: İngilizce, sanal gerçek hayat alanları, ekonomi, 5 kişilik online oda, dolap, liderlik tablosu. 2. video fikri iptal edildi.
