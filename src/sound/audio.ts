import {PULL,HZ,type World,type Cue} from '../rules/airlock'
import {Rack,hz} from './rack'
import {Score,type Page} from './score'

class AudioEngine {
  private raw?:AudioContext
  private rack?:Rack
  private muted=false
  private page?:Page
  private ended=false
  private wind=false
  private score=new Score()
  private last=new Map<string,number>()

  unlock(){
    try{
      if(!this.raw)this.raw=new AudioContext({latencyHint:'interactive'})
      if(!this.rack)this.rack=new Rack(this.raw)
      if(this.raw.state==='suspended')void this.raw.resume().catch(()=>{})
    }catch{ /* Keep visual feedback available on devices without Web Audio. */ }
  }
  mute(muted:boolean){
    if(this.muted===muted)return
    this.muted=muted
    if(muted)this.reset()
  }
  reset(){
    this.rack?.cut()
    this.score.reset()
    this.last.clear()
    this.wind=this.ended=false
    this.page=undefined
  }
  update(page:Page,w:World){
    if(this.muted||this.raw?.state!=='running'||!this.rack)return
    const r=this.rack,now=r.context.immediate()
    if(this.page!==page){
      if(page==='pause'||page==='title'||this.page==='title'||this.page==='result')this.reset()
      this.page=page
    }
    if(page==='play'&&!this.wind&&w.opening>0&&w.opening<=PULL&&!w.over){
      this.suction(r,now+.003,w.opening/HZ)
    }
    this.score.update(r,page,w,now)
  }
  private suction(r:Rack,t:number,d:number){
    this.wind=true
    if(d<.1)return
    r.play('wind',t,'noise',310, d,.47,1050,d*.13,.32,d*.77)
    r.play('wind',t,'noise',2350,d,.12,440,d*.05,-.24,d*.7)
    r.play('wind',t,'reed',58,d,.084,153,d*.74,.18,d*.19)
  }
  cues(events:Cue[],w:World){
    if(this.muted||this.raw?.state!=='running'||!this.rack||this.ended)return
    const r=this.rack,t=r.context.immediate()+.003
    for(const {kind:k,x,value} of events){
      const pan=Math.max(-.62,Math.min(.62,(x-480)/800))
      if(k!=='eject'&&t<(this.last.get(k)??0))continue
      this.last.set(k,t+(k==='spit'||k==='denied' ? .13 : .038))
      switch(k){
        case 'lock':
        case 'grip':
          for(const i of [0,1]){
            const at=t+i*.052
            r.play('fx',at,'noise',3800,.054,.26,1300)
            r.play('fx',at,'brass',k==='lock'?260:160,.134,.165,86)
            r.play('fx',at,'sine',1380-i*320,.1,.063)
          }
          break
        case 'release':
          r.play('fx',t,'noise',930,.128,.16,4300)
          r.play('fx',t,'triangle',172,.08,.102,369)
          break
        case 'denied':
          r.play('fx',t,'brass',183,.19,.14,149,.004,0,.046)
          break
        case 'open':
          for(const i of [0,1]){
            const at=t+i*.176
            r.play('priority',at,'noise',2250,.17,.32,370)
            r.play('priority',at,'reed',164,.2,.22,59)
            r.play('priority',at,'brass',440+i*96,.173,.125,620+i*96,.015,0,.083)
          }
          break
        case 'pull':
          r.play('fx',t,'noise',4200,.63,.43,480,.023)
          r.play('fx',t,'sine',210,.45,.23,43)
          this.suction(r,t,PULL/HZ)
          break
        case 'slam':
          r.cut('wind')
          this.wind=false
          r.play('priority',t,'noise',4800,.25,.57,540)
          r.play('priority',t,'brass',189,.23,.32,71)
          r.play('priority',t+.018,'sine',89,.91,.37,32,.009)
          for(const [i,f] of [283,487,873,1337].entries()){
            r.play('priority',t,'sine',f,.92-i*.119,.11/(1+i*.47),f*.986,.002,.24)
          }
          r.play('priority',t+.116,'noise',1610,.22,.29,370)
          r.play('priority',t+.128,'reed',117,.32,.14,79)
          break
        case 'eject':{
          const f=hz(62+Math.min(38,13*Math.log2(1+value/4)))
          r.play('chain',t,'triangle',f,.168,.17,f,.003,.46,.034)
          if(value<5)r.play('chain',t,'sine',f*2.02,.121,.048,f*2,.003,.46,.014)
          break
        }
        case 'shoot':{
          const heavy=w.player.weapon==='scatter'
          r.play('fx',t,'noise',heavy?1700:3160,.082,heavy ? .24 : .151,650,.002,pan)
          r.play('fx',t,'reed',w.player.weapon==='pierce'?760:310,.089,heavy ? .133 : .102,80,.002,pan)
          break
        }
        case 'spit':
          r.play('fx',t,'triangle',230,.182,.063,740,.012,pan)
          break
        case 'hit':
          r.play('fx',t,'triangle',570+value%7*22,.093,.139,178,.002,pan)
          r.play('fx',t,'noise',1400,.075,.194,850,.002,pan)
          break
        case 'kill':
        case 'break':
          r.play('fx',t,'noise',2100,.316,k==='break' ? .42 : .21,286,.002,pan)
          for(const i of [0,1,2])r.play('fx',t+i*.037,'reed',550-i*141,.12,.09,114,.002,pan)
          break
        case 'hurt':
          r.play('priority',t,'noise',1300,.34,.42,358)
          r.play('priority',t,'brass',340,.36,.19,104)
          r.play('priority',t+.11,'brass',269,.38,.17,75)
          break
        case 'giant':
          for(const f of [81,86])r.play('priority',t,'brass',f,1.23,.14,49,.08,0,.21)
          break
        case 'pack':case 'wave':case 'chute':
          r.play('fx',t,'triangle',293,.19,.085)
          r.play('fx',t+.115,'triangle',k==='wave'?587:440,.32,.093)
          break
        case 'reserve':case 'air':case 'patch':case 'magnet':case 'scatter':case 'pierce':case 'repair':
          r.play('fx',t,'noise',620,.31,.12,3200)
          for(const [i,n] of [74,81,k==='air'?86:83].entries())r.play('fx',t+i*.074,'sine',hz(n),.32,.107)
          break
        case 'wasted':
          r.play('fx',t,'triangle',385,.26,.078,109)
          break
        case 'won':case 'lost':
          this.ended=true
          r.cut('wind')
          this.score.end(r,k==='won',t+.18)
          break
      }
    }
  }
}
export const audio=new AudioEngine()



