import {PULL, suction, type World, type Enemy, type Drop, type Shot} from '../rules/airlock'

type Pen = CanvasRenderingContext2D
const ink='#050910', white='#fff', ivory='#fff6e6', steel='#8996ad', shade='#39445b'
const yellow='#ffca0c', ochre='#c06a06', red='#f6312c', blue='#37cdff'
const green='#70f493', leaf='#2db976', deep='#166653', lime='#ecffce'
const {sin,cos,abs,min,max,PI}=Math

// Only immutable outlines go into this cache. Animation moves their local sockets.
const paths = new Map<string,Path2D>()
function shape(c:Pen,color:string,data:string,line=0,edge=ink) {
  let p=paths.get(data)
  if(!p){p=new Path2D(data);paths.set(data,p)}
  if(color){c.fillStyle=color;c.fill(p)}
  if(line){c.strokeStyle=edge;c.lineWidth=line;c.stroke(p)}
}
function oval(c:Pen,color:string,x:number,y:number,a:number,b=a,line=0,edge=ink) {
  c.beginPath();c.ellipse(x,y,a,b,0,0,PI*2)
  c.fillStyle=color;c.fill()
  if(line){c.strokeStyle=edge;c.lineWidth=line;c.stroke()}
}
function start(c:Pen,x:number,y:number) {
  c.save();c.translate(x,y);c.lineJoin='round';c.lineCap='round'
}
function ground(c:Pen,y:number,w:number,h:number){
  oval(c,'#021227ad',3,y,w,h)
  oval(c,'#0209166e',0,y-1,w*.72,h*.78)
}

// A common magnetic sole on the suit and the upgrade.
function boot(c:Pen,locked:boolean,t:number){
  if(locked){
    oval(c,'#1daaff55',0,2,16,6)
    oval(c,'#12baff',0,2,13,4)
    oval(c,white,0,2,11,3.2)
    start(c,0,2)
    c.scale(Math.floor(t/3)%2?1:-1,1+.28*sin(t*1.4))
    const sparks='M-9 -1L-14 -2 -13 -5 -17 -9M7 1L14 2 13 -1 19 -3M-4 1L-7 5 -12 4 -17 6M4 1L6 6 9 5 12 8'
    shape(c,'',sparks,3,'#179eff')
    shape(c,'',sparks,1.2,white)
    c.restore()
  }
  shape(c,shade,'M-10 1L-10 -2 -8 -4Q-8 -11 -3 -11L3 -11 9 -7 10 -3 11 -2 11 1Q3 5 -10 1Z',1.9)
  shape(c,steel,'M-6 -2L-6 -6 -2 -9 5 -9 8 -6 9 -2Z',1.15)
  shape(c,ivory,'M-4 -6L-2 -8 4 -8 7 -6Z')
  shape(c,yellow,'M-9 -4L-6 -2 -4 -2 -3 -5 6 -5 7 -2 10 -3 10 -1 6 0 5 -3 -1 -3 -2 0 -9 -2Z',.7)
  shape(c,'','M-8 -1Q0 2 10 0',.8,steel)
  shape(c,'','M-6 0V2M2 1V3M8 0V2',1.3,locked?blue:ink)
}
function helmet(c:Pen){
  shape(c,ivory,'M-17 -3C-16 -14 -7 -20 3 -19C20 -17 24 2 15 12L13 16Q-6 20 -16 9Z',2.25)
  shape(c,'#c4b9b4','M-16 -3L-12 1 -8 0 -2 11Q6 16 14 13L12 15Q-4 19 -15 8Z')
  shape(c,white,'M-12 -10Q-4 -22 10 -15Q-3 -15 -12 -6Z')
  shape(c,yellow,'M-16 -5L-13 -5 -12 -2 -9 -1 -10 7 -16 4ZM-12 -10L-9 -14 -3 -14 -5 -10Z',1)
  shape(c,'','M-9 -15L-2 -15 -3 -13M-6 -8L-5 -10M-3 -4L-2 -7M-1 -12L1 -13',.9)
  // Rubber gasket, mirrored glass, ceiling strip and deck reflection.
  shape(c,'#020611','M0 7C-4 0 3 -12 11 -12C19 -12 21 3 16 9C13 14 3 12 0 7Z',1.6)
  shape(c,'#123451','M1 1Q7 -16 15 -8Q17 -6 18 -1Q10 -9 1 1')
  shape(c,'#a4deff','M14 -9Q22 -1 15 9Q19 0 14 -9')
  shape(c,white,'M9 -9Q14 -11 16 -4L13 -4ZM2 -4L5 -6 7 -4 4 -2Z')
  shape(c,'#ffc24a','M2 5L7 7 8 9 3 7ZM9 8L11 8 12 9Z')
  oval(c,steel,-9,2,5.9,6.5,1.35)
  oval(c,ivory,-9.5,1,4.9,5.2)
  oval(c,yellow,-10,2,4,4.6,1)
  oval(c,'#152c40',-10,2,2,2.8,.9)
  shape(c,'','M-10 9L-7 10M-2 11L0 12M7 14H11',.9)
}
function carbine(c:Pen,kind:string){
  const gold=kind==='pierce', double=kind==='scatter'
  shape(c,shade,'M9 -5L22 -5 23 -8 29 -8 31 -6 40 -6 41 -8 44 -8 44 -6 48 -5 48 4 42 5 40 7 29 7 29 5 22 5 24 12 18 12 16 5 9 4Z',2)
  shape(c,steel,'M11 -4H21V-1H14L12 2H10ZM18 5H20L22 11H20ZM24 -7H29V-6H23Z')
  shape(c,gold?yellow:red,'M19 -4L23 -6H43L42 3H37L36 1H24L22 3H18Z',1.2)
  shape(c,gold?ochre:'#a40d20','M19 0L41 -2V2H38L37 0H22L21 2H19Z')
  shape(c,ivory,'M21 -4L24 -5.5 41 -5 33 -4.2Z')
  shape(c,ink,'M32 -3H40L39 -1H33ZM22 -2L24 -3 24 -1H22ZM25 -3H27L26 -1H25Z')
  shape(c,'','M12 -2H16M29 3H39M20 6L21 9',1.3)
  if(gold){
    shape(c,shade,'M21 -8V-12L31 -13 35 -15V-8L30 -10 25 -9 25 -8ZM44 -3H56V2H44Z',1.7)
    oval(c,yellow,35,-11,1.8,3.6,1)
    shape(c,'','M23 -11L30 -12M46 -2H54',1,white)
  }
  for(let i=0;i<(double?2:1);i++){
    start(c,gold?56:47,double?i*6-3:-.3)
    shape(c,steel,'M-3 -3H1V3H-3Z',1)
    oval(c,ink,1,0,1.9,3.4,1)
    shape(c,'','M-2 -2H0',1,white)
    c.restore()
  }
}

