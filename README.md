# EduLife

Gerçek hayat mekânlarında 3D, çok oyunculu İngilizce öğrenme platformu.

**Demo:** https://biltag-sametyesilot.web.app

**Hackathon:** 36 saatlik "Yapay Zekâ ile Eğitimde Eşitlik" hackathonu, Alt Tema 2 (Her Öğrenciye Kendi Yolu).

## Ekran Görüntüleri

| Kafe | Pizzacı | Kütüphane |
|---|---|---|
| ![Kafe](blender/renders/cafe_3p.png) | ![Pizzacı](blender/renders/pizzeria_3p.png) | ![Kütüphane](blender/renders/library_3p.png) |

## Özellikler

### Öğrenme
- Oda, mutfak, okul, kütüphane, kafe, pizzacı, market, spor salonu, eczane, ulaşım ve araba alanlarında gerçek hayat senaryoları
- Seviye belirleme testi (A1–C2) ve hatalı kelime ile görev türlerini yeniden getiren uyarlanabilir görevler
- Kütüphanede Sınav Köşesi: ücretsiz deneme setleri
- Yapay zekâ mentoru ve akıllı tahtada Mia ile İngilizce sohbet
- Yazılı cevaplarda Bilge embedding modeliyle anlam kontrolü
- Yetenek profili: dinleme, kelime, diyalog ve okuma becerileri

### Motivasyon
- Görev çözdükçe coin kazanma, eşya alma ve alanı doldurma
- Karakter ve kıyafet dolabı
- Seri (streak), geri dönüş ödülü, ruh hali check-in'i
- Liderlik tablosu ve diğer oyuncularla düello
- Odada anlık çok oyunculu görünürlük ve sohbet

### Erişim ve eşitlik
- Erişilebilirlik ayarları: sesli okuma, altyazı, yüksek kontrast, disleksi dostu font, azaltılmış hareket
- Arayüz dili: Türkçe, İngilizce, Arapça, Ukraynaca
- Çocuk Modu: okuma gerektirmeyen, resim ve sesle öğrenme
- Çevrimdışı çalışma (PWA): içerik ve modeller önbellekte, ilerleme bağlantı gelince eşitlenir
- Sohbette engelleme ve şikâyet
- Öğretmen paneli ve veli raporu
- Tüm içerik `content/` altında CC BY 4.0 lisanslı açık kaynak

## Teknolojiler

| Katman | Kullanılan |
|---|---|
| Ön yüz | React 19, Vite, TypeScript, Tailwind CSS, shadcn, motion, GSAP, anime.js |
| 3D | three.js, React Three Fiber, drei, Blender (Python ile üretilen `.glb` modeller) |
| Sunucu | Firebase Auth, Firestore, Realtime Database, App Check; Vite sunucu eklentileri (`server/`) |
| Yapay zekâ | OpenRouter (mentor ve Mia), ElevenLabs (ses), Bilge-embedding-1B (anlam kontrolü) |
| Test | `node --test`, oxlint, TypeScript, içerik doğrulama betikleri |

## Kurulum

```sh
git clone <depo-adresi>
cd hackathon2
npm install
cp .env.example .env   # Firebase ve API anahtarlarını doldur
npm run dev
```

Teslimden önce kontrol:

```sh
npm run check
```

## Güvenlik

- **Coin sınırı:** Firestore kuralları tek seferde en fazla 80, günde en fazla 1500 coin artışına izin verir. Harcama ve kıyafet alımı fiyat listesine göre denetlenir.
- **API anahtarları tarayıcıya gitmez:** OpenRouter ve ElevenLabs anahtarları `VITE_` önekisiz tutulur, istekler sunucu tarafındaki `server/` eklentilerinden geçer.
- **Günlük istek sınırları:** mentor 300, akıllı tahta 800, ses üretimi 500 istek/gün.

## Ekip

- Samet Yeşilot
- Yunus Emre Nakkaş

---

Geliştirme kuralları: RULES.md
