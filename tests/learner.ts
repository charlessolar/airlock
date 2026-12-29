import {HZ, neutral, ready, intercept, dist, type World, type Point} from '../src/rules/airlock'
import {gripSide,linedUp} from '../src/rules/grip'
import {Run} from '../src/rules/run'
import {idle, spam, toward, type Policy} from './policies'

export type Style='newcomer'|'practiced'|'shortcut'|'idle'|'spam'

// Compare eight short moves and standing still. Estimate clearance against
// nearby, visible enemies and spores travelling in their current directions.
function dodge(w:World,delay:number){
  const p=w.player
  const nearby=[
    ...w.enemies.filter(e=>e.born<=w.tick&&dist(p,e)<290),
    ...w.shots.filter(s=>!s.friendly&&dist(p,s)<290)
  ]
  let best=Infinity,key=neutral()
  for(const x of [0,-1,1])for(const z of [0,-1,1]){
    const speed=246/Math.max(1,Math.hypot(x,z))
    let risk=0
    for(const part of [.33,.67,1]){
      const dt=delay*part/HZ
      const px=Math.min(944,Math.max(16,p.x+x*speed*dt))
      const pz=Math.min(584,Math.max(16,p.z+z*speed*dt))
      risk+=Math.hypot(px-480,pz-300)/500
      for(const e of nearby){
        const gap=Math.hypot(px-e.x-e.vx*dt,pz-e.z-e.vz*dt)-e.r
        risk+=Math.max(0,90-gap)/10+(gap<20?100:0)
      }
    }
    if(risk<best){best=risk;key={...neutral(),x,z}}
  }
  return key
}

export function learner(style:Style,ventChuteImmediately=false):Policy {
  if(style==='idle')return idle
  if(style==='spam')return spam
  const delay=style==='newcomer'?30:15
  const early=style==='shortcut'
  const known=new Set<string>()
  const deadlines=new Map<string,number>()
  function noticed(action:string,visible:boolean,tick:number){
    if(!visible){deadlines.delete(action);return false}
    if(!deadlines.has(action))deadlines.set(action,tick+(style==='newcomer'&&!known.has(action)?60:delay))
    if(tick<deadlines.get(action)!)return false
    known.add(action)
    return true
  }
  let steerAt=0,releaseAt=0,stopAt=0
  let walking=neutral(),crowded=false,formed=false
  return (w:World)=>{
    const {tick,player:p}=w
    if(w.opening)releaseAt=tick+1+delay
    if(tick<releaseAt){
      deadlines.clear();crowded=false;formed=false
      return {...neutral(),brace:true}
    }
    const live=w.enemies.filter(e=>e.born<=tick)
    const giant=early?undefined:live.find(e=>e.kind==='giant')
    const side=giant&&gripSide(w.wave,giant.grip)
    const misplaced=giant&&giant.grip>0&&!linedUp(w.wave,giant.grip,p)
    const chute=early?undefined:w.drops.find(d=>d.chute)
    const line=chute&&{x:Math.max(160,p.x),z:intercept(chute,Math.max(160,p.x))}
    const offLine=line&&dist(p,line)>30
    const air=w.drops.find(d=>d.kind==='air'&&(early||!d.chute))
    const repair=!early&&w.drops.find(d=>d.kind==='patch'&&p.hp<4||d.kind==='magnet'&&!p.armour)
    const target=repair&&p.air>58?repair:air
    const collect=noticed('collect',!!target,tick)
    const align=noticed('chute',!!line,tick)
    const shift=noticed('grip',!!misplaced,tick)
    const evade=!early&&noticed('dodge',live.length>0,tick)
    if(!live.length&&!line){crowded=false;formed=false}
    // Wait for a big crowd or a second set of entry lights. Once the
    // warning is visible, plan the pull even as auto-fire thins the crowd.
    if(live.length>=10||formed&&live.length<w.enemies.length)crowded=true
    if(live.length>0&&live.length===w.enemies.length)formed=true
    const spend=early||(!offLine&&!misplaced&&(chute||!air||p.air>76)&&
      (giant||crowded||w.wave<=2||ventChuteImmediately&&chute))
    if(noticed('vent',!!spend&&live.length>0&&ready(w),tick)){
      return {...neutral(),brace:true,vent:true}
    }
    if(tick>=steerAt){
      let goal:Point|undefined
      if(align&&offLine)goal=line
      else if(shift&&misplaced)goal={x:p.x,z:side==='top'?145:455}
      else if(target&&collect&&!line&&(!giant||side==='free'||linedUp(w.wave,giant.grip,target)))goal=target
      if(goal){
        walking=toward(p,goal)
        steerAt=tick+delay
        // Plan a short tap for a close mark. No intermediate corrections.
        stopAt=tick+6*Math.max(1,Math.round(dist(p,goal)/25))
      }else if(evade&&!line&&!misplaced&&(!spend||!ready(w))&&(!giant||!giant.grip)){
        walking=dodge(w,delay)
        stopAt=steerAt=tick+delay
      }
    }
    return tick<stopAt?walking:neutral()
  }
}

export function campaign(seed:number,policy:Policy){
  const run=new Run()
  run.reset(seed,0)
  const w=run.world
  const clears:number[]=[]
  const visited=[w.wave]
  let bosses=0,breaks=0,catches=0
  while(!w.over&&w.tick<30*60*HZ){
    run.input={...policy(w)}
    run.tick()
    for(const e of w.events){
      if(e.kind==='bossOut')bosses++
      if(e.kind==='break')breaks++
      if(e.kind==='catch')catches++
    }
    if(w.wave!==visited.at(-1))visited.push(w.wave)
    if(w.events.some(e=>e.kind==='repair'||e.kind==='won'))clears.push(w.time)
  }
  if(!w.over)throw Error('campaign stalled')
  return {run,clears,visited,bosses,breaks,catches}
}