export function drawPilot(c:Pen,w:World){
  const p=w.player,t=w.tick,flip=cos(p.angle)<0?-1:1
  const fly=suction(w)&&!p.locked
  const pace=p.locked||fly?0:min(1,Math.hypot(p.vx,p.vz)/246)
  const phase=t*.34,walk=sin(phase)*pace
  const kick=max(0,(p.fire-(p.weapon==='scatter'?10:7))/5)**2
  const lean=(fly?-4:p.vx*.012)*flip-kick*2
  const bounce=p.locked?2:fly?-3:sin(t*.09)*.65-abs(walk)*3
  start(c,p.x,p.z)
  ground(c,29,30,6)
  c.scale(flip,1)
  if(p.inv>0&&t%8<3)c.globalAlpha*=.57
  // Independent feet settle on the deck, with rolled knees on the return stroke.
  for(const side of [1,-1]){
    const stride=side*walk
    const x=side*(p.locked?19:14)+stride*p.vx*flip*.043+(fly?-7:0)
    const y=28-2*side+stride*p.vz*.03-max(0,cos(phase)*side)*pace*9-(fly?5+side*4:0)
    start(c,x,y)
    c.rotate(-Math.atan2(x-side*6,y-9))
    c.scale(1,Math.hypot(x-side*6,y-9)/21)
    shape(c,yellow,'M-7 -5L-8 -16 -7 -22Q-3 -29 6 -25L8 -19 6 -7Z',2)
    shape(c,ochre,'M-6 -8L-7 -19 -1 -16 6 -20 6 -16 1 -13 6 -14 5 -8Z')
    shape(c,'','M-6 -19L-1 -17 6 -20M-6 -10L-1 -9 6 -11',1.1)
    shape(c,yellow,'M-4 -12L-3 -17 3 -18 6 -13 3 -10H-2Z',1.2)
    shape(c,'','M-2 -15L2 -17',1.15,ivory)
    c.restore()
    start(c,x,y)
    if(fly)c.rotate(.6)
    boot(c,p.locked,t+side)
    c.restore()
  }
  start(c,lean,bounce)
  // Oxygen pack and shoulder harness.
  shape(c,steel,'M-12 -24L-22 -25 -27 -21 -31 6 -27 11 -17 13 -12 9 -9 -20Z',2.25)
  shape(c,ivory,'M-24 -22L-16 -22 -17 -20 -22 -20 -26 7 -29 5Z')
  shape(c,shade,'M-15 -21L-13 -21 -17 11 -23 9Z',1.1)
  shape(c,'','M-26 -12L-18 -10M-28 1L-20 3',1.6)
  shape(c,red,'M-24 -19L-20 -18 -21 -14 -25 -15Z',1)
  shape(c,yellow,'M-26 -8L-22 -7 -23 -4 -27 -5ZM-13 -10L7 -10 14 0 11 12 -1 14 -15 10 -19 0Z',2)
  shape(c,shade,'M-16 5L0 9 12 5 11 10 -1 13 -16 9ZM-17 -9L-11 -11 -6 1 -11 5Z',1.4)
  shape(c,'#ff6d12','M-15 -11L12 -10Q16 -6 10 -3Q-5 -2 -15 -11Z',1.8)
  c.restore()
  const high=sin(p.angle)<-.34
  function head(){
    start(c,lean,-20+bounce)
    c.rotate(sin(p.angle)*.19-kick*.12)
    helmet(c)
    c.restore()
  }
  if(!high)head()
  start(c,0,0)
  c.rotate(Math.atan2(sin(p.angle),abs(cos(p.angle)))-kick*.065)
  c.translate(-5*kick,0)
  carbine(c,p.weapon)
  shape(c,yellow,'M23 4Q24 1 27 3L29 2Q35 1 34 7Q34 10 27 10L23 8Z',1.6)
  shape(c,'','M27 4L28 7M30 3L31 6',1.3)
  c.restore()
  if(high)head()
  start(c,lean-15,3+bounce)
  shape(c,yellow,'M-6 -2Q-5 -12 2 -11Q7 -10 6 -3L11 -2 11 6Q-5 10 -6 -2Z',2)
  shape(c,ochre,'M-5 -1Q-4 5 6 3L6 6Q-5 6 -5 -1')
  shape(c,'','M-5 -4Q1 -9 5 -6M-3 -1Q0 -5 4 -4M3 0L2 5',1.1)
  shape(c,'','M-4 -6Q-1 -10 2 -9',1.6,ivory)
  c.restore()
  c.restore()
  // The vulnerable point stays pinned to the actual physics centre through recoil.
  oval(c,p.armour?blue:steel,p.x,p.z,8.6,8.6,2.3)
  oval(c,white,p.x,p.z,6.5,6.5,2.1)
}

