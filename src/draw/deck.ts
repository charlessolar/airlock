import { CYCLE, PULL, type World } from '../rules/airlock'

type Canvas = CanvasRenderingContext2D
type Point = [number, number]
const ink = '#08111b'
const yellow = '#f5b625'
const floor: Point[] = [[-1,24],[23,0],[935,0],[960,24],[960,576],[936,600],[24,600],[-1,576]]
const mouth: Point[] = [[960,188],[992,175],[1086,124],[1311,7],[1311,587],[1086,476],[992,425],[960,412]]
const bounds = { x: -340, y: -150, width: 1651, height: 900 }
const scale = 1.25

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function shape(points: Point[], closed = true) {
  const path = new Path2D()
  for (const [i, [x,y]] of points.entries()) i ? path.lineTo(x,y) : path.moveTo(x,y)
  if (closed) path.closePath()
  return path
}
function paint(c: Canvas, path: Path2D, color: string, outline?: string, width = 2) {
  c.fillStyle = color
  c.fill(path)
  if (outline) {
    c.strokeStyle = outline
    c.lineWidth = width
    c.stroke(path)
  }
}
function poly(c: Canvas, points: Point[], color: string, outline?: string, width = 2) {
  paint(c, shape(points), color, outline, width)
}
function line(c: Canvas, points: Point[], color: string, width = 1) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(shape(points, false))
}
function rect(c: Canvas, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(x,y,w,h)
}
function circle(c: Canvas, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  c.fillStyle = color
  c.fill()
}
function cut(x: number, y: number, w: number, h: number, d = 6): Point[] {
  return [[x+d,y],[x+w-d,y],[x+w,y+d],[x+w,y+h-d],[x+w-d,y+h],[x+d,y+h],[x,y+h-d],[x,y+d]]
}
function at(c: Canvas, x: number, y: number, angle: number, draw: () => void) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  draw()
  c.restore()
}
function bolt(c: Canvas, x: number, y: number, r = 3, bright = false) {
  circle(c,x+.8,y+1.15,r+.8,bright ? '#17212a' : '#132636')
  circle(c,x,y,r,bright ? '#606e7b' : '#345468')
  circle(c,x-.65,y-.8,r*.56,bright ? '#9aa6aa' : '#426176')
  line(c,[[x-r*.45,y-r*.37],[x+r*.45,y+r*.37]],bright ? '#263540' : '#20394a',.85)
  line(c,[[x-r*.41,y+r*.45],[x+r*.41,y-r*.45]],bright ? '#263540' : '#20394a',.85)
}
function wear(c: Canvas, x: number, y: number, w: number, h: number, count: number, seed: number, dark: string, light: string) {
  const roll = random(seed)
  for(let i=0;i<count;i++) {
    const sx=x+roll()*w, sy=y+roll()*h, dx=(roll()-.42)*14, dy=(roll()-.5)*8
    poly(c,[[sx,sy],[sx+dx*.47,sy+dy*.47-1],[sx+dx,sy+dy],[sx+dx*.46,sy+dy*.58+.8]],dark)
    if(i%4===0) line(c,[[sx+dx*.4,sy+dy*.6+1.3],[sx+dx*.85,sy+dy+.65]],light,.7)
  }
}
function hazard(c: Canvas, points: Point[], color = yellow, band = 18) {
  const path=shape(points)
  paint(c,path,color)
  c.save()
  c.clip(path)
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1])
  const x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys)
  for(let x=x0-band-(y1-y0);x<x1+band;x+=band*2.1) {
    poly(c,[[x,y1],[x+band,y1],[x+band+(y1-y0)*.8,y0],[x+(y1-y0)*.8,y0]],'#172636')
  }
  wear(c,x0,y0,x1-x0,y1-y0,Math.round((x1-x0)*(y1-y0)/270),719,'#635529','#fff095')
  c.restore()
}
function label(c: Canvas, value: string, x: number, y: number, size: number, color: string) {
  c.fillStyle = color
  c.font = `700 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`
  c.fillText(value,x,y)
}

