/** Possessive ending with apostrophe: Nakkaş → "Nakkaş'ın", Ali → "Ali'nin". */
export function genitive(name: string): string {
  const word = name.trim().toLocaleLowerCase('tr')
  const vowels = word.match(/[aeıioöuü]/g)
  const last = vowels?.[vowels.length - 1] ?? 'i'
  const ending = 'aı'.includes(last) ? 'ın' : 'ei'.includes(last) ? 'in' : 'ou'.includes(last) ? 'un' : 'ün'
  return `${name.trim()}'${/[aeıioöuü]$/.test(word) ? 'n' : ''}${ending}`
}
