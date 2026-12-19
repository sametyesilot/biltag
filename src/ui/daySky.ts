// Günün saatleri ↔ gökyüzü rengi. Scroll ilerledikçe sayfa bir günü yaşar.
const SKY: [number, string, string][] = [
  [0, '#2a1a3e', '#ff8a4c'], // 07:30 gün doğumu
  [0.3, '#1b3a8f', '#4f8dff'], // öğlen
  [0.6, '#163c7a', '#2bb3a3'], // öğleden sonra
  [0.85, '#2b1259', '#c13dff'], // akşam
  [1, '#120a2e', '#ff4f8b'], // gece
]
export const START_MIN = 7 * 60 + 30
export const END_MIN = 20 * 60 + 30

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = (s: number) => Math.round(((pa >> s) & 255) + ((((pb >> s) & 255) - ((pa >> s) & 255)) * t))
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}
/** Günün 0..1 anı → [gökyüzü, parıltı] rengi. */
export function skyAt(p: number) {
  let i = 0
  while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++
  const [p0, t0, b0] = SKY[i], [p1, t1, b1] = SKY[i + 1]
  const t = Math.min(1, Math.max(0, (p - p0) / (p1 - p0)))
  return [mix(t0, t1, t), mix(b0, b1, t)]
}

/** "16:00" → o saatin [gökyüzü, parıltı] rengi. */
export function skyForTime(time: string) {
  const [h = 0, m = 0] = time.split(':').map(Number)
  return skyAt(Math.min(1, Math.max(0, (h * 60 + m - START_MIN) / (END_MIN - START_MIN))))
}