function deckFloor(c: Canvas) {
  paint(c,shape(floor),'#253f53',ink,7)
  c.save()
  c.clip(shape(floor))
  const bands = [
    { y: -3, h: 145, cuts: [-8,134,281,448,617,803,968], colors: ['#2b485e','#294559','#2c485c','#2a465b','#29465b','#29465b'] },
    { y: 142, h: 307, cuts: [-8,134,281,448,617,803,968], colors: ['#2a465b','#29465b','#2a465c','#294559','#29455a','#294459'] },
    { y: 449, h: 155, cuts: [-8,134,281,448,617,803,968], colors: ['#294459','#284357','#284458','#284257','#274256','#284458'] },
  ]
  for(const {y,h,cuts,colors} of bands) {
    for(const [i,x] of cuts.slice(0,-1).entries()) {
      const w=cuts[i+1]-x
      rect(c,x,y,w,h,colors[i])
      poly(c,[[x+2,y+2],[x+w-4,y+2],[x+w*.78,y+11],[x+w*.36,y+8],[x+2,y+18]],'#ffffff03')
      line(c,[[x+1,y+3],[x+1,y+h-4],[x+w-1,y+h-4]],'#1e3445',1.55)
      line(c,[[x+3,y+h-5],[x+3,y+3],[x+w-3,y+3]],'#3b586b',1.25)
      line(c,[[x+4,y+5],[x+w*.28,y+5],[x+w*.42,y+3]],'#4a6677aa',.85)
      line(c,[[x+9,y+h-2],[x+w*.66,y+h-2],[x+w-8,y+h-1]],'#142b3c',.95)
      for(const xx of [x+10,x+w-10]) for(const yy of [y+12,y+h-13]) bolt(c,xx,yy,3.35)
      if(h>200) {
        bolt(c,x+10,y+h*.55,2.6)
        bolt(c,x+w-10,y+h*.55,2.6)
      }
      wear(c,x+5,y+6,w-10,h-13,42,338+i*711+y,'#182f41a8','#517083ad')
    }
  }
  const shade=c.createRadialGradient(332,128,10,445,271,620)
  shade.addColorStop(0,'#7cabc113')
  shade.addColorStop(.62,'#3a708600')
  shade.addColorStop(1,'#07162137')
  c.fillStyle=shade
  c.fillRect(0,0,960,600)

  // Broken crossbars read as a painted stencil even under the floor wear.
  const stamp='#52748a68'

  const zero=shape([[349,175],[443,175],[482,213],[482,385],[443,423],[349,423],[311,385],[311,213]])
  zero.addPath(shape([[366,214],[427,214],[443,231],[443,366],[427,384],[366,384],[350,366],[350,231]]))
  const seven=shape([[529,175],[685,175],[685,214],[602,423],[551,423],[634,215],[529,215]])
  c.fillStyle=stamp
  c.fill(zero,'evenodd')
  c.fill(seven)
  for(const glyph of [zero,seven]) {
    c.save()
    c.clip(glyph,'evenodd')
    wear(c,308,175,380,248,420,1222,'#28435795','#60819466')
    c.restore()
  }
  for(const [x,y,sx,sy] of [[4,4,1,1],[956,4,-1,1],[4,596,1,-1],[956,596,-1,-1]]) {
    c.save()
    c.translate(x,y)
    c.scale(sx,sy)
    const corner:Point[]=[[2,25],[25,2],[59,2],[2,60]]
    paint(c,shape(corner),'#d4a331')
    c.clip(shape(corner))
    for(let i=12;i<64;i+=13) rect(c,0,i,62,3.1,'#284459')
    wear(c,2,2,55,55,32,18,'#746444','#f0cc58')
    c.restore()
  }
  for(const [x,y,step] of [[42,122,1],[42,468,1],[918,122,-1],[918,468,-1]]) {
    line(c,[[x+44*step,y],[x,y],[x,y+18]],'#607f8d78',1.5)
    for(let i=0;i<4;i++) rect(c,x+(i*5+4)*step,y+5,1,5,'#6e8e9b75')
  }
  label(c,'BAY',315,160,12,'#668c9b88')
  label(c,'P R E S S U R E   D E C K',315,443,9,'#7794a266')
  c.restore()
}

