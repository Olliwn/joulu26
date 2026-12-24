import {clamp,sin,cos,abs,max,min} from './graphics.js'
import {height,cities} from './land.js'

export const range=20
export const angle=a=>Math.atan2(sin(a),cos(a))
export class Ride{
  constructor(obstacles,stops){
    this.obstacles=obstacles
    this.stops=stops
    this.reset(0)
  }
  reset(route){
    Object.assign(this,{route,x:0,z:0,y:0,air:0,heading:0,elapsed:0,speed:0,steer:0,
      climbing:0,slope:0,started:false,delivered:0,stars:0,boost:false,bump:false})
    const {x,z}=cities[route]
    this.bearing=Math.atan2(x,-z)
    this.pickups=Array.from({length:5},(_,i)=>{
      const t=.183+i*.147
      return {x:x*t,y:height(x*t,z*t)+[2,10,21,12,2][i],z:z*t,collected:false}
    })
  }
  distance(target=this.target){return Math.hypot(target.x-this.x,target.z-this.z)}
  get target(){return this.stops[this.route][this.delivered]}
  get ready(){return this.target&&this.distance()<=range}
  get direction(){
    const city=cities[this.route]
    const p=this.distance(city)<79?this.target:city
    return Math.atan2(p.x-this.x,this.z-p.z)
  }
  step(dt,keys){
    const drive=+keys.forward-keys.back, wheel=+keys.right-keys.left,rise=+keys.up-keys.down
    if(drive||wheel||rise)this.started=true
    if(!this.started)return
    this.elapsed+=dt
    this.steer+=(wheel-this.steer)*min(1,dt*10)
    this.heading+=this.steer*dt*(1.88-min(.79,abs(this.speed)*.019))
    this.boost=keys.fast&&drive>0
    const city=cities[this.route],inTown=this.distance(city)<64
    // A gentle steering assist in the lantern lanes leaves the player free to turn away.
    if(!wheel&&drive===1&&abs(angle(this.bearing-this.heading))<.16){
      const central=angle(this.bearing-this.heading)
      const drift=this.x*cos(this.bearing)+this.z*sin(this.bearing)
      this.heading+=(central-clamp(drift*.022,-.11,.11))*dt*3.6
    }
    let limit=this.boost?55:26
    if(inTown&&!this.boost)limit=this.ready?9:15
    const goal=drive>0?limit:drive<0?-11:0
    this.speed+=(goal-this.speed)*min(1,dt*(drive?2.72:5.2))
    if(abs(this.speed)<.01)this.speed=0
    const dx=sin(this.heading),dz=-cos(this.heading)
    let x=this.x+this.speed*dt*dx,z=this.z+this.speed*dt*dz
    this.climbing+=(rise*(this.boost?23:14)-this.climbing)*min(1,dt*7.4)
    this.air=clamp(this.air+this.climbing*dt,0,52)
    this.bump=false
    // Check along the length of the team. The runners can skim over rooftops.
    for(const obj of this.obstacles){
      if(abs(obj.x-x)>18||abs(obj.z-z)>18||this.air>=obj.h+.15)continue
      const along=clamp((obj.x-x)*dx+(obj.z-z)*dz,-.94,5.74)
      const dist=Math.hypot(obj.x-x-dx*along,obj.z-z-dz*along)
      if(dist>obj.r+1.24)continue
      if(this.air>obj.h-.7){this.air=obj.h+.15;continue}
      if((dx*(obj.x-x)+dz*(obj.z-z))*this.speed<=0)continue
      x=this.x;z=this.z;this.speed=0;this.bump=true;break
    }
    if(Math.hypot(x,z)>719){
      const r=Math.hypot(x,z)
      x*=718.95/r;z*=718.95/r
      this.speed=0;this.bump=true
    }
    this.x=x;this.z=z
    const base=height(x,z)
    const ahead=height(x+dx*7,z+dz*7)
    this.y=base+this.air
    const pitch=clamp((ahead-base)/7,-.39,.39)*(1-clamp(this.air/6))
    this.slope+=(pitch+clamp(this.climbing*.012,-.105,.18)*(this.air>.2&&this.air<51?1:0)-this.slope)*min(1,dt*9)
  }
}
