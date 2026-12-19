import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  pickAnimationClipName,
  resolveAvatarAppearance,
} from '../avatarUtils.ts'

describe('avatarUtils (T-04)', () => {
  it('maps wardrobe outfitIds and hair into stylized visual attributes and accessories', () => {
    const appearance = resolveAvatarAppearance({
      hair: 'hair-curly',
      outfitIds: [
        'top-leather-jacket',
        'bottom-cargo',
        'shoes-gold-sneakers',
        'acc-headphones',
        'acc-crown',
      ],
    })

    assert.equal(appearance.hairVariant, 'curly')
    assert.equal(appearance.topVariant, 'leather-jacket')
    assert.equal(appearance.shoesColor, '#f59e0b')
    assert.equal(appearance.accessories.headphones, true)
    assert.equal(appearance.accessories.crown, true)
    assert.equal(appearance.accessories.glasses, false)
  })

  it('chooses typing/solving clip when solving and idle clip otherwise', () => {
    const clips = ['Idle', 'Typing', 'Sit']
    assert.equal(pickAnimationClipName(clips, 'solving'), 'Typing')
    assert.equal(pickAnimationClipName(clips, 'idle'), 'Idle')
    assert.equal(pickAnimationClipName(['Sit'], 'idle'), 'Sit')
  })
})