function plate(c: Canvas,x: number,y: number,w: number,h: number,color = '#4c5c70', d = 6) {
  poly(c,cut(x+2,y+4,w,h,d),'#030911')
  poly(c,cut(x,y,w,h,d),color,ink,2.8)
  poly(c,[[x+d,y+1],[x+w-d,y+1],[x+w-3,y+d],[x+w-8,y+d+3],[x+d+1,y+d+3],[x+2,y+d+8],[x+2,y+d]],'#a8b5bf43')
  poly(c,[[x+1,y+h-d],[x+d+3,y+h-7],[x+w-d-4,y+h-7],[x+w-2,y+h-d-3],[x+w-1,y+h-d],[x+w-d,y+h-1],[x+d,y+h-1]],'#131d2d82')
  line(c,[[x+1,y+h*.65],[x+1,y+d],[x+d,y+1],[x+w-d,y+1]],'#9aa9b877',.95)
  wear(c,x+3,y+3,w-6,h-6,Math.max(5,Math.round(w*h/123)),Math.round(x*x+y*y+w*h),'#10192499','#9aa5b299')
}
function grate(c: Canvas,x: number,y: number,w: number,h: number) {
  plate(c,x,y,w,h,'#566578')
  const inset=shape(cut(x+8,y+7,w-16,h-14,4))
  paint(c,inset,'#080e17','#283747',2)
  c.save()
  c.clip(inset)
  for(let xx=x+10;xx<x+w-6;xx+=8) {
    rect(c,xx+1,y+6,2,h-12,'#0f1822')
    rect(c,xx,y+6,1.6,h-12,'#445467')
    rect(c,xx+3,y+6,.7,h-12,'#1d2d3c')
  }
  for(let yy=y+10;yy<y+h-6;yy+=7) {
    rect(c,x+7,yy,w-14,1.25,'#5e7182')
    rect(c,x+7,yy+1.25,w-14,2,'#293747')
  }
  c.restore()
  for(const xx of [x+4,x+w-4]) for(const yy of [y+6,y+h-6]) bolt(c,xx,yy,1.7,true)
}
function clampPlate(c: Canvas,x: number,y: number,w: number,h: number, gold = false) {
  const color=gold?'#dfa620':'#596a7d'
  plate(c,x,y,w,h,color,3)
  poly(c,[[x+3,y+4],[x+w-4,y+4],[x+w-4,y+9],[x+w-7,y+10],[x+w-7,y+h-7],[x+4,y+h-7]],gold?'#ffc635':'#788797')
  rect(c,x+5,y+10,3,h-22,gold?'#916016':'#354452')
  bolt(c,x+w*.63,y+8,2.1,true)
  bolt(c,x+w*.63,y+h-8,2.1,true)
  wear(c,x+2,y+1,w-4,h-2,12,4572,'#423820a3','#fbe18866')
}
function pipe(c: Canvas,path: Path2D,d = 16, tone = 'red') {
  const ramp=tone==='red'?['#5f202c','#b43843','#ec5d5c']:tone==='blue'?['#101a26','#2f4356','#586e81']:['#131b26','#434c5b','#84939e']
  c.save()
  c.lineJoin='round'
  c.lineCap='round'
  c.translate(2,4)
  c.strokeStyle='#050a13d9'; c.lineWidth=d+6; c.stroke(path)
  c.translate(-2,-4)
  c.strokeStyle=ink; c.lineWidth=d+4; c.stroke(path)
  c.strokeStyle=ramp[0]; c.lineWidth=d; c.stroke(path)
  c.translate(-1,-1.4)
  c.strokeStyle=ramp[1]; c.lineWidth=d*.7; c.stroke(path)
  c.translate(-1.5,-d*.13)
  c.strokeStyle=ramp[2]; c.lineWidth=Math.max(1,d*.12); c.stroke(path)
  c.restore()
}
function pipeCollar(c: Canvas,x: number,y: number,diameter: number,angle = 0) {
  at(c,x,y,angle,()=>{
    const isTall=diameter>14
    plate(c,-4,-diameter/2-2,9,diameter+4,'#7f8997',2)
    rect(c,-2,-diameter/2,2,diameter,'#bac4cb92')
    if(isTall) {
      bolt(c,1,-diameter/2+3,1.65,true)
      bolt(c,1,diameter/2-3,1.65,true)
    }
  })
}
function box(c: Canvas,x: number,y: number,w: number,h: number,gold = false) {
  plate(c,x,y,w,h,gold?'#d49a1f':'#697688')
  plate(c,x+5,y+5,w-10,h-13,gold?'#efb92e':'#49596c',3)
  if(gold) {
    line(c,[[x+9,y+8],[x+w-10,y+h-11],[x+w-10,y+8],[x+9,y+h-11]],'#76561a',1.4)
    line(c,[[x+11,y+9],[x+w-12,y+h-12]],'#ffdc6c',.95)
  } else {
    rect(c,x+10,y+10,w-20,3,'#8b9aaa')
    rect(c,x+10,y+h-15,w-20,2,'#253446')
    for(let i=0;i<3;i++) rect(c,x+11+i*5,y+h-5,3,2,'#132131')
  }
  for(const xx of [x+7,x+w-7]) for(const yy of [y+6,y+h-6]) bolt(c,xx,yy,1.9,true)
}
function tank(c: Canvas,x: number,y: number,w: number,h: number,serial: string) {
  rect(c,x-12,y+h*.34,w+24,h*.45,'#111b28')
  for(const xx of [x-9,x+w+7]) pipeCollar(c,xx,y+h*.57,h*.44)
  plate(c,x,y,w,h,'#626f84',9)
  poly(c,[[x+10,y+8],[x+w-10,y+8],[x+w-5,y+14],[x+w-12,y+21],[x+9,y+20]],'#9ca8b8')
  line(c,[[x+12,y+10],[x+w*.72,y+10],[x+w*.82,y+9]],'#d5dfe5',1.35)
  poly(c,[[x+4,y+h-11],[x+w-4,y+h-11],[x+w-10,y+h-2],[x+10,y+h-2]],'#202d42')
  for(const xx of [x+12,x+w-19]) {
    plate(c,xx,y-2,7,h+4,'#414d63',2)
    rect(c,xx+1,y+3,1,h-6,'#a1abb6a1')
    bolt(c,xx+3,y+h-5,1.45,true)
  }
  label(c,serial,x+w*.33,y+h*.68,8,'#c1c9cf9f')
}
function coil(c: Canvas,x: number,y: number,w: number) {
  plate(c,x,y,w,43,'#243244',5)
  pipe(c,shape([[x-5,y+20],[x+w+5,y+20]],false),19)
  for(let i=1;i<6;i++) {
    const xx=x+i*w/7, path=new Path2D()
    path.moveTo(xx+4,y+3)
    path.bezierCurveTo(xx-4,y+9,xx-5,y+31,xx+2,y+39)
    pipe(c,path,6)
  }
  clampPlate(c,x-2,y-1,11,46,true)
  clampPlate(c,x+w-8,y-1,11,46,true)
}