// All bite poses share one jaw socket. The tongue stays behind the lower teeth.
function jaws(c:Pen,open:number){
  start(c,6,4)
  c.rotate(-.33)
  c.scale(1,open)
  shape(c,'#280912','M-12 4C-12 -6 -3 -12 6 -11C15 -10 12 5 7 9Q3 9 -2 10Q-12 12 -12 4Z',1.8)
  shape(c,'#a32132','M-11 6Q-9 -3 2 0Q6 1 7 7L-4 10Q-11 10 -11 6')
  shape(c,'#ff5251','M-9 7Q-5 -2 3 2L1 2Q5 3 5 7L-8 9Z')
  shape(c,ivory,'M-9 -4L-4 -8 -5 -1ZM-3 -9L3 -10 -1 -4ZM4 -10L9 -9 6 -4ZM10 -8L11 -4 9 -1ZM-10 9L-6 4 -5 10ZM-4 10L0 4 2 9ZM3 9L7 4 7 8Z',1.05,'#1e0c12')
  shape(c,'#fff','M-3 -9L2 -10 -2 -8ZM-3 9L0 5 0 7Z')
  c.restore()
}
function fin(c:Pen){
  shape(c,green,'M-17 -1Q-20 -11 -30 -12Q-19 -16 -9 -10L-8 -6',2)
  shape(c,deep,'M-27 -12Q-20 -12 -14 -7L-17 -4Q-20 -9 -27 -12')
  shape(c,lime,'M-27 -12Q-19 -14 -12 -10Q-20 -12 -27 -12')
}
function horn(c:Pen){
  shape(c,'#ffe7bf','M-2 4Q-7 -2 2 -10Q0 -5 5 0Q5 6 -2 4Z',1.65)
  shape(c,'#bc937b','M-2 -4Q-2 3 3 3Q-5 5 -2 -4')
  shape(c,white,'M1 -6L3 0 -1 -2Z')
}
function face(c:Pen,mad:boolean,panic:boolean,open:number){
  shape(c,green,'M-18 1C-17 -11 -5 -19 6 -17Q18 -15 19 -3C21 11 10 19 -4 17Q-19 15 -18 1Z',2.12)
  shape(c,leaf,'M-17 -2Q-15 8 -8 9L-10 6Q-3 17 13 11Q6 18 -5 16Q-19 13 -17 -2')
  shape(c,deep,'M-15 9Q-11 14 -3 14L-6 12Q1 16 9 14Q-6 20 -15 9')
  shape(c,lime,'M-14 -7Q-5 -20 8 -15Q-4 -16 -14 -7M-10 -4Q-10 -8 -4 -9L-6 -6Z')
  shape(c,'#46ca73','M-14 1L-12 -2 -13 2ZM-11 2L-10 0 -10 2Z')
  for(const far of [true,false]){
    start(c,far?13:1,far?-9:-10)
    c.rotate(far?-.45:.45)
    oval(c,ink,0,0,far?1.7:2.7,panic?3.4:2.8)
    oval(c,white,-.6,-.8,panic?1.2:.83)
    if(mad&&!panic)shape(c,ink,'M-5 -3L4 -2 4 .2 -3 -1Z')
    c.restore()
  }
  jaws(c,open)
}
function runnerArm(c:Pen){
  shape(c,green,'M14 1Q18 3 23 0Q21 -5 23 -6Q25 -7 26 -3Q30 -9 32 -6Q33 -5 30 -2Q35 -4 35 -1Q35 1 31 1Q35 4 32 5Q30 5 28 3Q26 6 23 5Q17 9 12 6',1.95)
  shape(c,leaf,'M13 3Q19 5 24 3L27 3 25 4 23 4Q17 8 13 5Z')
  shape(c,lime,'M17 3L23 1Q22 3 17 3M27 -3Q30 -7 31 -6Z')
}
function hindLeg(c:Pen){
  shape(c,leaf,'M-6 14Q-10 22 -18 19Q-23 23 -22 18Q-21 12 -17 14Q-14 16 -13 9',2)
  shape(c,deep,'M-18 17Q-12 18 -11 13L-7 14Q-11 20 -18 18Z')
  shape(c,lime,'M-21 18Q-19 13 -16 16L-19 16Z')
}
function runner(c:Pen,swing:number,panic:boolean){
  start(c,0,0);c.rotate(-.08+swing*.22)
  runnerArm(c);c.restore()
  start(c,-11,10);c.rotate(swing*.42);c.translate(11,-10)
  hindLeg(c);c.restore()
  start(c,0,0);c.scale(.85,.85);fin(c);c.restore()
  start(c,0,0);c.rotate(.38);c.translate(2,-1);fin(c);c.restore()
  face(c,false,panic,.92+swing*.07)
  start(c,-12,3);c.scale(-1,1);c.rotate(.14-swing*.25);c.translate(-13,-3)
  runnerArm(c);c.restore()
}
function spitter(c:Pen,breathe:number,panic:boolean,load:number){
  // Raised row of sail fins, low rear haunch, split front stance.
  start(c,-3,3);c.scale(1.15,1.15);c.rotate(-.43);fin(c);c.restore()
  start(c,-5,1);c.rotate(.06);fin(c);c.restore()
  start(c,2,-3);c.rotate(.42+.12*load);c.scale(1.13,1.3);fin(c);c.restore()
  shape(c,deep,'M-29 4Q-31 13 -34 20L-31 23 -18 21 -20 14 -10 9Q-4 20 7 22L20 22Q22 16 13 15L9 5Z',2.1)
  shape(c,leaf,'M-31 13Q-23 -6 -8 -9L8 7Q-8 20 -24 12L-31 19Z',2)
  shape(c,deep,'M-19 6L-7 -1 -3 11Q-12 15 -19 6')
  start(c,-14,1);c.rotate((panic?.66:.13)*breathe)
  shape(c,green,'M7 -8Q-13 -6 -10 14Q-16 15 -16 20Q-15 24 -12 20Q-11 25 -8 22Q-6 27 -4 22Q1 25 0 20Q3 22 4 19Q4 16 -3 14L-4 5Q5 4 7 0',2)
  shape(c,leaf,'M-8 6Q-5 3 4 1L-5 5 -4 14 -7 15Z')
  shape(c,lime,'M-8 1Q-6 -5 3 -6L-3 -3ZM-14 19L-11 16 -12 19Z')
  c.restore()
  start(c,6-load*4,-1+breathe*1.4)
  c.rotate(-.14*load)
  c.scale(1+.09*load,1+.13*load)
  face(c,true,panic,.9+load*.25)
  if(load>.24){
    start(c,13,6);c.scale(load*.75,load*.75);spore(c);c.restore()
  }
  c.restore()
}
function watcher(c:Pen,a:number,t:number,load:number){
  oval(c,leaf,0,0,18,18,2.1)
  oval(c,green,-1,-3,16.5,14.8)
  shape(c,deep,'M-16 5Q-4 16 14 8Q0 25 -16 5')
  shape(c,lime,'M-14 -8Q-8 -18 3 -16Q-5 -15 -14 -8')
  start(c,0,0)
  c.rotate(t*.011)
  for(let i=0;i<9;i++){
    c.rotate(PI*2/9)
    start(c,0,-16);c.scale(1,1+.33*load)
    shape(c,'#ffe6bf','M-3.5 0L-.5 -8 3.5 0Q2 3 -3.5 0Z',1.68)
    shape(c,'#b38772','M0 -5L2.6 0 0 .6Z')
    shape(c,white,'M-2 -1L-.6 -6 -1 -1Z')
    c.restore()
  }
  c.restore()
  start(c,3*cos(a),3*sin(a))
  oval(c,'#ffedc8',0,0,11,11.6,2.25)
  shape(c,'#d2a89a','M-10 1Q-4 12 8 6Q-3 17 -10 1')
  oval(c,ink,4*cos(a),3*sin(a),3.8-load,7.4)
  oval(c,white,-4,-5,2.25)
  oval(c,white,4*cos(a)+.6,3*sin(a)-3,1.12)
  c.restore()
}
function giantArm(c:Pen,x:number,y:number,grip:boolean){
  // Distort the arched muscle between shoulder and wrist, leaving claws rigid.
  start(c,0,0);c.scale(x/53,y/24)
  shape(c,leaf,'M18 -19C39 -27 66 -4 62 21L45 24Q44 9 35 9Q18 10 12 1Z',2.6)
  shape(c,deep,'M29 -3Q46 0 52 20L46 23Q44 8 33 8L23 6Z')
  shape(c,green,'M19 -18Q37 -25 51 -7Q47 -9 45 -8Q61 -6 61 14L51 11Q50 0 40 -2Q39 4 26 1Z')
  shape(c,lime,'M23 -18Q39 -21 45 -12Q35 -17 23 -18M47 -6Q56 -4 57 5Q54 -1 47 -6')
  shape(c,deep,'M33 5Q42 0 41 -9Q45 0 33 5M48 7Q54 1 59 8Q54 4 48 7')
  c.restore()
  start(c,x,y)
  if(grip){
    oval(c,'#041623ac',1,11,20,4)
    shape(c,'','M-10 10L-26 13 -22 10 -36 12M-4 12L-20 17M6 12L-4 16',1.4,ink)
    shape(c,'','M-10 11L-27 14M6 13L-4 17',1.1,ivory)
  }
  shape(c,green,'M-15 2C-15 -16 13 -17 15 3L9 8 -11 7Z',2.4)
  shape(c,lime,'M-12 -4Q-5 -14 7 -9Q-4 -9 -12 -4')
  for(let i=0;i<4;i++){
    start(c,10*i-15,abs(i-1.5)*-3)
    c.rotate((1.5-i)*(grip?.19:.34))
    shape(c,green,'M-5 0Q-7 3 -5 10L3 11Q7 6 4 0',2.4)
    shape(c,leaf,'M2 0Q5 2 3 9L0 8Z')
    shape(c,'#ffe9c7','M-4 8Q-3 3 3 7Q5 9 2 17Q-4 13 -4 8Z',2)
    shape(c,white,'M-2 8L0 7 2 13Z')
    c.restore()
  }
  c.restore()
}
function giant(c:Pen,t:number,grip:boolean,panic:boolean,load:number){
  const stretch=grip?11+sin(t*.57)*2:0
  const lift=grip?6:sin(t*.11)*2
  start(c,stretch,-lift)
  start(c,-8,-5);c.scale(1.8,1.8);hindLeg(c);fin(c);c.rotate(.46);fin(c);c.restore()
  oval(c,deep,-5,0,36,23,2.5)
  oval(c,leaf,-6,-4,34,21)
  for(const side of [1,-1]){
    start(c,0,0);c.scale(side,1)
    giantArm(c,53-side*stretch,24+lift-(grip?0:max(0,side*sin(t*.13))*(panic?22:8)),grip)
    c.restore()
  }
  start(c,2,-9+sin(t*.12)*1.6)
  c.scale(1.48,1.48)
  face(c,true,panic,1+load*.12)
  for(const side of [1,-1]){
    start(c,side*10,-14);c.scale(-side*.83,.92);c.rotate(-.3-load*.32);horn(c);c.restore()
  }
  c.restore();c.restore()
}

