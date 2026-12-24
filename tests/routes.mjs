// Run with Node 22.12 or newer. No dependencies or browser needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../src/graphics.js'
import {Ride} from '../src/ride.js'
import {cities} from '../src/land.js'
import {house,pine,village} from '../src/village.js'
import {makeRoutes} from '../src/routes.js'

// The road simulation doesn't need the sign textures.
globalThis.document={createElement:()=>({getContext:()=>({fillText(){}})})}
const scene=new T.Scene(),obstacles=[]
village(scene,obstacles)
const {stops}=makeRoutes(scene,house,pine,obstacles)
const idle={forward:false,back:false,left:false,right:false,up:false,down:false,fast:false}
function run(r,keys,frames){
  const input={...idle,...keys}
  for(let i=0;i<frames;i++)r.step(1/120,input)
}

for(let i=0;i<cities.length;i++){
  test(cities[i].name+' starts at the workshop and every address is reachable',()=>{
    const r=new Ride(obstacles,stops)
    r.reset(i)
    assert.deepEqual([r.x,r.y,r.z,r.delivered,r.elapsed],[0,0,0,0,0])
    assert.equal(r.ready,false)
    if(i){
      run(r,{up:true,left:i===1,right:i===2},57)
      run(r,{up:true},110)
      assert.ok(r.air>15)
    }
    for(let j=0;j<4000&&r.target;j++){
      run(r,{forward:true},1)
      if(r.ready)r.delivered++
    }
    assert.equal(r.delivered,cities[i].count)
    assert.equal(r.target,undefined)
    assert.ok(r.elapsed<33)
  })
}

test('Boost, takeoff, altitude limit, landing, and reverse',()=>{
  const r=new Ride(obstacles,stops)
  run(r,{forward:true,up:true,fast:true},400)
  assert.equal(r.air,52)
  assert.ok(r.speed>50)
  run(r,{down:true},600)
  assert.equal(r.air,0)
  const z=r.z
  run(r,{back:true},120)
  assert.ok(r.z>z)
})

test('A tree blocks the runners but can be cleared in flight',()=>{
  const r=new Ride([{x:0,z:-16,r:2,h:10}],stops)
  run(r,{forward:true},150)
  assert.ok(r.bump)
  assert.ok(r.z> -16)
  run(r,{forward:true,up:true},247)
  assert.ok(r.z< -16)
})
