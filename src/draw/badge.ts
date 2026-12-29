import {body, PULL, type Enemy, type World} from '../rules/airlock'
import {drawBot, drawEnemy, drawPilot} from './cast'

type Pen = CanvasRenderingContext2D

const steel = '#102839'
const ink = '#081823'
const yellow = '#ffcb38'
const mint = '#7ff2be'
const cream = '#fff2cb'
const red = '#ff505a'
const turn = Math.PI * 2

function shape(c: Pen, outline: string, fill: string, edge = ink, width = 0) {
  const path = new Path2D(outline)
  if (fill) {
    c.fillStyle = fill
    c.fill(path)
  }
  if (width) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke(path)
  }
}

function oval(c: Pen, x: number, y: number, rx: number, ry: number, fill: string) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, turn)
  c.fillStyle = fill
  c.fill()
}

function spark(c: Pen, x: number, y: number, size: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  shape(c, 'M0 -1L.19 -.22 1 0 .19 .22 0 1 -.19 .22 -1 0 -.19 -.22Z', color)
  c.restore()
}

function bolt(c: Pen, x: number, y: number, rotation: number, color: string) {
  c.save()
  c.translate(x, y)
  c.rotate(rotation)
  shape(c, 'M-3 0H4V10L2 13H-3Z', '#405b6a', ink, 2)
  shape(c, 'M-7 -6L-4 -9H4L8 -5 5 1H-5Z', color, ink, 2)
  shape(c, 'M-4 -7H3M-2 5H3M-2 8H3', '', '#d1e1d4', 1.2)
  c.restore()
}

function halftone(c: Pen, x: number, y: number, span: number, rows: number, color: string) {
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < span; col++) {
      const taper = 1 - col / span
      const radius = .4 + 1.6 * taper * (1 - row / rows)
      oval(c, x + col * 7 + row % 2 * 3.5, y + row * 7, radius, radius, color)
    }
  }
}

function warning(c: Pen) {
  c.save()
  c.translate(63, 100)
  c.rotate(-.18)
  shape(c, 'M0 -19Q2 -22 5 -17L23 14Q25 20 19 20H-19Q-25 20 -22 14Z', cream, ink, 3)
  shape(c, 'M1 -13L18 15H-17Z', yellow, ink, 2)
  shape(c, 'M-2 -5H4L3 6H0Z', ink)
  oval(c, 1.4, 10.4, 2, 2, ink)
  c.restore()
}

function victory(c: Pen, w: World) {
  // The sunburst, deck and sweeping marks carry the eye from visor to bot.
  oval(c, 153, 188, 123, 127, '#071a25')
  oval(c, 149, 182, 119, 124, '#cf7f1d')
  oval(c, 149, 176, 116, 119, yellow)
  c.save()
  c.beginPath()
  c.ellipse(149, 176, 116, 119, 0, 0, turn)
  c.clip()
  shape(c, 'M16 204L206 43H247L16 239ZM26 260L286 56V84L45 276Z', '#ffdc63')
  shape(c, 'M11 233L212 58M11 249L248 54M43 276L272 86', '', '#fff1ae', 1.4)
  halftone(c, 30, 233, 27, 12, '#a05c2638')
  c.restore()
  shape(c, 'M0 370L82 319 275 320 352 362 218 403 0 411Z', '#203c4f', ink, 3)
  shape(c, 'M0 371L85 323 274 324 341 361 216 390 0 400Z', '#315265')
  shape(c, 'M0 381L91 338 281 337M0 394L119 361 343 360M30 397L141 323M198 393L219 324', '', '#172e40', 2)
  shape(c, 'M0 410L128 392 207 393 85 425H0Z', yellow)
  shape(c, 'M9 409L35 405 22 425H0V422ZM51 402L79 398 57 425H33ZM93 396L121 393 97 422 72 425ZM138 392H164L143 412 117 419Z', '#162f42')

  shape(c, 'M3 319C27 278 73 265 103 264C54 286 28 304 19 320C9 335 30 339 50 338C20 348 -10 345 3 319Z', mint)
  shape(c, 'M199 110C245 60 305 38 325 52C337 61 320 86 286 110C314 81 320 68 313 64C296 58 253 76 199 110Z', mint)
  shape(c, 'M234 104C259 85 276 78 295 75M5 329C8 315 34 291 58 280', '', cream, 1.5)
  warning(c)
  bolt(c, 275, 121, .84, cream)
  bolt(c, 28, 235, -.6, '#7fc9b3')
  spark(c, 151, 44, 10, cream)
  spark(c, 295, 155, 12, mint)
  spark(c, 55, 282, 7, cream)
  shape(c, 'M235 78L240 60 249 57 246 74ZM310 91L323 83 329 85 314 95ZM33 145L22 139 23 133 36 138Z', '#72cbb5')

  c.save()
  c.translate(126, 231)
  c.scale(3.14, 3.14)
  drawPilot(c, {
    ...w, opening: 0, tick: 18,
    player: {...w.player, x: 0, z: 0, angle: -.79, vx: 0, vz: 0, locked: true, inv: 0, fire: 0, weapon: 'rifle'},
  })
  c.restore()

  c.save()
  c.translate(261, 298)
  c.rotate(-.09)
  c.scale(2.72, 2.72)
  drawBot(c, 0, 0, 10)
  c.restore()
  spark(c, 320, 226, 9, cream)
  shape(c, 'M290 329L308 319 311 309 317 315 335 302 320 322 312 322Z', mint)
  shape(c, 'M236 361L257 358M91 377L125 372M175 380L185 377', '', '#6a8a94', 2)
}

