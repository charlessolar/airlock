import { COST, CYCLE, HZ, PULL, ready, type World } from '../rules/airlock'
import { waves } from '../data/waves'

type Pen = CanvasRenderingContext2D
const ink = '#07131e'
const gold = '#ffcb34'
const blue = '#80e4ff'
const ice = '#f2f7f7'
const red = '#ff545e'
const grey = '#adc6d6'
const guns: Record<string, string> = { rifle: 'RIFLE', pierce: 'RAILGUN', scatter: 'SCATTER' }

function label(c: Pen, value: string, x: number, y: number, size: number, inkColour = ice, align: CanvasTextAlign = 'left', numeric = false) {
  c.font = numeric ? `700 ${size}px "Space Grotesk", sans-serif` : `900 ${size}px "Barlow Condensed", sans-serif`
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillStyle = inkColour
  c.fillText(value, x, y)
}

function cornerPath(c: Pen, x: number, y: number, width: number, height: number, edge: number) {
  c.beginPath()
  c.moveTo(x + edge, y)
  c.lineTo(x + width - edge, y)
  c.lineTo(x + width, y + edge)
  c.lineTo(x + width, y + height - edge)
  c.lineTo(x + width - edge, y + height)
  c.lineTo(x + edge, y + height)
  c.lineTo(x, y + height - edge)
  c.lineTo(x, y + edge)
  c.closePath()
}

function plate(c: Pen, x: number, y: number, width: number, height: number, edge = 8) {
  cornerPath(c, x + 2, y + 4, width, height, edge)
  c.fillStyle = '#050d16'
  c.fill()
  cornerPath(c, x, y, width, height, edge)
  c.fillStyle = '#263b4a'
  c.fill()
  c.lineWidth = 1.4
  c.strokeStyle = '#597484'
  c.stroke()
  cornerPath(c, x + 4, y + 4, width - 8, height - 8, Math.max(2, edge - 3))
  c.fillStyle = ink
  c.fill()
}

function rivet(c: Pen, x: number, y: number) {
  c.beginPath()
  c.arc(x, y, 2.6, 0, Math.PI * 2)
  c.fillStyle = '#08121c'
  c.fill()
  c.beginPath()
  c.arc(x, y, 1.7, Math.PI, Math.PI * 1.8)
  c.strokeStyle = '#708a98'
  c.lineWidth = .7
  c.stroke()
}

function strips(c: Pen, x: number, y: number, length: number) {
  c.save()
  c.beginPath()
  c.rect(x, y, length, 5)
  c.clip()
  c.fillStyle = '#67491a'
  for (let d = -5; d < length; d += 12) {
    c.beginPath()
    c.moveTo(x + d + 5, y)
    c.lineTo(x + d + 12, y)
    c.lineTo(x + d + 7, y + 5)
    c.lineTo(x + d, y + 5)
    c.closePath()
    c.fill()
  }
  c.restore()
}

function casing(c: Pen, y: number, end: number, above: boolean) {
  if (end - y < 8) return
  const span = end - y
  const paint = c.createLinearGradient(0, y, 0, end)
  paint.addColorStop(0, above ? '#142432' : '#243d50')
  paint.addColorStop(1, above ? '#254052' : '#0c1926')
  c.fillStyle = paint
  c.fillRect(0, y, 412, span)
  for (const x of [9, 386]) {
    cornerPath(c, x, y + 2, 17, span - 4, 4)
    c.fillStyle = '#0a1723'
    c.fill()
    c.strokeStyle = '#365364'
    c.lineWidth = 1
    c.stroke()
    c.fillStyle = '#294353'
    c.fillRect(x + 4, y + 7, 2, Math.max(0, span - 14))
    for (let bolt = y + 17; bolt < end - 5; bolt += 53) rivet(c, x + 9, bolt)
  }
  c.lineWidth = 1
  for (let i = 0; i < 31; i++) {
    const x = 31 + (i * 73) % 349
    const yy = y + ((i * 127) % 313) / 313 * span
    c.strokeStyle = i % 4 === 0 ? '#3e586a' : '#132635'
    c.beginPath()
    c.moveTo(x, yy)
    c.lineTo(x + 2 + (i % 5), yy - 1 - (i % 2))
    c.stroke()
  }
  const flange = above ? end - 8 : y + 2
  c.fillStyle = '#081724'
  c.fillRect(0, flange, 412, 6)
  c.fillStyle = '#527183'
  c.fillRect(0, flange, 412, 1)
  strips(c, 26, flange + 1, 50)
  strips(c, 336, flange + 1, 50)
}

