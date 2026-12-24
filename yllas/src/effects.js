import {T, TAU, random, clamp} from './graphics.js'

// A single pool and draw call cover both runners and delivery fireworks.
export function makeEffects(scene){
  const count=480, rng=random(4937)
  const position=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const style=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',position)
  geo.setAttribute('style',style)
  geo.setDrawRange(0,0)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 style;
      varying vec3 ink;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(style.x*880./max(1.,-p.z),2.,130.);
        ink=vec3(style.y*smoothstep(1.5,4.,-p.z),style.z,style.w);
      }`,
    fragmentShader:`
      varying vec3 ink;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        float r=length(v);
        if(ink.y<.5){
          float a=1.-smoothstep(ink.z,1.,r);
          gl_FragColor=vec4(mix(vec3(.79,.91,1.),vec3(1.),a),ink.x*a);
        }else{
          // A crisp four-point star set in a translucent halo.
          vec2 d=abs(v);
          float ray=d.x+d.y+5.5*d.x*d.y;
          float star=1.-smoothstep(.69,1.,ray);
          float halo=1.-smoothstep(0.,1.,r);
          vec3 color=ink.y<1.5?vec3(1.,.68,.12):
            ink.y<2.5?vec3(.1,1.,.78):
            ink.y<3.5?vec3(1.,.22,.21):vec3(.38,.74,1.);
          vec3 core=mix(color,vec3(1.,1.,.91),.92*star);
          gl_FragColor=vec4(core,ink.x*min(1.,star+ink.z*halo*halo));
        }
      }`
  })
  const points=new T.Points(geo,mat)
  points.frustumCulled=false
  points.renderOrder=5
  scene.add(points)

  const pool=Array.from({length:count},()=>({
    pos:new T.Vector3(),vel:new T.Vector3(),life:0,age:0,type:0,size:0,phase:0,gravity:0
  }))
  const prev=new T.Vector3()
  let cursor=0,remainder=0,initialized=false

  function particle(type,size,life,gravity){
    const p=pool[cursor]
    cursor=(cursor+1)%count
    p.age=0;p.life=life;p.type=type;p.size=size;p.phase=rng()*TAU;p.gravity=gravity
    return p
  }

  function burst(x,y,z){
    for(let i=0;i<106;i++){
      const p=particle(i%2?1:2+i%3,.26+rng()*.69,.79+rng()*.94,7)
      const angle=rng()*TAU, speed=3+rng()*8
      p.pos.set(x,y+.32,z)
      p.vel.set(Math.cos(angle)*speed,1+rng()*10,Math.sin(angle)*speed)
    }
  }

  function update(dt,root,speed,air,boosting){
    dt=clamp(dt,0,.1)
    const flying=air>.14, fast=clamp(Math.abs(speed)/35)
    if(initialized && root.position.distanceToSquared(prev)>100){
      for(const p of pool)p.life=0
      remainder=0
      prev.copy(root.position)
    }
    if(!initialized)prev.copy(root.position)
    initialized=true

    // Space emissions across each frame. Inherit some momentum before air drag
    // takes over, keeping the spray visible even with the chase camera close.
    const rate=(flying?12:0)+fast*(boosting?170:97)
    remainder+=rate*dt
    const pairs=Math.floor(remainder)
    remainder-=pairs
    for(let i=0;i<pairs;i++){
      const fraction=(i+1)/pairs
      for(let side=-1;side<=1;side+=2){
        const magic=flying||(boosting&&rng()<.31)
        const puff=!magic&&rng()<.35
        const size=magic ? (.081+rng()*.22)*(boosting?1.27:1)
          : puff ? .26+rng()*.32 : .036+rng()*.085
        const type=magic ? (boosting&&rng()<.22?2:1) : 0
        const p=particle(type,size,magic ? .48+rng()*.61 : .24+rng()*.22,magic?1.65:9)
        p.pos.set(side*(1.07+(rng()-.5)*.16),.13,1.66+rng()*.24)
          .applyQuaternion(root.quaternion).add(root.position)
        p.pos.addScaledVector(prev,1-fraction).addScaledVector(root.position,fraction-1)
        const spread=magic?rng()*2-.47:.55+rng()*2.8
        p.vel.set(side*spread,magic?rng()*2.2-.95:.73+rng()*2.65,
          -speed*(magic ? .74 : .52)+rng()*1.84).applyQuaternion(root.quaternion)
        p.age=-fraction*dt
      }
    }
    prev.copy(root.position)

    let n=0
    for(const p of pool){
      if(p.age>=p.life)continue
      const step=dt+Math.min(0,p.age)
      p.age+=dt
      if(p.age>=p.life)continue
      const t=p.age/p.life
      p.vel.multiplyScalar(1-step*(p.type ? .91 : 1.93))
      p.vel.y-=step*p.gravity
      p.pos.addScaledVector(p.vel,step)
      position.setXYZ(n,p.pos.x,p.pos.y,p.pos.z)
      if(p.type){
        const glint=.7+.3*Math.sin(p.phase+p.age*17)
        style.setXYZW(n,p.size*glint,(1-t*t)*(.57+.43*glint),p.type,.91)
      }else{
        const puff=p.size>.2
        style.setXYZW(n,p.size*(1+t),puff ? .34*(1-t) : .88*(1-t*t),0,puff ? .02 : .58)
      }
      n++
    }
    points.visible=n>0
    geo.setDrawRange(0,n)
    if(n)position.needsUpdate=style.needsUpdate=true
  }
  return {update,burst}
}
