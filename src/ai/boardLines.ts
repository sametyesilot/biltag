import type { UserLevel } from '../types/index.ts'

/**
 * Mia'nın hazır Matilda kaydı olan cümleleri. Değiştirince `npm run voice` eksik kayıtları üretir.
 * Sohbet `STARTS` ile açılır; model mümkün oldukça `QUESTIONS` ve `REACTIONS`tan seçer, böylece kredi harcanmaz.
 */
export const STARTS: Record<UserLevel, { en: string; tr: string }[]> = {
  A1: [
    { en: "Hello! I'm Mia. How are you today?", tr: 'Merhaba! Ben Mia. Bugün nasılsın?' },
    { en: "Hi! I'm Mia. Do you like music?", tr: 'Selam! Ben Mia. Müzik sever misin?' },
    { en: "Hello! I'm Mia. What is your favourite colour?", tr: 'Merhaba! Ben Mia. En sevdiğin renk ne?' },
  ],
  A2: [
    { en: "Hi, I'm Mia! What did you do today?", tr: 'Selam, ben Mia! Bugün ne yaptın?' },
    { en: "Hello, I'm Mia! What do you like to do after school?", tr: 'Merhaba, ben Mia! Okuldan sonra ne yapmayı seversin?' },
    { en: "Hi, I'm Mia! What did you have for breakfast?", tr: 'Selam, ben Mia! Kahvaltıda ne yedin?' },
  ],
  B1: [
    { en: "Hi, I'm Mia! How has your week been so far?", tr: 'Selam, ben Mia! Haftan şimdiye kadar nasıl geçti?' },
    { en: "Hello, I'm Mia! What are you looking forward to this week?", tr: 'Merhaba, ben Mia! Bu hafta neyi dört gözle bekliyorsun?' },
    { en: "Hi, I'm Mia! What do you usually do to relax?", tr: 'Selam, ben Mia! Rahatlamak için genelde ne yaparsın?' },
  ],
  B2: [
    { en: "Hi, I'm Mia! What's been the best part of your week?", tr: 'Selam, ben Mia! Haftanın en güzel yanı neydi?' },
    { en: "Hello, I'm Mia! Have you picked up any new hobbies lately?", tr: 'Merhaba, ben Mia! Son zamanlarda yeni bir hobi edindin mi?' },
    { en: "Hi, I'm Mia! If you had a free day tomorrow, how would you spend it?", tr: 'Selam, ben Mia! Yarın boş bir günün olsa nasıl geçirirdin?' },
  ],
  C1: [
    { en: "Hi, I'm Mia! What's something you've changed your mind about recently?", tr: 'Selam, ben Mia! Son zamanlarda hangi konuda fikrini değiştirdin?' },
    { en: "Hello, I'm Mia! What's been keeping you busy lately?", tr: 'Merhaba, ben Mia! Son zamanlarda seni ne meşgul ediyor?' },
  ],
  C2: [
    { en: "Hi, I'm Mia! What's a small thing that has made a surprising difference to your life?", tr: 'Selam, ben Mia! Hayatında şaşırtıcı bir fark yaratan küçük şey nedir?' },
    { en: "Hello, I'm Mia! What have you been mulling over lately?", tr: 'Merhaba, ben Mia! Son zamanlarda kafa yorduğun şey ne?' },
  ],
}

