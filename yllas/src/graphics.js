import * as T from '../vendor/three.module.min.js'
export {T}
export const PI = Math.PI, TAU=PI*2, {sin,cos,max,min,abs}=Math
export const clamp=(v,l=0,h=1)=>max(l,min(v,h))
export function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export const uniforms={
  day:{value:0}, time:{value:0}, haze:{value:new T.Vector3(.4,.55,.78)}
}
const fog = `
float fog=1.-exp(-.0015*max(0.,dist-18.)-0.000008*dist*dist);
col=mix(col,haze,fog);
`
const material = new T.ShaderMaterial({
  uniforms, side:T.DoubleSide,
  vertexShader:`
  attribute vec4 tint;
  varying vec4 paint;
  varying vec3 pos;
  void main(){
    paint=tint;
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    #endif
    pos=(modelMatrix*p).xyz-cameraPosition;
    gl_Position=projectionMatrix*modelViewMatrix*p;
  }`,
  fragmentShader:`
  uniform vec3 haze;
  uniform float day;
  varying vec4 paint;
  varying vec3 pos;
  void main(){
    vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
    vec3 eye=-pos;
    float dist=length(eye);
    float key=dot(n,vec3(-.42,.72,.55));
    float shade=.52+.19*smoothstep(-.29,-.27,key)+.20*smoothstep(.24,.26,key)+.12*smoothstep(.66,.68,key);
    vec3 light=mix(vec3(.79,.84,1.04),vec3(1.06,1.01,.96),day);
    vec3 col=paint.rgb*(light*shade+vec3(.13,.055,0.)*smoothstep(.0,.6,key));
    col+=vec3(.08,.11,.18)*max(0.,n.y*.65-n.z*.55)*(1.-day);
    col+=vec3(.07,.10,.16)*step(dot(n,eye/dist),.22)*max(0.,n.y+.45);
    col*=1.-.23*(1.-smoothstep(-.55,1.3,pos.y+cameraPosition.y));
    col=mix(col,paint.rgb,paint.a);
    ${fog}
    gl_FragColor=vec4(col,1.);
  }`
})
const cache=new Map()
function shape(k,make){
  if(!cache.has(k))cache.set(k,make())
  return cache.get(k)
}
const v=new T.Vector3(),axis=new T.Vector3(0,1,0),q=new T.Quaternion(),m=new T.Matrix4(),s=new T.Vector3()
const colors={}
export function rgb(c){
  if(colors[c])return colors[c]
  const n=parseInt(c.replace(/[!#]/g,''),16)
  return colors[c]=[(n>>16)/255,((n>>8)&255)/255,(n&255)/255,c.startsWith('!')?1:0]
}
// Bake the parts of a model into one indexed mesh, leaving only moving joints separate.
export class Model {
  constructor(){this.vertices=[];this.triangles=[];this.colors=[];this.base=new T.Matrix4()}
  at(x,y,z,angle,fn,scale=1){
    const old=this.base
    this.base=old.clone().multiply(new T.Matrix4().makeRotationY(angle).scale(s.setScalar(scale)).setPosition(x,y,z))
    fn(this)
    this.base=old
  }
  add(g,c,x,y,z,w,h,d,rot){
    if(rot?.isQuaternion)q.copy(rot)
    else if(rot)q.setFromEuler(new T.Euler(...rot))
    else q.identity()
    m.compose(v.set(x,y,z),q,s.set(w,h,d)).premultiply(this.base)
    const offset=this.vertices.length/3, a=g.attributes.position, color=rgb(c)
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(m)
      this.vertices.push(v.x,v.y,v.z)
      this.colors.push(...color)
    }
    if(g.index)for(const t of g.index.array)this.triangles.push(offset+t)
    else for(let i=0;i<a.count;i++)this.triangles.push(offset+i)
  }
  box(c,x,y,z,w,h,d,r){this.add(shape('b',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,r)}
  ball(c,x,y,z,w,h=w,d=w,r=null,n=9){this.add(shape('s'+n,()=>new T.SphereGeometry(1,n,max(4,Math.round(n*.65)))),c,x,y,z,w,h,d,r)}
  tube(c,x,y,z,b,t,h,n=9,r=null){
    const ratio=Math.round(t/b*100)/100
    this.add(shape('c'+n+':'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),c,x,y,z,b,h,b,r)
  }
  rod(c,a,b,r,t=r,n=7){
    const delta=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const h=delta.length()
    this.tube(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,t,h,n,q.setFromUnitVectors(axis,delta.normalize()))
  }
  line(c,pts,r,n=7){
    for(let i=1;i<pts.length;i++)this.rod(c,pts[i-1],pts[i],r,r,n)
  }
  star(c,x,y,z,r){
    const g=shape('star',()=>{
      const path=new T.Shape()
      for(let i=0;i<10;i++){
        const a=i*PI/5,l=i%2?.45:1
        path[i?'lineTo':'moveTo'](sin(a)*l,cos(a)*l)
      }
      return new T.ExtrudeGeometry(path,{depth:.23,bevelEnabled:false})
    })
    this.add(g,c,x,y,z,r,r,r)
  }
  mesh(parent,x=0,y=0,z=0){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    geo.setAttribute('tint',new T.Float32BufferAttribute(this.colors,4))
    geo.setIndex(this.triangles)
    const mesh=new T.Mesh(geo,material)
    mesh.position.set(x,y,z)
    parent?.add(mesh)
    return mesh
  }
}
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
export function label(parent,text,x,y,z,w,h,size=106){
  const c=document.createElement('canvas');c.width=1024;c.height=200
  const ctx=c.getContext('2d')
  ctx.font='900 '+size+'px Fraunces, Georgia, serif'
  ctx.fillStyle='#ffe59c';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(text,512,104,985)
  const map=new T.CanvasTexture(c)
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  mesh.position.set(x,y,z);parent.add(mesh)
}
const lightMat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec4 tone;varying vec4 light;
  uniform float day;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_PointSize=clamp(tone.w/-p.z,1.,380.);
    gl_Position=projectionMatrix*p;
    light=vec4(tone.rgb,(1.-day*.66)*smoothstep(-115.,-5.,p.z));
  }`,
  fragmentShader:`varying vec4 light;
  void main(){
    float a=max(0.,1.-length(gl_PointCoord-.5)*2.);
    gl_FragColor=vec4(light.rgb,light.a*a*a*a*.59);
  }`
})
export class Lights{
  constructor(){this.xyz=[];this.tone=[]}
  add(x,y,z,r,c='ff9224'){this.xyz.push(x,y,z);this.tone.push(...rgb(c).slice(0,3),r*1200)}
  build(parent){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('tone',new T.Float32BufferAttribute(this.tone,4))
    const pts=new T.Points(g,lightMat)
    pts.renderOrder=3;parent.add(pts)
  }
}
const shadeMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute vec3 shade;varying vec3 p;
    void main(){p=shade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 p;
    void main(){float d=dot(p.xy,p.xy);
    float a=(1.-smoothstep(.2,1.,d))*.65+.35*(1.-smoothstep(.58,.65,d));
    gl_FragColor=vec4(.09,.16,.39,a*p.z);}`
})
export class Shadows{
  constructor(){this.p=[];this.sh=[]}
  add(x,y,z,w,d,alpha=.45){
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      this.p.push(x+w*a,y+.025,z+d*b);this.sh.push(a,b,alpha)
    }
  }
  build(parent){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    geo.setAttribute('shade',new T.Float32BufferAttribute(this.sh,3))
    const m=new T.Mesh(geo,shadeMat);parent.add(m);return m
  }
}
