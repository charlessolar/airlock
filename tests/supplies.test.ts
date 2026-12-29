import {expect, test} from 'vitest'
import {begin, body, COST, CYCLE, HZ, neutral, spawn, step, supply, WARN, WIDTH, type World} from '../src/rules/airlock'

const moveRight = {...neutral(), x: 1}
const vent = {...neutral(), brace: true, vent: true}
const brace = {...neutral(), brace: true}

function bay() {
  const world = begin(7, 92)
  world.enemies.length = 0
  world.drops.length = 0
  world.player.air = 46
  return world
}

function quietBay() {
  const world = bay()
  spawn(world, 'spitter', 600, 300, 200)
  return world
}

function placeSupply(world: World, kind: string) {
  supply(world, kind, world.player.x + 41, world.player.z)
}

function collect(world: World, kind: string) {
  placeSupply(world, kind)
  step(world, moveRight)
  expect(world.drops).toHaveLength(0)
  expect(world.events.map(event => event.kind)).toContain(kind)
}

function sendSpore(world: World) {
  const {x, z} = world.player
  world.shots.push({...body(x + 19, z), vx: -480, id: ++world.id, friendly: false, r: 6})
}

test('walking into a scattergun equips it and the first round fires three pellets', () => {
  const world = quietBay()
  placeSupply(world, 'scatter')

  step(world, neutral())
  expect(world.player.weapon).toBe('rifle')
  expect(world.drops).toHaveLength(1)
  expect(world.score).toBe(0)

  step(world, moveRight)
  expect(world.player).toMatchObject({weapon: 'scatter', ammo: 70})
  expect(world.drops).toHaveLength(0)
  expect(world.score).toBe(50)

  spawn(world, 'spitter', 560, 300, 0)
  step(world, neutral())
  const pellets = world.shots.filter(shot => shot.friendly)
  expect(pellets).toHaveLength(3)
  expect(Math.min(...pellets.map(shot => shot.vz))).toBeLessThan(0)
  expect(Math.max(...pellets.map(shot => shot.vz))).toBeGreaterThan(0)
  expect(world.player.ammo).toBe(69)
})

test('collecting a magnet absorbs one hit and a later hit costs a seal', () => {
  const world = quietBay()
  collect(world, 'magnet')
  expect(world.player.armour).toBe(1)

  sendSpore(world)
  step(world, neutral())
  expect(world.player).toMatchObject({armour: 0, hp: 4})
  expect(world.events.map(event => event.kind)).toContain('hurt')

  sendSpore(world)
  step(world, neutral())
  expect(world.player.hp).toBe(4)
  expect(world.events.map(event => event.kind)).not.toContain('hurt')

  const recovery = world.player.inv
  for (let tick = 0; tick < recovery; tick++) step(world, neutral())
  sendSpore(world)
  step(world, neutral())
  expect(world.player).toMatchObject({armour: 0, hp: 3})
})

test.each([
  {weapon: 'rifle', rearDamage: 0},
  {weapon: 'pierce', rearDamage: 1},
])('the first $weapon round hits each reachable enemy only once', ({weapon, rearDamage}) => {
  const world = bay()
  const front = spawn(world, 'spitter', 480, 300, 2)
  const rear = spawn(world, 'spitter', 540, 300, 2)
  if (weapon === 'pierce') collect(world, weapon)
  else step(world, moveRight)
  expect(world.player.weapon).toBe(weapon)

  const hits: {enemy: number, tick: number}[] = []
  let shots = 0
  for (let tick = 0; tick < 12; tick++) {
    step(world, neutral())
    for (const event of world.events) {
      if (event.kind === 'hit') hits.push({enemy: event.value, tick: world.tick})
      if (event.kind === 'shoot') shots++
    }
  }
  expect(shots).toBe(1)
  expect(hits.map(hit => hit.enemy)).toEqual(rearDamage ? [front.id, rear.id] : [front.id])
  if (rearDamage) expect(hits[1].tick).toBeGreaterThan(hits[0].tick)
  expect(front.hp).toBe(5)
  expect(rear.hp).toBe(6 - rearDamage)
})