export function drawEnemy(c:Pen,w:World,e:Enemy){
  if(e.born>w.tick)return
  const t=w.tick+e.id*17,giantBody=e.kind==='giant',runnerBody=e.kind==='drone'
  const grip=suction(w)&&e.grip>0,panic=suction(w)&&!grip
  const a=Math.atan2(w.player.z-e.z,w.player.x-e.x)
  const load=panic?0:max(0,min(1,1-e.clock/36)),step=sin(t*.22)
  start(c,e.x,e.z)
  if(giantBody)ground(c,28,59,10)
  else if(e.kind==='spitter')ground(c,22,26,5)
  else ground(c,24,17,4)
  if(panic){
    const spin=(PULL-w.opening)*(.033+e.id%4*.013)*min(1,abs(e.vx)/350)
    c.rotate(spin*(e.id%2?1:-1))
  }
  if(e.kind!=='eye' && !grip)c.scale(cos(a)<0?-1:1,1)
  if(runnerBody){
    c.translate(0,-2-abs(step)*3)
    c.rotate(sin(a)*.37+.09*step)
    runner(c,step,panic)
  }else if(e.kind==='eye'){
    c.translate(0,-2+sin(t*.09)*2)
    watcher(c,a,t,load)
  }else if(giantBody)giant(c,t,grip,panic,load)
  else spitter(c,sin(t*.13),panic,load)
  c.restore()
}

