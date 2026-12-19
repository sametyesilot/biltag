import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_1P_YAW_RAD,
  clampHeadAngles,
  computeCameraPose,
  focusSeat,
  getCameraSnapshot,
  getLastStepTimeMs,
  setCameraMode,
  setSeatBounds,
  stepSeat,
} from '../cameraStore.ts'

describe('cameraStore (T-03)', () => {
  it('switches between 1P, 3P, and room modes and focuses seats within bounds', () => {
    setSeatBounds(0, 5)
    setCameraMode('1P')
    assert.equal(getCameraSnapshot().mode, '1P')

    setCameraMode('3P')
    assert.equal(getCameraSnapshot().mode, '3P')

    setCameraMode('room')
    focusSeat(3)
    assert.equal(getCameraSnapshot().focusedSeat, 3)

    focusSeat(99)
    assert.equal(getCameraSnapshot().focusedSeat, 4)

    focusSeat(-5)
    assert.equal(getCameraSnapshot().focusedSeat, 0)

    stepSeat(1)
    assert.equal(getCameraSnapshot().focusedSeat, 1)
    assert.ok(getLastStepTimeMs() >= 0)
    stepSeat(-1)
    assert.equal(getCameraSnapshot().focusedSeat, 0)
  })

  it('clamps 1P head rotation strictly to ±60 degrees horizontally', () => {
    const clampedHigh = clampHeadAngles(Math.PI, Math.PI)
    assert.ok(Math.abs(clampedHigh.yaw - MAX_1P_YAW_RAD) < 1e-6)

    const clampedLow = clampHeadAngles(-Math.PI, -Math.PI)
    assert.ok(Math.abs(clampedLow.yaw + MAX_1P_YAW_RAD) < 1e-6)
  })

  it('computes distinct poses for 1P, 3P, and room modes centered on focused seat', () => {
    const p1 = computeCameraPose('1P', 2, 0, 0)
    const p3 = computeCameraPose('3P', 2, 0, 0)
    const room = computeCameraPose('room', 2, 0, 0)

    assert.equal(p1.position[0], 8)
    assert.ok(p3.position[2] > p1.position[2])
    assert.ok(room.position[2] > p3.position[2])
    assert.equal(room.target[0], 8)
  })
})