test('patches restore one seal and cap health at four', () => {
  const world = quietBay()
  world.player.hp = 2
  for (const expectedHp of [3, 4, 4]) {
    collect(world, 'patch')
    expect(world.player.hp).toBe(expectedHp)
  }
})

test('oxygen tanks restore 34 units and cap oxygen at 100', () => {
  const world = quietBay()
  collect(world, 'air')
  expect(world.player.air).toBeCloseTo(46 + 34 - 1 / HZ, 8)
  expect(world.tanks).toBe(1)

  collect(world, 'air')
  expect(world.player.air).toBe(100)
  expect(world.tanks).toBe(2)
})

test.each(['scatter', 'magnet', 'pierce', 'patch', 'air'])('the hatch ejects an uncollected %s', kind => {
  const world = quietBay()
  world.player.hp = 3
  supply(world, kind, WIDTH - 16, 300)
  const drop = world.drops[0]

  step(world, vent)
  expect(world.opening).toBe(CYCLE)
  for (let tick = 1; tick < WARN; tick++) step(world, brace)
  expect(drop.x).toBe(WIDTH - 16)
  expect(world.drops).toHaveLength(1)

  for (let tick = WARN; tick < CYCLE && world.drops.length; tick++) step(world, brace)
  expect(drop.x).toBeGreaterThanOrEqual(WIDTH)
  expect(world.drops).toHaveLength(0)
  expect(world.wasted).toBe(1)
  expect(world.events.map(event => event.kind)).toContain('wasted')
  expect(world.player).toMatchObject({hp: 3, armour: 0, weapon: 'rifle', ammo: 0})
  expect(world.player.air).toBeCloseTo(46 - COST - world.tick / HZ, 8)
  expect(world.tanks).toBe(0)
  expect(world.score).toBe(0)
})

test('venting at exactly 18 oxygen is denied without charging the vent cost', () => {
  const world = quietBay()
  world.player.air = 18
  step(world, vent)
  expect(world.events.map(event => event.kind)).toContain('denied')
  expect(world).toMatchObject({opening: 0, cooldown: 0, ventCount: 0, spent: 0})
  expect(world.player.air).toBeCloseTo(18 - 1 / HZ, 8)

  world.player.air = 18.5
  step(world, vent)
  expect(world.events.map(event => event.kind)).toContain('open')
  expect(world).toMatchObject({opening: CYCLE, ventCount: 1, spent: 18})
  expect(world.player.air).toBeCloseTo(0.5 - 1 / HZ, 8)
})

test('a closed hatch still rejects another vent while repressurising', () => {
  const world = quietBay()
  step(world, vent)
  for (let tick = 0; tick < CYCLE; tick++) step(world, brace)
  expect(world.opening).toBe(0)
  expect(world.cooldown).toBeGreaterThan(1)
  const air = world.player.air
  expect(air).toBeGreaterThan(COST)

  step(world, vent)
  expect(world.events.map(event => event.kind)).toContain('denied')
  expect(world).toMatchObject({opening: 0, ventCount: 1, spent: COST})
  expect(world.player.air).toBeCloseTo(air - 1 / HZ, 8)
})

test.each([
  {seals: 1, won: false, cause: 'Overrun'},
  {seals: 2, won: true, cause: ''},
])('a last kill on the same tick as a hit with $seals seal(s) left ends with won=$won', ({seals, won, cause}) => {
  const world = bay()
  world.player.hp = seals
  const enemy = spawn(world, 'spitter', world.player.x + 36, world.player.z, 0)
  enemy.hp = 1
  sendSpore(world)

  step(world, neutral())
  expect(world.enemies).toHaveLength(0)
  expect(world.kills).toBe(1)
  expect(world.player.hp).toBe(seals - 1)
  expect(world).toMatchObject({over: true, won, cause})
  expect(world.events.at(-1)?.kind).toBe(won ? 'won' : 'lost')
})
