import {test,expect} from 'vitest'
import {begin,neutral,ready,step,type Input,type World} from '../src/rules/airlock'
import {idle,perimeter,spam,camp,timed,play,pilot,hold,toward} from './policies'

const seeds=Array.from({length:40},(_,i)=>(240410819+i*2654435761)>>>0)
const good=pilot()
const wins=(runs:World[])=>runs.filter(w=>w.won).length
const count=(runs:World[],fn:(w:World)=>boolean)=>runs.filter(fn).length

test('compare three packs with the same layouts and different vent rules',()=>{
  const totals:Record<string,number>={}
  const group={
    idle, perimeter, spam, camp, timed, good,
    always:pilot('always'), never:pilot('never'), early:pilot('early'),
    first:pilot('early',false), second:pilot('early')
  }
  for(const [name,policy] of Object.entries(group)){
    const runs=seeds.map(seed=>play(policy,begin(seed,1),['first','second'].includes(name)?45:15))
    totals[name]=wins(runs)
    console.log(name,{
      wins:wins(runs),clean:count(runs,w=>w.won&&w.player.hp===4),
      airLoss:count(runs,w=>w.cause==='Out of oxygen'),
      close:count(runs,w=>w.won&&(w.player.hp===1||w.player.air<3)),
      last:count(runs,w=>w.pack===3)
    })
    expect(runs.every(w=>w.over)).toBe(true)
  }
  expect(totals.good).toBeGreaterThan(Math.max(totals.always,totals.never,totals.perimeter,totals.first))
  expect(totals.first).toBeGreaterThan(totals.idle)
  expect(totals.second).toBeGreaterThan(totals.first)
},30000)

test('replay the identical keys on the next layout',()=>{
  let copied=0,won=0
  for(const [index,seed] of seeds.entries()){
    const tape:Input[]=[]
    const original=play(good,begin(seed,1),15,tape)
    if(!original.won)continue
    won++
    const replay=begin(seed,1),other=begin(seeds[(index+1)%seeds.length],1)
    for(const key of tape){step(replay,key);step(other,key)}
    expect(replay).toEqual(original)
    if(play(idle,other).won)copied++
  }
  console.log({won,copied})
  expect(won).toBeGreaterThan(copied)
})

const open={...neutral(),vent:true,brace:true}

// Reach low oxygen through ordinary keys. Lose the first tank or collect it
// and spend twice. Wait in place to vary how urgent the next crossing is.
function approach(seed:number,pack:number){
  const w=begin(seed,1)
  const first=pilot('early'),later=pilot('early',false)
  while(!w.over&&w.pack<pack){
    const key=pack===2?(w.ventCount===0&&w.tick>=75?open:{...neutral(),brace:true}):
      (w.pack===1?first:later)(w)
    hold(w,key,15)
  }
  return w
}

function finishTrip(source:World,retreat:boolean,delay=0){
  const w=structuredClone(source)
  hold(w,neutral(),delay)
  if(retreat)hold(w,open,15)
  else{
    // Commit to this tank until contact or a second and a half.
    const tank=w.drops.find(d=>d.kind==='air')!
    while(!w.over&&w.tick-source.tick-delay<90&&w.tanks===source.tanks)
      hold(w,toward(w.player,tank),15)
  }
  return play(good,w)
}

test('both retreat and a last stop can save a low-air run',()=>{
  let choices=0,ventOnly=0,waitOnly=0,pause=0,read=0,homeWins=0,extraWins=0
  let randomChoice=0,coinState=117
  let mistakes=0,recovered=0,suffocations=0
  const examples:Record<string,string>={}
  for(const pack of [2,3])for(const seed of seeds){
    const w=approach(seed,pack)
    if(pack===2&&w.wasted&&!w.tanks){
      mistakes++
      if(play(good,structuredClone(w)).won)recovered++
    }
    while(!w.over&&w.pack===pack){
      if(ready(w)&&w.player.air<=25&&w.drops.some(d=>d.kind==='air')){
        const home=finishTrip(w,true),extra=finishTrip(w,false)
        const retreat=good(w).vent
        const choice=retreat?home:extra
        choices++
        // A coin picks between the actual endings independently of play.
        coinState=(Math.imul(coinState,1664525)+1013904223)>>>0
        if((coinState>=2**31?home:extra).won)randomChoice++
        if(home.won)homeWins++
        if(extra.won)extraWins++
        if(choice.won)read++
        if(home.cause==='Out of oxygen')suffocations++
        if(choice.won!==finishTrip(w,retreat,1).won)pause++
        if(home.won!==extra.won){
          if(home.won)ventOnly++
          else waitOnly++
          const describe=(end:World)=>[end.player.hp,end.player.air.toFixed(1),end.cause||'won'].join('/')
          examples[home.won?'home':'extra']??=[
            seed,'@',w.tick,'HP',w.player.hp,'air',w.player.air.toFixed(2),
            'home',describe(home),'extra',describe(extra)
          ].join(' ')
        }
      }
      hold(w,neutral(),15)
    }
  }
  console.log({choices,randomChoice,read,homeWins,extraWins,ventOnly,waitOnly,pause,mistakes,recovered,suffocations,examples})
  expect(choices).toBeGreaterThanOrEqual(100)
  expect(ventOnly).toBeGreaterThan(0)
  expect(waitOnly).toBeGreaterThan(0)
  expect(ventOnly+waitOnly).toBeGreaterThan(pause)
  expect(read).toBeGreaterThan(Math.max(homeWins,extraWins))
  expect(recovered).toBeGreaterThan(0)
  expect(suffocations).toBeGreaterThan(0)
},30000)

