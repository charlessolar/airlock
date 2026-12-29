import {portrait} from './portrait'
import { type World, ready, PULL, COST } from '../rules/airlock'
import type { Controls } from '../screens/controls'
import { waves } from '../data/waves'

type Pen=CanvasRenderingContext2D
const ink='#071523',white='#f4f8f7',gold='#ffcb34',red='#ff545e',blue='#80e4ff',grey='#acc3d1'
export const names:Record<string,string>={air:'O₂',patch:'REPAIR',pierce:'RAILGUN',scatter:'SCATTER',magnet:'SHIELD',rifle:'RIFLE'}
export function text(c:Pen,s:string,x:number,y:number,size:number,colour=white,align:CanvasTextAlign='center',numbers=false,outline=0){
  c.font=numbers?'700 '+size+'px "Space Grotesk", sans-serif':'900 '+size+'px "Barlow Condensed", sans-serif'
  c.textAlign=align;c.textBaseline='middle'
  if(outline){c.strokeStyle=ink;c.lineJoin='round';c.lineWidth=outline;c.strokeText(s,x,y)}
  c.fillStyle=colour;c.fillText(s,x,y)
}
function plate(c:Pen,x:number,y:number,w:number,h:number,fill=ink,stroke='#607a8a',cut=8){
  c.beginPath();c.moveTo(x,y+cut);c.lineTo(x+cut,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h-cut);c.lineTo(x+w-cut,y+h);c.lineTo(x,y+h);c.closePath()
  c.fillStyle=fill;c.fill()
  if(stroke){c.lineWidth=1.4;c.strokeStyle=stroke;c.stroke()}
}
function top(c:Pen,w:World){
  const p=w.player, low=p.air<=24
  plate(c,-446,-28,327,56)
  plate(c,-107,-28,214,56)
  plate(c,119,-28,327,56)
  // A small shield with a plus cutout and four armour scales.
  c.save();c.translate(-426,0);c.fillStyle=p.armour?blue:gold
  c.beginPath();c.moveTo(0,-12);c.lineTo(11,-8);c.lineTo(9,4);c.lineTo(0,12);c.lineTo(-9,4);c.lineTo(-11,-8);c.closePath();c.fill()
  c.fillStyle=ink;c.fillRect(-5,-3,10,3);c.fillRect(-1.5,-6.5,3,10)
  c.transform(1,0,-.15,1,21,0)
  for(let i=0;i<4;i++){
    c.fillStyle=i<p.hp?p.hp<=1?red:p.armour?blue:gold:'#334755';c.fillRect(i*17,-12,13,24)
  }
  c.restore()
  const oxygen=low?red:blue
  text(c,'O₂',-317,1,25,oxygen)
  text(c,String(Math.ceil(p.air)),-132,1,22,oxygen,'right',true)
  c.fillStyle='#34495b';c.fillRect(-298,-8,115,16)
  c.fillStyle=oxygen;c.fillRect(-298,-8,p.air*1.15,16)
  for(let i=10;i<100;i+=10){c.fillStyle=ink;c.fillRect(-298+i*1.15,-8,1.6,16)}
  if(p.air>COST&&!w.cooldown){c.fillStyle=white;c.fillRect(-298+(p.air-COST)*1.15,-11,2,22)}
  text(c,'WAVE',-89,0,21,grey,'left')
  text(c,String(w.wave).padStart(2,'0'),-19,0,34,white)
  text(c,'/ 12',6,3,17,grey,'left',true)
  const packs=waves[w.wave-1].packs.length
  for(let i=0;i<3;i++){
    c.fillStyle=(i/3<w.pack/packs)?gold:'#405468';c.fillRect(54+i*12,-10,8,20)
  }
  text(c,'OUT',140,0,19,grey,'left')
  text(c,String(w.ejected),184,0,w.ejected>=1000?19:23,white,'left',true)
  c.fillStyle='#3d535f';c.fillRect(244,-14,2,28)
  text(c,'SCORE',264,0,18,grey,'left')
  text(c,String(w.score).padStart(6,'0'),430,0,w.score>=1000000?21:25,white,'right',true)
}
function key(c:Pen,x:number,s:string,on=false){
  const k=s.length>4?64:59
  c.fillStyle=on?gold:'#243a48';c.strokeStyle=on?white:'#a9bfcc';c.lineWidth=1.3
  c.beginPath();c.roundRect(x-k/2,-13,k,26,4);c.fill();c.stroke()
  text(c,s,x,.5,15,on?ink:white,'center',true)
}
function consoleBar(c:Pen,w:World,touch:boolean){
  const p=w.player
  plate(c,-446,-26,242,52)
  text(c,names[p.weapon],-425,0,22,gold,'left')
  text(c,p.ammo?String(p.ammo):'AUTO',-220,1,18,white,'right',true)
  if(!p.ammo){
    c.fillStyle='#738694'
    for(let i=0;i<3;i++)c.fillRect(-344+i*8,-7,5,14)
  }
  plate(c,-192,-26,186,52,p.locked?'#163d54':ink,p.locked?blue:undefined)
  if(!touch)key(c,-144,'SHIFT',p.locked)
  text(c,p.locked?'LOCKED':touch?'HOLD BOOTS':'BOOTS',touch?-99:-62,0,22,p.locked?blue:white)
  const live=ready(w),cost=p.air<=COST, signal=w.opening?blue:live?gold:cost?red:grey
  plate(c,6,-26,302,52,ink,signal)
  if(!touch)key(c,55,'SPACE',live)
  const state=w.rest?'SEALED':w.opening?(w.opening>PULL?'OPENING':'VENTING'):cost?'LOW AIR':live?'VENT':'RECHARGE'
  text(c,state,touch?26:103,0,22,signal,'left')
  text(c,w.opening||!live&&!cost?((w.opening||w.cooldown)/60).toFixed(1)+' s':'−18 O₂',292,0,19,signal,'right',true)
  if(w.cooldown&&!w.opening){c.fillStyle='#5da3be';c.fillRect(14,20,280*(1-w.cooldown/362),4)}
  plate(c,320,-26,126,52)
  text(c,'BEST',332,0,17,grey,'left')
  text(c,'×'+w.best,433,0,24,gold,'right',true)
}
export function headline(w:World,touch:boolean){
  const p=w.player
  if(w.over)return ''
  if(w.opening){
    if(!p.locked)return touch?'HOLD BOOTS':'HOLD SHIFT'
    const g=w.enemies.find(e=>e.kind==='giant'&&e.born<=w.tick)
    const brace=touch?'HOLD BOOTS':'HOLD SHIFT'
    if(g?.wedge)return 'GRIP BROKEN   /   VENT AGAIN WHEN READY'
    if(g?.grip)return brace+'   /   AUTO-FIRE ON CLAW'
    return w.wave===1?brace+'   /   BOOTS LOCKED':''
  }
  if(w.rest>0)return w.wave===8?'REPAIR BREAK   /   AIR LEAK PAUSED':'WAVE CLEAR   /   BOT REPAIRED SUIT'
  if(p.locked&&w.cooldown)return touch?'RELEASE BOOTS TO MOVE':'RELEASE SHIFT TO MOVE'
  if(p.air<24&&w.drops.some(d=>d.kind==='air'&&!d.chute))return 'GRAB OXYGEN'
  const giant=w.enemies.find(e=>e.kind==='giant'&&e.born<=w.tick)
  if(w.advice==='MOVE UP'||w.advice==='MOVE DOWN')return w.advice+'   /   VENT FROM THE STRIPE'
  if(w.advice==='LINE UP WITH O₂')return 'LINE UP WITH O₂   /   VENT TO CATCH'
  if(w.advice)return touch?'HOLD BOOTS + TAP VENT':w.advice+'   /   '+(giant?(giant.grip?'BREAK THE GRIP':'EJECT GIANT'):'VENT SWARM')
  if(giant&&p.air<=COST)return 'NEED MORE OXYGEN'
  if(giant?.grip&&w.cooldown)return 'GRIP IN SIGHT   /   RECHARGING'
  if(w.wave===2&&w.waveTicks>160&&w.waveTicks<340)return touch?'RELEASE BOOTS TO RIDE THE PULL':'RELEASE SHIFT TO RIDE THE PULL'
  if(w.wave===5&&w.waveTicks<160)return 'POWER CUT   /   AIR LEAK ×1.5'
  if(w.wave===9&&w.waveTicks<160)return 'HULL BREACH   /   AIR LEAK ×1.8'
  if(w.wave>1&&w.waveTicks<110)return 'WAVE '+w.wave+'   /   '+waves[w.wave-1].name.toUpperCase()
  if(w.time<2.6)return touch?'DRAG TO MOVE   /   AUTO-FIRE':'WASD TO MOVE   /   AUTO-FIRE'
  if(w.time<5.7)return !w.tanks?'GRAB A TANK   /   +34 O₂':'DODGE THE RED SHOTS'
  if(w.time<8)return touch?'HOLD BOOTS BEFORE VENTING':'HOLD SHIFT BEFORE VENTING'
  return ''
}
export function hud(c:Pen,w:World,width:number,height:number,k:number,cy:number,pad:number,controls:Controls){
  const touch=controls.touch
  const scale=Math.min((width*.86)/900,k*1.03,1.8)
  const isTall=height>width
  const portraitMode=height>=width*1.38
  const hx=width/2
  const hy=Math.max(41*scale,cy-350*k-8*scale)
  const by=Math.min(height-41*scale-pad,cy+350*k+8*scale)
  if(portraitMode)portrait(c,w,width,height,k,cy,pad,touch)
  else{
  c.save()
  c.translate(hx,hy);c.scale(scale,scale);top(c,w)
  c.restore()
  c.save();c.translate(hx,by);c.scale(scale,scale);consoleBar(c,w,touch);c.restore()
  }
  const message=headline(w,touch)
  if(message){
    const cueScale=Math.max(scale,Math.min(.8,width/515))
    const y=portraitMode?cy-341*k:isTall?Math.max(52,hy-72*cueScale):cy-322*k
    c.save();c.translate(hx,y);c.scale(cueScale,cueScale)
    const urgent=w.opening&&!w.player.locked, vent=w.advice==='SHIFT + SPACE'
    const fill=urgent?red:vent?gold:'#0b1b29ee'
    const bound=message.length*5.6+19
    plate(c,-bound,-17,bound*2,34,fill,vent||urgent?ink:'#587382',6)
    text(c,message,0,0,20,urgent||vent?ink:white)
    c.restore()
  }
  if(!touch||!controls.active)return
  const {move,boot,vent}=controls.geometry(width,height)
  for(const b of [move,boot,vent]){
    const active=b===boot?w.player.locked:b===vent&&w.opening
    const colour=b===move?white:b===boot?blue:gold
    c.fillStyle=active?colour:'#0b1e2ccc';c.strokeStyle=colour;c.lineWidth=2.5
    c.beginPath();c.arc(b.x,b.y,b.r,0,7);c.fill();c.stroke()
    if(b===move){
      c.fillStyle='#97b6c9';c.beginPath();c.arc(b.x+controls.stick.x*b.r*.55,b.y+controls.stick.y*b.r*.55,b.r*.43,0,7);c.fill()
    }else text(c,b===boot?'BOOTS':'VENT',b.x,b.y,b.r*.43,active?ink:colour)
  }
}





