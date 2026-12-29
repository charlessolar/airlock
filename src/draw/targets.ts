import {clamp,ready,intercept,type World} from '../rules/airlock'
import {clawPoint,gripSide,linedUp} from '../rules/grip'
import {text} from './hud'
type Pen=CanvasRenderingContext2D
const ink='#081523',gold='#ffcb34',mint='#71ffbd',ice='#a1f5ff',paper='#f5fcff'
export function targetLanes(c:Pen,w:World){
  const giant=w.enemies.find(e=>e.kind==='giant')
  const tank=w.drops.find(d=>d.chute)
  if(!giant&&!tank)return
  c.save()
  if(giant&&giant.grip){
    const side=gripSide(w.wave,giant.grip)
    const aim=linedUp(w.wave,giant.grip,w.player)
    if(side==='top'||side==='bottom'){
      const z=side==='top'?215:385,colour=aim?mint:gold
      const top=side==='top'
      c.fillStyle=aim?'#3dffb218':'#ffcd3420';c.fillRect(0,top?0:385,960,215)
      c.strokeStyle=colour;c.lineWidth=2;c.setLineDash([16,10]);c.lineDashOffset=-w.tick*.5
      c.beginPath();c.moveTo(0,z);c.lineTo(960,z);c.stroke()
      c.setLineDash([])
      for(let x=24;x<960;x+=58){
        const s=top?-1:1
        c.beginPath();c.moveTo(x-6,z+s*8);c.lineTo(x,z+s*14);c.lineTo(x+6,z+s*8);c.stroke()
      }
      text(c,aim?'IN POSITION':'FIRE FROM HERE',480,z+(top?-38:38),22,colour,'center',false,5)
    }
  }
  if(tank){
    const p=w.player
    const z=intercept(tank,p.x)
    const near=p.x>=tank.x&&Math.abs(z-p.z)<35
    c.strokeStyle=near?mint:ice;c.lineWidth=2.8;c.setLineDash([13,11]);c.lineDashOffset=-w.tick*.8
    c.beginPath();c.moveTo(tank.x,tank.z);c.lineTo(947,300);c.stroke();c.setLineDash([])
    c.fillStyle=ink;c.fillRect(0,tank.z-32,52,64)
    for(let i=0;i<5;i++){c.fillStyle=i%2?ink:gold;c.fillRect(i*10,tank.z-32,10,6);c.fillRect(i*10,tank.z+26,10,6)}
    c.beginPath();c.arc(clamp(p.x,64,915),z,29+Math.sin(w.time*9)*3,0,Math.PI*2);c.stroke()
    text(c,'SUPPLY CHUTE',110,tank.z-33,16,ice,'center',false,4)
  }
  c.restore()
}
export function targetLock(c:Pen,w:World){
  const g=w.enemies.find(e=>e.kind==='giant'&&e.born<=w.tick)
  if(!g||(!g.grip&&!g.wedge&&w.opening))return
  c.save()
  const aim=linedUp(w.wave,g.grip,w.player)
  const hand=clawPoint(g,w.wave)
  const z=g.z-76, colour=aim?mint:gold
  if(g.grip>0){
    const strength=g.grip>4&&w.wave>8?g.grip-4:g.grip,max=w.wave===8?5:4
    c.fillStyle=ink;c.fillRect(g.x-50,z+5,100,16)
    for(let i=0;i<max;i++){
      c.fillStyle=i<strength?colour:'#394759'
      c.fillRect(g.x-46+i*92/max,z+8,92/max-3,10)
    }
    text(c,w.wave>=10?(g.grip>4?'CLAW 1 / 2':'CLAW 2 / 2'):'BREAK THE GRIP',g.x,z-9,20,paper,'center',false,5)
    c.translate(hand.x,hand.z)
    c.strokeStyle=colour;c.lineWidth=3
    c.rotate(w.tick*.016)
    for(let i=0;i<4;i++){
      c.rotate(Math.PI*.5)
      c.beginPath();c.arc(0,0,22,.13,1.05);c.moveTo(0,16);c.lineTo(0,27);c.stroke()
    }
  }else{
    text(c,g.wedge?'GRIP BROKEN':ready(w)?'VENT NOW':'GRIP FREE',g.x,z,25,mint,'center',false,5)
  }
  c.restore()
}

