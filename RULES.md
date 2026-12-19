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
- **claude** = ana task ajanı / Scrum Master. Görev dağıtır, kod yazmaz.
- Diğer 5 ajan = uygulayıcı ajanlar.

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
- v1: Başlangıç kuralları (ajan sorusu, okuma sırası, tikleme).
- v2: KURULUM.md tek seferlik kontrol; UI skill'leri, React Bits MCP, animasyon kütüphaneleri ve Blender kullanım kuralları.
