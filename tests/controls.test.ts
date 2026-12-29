import { afterEach,expect,it,vi } from 'vitest'
import { Controls } from '../src/screens/controls'

class Canvas {}
const idle={x:0,z:0,brace:false,vent:false}
afterEach(()=>{vi.unstubAllGlobals()})

function setup(coarse=false){
  const win=Object.assign(new EventTarget(),{
    innerWidth:390,innerHeight:844,matchMedia:()=>({matches:coarse})
  })
  const doc=Object.assign(new EventTarget(),{activeElement:{tagName:'BODY'}})
  vi.stubGlobal('window',win)
  vi.stubGlobal('document',doc)
  vi.stubGlobal('HTMLCanvasElement',Canvas)
  const command=vi.fn()
  const c=new Controls(command)
  c.install()
  c.active=true
  function key(code:string,type='keydown',extra={}){
    const event=Object.assign(new Event(type,{cancelable:true}),{code,...extra})
    win.dispatchEvent(event)
    return event.defaultPrevented
  }
  function pointer(pointerId:number,{x,y}:{x:number,y:number},type='pointerdown',target:object=new Canvas(),pointerType='touch'){
    const event=Object.assign(new Event(type,{cancelable:true}),{pointerId,clientX:x,clientY:y,pointerType})
    Object.defineProperty(event,'target',{value:target})
    win.dispatchEvent(event)
    return event.defaultPrevented
  }
  return {win,doc,c,command,key,pointer,...c.geometry(win.innerWidth,win.innerHeight)}
}

it('combines aliases and opposite keys without diagonal speed gain',()=>{
  const {key,c}=setup()
  key('ArrowUp');key('KeyW');key('KeyD');key('ShiftLeft');key('ShiftRight')
  key('KeyW','keyup');key('ShiftLeft','keyup')
  const i=c.read()
  expect(i.x).toBeCloseTo(Math.SQRT1_2)
  expect(i.z).toBeCloseTo(-Math.SQRT1_2)
  expect(i.brace).toBe(true)
  key('KeyA');key('KeyS');key('ShiftRight','keyup')
  expect(c.read()).toEqual(idle)
})

it('latches a short tap until one tick, ignores repeats and allows a new press',()=>{
  const {key,c}=setup()
  key('Space');key('Space','keyup')
  expect(c.read().vent).toBe(true)
  expect(c.read().vent).toBe(false)
  key('Space')
  expect(c.read().vent).toBe(true)
  key('Space','keydown',{repeat:true})
  key('Space')
  expect(c.read().vent).toBe(false)
})

it('keeps menu actions separate from gameplay, keyboard shortcuts and focused buttons',()=>{
  const {doc,key,c,command}=setup()
  c.active=false
  expect(key('Space')).toBe(false)
  expect(key('KeyW')).toBe(false)
  key('Enter');key('Enter','keydown',{repeat:true});key('Enter','keyup')
  key('KeyP');key('Escape');key('KeyM')
  c.active=true
  doc.activeElement.tagName='BUTTON'
  expect(key('Space')).toBe(false)
  expect(key('Enter')).toBe(false)
  expect(key('KeyS','keydown',{ctrlKey:true})).toBe(false)
  expect(command.mock.calls).toEqual([['enter'],['pause'],['pause'],['sound']])
  expect(c.read()).toEqual(idle)
})

it('tracks the steering finger independently through vent, boot and lost capture',()=>{
  const {pointer,c,move,boot,vent}=setup()
  expect(c.touch).toBe(false)
  expect(pointer(0,move)).toBe(true)
  expect(c.touch).toBe(true)
  expect(c.read()).toEqual(idle)
  pointer(0,{x:move.x+90,y:move.y+90},'pointermove')
  pointer(1,boot);pointer(2,vent);pointer(2,vent,'pointerup')
  expect(pointer(3,move)).toBe(false)
  const i=c.read()
  expect(i.vent&&i.brace).toBe(true)
  expect(i.x).toBeCloseTo(Math.SQRT1_2)
  expect(i.z).toBeCloseTo(i.x)
  pointer(1,boot,'pointercancel')
  expect(c.read()).toEqual({...i,brace:false,vent:false})
  pointer(0,move,'lostpointercapture')
  expect(c.read()).toEqual(idle)
})

it('rejects stray contacts, mouse clicks, inactive taps and non-canvas targets',()=>{
  const {c,pointer,boot,vent}=setup(true)
  expect(c.touch).toBe(true)
  expect(pointer(1,{x:5,y:5})).toBe(false)
  expect(pointer(2,boot,'pointerdown',{})).toBe(false)
  expect(pointer(3,vent,'pointerdown',new Canvas(),'mouse')).toBe(false)
  expect(c.read()).toEqual(idle)
  c.active=false
  expect(pointer(4,vent)).toBe(false)
  c.active=true
  expect(c.read()).toEqual(idle)
})

it.each(['blur','visibilitychange','pause','clear'])('clears all pending and held actions on %s',reason=>{
  const {win,doc,c,key,pointer,move,boot}=setup()
  pointer(1,{x:move.x+30,y:move.y});pointer(2,boot);key('KeyW');key('Space')
  if(reason==='blur')win.dispatchEvent(new Event(reason))
  if(reason==='visibilitychange')doc.dispatchEvent(new Event(reason))
  if(reason==='pause'){c.active=false;c.active=true}
  if(reason==='clear')c.clear()
  pointer(1,boot,'pointermove')
  expect(c.read()).toEqual(idle)
})

it.each([[320,568],[768,1024],[844,390],[568,320]])('keeps separate targets within %i by %i',(w,h)=>{
  const {c}=setup()
  const pads=Object.values(c.geometry(w,h))
  for(const p of pads){
    expect(Math.min(p.x,w-p.x,p.y,h-p.y)).toBeGreaterThanOrEqual(p.r)
    if(w<h)expect(p.y-p.r).toBeGreaterThanOrEqual(.79*h)
    for(const q of pads)if(p!==q)expect(Math.hypot(p.x-q.x,p.y-q.y)).toBeGreaterThan(p.r+q.r)
  }
})
