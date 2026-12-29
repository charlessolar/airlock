import {expect,it} from 'vitest'
import {flow} from '../src/rules/flow'

const body = (x:number,z:number) => ({x,z,vx:0,vz:0})
function advance(b:ReturnType<typeof body>,role:Parameters<typeof flow>[1],t:number,v:number){
  flow(b,role,t,v)
  b.x+=b.vx/60
  b.z+=b.vz/60
}

it.each([1,2,3])('routes the deck through the opening in variant %i',v=>{
  let latest=0
  for(const role of ['alien','spore','drop'] as const)
    for(const x of [0,240,480,720,920,944,959])
      for(const z of [0,120,188,236,300,364,412,480,600]){
        const b={x,z,vx:155,vz:-155}
        let t=0
        while(b.x<960 && t<126){
          const previous=b.x
          advance(b,role,t++,v)
          if(b.x>932 && b.x>previous) expect(Math.abs(b.z-300)).toBeLessThan(64)
        }
        expect(b.x).toBeGreaterThanOrEqual(960)
        latest=Math.max(latest,t)
      }
  const p=body(384,300)
  let t=0
  while(p.x<960 && t<126) advance(p,'pilot',t++,v)
  console.log({v,latest,pilotExit:t})
  expect(t).toBeGreaterThanOrEqual(72)
  expect(t).toBeLessThanOrEqual(96)
})

// Equal low reserve after the pull. A tank only helps if the pilot stays inside.
function ride(v:number,x:number,gap:number,braceAt:number){
  const p=body(x,300), tank=body(x+gap,300)
  let caught=false
  for(let t=0;t<126;t++){
    if(t<braceAt) advance(p,'pilot',t,v)
    if(p.x>=960) return 'lost'
    if(tank.x<960) advance(tank,'drop',t,v)
    if(tank.x<=960 && Math.abs(tank.x-p.x)<40) caught=true
  }
  return caught?'supplied':'safe'
}

it.each([1,2,3])('compares three brace policies on 24 matched pulls in variant %i',v=>{
  const totals=Array.from({length:3},()=>({lost:0,supplied:0,safe:0}))
  for(const x of [320,380,440,500,780,820]){
    for(const gap of [-220,-120,75,105]){
      const policies=[0,46,gap>0 && x<750 ? 46 : 0]
      policies.forEach((tick,i)=>totals[i][ride(v,x,gap,tick)]++)
    }
  }
  console.log({v,totals})
  expect(totals[0].lost).toBe(0)
  expect(totals[1].lost).toBeGreaterThan(0)
  if(v===3){
    expect(totals[2].lost).toBe(0)
    expect(totals[2].supplied).toBeGreaterThan(totals[0].supplied)
    expect(totals[2].supplied).toBeGreaterThan(totals[1].supplied)
  }
})

it('allows a last-tick lock and rejects a lock after crossing',()=>{
  expect(ride(3,384,-120,81)).toBe('supplied')
  expect(ride(3,384,-120,82)).toBe('lost')
})

it('keeps steering clear of the jambs including a start against the wall',()=>{
  for(const x of [384,880,944])
    for(const z of [16,188,236,300,364,412,584])
      for(const steer of [-3,3]){
        const p=body(x,z)
        for(let t=0;t<126 && p.x<960;t++){
          const before=p.x
          flow(p,'pilot',t)
          p.vx+=3
          p.vz+=steer
          p.x+=p.vx/60
          p.z+=p.vz/60
          if(p.x>932 && p.x>before) expect(Math.abs(p.z-300)).toBeLessThan(72)
        }
        expect(p.x).toBeGreaterThanOrEqual(960)
      }
})
