import { describe, expect, it } from 'vitest'
import { clawPoint, gripSide, initialGrip, linedUp, strike } from '../src/rules/grip'

describe('giant grip', () => {
  it.each([[6, 4], [8, 5]])('breaks the wave %i grip in %i hits from any lane', (wave, hits) => {
    let grip = initialGrip(wave)
    expect(grip).toBe(hits)
    for (const z of [100, 300, 500]) expect(linedUp(wave, grip, { x: 250, z })).toBe(true)
    for (let remaining = hits; remaining > 0; remaining--) {
      expect(gripSide(wave, grip)).toBe('either')
      grip = strike(wave, grip, 'either')
      expect(grip).toBe(remaining - 1)
    }
    expect(gripSide(wave, grip)).toBe('free')
    expect(linedUp(wave, grip, { x: 250, z: 300 })).toBe(false)
    expect(strike(wave, grip, 'free')).toBe(0)
  })

  it.each([
    [10, 'bottom', 'top'],
    [12, 'top', 'bottom'],
  ] as const)('requires four hits per side on wave %i', (wave, first, second) => {
    let grip = initialGrip(wave)
    expect(grip).toBe(8)
    expect(strike(wave, grip, second)).toBe(grip)
    for (let remaining = 8; remaining > 4; remaining--) {
      expect(gripSide(wave, grip)).toBe(first)
      grip = strike(wave, grip, first)
      expect(grip).toBe(remaining - 1)
    }
    expect(gripSide(wave, grip)).toBe(second)
    expect(strike(wave, grip, first)).toBe(grip)
    for (let remaining = 4; remaining > 0; remaining--) {
      expect(gripSide(wave, grip)).toBe(second)
      grip = strike(wave, grip, second)
      expect(grip).toBe(remaining - 1)
    }
    expect(gripSide(wave, grip)).toBe('free')
  })

  it('resolves the alignment boundaries and claw positions for the active side', () => {
    const enemy = { x: 500, z: 300, grip: 8 }
    expect(linedUp(12, 8, { x: 250, z: 215 })).toBe(true)
    expect(linedUp(12, 8, { x: 250, z: 216 })).toBe(false)
    expect(linedUp(12, 4, { x: 250, z: 384 })).toBe(false)
    expect(linedUp(12, 4, { x: 250, z: 385 })).toBe(true)
    expect(clawPoint(enemy, 12)).toEqual({ x: 447, z: 324 })
    expect(clawPoint(enemy, 10)).toEqual({ x: 553, z: 324 })
    expect(clawPoint({ ...enemy, grip: 4 }, 8)).toEqual({ x: 447, z: 324 })
  })
})
