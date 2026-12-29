import {test,expect} from 'vitest'
import {HZ,begin,step,neutral,ready,type World} from '../src/rules/airlock'
import {Run} from '../src/rules/run'
import {learner,campaign,type Style} from './learner'
import {idle,timed,perimeter,spam,hold,toward,type Policy} from './policies'

const long=import.meta.env.LONG_SIGNS==='1'
const seeds=Array.from({length:20},(_,i)=>(240410819+i*2654435761)>>>0)
const open={...neutral(),brace:true,vent:true}
const alive=(w:World)=>w.enemies.some(e=>e.born<=w.tick)
const tank=(w:World)=>w.drops.find(d=>d.kind==='air'&&!d.chute)
const style=(name:Style)=>()=>learner(name)

function mask(ignore:'chute'|'grip'):Policy{
  const decide=learner('practiced')
  return w=>w.wave<9?decide(w):decide(ignore==='chute'
    ?{...w,drops:w.drops.filter(d=>!d.chute)}
    :{...w,enemies:w.enemies.map(e=>e.kind==='giant'?{...e,grip:0}:e)})
}

function fixed(always:boolean):Policy{
  const decide=learner('practiced')
  return w=>{
    const input=decide(w)
    if(always&&ready(w)&&!w.rest)return open
    return !always&&input.vent?neutral():input
  }
}

const plans={
  practiced:style('practiced'),newcomer:style('newcomer'),noRepairs,patchOnly:()=>noRepairs(true),shortcut:style('shortcut'),
  idle:()=>idle,spam:()=>spam,clock:()=>timed,perimeter:()=>perimeter,
  always:()=>fixed(true),never:()=>fixed(false),noChute:()=>mask('chute'),noGrip:()=>mask('grip')
}

function observe(seed:number,policy:Policy){
  const thirds=[0,1,2].map(()=>({ticks:0,hits:0,catches:0,low:0,vents:0}))
  let mid:World|undefined,denied=0
  const {run}=campaign(seed,w=>{
    if(w.wave===7&&!mid)mid=structuredClone(w)
    const part=thirds[Math.floor((w.wave-1)/4)]
    if(!w.rest){
      part.ticks++
      if(w.player.air<=25&&ready(w)&&tank(w)&&alive(w))part.low++
    }
    for(const e of w.events){
      if(e.kind==='hurt')part.hits++
      if(e.kind==='catch')part.catches++
      if(e.kind==='open')part.vents++
      if(e.kind==='denied')denied++
    }
    return policy(w)
  })
  return {run,mid,thirds,denied}
}

test.runIf(long)('compare complete journeys, late information and exact tapes',()=>{
  const wins:Record<string,number>={}
  for(const [name,make] of Object.entries(plans)){
    const totals=[0,1,2].map(()=>({ticks:0,hits:0,catches:0,low:0,vents:0}))
    const ends:number[]=[],copies:number[]=[],midpoints:string[]=[]
    let close=0,denied=0,saved=0,failed=0
    for(const [i,seed] of seeds.entries()){
      const result=observe(seed,make())
      const {run,mid,thirds}=result,w=run.world
      ends.push(w.won?13:w.wave)
      denied+=result.denied
      if(mid&&(name==='noRepairs'||name==='patchOnly')&&!w.won){
        if(finish(structuredClone(mid)).won)saved++
        else failed++
      }
      if(mid)midpoints.push([mid.player.hp,Math.round(mid.player.air),+w.won].join('/'))
      if(w.won&&(w.player.hp===1||w.player.air<3))close++
      thirds.forEach((part,j)=>{
        for(const k of Object.keys(totals[j]) as (keyof typeof totals[number])[])totals[j][k]+=part[k]
      })
      if(w.won&&name==='practiced'){
        const check=new Run()
        check.replay(run.tape)
        expect(check.world).toEqual(w)
        check.replay({...run.tape,seed:seeds[(i+1)%seeds.length]})
        copies.push(check.world.won?13:check.world.over?check.world.wave:0)
      }
    }
    wins[name]=ends.filter(n=>n===13).length
    console.log(name,JSON.stringify({ends,totals,copies,midpoints,close,denied,saved,failed}))
    expect(copies.every(n=>n>0&&n<13)).toBe(true)
  }
  expect(readingPays(wins)).toBe(true)
  for(const name of ['shortcut','clock','perimeter','spam','noGrip','noChute']){
    expect(wins[name]).toBeLessThan(wins.practiced)
  }
},600000)

