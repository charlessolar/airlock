import {expect,test} from 'vitest'
import {Run} from '../src/rules/run'
import {waves} from '../src/data/waves'
import {campaign,learner} from './learner'

test('continuous rescue and exact replay from wave one',()=>{
  const {run,clears,visited,bosses,breaks,catches}=campaign(240410819,learner('practiced'))
  expect(bosses).toBe(4)
  expect(breaks).toBe(6)
  expect(catches).toBeGreaterThan(0)
  expect(run.tape.level).toBe(0)
  expect(visited).toEqual(waves.map((_,i)=>i+1))
  expect(run.tape.inputs.every(([,key])=>[key.x,key.z].every(n=>[-1,0,1].includes(n)))).toBe(true)
  expect(run.world.won).toBe(true)
  expect(clears).toHaveLength(waves.length)
  const replay=new Run()
  replay.replay(run.tape)
  expect(replay.signature()).toBe(run.signature())
  expect(replay.world).toEqual(run.world)
})

test('delayed first play against stationary controls on the same layouts',()=>{
  const seeds=[240410819,2894846580,1254315045]
  const attempts=seeds.map(seed=>campaign(seed,learner('newcomer')))
  for(const {run} of attempts){
    expect(run.tape.inputs.find(([,i])=>i.x||i.z)?.[0]).toBe(60)
    expect(run.tape.inputs.find(([,i])=>i.vent)?.[0]).toBeGreaterThanOrEqual(108)
  }
  expect(attempts.filter(a=>a.run.world.won).length).toBeGreaterThanOrEqual(2)
  for(const style of ['idle','spam'] as const)
    expect(seeds.some(seed=>campaign(seed,learner(style)).run.world.won)).toBe(false)
})

const samples=Number(import.meta.env.CAMPAIGN_SEEDS)
const immediate=import.meta.env.CAMPAIGN_IMMEDIATE==='1'
test.runIf(samples>0)('matched campaign trials',async()=>{
  for(const style of ['newcomer','practiced','shortcut','idle','spam'] as const){
    const results=Array.from({length:samples},(_,i)=>campaign((240410819+i*2654435761)>>>0,learner(style,immediate)))
    const wins=results.filter(r=>r.run.world.won)
    const loss=results.find(r=>!r.run.world.won)?.run.world
    const mean=(fn:(r:Run)=>number)=>wins.length?(wins.reduce((s,r)=>s+fn(r.run),0)/wins.length).toFixed(1):'-'
    console.log(style,{
      samples,immediate,cleared:waves.map((_,i)=>results.filter(r=>r.clears.length>i).length),
      firstMinuteLosses:results.filter(r=>!r.run.world.won&&r.run.world.time<=60).length,
      oxygenDeaths:results.filter(r=>r.run.world.cause==='Out of oxygen').length,
      firstLoss:loss&&[loss.seed,loss.wave,loss.pack,loss.time,loss.cause],
      seconds:mean(r=>r.world.time),hp:mean(r=>r.world.player.hp),air:mean(r=>r.world.player.air),
      vents:mean(r=>r.world.ventCount),tanks:mean(r=>r.world.tanks)
    })
    if(!immediate&&(style==='practiced'||style==='newcomer')&&wins.length){
      const {run,clears,catches}=wins[0]
      console.log(run.tape.seed,run.signature(),run.tape.steps,catches,clears)
      const check=new Run()
      check.replay(run.tape)
      expect(check.signature()).toBe(run.signature())
      const fs='node:fs/promises'
      const {mkdir,writeFile}=await import(fs)
      await mkdir('.work',{recursive:true})
      await writeFile(style==='practiced'?'.work/practiced.json':'.work/complete.json',JSON.stringify({...run.tape,signature:run.signature()}))
    }
  }
},600000)