function spore(c:Pen){
  shape(c,'#fa4347','M-7 -2Q-8 -6 -4 -6Q-2 -9 2 -7Q6 -8 6 -4Q10 -2 7 2Q8 6 4 6Q1 10 -2 7Q-6 8 -6 4Q-10 2 -7 -2Z',1.25,'#7d1424')
  shape(c,'#bd1430','M-7 1Q-4 4 -2 2Q0 6 3 3Q6 5 7 1Q7 6 4 5Q1 9 -2 6Q-6 8 -6 4Z')
  shape(c,'#ff9480','M-7 -1Q-6 -6 -4 -5Q-1 -8 2 -6Q5 -7 6 -3Q2 -5 2 -3Q-1 -5 -3 -2Z')
  oval(c,'#ffdeac',0,-1,3.4,3)
  oval(c,white,-.4,-1.4,2)
  shape(c,'','M-5 -4L-4 -5M1 -6L3 -5M5 0V1',1.4,white)
}
export function drawShot(c:Pen,w:World,s:Shot){
  start(c,s.x,s.z)
  c.rotate(Math.atan2(s.vz,s.vx))
  if(s.friendly){
    shape(c,'#ffb72a','M-19 0L1 -3 5 0 1 3Z')
    shape(c,white,'M-14 0L1 -1.6 4 0 1 1.6Z')
  }else{
    c.scale(s.r/6,s.r/6)
    shape(c,'#ff6371','M-31 0Q-18 0 -5 -2L-4 2ZM-17 -4L-7 -4 -8 -2Z')
    c.rotate((w.tick+s.id)*.09)
    spore(c)
  }
  c.restore()
}

