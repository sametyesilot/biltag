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

## Tema Eşleme — 20 Alt Başlığın Hepsine Dokunuş
Ana odak Alt Tema 2; diğer alt başlıklara **hafif ama görünür** birer özellikle değinilir. Jüri sunumunda `/temalar` sayfası bu tabloyu gösterir.

| Alt başlık | Üründeki karşılığı | Sorumlu |
|---|---|---|
| **1 · Engelsiz Erişim — "Kim dışarıda kalıyor?"** | | |
| 01 Erişilebilir Öğrenme | Erişilebilirlik paneli: her NPC repliği/kelime için sesli okuma (Web Speech API), altyazı, yüksek kontrast, disleksi dostu font, klavyeyle tam kullanım, azaltılmış hareket | yunusanti |
| 02 Dezavantajlı Bölgelere Erişim | **Hafif Mod:** zayıf cihaz/yavaş internet algılanınca 3D yerine thumbnail tabanlı 2D sahne; düşük veri | sametanti |
| 03 Kriz Anında Kesintisiz Eğitim | **Çevrimdışı mod (PWA):** içerik ve modeller önbellekte, görevler internetsiz çözülür, ilerleme bağlantı gelince senkronlanır | sametcodex |
| 04 Dil Bariyerini Aşmak | Arayüz ve açıklama dili seçimi: **Türkçe / Arapça / Ukraynaca / İngilizce** (göçmen ve mülteci öğrenciler); açıklamalar ana dilde | yunusanti (altyapı) + claude (çeviri) |
| 05 Kız Çocuklarının Eğitimi | **Güvenli oda:** takma ad, fotoğrafsız avatar, sohbette engelle/şikâyet et, sadece arkadaşlar odası; NPC'lerde kadın rol modeller (mühendis, doktor, kaptan) | sametcodex (güvenlik) + claude (NPC) |
| 06 Açık Eğitim Kaynakları | Tüm içerik `content/` altında **CC BY 4.0** açık JSON; "İçeriği indir" butonu, öğretmenler kendi alanını ekleyebilir | claude + yunusanti |
| 07 Sanal Laboratuvar | Sanal alanların kendisi = **dil laboratuvarı**; gerçek hayat senaryolarının güvenli provası | (ürünün özü) |
| 08 Erken Çocukluk Eğitimi | **Çocuk Modu:** sadece resim + ses, eşyaya dokun → İngilizcesini duy, büyük butonlar, okuma gerektirmez | sametanti (3D) + claude (içerik) |
| **2 · Her Öğrenciye Kendi Yolu — "Öğrenci nasıl başarılı olur ve sistemden kopmaz?" (ANA ODAK)** | | |
| 01 Kişiselleştirilmiş Eğitim | Seviye testi + kural tabanlı uyarlama: hata yapılan görev türü/kelime tekrar gelir, seviyeye uygun senaryo önerilir ("Senin için sıradaki") | yunuscodex |
| 02 Ücretsiz Sınav Hazırlığı | Kütüphanede **Sınav Köşesi:** YDS/YKS-Dil tarzı ücretsiz deneme setleri, süre tutma, konu analizi | claude (içerik) + yunusanti (UI) |
| 03 Görünmeyen Yetenekler | **Yetenek Profili:** dinleme/kelime/diyalog/okuma başarılarından güçlü yön radar grafiği + rozetler ("Doğal Konuşmacı", "Keskin Kulak") | yunuscodex (hesap) + yunusanti (UI) |
| 04 Herkese Bir Mentor | **Mentor NPC** (her alanda takılınca ipucu/açıklama; Faz 2'de Gemini) + **akran mentor:** üst seviye oyuncu odadaki yeni oyuncuya yardım edince Mentor rozeti | yunusanti + sametcodex |
| 05 Okul Terkini Önleme | Seri, tozlanma, **geri dönüş ödülü**, 3 gün yoksa nazik hatırlatma, "risk" işareti öğretmen panelinde | yunuscodex + sametcodex |
| 06 Duygusal ve Sosyal Destek | Girişte **ruh hali check-in'i** (emoji); kötü günde kolay görev + cesaretlendirici mesaj; sadece olumlu tepkiler | yunusanti |
| 07 Mesleki ve Teknik Eğitim | **Meslek Modu:** her alanda çalışan rolü (barista, kasiyer, eczacı teknisyeni, kütüphaneci) — iş İngilizcesi senaryoları | claude (içerik) |
| 08 Hayat Boyu Öğrenme | Genel kitle, günlük hayat alanları, A1→B2; yetişkin senaryoları (iş görüşmesi, doktor) | (ürünün özü) |
| **3 · Adil ve Güçlü Eğitim Ekosistemi — "Eşitliği sağlayacak sistem nasıl kurulur?"** | | |
| 01 Öğretmeni Güçlendiren YZ | **Öğretmen Paneli:** sınıf kodu ile öğrenci ekleme, öğrenci bazlı ilerleme, en çok hata yapılan kelimeler, riskli öğrenciler | sametcodex (veri) + sametanti (sayfa) |
| 02 Ailenin Eğitime Katılımı | **Veli raporu:** öğrencinin paylaşabildiği haftalık özet linki (çözülen görev, seri, öğrenilen kelimeler) | sametcodex + sametanti |
| 03 Dijital Okuryazarlık | Oda alanında **dijital güvenlik senaryosu** (güçlü şifre, oltalama mesajı, sahte haber); sohbette güvenlik ipuçları | claude (içerik) |
| 04 Adil Yapay Zekâ | Kazanmak için para yok, bonus üst sınırı %25; **"Neden bu puan?"** şeffaf açıklama; çeşitli NPC'ler; aksan cezalandırılmaz | yunusanti (UI) + yunuscodex |

## Sanal Alanlar — "Bir Günün Rotası"
Alanlar, **sıradan bir insanın bir günde gittiği en temel yerlerdir.** Amaç: o yerdeki **gerçek diyalogları, kelimeleri ve kalıpları** öğretmek.
Her alanın **kendine özgü senaryoları/soruları** ve **kendine özgü mağaza eşyaları** vardır. **Tüm alanlar demoda açıktır; "yakında" kilidi yoktur.**

| # | Alan (günün saati) | Kullanıcı rolü ve öğrenilenler | Mağaza eşyası (örnek) |
|---|---|---|---|
| 1 | **Oda / Setup** (sabah) | Uyanma, günlük rutin, kendini tanıtma, teknoloji kelimeleri | Monitör, klavye, lamba, bitki, sandalye, poster |
| 2 | **Mutfak** (kahvaltı) | Yemek yapma: malzemeler, ölçüler, mutfak aletleri, tarif okuma, pişirme fiilleri (chop, boil, stir) | Buzdolabı, ocak, tencere seti, baharat rafı |
| 3 | **Ulaşım / Otobüs Durağı** (yol) | Yol sorma, bilet alma, saat ve güzergâh konuşma | Durak tabelası, bilet makinesi, bank |
| 4 | **Okul / Sınıf** (gün içi) | Derste soru sorma, ödev konuşma, öğretmen/arkadaş diyalogları | Sıra, tahta, harita, kalemlik, dolap |
| 5 | **Kütüphane** (çalışma) | Kitap ödünç alma, üyelik, okuma-anlama, sessiz çalışma diyalogları | Kitaplık, kitaplar, okuma lambası, koltuk |
| 6 | **Kafe** (ara) | Kahve siparişi, small talk, arkadaşla buluşma | Kahve makinesi, bar taburesi, vitrin |
| 7 | **Pizzacı** (akşam yemeği) | **Müşteri rolü:** menü okuma, sipariş verme, yemek yerken sohbet, şikâyet, hesap ödeme (tezgâh yönetimi yok) | Masa-sandalye, masa örtüsü, tabela, pizza çeşitleri, dekor |
| 8 | **Market** (alışveriş) | Alışveriş listesi, fiyat/miktar sorma, kasada ödeme | Raf, sepet, kasa, ürün dizisi |
| 9 | **Spor Salonu / Park** (akşam) | Egzersiz kelimeleri, vücut bölümleri, eğitmenle diyalog | Koşu bandı, dambıl, mat |
| 10 | **Eczane / Doktor** (gerektiğinde) | Şikâyet anlatma, randevu, ilaç talimatı okuma | Muayene masası, ilaç rafı |

**Ayrım kuralı:** Yemek **sipariş etme/yeme/sohbet** → Pizzacı/Kafe. Yemek **yapma** (malzeme, alet, tarif) → Mutfak.

**Uygulama notu (1 gün için kritik):** Alanlar tek tek kodlanmaz. **Tek bir genel alan motoru** yazılır; her alan bir veri dosyasıyla tanımlanır (3D sahne, eşyalar, senaryolar, kelimeler). Yeni alan = yeni veri dosyası + modeller.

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
- **Kamera — 3 mod (UI'da tek tuşla geçiş):**
  1. **Birinci şahıs (1P):** Kendi alanında oturuyormuş gibi; masaya/tezgâha bakış. Fare ile sadece sınırlı baş çevirme (±60°), hareket yok. Görev çözme ve eşyaya tıklama bu moddadır.
  2. **Üçüncü şahıs (3P):** Avatarın arkasından/çaprazından kendi alanına bakış; kıyafet ve alan birlikte görünür.
  3. **Oda görünümü:** 5 alan yan yana; ←/→ ile komşu alanlara kayarak bakış (kıyaslama için).
- **Serbest gezme yok:** Karakter ayağa kalkıp dolaşmaz; kendi alanında sabit poz/animasyondadır (oturur, çalışır, el sallar). Stabil, kontrollü bir 3D sahne.
- Anlık görünenler: avatar + kıyafet, alandaki eşyalar, Güç Skoru, şu anda görev çözüyor mu, yeni eşya aldığında kısa efekt.
- **Etkileşim:** Oda içi **sohbet** (yazılı) + **emoji/tepki** + **beğeni**.
- **Kıyasla:** Bir komşunun alanına bakarken "Kıyasla" ile kendi alanınla yan yana karşılaştırma (Güç Skoru, eşya sayısı/nadirliği, kıyafet).
- Sohbet basit bir küfür/spam filtresinden geçer (Gemini ile moderasyon).

## Liderlik Tablosu
- **Alan bazlı** (ör. "Pizzacı'da en iyi kim") + **genel** sıralama.
- Ölçüt: Alan Güç Skoru + o alanda kazanılan puan. **Sadece toplam sıralama** (haftalık lig yok).
- **Anlık güncellenir**, tüm kullanıcılar görür. Oda içinde de 5 kişilik mini sıralama.

## Teknoloji Yığını (KESİN)
- Frontend: **React + Vite + TypeScript**, Tailwind, shadcn/React Bits, motion/gsap/anime.js
- 3D: **React Three Fiber + drei**; gerçekçi modeller `.glb` (Blender CLI + hazır modeller)
- Backend: **Firebase** — Auth (giriş), Firestore (kullanıcı, envanter, liderlik tablosu), Realtime Database (oda, oyuncu görünürlüğü, sohbet, emoji)
- Yapay zekâ: **Gemini API** (Firebase AI Logic, ücretsiz Flash) — **Faz 2**. Faz 1'de uygulama tamamen statik içerikle çalışır.

### Fazlar
- **Faz 1 (önce bitmeli):** Tüm oyun statik içerikle çalışır. İçerik (`content/areas/*.json`) ana ajan tarafından hazır üretilir; çalışma anında yapay zekâ çağrısı yok. `dialogue` görevleri Faz 1'de **dallanan hazır diyalog** olarak çalışır (NPC repliği + 3 cevap seçeneği).
- **Faz 2 (Faz 1 bitince):** Gemini Flash (ücretsiz katman) ile serbest yapay zekâ sohbeti, serbest cevap puanlama, kişiselleştirme, moderasyon. API kredisi yok; ücretsiz kota sınırlıdır.

### Gemini Ne İçin Kullanılır (Faz 2)
1. **Diyalog karakterleri:** Garson, kütüphaneci, öğretmen, eczacı... Kullanıcı serbestçe konuşur, karakter senaryoya uygun cevap verir.
2. **Serbest cevap puanlama:** Kullanıcının yazdığı/söylediği cümleyi doğruluk ve doğallık açısından puanlar, düzeltme ve açıklama verir.
3. **Kişiselleştirme:** Seviye testi sonucuna ve hatalara göre sıradaki görevi seçer/üretir (Alt Tema 2).
5. **Sohbet moderasyonu:** Oda sohbetinde uygunsuz içeriği engeller.
6. Hackathon "yapay zekâ ile eğitim" temalı; yapay zekâ ürünün merkezinde olmalı.

## Klasör Sahipliği
| Klasör / dosya | Sahibi |
|---|---|
| Kök yapılandırma (`vite.config.ts`, `tsconfig`, `index.html`), `src/main.tsx`, `src/App.tsx` (router) | sametcodex |
| `src/types/` (ortak sözleşme), `src/firebase/`, `src/multiplayer/`, `firebase.json`, `*.rules` | sametcodex |
| `src/game/` (ekonomi `economy.ts`, `streak.ts`, yükleyici), `src/ai/` (Gemini) | yunuscodex |
| `src/game/tasks.ts`, `src/game/progress.ts` | sametcodex |
| `src/three/` (3D sahne, kamera, avatar, eşya yerleştirme) | sametanti |
| `src/ui/`, `src/pages/`, `src/styles/` | yunusanti |
| `blender/` (scriptler), `public/models/` (`.glb`) | yunusclaude |
| `content/` (alan veri dosyaları), `scripts/content/` | claude |
| `src/pages/TeacherPage.tsx`, `src/pages/ParentReportPage.tsx`, `src/three/lite/` | sametanti |
| `src/offline/`, `src/teacher/` (veri servisi) | sametcodex |

## Ortak Sözleşmeler (herkes buna uyar; sahibi: sametcodex → `src/types/`)
```ts
type AreaId = 'room'|'kitchen'|'transit'|'school'|'library'|'cafe'|'pizzeria'|'market'|'gym'|'pharmacy';
type Rarity = 'common'|'rare'|'epic'|'legendary';

interface AreaDef {            // content/areas/<id>.json
  id: AreaId; name: string; nameEn: string; timeOfDay: string;
  tokenName: string;            // alan puanının adı (ör. "Pizza Dilimi")
  baseModel: string;            // public/models/areas/<id>/base.glb (boş alan, ör. sadece masa)
  slots: { id: string; position: [number,number,number]; rotation?: [number,number,number]; accepts: string[] }[];
  items: ItemDef[];
  vocabulary: { en: string; tr: string; example: string; itemId?: string }[];
  phrases: { en: string; tr: string; context: string }[];
  scenarios: ScenarioDef[];
}
interface ItemDef {
  id: string; areaId: AreaId; nameEn: string; nameTr: string; category: string;
  model: string;                // public/models/items/<areaId>/<id>.glb
  rarity: Rarity; price: { coin: number; areaToken: number };
  power: number;                // Güç Skoru katkısı
  effect?: { type: 'tokenBoost'|'extraTime'|'dailyHint'|'streakShield'; value: number };
  unlock?: { type: 'streak'|'areaComplete'; value: number };
  variantOf?: string; tier?: 1|2|3|4;   // yükseltme zinciri: aynı objenin seviyeleri (tier 1 = taban)
}
interface ScenarioDef {
  id: string; areaId: AreaId; level: 'A1'|'A2'|'B1'|'B2'; title: string;
  npc: { role: string; name: string; persona: string };   // Gemini diyalog karakteri
  goal: string;                                           // kullanıcının başarması gereken
  tasks: TaskDef[];
}
type TaskDef =
  | { type: 'dialogue'; prompt: string; successCriteria: string[]; reward: Reward;
      script: { npc: string; choices: { text: string; correct: boolean; feedback: string }[] }[] }  // Faz 1: hazır dallı diyalog
  | { type: 'choice'; question: string; options: string[]; answer: number; explanation: string; reward: Reward }
  | { type: 'objectName'; itemId: string; answer: string[]; reward: Reward }
  | { type: 'listening'; audioText: string; question: string; options: string[]; answer: number; reward: Reward }
  | { type: 'fillBlank'; sentence: string; answer: string[]; reward: Reward };
interface Reward { coin: number; areaToken: number }

interface WardrobeItem {        // content/wardrobe.json → items[]
  id: string; slot: 'hair'|'top'|'bottom'|'shoes'|'accessory';
  nameEn: string; nameTr: string; rarity: Rarity; price: { coin: number };
  style: number;                // Stil Puanı (kıyaslamada görünür)
  default?: boolean;            // başlangıçta verilir
  unlock?: { type: 'streak'|'areaComplete'; value: number };
}
interface PlacementQuestion { level: 'A1'|'A2'|'B1'|'B2'; question: string; options: string[]; answer: number }  // content/placement.json → questions[]

// Firestore
// users/{uid}: { displayName, level, coin, streak, lastActiveAt, avatar: { outfitIds: string[], hair: string } }
// users/{uid}/areas/{areaId}: { tokens, power, placed: { slotId: itemId }, owned: string[], completedScenarios: string[] }
// leaderboard/{areaId}/entries/{uid}: { displayName, power, earned, score }   // areaId='global' genel sıralama
// Realtime DB
// rooms/{areaId}/{roomId}/players/{uid}: { seat: 0-4, displayName, avatar, power, placed, status: 'idle'|'solving', online }
// rooms/{areaId}/{roomId}/chat/{msgId}: { uid, text, ts }
// rooms/{areaId}/{roomId}/reactions/{id}: { from, to, emoji, ts }
```

## Akışlar (taslak)
1. Kayıt/Giriş → seviye testi → avatar oluştur
2. Alan seç (günün rotası haritası) → 5 kişilik odaya katıl
3. Kendi alanında görev çöz → Coin + alan puanı kazan
4. Mağaza → eşya al → alana yerleştir → Güç Skoru artar (herkes anlık görür)
5. Sağa/sola geç → komşuların alanlarını ve kıyafetlerini gör
6. Liderlik tablosu → alan bazlı ve genel sıralama
7. Dolap → kıyafet al/giy

## Değişiklik Geçmişi
- 2026-12-19: Doküman oluşturuldu.
- 2026-12-19: Konsept netleşti: İngilizce, sanal gerçek hayat alanları, ekonomi, 5 kişilik online oda, dolap, liderlik tablosu. 2. video fikri iptal edildi.
- 2026-12-19: Alanlar "bir günün rotası" olarak yeniden düzenlendi, hepsi açık. Pizzacı = müşteri rolü, yemek yapma = Mutfak. Sohbet + emoji + kıyasla eklendi. Teknoloji kesinleşti (React/Vite/R3F + Firebase + Gemini). Liderlik: toplam sıralama.
- 2026-12-19: Kamera 3 mod (1P/3P/oda), klasör sahipliği ve ortak sözleşmeler eklendi.
- 2026-12-19: API kredisi yok → içerik ana ajan tarafından sohbette üretilir; Gemini Faz 2'ye alındı. `dialogue` görevine hazır `script` eklendi.
- 2026-12-19: Tema eşleme: 3 alt temanın 20 alt başlığına özellik eşlendi.
