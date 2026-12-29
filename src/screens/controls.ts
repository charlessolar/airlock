import type { Input } from '../rules/airlock'

type Command='enter'|'pause'|'sound'
const commands=new Map<string,Command>([
  ['Enter','enter'],['NumpadEnter','enter'],['Escape','pause'],['KeyP','pause'],['KeyM','sound']
])
const gameplay=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight'])

export class Controls {
  touch=window.matchMedia('(pointer: coarse)').matches
  stick={x:0,y:0}
  private playing=false
  private keys=new Set<string>()
  private boots=new Set<number>()
  private steering:number|null=null
  private pending=false

  constructor(private command:(command:Command)=>void){}
  get active(){return this.playing}
  set active(value:boolean){
    this.playing=value
    if(!value)this.clear()
  }

  clear(){
    this.keys.clear()
    this.boots.clear()
    this.steering=null
    this.stick={x:0,y:0}
    this.pending=false
  }

  read():Input{
    const held=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b))
    const x=this.stick.x+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
    const z=this.stick.y+held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
    const scale=Math.max(1,Math.hypot(x,z))
    const brace=this.boots.size>0||!!held('ShiftLeft','ShiftRight')
    const vent=this.pending
    this.pending=false
    return {x:x/scale,z:z/scale,brace,vent}
  }

  geometry(width:number,height:number){
    const tall=height>=width
    const r=Math.min(64,width*.15,height*(tall?.085:.113))
    const y=height-(tall?height*.105:r+16)
    const edge=r+Math.min(width*(tall?.07:.045),tall?40:28)
    return {
      move:{x:edge,y,r},
      vent:{x:width-edge-(tall?1.62*r:0),y:y-(tall?.16:1.73)*r,r:.7*r},
      boot:{x:width-edge,y:y+.1*r,r:.8*r}
    }
  }

  private steer(e:PointerEvent){
    const {x,y,r}=this.geometry(window.innerWidth,window.innerHeight).move
    const dx=e.clientX-x,dy=e.clientY-y
    const distance=Math.hypot(dx,dy)
    const scale=Math.max(distance,r*.72)
    this.stick=distance<r*.12?{x:0,y:0}:{x:dx/scale,y:dy/scale}
  }

  install(){
    window.addEventListener('blur',()=>this.clear())
    document.addEventListener('visibilitychange',()=>this.clear())
    window.addEventListener('keydown',e=>{
      const code=e.code
      if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
      if((code==='Space'||code==='Enter'||code==='NumpadEnter')&&document.activeElement?.tagName==='BUTTON')return
      const command=commands.get(code)
      if(!command&&(!this.active||!gameplay.has(code)))return
      e.preventDefault()
      if(e.repeat||this.keys.has(code))return
      this.keys.add(code)
      if(command)this.command(command)
      if(code==='Space')this.pending=true
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))

    // Touch has implicit pointer capture. Each contact owns its original action until release.
    window.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch')return
      this.touch=true
      if(!this.active||!(e.target instanceof HTMLCanvasElement))return
      const {move,boot,vent}=this.geometry(window.innerWidth,window.innerHeight)
      const inside=({x,y,r}:typeof move)=>Math.hypot(e.clientX-x,e.clientY-y)<=r
      if(inside(boot))this.boots.add(e.pointerId)
      else if(inside(vent))this.pending=true
      else if(inside(move)&&this.steering===null){
        this.steering=e.pointerId
        this.steer(e)
      }else return
      e.preventDefault()
    })
    window.addEventListener('pointermove',e=>{
      if(e.pointerId===this.steering)this.steer(e)
    })
    const release=(e:PointerEvent)=>{
      this.boots.delete(e.pointerId)
      if(e.pointerId===this.steering){
        this.steering=null
        this.stick={x:0,y:0}
      }
    }
    window.addEventListener('pointerup',release)
    window.addEventListener('pointercancel',release)
    window.addEventListener('lostpointercapture',release)
  }
}

