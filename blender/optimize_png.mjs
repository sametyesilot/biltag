// Küçük resim ve rozet PNG'lerini 256 renkli palete indirir (libimagequant); yol ve ölçü aynı kalır.
// Önce: npm i --no-save sharp   Sonra: node blender/optimize_png.mjs
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

let before = 0
let after = 0
for (const file of globSync('public/models/**/*.png')) {
  const old = readFileSync(file)
  // Paletli dosya zaten işlenmiştir.
  const next = old[25] === 3 ? old : await sharp(old).png({ palette: true, quality: 92, effort: 10, dither: 0.9 }).toBuffer()
  if (next.length < old.length) writeFileSync(file, next)
  before += old.length
  after += Math.min(next.length, old.length)
}
console.log(`png: ${(before / 1e6).toFixed(1)} -> ${(after / 1e6).toFixed(1)} MB`)
