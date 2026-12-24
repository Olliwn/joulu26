import {Model, Lights, Shadows, PI, TAU, sin, cos, group, label, random, clamp, rgb} from './graphics.js'
import {cities, height} from './land.js'

const snow='f0f8ff', wood='673643', amber='!ffdb71'
const walls=['ae3f42','d99b4e','3c8291','834c51','b04b37','507292']

// Match the three snowy tiers of the close-up pines using just 30 triangles.
function horizonTree(b,x,y,z,h,i){
  function cone(bottom,tip,r,c){
    const base=b.vertices.length/3
    b.vertices.push(x,y+tip*h,z)
    b.colors.push(...rgb(c))
    for(let j=0;j<5;j++){
      const t=j*TAU/5
      b.vertices.push(x+r*h*sin(t),y+h*bottom,z+r*h*cos(t))
      b.colors.push(...rgb(c))
      b.triangles.push(base,base+1+j,base+1+(j+1)%5)
    }
  }
  for(let j=0;j<3;j++){
    const w=(.238-j*.047)*(1+.08*i),u=.134+j*.207,l=.413+.019*j
    cone(u-.04*l,u+.96*l,w,i?'1b5057':'133e51')
    cone(u+.23*l,u+1.09*l,w*.95,['bfd8f4','daeaff','f4fcff'][j])
  }
}
function forest(scene,pine,obstacles,phone){
  const rand=random(27362),tiles=new Map(),size=52
  const routes=cities.map(c=>({...c,length2:c.x*c.x+c.z*c.z}))
  for(let gx=-700;gx<700;gx+=8)for(let gz=-700;gz<700;gz+=8){
    const x=gx+rand()*6,z=gz+rand()*6,r=Math.hypot(x,z)
    if(r<44||cities.some(c=>Math.hypot(x-c.x,z-c.z)<60))continue
    // Reserve a straight corridor for each snow route, with thicker woods at its edges.
    let nearest=r
    for(const c of routes){
      const k=clamp((c.x*x+c.z*z)/c.length2)
      nearest=Math.min(nearest,Math.hypot(x-c.x*k,z-c.z*k))
    }
    if(nearest<12)continue
    const density=.66+.14*sin(.073*x+z*.056)+.16*cos(.137*z)
    if(rand()>(nearest<70?.83:nearest<160?density*.85:nearest<245?density*.39:.045))continue
    const h=3.3+rand()*9.9,y=height(x,z)-.36,i=rand()<.5?0:1
    const a=Math.floor(x/size),b=Math.floor(z/size),key=100*a+b
    if(!tiles.has(key))tiles.set(key,{x:(a+.5)*size,z:(b+.5)*size,trees:[]})
    tiles.get(key).trees.push([x,y,z,h,i])
    if(h>6.5)obstacles.push({x,z,r:h*.139,h})
  }
  // Build a tile only upon first use. This avoids loading thousands of detailed
  // trees on the first frame and keeps the number of draws tied to the viewport.
  return camera=>{
    for(const tile of tiles.values()){
      const dx=tile.x-camera.position.x,dz=tile.z-camera.position.z
      const d2=dx*dx+dz*dz
      if(tile.near)tile.near.visible=false
      if(tile.far)tile.far.visible=false
      // Bound the detailed tile cache on long mobile flights.
      if(phone&&d2>167*167&&tile.near){
        scene.remove(tile.near)
        tile.near.geometry.dispose()
        tile.near=null
      }
      if(d2>(phone?246*246:295*295))continue
      const lod=d2<(phone?76*76:112*112)?'near':'far'
      if(!tile[lod]){
        const b=new Model()
        const draw=lod==='near'?pine:horizonTree
        for(const tree of tile.trees)draw(b,...tree)
        tile[lod]=b.mesh(scene)
      }
      tile[lod].visible=true
    }
  }
}