export const QUESTIONS: Record<UserLevel, string[]> = {
  A1: [
    'What food do you like?', 'Do you like your school?', 'What is your favourite lesson?', 'Do you have a pet?',
    'What do you drink in the morning?', 'Do you play any sports?', 'What do you do at the weekend?', 'What music do you like?',
    'Do you like summer or winter?', 'What time do you get up?', 'Can you cook?', 'Do you like films?',
    'What is in your bag?', 'Who is your best friend?', 'Where do you like to go?', 'What colour is your room?',
    'Why do you like it?', 'What is it like?', 'Who do you go with?', 'How old is it?', 'What is your favourite one?', 'Do you do that every day?',
  ],
  A2: [
    'What did you do last weekend?', 'What are you going to do tomorrow?', 'Who do you usually eat lunch with?', 'What kind of films do you like?',
    'How do you get to school?', 'What is your favourite place in your town?', 'Can you cook anything?', 'What sport do you want to try?',
    'Where did you go on your last holiday?', 'Which lesson is the most difficult for you?', 'What do you do when you are tired?', 'How often do you do that?',
    'What was the best part?', 'Who did you go with?', 'What happened next?', 'Why do you like it?', 'How was it?', 'What do you like about it?',
  ],
  B1: [
    'What kind of music do you listen to when you study?', 'Have you ever tried food from another country?', 'Which country would you like to visit, and why?',
    'What was the last film you really enjoyed?', 'What are your plans for the weekend?', 'What would you like to learn next?',
    'How did you get interested in that?', 'What do you find most difficult about it?', 'Would you recommend it to a friend?',
    'Do you prefer studying alone or with friends?', 'What do you do when you feel stressed?', 'What was your favourite trip?',
    'How long have you been doing that?', 'What made it so special?', 'How did it go?', 'What did you like most about it?', 'What would you like to see there?', 'Can you tell me more about it?',
  ],
  B2: [
    "What's the best advice anyone has ever given you?", 'Do you think technology helps people learn?', 'How would you change your school if you could?',
    "What's a skill you wish you had learned earlier?", 'Would you rather live in a big city or a small town?', "What's a book or film that has stayed with you?",
    'How do you usually deal with a busy week?', 'What do you think you will be doing in five years?', 'What made you feel that way?',
    'Looking back, would you do anything differently?', 'How did that turn out in the end?', 'What do your friends think about it?',
    'Is that something you have always enjoyed?', 'Could you give me an example?',
  ],
  C1: [
    'What do you think people get wrong about your generation?', 'How has the way you learn changed over the years?', 'Do you think being busy is the same as being productive?',
    'What would you say has shaped your opinion on that?', 'Is there a downside to it that people tend to overlook?', 'How would you explain that to someone who disagrees?',
    'What role does music play in your daily life?', 'Do you tend to plan ahead or go with the flow?', 'What makes a place feel like home to you?',
    'What would it take to change your mind?', 'Could you elaborate on that?',
  ],
  C2: [
    'To what extent do you think language shapes the way we think?', 'What distinction would you draw between the two?', 'Do you suppose that says more about us than about the thing itself?',
    'What is the most persuasive argument against your own view?', 'Is nostalgia a comfort or a trap, in your view?', 'What tends to get lost in translation between Turkish and English?',
    'Would you still feel that way if the circumstances were reversed?', 'What nuance do people usually miss there?', 'How did you arrive at that conclusion?',
  ],
}

export const REACTIONS = [
  'That sounds great!', 'That sounds fun!', 'How nice!', 'Wow, really?', 'I love that!', 'Good idea!', 'Great answer!', 'Me too!',
  'Oh, I see.', "That's interesting!", 'That sounds interesting!', 'That sounds relaxing!', 'How cute!', 'Good luck!', "That's a good point.", "I'm sorry to hear that.", 'That sounds difficult.', 'Well done!',
  'Good for you!', 'That sounds delicious!', 'I understand.', 'No problem, take your time.', "Let's talk about something else.",
  "Sorry, I didn't understand. Can you say that again?", "I'm great, thank you!", "You're welcome!", 'Nice to meet you!',
  'What a lovely idea!', 'I know what you mean.', 'That makes sense.', 'That must have been exciting!', 'Goodbye! It was nice talking to you.',
  "See you next time!", 'Your English is getting better!', 'I completely agree.', "That's a fascinating way to look at it.",
]

export const boardStart = (level: UserLevel, random = Math.random) =>
  STARTS[level][Math.floor(random() * STARTS[level].length)]!

/** Sohbette henüz sorulmamış hazır sorular. */
export function freshQuestions(level: UserLevel, said: readonly string[]): string[] {
  const all = said.join(' ').toLowerCase()
  return QUESTIONS[level].filter((q) => !all.includes(q.toLowerCase()))
}

/** Cümlenin kayıtlı parçalarını ayırır; art arda gelen kayıtsız cümleler tek istek olarak kalır. */
export function speechParts(text: string, recorded: (text: string) => boolean): { text: string; recorded: boolean }[] {
  // Model "That makes sense." yerine "That makes sense!" yazabilir; kayıt aynıdır.
  const find = (piece: string) =>
    [piece, piece.replace(/!$/, '.'), piece.replace(/\.$/, '!')].find(recorded)
  const whole = find(text)
  if (whole) return [{ text: whole, recorded: true }]
  const sentences = text.trim().split(/(?<=[.!?])\s+/)
  const parts: { text: string; recorded: boolean }[] = []
  for (let i = 0; i < sentences.length; ) {
    // İki cümlelik kayıtlar da var ("Sorry, I didn't understand. Can you say that again?").
    const pair = sentences.slice(i, i + 2).join(' ')
    const size = i + 1 < sentences.length && find(pair) ? 2 : 1
    const piece = size === 2 ? pair : sentences[i]!
    const last = parts.at(-1)
    const clip = find(piece)
    if (clip) parts.push({ text: clip, recorded: true })
    else if (last && !last.recorded) last.text += ` ${piece}`
    else parts.push({ text: piece, recorded: false })
    i += size
  }
  return parts
}
