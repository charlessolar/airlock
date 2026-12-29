import type {World} from '../rules/airlock'
import {Rack,hz} from './rack'

// "Second Shift" • 124 bpm. A low D pedal under shifting upper voices.
// The sixteenths in the first bar reappear, stretched, at the end of a run.
const step=15/124
const riff=[0,null,null,7,null,null,12,null,null,null,3,null,null,10,null,null]
const answer=[0,null,12,null,null,7,null,null,0,null,null,5,null,null,3,null]
const roots=[38,38,34,36,38,41,31,33,38,38,41,36,34,36,31,33]
const thirds=[3,3,4,4,3,4,3,3,3,3,4,4,4,4,3,3]
const upper=[7,12,15,14,19,14,10,12,7,10,17,15,12,14,7,9]
export type Page='title'|'play'|'pause'|'result'

export class Score {
  private next=0
  private index=0
  private danger=false
  reset(){
    this.next=this.index=0
    this.danger=false
  }
  update(r:Rack,page:Page,w:World,now:number){
    if(page==='pause'||page==='result'||w.over&&page==='play')return
    const title=page==='title'
    const stage=title?0:w.wave<5?1:w.wave<9?2:3
    const interval=title?step*1.5:step
    if(this.next<now)this.next=now+.01
    while(this.next<now+.085){
      const t=this.next,k=this.index%16,b=Math.floor(this.index/16)%16
      this.next+=interval
      this.index++
      if(k%4===0)this.danger=!title&&(w.player.hp===1||w.player.air<=18)
      const root=roots[b],third=thirds[b],d=this.danger
      const quiet=title||w.rest>0
      // A slowly opening pad with beating partials, then a reply in the other ear.
      if(k===0){
        for(const [i,n] of [0,7,12+third].entries()){
          const f=hz(root+12+n)
          r.play('score',t,'reed',f,interval*21,.042,f*(i===1?1.006:.995),.28,(i-1)*.52,.32)
        }
      }
      if((quiet||b%4===3||stage===3&&b%4!==2)&&[2,7,13].includes(k)){
        const n=upper[(b*3+(k===2?0:k===7?1:2))%16]
        const f=hz(50+n)
        r.play('score',t,'triangle',f,.74,.062,f,.009,-.34)
        r.play('score',t+interval*3,'sine',f,.9,.026,f,.024,.62)
      }
      if(quiet&&k!==0&&k!==6)continue
      const line=b%2===0?riff:answer
      let note=line[k]
      if(d&&k%4===2)note=k===14?1:12
      if(note!==null){
        if(note===3)note=third
        const f=hz(root+note),dur=quiet ? .86 : d ? .17 : .31
        r.play('score',t,stage>=2?'brass':'reed',f,dur,quiet ? .078 : .129,f,.006,0,.047)
        if(!quiet)r.play('score',t,'sine',f*.5,dur,.078,f*.5,.005,0,.028)
      }
      if(quiet||w.opening>0)continue
      if(k===0||k===8||k===6&&b%2||k===14&&(stage>1||d)||d&&k%4===0){
        r.play('score',t,'sine',119,.20,.21,36)
        r.play('score',t,'noise',2600,.025,.064,780)
      }
      if(k===4||k===12){
        r.play('score',t,'triangle',218,.14,.087,136)
        r.play('score',t+.009,'noise',2300,.19,.116,1030,.002,.16)
      }
      if(k%4===2||stage>=2&&k%4===3||d&&k%2===1){
        r.play('score',t,'noise',6300,k===14 ? .135 : .064,k%2 ? .032 : .062,5100,.002,-.25)
      }
      if(stage>=2&&[1,7,11,15].includes(k)){
        const f=hz(root+24+[0,third,7,12][(b+(k>>2))%4])
        r.play('score',t,'reed',f,.19,.048,f,.004,.42)
      }
      if(stage===3&&b%4===3&&k>=13)r.play('score',t,'reed',208,.12,.093,70)
    }
  }

  end(r:Rack,won:boolean,t:number){
    r.cut('score')
    const melody=won?[50,57,62,66,69,74]:[50,45,44,38]
    const times=[0,3,6,10,13,16]
    melody.forEach((n,i)=>{
      const f=hz(n),at=t+times[i]*step
      r.play('score',at,'reed',f,.84,.18,won?f:f*.925,.009,0,.1)
      r.play('score',at+.023,'triangle',f*2,1,.087,won?f*2.01:f*1.83,.018,.32)
    })
    const at=t+times[melody.length-1]*step
    for(const n of won?[38,45,54,61]:[26,38,39]){
      const f=hz(n)
      r.play('score',at,'reed',f,2.65,.105,f*.998,.034,-.2,.27)
    }
  }
}