function lamp(b,lights,x,y,z){
  b.tube(wood,x,y+1.08,z,.13,.085,2.65,6)
  b.tube('453247',x,y+2.39,z,.19,.29,.22,6)
  b.tube(amber,x,y+2.77,z,.212,.284,.55,6)
  b.tube('382c49',x,y+3.13,z,.43,.117,.23,6)
  b.tube(snow,x,y+3.21,z,.41,.093,.23,6)
  lights.add(x,y+2.74,z,2.6)
}
function snowman(b,s,x,z,yaw){
  b.at(x,0,z,yaw,()=>{
    b.ball(snow,0,.62,0,.77,.765,.76)
    b.ball(snow,0,1.647,0,.527)
    b.tube('d02538',0,1.235,0,.571,.546,.232)
    b.box('c92836',.164,.98,.594,.177,.52,.167,[.42,0,0])
    b.tube('1d3457',0,2.112,0,.58,.58,.084)
    b.tube('1d3457',0,2.32,0,.36,.425,.416)
    b.tube('f5ca57',0,2.206,0,.377,.397,.115)
    b.tube(snow,0,2.56,0,.429,.362,.123)
    b.rod('ff7c28',[0,1.614,.45],[0,1.596,1],.111,.02)
    for(let d of [-1,1]){
      b.ball('222136',d*.177,1.754,.472,.047)
      b.rod(wood,[d*.536,.952,0],[d*1.27,1.36,.16],.044)
      b.rod(wood,[d*1.05,1.248,.13],[d*1.09,1.54,.21],.037)
    }
  })
  s.add(x,0,z,1.13,.98)
}

// Terraced timber buildings with lit shop windows, lintels and striped awnings.
function shop(b,s,x,z,yaw,style,levels){
  const h=levels*3.1+.6
  b.at(x,0,z,yaw,()=>{
    b.box(walls[style],0,h*.5,0,11,h,7)
    b.box(wood,0,h-.13,0,11.41,5.13,5.13,[PI/4,0,0])
    b.box('8c4142',3,h+2.22,-1.72,1.16,3.42,1.12)
    b.box(snow,3,h+4,-1.72,1.45,.34,1.43)
    for(let d of [-1,1]){
      b.box(snow,0,h+1.87,d*2,12,.39,5.92,[d*PI/4,0,0])
      b.box('f8c894',d*5.41,h*.5,3.53,.31,h,.19)
    }
    for(let j=0;j<levels;j++){
      b.box('ffce9a',0,3.09*j+.31,3.55,11.1,.24,.28)
      for(let k=-1;k<=1;k++){
        const u=3.35*k,v=3.1*j+1.796
        b.box(wood,u,v,3.561,2.17,2.18,.21)
        b.box(k?'!ffb93d':amber,u,v,3.678,1.81,1.78,.07)
        b.box(wood,u,v,3.739,.107,1.85,.09)
        b.box(wood,u,v+.24,3.739,1.89,.09,.09)
        b.box(snow,u,v-1.04,3.79,2.319,.19,.446)
      }
    }
    for(let j=0;j<13;j++){
      const c=j%2?'fff6d1':style%2?'147d5f':'cc273a'
      b.box(c,(j-6)*.76,3.025,4,.76,.169,1.29,[.355,0,0])
      b.box(c,(j-6)*.76,2.704,4.574,.76,.303,.14)
    }
  })
  s.add(x,0,z,8.26,8.34)
  return h+3.8
}
function ice(b,x,z,rx,rz){
  const rand=random(333)
  b.at(x,0,z,0,()=>{
    b.ball('73bddb',0,-.127,0,rx,.225,rz,null,24)
    for(let i=0;i<27;i++){
      const a=i*TAU/27,r=.72*rand()
      b.ball(i%3?'98d8ee':'c4eefc',rx*r*cos(a),.051,rz*r*sin(a),rx*.09,.061,rz*.023,null,6)
    }
  })
}

