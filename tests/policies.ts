import {begin, step, neutral, ready, COST, CYCLE, HZ, type Input, type World, type Point} from '../src/rules/airlock'

export type Policy = (w:World)=>Input
export const idle:Policy=()=>neutral()
export function toward(p:Point,goal:Point){
  const x=goal.x-p.x,z=goal.z-p.z
  const axis=(delta:number)=>Math.abs(delta)>Math.max(Math.abs(x),Math.abs(z))*.41?Math.sign(delta):0
  return {...neutral(),x:axis(x),z:axis(z)}
}
export const perimeter:Policy=w=>{
  const {x,z}=w.player
  if(z<=30&&x<930)return {...neutral(),x:1}
  if(x>=930&&z<570)return {...neutral(),z:1}
  if(z>=570&&x>30)return {...neutral(),x:-1}
  return {...neutral(),z:-1}
}
export const timed:Policy=w=>({...neutral(),brace:true,vent:w.tick>=75&&(w.tick-75)%375===0})
export const spam:Policy=w=>({...neutral(),brace:true,vent:ready(w)})
export const camp:Policy=w=>({...neutral(),brace:true,vent:ready(w)&&w.enemies.filter(e=>e.born<=w.tick).length>=7})

export function pilot(timing:'adaptive'|'always'|'never'|'early'='adaptive',collect=true):Policy{
  return w=>{
    const p=w.player
    if(w.opening)return {...neutral(),brace:true}
    const tank=collect?w.drops.find(d=>d.kind==='air'):undefined
    const live=w.enemies.filter(e=>e.born<=w.tick)
    const vent=ready(w)&&(timing==='always'||timing==='early'&&live.length>0||
      timing==='adaptive'&&live.length>0&&(!tank||p.air>42||(p.air>COST+(CYCLE+1)/HZ&&p.hp<=2)))
    if(vent)return {...neutral(),vent,brace:true}
    if(tank)return toward(p,tank)
    return neutral()
  }
}

// Hold a direction between observations, tap once per decision.
export function hold(w:World,key:Input,ticks:number,tape?:Input[]){
  const held={...key,vent:false}
  for(let t=0;t<ticks&&!w.over;t++){
    const input=t===0?key:held
    tape?.push(input)
    step(w,input)
  }
}
export function play(policy:Policy,w=begin(1,1),interval=15,tape?:Input[]){
  while(!w.over&&w.tick<60*120) hold(w,policy(w),interval,tape)
  if(!w.over)throw Error('first wave stalled')
  return w
}