function tank(c:Pen){
  shape(c,steel,'M-23 -2H11V-4H17V4H11V2H-23Z',2)
  shape(c,yellow,'M15 -5L18 -6 21 -4V4L18 6 15 5Z',2)
  shape(c,'','M17 -4V2',1,ivory)
  shape(c,ivory,'M-20 0Q-20 -8 -12 -9H5Q12 -8 12 0Q12 8 5 9H-12Q-20 8 -20 0Z',2.25)
  shape(c,'#a1a2ae','M-19 0Q-15 5 -13 4H6Q10 4 11 0Q10 8 4 8H-12Q-19 7 -19 0')
  shape(c,'#069dff','M-11 -8H-6Q-1 0 -6 8H-11Q-6 0 -11 -8')
  shape(c,white,'M-16 -5L-13 -7H4L7 -5Z')
  oval(c,steel,-19,0,2,3,1.2)
  shape(c,'','M6 -3L7 -1M-14 5L-13 6',.8)
}
function medkit(c:Pen){
  shape(c,'#9e1526','M-16 -10H-7V-15L-5 -17H6L8 -15V-10H16L18 -7V10L15 13H-16L-19 10V-7ZM-4 -10H5V-14H-4Z',2)
  shape(c,red,'M-12 -9H15L17 -7V9L15 12H-11L-13 9V-7Z',1.3)
  shape(c,ivory,'M-1 -6H5V-1H11V5H5V10H-1V5H-7V-1H-1Z')
  shape(c,'','M-16 -8H14M-4 -16H4',1.3,ivory)
  shape(c,steel,'M-10 -10H-6V-5H-10ZM10 -10H14V-5H10ZM-13 8L-9 12H-12ZM13 12L17 8V11Z',.85)
}
export function drawDrop(c:Pen,w:World,d:Drop){
  start(c,d.x,d.z)
  ground(c,15,19,4)
  c.translate(0,-1+sin((w.tick+d.id*29)*.08)*2)
  if(suction(w))c.rotate((PULL-w.opening)*.046)
  if(d.kind==='magnet'){
    c.scale(1.57,1.57)
    c.translate(0,5)
    oval(c,steel,-1,-10,6,4,1.6)
    oval(c,ink,-1,-10,4,2.1)
    boot(c,true,w.tick)
  }else{
    c.rotate(d.kind==='air'?-.47:-.18)
    if(d.kind==='air')tank(c)
    else if(d.kind==='patch')medkit(c)
    else{
      c.translate(d.kind==='pierce'?-31:-28,0)
      shape(c,steel,'M10 -4H17L14 5 10 13 4 11 9 3Z',2)
      carbine(c,d.kind)
    }
  }
  c.restore()
}

