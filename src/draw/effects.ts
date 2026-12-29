import {drawEnemy} from './cast'
import {type World, type Point, clamp, CYCLE, suction} from '../rules/airlock'
import {text,names} from './hud'
type Pen=CanvasRenderingContext2D
type Spark=Point & {t:number,dx:number,dz:number,col:string,big:boolean}
type Label=Point & {t:number,msg:string,col:string}
type Flier=Point & {t:number,kind:string}
const white='#f1fdff',gold='#ffce34',coral='#ff545e',mint='#65fbaf',ice='#93e7ff'
const noise=(n:number)=>Math.sin(n*71.372+4)*.5+.5
const letters:Record<string,string>={reserve:'BOT RESERVE',patch:'+1 SEAL',air:'+34 O₂',scatter:'SCATTERGUN',magnet:'SHIELD',pierce:'RAILGUN',wasted:'LOST',break:'GRIP BROKEN'}
export class Effects{
  private sparks:Spark[]=[]
  private float:Label[]=[]
  private flyers:Flier[]=[]
  private chain=-100
  private giant=-100
  private slam=-100
  private hurt=-100
  private opened=-100
  private denied=-100
  private ripples:{x:number,z:number,t:number,col:string}[]=[]
  world?:World
  private hold=0
  get freeze(){return this.hold>0}
  frame(){if(this.hold>0)this.hold--}
  reset(w:World){
    this.world=w;this.sparks=[];this.float=[];this.flyers=[];this.ripples=[];this.hold=0
    this.chain=this.giant=this.slam=this.hurt=this.opened=this.denied=-100
  }
  private burst(w:World,p:Point,n:number,col:string,drift=0){
    for(let i=0;i<n;i++){
      const a=i*2.4+w.tick,r=1+6*noise(i*17+w.tick)
      this.sparks.push({x:p.x,z:p.z,t:w.tick,dx:Math.cos(a)*r+drift,dz:Math.sin(a)*r,col,big:i%4===0})
    }
  }
  tick(w:World,onImpact:(strength:number)=>void){
    if(this.world!==w)this.reset(w)
    const t=w.tick
    for(const e of w.events){
      const k=e.kind
      if(k==='open'){this.opened=t;onImpact(.0025)}
      if(k==='pull'){this.burst(w,{x:949,z:300},24,ice,-2);onImpact(.005)}
      if(k==='hurt'){this.hurt=t;onImpact(.008);this.burst(w,e,20,coral)}
      if(k==='hit')this.burst(w,e,4,white)
      if(k==='catch')this.burst(w,e,24,ice)
      if(k==='grip')this.burst(w,e,11,gold)
      if(k==='break'){this.burst(w,e,30,gold);onImpact(.005)}
      if(k==='bossOut'){
        const flying=this.flyers.at(-1)
        if(flying)flying.kind='boss'
        this.giant=t;onImpact(.014);this.hold=6;this.burst(w,e,75,gold,2)
      }
      if(k==='kill'){this.burst(w,e,14,mint);this.ripples.push({...e,t,col:mint})}
      if(k==='eject'){
        this.chain=t
        this.flyers.push({...e,t,kind:'alien'})
        this.burst(w,e,9,mint,4)
        if(e.value===6){onImpact(.004);this.hold=3}
      }
      if(k==='lock'){this.burst(w,{x:e.x,z:e.z+31},14,ice);this.ripples.push({x:e.x,z:e.z+25,t,col:ice})}
      if(k==='denied')this.denied=t
      if(k==='slam'){
        this.slam=t;onImpact(w.chain>=6?.009:.004)
        for(let i=0;i<7;i++)this.burst(w,{x:969,z:200+i*33},10,gold,-4)
      }
      if(letters[k]){
        if(k==='wasted'){this.flyers.push({...e,t,kind:'cargo'});continue}
        const shield=k==='air'&&w.events.some(hit=>hit.kind==='catch')
        const msg=k==='reserve'?'BOT  +'+e.value+' O₂':k==='air'?(shield?'SHIELD  ·  ':'')+'+'+e.value+' O₂':letters[k]
        this.float.push({x:clamp(e.x,80,870),z:clamp(e.z-38,90,550),t,col:k==='air'?ice:gold,msg})
        this.ripples.push({...e,t,col:white})
      }
    }
    this.sparks=this.sparks.filter(a=>t-a.t<25).slice(-380)
    this.float=this.float.filter(a=>t-a.t<56)
    this.flyers=this.flyers.filter(a=>t-a.t<27)
    this.ripples=this.ripples.filter(a=>t-a.t<18)
  }
  floor(c:Pen,w:World){
    if(!w.opening)return
    c.save()
    const time=CYCLE-w.opening
    const amp=Math.min(1,time/25,w.opening/12)
    const shade=c.createLinearGradient(340,0,975,0)
    shade.addColorStop(0,'rgba(61,159,235,0)');shade.addColorStop(1,'rgba(131,212,255,'+.38*amp+')')
    c.fillStyle=shade
    c.beginPath();c.moveTo(0,0);c.lineTo(960,191);c.lineTo(960,410);c.lineTo(0,600);c.fill()
    c.strokeStyle='#c6f2ff'
    // Quadratic paths gather paper and wire scraps into the mouth.
    for(let i=0;i<80;i++){
      const f=((time*(.013+.008*noise(i))+i*.731)%1)
      const x=f*1140-100
      const rise=(noise(i*37)-.5)*815
      const y=300+rise*(1.03-.93*f)
      if(y<4||y>596||x<0)continue
      const len=(20+110*noise(i*19))*amp*f+.5
      c.lineWidth=i%5===0?2.4:1.1;c.globalAlpha=amp*(.19+.59*noise(i*28))
      c.beginPath();c.moveTo(x,y);c.lineTo(Math.max(0,x-len),y+len*rise/1225);c.stroke()
      if(i%4===0){
        c.save();c.translate(x,y);c.rotate(time*.19+i*2);c.lineWidth=1.3;c.strokeStyle='#0a1c31'
        if(i%12===0){
          c.fillStyle='#f7ffff';c.beginPath();c.moveTo(-6,-8);c.lineTo(5,-4);c.lineTo(7,8);c.lineTo(-6,5);c.closePath();c.fill();c.stroke()
        }else{
          c.fillStyle='#99a8b6';c.fillRect(-2,-5,4,10);c.strokeRect(-2,-5,4,10);c.fillStyle='#eaf5ff';c.fillRect(-4,-5,8,3);c.strokeRect(-4,-5,8,3)
        }
        c.restore()
      }
    }
    c.restore()
  }
  front(c:Pen,w:World){
    c.save()
    const t=w.tick
    for(const s of this.flyers){
      const a=t-s.t
      const x=966+a*7,z=s.z+Math.sin(s.t)*a*1.3
      const r=(1-a/27)**2
      c.save();c.translate(x,z);c.rotate(a*.42);c.scale(r,r)
      c.fillStyle=s.kind==='alien'?mint:gold;c.strokeStyle='#0c2530';c.lineWidth=2.8
      if(s.kind==='boss'){
        drawEnemy(c,w,{kind:'giant',grip:0,x:0,z:0,vx:620,vz:0,beat:0,aim:0,born:0,hp:1,id:1,r:47,clock:110})
      }else if(s.kind==='alien'){
        c.beginPath();c.ellipse(0,0,17,13,0,0,7);c.fill();c.stroke()
        c.fillStyle='#071321';c.beginPath();c.ellipse(3,3,9,6,0,0,7);c.fill()
        c.fillRect(-6,-9,3,5);c.fillRect(8,-9,3,5)
        c.fillStyle=white;c.fillRect(-3,-2,3,4);c.fillRect(6,-2,3,4)
      }else{c.fillRect(-10,-8,22,16);c.strokeRect(-10,-8,22,16)}
      c.restore()
    }
    for(const s of this.sparks){
      const a=t-s.t,v=1-a/25,f=a*(1-a/54)
      const x=s.x+f*s.dx,z=s.z+f*s.dz
      c.globalAlpha=v;c.fillStyle=c.strokeStyle=s.col
      if(s.big)c.fillRect(x,z,v*5,v*5)
      else{c.beginPath();c.moveTo(x,z);c.lineTo(x-s.dx*v*2,z-s.dz*v*2);c.lineWidth=2*v+.45;c.stroke()}
    }
    for(const q of this.ripples){
      const a=t-q.t
      c.strokeStyle=q.col;c.lineWidth=3*(1-a/18);c.globalAlpha=1-a/18
      c.beginPath();c.ellipse(q.x,q.z,11+2*a,7+a,0,0,7);c.stroke()
    }
    for(const q of this.float){
      const a=t-q.t;c.globalAlpha=Math.min(1,(56-a)/14)
      text(c,q.msg,q.x,q.z-Math.sqrt(a)*5,21,q.col,'center',false,5)
    }
    c.globalAlpha=1
    if(w.opening&&!w.player.locked&&suction(w)){
      const {x,z}=w.player
      c.strokeStyle=coral;c.lineWidth=3
      c.beginPath();c.arc(x,z,39,-t*.08,4.75-t*.08);c.stroke()
    }
    if(t-this.giant<88){
      text(c,'GIANT EJECTED',735,295,45,gold,'center',false,9)
      text(c,'+5,000',735,338,28,white,'center',true,6)
    }else if(w.chain&&t-this.chain<100){
      c.save()
      c.translate(850,300);c.rotate(-.075)
      const pop=1+.27*Math.max(0,1-(t-this.chain)/10)
      c.scale(pop,pop);c.globalAlpha=Math.min(1,(100-t+this.chain)/18)
      text(c,'×'+w.chain,0,-12,64,w.chain>=6?gold:white,'center',false,10)
      text(c,'EJECTED',0,27,23,white,'center',false,6);c.restore()
    }
    if(t-this.denied<40&&(!w.opening)&&(w.cooldown||w.player.air<=18))text(c,w.cooldown?'RECHARGING':'NEED MORE OXYGEN',480,539,22,coral,'center',false,5)
    if(t-this.slam<6){
      c.fillStyle='#fff5d6';c.globalAlpha=(6-t+this.slam)*.055;c.fillRect(0,0,960,600)
    }
    c.restore()
  }
  edges(c:Pen,w:World,W:number,H:number){
    const hit=Math.max(0,1-(w.tick-this.hurt)/32)
    const alert=Math.max(0,1-(w.tick-this.opened)/26)
    if(hit<=0&&alert<=0&&w.player.air>20)return
    c.save()
    c.globalAlpha=Math.max(hit*.7,alert*.28,w.player.air>20?0:.19+.09*Math.sin(w.time*5))
    const g=c.createRadialGradient(W/2,H/2,H*.21,W/2,H/2,W*.62)
    g.addColorStop(0,'rgba(255,44,61,0)');g.addColorStop(1,'#ff243b')
    c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()
  }
}






