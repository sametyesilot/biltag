import type { RoomPlayer } from '@/types'

export type RoomMember = RoomPlayer & { uid?: string }

/** Every seat keeps one colour: in the dock, on the player card and next to chat messages. */
const SEAT_COLORS = ['#ff9f6e', '#6fd3c1', '#ff9bb0', '#9db8ff', '#c7e36b'] as const

export const seatColor = (seat: number | undefined) => (seat === undefined ? '#b9b4c7' : (SEAT_COLORS[seat] ?? '#b9b4c7'))

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? ''

export const initials = (name: string) => {
  const words = name.trim().split(/\s+/)
  const last = words.length > 1 ? words[words.length - 1] : ''
  return ((words[0]?.[0] ?? '?') + (last?.[0] ?? '')).toLocaleUpperCase('tr')
}

export const STATUS_TR: Record<RoomPlayer['status'], string> = {
  idle: 'Müsait',
  solving: 'Görev çözüyor',
  duel: 'Düelloda',
}