function aperture(c: Pen) {
  c.save()
  c.translate(214, 180)
  c.rotate(-.48)
  oval(c, 9, 3, 100, 131, '#081824')
  oval(c, 0, 0, 98, 131, '#26394a')
  oval(c, 0, 0, 91, 124, '#782d45')
  oval(c, 0, 0, 85, 118, red)
  oval(c, 2, 0, 77, 108, '#ff9a81')
  oval(c, 5, 0, 71, 102, '#ad344a')
  oval(c, 8, 0, 65, 95, '#231d34')
  oval(c, 11, -2, 58, 87, '#101a2d')
  for (const angle of [-Math.PI / 2, -.61, .28, 1.15, 2.1, 3.07, 3.9]) {
    const x = 90 * Math.cos(angle)
    const y = 121 * Math.sin(angle)
    oval(c, x, y, 4, 4, '#481e34')
    oval(c, x - .8, y - 1, 1.5, 1.5, cream)
  }
  shape(c, 'M-83 -16C-78 -72 -57 -114 -23 -123M51 98Q67 76 73 50', '', '#ffd0af', 2.5)
  c.restore()
}

function defeat(c: Pen, w: World) {
  const swept = w.cause === 'Swept out'
  shape(c, 'M0 365C75 362 172 320 275 238C202 317 96 378 0 390ZM0 148C47 96 125 47 193 38C104 65 50 115 0 170Z', '#183749')
  halftone(c, 9, 46, 21, 13, '#7aa0b127')
  aperture(c)
  shape(c, 'M0 269C60 268 98 255 151 222C115 257 68 279 0 284ZM4 178C51 152 89 138 129 133C77 150 46 165 4 192Z', '#ff746b')
  shape(c, 'M1 295Q63 290 110 264M3 158Q52 129 77 123M242 61Q268 37 300 28M297 260Q319 241 333 222', '', '#ffac8d', 2)
  shape(c, 'M3 371C84 358 159 321 226 270M278 255Q299 245 321 221M9 219Q32 209 71 192', '', '#80b0c3', 2)
  spark(c, 75, 58, 12, cream)
  spark(c, 309, 113, 8, cream)
  spark(c, 45, 274, 9, cream)
  spark(c, 313, 331, 10, mint)
  spark(c, 135, 374, 7, '#97c5c8')
  bolt(c, 59, 105, .99, '#a9c8cd')
  bolt(c, 284, 87, -.64, '#edb2a3')
  bolt(c, 76, 331, 2.12, cream)

  const pose = {
    ...w, opening: PULL - 12, tick: 18,
    player: {...w.player, x: 0, z: 0, angle: swept ? -.19 : -.47, vx: 260, vz: -50, locked: false, inv: 0, fire: 0, weapon: 'rifle'},
  }
  c.save()
  c.translate(137, 213)
  c.rotate(swept ? -1.14 : -.63)
  c.scale(2.97, 2.97)
  drawPilot(c, pose)
  c.restore()

  const runner: Enemy = {...body(0, 0), id: 3, kind: 'drone', hp: 4, r: 17, clock: 60, aim: 0, beat: 0, born: 0, grip: 0}
  c.save()
  c.translate(251, swept ? 298 : 313)
  c.rotate(swept ? -2.72 : .42)
  c.scale(2.06, 2.06)
  c.beginPath()
  c.rect(-44, -32, 88, 53)
  c.clip()
  drawEnemy(c, {...pose, player: {...pose.player, x: 90, z: -14}}, runner)
  c.restore()

  shape(c, 'M166 333Q189 318 210 313M178 341Q188 333 202 330M257 368Q277 364 289 351', '', mint, 2)
  shape(c, 'M23 374L43 364 40 370 7 383ZM307 389L329 378 313 390Z', '#6f9aaa')
  bolt(c, 171, 396, -.82, '#799ca8')
}

export function badge(w: World): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 740
  canvas.height = 860
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.fillStyle = steel
  c.fillRect(0, 0, 370, 430)
  if (w.won) victory(c, w)
  else defeat(c, w)

  const fade = c.createLinearGradient(312, 0, 370, 0)
  fade.addColorStop(0, '#10283900')
  fade.addColorStop(1, steel)
  c.fillStyle = fade
  c.fillRect(312, 0, 58, 430)
  return canvas
}
