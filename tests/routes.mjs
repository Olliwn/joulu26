// Run with node --test tests/routes.mjs on Node 22.12 or newer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../src/graphics.js'
import {world,rounds,Obstacles,X,Z} from '../src/world.js'
import {Ride,angle,range} from '../src/ride.js'
import {village} from '../src/village.js'
import {makeRoutes} from '../src/routes.js'

const {home,peaks,places,tracks,height,water}=world
const stops=rounds.flatMap(r=>r.stops)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const altitude=p=>200+7.5*height(p.x,p.z)

test('Terrain matches the shop, seven summits and four lakes',()=>{
  assert.equal(home.name,'Jounin Kauppa')
  assert.ok(Math.abs(altitude(home)-220)<2)
  const summits={Kuertunturi:446,Kukastunturi:478,Pyhätunturi:496,Aakenustunturi:567,
    Lainiotunturi:614,Kesänkitunturi:535,Yllästunturi:719}
  const lakes={Äkäslompolo:218,Ylläsjärvi:193,Kesänkijärvi:219,Pyhäjärvi:245}
  const lakePins=places.filter(p=>p.kind==='lake')
  assert.equal(peaks.length,7)
  assert.equal(lakePins.length,4)
  for(const p of peaks)assert.ok(Math.abs(altitude(p)-summits[p.name])<3,p.name)
  for(const p of lakePins)assert.ok(Math.abs(altitude(p)-lakes[p.name])<2,p.name)
  for(const p of [home,...places,...peaks,...stops]){
    assert.equal(water(p.x,p.z),p.kind==='lake',p.name)
    assert.ok(Math.abs(p.x)<=X&&Math.abs(p.z)<=Z,p.name)
    assert.ok(Number.isFinite(height(p.x,p.z)),p.name)
  }
  for(const [x,z] of [...world.cabins,...tracks.flatMap(t=>t.points)]){
    assert.ok(Number.isFinite(height(x,z)))
  }
  // The camera and forest stream can sample beyond the playable DEM.
  for(const pad of [0,1,79.99,80,400,2400]){
    for(const x of [-X-pad,0,X+pad])for(const z of [-Z-pad,0,Z+pad]){
      assert.ok(Number.isFinite(height(x,z)),`bad edge sample at ${x},${z}`)
    }
  }
})

test('Roads, ski trails, lifts and slopes load at the map scale',()=>{
  const km={trail:0,road:0,slope:0,lift:0,link:0}
  assert.ok(world.cabins.length>3500)
  for(const {points,kind} of tracks){
    assert.ok(points.length>=2&&Object.hasOwn(km,kind))
    for(const [i,[x,z]] of points.entries()){
      if(kind!=='slope'&&kind!=='lift')assert.ok(world.nearest(x,z,.001))
      if(i)km[kind]+=Math.hypot(x-points[i-1][0],z-points[i-1][1])*.0075
    }
  }
  assert.ok(km.road>210&&km.trail>250&&km.slope>50&&km.lift>18&&km.link>0)
  assert.ok(tracks.some(t=>t.kind==='trail'&&t.lit))
})

test('Navigation follows connected lanes between stops and back to the shop',()=>{
  assert.equal(rounds.length,6)
  assert.equal(stops.filter(p=>p.kind!=='peak').length,26)
  assert.deepEqual(stops.filter(p=>p.kind==='peak'),peaks)
  // The router appends an off-piste final leg to the nearest connected node.
  // Aakenustupa and the summits can be much farther from a lane than a cabin.
  const gap=p=>p.kind==='peak'?250:p.name==='Aakenustupa'?215:p.kind==='home'?0.001:24
  for(const round of rounds){
    let from=home
    for(const to of [...round.stops,home]){
      const path=world.route(from,to)
      assert.deepEqual(path.at(-1),{x:to.x,z:to.z})
      assert.ok(distance(from,path[0])<=gap(from),from.name)
      assert.ok(distance(to,path.at(-2))<=gap(to),to.name)
      for(let i=1;i<path.length-1;i++){
        const a=path[i-1],b=path[i]
        assert.ok(distance(a,b)<=8.001,to.name)
        assert.ok(world.nearest((a.x+b.x)/2,(a.z+b.z)/2,.001),to.name)
      }
      from=to
    }
  }
})

