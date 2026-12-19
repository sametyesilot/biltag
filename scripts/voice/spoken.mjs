// Flash modeli rakam ve simgeleri kendisi açmaz; okunacak biçime biz çeviririz. Ekrandaki yazı değişmez.
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

export function numberWords(n) {
  if (n < 20) return ONES[n]
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${numberWords(n % 100)}` : ''}`
  if (n < 1_000_000) return `${numberWords(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${numberWords(n % 1000)}` : ''}`
  return String(n)
}

export function spokenForm(text) {
  return text
    .replace(/(\d)\s*([ap])m\b/g, '$1 $2.m.')
    .replace(/\$(\d+)\.(\d{2})/g, (_, d, c) => `${numberWords(+d)} dollars${+c ? ` and ${numberWords(+c)} cents` : ''}`)
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) =>
      +m === 0 ? `${numberWords(+h)} o'clock` : `${numberWords(+h)} ${+m < 10 ? 'oh ' : ''}${numberWords(+m)}`)
    .replace(/\b20(\d{2})\b/g, (_, y) => (+y < 10 ? `two thousand ${numberWords(+y)}` : `twenty ${numberWords(+y)}`))
    .replace(/(\d),(\d{3})\b/g, '$1$2')
    .replace(/(\d+)%/g, (_, n) => `${numberWords(+n)} percent`)
    .replace(/\b(\d+)(?![\d]|st|nd|rd|th|\w)/g, (_, n) => numberWords(+n))
    .replace(/\bA\+/g, 'A positive')
    .replace(/\s+\/\s+/g, ', ')
    .replace(/&/g, 'and')
}