function gauges(c: Pen, w: World, y: number, compact: boolean, right: number) {
  const p = w.player
  const left = 35
  const height = compact ? 59 : 86
  const split = compact ? 30 : 45
  const row = y + split + 1
  const oy = y + (compact ? 13 : 16)
  const ox = 155
  const bar = right - ox - 14
  const line = compact ? 5 : 7
  const oxygen = p.air <= 24 ? red : blue
  plate(c, left, y, right - left, height)
  c.fillStyle = '#2c4456'
  c.fillRect(left + 5, row, right - left - 10, 1)
  c.fillRect(144, y + 5, 1, split - 5)

  label(c, p.armour ? 'SUIT + SHIELD' : 'SUIT', left + 12, oy, 13, p.armour ? blue : grey)
  c.save()
  c.transform(1, 0, -.17, 1, left + 13, y + (compact ? 20 : 24))
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i >= p.hp ? '#2b4153' : p.hp === 1 ? red : gold
    c.fillRect(i * 23, 0, 19, compact ? 6 : 11)
  }
  c.restore()

  label(c, 'O₂', ox, oy - 1, 17, oxygen)
  label(c, String(Math.ceil(p.air)), right - 14, oy - 1, 21, oxygen, 'right', true)
  const meter = y + (compact ? 21 : 28)
  c.fillStyle = '#263d50'
  c.fillRect(ox, meter, bar, line)
  c.fillStyle = oxygen
  c.fillRect(ox, meter, bar * p.air / 100, line)
  for (let i = 1; i < 10; i++) {
    c.fillStyle = ink
    c.fillRect(ox + i * bar / 10 - .5, meter, 1, line)
  }
  if (ready(w) && !w.rest) {
    c.fillStyle = ice
    c.fillRect(ox + bar * (p.air - COST) / 100, meter - 2, 1.7, line + 4)
  }

  const counter = row + (compact ? 14 : 20)
  label(c, 'WAVE', left + 12, counter, 13, grey)
  label(c, String(w.wave).padStart(2, '0'), left + 74, counter, compact ? 18 : 23, ice, 'right', true)
  label(c, '/ ' + waves.length, left + 79, counter + 1, 10, grey, 'left', true)
  if (!compact) {
    const packs = waves[w.wave - 1].packs.length
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i/3 < w.pack/packs ? gold : '#354c60'
      c.fillRect(left + 111 + i * 7, counter - 5, 4, 10)
    }
  }
  label(c, 'OUT', compact ? 151 : 173, counter, 13, grey)
  label(c, String(w.ejected), compact ? 177 : 202, counter, compact ? 15 : 17, ice, 'left', true)
  label(c, 'SCORE', right - (compact ? 112 : 121), counter, 13, grey)
  label(c, String(w.score).padStart(6, '0'), right - 14, counter, compact ? 15 : 17, ice, 'right', true)
}

