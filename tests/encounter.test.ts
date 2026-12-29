import { expect, it } from 'vitest'
import { volley } from '../src/rules/encounter'

type Point = { x: number; z: number }
type Spore = { from: Point; to: Point }
type Route = { wait: number; via?: Point; retreat?: number; rest?: number }

const width = 960
const height = 600
const speed = 246 / 60
const contact = 7 + 6
const pickupRadius = 40
const fork = 36
const pickupDeadline = 168
const end = 380

function advance(from: Point, target: Point): Point {
  const dx = target.x - from.x
  const dz = target.z - from.z
  const fraction = Math.min(1, speed / (Math.hypot(dx, dz) || 1))
  return {
    x: Math.min(width - 16, Math.max(16, from.x + fraction * dx)),
    z: Math.min(height - 16, Math.max(16, from.z + fraction * dz)),
  }
}

function separationSquared(from: Point, to: Point, spore: Spore) {
  const x = spore.from.x - from.x
  const z = spore.from.z - from.z
  const dx = spore.to.x - to.x - x
  const dz = spore.to.z - to.z - z
  const time = Math.min(1, Math.max(0, -(x * dx + z * dz) / (dx * dx + dz * dz || 1)))
  return (x + time * dx) ** 2 + (z + time * dz) ** 2
}

const points = [2, 5, 9, 12].flatMap(wave => [-1, 1].flatMap(side => [0, 1, 2].map(lane => ({ wave, side, lane }))))

function approach({ wave, side, lane }: typeof points[number], variant: number) {
  const z = 300 + side * (36 + 32 * lane)
  const start = { x: 262 - lane * 7, z: z + side * 83 }
  const entry = { x: 350, z }
  const canister = { x: 502 + lane * 33, z: z + side * (lane * 20 - 22) }
  const exit = { x: 415, z: z - side * 153 }
  const refuge = { x: 135, z: z - side * 180 }
  const field: Spore[][] = Array.from({ length: end }, () => [])

  function fire(kind: string, from: Point, aim: Point, tick: number, wave: number, beat: number) {
    const angle = Math.atan2(aim.z - from.z, aim.x - from.x)
    for (const { vx, vz } of volley(kind, angle, wave, beat, variant)) {
      let previous = from
      for (let i = tick; i < end; i++) {
        const next = { x: previous.x + vx / 60, z: previous.z + vz / 60 }
        field[i].push({ from: previous, to: next })
        if (next.x < 0 || next.x > width || next.z < 0 || next.z > height) break
        previous = next
      }
    }
  }

  // Start during the previous wave. These spores stay in flight across the transition.
  fire('spitter', { x: 170, z: z + side * 184 }, start, 0, wave - 1, lane)
  const carry = field[fork].length
  // The next wave's warning fixes all of these headings at the shared entry point.
  fire('spitter', { x: 600 + lane * 13, z: z - side * (lane * 51 - 28) }, entry, fork + 16, wave, lane)
  fire('eye', { x: 525 - lane * 17, z: z + side * 106 }, entry, fork + 27, wave, lane + wave)
  if (wave >= 5) fire('spitter', { x: 630, z: z - side * 121 }, entry, fork + 53, wave, lane + 1)
  if (wave >= 9) fire('giant', { x: 760, z: z - side * 53 }, entry, fork + 36, wave, lane + wave)

  function play(route: Route) {
    let hero = start
    let via = route.via
    const turn = { x: exit.x + (route.retreat ?? 0), z: exit.z }
    let picked = -1
    let escape = -1
    let sheltered = -1
    let closest = Infinity
    for (let tick = 0; tick < end; tick++) {
      const target = tick < fork + route.wait ? entry
        : picked < 0 ? via ?? canister
        : escape < 0 || tick < escape + (route.rest ?? 0) ? turn : refuge
      const next = advance(hero, target)
      for (const spore of field[tick]) closest = Math.min(closest, separationSquared(hero, next, spore))
      if (closest <= contact ** 2) break
      if (via && next.x === via.x && next.z === via.z) via = undefined
      if (picked < 0 && tick <= pickupDeadline && Math.hypot(next.x - canister.x, next.z - canister.z) < pickupRadius) picked = tick
      if (picked >= 0 && escape < 0 && next.x === turn.x && next.z === turn.z) escape = tick
      if (sheltered < 0 && next.x === refuge.x && next.z === refuge.z) sheltered = tick
      hero = next
    }
    return { picked, escape, sheltered, clearance: Math.sqrt(closest) - contact, clean: sheltered >= 0 && closest > contact ** 2, route }
  }

  const rush = play({ wait: 0 })
  const hold = play({ wait: 22 })
  const alternatives = [rush, hold]
  for (const wait of [0, 10, 20, 30, 40, 50, 60, 70]) {
    for (const offset of [-130, -100, -75, -50, -25, 0, 25, 50, 75, 100, 130]) {
      for (const retreat of [-105, -60, 0, 65, 110]) {
        alternatives.push(play({ wait, via: { x: (entry.x + canister.x) / 2, z: z + offset }, retreat }))
      }
    }
  }
  if (!alternatives.some(route => route.clean)) {
    for (const wait of [0, 5, 15, 25, 35, 45, 55, 65, 75]) {
      for (const progress of [0.25, 0.4, 0.6, 0.75]) {
        for (const offset of [-90, -60, -30, 0, 30, 60, 90]) {
          for (const retreat of [-105, -60, 0, 65, 110]) {
            const via = { x: entry.x + (canister.x - entry.x) * progress, z: z + offset }
            for (const rest of [0, 18, 36]) alternatives.push(play({ wait, via, retreat, rest }))
          }
        }
      }
    }
  }
  const read = alternatives.filter(route => route.clean).sort((a, b) => a.picked - b.picked || b.clearance - a.clearance)[0]
  return { carry, rush, hold, read, start, entry, canister, exit, refuge }
}

