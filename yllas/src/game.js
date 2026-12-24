import {makeMap} from './map.js'
import {world,rounds,Obstacles} from './world.js'
import {T,Model,Lights,group,sin,cos,abs,min,max,clamp,PI,TAU} from './graphics.js'
import {landscape} from './land.js'
import {makeTeam,gift} from './team.js'
import {village} from './village.js'
import {makeRoutes} from './routes.js'
import {Ride,angle} from './ride.js'
import {makeEffects} from './effects.js'
import {createInk} from './ink.js'
import {bindTouch} from './touch.js'
import {Sound} from './audio.js'

const el=id=>document.getElementById(id)
const canvas=el('world')
const phone=matchMedia('(pointer: coarse)').matches
const touch=bindTouch(deliver)
const touchUI=()=>getComputedStyle(el('touch')).display!=='none'
const desktopTips=el('tips').textContent
await document.fonts.load('900 22px Fraunces')
let renderer
try{
  renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
}catch(error){
  el('loader').textContent='Please enable WebGL 2 in your browser to play.'
  throw error
}
const render=createInk(renderer,phone)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.15,32000)
camera.rotation.order='YXZ'
const {height}=world,obstacles=new Obstacles()
const land=landscape(scene,phone),team=makeTeam(scene),home=village(scene,obstacles,world)
const routes=makeRoutes(scene,world,rounds,obstacles,phone)
const ride=new Ride(world,obstacles,rounds)
const effects=makeEffects(scene),sound=new Sound()
let quality=1
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  camera.aspect=w/h
  camera.fov=60+clamp((1.52-camera.aspect)*20,0,24)
  camera.updateProjectionMatrix()
  const budget=phone?760000:2460000
  const ratio=min(devicePixelRatio,1.5,Math.sqrt(budget/(w*h)))*quality
  renderer.setDrawingBufferSize(w,h,ratio)
}
resize()
new ResizeObserver(resize).observe(canvas)
addEventListener('resize',resize)
const marker=group(scene),beacon=new Model(),halo=new Lights(),ring=new Model()
gift(beacon,0,-.9,0,2,0)
for(let i=0;i<12;i++)ring.ball('!ffde55',sin(i*PI/6)*1.9,cos(i*PI/6)*1.9,0,.098)
const present=beacon.mesh(marker)
ring.mesh(marker)
const compass=new Model()
compass.star('!ffda46',0,0,-.15,1.26)
const badge=compass.mesh(marker)
halo.add(0,0,1.26,6.2,'ffca3f');halo.build(marker)
const starShape=new Model()
starShape.star('!fff078',0,0,-.22,1.43)
const stars=Array.from({length:5},()=>{
  const mesh=starShape.mesh(scene),lights=new Lights()
  lights.add(0,0,.47,6,'ffb723');lights.build(mesh)
  return mesh
})
const parcels=[]
const wrapped=new Model()
gift(wrapped,0,0,0,1.12,0)
const parcel=wrapped.mesh()
function throwGift(target){
  const m=parcel.clone()
  scene.add(m)
  parcels.push({m,x:ride.x,y:ride.y+2,z:ride.z,target,age:0})
}
function deliveries(dt){
  for(let i=parcels.length-1;i>=0;i--){
    let p=parcels[i]
    p.age+=dt
    let k=min(1,p.age/.86)
    p.m.position.set(p.x+(p.target.x-p.x)*k,p.y*(1-k)+p.target.y*k+6*sin(PI*k),p.z+(p.target.z-p.z)*k)
    p.m.rotation.y=k*TAU
    if(k>=1){
      effects.burst(...p.m.position.toArray())
      scene.remove(p.m);parcels.splice(i,1)
    }
  }
}