function serviceBay(c: Canvas) {
  const outer:Point[]=[[-340,-150],[1311,-150],[1311,750],[-340,750]]
  const skin=shape(outer)
  skin.addPath(shape(mouth))
  c.save()
  c.clip(skin,'evenodd')
  rect(c,-340,-150,1651,900,'#111c2a')
  for(const side of [0,1]) {
    c.save()
    if(side) {
      c.translate(960,600)
      c.rotate(Math.PI)
    }
    // Recessed hull ribs, webs, and underslung services.
    for(let x=-360;x<1320;x+=119) {
      poly(c,[[x,-157],[x+101,-157],[x+112,-137],[x+102,-59],[x+11,-57],[x,-72]],'#1d2b3c','#080f19',3)
      line(c,[[x+3,-84],[x+3,-143],[x+10,-153],[x+93,-153]],'#475c6e',1.4)
      poly(c,[[x+22,-148],[x+39,-148],[x+48,-134],[x+45,-97],[x+36,-85],[x+22,-85]],'#101a28')
      rect(c,x+56,-124,36,3,'#0b1521')
      rect(c,x+56,-116,26,2,'#2a3b4d')
      bolt(c,x+12,-142,2.3)
      bolt(c,x+91,-69,2.3)
    }
    const rail=new Path2D()
    rail.moveTo(-300,-113)
    rail.lineTo(39,-113)
    rail.quadraticCurveTo(72,-113,77,-101)
    rail.quadraticCurveTo(83,-88,108,-88)
    rail.lineTo(1311,-88)
    pipe(c,rail,10,'blue')
    for(const x of [-204,-113,37,194,384,550,777,994,1162]) pipeCollar(c,x,x<65?-113:-88,10)
    for(let i=0;i<4;i++) {
      const y=-75+i*4, loom=new Path2D()
      loom.moveTo(-340,y-10)
      loom.lineTo(170,y-10)
      loom.bezierCurveTo(206,y-10,204,y+10,251,y+10)
      loom.lineTo(658,y+10)
      loom.bezierCurveTo(711,y+10,694,y-22,733,y-22)
      loom.lineTo(1311,y-22)
      pipe(c,loom,3,i===2?'red':'blue')
    }
    for(const x of [20,203,394,601,703,787,1012]) clampPlate(c,x,x<171?-87:x<660?-67:-98,10,19)
    c.restore()
  }
  for(const [x,dir] of [[-10,1],[970,-1]]) {
    c.save()
    c.translate(x,0)
    c.scale(dir,1)
    const backbone:Point[]=[[-317,-150],[-81,-150],[-81,750],[-317,750]]
    poly(c,backbone,'#111d2b')
    for(let i=0;i<7;i++) {
      const y=-122+i*130
      plate(c,-222,y,105,121,'#233344',9)
      grate(c,-208,y+8,46,78)
      plate(c,-160,y+8,28,106,'#34495a',4)
      bolt(c,-145,y+91,2.5)
      bolt(c,-145,y+21,2.5)
    }
    for(const [i,x2] of [-262,-249,-239,-110,-102,-94].entries()) {
      const track=new Path2D()
      track.moveTo(x2+40,-150)
      track.lineTo(x2+40,126)
      track.quadraticCurveTo(x2+40,147,x2,176)
      track.lineTo(x2,750)
      pipe(c,track,i%3===0?8:4,i===1?'red':'blue')
      for(const y of [-58,226,355,614]) pipeCollar(c,y<100?x2+40:x2,y,8,Math.PI/2)
    }
    c.restore()
  }
  c.restore()
}

function horizontalRim(c: Canvas, bottom: boolean) {
  c.save()
  if(bottom) {
    c.translate(0,600)
    c.scale(1,-1)
  }
  const sill:Point[]=[[-68,40],[2,-63],[914,-63],[987,0],[960,26],[936,0],[23,0],[-1,24],[-1,48]]
  poly(c,sill,'#253246',ink,4)
  poly(c,[[-50,12],[9,-56],[915,-56],[969,-7],[953,11],[933,-7],[18,-7],[-13,28]],'#111c2a',ink,2)
  const main=new Path2D()
  main.moveTo(-52,24)
  main.lineTo(9,-33)
  main.quadraticCurveTo(16,-40,28,-40)
  main.lineTo(211,-40)
  main.quadraticCurveTo(222,-40,222,-51)
  main.lineTo(227,-69)
  main.quadraticCurveTo(229,-76,242,-76)
  main.lineTo(384,-76)
  main.quadraticCurveTo(399,-76,401,-55)
  main.quadraticCurveTo(404,-39,420,-39)
  main.lineTo(745,-39)
  main.quadraticCurveTo(765,-39,775,-57)
  main.lineTo(797,-81)
  main.lineTo(882,-81)
  main.quadraticCurveTo(906,-81,910,-60)
  main.quadraticCurveTo(913,-45,928,-33)
  main.lineTo(973,9)
  pipe(c,main,16)
  for(const x of [60,112,185,471,583,638,713,846]) pipeCollar(c,x,x===846?-81:-40,18)
  for(const [x,w] of [[bottom?68:76,49],[bottom?801:134,47]]) box(c,x,-60,w,46,bottom ? x===801 : x===76)
  grate(c,256,-58,111,41)
  grate(c,802-(bottom?103:0),-57,90,40)
  tank(c,494,-57,101,40,bottom?'N₂ / 04':'O₂ / 07')
  poly(c,[[489,-23],[504,-18],[600,-54],[594,-58]],'#263345',ink,2)
  poly(c,[[494,-55],[502,-58],[601,-22],[600,-17]],'#3c4a5c',ink,2)
  line(c,[[495,-54],[589,-20]],'#a2aab46d',.9)
  clampPlate(c,481,-66,17,57,true)
  clampPlate(c,593,-66,17,57,true)
  if(bottom) coil(c,143,-54,75)
  else clampPlate(c,194,-60,14,53,true)
  for(const [x,w] of [[11,45],[103,132],[234,160],[392,91],[604,104],[708,95],[896,36]]) {
    poly(c,[[x,-16],[x+w,-16],[x+w+5,-11],[x+w+3,-2],[x-3,-2],[x-5,-8]],'#778794',ink,2.3)
    poly(c,[[x-1,-12],[x+w+1,-12],[x+w+2,-8],[x-2,-8]],'#aebcc6')
    line(c,[[x,-5],[x+w,-5]],'#3c5060',2.1)
    wear(c,x,-13,w,9,Math.round(w/4),1000+x,'#32475aaf','#c2d2d8')
    for(const xx of [x+4,x+w-4]) bolt(c,xx,-8,2.1,true)
  }
  c.restore()
}

