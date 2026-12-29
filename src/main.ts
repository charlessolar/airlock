import {lastRun,storeLast} from './screens/record'
import { audio } from './sound/audio'
import Phaser from 'phaser'
import { Run } from './rules/run'
import { draw,fx } from './draw/arena'
import { Controls } from './screens/controls'
import { Menu,preferences,save,type Action,type Page } from './screens/menu'

const run=new Run(),prefs=preferences()
let page:Page='title'
let recording=lastRun(),speed=1
const menu=new Menu(choose)
const controls=new Controls(c=>choose(c==='enter'?(page==='result'?'retry':page==='pause'?'resume':'start'):c==='pause'&&page==='pause'?'resume':c))
const refresh=()=>menu.draw(page,run.world,prefs,controls.touch,!!recording,run.watching?speed:0)
function go(to:Page){
  if(to==='title'||to==='play'&&page!=='pause')fx.reset(run.world)
  page=to
  controls.clear()
  controls.active=page==='play'&&!run.watching
  refresh()
}
function choose(a:Action){
  if(a==='watch'&&recording){
    audio.reset();speed=1;run.watch(recording);go('play')
  }else if(a==='speed'){
    speed=speed===1?4:speed===4?16:1
    refresh()
  }else if(a==='sound'||a==='shake'){
    prefs[a]=!prefs[a];audio.mute(!prefs.sound);save(prefs);refresh()
  }else if(a==='start'&&page==='title'||a==='retry'&&page==='result'){
    audio.reset()
    run.reset(Math.floor(Math.random()*2147483647))
    go('play')
  }else if(a==='home'||a==='pause'&&run.watching){
    run.reset(141,1);go('title')
  }else if(a==='pause'&&page==='play')go('pause')
  else if(a==='resume'&&page==='pause')go('play')
}
audio.mute(!prefs.sound)
const unlock=()=>audio.unlock()
for(const event of ['pointerdown','keydown'])window.addEventListener(event,unlock,{once:true})
controls.install()
const blur=()=>{if(page==='play')go('pause')}
window.addEventListener('blur',blur)
document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
function tick(impact:(strength:number)=>void){
  if(page==='title'){
    if(run.world.over||run.world.tick>740)run.reset(141,1)
    run.input={x:0,z:0,vent:run.world.tick===445,brace:run.world.tick>=445}
    run.tick()
    return
  }
  if(page!=='play')return
  const input=controls.read()
  if(!run.watching)run.input=input
  for(let j=0;j<(run.watching?speed:1);j++)run.tick()
  if(run.watching&&!run.world.over&&recording&&run.world.tick>recording.steps+1){choose('home');return}
  const w=run.world
  fx.tick(w,impact)
  if(w.events.length&&(!run.watching||speed===1))audio.cues(w.events,w)
  if(w.over){
    if(run.watching&&recording?.signature!==run.signature()){recording=undefined;choose('home');return}
    if(!run.watching){
      recording={...run.tape,signature:run.signature(),version:1};storeLast(recording)
      prefs.score=Math.max(prefs.score,w.score)
      prefs.chain=Math.max(prefs.chain,w.best)
      save(prefs)
    }
    go('result')
  }
}
class Bay extends Phaser.Scene{
  private elapsed=0
  private sceneWorld?:typeof run.world
  private intro={value:0}
  private layer!:Phaser.Textures.CanvasTexture
  create(){
    this.layer=this.textures.createCanvas('deck',this.scale.width,this.scale.height)!
    const surface=this.add.image(0,0,'deck').setOrigin(0)
    this.scale.on('resize',()=>{this.layer.setSize(this.scale.width,this.scale.height);surface.setTexture('deck')})
    run.reset(141,1)
    go('title')
  }
  update(_:number,dt:number){
    if(this.sceneWorld!==run.world){
      this.sceneWorld=run.world;this.elapsed=0
      this.cameras.main.resetFX()
      if(page==='play'){
        this.tweens.killTweensOf(this.intro)
        this.intro.value=1
        this.tweens.add({targets:this.intro,value:0,duration:265,ease:'Cubic.Out'})
      }
    }
    const impact=(power:number)=>{
      if(prefs.shake)this.cameras.main.shake(105,power,true)
    }
    // Hold the actual impact frame briefly. The simulation clock stays fixed.
    if(fx.freeze&&page==='play'){fx.frame();audio.update(page,run.world);return}
    if(page==='result'||page==='pause')this.elapsed=0
    else this.elapsed+=Math.min(dt,150)
    while(this.elapsed>=1000/60){tick(impact);this.elapsed-=1000/60;if(fx.freeze||page==='result'){this.elapsed=0;break}}
    audio.update(page,run.world)
    if(page!=='title'){
      const c=this.layer.context
      draw(c,run.world,this.scale.width,this.scale.height,controls)
      if(this.intro.value>0){
        c.fillStyle='rgba(4,17,26,'+this.intro.value*.8+')'
        c.fillRect(0,0,this.scale.width,this.scale.height)
      }
    }
  }
}
new Phaser.Game({type:Phaser.CANVAS,parent:'game',backgroundColor:'#101922',
  scale:{mode:Phaser.Scale.RESIZE,width:window.innerWidth,height:window.innerHeight},
  audio:{noAudio:true},banner:false,scene:Bay})