const held=new Set()
let state='shop',clock=0,cycle=0,remaining=0,toastTime=0,hitTime=-10
let orbit=0,tilt=0,drag=null,intro=1,look=0,startedSound=false
const read=key=>{try{return localStorage.getItem('yllas-'+key)}catch{return null}}
const save=(key,v)=>{try{localStorage.setItem('yllas-'+key,v)}catch{}}
let audio=read('audio')!=='off'
const setSound=()=>{
  if(startedSound)audio=sound.enable(audio)
  el('sound').setAttribute('aria-pressed',String(audio))
}
setSound()
function unlock(){
  if(!startedSound){startedSound=true;setSound()}
}
window.addEventListener('keydown',unlock)
window.addEventListener('pointerdown',unlock)
function toggleSound(){
  audio=!audio;setSound();save('audio',audio?'on':'off')
}
el('sound').onclick=toggleSound

function write(id,text){
  if(el(id).textContent!==text)el(id).textContent=text
}
function toast(msg,duration=1.65){
  write('toast',msg);toastTime=clock+duration
}
const format=secs=>Math.floor(secs/60)+':'+String(Math.floor(secs%60)).padStart(2,'0')
let selection=0,priorState
function select(i){
  selection=(i+rounds.length)%rounds.length
  const {name,stops}=rounds[selection],best=Number(read('best-'+selection))
  write('number','Round '+(selection+1)+' of '+rounds.length+(best?'   ·   ✓ '+format(best):''))
  write('round',name)
  write('stops',stops.map(s=>s.name).join('  ·  '))
  write('launch',stops[0].kind==='peak'?'Fly the fells':'Start round')
  ride.reset(selection)
}
function release(){
  held.clear();touch.reset();drag=null
}
function resetView(){
  release()
  intro=1;orbit=look=tilt=0
  for(const p of parcels)scene.remove(p.m)
  parcels.length=0
  el('overlay').hidden=true;el('hud').hidden=false
  toastTime=-1
  sound.update(0,0,false)
}
function shop(){
  state='shop'
  resetView()
  el('hud').classList.add('choosing')
  el('shop').hidden=false
  select(selection)
}
function start(index){
  state='running'
  resetView()
  ride.reset(index)
  // Face the correct exit before inviting the player to accelerate.
  if(ride.target&&cos(ride.direction)<0){
    look=ride.heading=Math.PI;intro=0
  }
  el('hud').classList.remove('choosing')
  el('shop').hidden=true
  sound.cue('start')
  if(index<0)toast('Open the map to set a waypoint',4)
  else if(ride.target.kind==='peak')toast('Pass over each summit to check in',4)
}
el('prev').onclick=()=>select(selection-1)
el('next').onclick=()=>select(selection+1)
el('launch').onclick=()=>start(selection)
el('free').onclick=()=>start(-1)
function deliver(){
  if(state!=='running'||ride.mode!=='round')return
  const target=ride.target,peak=target.kind==='peak'
  if(!ride.deliver()){
    toast(peak?'Fly over the marked summit':'Get within 20 m of the gift marker')
    sound.cue('miss');return
  }
  if(peak)effects.burst(ride.x,ride.y+3,ride.z)
  else throwGift(target.building||{...target,y:height(target.x,target.z)+4})
  el('drop').hidden=true;sound.cue('deliver')
  toast(peak?target.name+'  ✓':'Present delivered!')
  if(!ride.target){
    state='celebrating';remaining=1.98;release()
    const key='best-'+ride.route,old=Number(read(key))
    save(key,old>0?min(old,ride.elapsed):ride.elapsed)
    sound.cue('win')
  }
}
function panel(won){
  state=won?'won':'paused'
  release()
  const index=ride.route,peaks=ride.stops[0]?.kind==='peak'
  write('chapter',won?rounds[index].name:'Äkäslompolo')
  write('heading',won?(peaks?'Seven fells!':'Kiitos, Santa!'):'Game paused')
  if(won){
    write('message',ride.delivered+(peaks?' summits visited':' presents delivered')+'  ·  '+ride.stars+' / 5 stars\nTime '+format(ride.elapsed)+'   ·   Best '+format(Number(read('best-'+index))))
  }else write('message',ride.mode==='return'?'Follow the arrow back to Jounin Kauppa.':ride.mode==='free'?'Free roam · Set a waypoint on the map.':peaks?'Visit all seven summits in order.':rounds[index].name+' · '+ride.delivered+' / '+ride.stops.length+' delivered')
  write('tips',(touchUI()?'Steer with the stick. Hold Fly or Land to change height. Tap Deliver near the gift marker.':desktopTips)+' The map and arrow follow trails on snow and point directly to your goal in flight.')
  el('tips').hidden=won
  write('continue',won?'Scenic return':'Resume')
  write('restart',won?'Instant return to shop':'Return to shop')
  el('overlay').hidden=false;el('hud').hidden=true
  sound.update(0,0,true)
  el('continue').focus({preventScroll:true})
}
function resume(){
  if(state==='won')ride.scenic()
  state='running';el('overlay').hidden=true;el('hud').hidden=false
  sound.update(ride.speed,ride.air,false)
}
function pause(){
  if(state==='running')panel(false)
  else if(state==='paused')resume()
}
function closeMap(){
  state=priorState;atlas.close()
  el('hud').hidden=false
  sound.update(ride.speed,ride.air,false)
}
const atlas=makeMap(world,closeMap,point=>{
  ride.waypoint=point&&{...point,name:'Waypoint'}
  toast(point?'Waypoint set':'Waypoint cleared')
  ride.navigate(true)
})
function toggleMap(){
  if(state==='map')return closeMap()
  if(state!=='running'&&state!=='shop')return
  release();priorState=state;state='map'
  sound.update(0,0,true)
  atlas.open(ride);el('hud').hidden=true
}
el('map').onclick=toggleMap
el('pause').onclick=pause
el('continue').onclick=resume
el('restart').onclick=shop
const gameKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyC','KeyE']
function press(code){
  if(state!=='running')return
  held.add(code)
  if(code==='KeyE')deliver()
}
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(gameKeys.includes(e.code)&&state==='running')e.preventDefault()
  if(e.repeat)return
  if(e.code==='Escape'||e.code==='KeyP')pause()
  if(e.code==='KeyM'||state==='map'&&e.code==='Escape')toggleMap()
  if(e.code==='KeyN')toggleSound()
  if(state==='shop'){
    if(e.code==='ArrowLeft')select(selection-1)
    if(e.code==='ArrowRight')select(selection+1)
    if(e.code==='Enter'&&!e.target.closest('button'))start(selection)
  }
  if(gameKeys.includes(e.code))press(e.code)
})
addEventListener('keyup',e=>held.delete(e.code))
function loseFocus(){
  held.clear();touch.reset();drag=null
  if(state==='running'&&ride.started)panel(false)
}
addEventListener('blur',loseFocus)
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus()})
el('drop').onclick=deliver
canvas.onpointerdown=e=>{
  if(drag)return
  drag=[e.clientX,e.clientY,e.pointerId]
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.[2])return
  orbit-=(e.clientX-drag[0])*.006
  tilt=clamp(tilt+(e.clientY-drag[1])*.003,-.22,.77)
  drag=[e.clientX,e.clientY,e.pointerId]
}
canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.[2])drag=null}