function setup(phone){
  const obstacles=new Obstacles(),scene=new T.Scene()
  const camera=new T.PerspectiveCamera(phone?82:60,phone?0.52:1.78,.15,1600)
  const missions=structuredClone(rounds)
  // The shop's painted sign needs a canvas, but no GPU or text rendering.
  globalThis.document={createElement:()=>({getContext:()=>({fillText(){}})})}
  try{village(scene,obstacles,world)}finally{delete globalThis.document}
  const routes=makeRoutes(scene,world,missions,obstacles,phone)
  const all=()=>[...obstacles.bins.values()].flatMap(bin=>[...bin])
  function stream(p,t=0){
    camera.position.set(p.x,height(p.x,p.z)+4+(p.air||0),p.z)
    camera.rotation.y=-(p.heading||0)
    routes.update(camera,t)
  }
  return {scene,obstacles,missions,all,stream}
}

const idle={forward:false,back:false,left:false,right:false,up:false,down:false,fast:false}
function step(ride,keys,frames=1){
  const input={...idle,...keys}
  for(let i=0;i<frames;i++)ride.step(1/60,input)
}

function clearLane(o){
  assert.ok(o.r>0&&o.h>0)
  assert.equal(water(o.x,o.z),false)
  // Match the sleigh's collision margin along the entire segment, including bends.
  assert.equal(world.nearest(o.x,o.z,o.r+1.24),null,`blocked lane near ${o.x}, ${o.z}`)
}

for(const phone of [false,true]){
  test((phone?'Phone':'Desktop')+' streams scenery and unloads colliders without blocking lanes',()=>{
    const {scene,obstacles,missions,all,stream}=setup(phone)
    const fixed=new Set(all())
    for(const o of fixed)clearLane(o)
    for(const stop of missions.flatMap(r=>r.stops)){
      const roof=stop.building
      assert.ok(roof&&distance(stop,roof)<range,stop.name)
      assert.ok(roof.y>height(roof.x,roof.z)&&!water(roof.x,roof.z),stop.name)
      stream(stop)
      for(const o of obstacles.near(stop.x,stop.z))clearLane(o)
      scene.traverseVisible(mesh=>{
        if(!mesh.isInstancedMesh)return
        assert.ok(mesh.count<=mesh.instanceMatrix.count)
        assert.ok(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite))
      })
    }
    const forest={x:-465,z:210}
    stream(forest)
    const trees=()=>obstacles.near(forest.x,forest.z).filter(o=>!fixed.has(o))
    const original=trees()
    assert.ok(original.length>0)
    for(const tree of original)clearLane(tree)
    stream(peaks.at(-1))
    assert.equal(trees().length,0)
    stream(forest)
    assert.deepEqual(trees(),original)

    // Approach a streamed trunk on an open patch, then clear it in flight.
    const tree=trees().find(p=>obstacles.near(p.x,p.z).every(o=>
      o===p||Math.abs(o.x-p.x)>o.r+1.3||o.z<p.z||o.z>p.z+14))
    assert.ok(tree)
    const ride=new Ride(world,obstacles,missions)
    Object.assign(ride,{x:tree.x,z:tree.z+11.5})
    step(ride,{forward:true},60)
    assert.ok(ride.bump&&ride.z>tree.z)
    step(ride,{up:true},120)
    step(ride,{forward:true},60)
    assert.ok(!ride.bump&&ride.z<tree.z&&ride.air>tree.h)
  })
}

test('Free drive, reverse, boost, flight ceiling, map edge and reset',()=>{
  const {obstacles,missions,stream}=setup(false)
  stream(home)
  const ride=new Ride(world,obstacles,missions)
  ride.reset(-1)
  assert.equal(ride.mode,'free')
  assert.equal(ride.deliver(),false)
  step(ride,{back:true},60)
  assert.ok(ride.z>home.z)
  step(ride,{forward:true},90)
  assert.ok(ride.z<home.z&&!ride.bump&&!ride.air)
  step(ride,{up:true},120)
  step(ride,{up:true,forward:true,fast:true},360)
  assert.ok(ride.boost&&ride.speed>50)
  assert.equal(ride.air,120)
  step(ride,{forward:true,fast:true},3000)
  assert.ok(ride.edge&&Math.abs(ride.z)<=Z&&Math.abs(ride.x)<=X)
  ride.reset(0)
  assert.ok(!ride.edge&&!ride.air&&!ride.speed&&!ride.started)
})

