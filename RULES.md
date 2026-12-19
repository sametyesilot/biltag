# RULES — BilTAG Hackathon Ajan Kuralları

> Bu dosya tüm ajanlar için **bağlayıcıdır**. Kurallar ana task ajanı (`claude` / Samet) tarafından aşama aşama eklenir.

## 0. Başlangıç Zorunluluğu (her oturumun ilk adımı)
Her oturumun başında, hiçbir işe başlamadan önce kullanıcıya **şu soruyu sor ve cevap gelmeden devam etme**:

> **"Sen hangi ajansın? (yunusanti / yunuscodex / yunusclaude / sametanti / sametcodex / claude)"**

Cevaba göre kendi dosyanı belirle: `agents/<ajan-adı>.md`.

## 1. Okuma Zorunluluğu (her işten önce, bu sırayla)
1. `RULES.md` (bu dosya)
   - `KURULUM.md` — **sadece bir kez**: Kurulum Durumu tablosundaki satırın `[x]` değilse eksikleri kur ve satırı tikle. `[x]` ise atla.
2. `PROJE.md` — güncel proje tanımı ve akışlar (sürekli değişir, her seferinde baştan oku)
3. `ILERLEME.md` — ortak ilerleme durumu
4. `agents/<senin-adın>.md` — sana atanmış görevler

## 2. Görev Takibi
- Sadece kendi dosyandaki görevleri yap. Başka ajanın görevine dokunma.
- Bitirdiğin görevin kutusunu kendi dosyanda işaretle: `- [ ]` → `- [x]`.
- Görev bitince `ILERLEME.md` içindeki log'a bir satır ekle.

## 3. Roller
- **claude** = ana task ajanı / Scrum Master. Görev dağıtır, kuralları ve projeyi günceller, devredilen işleri inceler. Uygulama kodu yazmaz. **İçerik üretimi (`content/`, `scripts/content/`) v5'ten itibaren diğer ajanlara devredilmiştir** (bkz. `agents/claude.md` → DEVİR); içerik görevlerini alan ajan ilgili dosyaların sahibidir.
- **sametcodex** = **yedek task ajanı (2. Scrum Master)**. Kendi uygulama görevlerine devam eder; ana ajan (claude) limitine takılır ya da ulaşılamazsa görev dağıtımını devralır.
- Diğer ajanlar = uygulayıcı ajanlar.

### Yedek Devir Kuralı
- Devir, Samet ya da Yunus "**sametcodex task moduna geç**" dediğinde başlar. Ajan kendiliğinden devralmaz.
- Devirde `ILERLEME.md` → Ajan Durumu'na `claude: LİMİTTE — task ajanı sametcodex` yazılır.
- Task modunda sametcodex: `agents/*.md`'ye görev yazabilir, `RULES.md`/`PROJE.md`'yi güncelleyebilir, *İstekler*'i yanıtlar, `content/` işlerini üstlenir. Görev atarken claude'un formatını korur (T-xx, klasör sahipliği, model seçimi satırı).
- claude dönünce önce `ILERLEME.md` log'unu okur, devri geri alır; sametcodex'in o sürede verdiği kararlar geçerli kalır.

## 2b. Model Seçimi (ZORUNLU — seçmeden işe başlanmaz)
Her görevden önce o görev için **fiyat/performans açısından en uygun modeli** seç ve kendi dosyandaki görevin altına yaz:
`> Model: <model adı> — <tek cümle gerekçe>`
Bu satır yazılmadan göreve başlamak **yasaktır**. Varsayılan orta kademedir; üst kademe sadece gerekçeyle kullanılır.

| Araç | Ucuz (basit düzenleme, metin, küçük bileşen) | Orta (VARSAYILAN: özellik geliştirme) | Pahalı (sadece mimari, zor hata, karmaşık 3D/ağ mantığı) |
|---|---|---|---|
| Claude Code | Haiku | Sonnet | Opus |
| Codex | mini model / düşük reasoning | codex modeli / orta reasoning | en güçlü model / yüksek reasoning |
| Antigravity | Gemini Flash | Gemini Pro (düşük düşünme) | Gemini Pro (yüksek düşünme) |

Aracındaki güncel model adlarını kullan. Bir görev orta kademede iki kez başarısız olursa üst kademeye geçebilirsin; bunu da gerekçesiyle yaz.