function simulate(dt){
  const on=(...codes)=>codes.some(c=>held.has(c)||touch.held(c))
  const {drive,turn}=touch.axis
  const keys={forward:drive>0||on('KeyW','ArrowUp'),back:drive<0||on('KeyS','ArrowDown'),
    right:on('KeyD','ArrowRight')||max(0,turn),left:on('KeyA','ArrowLeft')||max(0,-turn),fast:on('ShiftLeft','ShiftRight'),
    up:on('Space'),down:on('KeyC')}
  const prior=ride.air,fast=ride.boost
  const steps=Math.ceil(dt*90)
  for(let i=0;i<steps;i++)ride.step(dt/steps,keys)
  if(ride.mode==='return'&&ride.distance()<16){shop();return}
  if(ride.mode==='free'&&ride.distance()<10){
    ride.waypoint=null;ride.navigate(true);toast('Waypoint reached');sound.cue('star')
  }
  if(ride.ready&&ride.target.kind==='peak')deliver()
  if((ride.bump||ride.edge)&&clock>hitTime+3){
    hitTime=clock;toast(ride.edge?'Map edge · Turn back toward Ylläs':touchUI()?'Hold Fly to climb over':'Hold Space to fly over')
  }
  if(prior>0&&!ride.air)sound.cue('land')
  if(!fast&&ride.boost)sound.cue('boost')
  if(state==='running'&&ride.mode==='round')for(const star of ride.pickups){
    if(!star.collected&&ride.distance(star)<5&&abs(star.y-ride.y-2)<4.3){
      star.collected=true;ride.stars++
      effects.burst(star.x,star.y,star.z);sound.cue('star')
      toast('★  '+ride.stars+' / 5 stars',1.2)
    }
  }
}

