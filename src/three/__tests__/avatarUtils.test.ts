import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {
  applyGltfOutfitVisibility,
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

  it('hides head accessories and hair in 1P mode when hideHeadAccessories is true', () => {
    const root = new THREE.Group()
    const body = new THREE.Object3D()
    body.name = 'body'
    const hair = new THREE.Object3D()
    hair.name = 'hair-curly'
    const glasses = new THREE.Object3D()
    glasses.name = 'acc-glasses'
    const hoodie = new THREE.Object3D()
    hoodie.name = 'top-hoodie'
    const watch = new THREE.Object3D()
    watch.name = 'acc-watch'
    root.add(body, hair, glasses, hoodie, watch)

    const avatar = { hair: 'hair-curly', outfitIds: ['top-hoodie', 'acc-glasses', 'acc-watch'] }
    applyGltfOutfitVisibility(root, avatar, { hideHeadAccessories: false })
    assert.equal(hair.visible, true)
    assert.equal(glasses.visible, true)
    assert.equal(hoodie.visible, true)
    assert.equal(watch.visible, true)

    applyGltfOutfitVisibility(root, avatar, { hideHeadAccessories: true })
    assert.equal(body.visible, true)
    assert.equal(hair.visible, false)
    assert.equal(glasses.visible, false)
    assert.equal(hoodie.visible, true)
    assert.equal(watch.visible, true)
  })
})