function consolePanel(c: Pen, w: World, y: number, touch: boolean) {
  const p = w.player
  const outOfAir = p.air <= COST
  const live = ready(w) && !w.rest
  const signal = w.opening ? blue : outOfAir ? red : live ? gold : grey
  const state = w.opening > PULL ? 'OPENING' : w.opening ? 'VENTING'
    : w.rest ? 'WAVE CLEAR' : outOfAir ? 'LOW AIR' : live ? 'VENT READY' : 'RECHARGE'
  const countdown = w.opening || (outOfAir || w.rest ? 0 : w.cooldown)
  const duration = w.opening ? CYCLE : 362
  const lock = p.locked ? blue : grey
  plate(c, 35, y, 342, 79)
  c.fillStyle = '#294150'
  c.fillRect(40, y + 51, 332, 1)
  c.fillRect(151, y + 6, 1, 45)
  c.fillStyle = p.locked ? '#12354b' : '#102130'
  c.fillRect(42, y + 7, 108, 42)
  c.fillStyle = lock
  c.fillRect(42, y + 8, 2, 39)
  c.fillStyle = signal
  c.fillRect(156, y + 8, 2, 39)
  label(c, touch ? 'HOLD BOOTS' : 'HOLD SHIFT', 54, y + 17, 12, lock)
  label(c, p.locked ? 'LOCKED' : 'BOOTS FREE', 54, y + 34, 19, p.locked ? blue : ice)
  label(c, touch ? 'TAP VENT' : 'PRESS SPACE', 168, y + 16, 12, grey)
  label(c, state, 168, y + 34, 22, signal)
  label(c, '−' + COST + ' O₂', 362, y + 16, 13, signal, 'right', true)
  if (countdown) {
    label(c, (Math.ceil(countdown * 10 / HZ) / 10).toFixed(1) + ' s', 362, y + 34, 21, signal, 'right', true)
    c.fillStyle = '#263948'
    c.fillRect(168, y + 46, 194, 2)
    c.fillStyle = signal
    c.fillRect(168, y + 46, 194 * (w.opening ? countdown / duration : 1 - countdown / duration), 2)
  }
  label(c, guns[p.weapon] ?? p.weapon.toUpperCase(), 49, y + 64, 14, gold)
  label(c, p.ammo ? String(p.ammo) : 'AUTO', 121, y + 64, 12, grey, 'left', !!p.ammo)
  label(c, 'BEST CHAIN', 306, y + 64, 13, grey, 'right')
  label(c, '×' + w.best, 362, y + 64, 17, gold, 'right', true)
}

function controlHousing(c: Pen, y: number, height: number) {
  const span = height - y
  if (span < 27) return
  plate(c, 29, y, 354, span, 16)
  c.fillStyle = '#142737'
  cornerPath(c, 38, y + 8, 336, span - 16, 12)
  c.fill()
  for (let x = 48; x < 365; x += 15) {
    c.fillStyle = '#091722'
    c.fillRect(x, y + 8, 10, 4)
    c.fillRect(x, height - 12, 10, 4)
  }
  for (const x of [40, 372]) {
    rivet(c, x, y + 11)
    rivet(c, x, height - 11)
  }
}

export function portrait(c: Pen, w: World, width: number, height: number, k: number, cy: number, pad: number, touch: boolean) {
  const scale = width / 412
  const top = (cy - 307 * k) / scale
  const floorBase = (cy + 307 * k) / scale
  const stageHeight = height / scale
  const fieldK = k / scale
  const cueTop = top - 15 * fieldK - 18
  const compact = cueTop < 138
  const upperHeight = compact ? 59 : 86
  const upperY = Math.max(29, Math.min(cueTop - upperHeight, (cy - 437 * k) / scale - upperHeight - 9))
  const stickRadius = Math.min(64 / scale, 412 * .15, stageHeight * .085)
  const controlTop = stageHeight * .895 - stickRadius
  const panelLimit = touch ? controlTop - 88 : (height - pad) / scale - 88
  const lowerY = Math.min(floorBase + 127 * fieldK + 13, panelLimit)
  c.save()
  c.scale(scale, scale)
  casing(c, 0, Math.max(upperY + upperHeight + 5, top - 131 * fieldK), true)
  casing(c, Math.min(lowerY - 8, floorBase + 131 * fieldK), stageHeight, false)
  if (touch) controlHousing(c, Math.max(controlTop - 12, lowerY + 82), stageHeight - 9)
  gauges(c, w, upperY, compact, compact ? 352 : 377)
  consolePanel(c, w, lowerY, touch)
  c.restore()
}

