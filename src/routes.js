import {T,Model,Lights,Shadows,group,label,PI,TAU,sin,cos,rgb,random,clamp} from './graphics.js'
import {pine,house} from './village.js'

const snow='f0f8ff',wood='713943',dark='452937',amber='!ffe47e',gold='ffc654'
const walls=['b23f34','c58443','31696c','74413d','7c5268']
const sq=(x,z)=>x*x+z*z
const key=(i,j)=>i*65536+j
const outsideHub=(world,x,z)=>sq(world.home.x-x,world.home.z-z)>43*43

// Draw one batch per model, regardless of the number of visible copies.
function instances(scene,build,capacity){
  const b=new Model()
  build(b)
  const source=b.mesh()
  const mesh=new T.InstancedMesh(source.geometry,source.material,capacity)
  mesh.count=0
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const matrix=new T.Matrix4()
  return {
    clear(){mesh.count=0},
    put(x,y,z,a=0,s=1){
      if(mesh.count>=capacity)return
      const u=cos(a)*s,v=sin(a)*s
      matrix.set(u,0,v,x, 0,s,0,y, -v,0,u,z, 0,0,0,1)
      mesh.setMatrixAt(mesh.count++,matrix)
    },
    commit(){
      mesh.visible=mesh.count>0
      if(!mesh.visible)return
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}

// Sparse spatial mask for lift clearings, wide ski runs and building footprints.
function clearings(){
  const zones=new Map()
  return {
    add(x,z,r){
      for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)
        for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++){
          const k=key(i,j)
          if(!zones.has(k))zones.set(k,[])
          zones.get(k).push({x,z,r2:r*r})
        }
    },
    has(x,z){
      const list=zones.get(key(Math.floor(x/16),Math.floor(z/16)))
      if(list)for(const p of list)if(sq(x-p.x,z-p.z)<p.r2)return true
      return false
    }
  }
}

function fir(b,layers,sides){
  // Open, nested cones are enough for distant snowy silhouettes.
  function cone(y,h,r,color){
    const top=b.vertices.length/3
    b.vertices.push(0,y+h,0)
    b.colors.push(...rgb(color))
    for(let i=0;i<sides;i++){
      const a=i*TAU/sides+y
      b.vertices.push(r*sin(a),y,r*cos(a))
      b.colors.push(...rgb(color))
      b.triangles.push(top,top+1+i,top+1+(i+1)%sides)
    }
  }
  for(let j=0;j<layers;j++){
    const t=j/(layers-1),y=.105+.537*t,h=.35+(.9-.35-y)*(.32*(4-layers)),r=.245-.143*t
    cone(y,h,r,'103c4c')
    cone(y+.064,h-.04,r*.94,['bad5f2','d3e6fd','e9f6ff','f2faff'][j])
  }
}
function birch(b){
  const bark='e8dfcf'
  b.rod(bark,[0,-.22,0],[.16,5.92,.12],.216,.077,6)
  for(let j=0;j<5;j++){
    const d=j%2?1:-1,h=1.94+j*.761
    const x=d*(1.441-.162*j),z=.64*sin(j*2)
    b.rod('8d7b83',[.083,h,0],[x,h+1.23,z],.087,.041,5)
    b.rod(bark,[x,h+1.23,z],[x+.168*d,h+2.16,z+.28],.05,.012,5)
    b.rod(snow,[.16*d,h+.261,.02],[x,h+1.268,z],.068,.034,5)
    b.ball('463b49',.111*d+.061,h-.6,.132,.103,.053,.095,null,5)
  }
}
function boulder(b){
  b.ball('657188',0,.21,0,1.35,.83,1.11,null,7)
  b.ball(snow,0,.64,.038,1.21,.52,1.08,null,7)
  b.ball('8497ac',.754,.086,.871,.786,.552,.632,null,6)
  b.ball(snow,.703,.399,.83,.772,.341,.61,null,6)
}

