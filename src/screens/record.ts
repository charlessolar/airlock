import type {Tape} from '../rules/run'

const key='airlock-last'
export type Flight=Tape&{signature:string,version:number}
export function lastRun():Flight|undefined{
  try{
    const t=JSON.parse(localStorage.getItem(key)||'null')
    if(t?.version===1&&typeof t.signature==='string'&&t.level===0&&Number.isSafeInteger(t.seed)&&t.steps>0&&t.steps<720000&&Array.isArray(t.inputs)&&
      t.inputs.every(([i,p]:Tape['inputs'][0])=>Number.isSafeInteger(i)&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&typeof p.brace==='boolean'&&typeof p.vent==='boolean'))return t
  }catch{/* Forget broken or unavailable local data. */}
}
export function storeLast(t:Flight){
  try{localStorage.setItem(key,JSON.stringify(t))}catch{/* Replay remains in memory for this session. */}
}

