import type { RoomPlayer } from '../types/index.ts'
import { SEAT_SPACING } from './areaSceneUtils.ts'

export interface RoomSeatView {
  seatIndex: number
  position: [number, number, number]
  player: RoomPlayer | null
  isEmpty: boolean
}

export function buildRoomSeats(
  seatCount: number = 5,
  players: RoomPlayer[] = [],
  spacing: number = SEAT_SPACING,
): RoomSeatView[] {
  const bySeat = new Map<number, RoomPlayer>()
  for (const player of players) {
    if (player.online) {
      bySeat.set(player.seat, player)
    }
  }

  const seats: RoomSeatView[] = []
  for (let i = 0; i < seatCount; i++) {
    const player = bySeat.get(i) ?? null
    seats.push({
      seatIndex: i,
      position: [i * spacing, 0, 0],
      player,
      isEmpty: player === null,
    })
  }
  return seats
}
