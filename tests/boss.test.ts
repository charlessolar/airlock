import {expect, test} from 'vitest'
import {begin, COST, CYCLE, HZ, neutral, spawn, step, suction, supply, WARN, WIDTH, type Input, type World} from '../src/rules/airlock'

const brace = {...neutral(), brace: true}
const vent = {...brace, vent: true}
const up = {...neutral(), z: -1}
const down = {...neutral(), z: 1}

function bay(wave: number) {
  const world = begin(1, 92)
  world.enemies.length = 0
  world.drops.length = 0
  world.wave = wave
  world.player.air = 100
  return {world, giant: spawn(world, 'giant', 640, 300, 0)}
}

function hold(world: World, input: Input, ticks: number) {
  const events: World['events'] = []
  for (let tick = 0; tick < ticks; tick++) {
    step(world, input)
    events.push(...world.events)
  }
  return events
}

function pull(world: World) {
  step(world, vent)
  expect(world.events.map(event => event.kind)).toContain('open')
  expect(world.opening).toBe(CYCLE)
  return hold(world, brace, CYCLE)
}

test('the wave 12 giant holds through an unaimed pull', () => {
  const {world, giant} = bay(12)
  step(world, vent)
  expect(world.opening).toBe(CYCLE)
  const warning = hold(world, brace, WARN - 1)
  expect(warning.some(event => event.kind === 'shoot')).toBe(false)
  expect(giant).toMatchObject({x: 640, z: 300, grip: 8})
  step(world, brace)
  expect(suction(world)).toBe(true)
  expect(world.events.map(event => event.kind)).toContain('pull')

  const events = hold(world, brace, CYCLE - WARN)
  expect(events.map(event => event.kind)).toContain('slam')
  expect(events.filter(event => ['shoot', 'grip', 'eject', 'bossOut'].includes(event.kind))).toEqual([])
  expect(world.enemies).toEqual([giant])
  expect(giant).toMatchObject({x: 640, z: 300, grip: 8, hp: 20})
  expect(world).toMatchObject({over: false, opening: 0, ejected: 0, ventCount: 1})
})

test('aligned pilots start hitting a grip when they brace during suction', () => {
  const {world, giant} = bay(12)
  hold(world, up, 32)
  step(world, vent)
  const warning = hold(world, brace, WARN - 1)
  expect(warning.filter(event => event.kind === 'shoot')).toEqual([])

  const unlocked = hold(world, neutral(), 25)
  expect(suction(world)).toBe(true)
  expect(world.player.locked).toBe(false)
  expect(world.player.z).toBeLessThan(215)
  expect(unlocked.filter(event => ['shoot', 'grip'].includes(event.kind))).toEqual([])
  expect(giant.grip).toBe(8)

  const locked = hold(world, brace, world.opening)
  expect(locked.filter(event => event.kind === 'grip').map(event => event.value)).toEqual([7, 6, 5, 4])
  expect(giant.grip).toBe(4)
  expect(world.ventCount).toBe(1)
})

test('wave 6 breaks every grip from one lane and clears on the next pull', () => {
  const {world, giant} = bay(6)
  hold(world, up, 24)
  const lane = world.player.z
  const events = pull(world)
  expect(events.filter(event => event.kind === 'grip').map(event => event.value)).toEqual([3, 2, 1, 0])
  expect(events.filter(event => event.kind === 'break').map(event => event.value)).toEqual([0])
  expect(giant).toMatchObject({x: 640, z: 300, grip: 0})
  expect(world).toMatchObject({over: false, ejected: 0})

  hold(world, brace, world.cooldown)
  expect(world.player.z).toBe(lane)
  expect(world.enemies).toEqual([giant])
  expect(pull(world).filter(event => event.kind === 'bossOut')).toHaveLength(1)
  expect(world).toMatchObject({won: true, ejected: 1, ventCount: 2})
})