// A pair of glowing log-end beacons recalls Rovaniemi's cable-stayed bridge.
function bridge(b,lights,block){
  ice(b,0,19,48,7.8)
  b.box('bddbf0',0,.012,19,16,.26,17)
  for(const d of [-1,1]){
    const x=d*7.66
    block(x,19,1.05,16)
    b.box(wood,x,.616,19,.44,1.218,17)
    b.box(snow,x,1.27,19,.656,.161,17)
    b.tube('eadaac',x,6.75,19,.886,.587,13.5,10)
    b.tube('cc5930',x,13.396,19,.72,.702,.773)
    b.tube(amber,x,14.887,19,.565,.565,2.294)
    b.tube(snow,x,16.104,19,.657,.486,.204)
    lights.add(x,14.813,19,5)
    for(let i=0;i<4;i++)for(const k of [-1,1]){
      b.rod('fff9d0',[x,12.833-i*.7,19],[x,1.25,19+k*(9-i*2)],.064)
      b.ball(amber,x,1.456,19+k*(8-i*2),.154,.159,.155,null,5)
    }
  }
}
function steeple(b,lights,x,z){
  b.at(x,0,z,0,()=>{
    b.box('b74634',0,4.21,0,8.9,8.42,9)
    b.tube('24525b',0,10.11,0,7.51,3.16,3.59,4,[0,PI/4,0])
    b.tube(snow,0,10.597,0,7.45,3.082,3.46,4,[0,PI/4,0])
    b.box('efc690',0,13.67,0,4.3,5.32,4.3)
    for(let j=0;j<4;j++)b.at(0,0,0,j*PI/2,()=>{
      b.tube('68332e',0,14.094,2.16,1.701,1.701,.24,16,[PI/2,0,0])
      b.tube('!fff2b6',0,14.094,2.331,1.432,1.432,.129,16,[PI/2,0,0])
      b.line(wood,[[0,15.31,2.452],[0,14.094,2.452],[.834,14.414,2.452]],.092)
      for(const d of [-1,1]){
        b.box('ffce8e',d*4.13,4.27,4.56,.562,8.54,.253)
        b.box(amber,d*1.67,4.68,4.566,1.051,3.747,.21)
        b.box(wood,d*1.67,4.78,4.722,1.155,.29,.24)
      }
    })
    b.tube('136974',0,19.53,0,3.918,.11,6.824,8)
    b.tube(snow,0,20.41,0,3.348,.1,5.922,8)
    b.star('!ffe565',0,23.42,0,1.08)
  })
  lights.add(x,23.42,z,4.8)
}
function windmill(b,lights,x,z){
  b.at(x,0,z,0,()=>{
    b.tube('9c5034',0,5,0,4.923,3.115,10,8)
    b.tube('244359',0,11.83,0,4.143,.22,4.29,8)
    b.tube(snow,0,12.26,0,4.02,.12,4.18,8)
    for(let j=0;j<8;j++)b.at(0,0,0,(j+.5)*PI/4,()=>{
      b.box(amber,0,4.2,3.88,1.33,1.831,.096,[-.161,0,0])
      b.box('5c2d27',0,4.2,3.951,1.431,.13,.103)
    })
    for(let j=0;j<4;j++){
      const a=.76+j*PI/2
      b.rod(wood,[0,8.29,4.43],[7.53*sin(a),8.29+7.53*cos(a),4.43],.164)
      b.box('ffdfab',5*sin(a)-.637*cos(a),8.29+5*cos(a)+.637*sin(a),4.4,1.341,4.881,.091,[0,0,-a])
      for(let k=0;k<6;k++){
        const r=2.605+k*.958
        b.box('aa5333',r*sin(a)-.638*cos(a),8.29+r*cos(a)+.638*sin(a),4.506,1.338,.109,.151,[0,0,-a])
      }
    }
    b.ball('e5a432',0,8.29,4.45,.633)
  })
  lights.add(x,8.29,z+4.92,1.61)
}