function follow(dt){
  const {x,y,z,heading,air,speed}=ride
  if(ride.started&&!drag){
    intro=max(0,intro-dt*.88)
    orbit=angle(orbit)*Math.exp(-dt*3);tilt*=Math.exp(-dt*3)
  }
  look+=angle(heading-look)*(1-Math.exp(-dt*9))
  const start=intro*intro*(3-2*intro)
  const yaw=look+orbit+.27+.321*start
  const portrait=clamp((1.38-camera.aspect)/.84)
  const a=clamp(air/13)*(1-clamp((92-ride.distance())/50)),radius=10.23+start*(1.15+6.5*portrait)+min(2.4,abs(speed)*.056)
  let lift=4.49+start*(.92+2.2*portrait)+(1-start)*1.45-a*.63
  if(air>0)lift+=clamp(air/20)*(1-a)*4
  // Orbit around the middle of the team so the front pair stays in frame.
  const free=clamp(abs(angle(orbit))*1.5)
  const px=x+3.14*sin(heading)*free,pz=z-3.14*cos(heading)*free
  let distance=radius
  const cx=px-sin(yaw)*distance,cz=pz+cos(yaw)*distance
  // Pull above nearby roofs when orbiting or reversing between buildings.
  for(const o of obstacles.near(cx,cz)){
    if(abs(o.x-cx)>9||abs(o.z-cz)>9)continue
    const d=Math.hypot(o.x-cx,o.z-cz)
    if(d<o.r+2)lift=max(lift,(o.h+height(o.x,o.z)-y+1.5)*clamp((o.r+2-d)/2))
  }
  lift=max(lift,height(cx,cz)-y+2)
  const pitch=clamp(Math.atan2(lift,radius)+tilt,.15,1.38)
  const length=Math.hypot(radius,lift)
  distance=cos(pitch)*length
  camera.position.set(px-sin(yaw)*distance,y+sin(pitch)*length,pz+cos(yaw)*distance)
  camera.rotation.set(-pitch+(.28+(.04-portrait*.237-.077*clamp((camera.aspect-1.95)*2))*start-.021*a)*(1-free)+.067*free,-yaw+(.114+(.195+.045*portrait)*start)*(1-free),0)
  camera.updateMatrixWorld()
}
const places=[world.home,...world.places,...world.peaks]
function updateHud(){
  const {air,started,speed,mode,target}=ride
  const choosing=state==='shop',peak=ride.stops[0]?.kind==='peak',round=mode==='round'
  let place='Ylläs',region='Finnish Lapland',closest=115
  for(const p of places){
    const d=ride.distance(p)
    if(d>=closest)continue
    closest=d
    place=p===world.home?'Äkäslompolo':p.name
    region=p===world.home?'Jounin Kauppa':p.kind==='peak'?Math.round(height(p.x,p.z)*7.5+200)+' m summit':p.kind==='lake'?'Frozen lake':'Ylläs · Lapland'
  }
  write('place',place);write('region',region)
  write('destination',target?.name||(round?'Round complete':'Free roam'))
  write('progress',round?ride.delivered+' / '+ride.stops.length+(peak?' summits':' delivered')+'  ·  '+format(ride.elapsed):mode==='return'?'Scenic return':target?'Free roam':'Explore Ylläs')
  el('drop').hidden=choosing||!ride.ready||peak
  el('giftButton').classList.toggle('ready',!!ride.ready&&!peak)
  el('giftButton').hidden=!round||peak
  el('toast').hidden=choosing||clock>toastTime||ride.ready
  el('stats').hidden=!started
  el('hud').classList.toggle('moving',started)
  if(started){
    write('speed',Math.round(abs(speed)*3.6)+' km/h')
    write('altitude',ride.trail?'Track +20%':Math.round(air)+' m')
    write('stars',round?'★ '+ride.stars+'/5':air>1?'Flying':'Snow')
  }
  const bearing=el('bearing')
  bearing.hidden=!target||choosing
  if(target&&!choosing){
    el('pointer').style.transform='rotate('+(ride.direction-ride.heading-orbit)+'rad)'
    const text=Math.round(ride.distance())+' m'
    if(bearing.lastElementChild.textContent!==text)bearing.lastElementChild.textContent=text
  }
}
function draw(dt){
  const {x,y,z,speed,air,heading,steer,slope,boost,target}=ride
  const root=team.root
  root.position.set(x,y,z);root.rotation.y=-heading
  team.update(dt,abs(speed),air,steer,slope)
  follow(dt)
  land(camera,cycle,clock)
  home(clock,camera)
  routes.update(camera,clock)
  const show=state!=='shop'
  marker.visible=show&&!!target&&ride.distance()<280
  if(marker.visible){
    present.visible=ride.mode==='round'&&target.kind!=='peak'
    badge.visible=!present.visible
    marker.position.set(target.x,height(target.x,target.z)+13+.55*sin(3*clock),target.z)
    marker.rotation.y=Math.atan2(camera.position.x-target.x,camera.position.z-target.z)
    marker.scale.setScalar(clamp(ride.distance()/34,1,3))
  }
  for(const star of stars)star.visible=false
  if(show&&ride.mode==='round')ride.pickups.forEach((p,i)=>{
    const star=stars[i]
    star.visible=!p.collected&&ride.distance(p)<168
    if(star.visible){
      star.position.set(p.x,p.y+.21*sin(clock*3+i),p.z)
      star.rotation.y=-ride.heading+.81*sin(clock*2+i)
    }
  })
  deliveries(dt)
  effects.update(dt,root,speed,air,boost)
  sound.update(speed,air,false)
  updateHud()
  render(scene,camera)
}
let last=performance.now(),frames=0,frameTime=0,deadline=last
function frame(now){
  requestAnimationFrame(frame)
  // Keep high-refresh displays close to 60 renders per second.
  if(now<deadline-1)return
  deadline=Math.max(deadline+1000/60,now+1)
  const elapsed=(now-last)*.001;last=now
  if(state==='paused'||state==='won'||state==='map')return
  const dt=clamp(elapsed,0,.1)
  clock+=dt
  cycle+=dt
  if(state==='running')simulate(dt)
  else if(state==='celebrating'){
    remaining-=dt
    if(remaining<=0){panel(true);return}
  }
  draw(dt)
  // Adjust pixel count if sustained frame times exceed the 60 Hz budget.
  if(elapsed>0&&elapsed<.24){frames++;frameTime+=elapsed}
  if(frames>=60||frameTime>=1.5){
    const fps=frames/frameTime
    if(fps<52&&quality>.67){quality=max(.64,quality-.12);resize()}
    else if(fps>58&&quality<.98){quality=min(1,quality+.06);resize()}
    frames=frameTime=0
  }
}
shop()
draw(0)
el('loader').hidden=true;el('hud').hidden=false
requestAnimationFrame(frame)
