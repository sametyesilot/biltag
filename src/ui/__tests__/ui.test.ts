import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { RARITY_META, MOTION_TOKENS } from '../../styles/tailwind-theme.ts'
import {
  accessibilityActions,
  getAccessibilitySnapshot,
  isReducedMotionPreferred,
} from '../accessibility.ts'
import { SUPPORTED_LANGUAGES, setAppLanguage, translate } from '../i18n/index.ts'

const ROOT = process.cwd()

describe('BilTAG UI Design System & Assets', () => {
  it('resolves every CSS custom property referenced in theme.css inside tokens.css', () => {
    const tokens = fs.readFileSync(path.join(ROOT, 'src/styles/tokens.css'), 'utf8')
    const theme = fs.readFileSync(path.join(ROOT, 'src/styles/theme.css'), 'utf8')
    const defined = new Set([...tokens.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]))
    const referenced = new Set([...theme.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]))
    const missing = [...referenced].filter((v) => !defined.has(v))
    assert.deepEqual(missing, [])
    assert.match(tokens, /\[data-contrast='high'\]/)
    assert.match(tokens, /\[data-font='dyslexic'\]/)
    assert.match(tokens, /\[data-reduced-motion='true'\]/)
  })

  it('defines all four rarity tiers and non-linear motion durations within 150-800ms', () => {
    assert.deepEqual(Object.keys(RARITY_META).sort(), ['common', 'epic', 'legendary', 'rare'])
    for (const dur of Object.values(MOTION_TOKENS.duration)) {
      assert.ok(dur >= 0.15 && dur <= 0.8, `duration ${dur} out of 150-800ms budget`)
    }
  })

  it('verifies all wardrobe thumbnail PNGs referenced by WardrobePage exist on disk', () => {
    const wardrobe = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'content/wardrobe.json'), 'utf8'),
    ) as { items: { id: string }[] }
    assert.ok(wardrobe.items.length >= 19)
    for (const item of wardrobe.items) {
      const thumbPath = path.join(ROOT, 'public/models/thumbs/wardrobe', `${item.id}.png`)
      assert.ok(fs.existsSync(thumbPath), `Missing wardrobe thumbnail: ${thumbPath}`)
    }
  })

  it('verifies area shop item thumbnails referenced by ShopItemPreview exist for showcase areas', () => {
    for (const areaId of ['room', 'pizzeria', 'library']) {
      const area = JSON.parse(
        fs.readFileSync(path.join(ROOT, 'content/areas', `${areaId}.json`), 'utf8'),
      ) as { items: { id: string }[] }
      for (const item of area.items) {
        const thumbPath = path.join(ROOT, 'public/models/thumbs', areaId, `${item.id}.png`)
        assert.ok(fs.existsSync(thumbPath), `Missing item thumbnail: ${thumbPath}`)
      }
    }
  })
})

describe('T-11 Accessibility & T-12 i18n (TR/EN/AR-RTL/UK)', () => {
  it('keeps TR, EN, AR, UK dictionaries in complete key parity with RTL Arabic', () => {
    const dicts = ['tr', 'en', 'ar', 'uk'].map((code) => ({
      code,
      data: JSON.parse(
        fs.readFileSync(path.join(ROOT, 'src/ui/i18n', `${code}.json`), 'utf8'),
      ) as Record<string, string>,
    }))
    const baseKeys = Object.keys(dicts[0].data).sort()
    assert.ok(baseKeys.length >= 30)
    for (const { code, data } of dicts) {
      assert.deepEqual(Object.keys(data).sort(), baseKeys, `Key mismatch in ${code}.json`)
      for (const [k, v] of Object.entries(data)) {
        assert.ok(v.trim().length > 0, `Empty translation ${code}.${k}`)
      }
    }
    const ar = SUPPORTED_LANGUAGES.find((l) => l.code === 'ar')
    assert.equal(ar?.dir, 'rtl')
  })

  it('switches language and translates keys cleanly across all 4 languages', () => {
    setAppLanguage('ar')
    assert.equal(translate('nav.map'), 'مسار اليوم')
    setAppLanguage('uk')
    assert.equal(translate('nav.map'), 'Маршрут дня')
    setAppLanguage('en')
    assert.equal(translate('nav.map'), 'Daily Route')
    setAppLanguage('tr')
    assert.equal(translate('nav.map'), 'Günün Rotası')
  })

  it('updates accessibility settings and reducedMotion flag cleanly', () => {
    accessibilityActions.update({
      highContrast: true,
      dyslexicFont: true,
      reducedMotion: true,
      speechRate: 0.75,
    })
    const snap = getAccessibilitySnapshot()
    assert.equal(snap.highContrast, true)
    assert.equal(snap.dyslexicFont, true)
    assert.equal(isReducedMotionPreferred(), true)
    assert.equal(snap.speechRate, 0.75)

    // Restore defaults
    accessibilityActions.update({
      highContrast: false,
      dyslexicFont: false,
      reducedMotion: false,
      speechRate: 1,
    })
  })
})