function chalet(b,i,detail){
  b.box(dark,0,-.63,0,7.54,2.24,5.956)
  b.box(walls[i],0,1.786,0,7.5,3.48,5.9)
  b.box(dark,0,3.437,0,5.48,5.48,5.89,[0,0,PI/4])
  b.box(wood,2.53,5,-.92,.882,2.974,.889)
  for(const d of [-1,1]){
    b.box('e7f4ff',2.152*d,5.36,0,6.5,.405,7.143,[0,0,-d*PI/4])
    b.box(amber,2.309*d,1.878,2.98,1.501,1.46,.105)
    b.box('!ffb74d',3.776*d,1.876,.294,.123,1.46,1.723)
  }
  if(!detail)return
  b.box(snow,2.53,6.57,-.92,1.014,.244,1.042)
  b.box(dark,0,1.356,3,1.51,2.712,.114)
  b.box(amber,0,1.919,3.083,.82,.642,.076)
  b.box(snow,0,.156,3.406,2.276,.28,.832)
  b.box(amber,0,4.874,3,1.216,1.326,.147)
  b.box(wood,0,4.874,3.09,.132,1.416,.108)
  for(const d of [-1,1]){
    const x=2.309*d
    b.box('ffdea4',3.638*d,1.883,2.958,.278,3.65,.174)
    b.box('ffdea4',x,1.828,3.077,.118,1.699,.101)
    b.box('ffdea4',x,1.983,3.072,1.742,.101,.093)
    b.box(snow,x,1.113,3.124,1.892,.187,.439)
    b.box('f1c393',3.839*d,1.881,.283,.097,1.576,.114)
    b.box('f1c393',3.84*d,2.026,.283,.095,.098,1.765)
    b.box('cf4632',x,.798,3.032,1.871,.548,.223)
    b.box('f7ce96',2.14*d,4.952,3.441,6.153,.235,.23,[0,0,-d*PI/4])
  }
}

function lantern(b){
  b.tube(wood,0,1.59,0,.158,.101,3.588,6)
  b.tube('2c3852',0,3.337,0,.187,.387,.281,6)
  b.tube(amber,0,3.79,0,.279,.364,.683,6)
  b.tube('20344d',0,4.221,0,.495,.193,.297,6)
  b.tube(snow,0,4.282,0,.461,.189,.293,6)
}
function signpost(b){
  b.box(wood,0,1.506,0,.205,3.541,.215)
  b.box('19475a',0,2.845,0,2.535,.742,.266)
  b.box(snow,0,3.235,0,2.651,.149,.322)
  b.box('a03336',0,1.931,0,1.793,.557,.261)
  // Snowflake on blue, with arrows pointing along the trail in both directions.
  for(const d of [-1,1]){
    for(let i=0;i<3;i++)b.box(amber,0,2.84,d*.15,.066,.526,.035,[0,0,i*PI/3])
    for(const e of [-1,1]){
      b.box(snow,d*.903,2.84+.104*e,0,.394,.087,.369,[0,0,-d*e*.687])
      b.box(snow,e*.322,1.949,d*.145,.492,.083,.04,[0,0,e*.332])
    }
  }
}
function gate(b,c){
  for(let j=0;j<2;j++)b.tube(c,j*.665,.88,0,.055,.05,2.238,5)
  b.box(c,.33,1.579,0,.687,.661,.061)
  b.box(snow,.331,1.586,0,.697,.099,.073)
}
function tower(b){
  b.tube('44627a',0,4.068,0,.349,.196,8.754,7)
  b.box('334c67',0,8.249,0,4.772,.252,.353)
  for(const d of [-1,1]){
    b.rod('345471',[0,6.853,0],[d*1.75,8.181,0],.106,.106,5)
    b.box(snow,1.825*d,8.497,0,.831,.184,1.277)
  }
  b.tube('e34f3c',0,.748,0,.422,.422,1.595,7)
}
function gondola(b){
  b.box('433648',0,-.698,0,.105,1.425,.094)
  b.box('ee3228',0,-2.043,0,1.915,1.535,1.881)
  b.box('2a485e',0,-1.916,0,1.964,.856,1.925)
  b.box(snow,0,-1.259,0,2.035,.18,2.029)
  for(const d of [-1,1]){
    b.box('!ffce72',d*.473,-1.925,0,.715,.567,1.947)
    b.box('!ffd579',0,-1.925,d*.475,1.987,.568,.699)
  }
}

