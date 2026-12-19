import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildRoomSeats } from '../roomSceneUtils.ts'
import type { RoomPlayer } from '../../types/index.ts'

describe('roomSceneUtils (T-02)', () => {
  it('maps players to their assigned seat indices and marks remaining seats empty/dimmed', () => {
    const players: RoomPlayer[] = [
      {
        seat: 0,
        displayName: 'Samet',
        avatar: { outfitIds: ['top-hoodie'], hair: 'hair-short' },
        power: 35,
        placed: { 'desk-center': 'laptop' },
        status: 'idle',
        online: true,
      },
      {
        seat: 3,
        displayName: 'Yunus',
        avatar: { outfitIds: ['top-shirt'], hair: 'hair-curly' },
        power: 50,
        placed: { 'desk-left': 'desk-lamp' },
        status: 'solving',
        online: true,
      },
    ]

    const seats = buildRoomSeats(5, players)
    assert.equal(seats.length, 5)

    assert.equal(seats[0].seatIndex, 0)
    assert.equal(seats[0].isEmpty, false)
    assert.equal(seats[0].player?.displayName, 'Samet')
    assert.deepEqual(seats[0].position, [0, 0, 0])

    assert.equal(seats[1].seatIndex, 1)
    assert.equal(seats[1].isEmpty, true)
    assert.equal(seats[1].player, null)
    assert.deepEqual(seats[1].position, [4, 0, 0])

    assert.equal(seats[3].seatIndex, 3)
    assert.equal(seats[3].isEmpty, false)
    assert.equal(seats[3].player?.status, 'solving')
    assert.deepEqual(seats[3].position, [12, 0, 0])
  })

  it('treats offline players as empty seats', () => {
    const players: RoomPlayer[] = [
      {
        seat: 2,
        displayName: 'OfflineUser',
        avatar: { outfitIds: [], hair: 'hair-short' },
        power: 0,
        placed: {},
        status: 'idle',
        online: false,
      },
    ]
    const seats = buildRoomSeats(5, players)
    assert.equal(seats[2].isEmpty, true)
  })
})