function town(scene,c,index,house,pine,obstacles){
  const root=group(scene,c.x,0,c.z),a=Math.atan2(-c.x,-c.z)
  root.rotation.y=a
  // Local +Z points home so that streets, lights and front doors are all
  // oriented toward the incoming sleigh, even for the diagonal routes.
  const world=(x,z)=>({x:c.x+x*cos(a)+z*sin(a),z:c.z+z*cos(a)-x*sin(a)})
  const block=(x,z,r,h)=>obstacles.push({...world(x,z),r,h})
  const b=new Model(),s=new Shadows(),lights=new Lights(),stops=[]
  const street=[[34,3,-27],[35,10,-15,-39],[39,20,0,-20,-39]][index]
  for(let i=0;i<c.count;i++){
    const x=(i%2?1:-1)*10.6,z=street[i],d=Math.sign(x)
    house(root,x,z,-d*1.07,1,(index*2+i)%5)
    block(x,z,4.78,8.8)
    stops.push(world(x,z))
    lamp(b,lights,x-d*3.42,0,z-5.58)
    snowman(b,s,x-d*2.63,z+6.42,-d*.675)
  }
  // Snow-capped city sign on the right shoulder.
  const sign=group(root,10,0,49)
  sign.rotation.y=-.36
  const board=new Model()
  for(const d of [-1,1]){
    board.box(wood,d*3.21,1.92,0,.32,3.99,.35)
    board.ball(amber,d*3.21,4.17,0,.247)
  }
  board.box('183847',0,2.59,0,8.44,2.11,.215)
  board.box(snow,0,3.712,0,8.72,.329,.528)
  board.box('eab352',0,1.699,.134,8.17,.089,.105)
  board.mesh(sign)
  label(sign,c.name,0,2.61,.144,7.67,1.754,155)
  // A low stone quay and a frozen canal, a clock tower, or a lakeside mill.
  if(index===0)bridge(b,lights,block)
  if(index===1){
    steeple(b,lights,24,-10)
    block(24,-10,5.6,23.8)
    s.add(24,0,-10,8,8)
  }
  if(index===2){
    ice(b,-32,2,12,23)
    windmill(b,lights,-32,-25)
    block(-32,-25,5.14,16.3)
    s.add(-32,0,-25,7,7)
  }
  for(const d of [-1,1]){
    for(const z of [-32,-15,2,20,36]){
      if(!index&&z===20)continue
      if(index===1&&d===1&&(z===-15||z===2))continue
      if(index===2&&d===-1&&z!==36)continue
      let x=d*27
      const k=(z+34+index+(d+1))%walls.length
      const h=shop(b,s,x,z,-d*PI/2,k,1+k%3)
      block(x,z,5.7,h)
      lights.add(x-d*4.12,1.89,z,3.2)
      lamp(b,lights,x-d*5.83,0,z+4.86)
    }
    for(const [u,v] of [[44,-23],[44,-5],[44,30],[34,44],[23,47],[15,-52],[6,-53],[39,-36]]){
      if(index===2&&d===-1&&v<20&&v>-34)continue
      const h=7+3.5*cos(u+v)
      pine(b,d*u,0,v,h,index)
      block(d*u,v,h*.168,h)
      s.add(d*u,0,v,.302*h,.302*h)
    }
    const h=shop(b,s,d*29,-44,0,(index+d+1)%walls.length,2)
    block(d*29,-44,5.6,h)
  }
  b.mesh(root);s.build(root);lights.build(root)
  return {root,stops}
}

export function makeRoutes(scene,house,pine,obstacles,phone=false){
  const trees=forest(scene,pine,obstacles,phone)
  const towns=cities.map((c,i)=>town(scene,c,i,house,pine,obstacles))
  // Lanterns mark the edges of the roads, leaving the centre open to runners.
  for(const city of cities){
    const b=new Model(),lights=new Lights(),len=Math.hypot(city.x,city.z)
    for(let i=54;i<len-61;i+=36){
      for(const d of [-1,1]){
        const x=(city.x*i-city.z*d*8.8)/len,z=(city.z*i+city.x*d*8.8)/len
        lamp(b,lights,x,height(x,z),z)
      }
    }
    b.mesh(scene);lights.build(scene)
  }
  return {
    stops:towns.map(t=>t.stops),
    update(camera){
      trees(camera)
      for(const {root} of towns)root.visible=root.position.distanceToSquared(camera.position)<320*320
    }
  }
}