function noRepairs(patchOnly=false):Policy{
  const read=learner('newcomer')
  return w=>read({...w,drops:w.drops.filter(d=>(patchOnly||d.kind!=='patch')&&d.kind!=='magnet')})
}

function finish(source:World,read=learner('practiced')){
  while(!source.over&&source.tick<30*60*HZ)step(source,read(source))
  if(!source.over)throw Error('unfinished fork')
  return source
}

function fork(source:World,vent:boolean,pause=0){
  const w=structuredClone(source)
  hold(w,neutral(),pause)
  if(vent)hold(w,open,15)
  else{
    const goal=tank(w)!
    while(!w.over&&w.tick-source.tick-pause<90&&w.tanks===source.tanks)
      hold(w,toward(w.player,goal),15)
  }
  return finish(w)
}

function lowAir(seed:number,last:boolean){
  const w=begin(seed),read=learner('practiced')
  while(!w.over&&w.pack<(last?3:2)&&w.wave===1){
    if(last&&w.pack===1)step(w,read(w))
    else step(w,{...neutral(),brace:true,vent:ready(w)&&alive(w)&&w.tick>=75})
  }
  return w
}

test.runIf(long)('low oxygen after missing a tank, through rescue or death',()=>{
  let n=0,vent=0,walk=0,smart=0,changed=0,pause=0
  const cases:Record<string,string>={}
  for(const last of [false,true])for(const seed of seeds){
    const w=lowAir(seed,last)
    while(!w.over&&w.wave===1&&w.pack===(last?3:2)){
      if(ready(w)&&tank(w)&&w.player.air<=25&&alive(w)){
        const spend=w.player.hp<=2&&w.player.air>21
        const a=fork(w,true),b=fork(w,false),c=fork(w,spend,1)
        n++;vent+=+a.won;walk+=+b.won;smart+=+(spend?a:b).won
        if(a.won!==b.won){
          changed++
          cases[a.won?'vent':'tank']??=[seed,w.tick,w.player.hp,w.player.air.toFixed(1),a.cause,b.cause].join('/')
        }
        if((spend?a:b).won!==c.won)pause++
      }
      hold(w,neutral(),30)
    }
  }
  console.log({n,vent,walk,smart,changed,pause,cases})
  expect(n).toBeGreaterThanOrEqual(100)
  expect(smart).toBeGreaterThan(Math.max(vent,walk))
  expect(changed).toBeGreaterThan(pause)
  expect(Object.keys(cases).sort()).toEqual(['tank','vent'])
},600000)


test.runIf(long)('sample decisions over a complete successful campaign',()=>{
  const read=learner('practiced'),w=begin(seeds[0])
  let n=0,flips=0,last=0,longest=0,start=0,unstable=0
  while(!w.over){
    if(w.tick%(5*HZ)===0){
      n++
      const alternatives=[neutral(),{...neutral(),x:1},{...neutral(),x:-1},{...neutral(),z:1},{...neutral(),z:-1}]
      if(ready(w)&&!w.rest)alternatives.unshift(open)
      if(alternatives.some(key=>{
        const other=structuredClone(w)
        hold(other,key,HZ)
        return !finish(other).won
      })){
        if(finish(structuredClone(w)).won){
          flips++
          last=w.tick
        }else unstable++
      }
    }
    step(w,read(w))
    if(w.tick-last>longest){start=last;longest=w.tick-last}
  }
  console.log({n,flips,unstable,longest:longest/HZ,start:start/HZ})
  expect(w.won).toBe(true)
},600000)

function readingPays(wins:Record<string,number>){
  return wins.practiced>Math.max(wins.always,wins.never,wins.newcomer)
    &&wins.newcomer>wins.idle
}

test('a dull game and a hidden coin fail the same skill and choice comparison',()=>{
  for(const win of [()=>true,(seed:number)=>seed%2===0]){
    const outcomes=Object.fromEntries(Object.keys(plans).map(name=>[name,seeds.filter(win).length]))
    expect(readingPays(outcomes)).toBe(false)
  }
})

test('a winning tape fails on another seed before the recorded keys stop',()=>{
  const {run}=campaign(seeds[0],learner('practiced'))
  expect(run.world.won).toBe(true)
  const replay=new Run()
  replay.replay({...run.tape,seed:seeds[1]})
  expect(replay.world.over).toBe(true)
  expect(replay.world.won).toBe(false)
  expect(replay.world.tick).toBeLessThan(run.tape.steps)
})