function verticalRim(c: Canvas) {
  poly(c,[[-64,-38],[-22,-9],[4,26],[4,572],[-22,609],[-64,637]],'#2c3b4d',ink,4)
  const red=new Path2D()
  red.moveTo(66,-40)
  red.lineTo(21,-40)
  red.quadraticCurveTo(14,-40,5,-30)
  red.lineTo(-38,18)
  red.quadraticCurveTo(-49,28,-49,49)
  red.lineTo(-49,550)
  red.quadraticCurveTo(-48,565,-38,573)
  red.lineTo(-5,610)
  red.quadraticCurveTo(7,625,28,632)
  pipe(c,red,17)
  for(const y of [58,123,422,540]) pipeCollar(c,-49,y,18,Math.PI/2)
  line(c,[[-19,13],[-19,573],[11,603]],'#07121c',15)
  line(c,[[-18,14],[-18,572],[11,601]],'#788995',9)
  line(c,[[-21,14],[-21,572],[9,602]],'#a5b8c4',2.8)
  for(const [x,y] of [[-20,49],[-20,83],[-20,216],[-20,404],[-20,538],[-20,567]]) bolt(c,x,y,2.4,true)
  at(c,-41,231,-Math.PI/2,()=>grate(c,0,0,83,32))
  at(c,-41,454,-Math.PI/2,()=>grate(c,0,0,109,32))
  at(c,-23,292,-Math.PI/2,()=>box(c,-15,0,37,23,true))
  plate(c,-67,476,39,32,'#5a657a')
  plate(c,-67,91,39,30,'#546477')
  plate(c,-99,232,62,122,'#43566b')
  plate(c,-94,237,53,106,'#172939')
  rect(c,-89,242,44,96,'#243c50')
  for(let i=0;i<6;i++) line(c,[[-88,247+i*16],[-46,247+i*16]],'#526f7c37',.8)
  poly(c,[[-88,242],[-81,242],[-46,288],[-46,302]],'#91cad522')
  poly(c,[[-88,273],[-88,280],[-45,327],[-45,320]],'#91cad518')
  label(c,'BOT',-83,350,8,'#a1bccb')
  const strut:Point[]=[[956,20],[981,-9],[1036,-43],[1075,-43],[1075,349],[1020,349],[1020,253],[962,218]]
  poly(c,strut,'#3b4d64',ink,5)
  c.save()
  c.translate(0,600)
  c.scale(1,-1)
  poly(c,strut,'#2a3a4d',ink,5)
  c.restore()
  for(const y of [41,443]) {
    plate(c,976,y,54,118,'#546176')
    grate(c,982,y+6,42,70)
    box(c,983,y+79,40,32)
    clampPlate(c,965,y+15,13,82,true)
  }
}

function botWindow(c: Canvas) {
  plate(c,-67,202,64,196,'#687b8c',8)
  plate(c,-62,209,54,181,'#0f202f',7)
  const glass=shape(cut(-58,215,46,163,4))
  paint(c,glass,'#172d40','#07131f',1.6)
  c.save()
  c.clip(glass)
  for(let y=217;y<378;y+=24) {
    rect(c,-58,y,46,2,'#30495a')
    rect(c,-58,y+2,46,6,'#0f2234')
  }
  rect(c,-54,225,3,133,'#455c6b')
  rect(c,-47,225,1,104,'#3c5266')
  rect(c,-18,235,2,102,'#0b1a24')
  const light=c.createLinearGradient(-58,231,-12,369)
  light.addColorStop(0,'#74bbc02b')
  light.addColorStop(.5,'#28536724')
  light.addColorStop(1,'#0717228f')
  c.fillStyle=light
  c.fillRect(-58,215,46,163)
  poly(c,[[-58,222],[-52,218],[-12,264],[-12,270]],'#83c2d52a')
  poly(c,[[-58,241],[-58,247],[-12,295],[-12,289]],'#83c2d51c')
  c.restore()
  poly(c,[[-61,343],[-13,343],[-7,351],[-11,359],[-60,359],[-64,351]],'#455d6e',ink,2)
  line(c,[[-60,346],[-14,346],[-10,351]],'#8a9ca7',1.7)
  rect(c,-58,359,44,17,'#101f2e')
  for(let i=0;i<6;i++) rect(c,-55+i*7,364,3,6,'#3f5465')
  for(const x of [-62,-8]) for(const y of [212,287,382]) bolt(c,x,y,2.1,true)
  label(c,'SERVICE',-59,389,8,'#a6c0cb')
}

