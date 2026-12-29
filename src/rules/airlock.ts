import {flow} from './flow'
import {volley} from './encounter'
import {waves, type Group} from '../data/waves'
import {initialGrip,gripSide,linedUp,clawPoint,strike} from './grip'

export const WIDTH=960, HEIGHT=600, HZ=60, COST=18, PULL=126, WARN=22, CYCLE=PULL+WARN
export type Point={x:number,z:number}
export type Body=Point & { vx:number,vz:number }
export type Input={x:number,z:number,brace:boolean,vent:boolean}
export const neutral=():Input=>({x:0,z:0,brace:false,vent:false})
export type Enemy=Body & {id:number,kind:string,hp:number,r:number,clock:number,aim:number,beat:number,born:number,grip:number,wedge?:boolean}
export type Shot=Body & {id:number,r:number,friendly:boolean,pierced?:number[],side?:ReturnType<typeof gripSide>}
export type Drop=Body & {id:number,kind:string,chute?:boolean,launched?:boolean}
export type Cue=Point & {kind:string,value:number}
export function body(x:number,z:number){return {x,z,vx:0,vz:0}}
export const dist=(a:Point,b:Point)=> Math.hypot(a.x-b.x,a.z-b.z)
export const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))

function createWorld(seed:number,level:number) {
  const world={
    seed,level,random:seed>>>0,tick:0,id:0,wave:1,score:0,pack:0,packTicks:0,rest:0,waveTicks:0,
    player:{...body(384,300),hp:4,air:46,inv:0,locked:false,angle:0,fire:0,weapon:'rifle',ammo:0,armour:0},
    enemies:[] as Enemy[],shots:[] as Shot[],drops:[] as Drop[],events:[] as Cue[],
    opening:0,cooldown:0,ejected:0,kills:0,chain:0,best:0,tanks:0,wasted:0,nextAt:0,
    over:false,won:false,cause:'',advice:'',time:0,spent:0,ventCount:0,lockAt:0
  }
  return world
}
export type World=ReturnType<typeof createWorld>
export function begin(seed=1,level=0):World{
  const world=createWorld(seed,level)
  if(level===2||level===3){
    world.wave=level===2?6:12
    world.pack=waves[world.wave-1].packs.length-3
    world.player.air=65
    nextPack(world)
  }else if(level===91){
    for(let i=0;i<10;i++)spawn(world,'drone',60+rand(world)*800,i%2?540:60,0)
    supply(world,'air',214+rand(world)*55,320)
  }else if(level===92){
    spawn(world,'spitter',470,80,0)
    spawn(world,'eye',820,490,0)
    supply(world,'air',580,350)
    world.player.air=25
  }else nextPack(world)
  return world
}
export function rand(w:{random:number}){
  w.random=(Math.imul(w.random,1664525)+1013904223)>>>0
  return w.random/4294967296
}
export function spawn(w:World,kind:string,x:number,z:number,warning:number){
  const hp=kind==='drone'?4:kind==='spitter'?6:kind==='eye'?7:20
  const e={...body(x,z),kind,hp,id:++w.id,r:kind==='drone'?17:kind==='giant'?47:21,
    clock:55+Math.floor(rand(w)*48),aim:0,beat:0,born:w.tick+warning,grip:kind==='giant'?initialGrip(w.wave):0}
  w.enemies.push(e)
  return e
}
export function supply(w:World,kind:string,x:number,z:number){
  const item:Drop={...body(x,z),kind,id:++w.id}
  w.drops.push(item)
  return item
}
export function intercept(d:Point,x:number){return d.z+(300-d.z)*clamp((x-d.x)/(932-d.x),0,1)}
export const cue=(w:World,kind:string,p:Point,value=0)=>w.events.push({x:p.x,z:p.z,kind,value})
export function nextPack(w:World){
  const spec:Group=waves[w.wave-1].packs[w.pack++]
  w.packTicks=0
  w.nextAt=Math.round(60*((waves[w.wave-1].packs[w.pack]?.delay??0)+rand(w)*2.3))
  const direction=Math.floor(rand(w)*4)
  const runners=spec.runners+(w.wave>2?Math.floor(rand(w)*3):0)
  const count=runners+spec.spitters+spec.eyes
  for(let i=0;i<count;i++){
    const side=spec.entry==='sides'?(i%2)*2:spec.entry==='vertical'?1+(i%2)*2:
      spec.entry==='left'?0:spec.entry==='gate'?2:(direction+i)%4
    let x=0,z=0
    for(let t=0;t<12;t++){
      const u=rand(w)
      x=side===0?32:side===2?928:60+u*840
      z=side===1?32:side===3?568:42+u*516
      if(side===2&&Math.abs(z-300)<120)z=u<.5?154:446
      if(dist(w.player,{x,z})>235&&!w.enemies.some(e=>dist(e,{x,z})<55))break
    }
    spawn(w,i<runners?'drone':i<runners+spec.spitters?'spitter':'eye',x,z,48+Math.floor(rand(w)*23))
  }
  for(const kind of spec.supplies){
    const first=w.pack===1&&w.wave===1
    const a=rand(w)*Math.PI*2
    const d=first?145:225+rand(w)*125
    const x=clamp(w.player.x+Math.cos(a)*d,86,846), z=clamp(w.player.z+Math.sin(a)*d,85,515)
    const overlap=w.wave>1&&w.drops.some(d=>dist(d,{x,z})<80)
    supply(w,kind,x,overlap?clamp(z+(z>300?-99:99),74,526):z)
  }
  if(spec.chute){
    const tank=supply(w,'air',26,rand(w)<.5?130:470)
    tank.chute=true
    cue(w,'chute',tank)
  }
  if(spec.giant){
    const giant=spawn(w,'giant',630+rand(w)*60,300,69)
    supply(w,'air',398,w.wave===10?470:130)
    cue(w,'giant',giant)
  }
  cue(w,'pack',w.player,w.pack)
}
export function finish(w:World,reason=''){
  if(w.over)return
  w.over=true;w.cause=reason;w.won=!reason
  cue(w,w.won?'won':'lost',w.player)
}
export function suction(w:World) {return w.opening>0&&w.opening<=PULL}
export const leakage=(wave:number)=>wave>=9?1.8:wave>=5?1.5:1
export function ready(w:World){return !w.rest&&!w.cooldown&&w.player.air>COST}
function integrate(b:Body){b.x+=b.vx/HZ;b.z+=b.vz/HZ}
function airlock(w:World,input:Input){
  const p=w.player
  if(w.cooldown)w.cooldown--
  if(w.opening){
    --w.opening
    if(w.opening===PULL)cue(w,'pull',p)
    if(!w.opening){
      cue(w,'slam',p,w.chain)
      p.inv=Math.max(p.inv,27)
      w.shots=w.shots.filter(s=>s.friendly)
      for(const e of w.enemies)if(e.wedge){
        e.wedge=false
        supply(w,'air',350,w.player.z<300?450:150)
      }
    }
  }
  if(input.vent){
    if(ready(w)){
      w.opening=CYCLE;w.cooldown=362;w.chain=0;w.ventCount++
      p.air-=COST;w.spent+=COST;cue(w,'open',p)
    }else cue(w,'denied',p,w.cooldown)
  }
  if(input.brace!==p.locked)cue(w,input.brace?'lock':'release',p)
  p.locked=input.brace
  if(p.inv)p.inv--
  p.air=Math.max(0,p.air-leakage(w.wave)/HZ)
  if(p.locked){p.vx=p.vz=0;return}
  const speed=246/Math.max(1,Math.hypot(input.x,input.z))
  const sucking=suction(w)
  if(!sucking){p.vx=speed*input.x;p.vz=speed*input.z}
  else{
    flow(p,'pilot',PULL-w.opening)
    p.vx+=3*input.x;p.vz+=3*input.z
  }
  integrate(p)
  const atHatch=sucking&&Math.abs(p.z-300)<112
  if(atHatch&&p.x>=WIDTH)return finish(w,'Swept out')
  p.x=clamp(p.x,16,atHatch?WIDTH:WIDTH-16)
  p.z=clamp(p.z,16,HEIGHT-16)
}
function pickups(w:World){
  const p=w.player
  for(const d of w.drops){
    if(d.chute){
      if(!suction(w))continue
      d.chute=false;d.launched=true
    }
    if(suction(w)){flow(d,'drop',PULL-w.opening);integrate(d)}
    const reach=d.launched&&p.locked?88:41
    if(dist(d,p)<reach&&d.x<WIDTH){
      if(d.kind==='air'){
        const gain=Math.ceil(Math.min(100,p.air+34))-Math.ceil(p.air)
        p.air=Math.min(100,p.air+34);w.tanks++
        if(d.launched&&p.locked){p.armour=1;cue(w,'catch',p)}
        cue(w,'air',d,gain)
      }else if(d.kind==='patch')p.hp=Math.min(4,p.hp+1)
      else if(d.kind==='magnet')p.armour=1
      else {p.weapon=d.kind;p.ammo=70}
      w.score+=50;if(d.kind!=='air')cue(w,d.kind,d);d.x=2000
    }else if(d.x>=WIDTH){w.wasted++;cue(w,'wasted',d)}
  }
  w.drops=w.drops.filter(d=>d.x<WIDTH)
}
function shoot(w:World){
  const p=w.player
  const giant=w.enemies.find(e=>e.kind==='giant'&&e.born<=w.tick)
  const aiming=giant&&suction(w)&&p.locked&&linedUp(w.wave,giant.grip,p)
  const target=aiming?clawPoint(giant,w.wave):w.enemies.reduce<Enemy|undefined>((a,e)=>e.born>w.tick||e.kind==='giant'?a:!a||dist(p,e)<dist(p,a)?e:a,undefined)
  if(p.fire)p.fire--
  if(!target)return
  p.angle=Math.atan2(target.z-p.z,target.x-p.x)
  if(p.fire>0)return
  const spread=!aiming&&p.weapon==='scatter'
  p.fire=spread?15:12
  for(const offset of spread?[-.18,0,.18]:[0]){
    const a=p.angle+offset
    w.shots.push({...body(p.x,p.z),vx:Math.cos(a)*820,vz:Math.sin(a)*820,friendly:true,id:++w.id,r:4,
      side:aiming?gripSide(w.wave,giant.grip):undefined,pierced:p.weapon==='pierce'?[]:undefined})
  }
  if(p.ammo&&!--p.ammo)p.weapon='rifle'
  cue(w,'shoot',p)
}
function hurt(w:World){
  const p=w.player
  if(p.inv>0)return
  if(p.armour)p.armour--
  else p.hp--
  p.inv=85;cue(w,'hurt',p)
}
function aliens(w:World){
  const p=w.player, sucking=suction(w)
  for(const e of w.enemies){
    if(e.born>w.tick)continue
    if(sucking){
      if(e.grip||e.wedge){e.vx=0;e.vz=0}
      else flow(e,'alien',PULL-w.opening)
    }else{
      const d=dist(p,e),a=Math.atan2(p.z-e.z,p.x-e.x)
      const speed=e.kind==='giant'?0:e.kind==='drone'?71+Math.min(40,w.wave*3)+e.id%18:d<270?0:42
      e.vx=Math.cos(a)*speed;e.vz=Math.sin(a)*speed
      if(e.kind!=='drone'){
        if(--e.clock===42)e.aim=a
        if(e.clock<=0){
          const style=e.kind==='spitter'&&(e.beat+e.id)%2===1?1:3
          for(const v of volley(e.kind,e.aim,w.wave,e.beat++,style))w.shots.push({...body(e.x,e.z),...v,friendly:false,id:++w.id,r:6})
          e.clock=138-Math.min(w.wave*3,33)
          cue(w,'spit',e)
        }
      }
      for(const other of w.enemies)if(e.id<other.id&&other.born<=w.tick&&other.kind!=='giant'&&e.kind!=='giant'){
        const d=dist(e,other)
        if(d>0&&d<e.r+other.r+4){
          const push=(e.r+other.r+4-d)*.32/d
          const x=(e.x-other.x)*push,z=(e.z-other.z)*push
          e.x+=x;e.z+=z;other.x-=x;other.z-=z
        }
      }
    }
    integrate(e)
    if(!sucking){e.x=clamp(e.x,e.r,WIDTH-e.r);e.z=clamp(e.z,e.r,HEIGHT-e.r)}
    if(e.x>=WIDTH){
      e.hp=0;w.ejected++;w.chain++;w.best=Math.max(w.chain,w.best)
      w.score+=100*w.chain;cue(w,'eject',e,w.chain)
      if(e.kind==='giant'){w.score+=5000;cue(w,'bossOut',e)}
    }else if(!sucking&&dist(e,p)<e.r+7)hurt(w)
  }
}
function projectiles(w:World){
  const p=w.player,sucking=suction(w)
  for(const s of w.shots){
    if(sucking&&!s.friendly)flow(s,'spore',PULL-w.opening)
    integrate(s)
    if(s.friendly){
      if(s.side){
        const g=w.enemies.find(e=>e.kind==='giant')
        if(!g||!sucking||gripSide(w.wave,g.grip)!==s.side){s.x=-999;continue}
        const hand=clawPoint(g,w.wave)
        if(dist(s,hand)<26){
          g.grip=strike(w.wave,g.grip,s.side)
          s.x=-999;cue(w,'grip',hand,g.grip)
          if(gripSide(w.wave,g.grip)!==s.side)cue(w,'break',hand,g.grip)
          if(!g.grip){
            g.wedge=true
            // Breaking the last claw frees the maintenance bot's reserve line.
            const before=Math.ceil(w.player.air)
            w.player.air=Math.min(100,w.player.air+12)
            cue(w,'reserve',w.player,Math.ceil(w.player.air)-before)
          }
        }
        continue
      }
      for(const e of w.enemies){
        if(e.born>w.tick||e.hp<=0||e.kind==='giant'||s.pierced?.includes(e.id)||dist(e,s)>=e.r+s.r)continue
        if(s.pierced)s.pierced.push(e.id)
        else s.x=-999
        cue(w,'hit',e,e.id)
        if(--e.hp<=0){w.kills++;w.score+=100;cue(w,'kill',e)}
        if(!s.pierced)break
      }
    }else if(!sucking&&dist(p,s)<s.r+7){hurt(w);s.x=-999}
  }
  w.shots=w.shots.filter(s=>s.x>=0&&s.x<=WIDTH&&s.z>=0&&s.z<=HEIGHT)
  w.enemies=w.enemies.filter(e=>e.hp>0)
}
export function step(w:World,input:Input){
  if(w.over)return
  w.tick++;w.time=w.tick/HZ;w.waveTicks++;w.packTicks++;w.events=[]
  if(w.rest>0){
    w.rest--
    // Catch your breath. A repair break never spends air, ammo or a charge.
    if(w.cooldown)w.cooldown--
    const p=w.player,k=246/Math.max(1,Math.hypot(input.x,input.z))
    p.locked=input.brace
    p.vx=p.locked?0:k*input.x;p.vz=p.locked?0:k*input.z
    integrate(p);p.x=clamp(p.x,16,WIDTH-16);p.z=clamp(p.z,16,HEIGHT-16)
    pickups(w)
    if(!w.rest){
      w.wave++;w.waveTicks=0;w.pack=0;w.cooldown=0
      nextPack(w);cue(w,'wave',w.player,w.wave)
    }
    return
  }
  airlock(w,input)
  if(w.over)return
  if(!w.player.air)return finish(w,'Out of oxygen')
  pickups(w);shoot(w);aliens(w);projectiles(w)
  const next=w.level<90?waves[w.wave-1].packs[w.pack]:undefined
  const active=w.enemies.filter(e=>e.born<=w.tick).length
  const boss=w.enemies.find(e=>e.kind==='giant'&&e.born<=w.tick)
  const side=boss&&gripSide(w.wave,boss.grip)
  const line=boss&&side!=='free'&&!linedUp(w.wave,boss.grip,w.player)
  const tank=w.drops.find(d=>d.chute)
  w.advice=w.opening?'HOLD SHIFT':line?(side==='top'?'MOVE UP':'MOVE DOWN'):
    tank&&Math.abs(intercept(tank,w.player.x)-w.player.z)>28?'LINE UP WITH O₂':
    (active>=7||boss||tank&&active>0)&&ready(w)?'SHIFT + SPACE':''
  if(w.player.hp<=0)return finish(w,'Overrun')
  if(!w.opening){
    if(next&&w.packTicks>=w.nextAt)nextPack(w)
    else if(!next&&!w.enemies.length){
      if(w.level!==0||w.wave>=waves.length)return finish(w)
      w.rest=w.wave===8?480:168
      w.shots=[];w.chain=0;w.advice=''
      w.player.hp=Math.min(4,w.player.hp+(w.wave===8?4:1))
      w.player.air=Math.min(100,Math.max(38,w.player.air+13))
      w.score+=1000*w.wave
      cue(w,'repair',w.player)
    }
  }
}