// Distinct delivery silhouettes. Timber wings flank the glazed visitor centre,
// red cable terminals mark the ski bases, and a windsock flies above each cairn.
function resort(b,l,visitor,north){
  const trim=visitor?'a15137':north?'206e78':'bf3535'
  b.box(dark,0,1.747,0,12.6,5.741,7)
  for(const d of [-1,1]){
    const x=4.224*d
    b.box(trim,x,2.511,.389,4.711,5.049,7.307)
    for(let j=0;j<4;j++){
      b.box('!ffbc4b',x+(j-1.5)*1.072,2.451,4.051,.813,3.142,.103)
      b.box(wood,x+(j-1.5)*1.072,2.72,4.137,.824,.131,.089)
      b.box(amber,d*6.603,2.7,1.873-j*1.303,.126,2.508,.862)
    }
    b.box(wood,x,4.332,4.208,4.754,.413,.665)
    b.box(snow,x,5.287,.258,5.588,.431,8.685,[0,0,-d*.169])
    b.box(snow,d*1.777,6.309,.635,5.064,.438,9.082,[0,0,-d*PI/4])
    b.box(trim,d*1.79,5.992,4.919,5.024,.271,.354,[0,0,-d*PI/4])
    for(let j=1;j<=7;j++){
      const t=j*.433,c=['!ff663d','!ffdd69','!50ffb4'][j%3]
      b.ball(c,d*t,7.78-t,5.152,.103,.121,.101,null,6)
      l.add(d*t,7.78-t,5.173,.942,c)
    }
    b.box(wood,d*2.526,2.257,4.687,.307,4.609,.316)
    b.box(amber,d*.683,1.498,3.926,1.24,2.991,.147)
    b.box(wood,d*.688,.66,4.022,1.306,1.261,.108)
    b.tube('37526a',d*6.925,3.434,4.201,.078,.078,7.005,6)
    b.box(trim,d*7.406,5.614,4.201,.93,2.111,.081)
    b.star('!fff2ad',d*7.406,6,4.255,.362)
    l.add(x,2.488,4.4,4.513)
  }
  b.box('71382b',0,4.493,0,4.817,4.817,7.5,[0,0,PI/4])
  b.box('133e4c',0,4.038,4.864,6.403,1.142,.268)
  b.star(gold,0,5.979,3.918,.789)
  if(visitor){
    for(let i=-2;i<=2;i++){
      b.box('995236',i*2.613,2.653,-3.592,.37,5.314,.387)
      b.box(amber,i*2.613,2.431,-3.551,2.077,2.074,.114)
    }
  }else{
    b.tube('563943',0,6.607,-2.515,.196,.183,7.008,7)
    b.box(trim,1.24,9.223,-2.515,2.544,1.503,.095)
    b.box(snow,1.254,9.423,-2.513,2.542,.295,.119)
    b.star('!ffdc53',0,10.296,-2.515,.417)
  }
}
function kota(b,l){
  b.tube('794233',0,.848,0,4.558,4.054,3.20,10)
  b.tube('503539',0,4.714,0,4.861,.651,4.907,10)
  b.tube(snow,0,5.062,0,4.832,.65,4.88,10)
  b.tube(dark,0,7.517,0,.438,.438,1.631,8)
  b.tube('623747',0,8.378,0,.782,0,.578,8)
  for(let i=0;i<10;i++)b.at(0,0,0,(i+.5)*TAU/10,()=>{
    b.box(amber,0,1.46,4.029,1.277,.825,.102,[-.128,0,0])
    b.box(dark,0,1.487,4.113,.1,1.046,.131)
    b.rod('81553b',[0,2.651,4.676],[0,7.396,.644],.076,.076,5)
  })
  b.box(dark,0,1.491,4.09,2.497,3.202,1.416)
  b.box('a85932',0,1.372,4.806,1.747,2.787,.193)
  b.box(amber,0,1.943,4.926,1.006,.731,.107)
  b.box(snow,0,3.145,4.244,3.27,.411,2.521)
  l.add(0,2,5.13,3.507)
}
function summit(b,l){
  for(let i=0;i<3;i++){
    b.ball('737896',0,.416+.52*i,0,2.04-i*.48,.786,1.768-i*.356,[0,i*1.28,0],7)
    b.ball(snow,0,.813+.52*i,0,1.898-i*.454,.529,1.681-i*.344,[0,i*1.28,0],7)
  }
  b.tube(wood,0,3.572,0,.129,.114,6.933,7)
  b.box('30585a',0,3.862,0,5.01,1.003,.386)
  b.box(snow,0,4.42,0,5.216,.222,.488)
  b.ball(amber,0,7.199,0,.223)
  for(let i=0;i<5;i++){
    b.rod(i%2?snow:'fa343e',[i*.464,6.461-i*.095,0],[(i+1)*.464,6.366-i*.095,0],.457-i*.057,.4-i*.057,9)
  }
  l.add(0,7.21,0,1.612)
}