function orbit(c: Canvas) {
  c.save()
  c.clip(shape(mouth))
  const sky=c.createLinearGradient(952,250,1220,445)
  sky.addColorStop(0,'#020817')
  sky.addColorStop(.54,'#0b183b')
  sky.addColorStop(1,'#173664')
  c.fillStyle=sky
  c.fillRect(950,-50,380,700)
  const rand=random(15342)
  for(let i=0;i<900;i++) {
    const x=957+rand()*359, y=24+rand()*553, r=rand()
    circle(c,x,y,.23+r*.77,i%8===0?'#accce4':i%4===0?'#557a9f':'#385983ad')
    if(r>.97) {
      line(c,[[x-2.4,y],[x+2.4,y]],'#acc4e3a2',.7)
      line(c,[[x,y-2.5],[x,y+2.5]],'#88a0c4a2',.7)
    }
  }
  const cx=1441, cy=605, radius=474
  const haze=c.createRadialGradient(cx,cy,radius-8,cx,cy,radius+24)
  haze.addColorStop(0,'#256abd')
  haze.addColorStop(.24,'#70d0fd')
  haze.addColorStop(.31,'#5abbfda8')
  haze.addColorStop(.62,'#2a76e633')
  haze.addColorStop(1,'#3767f800')
  c.beginPath()
  c.arc(cx,cy,radius+24,0,Math.PI*2)
  c.fillStyle=haze
  c.fill()
  const planet=new Path2D()
  planet.arc(cx,cy,radius,0,Math.PI*2)
  c.clip(planet)
  const sea=c.createLinearGradient(996,309,1270,568)
  sea.addColorStop(0,'#62c6f4')
  sea.addColorStop(.3,'#267cbb')
  sea.addColorStop(.64,'#16477a')
  sea.addColorStop(1,'#102e57')
  c.fillStyle=sea
  c.fillRect(955,65,370,590)
  // Land masses and cloud banks are etched as curved irregular silhouettes.
  const terrain=['#19568a','#3d84b2','#2275a6','#5696ba','#235f8f']
  for(let i=0;i<37;i++) {
    const x=992+rand()*342,y=230+rand()*355,length=25+rand()*114, depth=7+rand()*27
    const edge:Point[]=[]
    for(let k=0;k<9;k++) edge.push([x+k*length/8,y-k*2.4+rand()*depth*.5])
    for(let k=8;k>=0;k--) edge.push([x+k*length/8,y-k*2.4+depth*(.25+rand()*.85)])
    poly(c,edge,terrain[i%terrain.length])
  }
  for(let i=0;i<93;i++) {
    const x=973+rand()*355,y=183+rand()*454,length=21+rand()*157,d=3+rand()*17
    const path=new Path2D()
    path.moveTo(x,y)
    path.bezierCurveTo(x+length*.3,y-length*.38-d,x+length*.54,y-length*.56-d,x+length,y-length*.58)
    path.bezierCurveTo(x+length*.6,y-length*.48+d,x+length*.52,y-length*.44,x+length*.34,y-length*.27+d)
    path.bezierCurveTo(x+length*.22,y-length*.23+d,x+length*.14,y-length*.09,x,y)
    paint(c,path,i%7===0?'#edf9f6':i%3===0?'#92d3f0dc':'#7cb9e364')
  }
  c.strokeStyle='#c3f7ff'
  c.lineWidth=3
  c.stroke(planet)
  c.restore()
}

function shutter(c: Canvas) {
  const panel:Point[]=[[961,195],[986,184],[1314,17],[1314,292],[1273,299],[1052,299],[1043,291],[1012,291],[1005,300],[972,300],[961,289]]
  poly(c,panel,'#c2831d',ink,4)
  hazard(c,[[980,199],[1314,32],[1314,269],[1288,281],[1021,281],[1013,286],[981,286]],'#e7a523',28)
  poly(c,[[961,196],[986,184],[1314,17],[1314,36],[990,204],[976,214],[976,282],[961,289]],'#f4b82e',ink,2.4)
  poly(c,[[962,282],[976,283],[1003,283],[1012,275],[1052,275],[1061,283],[1314,283],[1314,296],[1280,300],[1052,300],[1043,292],[1011,292],[1005,301],[972,301]],'#99631d',ink,2.6)
  line(c,[[972,285],[1005,285],[1013,278],[1051,278],[1061,286],[1288,286],[1308,282]],'#ffdb6c',1.8)
  for(const x of [984,1072,1168,1253]) {
    bolt(c,x,289,3.1,true)
    bolt(c,x,208-(x-984)*.47,3.1,true)
  }
  plate(c,1069,229,131,25,'#172433',4)
  for(let i=0;i<5;i++) rect(c,1082+i*17,239,12,5,'#e3ba56')
  for(let i=0;i<4;i++) rect(c,1180+i*3,235,1.1,12,'#8f804a')
  wear(c,965,209,24,75,42,727,'#49351c9c','#ffdd73')
  wear(c,1064,266,231,29,44,715,'#49351c9c','#ffdd73')
}