test('measure whether the middle leaves room for recovery',()=>{
  const rule=pilot('always')
  const results=seeds.map(seed=>{
    const tape:Input[]=[]
    const end=play(rule,begin(seed,1),30,tape)
    const mid=begin(seed,1)
    for(const key of tape.slice(0,Math.floor(end.tick/2)))step(mid,key)
    return {end,mid,tape}
  })
  const thirds=[0,1,2].map(()=>({damage:0,vents:0,tanks:0,spits:0,oxygenDeaths:0}))
  for(const {end,tape} of results){
    const replay=begin(end.seed,1)
    for(const [i,key] of tape.entries()){
      const part=thirds[Math.floor(i*3/tape.length)]
      const hp=replay.player.hp,tanks=replay.tanks,vents=replay.ventCount
      step(replay,key)
      part.damage+=hp-replay.player.hp
      part.tanks+=replay.tanks-tanks
      part.vents+=replay.ventCount-vents
      part.spits+=replay.events.filter(e=>e.kind==='spit').length
      if(replay.cause==='Out of oxygen')part.oxygenDeaths++
    }
    expect(replay.won).toBe(end.won)
  }
  console.log(thirds)
  const counts=(us:typeof results)=>[us.length,wins(us.map(r=>r.end))]
  console.log({all:counts(results),lowAir:counts(results.filter(r=>r.mid.player.air<=25)),
    highAir:counts(results.filter(r=>r.mid.player.air>25)),
    injured:counts(results.filter(r=>r.mid.player.hp<4)),
    closeWin:wins(results.filter(r=>r.end.player.hp===1||r.end.player.air<3).map(r=>r.end)),
    last:counts(results.filter(r=>r.end.pack===3))})
})

test('measure stretches where changing one second of input fails to reverse the ending',()=>{
  const alternatives=[neutral(),{...neutral(),x:-1},{...neutral(),x:1},{...neutral(),z:-1},{...neutral(),z:1},open]
  let gap=0,start=0,longestSeed=0,flips=0,total=0
  for(const seed of seeds.slice(0,4)){
    const w=begin(seed,1)
    const result=play(good,begin(seed,1)).won
    let last=0
    while(!w.over){
      total++
      const changed=alternatives.some(key=>{
        if(key.vent&&!ready(w))return false
        const other=structuredClone(w)
        hold(other,key,60)
        return play(good,other).won!==result
      })
      if(changed){flips++;last=w.tick}
      hold(w,good(w),15)
      if(w.tick-last>gap){gap=w.tick-last;start=last;longestSeed=seed}
    }
  }
  console.log({longestSeed,start,gap:gap/60,flips,total})
},60000)

test('escape each corner on foot under live fire and finish on one unbroken path',()=>{
  for(const x of [-1,1])for(const z of [-1,1]){
    let escaped=0,clean=0
    for(const seed of seeds){
      const w=begin(seed,1)
      hold(w,{...neutral(),x,z},210)
      if(w.over||w.player.x!==(x<0?16:944)||w.player.z!==(z<0?16:584))continue
      if(!w.shots.some(s=>!s.friendly))continue
      hold(w,{...neutral(),x:-x,z:-z},60)
      if(w.over||Math.abs(w.player.x-480)>300||Math.abs(w.player.z-300)>120)continue
      play(good,w)
      if(w.won)escaped++
      if(w.won&&w.player.hp===4)clean++
    }
    console.log({x,z,escaped,clean})
    expect(clean).toBeGreaterThan(0)
  }
})
