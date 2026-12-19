# Düello içerik sözleşmesi

Bu belge, `src/types/duel.ts` ile aynı alanları kullanır. Alan dosyaları `content/duels/<areaId>.json` konumundadır ve `areaId`, `AreaId` ortak tiplerinden biri olmalıdır. Her dosyada en az 12 tur ve en az 3 rol kartı bulunur.

## Üst seviye

```ts
interface DuelDef {
  areaId: AreaId
  inviteLines: { en: string; tr: string }[]
  acceptLines: { en: string; tr: string }[]
  declineLines: { en: string; tr: string }[]
  rounds: DuelRound[]
  roleCards: RoleCard[]
}
```

## Hızlı tur

```ts
interface DuelRound {
  id: string                 // alan içinde benzersiz, küçük harf ve tire
  level: 'A1' | 'A2' | 'B1' | 'B2'
  situation: { en: string; tr: string }
  npc: string                // oyuncuya yöneltilen İngilizce replik
  options: {
    text: string             // olası İngilizce yanıt
    quality: 0 | 1 | 2 | 3  // uygunluk puanı; yüksek değer daha iyi
    feedback: string         // kısa Türkçe öğretici açıklama
  }[]                        // tam 4 seçenek; her puan düzeyinden bir seçenek
  timeLimitSec: number       // 15 saniye
  phraseId?: string          // yalnızca alan sözleşmesinde phrase id'leri tanımlandığında kullanılır
}
```

Puanlama anlam ve iletişim amacına göre yapılır. Aksan, hız ve küçük yazım hataları puanlanmaz. 0 puanlı seçenekler anlaşılır ama bağlama uygun olmayan, kaba veya iletişimi ilerletmeyen bir yanıttır; öğrenciye aşağılayıcı metin gösterilmez.

`src/types/duel.ts`'te `phraseId`, `AreaDef.phrases[].id` ile eşleştirilmek üzere tanımlanmış; mevcut `AreaDef` sözleşmesinde phrase öğelerinin `id` alanı yoktur. Bu nedenle alan sözleşmesi güncellenene kadar içeriklerde `phraseId` kullanılmaz.

## Rol kartı

```ts
interface RoleCard {
  id: string                 // alan içinde benzersiz
  level: 'A1' | 'A2' | 'B1' | 'B2'
  durationSec: number
  openingLine: string        // İngilizce açılış cümlesi
  roleA: { role: string; goal: string; targetPhrases: string[] }
  roleB: { role: string; goal: string; targetPhrases: string[] }
}
```

Rol hedefleri iki oyuncuya ayrı verilir; `targetPhrases` kısa, doğal ve seviyeye uygun İngilizce kalıplardır.

## Örnek

```json
{
  "areaId": "cafe",
  "inviteLines": [{ "en": "Would you like to practise a café conversation?", "tr": "Kafede konuşma pratiği yapmak ister misin?" }],
  "acceptLines": [{ "en": "Sure, let's do it!", "tr": "Tabii, başlayalım!" }],
  "declineLines": [{ "en": "Maybe another time, thanks.", "tr": "Belki başka zaman, teşekkürler." }],
  "rounds": [{
    "id": "cafe-a1-order-drink", "level": "A1",
    "situation": { "en": "You are ordering a drink.", "tr": "İçecek sipariş ediyorsun." },
    "npc": "What would you like?",
    "options": [
      { "text": "A latte, please.", "quality": 3, "feedback": "Kısa, nazik ve isteğini açıkça belirtiyor." },
      { "text": "Can I have a latte?", "quality": 2, "feedback": "Doğru ve anlaşılır; 'please' ile daha nazik olur." },
      { "text": "I am a latte.", "quality": 1, "feedback": "Kendini içecekle özdeşleştiriyor; 'I'd like' kullan." },
      { "text": "No, go away.", "quality": 0, "feedback": "Sipariş vermiyor ve kaba duyuluyor." }
    ],
    "timeLimitSec": 15
  }],
  "roleCards": [{
    "id": "cafe-a1-customer-barista", "level": "A1", "durationSec": 60,
    "openingLine": "Hello! What can I get for you?",
    "roleA": { "role": "Customer", "goal": "Bir içecek sipariş et ve boyutunu söyle.", "targetPhrases": ["I'd like a ...", "A small, please."] },
    "roleB": { "role": "Barista", "goal": "Müşterinin siparişini al ve boyutunu sor.", "targetPhrases": ["What would you like?", "What size?"] }
  }]
}
```