function landmarks(scene,world,rounds,mask,obstacles){
  const places=[],signs=[]
  const targets=[...rounds.flatMap(r=>r.stops),...world.peaks.map(p=>({...p,kind:'peak'}))]
  for(const stop of targets){
    if(!outsideHub(world,stop.x,stop.z))continue
    const previous=places.find(p=>sq(p.stop.x-stop.x,p.stop.z-stop.z)<11*11)
    if(previous){stop.building=previous.stop.building;continue}
    const name=stop.name,peak=stop.kind==='peak',visitor=/kellokas/i.test(name)
    const base=/ylläs (north|south)|ski resort|sport resort/i.test(name)
    const hut=stop.kind==='hut'||/kotamaja/i.test(name)
    const r=peak?2.09:base||visitor?7.141:hut?4.56:4.745
    let x=stop.x,z=stop.z
    // If a map point sits on a trail, put the structure beside it without
    // changing the delivery coordinate. Prefer the side with more clearance.
    const road=world.nearest(x,z,25)
    const margin=r+4.8
    if(road&&road.distance<margin){
      let best=-Infinity,site=null
      for(let i=0;i<16;i++){
        const a=i*TAU/16,u=road.x+margin*sin(a),v=road.z+margin*cos(a)
        if(world.water(u,v)||!outsideHub(world,u,v)||sq(x-u,z-v)>13*13)continue
        const d=world.nearest(u,v,margin)?.distance??margin
        const score=d-.011*sq(x-u,z-v)-(mask.has(u,v)?8:0)
        if(score>best){best=score;site={x:u,z:v}}
      }
      if(site)({x,z}=site)
    }
    const y=world.height(x,z),p=group(scene,x,y,z),b=new Model(),l=new Lights()
    const toward=world.nearest(x,z,32)||world.home
    p.rotation.y=Math.atan2(toward.x-x,toward.z-z)
    let h=8.69,signY=4.02,signZ=5.035,width=6
    if(peak){
      summit(b,l);h=7.34;signY=3.87;signZ=.216;width=4.61
    }else if(base||visitor){
      resort(b,l,visitor,/north/i.test(name))
      h=visitor?8.41:10.63
    }else if(hut){
      kota(b,l);signY=2.936;signZ=5.542;width=4.036
      b.box('244342',0,2.935,5.386,4.416,.799,.269)
    }else{
      house(p,0,0,0,1,places.length%5)
      b.box('51383a',0,-.664,0,9.073,1.618,7.051)
      b.box('254044',0,3.856,4.069,5.193,.864,.283)
      signY=3.856;signZ=4.247;width=4.903
      if(/savottamuseo/i.test(name)){
        for(let i=0;i<4;i++)for(let j=0;j<4-i;j++){
          const u=5.231+.639*j+.32*i,v=.371+.532*i
          b.rod('703b30',[u,v,-2.56],[u,v,2.586],.346,.346,8)
          b.rod('e99950',[u,v,2.59],[u,v,2.643],.278,.278,8)
        }
      }
    }
    b.mesh(p);l.build(p)
    signs.push({parent:p,name,signY,signZ,width,mesh:null})
    stop.building={x,y:y+h,z}
    const roadDist=world.nearest(x,z,r+3)?.distance??r+3
    if(roadDist>3.5)obstacles.add({x,z,r:Math.min(r,roadDist-3),h})
    mask.add(x,z,r+4.12)
    places.push({stop,root:p})
  }
  return cam=>{
    for(const {root} of places)root.visible=root.position.distanceToSquared(cam)<310*310
    // Keep only local place-name textures in memory on longer flights.
    if(typeof document==='undefined')return
    for(const sign of signs){
      const {parent,name,signY,signZ,width}=sign
      const d=parent.position.distanceToSquared(cam)
      if(!sign.mesh&&d<108*108){
        label(parent,name,0,signY,signZ,width,width*.199,138)
        sign.mesh=parent.children.at(-1)
      }
      if(!sign.mesh)continue
      sign.mesh.visible=d<79*79
      if(d>235*235){
        const {geometry,material}=sign.mesh
        geometry.dispose();material.map.dispose();material.dispose()
        parent.remove(sign.mesh)
        sign.mesh=null
      }
    }
  }
}