test('The runners stay on a mapped ski trail and get its 20% speed bonus',()=>{
  const {obstacles,missions,stream}=setup(false)
  function speedOn(kind){
    // Pick the longest straight section of this type to avoid a turn during acceleration.
    let start,length=0
    for(const t of tracks)if(t.kind===kind)for(let i=1;i<t.points.length;i++){
      const [x,z]=t.points[i-1],[u,v]=t.points[i],d=Math.hypot(u-x,v-z)
      if(d>length){
        start={x,z,heading:Math.atan2(u-x,z-v)}
        length=d
      }
    }
    const ride=new Ride(world,obstacles,missions)
    Object.assign(ride,start)
    stream(ride)
    step(ride,{forward:true},144)
    assert.equal(world.nearest(ride.x,ride.z,1)?.kind,kind)
    assert.ok(!ride.bump&&ride.speed>25)
    return ride.speed
  }
  assert.ok(Math.abs(speedOn('trail')/speedOn('road')-1.2)<.01)
})

function steering(ride,bearing){
  const turn=angle(bearing-ride.heading)-ride.steer*.175
  return {left:turn<-.014,right:turn>.014,forward:Math.abs(turn)<.32}
}

// Use player inputs all the way from spawn through delivery and the return.
function flyTo(ride,stream,radius){
  for(let i=0;i<90*60&&ride.distance()>radius;i++){
    if(i%60===0)stream(ride,ride.elapsed)
    step(ride,{...steering(ride,ride.direction),fast:ride.distance()>70})
    assert.ok(Number.isFinite(ride.y)&&!ride.bump&&!ride.edge)
  }
  assert.ok(ride.distance()<=radius,ride.target.name)
}

for(const [i,round] of rounds.entries()){
  test(round.name+' starts at Jounin Kauppa, reaches every stop and lands back home',()=>{
    const {obstacles,missions,stream}=setup(false)
    const ride=new Ride(world,obstacles,missions)
    ride.reset(i)
    stream(ride)
    assert.deepEqual([ride.x,ride.y,ride.z,ride.delivered,ride.elapsed],
      [home.x,height(home.x,home.z),home.z,0,0])
    assert.equal(ride.deliver(),false)
    assert.equal(ride.pickups.length,5)
    for(const p of ride.pickups)assert.ok(p.y>height(p.x,p.z))
    step(ride,{up:true},120)
    for(const [j,stop] of round.stops.entries()){
      assert.equal(ride.target.name,stop.name)
      flyTo(ride,stream,range)
      assert.equal(ride.ready,true)
      assert.equal(ride.deliver(),true)
      assert.equal(ride.delivered,j+1)
    }
    assert.equal(ride.target,undefined)
    assert.equal(ride.deliver(),false)
    const time=ride.elapsed
    ride.scenic()
    assert.equal(ride.target,home)
    flyTo(ride,stream,5)
    for(let j=0;j<180;j++)step(ride,{...steering(ride,0),forward:false})
    step(ride,{down:true},180)
    assert.ok(ride.distance()<3&&ride.air===0)
    assert.equal(ride.elapsed,time)
  })
}

test('Ground navigation keeps pointing at Aakenustupa beyond the last trail junction',()=>{
  const ride=new Ride(world,new Obstacles(),rounds)
  ride.reset(4)
  ride.delivered=2
  const dest=ride.target
  assert.equal(dest.name,'Aakenustupa')
  const junction=world.route(home,dest).at(-2)
  Object.assign(ride,junction)
  ride.navigate(true)
  assert.equal(ride.path.length,1)
  ride.x+=(dest.x-ride.x)/3
  ride.z+=(dest.z-ride.z)/3
  ride.reroute=0
  ride.navigate()
  assert.deepEqual(ride.path,[{x:dest.x,z:dest.z}])
})