function jamb(c: Canvas) {
  const inner:Point[]=[[952,196],[961,176],[991,162],[1080,112],[1312,-15],[1312,13],[1088,133],[995,184],[962,199]]
  poly(c,inner,'#080e18',ink,3)
  poly(c,[[955,191],[969,175],[991,164],[1084,113],[1312,-8],[1312,5],[1091,125],[996,179],[969,192]],'#778c9f',ink,2)
  line(c,[[965,188],[992,172],[1089,121],[1309,3]],'#bdd2db',1.5)
  line(c,[[989,186],[1093,132],[1295,24]],'#172d42',3)
  const beam:Point[]=[[946,184],[946,126],[963,105],[1001,79],[1312,-102],[1312,-13],[1082,112],[991,164],[962,183]]
  poly(c,beam,'#bd821b',ink,4)
  const face:Point[]=[[954,169],[954,127],[970,111],[1005,87],[1312,-91],[1312,-24],[1077,102],[988,155],[964,171]]
  hazard(c,face,'#f6b729',30)
  line(c,[[955,146],[958,128],[974,112],[1012,88],[1279,-73]],'#ffe17a',2.3)
  line(c,[[956,176],[985,159],[1075,108],[1306,-18]],'#654917',2)
  for(let i=0;i<7;i++) {
    const x=972+i*49, edge=111-(x-972)*.577
    bolt(c,x,edge+8,3.7,true)
    bolt(c,x+7,edge+51,3.1,true)
    line(c,[[x+19,edge+3],[x+17,edge+10],[x+21,edge+16]],'#66521e',1.35)
  }
  plate(c,941,140,19,45,'#9f761e',3)
  line(c,[[945,147],[945,172],[950,177]],'#efd05b',1.5)
  bolt(c,952,151,2.6,true)
  bolt(c,952,174,2.6,true)
}

function threshold(c: Canvas) {
  const lip:Point[]=[[945,190],[957,186],[964,193],[964,407],[957,414],[945,409]]
  poly(c,lip,'#081521',ink,2)
  poly(c,[[949,194],[958,192],[958,408],[949,406]],'#656f78')
  rect(c,948,198,3,204,'#c8a253')
  rect(c,954,198,1.4,204,'#a7b2b7')
  for(let y=201;y<410;y+=17) {
    rect(c,951,y,6,2,'#252c34')
    if(y%3===0) bolt(c,951,y+6,1.8)
  }
  for(const y of [212,353]) hazard(c,[[920,y],[939,y],[939,y+33],[928,y+33],[920,y+25]],'#ae892b',6)
}

const lamps: ReadonlyArray<readonly [number,number,number,number]> = [
  [331,-10,0,65],[746,-10,0,65],[331,610,0,65],[746,610,0,65],
  [-9,171,Math.PI/2,49],[-9,429,Math.PI/2,49],
  [957,149,Math.PI/2,48],[957,451,Math.PI/2,48],
]
function lampBase(c: Canvas) {
  for(const [x,y,a,w] of lamps) at(c,x,y,a,()=>{
    plate(c,-w/2-6,-9,w+12,18,'#536072',6)
    poly(c,cut(-w/2,-5,w,10,4),'#2e1721','#0d111b',2)
    bolt(c,-w/2-2,0,1.5,true)
    bolt(c,w/2+2,0,1.5,true)
  })
}

function damage(c: Canvas) {
  const cutout:Point[]=[[-73,108],[-54,94],[-43,100],[-35,94],[-23,113],[-12,106],[4,119],[-1,136],[18,149],[8,161],[14,171],[-6,174],[-17,191],[-34,181],[-49,189],[-59,165],[-79,154]]
  poly(c,cutout,'#060c17','#050b13',4)
  poly(c,[[-72,112],[-54,96],[-43,103],[-35,96],[-23,113],[-10,109],[4,120],[-1,137],[17,149],[8,160],[-7,155],[-9,144],[-23,132],[-40,135],[-49,120]],'#536578',ink,1.8)
  line(c,[[-62,107],[-54,98],[-44,105],[-34,98],[-23,115],[-9,110],[4,121]],'#94a4ad',1)
  poly(c,[[-59,165],[-48,175],[-34,171],[-18,181],[-9,170],[11,170],[-5,176],[-17,192],[-34,182],[-49,189]],'#283342',ink,1.4)
  line(c,[[-56,123],[-40,151],[-28,154],[-18,172],[-5,173]],'#302b41',7)
  line(c,[[-56,122],[-40,148],[-28,151],[-17,169],[-5,171]],'#a34e55',3)
  line(c,[[-58,145],[-47,142],[-35,157],[-19,150],[-6,158]],'#3a596e',3.6)
  line(c,[[5,130],[22,136],[25,146],[36,148]],'#162b3b',1.4)
  line(c,[[10,163],[26,160],[30,169],[42,170]],'#162b3b',1.1)
  for(const [x,y] of [[-55,154],[-51,158],[-27,164],[-10,149],[1,151],[-25,136]]) circle(c,x,y,1.15,'#9ecbda')
}