// Space objects by travelled distance, independently of how the original trail
// was digitised. Curved segments share the distance remaining to the next sample.
function along(points,step,start,emit){
  let next=start
  for(let j=1;j<points.length;j++){
    const [x,z]=points[j-1],dx=points[j][0]-x,dz=points[j][1]-z,d=Math.hypot(dx,dz)
    if(d<.001)continue
    while(next<d){
      emit(x+dx*next/d,z+dz*next/d,Math.atan2(dx,dz))
      next+=step
    }
    next-=d
  }
}
function trails(scene,world,mask,add){
  const ends=new Map(),fixtures=clearings(),lifts=[]
  const cars=instances(scene,gondola,146)
  for(const {points,kind,lit} of world.tracks){
    if(points.length<2)continue
    if(kind==='slope'||kind==='lift'){
      along(points,6,0,(x,z)=>mask.add(x,z,kind==='lift'?5.82:9.925))
    }
    if(kind==='lift'){
      const pylons=[],b=new Model()
      along(points,32,0,(x,z)=>pylons.push({x,z,y:world.height(x,z)+8.596}))
      const [ex,ez]=points.at(-1),prev=pylons.at(-1)
      if(!prev||pylons.length===1&&sq(prev.x-ex,prev.z-ez)<13*13)continue
      if(sq(prev.x-ex,prev.z-ez)<14*14)pylons.pop()
      pylons.push({x:ex,z:ez,y:world.height(ex,ez)+8.596})
      const lines=[[],[]]
      let len=0
      for(let i=0;i<pylons.length;i++){
        const {x,y,z}=pylons[i]
        const a=pylons[Math.max(i-1,0)],c=pylons[Math.min(i+1,pylons.length-1)]
        const yaw=Math.atan2(c.x-a.x,c.z-a.z)
        if(i)len+=Math.hypot(x-a.x,z-a.z,y-a.y)
        add('tower',x,y-8.596,z,yaw)
        for(const [j,d] of [[0,-1],[1,1]])lines[j].push({
          x:x+cos(yaw)*1.825*d,y,z:z-sin(yaw)*1.825*d,len,yaw
        })
      }
      for(const line of lines)b.line('334965',line.map(p=>[p.x,p.y,p.z]),.047,4)
      const wire=b.mesh(scene)
      wire.geometry.computeBoundingSphere()
      lifts.push({lines,wire,len,count:Math.max(1,Math.round(len/61))})
    }else if(kind==='slope'){
      let n=0
      along(points,34,9,(x,z,a)=>{
        const d=n++%2?-5.49:5.49,u=x+d*cos(a),v=z-d*sin(a)
        if(outsideHub(world,u,v)&&!fixtures.has(u,v)){
          add(d<0?'red':'blue',u,world.height(u,v),v,a)
          fixtures.add(u,v,6)
        }
      })
    }else{
      if(kind!=='link')for(const j of [0,points.length-1]){
        const [x,z]=points[j],k=key(Math.round(x/7),Math.round(z/7))
        const [u,v]=points[j?j-1:1]
        if(!ends.has(k))ends.set(k,{x,z,a:Math.atan2(u-x,v-z),n:0})
        ends.get(k).n++
      }
      if(lit)along(points,25,5,(x,z,a)=>{
        const u=x+cos(a)*5.656,v=z-sin(a)*5.656
        if(!outsideHub(world,u,v)||fixtures.has(u,v)||world.nearest(u,v,3.825))return
        add('lamp',u,world.height(u,v),v,a)
        fixtures.add(u,v,14)
      })
    }
  }
  const signs=clearings()
  for(const {x,z,a,n} of ends.values()){
    if(n<2||signs.has(x,z))continue
    for(const d of [-1,1]){
      const u=x+d*5.958*cos(a),v=z-d*5.958*sin(a)
      if(!outsideHub(world,u,v)||world.nearest(u,v,4.791))continue
      add('sign',u,world.height(u,v),v,a+d*PI/2)
      signs.add(x,z,21)
      break
    }
  }
  return (cam,t)=>{
    cars.clear()
    for(const {lines,wire,len,count} of lifts){
      wire.visible=wire.geometry.boundingSphere.distanceToPoint(cam)<285
      if(!wire.visible)continue
      for(let i=0;i<count;i++)for(let j=0;j<2;j++){
        const line=lines[j],s=(i*len/count+2.74*t)%len
        const travel=j?s:len-s
        let k=1
        while(k<line.length-1&&line[k].len<travel)k++
        const a=line[k-1],b=line[k],w=(travel-a.len)/(b.len-a.len)
        const x=a.x+(b.x-a.x)*w,z=a.z+(b.z-a.z)*w
        if(sq(x-cam.x,z-cam.z)<245*245)cars.put(x,a.y+(b.y-a.y)*w,z,a.yaw)
      }
    }
    cars.commit()
  }
}

