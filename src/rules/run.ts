import { begin, neutral, step, type Input } from './airlock'

export type Tape={seed:number,level:number,inputs:[number,Input][],steps:number}
export class Run{
  world=begin()
  input=neutral()
  tape:Tape={seed:1,level:0,steps:0,inputs:[]}
  private recording?:Tape
  private cursor=0
  get watching(){return !!this.recording}
  reset(seed:number,level=0){
    this.input=neutral()
    this.world=begin(seed,level)
    this.tape={seed,level,inputs:[],steps:0}
    this.recording=undefined
    this.cursor=0
  }
  tick(){
    if(this.world.over)return
    const next=this.recording?.inputs[this.cursor]
    if(next?.[0]===this.world.tick){this.input={...next[1]};this.cursor++}
    const old=this.tape.inputs.at(-1)?.[1],i=this.input
    if(!old||old.x!==i.x||old.z!==i.z||old.brace!==i.brace||old.vent!==i.vent)
      this.tape.inputs.push([this.world.tick,{...i}])
    step(this.world,i)
    this.tape.steps=this.world.tick
    i.vent=false
  }
  watch(t:Tape){
    this.reset(t.seed,t.level)
    this.recording=t
  }
  replay(t:Tape,until=t.steps){
    this.watch(t)
    while(this.world.tick<until&&!this.world.over)this.tick()
    this.recording=undefined
  }
  signature(){
    let n=2166136261
    for(const ch of JSON.stringify(this.world))n=Math.imul(n^ch.charCodeAt(0),16777619)
    return (n>>>0).toString(16).padStart(8,'0')
  }
}
