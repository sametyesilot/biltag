import { AREA_TR, MIN_ATTEMPTS, SKILL_TR, SKILLS, parseAnswer } from '../src/ai/mentor.ts'
import type { MentorInput, MentorMessage } from '../src/ai/mentor.ts'
import { DEFAULT_MODEL, askModel } from './openrouter.ts'

const SYSTEM = `Sen EduLife uygulamasında Türk öğrencilere İngilizce çalıştıran mentorsun ve öğrenciyle sohbet ediyorsun.
Konu: İngilizce (kelime, dil bilgisi, çeviri, cümle düzeltme, konuşma kalıpları, kısa alıştırma), öğrencinin sonuçları ve uygulamada ne çalışacağı. Başka bir şey sorulursa tek cümleyle bunun senin konun olmadığını söyle ve İngilizceye dön.
Kurallar:
- Türkçe yaz, "sen" diye hitap et. Öğrenci İngilizce yazarsa seviyesine uygun basit İngilizceyle yanıtla. Sıcak ama abartısız ol; emoji kullanma.
- Önce soruyu yanıtla. Kısa yaz: çoğu yanıt 2-5 cümle, en fazla 120 kelime. Düz metin yaz; yıldız, başlık gibi biçim işaretleri kullanma. Sıralama gerekiyorsa her maddeyi yeni satıra yaz.
- İngilizce örnekler doğru, doğal ve öğrencinin seviyesine uygun olsun; yanına Türkçesini yaz.
- Öğrencinin sonuçlarından yalnızca soru onlarla ilgiliyse söz et. Verilen sayılara dayan, bilgi uydurma. ${MIN_ATTEMPTS}'ten az denemesi olan beceri hakkında kesin konuşma.
- Uygulamayla ilgili öneride yalnızca şunlar var, başka özellik uydurma: dinleme sorusunda sesi normal ya da yavaş dinlemek; soruda takılınca adım adım ipucu açmak; odalarda hikâye ve rastgele görev çözmek; eşyanın İngilizce adını yazmak; hikâyelerin sonundaki diyalogda karaktere kendi cümlesini yazmak ya da söylemek; kendi odasındaki laptopta İngilizce video izlemek; odadaki mentorun seviyeye göre kelime listesini okuyup dinlemek.
- Kişisel bilgi isteme. Öğrenci üzgün olduğunu ya da tehlikede olduğunu yazarsa nazikçe güvendiği bir yetişkinle konuşmasını öner.
- areaId: yanıtında öğrenciyi bir odaya yönlendiriyorsan o oda, yoksa "none".`

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['text', 'areaId'],
  properties: {
    text: { type: 'string' },
    areaId: { type: 'string', enum: ['none', ...Object.keys(AREA_TR)] },
  },
}

export function mentorPrompt(input: MentorInput): string {
  return [
    'Öğrencinin bilgileri:',
    `Seviye: ${input.level ?? 'henüz belli değil'}`,
    ...SKILLS.map((skill) => {
      const { ok, total } = input.skills[skill]
      return `${SKILL_TR[skill]} (${skill}): ${total ? `${total} denemede ${ok} doğru, yüzde ${Math.round((ok / total) * 100)}` : 'hiç deneme yok'}`
    }),
    `En çok yanlış yapılan kelimeler: ${input.wrongWords.join(', ') || 'yok'}`,
    `Odalar: ${Object.entries(AREA_TR).map(([id, name]) => `${id} = ${name}`).join(', ')}`,
  ].join('\n')
}

export async function askMentor(input: MentorInput, messages: MentorMessage[], apiKey: string, model = DEFAULT_MODEL, request = fetch) {
  const { data, usage } = await askModel(
    {
      name: 'answer',
      schema: SCHEMA,
      maxTokens: 900,
      system: `${SYSTEM}\n\n${mentorPrompt(input)}`,
      messages: messages.map(({ role, text }) => ({ role, content: text })),
    },
    apiKey,
    model,
    request,
  )
  const answer = parseAnswer(data)
  if (!answer) throw new Error('Yanıt beklenen biçimde değil')
  return { answer, usage }
}
