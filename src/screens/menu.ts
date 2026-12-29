import {badge} from '../draw/badge'
import type { World } from '../rules/airlock'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/space-grotesk/latin-700.css'
import './menu.css'

export type Page='title'|'play'|'pause'|'result'
export type Action='start'|'pause'|'resume'|'home'|'retry'|'sound'|'shake'|'watch'|'speed'
export interface Options {sound:boolean,shake:boolean,score:number,chain:number}
export function preferences():Options{
  try{
    const saved=JSON.parse(localStorage.getItem('airlock-settings')||'{}')
    return {sound:saved.sound!==false,shake:saved.shake!==false,score:+saved.score||0,chain:+saved.chain||0}
  } catch {return {sound:true,shake:true,score:0,chain:0}}
}
export function save(options:Options){
  try{localStorage.setItem('airlock-settings',JSON.stringify(options))}catch{/* Local files can be read-only. */}
}
const icon=(path:string,filled=false)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
const play=icon('M6 3L20 12L6 21Z',true)
const again=icon('M3 11a9 9 0 1 1 2 7 M3 4v7h7')
const button=(action:Action,label:string,contents:string,kind:string,pressed?:boolean)=>
  '<button data-action="'+action+'" class="'+kind+'" aria-label="'+label+'" title="'+label+'" '+(pressed==null?'':'aria-pressed="'+pressed+'"')+'>'+contents+'</button>'
const primary=(id:Action,label:string)=>button(id,label,(id==='retry'?again:play)+'<span>'+label+'</span><i></i>','primary')
const home=button('home','Back to title','Back to title','minor')
const pause=button('pause','Pause',icon('M7 5h3v14H7z M15 5h3v14h-3z',true),'tool')
function tools(p:Options){
  return button('sound',p.sound?'Mute sound (M)':'Enable sound (M)',icon('M2 9v6h4l6 5V4L6 9H2Z '+(p.sound?'M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14':'M16 10l6 6m0-6-6 6')),'tool',p.sound)
    +button('shake',p.shake?'Disable camera shake':'Enable camera shake',icon('M7 5h10v14H7z '+ (p.shake?'M3.5 5l-2 4 2 4-2 5M20 6l2 4-2 4 2 4':'M3 21L21 3')),'tool',p.shake)
}
function stencil(){
  // A die-cut wordmark. Keep the chips in the same place after every replay.
  let n=137
  const rand=()=>((n=Math.imul(16807,n)>>>0)/4294967296)
  const chips=Array.from({length:470},()=>{
    const x=rand()*466,y=rand()*101,s=rand()**3*1.35+.15
    return 'M'+x.toFixed(1)+' '+y.toFixed(1)+'l'+(s*(rand()<.1?5:2)).toFixed(1)+' -0.5 -1 '+s.toFixed(1)+' -1 .2z'
  }).join('')
  const path=[
    'M0 100L14 0H56L70 100H44L42 82H27L25 100ZM29 63H40L35 19Z',
    'M75 0H101V100H75Z',
    'M110 0H162L175 13V50L164 60L179 100H151L140 65H136V100H110ZM136 21V45H146L149 42V24L146 21Z',
    'M184 0H210V77H239V100H184Z',
    'M246 13L259 0H300L313 13V87L300 100H259L246 87ZM272 25V75L276 79H283L287 75V25L283 21H276Z',
    'M321 13L334 0H374L387 13V40H361V25L357 21H351L347 25V75L351 79H357L361 75V60H387V87L374 100H334L321 87Z',
    'M395 0H421V38L436 0H464L442 47L466 100H437L421 60V100H395Z'
  ].join('')
  return '<svg role="img" aria-label="Airlock" viewBox="0 0 485 100"><defs><mask id="chips"><rect width="100%" height="100%" fill="white"/><path d="'+chips+'" fill="black"/></mask></defs><g transform="translate(17 0) skewX(-9)" mask="url(#chips)"><path d="'+path+'" fill-rule="evenodd" fill="#f5f5eb"/></g></svg>'
}
const logo=stencil()
function guide(touch:boolean){
  const help=touch?[['Drag','Move'],['Hold','Boots'],['Tap','Vent']]:[['WASD','Move'],['Shift','Hold boots'],['Space','Vent']]
  return '<div class="keys">'+help.map(k=>'<div><kbd>'+k[0]+'</kbd>'+k[1]+'</div>').join('')+'</div>'
}
function cover(){
  return '<div class="cover" aria-hidden="true"><div class="dust">'+Array.from({length:24},(_,i)=>
    '<b style="left:'+((i*83)%96)+'%;top:'+((i*71)%97)+'%;animation-delay:-'+(i*.37).toFixed(2)+'s;animation-duration:'+(1.1+i%7*.5)+'s"></b>').join('')+'</div></div>'
}
export class Menu{
  private root=document.createElement('div')
  constructor(choose:(action:Action)=>void){
    this.root.id='menu'
    document.body.append(this.root)
    this.root.addEventListener('click',e=>{
      const button=(e.target as Element).closest('button')
      if(button){button.blur();choose(button.dataset.action as Action)}
    })
  }
  draw(page:Page,w:World,prefs:Options,touch:boolean,hasTape:boolean,speed:number){
    const root=this.root
    root.dataset.page=page
    if(page==='play'){root.innerHTML='<aside>'+(speed?button('speed','Replay speed','Replay ×'+speed,'speed')+button('home','Stop replay',icon('M5 5L19 19M5 19L19 5'),'tool'):pause)+'</aside>';return}
    const score=prefs.score?'<p class="record">BEST　'+prefs.score.toLocaleString('en-US')+'　 /　 CHAIN ×'+prefs.chain+'</p>':''
    const hints=guide(touch)
    const settings='<aside>'+tools(prefs)+'</aside>'
    if(page==='title'){
      root.innerHTML=cover()+settings+'<section class="opening"><div class="flag"><i></i>Orbital survival</div><h1>'+logo+'</h1>'+
        '<p class="hook">Vent the swarm. Stay inside.</p>'+primary('start','Start run')+score+'</section>'+(hasTape?button('watch','Watch last run',play+'Watch last run','watch'):'')+'<footer>'+hints+'</footer>'
      return
    }
    const cause=w.won?w.level?'Bay clear':'Crew saved':w.cause
    const detail=w.won?w.level?'The hatch is sealed.':'All twelve waves cleared. Bay 07 is sealed.':
      w.cause==='Swept out'?'Hold '+(touch?'boots':'Shift')+' until the hatch shuts.':w.cause==='Overrun'?'Vent before the swarm surrounds you.':'Catch a tank before spending 18 air.'
    const stats='<div class="stats"><div><strong>'+w.score.toLocaleString('en-US')+'</strong>Score</div><div><strong>'+w.ejected+'</strong>Ejected</div><div><strong>×'+w.best+'</strong>Best chain</div></div>'
    const label='<div class="flag"><i></i>Bay 07　 /　Wave '+String(w.wave).padStart(2,'0')+'</div>'
    root.innerHTML=settings+'<section class="card '+(w.won?'won':'')+'">'+label+(page==='pause'?
      '<h2>Paused</h2><p>Auto-fire is on. Grab tanks for oxygen.</p>'+hints+primary('resume','Resume'):
      '<h2>'+cause+'</h2><p>'+detail+'</p>'+stats+primary('retry','Run again'))+ home+'</section>'
    if(page==='result'){
      const card=root.querySelector('.card')!
      const ink=badge(w)
      ink.className='badge'
      ink.setAttribute('aria-hidden','true')
      card.prepend(ink)
    }
  }
}