test('wave 12 keeps a broken grip, requires a side change, and clears after the release vent', () => {
  const {world, giant} = bay(12)
  hold(world, up, 24)
  expect(world.player.z).toBeLessThan(215)
  const top = pull(world)
  expect(top.filter(event => event.kind === 'grip').map(event => event.value)).toEqual([7, 6, 5, 4])
  expect(top.filter(event => event.kind === 'break').map(event => event.value)).toEqual([4])
  expect(giant.grip).toBe(4)
  expect(world.advice).toBe('MOVE DOWN')

  hold(world, brace, world.cooldown)
  const unchanged = pull(world)
  expect(unchanged.filter(event => ['grip', 'eject'].includes(event.kind))).toEqual([])
  expect(giant).toMatchObject({x: 640, grip: 4})
  expect(world.over).toBe(false)

  hold(world, down, 46)
  expect(world.player.z).toBeGreaterThan(385)
  hold(world, brace, world.cooldown)
  const bottom = pull(world)
  expect(bottom.filter(event => event.kind === 'grip').map(event => event.value)).toEqual([3, 2, 1, 0])
  expect(bottom.filter(event => event.kind === 'break').map(event => event.value)).toEqual([0])
  expect(bottom.filter(event => ['eject', 'bossOut', 'won'].includes(event.kind))).toEqual([])
  expect(giant).toMatchObject({x: 640, grip: 0, wedge: false})
  expect(world).toMatchObject({over: false, ejected: 0, score: 0})

  hold(world, brace, world.cooldown)
  expect(world.enemies).toEqual([giant])
  expect(giant).toMatchObject({x: 640, grip: 0})
  step(world, vent)
  expect(world.opening).toBe(CYCLE)
  let ejectionOpening = 0
  for (let tick = 0; tick < CYCLE; tick++) {
    step(world, brace)
    if (world.events.some(event => event.kind === 'bossOut')) {
      ejectionOpening = world.opening
      expect(world.over).toBe(false)
      expect(giant.x).toBeGreaterThanOrEqual(WIDTH)
    }
  }
  expect(ejectionOpening).toBeGreaterThan(0)
  expect(world.events.map(event => event.kind)).toEqual(['slam', 'won'])
  expect(world.enemies).toEqual([])
  expect(world).toMatchObject({over: true, won: true, opening: 0, ejected: 1, kills: 0, ventCount: 4, spent: 4 * COST})
})

test.each([
  {lineUp: true, tanks: 1, wasted: 0},
  {lineUp: false, tanks: 0, wasted: 1},
])('lining up=$lineUp yields $tanks collected chute tank(s) and $wasted wasted', ({lineUp, tanks, wasted}) => {
  const {world} = bay(12)
  world.player.air = 55
  const tank = supply(world, 'air', 26, 130)
  tank.chute = true
  hold(world, lineUp ? up : brace, 24)
  const events = pull(world)
  expect(world.drops).toEqual([])
  expect(world).toMatchObject({tanks, wasted, score: tanks * 50})
  expect(events.filter(event => event.kind === 'air')).toHaveLength(tanks)
  expect(events.filter(event => event.kind === 'wasted')).toHaveLength(wasted)
  expect(world.player.air).toBeCloseTo(55 - COST - 1.8 * world.tick / HZ + tanks * 34)
})

test('overlapping a chute tank collects it on the first pull tick', () => {
  const {world} = bay(12)
  world.player.air = 55
  Object.assign(world.player, {x: 26, z: 470})
  const tank = supply(world, 'air', 26, 470)
  tank.chute = true

  step(world, brace)
  expect(world.drops).toEqual([tank])
  expect(world.tanks).toBe(0)
  step(world, vent)
  const warning = hold(world, brace, WARN - 1)
  expect(warning.some(event => event.kind === 'air')).toBe(false)
  expect(tank.chute).toBe(true)
  expect(world.drops).toEqual([tank])
  expect(world).toMatchObject({tanks: 0, score: 0})

  step(world, brace)
  expect(world.events.map(event => event.kind)).toEqual(['pull', 'catch', 'air'])
  expect(world.player.armour).toBe(1)
  expect(world.drops).toEqual([])
  expect(world).toMatchObject({tanks: 1, wasted: 0, score: 50})
})