it('gives runners no fire and preserves the committed directions and speed of the opening fan', () => {
  expect(volley('drone', 0, 1, 0)).toEqual([])
  const heading = Math.PI / 3
  const fan = volley('spitter', heading, 1, 0, 1)
  expect(fan).toHaveLength(5)
  expect(fan[2].vx).toBeCloseTo(Math.cos(heading) * 155)
  expect(fan[2].vz).toBeCloseTo(Math.sin(heading) * 155)
  const seam = volley('spitter', heading, 1, 0)
  expect(seam).toHaveLength(4)
  expect(seam.map(ray => Math.atan2(ray.vz, ray.vx) - heading)[1]).toBeCloseTo(-0.145)
  expect(seam.map(ray => Math.atan2(ray.vz, ray.vx) - heading)[2]).toBeCloseTo(0.145)
  expect(volley('eye', heading, 6, 0)).not.toEqual(volley('eye', heading, 6, 1))
})

it('compares safe canister routes across 24 matched encounters and carries over the previous volley', () => {
  const results = [1, 2, 3].map(variant => {
    const matches = points.map(point => approach(point, variant))
    if (variant === 3) expect(points.filter((_, i) => !matches[i].read || !matches[i].carry)).toEqual([])
    return {
      variant,
      rush: matches.filter(x => x.rush.clean).length,
      hold: matches.filter(x => x.hold.clean).length,
      read: matches.filter(x => x.read?.clean).length,
      rushOnly: matches.filter(x => x.rush.clean && !x.hold.clean).length,
      holdOnly: matches.filter(x => x.hold.clean && !x.rush.clean).length,
      detour: matches.filter(x => x.read?.clean && !x.rush.clean && !x.hold.clean).length,
    }
  })
  console.table(results)
  const selected = results[2]
  expect(selected.read).toBe(points.length)
  expect(selected.rushOnly).toBeGreaterThan(0)
  expect(selected.holdOnly).toBeGreaterThan(0)
  expect(selected.detour).toBeGreaterThan(0)
})

it('traces a clean late-wave pickup and retreat when both direct policies get hit', () => {
  const { read, rush, hold, start, entry, canister, exit, refuge } = approach({ wave: 12, side: -1, lane: 0 }, 3)
  expect(rush.clean).toBe(false)
  expect(hold.clean).toBe(false)
  expect(read).toBeDefined()
  if (!read) return
  expect(read.picked).toBeGreaterThan(fork)
  expect(read.escape).toBeGreaterThan(read.picked)
  expect(read.sheltered).toBeGreaterThan(read.escape)
  expect(read.clearance).toBeGreaterThan(0)
  console.info('Wave 12 path', {
    start,
    entry,
    via: read.route.via,
    canister,
    exit: { x: exit.x + (read.route.retreat ?? 0), z: exit.z },
    refuge,
    waitTicks: read.route.wait,
    pickupTick: read.picked,
    exitTick: read.escape,
    restTicks: read.route.rest ?? 0,
    refugeTick: read.sheltered,
    clearance: read.clearance,
  })
})