function cabins(world,mask,obstacles,add){
  const rnd=random(8017)
  for(const [x,z] of world.cabins){
    if(!outsideHub(world,x,z)||mask.has(x,z)||world.water(x,z))continue
    const lane=world.nearest(x,z,25)
    const scale=.635+.223*rnd()
    if(lane&&lane.distance<4.66+4.46*scale)continue
    const a=lane?Math.atan2(lane.x-x,lane.z-z):rnd()*TAU
    const style=Math.floor(rnd()*walls.length)
    add('cabin',x,world.height(x,z),z,a,scale,style)
    obstacles.add({x,z,r:4.127*scale,h:7.523*scale})
    mask.add(x,z,4.58*scale+4.38)
  }
}

// Use two small, reusable buffers for the nearby pools of lamplight and shade.
function accents(scene,world){
  const shadows=new Shadows(),lights=new Lights(),grouped=group(scene)
  for(let i=0;i<192;i++){
    shadows.add(0,0,0,1,1,.337)
    lights.add(0,0,0,3.57,'ff992c')
  }
  const shade=shadows.build(grouped)
  lights.build(grouped)
  const glow=grouped.children[1]
  shade.frustumCulled=glow.frustumCulled=false
  const a=shade.geometry.attributes.position,b=glow.geometry.attributes.position
  let ns=0,nl=0
  return {
    clear(){ns=0;nl=0},
    light(x,y,z){if(nl<b.count)b.setXYZ(nl++,x,y,z)},
    shadow(x,z,r){
      if(ns>=a.count)return
      const xl=x-r,xr=x+r,zl=z-r,zr=z+r
      const p=world.height(xl,zl)+.046,q=world.height(xr,zl)+.046
      const s=world.height(xl,zr)+.046,t=world.height(xr,zr)+.046
      a.setXYZ(ns++,xl,p,zl);a.setXYZ(ns++,xr,q,zl);a.setXYZ(ns++,xr,t,zr)
      a.setXYZ(ns++,xl,p,zl);a.setXYZ(ns++,xr,t,zr);a.setXYZ(ns++,xl,s,zr)
    },
    commit(){
      shade.geometry.setDrawRange(0,ns);glow.geometry.setDrawRange(0,nl)
      a.needsUpdate=true;b.needsUpdate=true
    }
  }
}

const size=56
function forestTile(world,mask,i,j){
  const rnd=random(Math.imul(i+144,1831565813)^Math.imul(j+82,1781798029))
  const plants=[]
  for(let u=0;u<7;u++)for(let v=0;v<7;v++){
    const x=i*size+u*8+7*rnd(),z=j*size+v*8+7*rnd()
    const density=.735+.134*sin(.093*x+.047*z)+.13*cos(.068*z-.052*x)
    if(rnd()>density||!outsideHub(world,x,z)||mask.has(x,z)||world.water(x,z))continue
    const y=world.height(x,z),alpine=clamp((y-16.6)*.114+.152*sin(x*.052+z*.05))
    const rock=rnd()<.052+.193*alpine
    if(!rock&&rnd()<alpine)continue
    if(world.nearest(x,z,rock?6.2:8.266))continue
    const a=rnd()*TAU
    if(rock){
      plants.push({type:'rock',x,y:y-.169,z,a,s:.613+1.19*rnd()})
    }else if(rnd()<.099+.205*alpine){
      plants.push({type:'birch',x,y:y-.14,z,a,s:(.793+.479*rnd())*(1-.346*alpine)})
    }else{
      const h=(5.58+7.423*rnd())*(1-.539*alpine)
      plants.push({type:'pine',x,y:y-.275,z,a,s:h})
    }
  }
  return plants
}