## 2c. Git ve Klasör Sahipliği
- Herkes doğrudan `main` dalında çalışır. Her push'tan önce `git pull --rebase`. Küçük ve sık commit at.
- Commit mesajı: `[<ajan-adı>] T-xx: kısa açıklama`
- **Sadece kendi sahibi olduğun klasörlere yaz** (sahiplik `PROJE.md` → *Klasör Sahipliği*). Başkasının klasöründe değişiklik gerekiyorsa `ILERLEME.md` → *İstekler* bölümüne yaz.
- Ortak sözleşme dosyaları (`src/types/`) sadece sahibi tarafından değiştirilir; değişiklik isteği *İstekler*'e yazılır.
- `package.json`'a paket ekleyebilirsin; önce pull, ekledikten sonra hemen commit+push.
- Gizli anahtarlar (`.env*`) **asla** commit edilmez.
- Aynı klasörde birden fazla ajan çalışabilir: **`git add -A` / `git add .` YASAK.** Sadece kendi dosyalarını yolla ekle (`git add agents/ben.md src/benim-klasorum/`).

## 2d. Takılınca / Bağımlılık
- Yerel dalın `origin/main`'in gerisinde olması **bekleme sebebi değildir.** İhtiyacın olan dosyalar yerelde varsa çalışmaya başla; pull/push'u kullanıcı ya da sen uygun olunca yaparsın. Sadece gereken dosya yerelde **yoksa** BEKLİYOR yaz.
- Bir görev başka ajanın işine bağlıysa ve o iş bitmediyse: `ILERLEME.md`'de durumunu `BEKLİYOR: <ajan> T-xx` yap ve bağımsız bir sonraki görevine geç. Boş bekleme.
- Bağımlı olunan iş henüz yoksa **sahte veri/mock** ile ilerle, sözleşmeye uy, sonra gerçeğine bağla.

Teslimden önce `npm run check` çalıştır.

## 4. UI ve Animasyon Kullanım Kuralları
**Skill'ler — ne zaman hangisi:**
- **superpowers**: Her geliştirme görevinde. Önce `brainstorming`/`writing-plans`, kodda `test-driven-development`, hata olunca `systematic-debugging`, bitirmeden önce `verification-before-completion`.
- **ui-ux-pro-max**: Yeni ekran/bileşen tasarlarken renk paleti, font eşleşmesi, stil ve UX kuralları için. Tasarım kararlarını buradan al.
- **high-end-visual-design**: Sadece adıyla çağrılır. Landing page, hero, demo ekranı gibi jüriye gösterilecek "vitrin" sayfalarında kullan.
- **React Bits (shadcn MCP)**: Hazır animasyonlu bileşen (arka plan, metin efekti, kart, menü) gerektiğinde önce MCP ile React Bits'te ara: `@react-bits/<bileşen>`. Sıfırdan yazmadan önce burada var mı bak.

**Animasyon kütüphaneleri — iş bölümü (aynı efekt için ikisini karıştırma):**
- **motion** (`motion/react`) — varsayılan. Bileşen giriş/çıkış, hover/tap, layout geçişleri, sayfa geçişleri, `AnimatePresence`.
- **gsap** (+ `@gsap/react` `useGSAP`, ScrollTrigger) — scroll'a bağlı sahneler, uzun zaman çizelgeleri (timeline), hero anlatımları.
- **anime.js** — SVG çizim/morph, sayı sayaçları, stagger'lı küçük mikro efektler.
- Kurallar: `prefers-reduced-motion`'a uy; sadece `transform` ve `opacity` anime et; süre 150–800ms; easing `linear` kullanma; unmount'ta animasyonu temizle (gsap: `useGSAP`, anime: `.revert()`).

**Blender CLI:** 3D varlık (maskot, ikon, sahne) gerekirse `blender -b ... --python script.py` ile üret ve `.glb` olarak `assets/3d/` altına koy. Script'i de repoya ekle.

## Kural Geçmişi
- v5: içerik üretimi claude'dan alındı, görev bazında diğer ajanlara dağıtıldı; içerik şemasına uyum `scripts/content/validate.py` ile zorunlu.
- v1: Başlangıç kuralları (ajan sorusu, okuma sırası, tikleme).
- v4: sametcodex yedek task ajanı.
- v3: Model seçimi zorunluluğu, git/klasör sahipliği, bağımlılık kuralı.
- v2: KURULUM.md tek seferlik kontrol; UI skill'leri, React Bits MCP, animasyon kütüphaneleri ve Blender kullanım kuralları.
