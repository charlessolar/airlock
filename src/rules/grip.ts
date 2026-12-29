type Point = { x: number; z: number }
type ClingingEnemy = Point & { grip: number }
type GripSide = 'top' | 'bottom' | 'either' | 'free'

const CLAW_HP = 4

export function initialGrip(wave: number): number {
  if (wave === 6) return 4
  if (wave === 8) return 5
  if (wave === 10 || wave === 12) return 2 * CLAW_HP
  return 0
}

export function gripSide(wave: number, grip: number): GripSide {
  if (grip <= 0) return 'free'
  if (wave === 10) return grip > CLAW_HP ? 'bottom' : 'top'
  if (wave === 12) return grip > CLAW_HP ? 'top' : 'bottom'
  return 'either'
}

export function linedUp(wave: number, grip: number, point: Point): boolean {
  const side = gripSide(wave, grip)
  if (side === 'top') return point.z <= 215
  if (side === 'bottom') return point.z >= 385
  return side === 'either'
}

export function clawPoint(enemy: ClingingEnemy, wave: number): Point {
  const offset = gripSide(wave, enemy.grip) === 'bottom' ? 53 : -53
  return { x: enemy.x + offset, z: enemy.z + 24 }
}

export function strike(wave: number, grip: number, side: GripSide): number {
  if (grip > 0 && side === gripSide(wave, grip)) return grip - 1
  return grip
}