export function makeRoutes(scene,world,rounds,obstacles,phone=false){
  const mask=clearings(),stationary=new Map(),active=new Map()
  const add=(type,x,y,z,a,s=1,style=0)=>{
    const k=key(Math.floor(x/size),Math.floor(z/size))
    if(!stationary.has(k))stationary.set(k,[])
    stationary.get(k).push({type,x,y,z,a,s,style})
  }
  const visit=landmarks(scene,world,rounds,mask,obstacles)
  const gondolas=trails(scene,world,mask,add)
  cabins(world,mask,obstacles,add)
  const groups={}
  function batch(type,draw,cap){groups[type]=instances(scene,draw,cap)}
  batch('pine',b=>pine(b,0,0,0,1,2),287)
  batch('fir',b=>fir(b,3,6),997)
  batch('far',b=>fir(b,2,4),3800)
  batch('birch',birch,129)
  batch('rock',boulder,151)
  batch('lamp',lantern,246)
  batch('sign',signpost,111)
  batch('red',b=>gate(b,'da2836'),176)
  batch('blue',b=>gate(b,'167ee4'),176)
  batch('tower',tower,255)
  for(let i=0;i<walls.length;i++){
    batch('close'+i,b=>chalet(b,i,true),96)
    batch('cabin'+i,b=>chalet(b,i,false),252)
  }
  const batches=Object.values(groups),extra=accents(scene,world)
  const far=phone?216:315,mid=phone?89:144,near=phone?36:57
  const limit=far*far,detail=near*near,medium=mid*mid
  const frustum=new T.Frustum(),pv=new T.Matrix4(),vec=new T.Vector3()
  const last=new T.Vector3(Infinity,0,0),rotation=new T.Quaternion()
  let aspect=0
  function draw({type,x,y,z,a,s,style},cam){
    const d=sq(x-cam.x,z-cam.z)
    if(d>limit)return
    // Expand the frustum to cover small movements between stream updates.
    vec.set(x,y+3.45,z)
    const padding=14+.087*Math.sqrt(d)
    for(const plane of frustum.planes)if(plane.distanceToPoint(vec)<-padding)return
    if(type==='pine'){
      if(d<medium)extra.shadow(x,z,s*.299)
      type=d<detail?'pine':d<medium?'fir':'far'
    }else if(type==='birch'||type==='rock'){
      if(d>medium)return
      if(d<detail)extra.shadow(x,z,s*1.213)
    }else if(type==='cabin'){
      if(d<medium){
        extra.light(x+3.42*s*sin(a),y+1.993*s,z+3.42*s*cos(a))
        extra.shadow(x,z,s*5.46)
      }
      type=(d<detail*1.74?'close':'cabin')+style
    }else if(type==='lamp'){
      if(d>medium*2)return
      if(d<medium)extra.light(x,y+3.79,z)
    }else if(type!=='tower'&&d>medium)return
    groups[type].put(x,y,z,a,s)
  }
  function stream(camera){
    const cam=camera.position
    if(last.distanceToSquared(cam)<8&&Math.abs(rotation.dot(camera.quaternion))>.9998&&aspect===camera.aspect)return
    last.copy(cam);rotation.copy(camera.quaternion);aspect=camera.aspect
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const [k,tile] of active){
      if(sq(tile.x-cam.x,tile.z-cam.z)>(far+82)**2){
        for(const o of tile.solids)obstacles.remove(o)
        active.delete(k)
      }
    }
    for(const b of batches)b.clear()
    extra.clear()
    const ci=Math.floor(cam.x/size),cj=Math.floor(cam.z/size),n=Math.ceil((far+40)/size)
    for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){
      const x=(i+.5)*size,z=(j+.5)*size,d=sq(x-cam.x,z-cam.z)
      if(d>(far+40)**2)continue
      const k=key(i,j)
      let tile=active.get(k)
      if(!tile){
        tile={x,z,plants:forestTile(world,mask,i,j),solids:[],solid:false}
        active.set(k,tile)
      }
      // Only stream colliders within driving range, including behind the camera.
      if(d<109*109&&!tile.solid){
        for(const p of tile.plants)if(p.type==='pine'&&p.s>5.6){
          tile.solids.push(obstacles.add({x:p.x,z:p.z,r:p.s*.134,h:p.s}))
        }
        tile.solid=true
      }else if(d>153*153&&tile.solid){
        for(const o of tile.solids)obstacles.remove(o)
        tile.solids.length=0;tile.solid=false
      }
      for(const p of tile.plants)draw(p,cam)
      const fixed=stationary.get(k)
      if(fixed)for(const p of fixed)draw(p,cam)
    }
    extra.commit()
    for(const b of batches)b.commit()
  }
  return {
    update(camera,time=0){
      stream(camera)
      visit(camera.position)
      gondolas(camera.position,time)
    }
  }
}