export function drawBot(c:Pen,x:number,z:number,tick:number){
  start(c,x,z)
  ground(c,17,17,4)
  for(const side of [-1,1]){
    start(c,10*side,12)
    shape(c,shade,'M-6 -5H4Q10 1 5 6H-4Q-10 5 -6 -5Z',2)
    oval(c,steel,-3,1,3,4,1)
    oval(c,yellow,-3,1,1.8,2.3,1)
    shape(c,'','M1 -2H5M2 1H6M1 4H5',1)
    c.restore()
  }
  shape(c,yellow,'M-8 12V5L-6 1H-3V-5H2V1H6L9 11 6 14H-6Z',2)
  shape(c,ochre,'M-7 5H-3V13H-6Z')
  shape(c,'','M0 6H5M1 9H6',1.6)
  start(c,0,-8)
  c.rotate(.16*sin(tick*.05))
  shape(c,yellow,'M-12 -6H-4V-8H-6L-4 -12H3L5 -8H1V-6H10L13 -3V5L11 8H-11L-14 5V-4Z',2)
  shape(c,ochre,'M-13 -3L-8 -5V7H-11L-13 4Z')
  shape(c,'#0d2439','M-5 -4H10L11 -2V5L9 6H-5L-7 4V-2Z',1.2)
  shape(c,'','M-6 -5H9M-3 -11H2',1.2,white)
  for(const col of [0,7])oval(c,white,col,1,1.6,tick%153<6?.4:3.2,1,blue)
  c.restore()
  start(c,7,7)
  c.rotate(sin(tick*.16)*.25)
  shape(c,steel,'M0 -2H5L10 -12 15 -14 16 -11 13 -10 8 2H0Z',1.8)
  oval(c,yellow,8,-3,2.5,3,1.4)
  if(tick%83<22){
    shape(c,yellow,'M15 -11L17 -16 16 -22 19 -17 27 -23 21 -15 27 -14 20 -13 21 -8 18 -12Z')
    oval(c,white,18,-14,2.4)
  }
  c.restore();c.restore()
}