function surface(x: number,y: number,width: number,height: number,draw: (c: Canvas) => void) {
  const image=document.createElement('canvas')
  image.width=Math.ceil(width*scale)
  image.height=Math.ceil(height*scale)
  const c=image.getContext('2d')
  if(c) {
    c.setTransform(scale,0,0,scale,-x*scale,-y*scale)
    c.lineJoin='round'
    c.lineCap='round'
    draw(c)
  }
  return {image,x,y,width,height}
}
type Layer = ReturnType<typeof surface>
function blit(c: Canvas,layer: Layer,dy = 0) {
  c.drawImage(layer.image,layer.x,layer.y+dy,layer.width,layer.height)
}
function makeDeck() {
  const base=surface(bounds.x,bounds.y,bounds.width,bounds.height,c=>{
    serviceBay(c)
    deckFloor(c)
    horizontalRim(c,false)
    horizontalRim(c,true)
    verticalRim(c)
    botWindow(c)
    orbit(c)
    jamb(c)
    c.save()
    c.translate(0,600)
    c.scale(1,-1)
    jamb(c)
    c.restore()
    threshold(c)
    lampBase(c)
    const edge=c.createLinearGradient(-338,0,-77,0)
    edge.addColorStop(0,'#080e18d9')
    edge.addColorStop(1,'#080e1800')
    c.fillStyle=edge
    c.fillRect(-340,-150,265,900)
  })
  return {
    base,
    shutter:surface(956,11,360,295,shutter),
    damage:surface(-83,91,130,105,damage),
    shade:surface(0,0,960,600,c=>{
      c.clip(shape(floor))
      const light=c.createRadialGradient(644,149,42,425,300,640)
      light.addColorStop(0,'#070b171a')
      light.addColorStop(.56,'#070b174d')
      light.addColorStop(1,'#070b1788')
      c.fillStyle=light
      c.fillRect(0,0,960,600)
    }),
    latch:surface(-7,-13,38,28,c=>{
      poly(c,[[-5,-7],[21,-7],[25,-2],[25,5],[21,8],[-5,8]],'#17222e',ink,2.2)
      poly(c,[[-4,-5],[21,-5],[23,-2],[19,0],[-4,0]],'#8194a3')
      poly(c,cut(8,-10,16,20,3),'#cc951f',ink,2)
      line(c,[[10,7],[10,-6],[13,-8],[21,-8]],'#ffdf73',1.2)
      bolt(c,17,0,2.8,true)
    }),
    lamps:surface(-53,-31,106,62,c=>{
      const glow=c.createRadialGradient(0,0,2,0,0,49)
      glow.addColorStop(0,'#ff5a6594')
      glow.addColorStop(.5,'#ff39462c')
      glow.addColorStop(1,'#ff324500')
      c.save()
      c.scale(1,.59)
      c.fillStyle=glow
      c.fillRect(-53,-52,106,104)
      c.restore()
      poly(c,cut(-31,-4,62,8,3),'#f64548')
      poly(c,cut(-28,-2,56,4,1.8),'#ffb5a0')
      rect(c,-23,-1,45,1.35,'#fff5df')
    }),
  }
}

let deck: ReturnType<typeof makeDeck> | undefined
let openingPath: Path2D | undefined

export function drawDeck(c: Canvas,w: World) {
  deck ??= makeDeck()
  openingPath ??= shape([[962,199],[995,185],[1092,133],[1311,15],[1311,585],[1092,467],[995,415],[962,401]])
  blit(c,deck.base)
  const phase=w.opening>PULL ? (CYCLE-w.opening)/(CYCLE-PULL) : Math.min(w.opening/8,1)
  const spread=phase*phase*(3-2*phase)*123
  c.save()
  c.clip(openingPath)
  blit(c,deck.shutter,-spread)
  c.translate(0,600)
  c.scale(1,-1)
  blit(c,deck.shutter,-spread)
  c.restore()
  if(w.wave>=5) blit(c,deck.shade)
  const latchTravel=14*Math.min(1,phase*2)
  for(const y of [181,419]) {
    at(c,965+latchTravel,y,y<300?-.43:.43,()=>blit(c,deck!.latch))
  }
  if(w.wave>=9) {
    blit(c,deck.damage)
    const flash=(w.tick*37)%89
    if(flash<9) {
      const life=flash/9
      for(let i=0;i<3;i++) {
        const x=-22+life*(17+i*11),y=145+life*(i*18-16)
        line(c,[[x-4,y+2],[x+2,y-2]],i===1?'#ffdb8d':'#9be7f7',1.5-life*.6)
      }
    }
  }
  for(const [i,[x,y,a,width]] of lamps.entries()) at(c,x,y,a,()=>{
    const emergency=w.wave>=5
    const hot=!!w.opening
    const pulse=.75+.23*Math.sin(w.tick*(hot?.23:.07)+i*.87)
    c.globalAlpha *= hot ? pulse : emergency ? (i%3===0?.16:pulse*.7) : .36+.12*Math.sin(w.tick*.038+i)
    c.scale(width/65,1)
    blit(c,deck!.lamps)
  })
  if(w.opening || w.cooldown) {
    const amount=w.opening ? Math.min(1,phase*2+.2) : Math.max(0,(w.cooldown-186)/28)
    for(const y of [187,413]) {
      c.save()
      c.globalAlpha *= Math.min(1,amount)
      line(c,[[961,y],[974,y+(y<300?-6:6)]],w.opening>PULL?'#ffdd7b':'#9eddff',2.4)
      c.restore()
    }
  }
}


