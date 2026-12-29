import {targetLanes,targetLock} from './targets'
import type {Controls} from '../screens/controls'
import {type World, type Enemy, suction} from '../rules/airlock'
import {volley} from '../rules/encounter'
import {drawDeck} from './deck'
import {drawShot,drawPilot,drawDrop,drawEnemy,drawBot} from './cast'
import {Effects} from './effects'
import {hud,text,names} from './hud'

type Pen=CanvasRenderingContext2D
export const fx=new Effects()
function forecast(c:Pen,w:World,e:Enemy){
  if(e.born>w.tick){
    const t=e.born-w.tick
    c.save();c.translate(e.x,e.z)
    c.strokeStyle='#ffa798';c.fillStyle='#3618298a'
    const r=e.r+Math.min(8,t*.12)
    c.beginPath();c.arc(0,0,r,0,7);c.fill()
    c.lineWidth=2;c.beginPath();c.arc(0,0,r,-Math.PI/2,-Math.PI/2+6.283*(1-t/75));c.stroke()
    text(c,'!',0,0,24,'#ff9986')
    c.restore();return
  }
  if(e.clock>42||e.kind==='drone'||suction(w))return
  c.save()
  const soon=1-e.clock/42
  c.lineWidth=1.3;c.strokeStyle='#ff9999';c.globalAlpha=.21+soon*.37
  for(const v of volley(e.kind,e.aim,w.wave,e.beat,e.kind==='spitter'&&(e.beat+e.id)%2===1?1:3)){
    c.beginPath();c.moveTo(e.x+v.vx*.1,e.z+v.vz*.1);c.lineTo(e.x+v.vx*.63,e.z+v.vz*.63);c.stroke()
  }
  c.restore()
}
export function draw(c:Pen,w:World,width:number,height:number,controls:Controls){
  if(fx.world!==w)fx.reset(w)
  const pad=controls.touch&&height>width?height*.19:0
  const {move}=controls.geometry(width,height)
  const span=controls.touch&&height<=width?width-2*(move.x+move.r+2):width
  const k=Math.min(span/(span<width?1012:height>width?1110:1150),(height-pad)/824)
  const cy=Math.round((height-pad)*.5),cx=Math.round(width*.5-20*k)
  c.fillStyle='#081522';c.fillRect(0,0,width,height)
  c.save();c.translate(cx-480*k,cy-300*k);c.scale(k,k)
  drawDeck(c,w)
  drawBot(c,-34,300+Math.sin(w.time*.85)*28,w.tick)
  fx.floor(c,w)
  targetLanes(c,w)
  c.save();c.beginPath();c.rect(0,0,960,600);c.clip()
  for(const e of w.enemies)forecast(c,w,e)
  c.restore()
  for(const d of w.drops){
    drawDrop(c,w,d)
    text(c,names[d.kind]??'',d.x,d.z+32,17,d.kind==='air'?'#b4f3ff':'#ffdb70','center',false,4.5)
  }
  for(const s of w.shots)if(s.friendly)drawShot(c,w,s)
  for(const e of w.enemies)drawEnemy(c,w,e)
  targetLock(c,w)
  drawPilot(c,w)
  for(const s of w.shots)if(!s.friendly)drawShot(c,w,s)
  fx.front(c,w)
  c.restore()
  fx.edges(c,w,width,height)
  hud(c,w,width,height,k,cy,pad,controls)
}



