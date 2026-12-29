import {expect,it} from 'vitest'
import {Run} from '../src/rules/run'
function launch(lockAt:number){
  const r=new Run()
  r.reset(240410819,91)
  r.input.vent=true
  for(let i=0;i<500&&!r.world.over;i++){
    r.input.brace=i>=lockAt
    r.tick()
  }
  return r
}
it('a late boot lock saves the crew while the wave goes out',()=>{
  const early=launch(0), late=launch(60)
  expect(early.world.won).toBe(true)
  expect(late.world.won).toBe(true)
  expect(late.world.ejected).toBeGreaterThan(6)
  expect(late.world.player.x).toBeGreaterThan(early.world.player.x)
})
it('loose boots let you follow the aliens out',()=>{
  const r=launch(500)
  expect(r.world.cause).toMatch(/Swept/)
  expect(r.world.won).toBe(false)
})
it('a new run forgets the last pressure pulse, and a replay repeats it',()=>{
  const r=launch(60), tape=r.tape, hash=r.signature()
  r.reset(7)
  expect(r.world.opening).toBe(0)
  expect(r.world.player.locked).toBe(false)
  r.replay(tape)
  expect(r.signature()).toBe(hash)
})
