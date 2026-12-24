import {clamp,sin,cos,abs,max,min} from './graphics.js'
import {X,Z} from './world.js'

export const range=20
export const angle=a=>Math.atan2(sin(a),cos(a))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export class Ride{
  constructor(world,obstacles,rounds){
    Object.assign(this,{world,obstacles,rounds})
    this.reset(-1)
  }
  reset(route){
    const {home,height}=this.world
    Object.assign(this,{route,x:home.x,z:home.z,y:height(home.x,home.z),air:0,heading:0,elapsed:0,speed:0,steer:0,
      climbing:0,slope:0,started:false,delivered:0,stars:0,boost:false,bump:false,trail:false,edge:false,
      waypoint:null,mode:route<0?'free':'round',stops:this.rounds[route]?.stops||[],pickups:[]})
    // Put one collectible partway along each of the first five legs.
    for(let i=0;i<min(5,this.stops.length);i++){
      const a=this.stops[i-1]||home,b=this.stops[i]
      const points=b.kind==='peak'?[a,b]:[a,...this.world.route(a,b)]
      const lengths=points.slice(1).map((p,j)=>distance(points[j],p))
      let left=lengths.reduce((a,b)=>a+b,0)*.52,j=0
      while(j<lengths.length-1&&left>lengths[j])left-=lengths[j++]
      const u=left/(lengths[j]||1),p=points[j],q=points[j+1]
      const x=p.x+(q.x-p.x)*u,z=p.z+(q.z-p.z)*u
      this.pickups.push({x,z,y:height(x,z)+(b.kind==='peak'?16:2),collected:false})
    }
    this.navigate(true)
  }
  distance(p=this.target){return p?distance(this,p):Infinity}
  get target(){
    if(this.mode==='free')return this.waypoint
    if(this.mode==='return')return this.world.home
    return this.stops[this.delivered]
  }
  get ready(){return this.mode==='round'&&this.distance()<=range}
  deliver(){
    if(!this.ready)return false
    this.delivered++
    this.navigate(true)
    return true
  }
  scenic(){
    this.mode='return'
    this.speed=0;this.boost=false
    this.navigate(true)
  }
  navigate(force=false){
    const dest=this.target
    if(!dest){this.path=[];return}
    const direct=this.air>2||dest.kind==='peak'||this.distance()<28
    if(direct){this.path=[dest];this.direct=true;return}
    // Once past the last junction keep pointing at the hut, even on long
    // off-trail legs where re-snapping would send the sleigh back uphill.
    if(force||this.direct||(this.path.length>1&&!this.reroute&&this.distance(this.path[0])>24)){
      this.path=this.world.route(this,dest)
      this.direct=false
      this.reroute=.8
    }
    while(this.path.length>1&&this.distance(this.path[0])<10)this.path.shift()
  }
  get direction(){
    const p=this.path[0]||this.target
    return Math.atan2(p.x-this.x,this.z-p.z)
  }
  step(dt,keys){
    const drive=+keys.forward-keys.back,wheel=+keys.right-keys.left,rise=+keys.up-keys.down
    if(drive||wheel||rise)this.started=true
    if(!this.started)return
    if(this.mode==='round'&&this.target)this.elapsed+=dt
    this.steer+=(wheel-this.steer)*min(1,dt*10)
    this.heading+=this.steer*dt*(1.88-min(.79,abs(this.speed)*.019))
    this.boost=keys.fast&&drive>0
    const lane=this.air<.5&&this.world.nearest(this.x,this.z,4)
    this.trail=lane?.kind==='trail'
    if(this.trail&&!wheel&&drive>0){
      let bearing=Math.atan2(lane.dx,-lane.dz)
      if(cos(bearing-this.heading)<0)bearing+=Math.PI
      const drift=(this.x-lane.x)*cos(bearing)+(this.z-lane.z)*sin(bearing)
      const delta=angle(bearing-this.heading)
      if(abs(delta)<.62)this.heading+=(delta-drift*.079)*dt*3.6
    }
    let limit=(this.boost?55:26)*(this.trail?1.2:1)
    if(this.ready&&!this.boost&&this.target.kind!=='peak')limit=12
    const goal=drive>0?limit:drive<0?-11:0
    this.speed+=(goal-this.speed)*min(1,dt*(drive?2.72:5.2))
    if(abs(this.speed)<.01)this.speed=0
    const dx=sin(this.heading),dz=-cos(this.heading)
    let x=this.x+this.speed*dt*dx,z=this.z+this.speed*dt*dz
    this.climbing+=(rise*(this.boost?23:14)-this.climbing)*min(1,dt*7.4)
    this.air=clamp(this.air+this.climbing*dt,0,120)
    this.bump=false
    // Check along the length of the team. The runners can skim over rooftops.
    for(const obj of this.obstacles.near(x,z)){
      if(abs(obj.x-x)>18||abs(obj.z-z)>18||this.air>=obj.h+.15)continue
      const along=clamp((obj.x-x)*dx+(obj.z-z)*dz,-.94,5.74)
      const dist=Math.hypot(obj.x-x-dx*along,obj.z-z-dz*along)
      if(dist>obj.r+1.24)continue
      if(this.air>obj.h-.7){this.air=obj.h+.15;continue}
      if((dx*(obj.x-x)+dz*(obj.z-z))*this.speed<=0)continue
      x=this.x;z=this.z;this.speed=0;this.bump=true;break
    }
    this.edge=abs(x)>X-38||abs(z)>Z-38
    x=clamp(x,-X,X);z=clamp(z,-Z,Z)
    const {height}=this.world
    this.reroute=max(0,this.reroute-dt)
    this.x=x;this.z=z
    this.navigate()
    const base=height(x,z)
    const ahead=height(x+dx*7,z+dz*7)
    this.y=base+this.air
    const pitch=clamp((ahead-base)/7,-.39,.39)*(1-clamp(this.air/6))
    this.slope+=(pitch+clamp(this.climbing*.012,-.105,.18)*(this.air>.2&&this.air<119?1:0)-this.slope)*min(1,dt*9)
  }
}
