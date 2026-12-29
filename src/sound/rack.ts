import { Context } from 'tone/build/esm/core/context/Context.js'
import { setContext } from 'tone/build/esm/core/Global.js'
import { Gain } from 'tone/build/esm/core/context/Gain.js'
import { Compressor } from 'tone/build/esm/component/dynamics/Compressor.js'
import { mtof, intervalToFrequencyRatio } from 'tone/build/esm/core/type/Conversions.js'
export const hz=(note:number)=>mtof(69)*intervalToFrequencyRatio(note-69)

type Lane = 'score'|'wind'|'fx'|'chain'|'priority'
type Colour = 'sine'|'triangle'|'reed'|'brass'|'noise'
const limits = {score:32, wind:5, fx:18, chain:10, priority:24}
type Voice = {source:AudioScheduledSourceNode, gain:GainNode, lane:Lane}

// One Tone mixer per session. Drive the clock from update() so file builds
// don't need a worker, a network request or a second gameplay timer.
export class Rack {
  readonly context:Context
  readonly lanes:Record<Lane,Gain>
  private readonly waves:Record<'reed'|'brass',PeriodicWave>
  private readonly noise:AudioBuffer
  private readonly voices = new Set<Voice>()
  private offset=0

  constructor(raw:AudioContext|OfflineAudioContext){
    const c=this.context=new Context({context:raw,clockSource:'offline',lookAhead:0})
    setContext(c)
    const comp=new Compressor({threshold:-10,ratio:8,knee:5,attack:.002,release:.14})
    comp.connect(raw.destination)
    const bus=(level:number)=>new Gain(level).connect(comp)
    this.lanes={score:bus(.72),wind:bus(.78),fx:bus(.85),chain:bus(.8),priority:bus(.92)}
    const wave=(a:number[])=>raw.createPeriodicWave(new Float32Array(a.length),new Float32Array(a))
    this.waves={
      reed:wave([0,1,.36,.22,.08,.08,0,.04]),
      brass:wave([0,1,.62,.33,.26,.21,.13,.1,.07,.06,.05,.04])
    }
    this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
    const data=this.noise.getChannelData(0)
    let seed=127
    for(let i=0;i<data.length;i++){
      seed=Math.imul(seed,1664525)+1013904223|0
      data[i]=seed/2147483648
    }
  }
  cut(lane?:Lane){
    const now=this.context.immediate()
    for(const v of this.voices){
      if(lane && v.lane!==lane)continue
      const g=v.gain.gain
      if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now)
      else{
        const current=g.value
        g.cancelScheduledValues(now)
        g.setValueAtTime(current,now)
      }
      g.setTargetAtTime(0,now,.003)
      v.source.stop(now+.016)
      this.voices.delete(v)
    }
  }
  play(lane:Lane,t:number,colour:Colour,f:number,d:number,level:number,
       end=f,attack=.003,pan=0,hold=0){
    let count=0
    for(const v of this.voices)if(v.lane===lane && ++count>=limits[lane])return
    const c=this.context, env=c.createGain()
    let source:OscillatorNode|AudioBufferSourceNode
    if(colour==='noise'){
      const buf=c.createBufferSource(), filter=c.createBiquadFilter()
      source=buf
      buf.buffer=this.noise
      buf.loop=true
      filter.type='bandpass'
      filter.Q.value=.86
      filter.frequency.setValueAtTime(f,t).exponentialRampToValueAtTime(end,t+d)
      buf.connect(filter).connect(env)
      this.offset=(this.offset+.317)%1
      buf.start(t,this.offset)
    }else{
      const osc=c.createOscillator()
      source=osc
      if(colour==='reed'||colour==='brass')osc.setPeriodicWave(this.waves[colour])
      else osc.type=colour
      osc.frequency.setValueAtTime(f,t).exponentialRampToValueAtTime(end,t+d*.76)
      osc.connect(env)
      osc.start(t)
    }
    const out=this.lanes[lane].input
    if(pan){
      const position=c.createStereoPanner()
      position.pan.value=pan
      env.connect(position).connect(out)
    }else env.connect(out)
    env.gain.value=0
    env.gain.setValueAtTime(0,t).linearRampToValueAtTime(level,t+attack)
      .setValueAtTime(level,t+attack+hold).exponentialRampToValueAtTime(level*.001,t+d)
      .linearRampToValueAtTime(0,t+d+.002)
    const voice={source,gain:env,lane}
    this.voices.add(voice)
    source.onended=()=>{
      source.disconnect()
      env.disconnect()
      this.voices.delete(voice)
    }
    source.stop(t+d+.004)
  }
}


