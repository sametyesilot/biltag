import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  getMentorTriggerSnapshot,
  pickMentorClipName,
  resolveMentorPlacement,
  triggerMentorAction,
} from '../mentorCharacterUtils.ts'

describe('mentorCharacterUtils (T-14)', () => {
  it('picks talking, pointing, or idle animation clips accurately', () => {
    const clips = ['Idle', 'Talking', 'Pointing']
    assert.equal(pickMentorClipName(clips, 'talk'), 'Talking')
    assert.equal(pickMentorClipName(clips, 'point'), 'Pointing')
    assert.equal(pickMentorClipName(clips, 'idle'), 'Idle')

    const trClips = ['konusma', 'isaret', 'bekleme']
    assert.equal(pickMentorClipName(trClips, 'talk'), 'konusma')
    assert.equal(pickMentorClipName(trClips, 'point'), 'isaret')
  })

  it('tracks triggered mentor actions for AreaScene and MentorPanel', () => {
    triggerMentorAction('point')
    assert.equal(getMentorTriggerSnapshot().action, 'point')
    assert.ok(getMentorTriggerSnapshot().seq >= 1)

    triggerMentorAction('talk')
    assert.equal(getMentorTriggerSnapshot().action, 'talk')
  })

  it('places mentor in the area corner with cute scale in kidsMode', () => {
    const normal = resolveMentorPlacement(false)
    const kids = resolveMentorPlacement(true)
    assert.deepEqual(normal.position, [-1.55, 0, -1.35])
    assert.equal(normal.variant, 'guide')
    assert.equal(kids.variant, 'cute')
    assert.ok(kids.scale > 0)
  })
})
