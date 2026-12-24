import {T,uniforms,random,sin,cos,clamp,TAU,abs,max,min} from './graphics.js'
import {world} from './world.js'
// One compact surface mask paints the lanes directly onto the elevation mesh.
// In the red channel ice is 1, downhill runs are 0.5. Blue is road, green ski.
function surface(){
  const canvas=document.createElement('canvas')
  canvas.width=2304;canvas.height=4096
  const ctx=canvas.getContext('2d',{alpha:false})
  const pixels=ctx.createImageData(2304,4096)
  for(let i=0;i<2304*4096;i++)if(world.water(i%2304-1152,(i/2304|0)-2048)){
    pixels.data[i*4]=255;pixels.data[i*4+3]=255
  }
  ctx.putImageData(pixels,0,0)
  ctx.translate(1152,2048);ctx.lineJoin=ctx.lineCap='round'
  for(const kind of ['slope','road','trail']){
    const lines=new Path2D()
    for(const track of world.tracks){
      if((track.kind==='link'?'road':track.kind)!==kind)continue
      lines.moveTo(...track.points[0])
      for(let j=1;j<track.points.length;j++)lines.lineTo(...track.points[j])
    }
    function paint(width,color){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(lines)
    }
    if(kind==='slope')paint(12,'#800000')
    if(kind==='road'){paint(9,'#0000ff');paint(7,'#0000a0')}
    if(kind==='trail'){
      paint(8.6,'#009000');paint(7.4,'#00ff00')
      paint(3.6,'#003800');paint(2,'#00ff00')
    }
  }
  const tex=new T.CanvasTexture(canvas)
  tex.flipY=false;tex.anisotropy=4
  return tex
}

// Concentric grids double their spacing out to the regional horizon.
// Each inner edge fits the finer grid, including when their centres differ.
function terrain(scene,phone){
  const ground=new T.ShaderMaterial({
    uniforms:{...uniforms,lanes:{value:surface()},home:{value:new T.Vector2(world.home.x,world.home.z)}},
    vertexShader:`varying vec3 p;
      void main(){
        p=position;
        vec2 delta=p.xz-cameraPosition.xz;
        p.y-=dot(delta,delta)*.000000589;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
    varying vec3 p;
    uniform float day;
    uniform vec3 haze;
    uniform sampler2D lanes;
    uniform vec2 home;
    void main(){
      float dist=length(cameraPosition-p);
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      float light=dot(n,vec3(-.54,.8,.26));
      vec3 col=mix(vec3(.51,.63,.84),vec3(.91,.95,1.),day);
      col+=(light-.8)*.46;
      vec2 uv=p.xz;
      vec3 mask=texture2D(lanes,uv/vec2(2304.,4096.)+.5).rgb;
      if(abs(uv.x)>1073.||abs(uv.y)>2007.)mask=vec3(0.);
      float ice=smoothstep(.65,.91,mask.r);
      float meadow=max(max(mask.g,mask.b),mask.r);
      float detail=1.-smoothstep(25.,100.,dist);
      float noise=sin(uv.x*1.2+sin(uv.y*2.))+sin(uv.y*3.+sin(uv.x*.9));
      col+=.037*step(1.15,noise)*detail;
      col-=vec3(.22,.11,.03)*ice;
      col+=.044*step(1.55,sin(uv.x*.65+uv.y*.87)+cos(.63*uv.y))*ice;
      col-=vec3(.26,.247,.205)*mask.b;
      float groomed=smoothstep(.015,.2,mask.g);
      col+=groomed*(vec3(.03,.078,.067)-vec3(.31,.29,.21)*(1.-mask.g));
      col+=.073*step(.33,mask.r)*(1.-ice);
      vec2 h=uv-home;
      float glow=max(0.,1.-length(h-vec2(-9.,-12.))*.09)+max(0.,1.-length(h-vec2(11.,-8.))*.14);
      col+=glow*vec3(.29,.115,-.036)*(1.-day);
      float forest=(1.-smoothstep(15.,27.,p.y+sin(uv.x*.05)*2.))*(1.-min(1.,meadow*3.));
      col-=vec3(.28,.24,.18)*forest*smoothstep(90.,300.,dist);
      float fog=1.-exp(-dist*mix(.00072,.00038,smoothstep(14.,90.,cameraPosition.y)));
      col=mix(col,haze,fog);
      gl_FragColor=vec4(col,1.);
    }`
  })
  const half=phone?24:32,width=half*2+1
  const layers=[]
  for(let step=2;step*half<=16384;step*=2){
    const g=new T.BufferGeometry()
    const p=new T.BufferAttribute(new Float32Array(width*width*3),3)
    g.setAttribute('position',p)
    const index=new T.BufferAttribute(new Uint16Array(half*half*24),1)
    g.setIndex(index)
    const mesh=new T.Mesh(g,ground)
    mesh.frustumCulled=false;scene.add(mesh)
    layers.push({step,p,index,g,x:Infinity,z:Infinity})
  }
  return cam=>{
    let inner=null
    for(const layer of layers){
      const {step,p,index,g}=layer
      const snap=step*4,x=Math.round(cam.x/snap)*snap,z=Math.round(cam.z/snap)*snap
      if(x!==layer.x||z!==layer.z){
        layer.x=x;layer.z=z
        let k=0
        for(let j=-half;j<=half;j++)for(let i=-half;i<=half;i++){
          const u=x+step*i,v=z+step*j
          let y=world.height(u,v)
          // Match the coarser neighbour at odd edge vertices.
          if(abs(i)===half&&j%2)y=(world.height(u,v-step)+world.height(u,v+step))*.5
          if(abs(j)===half&&i%2)y=(world.height(u-step,v)+world.height(u+step,v))*.5
          p.setXYZ(k++,u,y,v)
        }
        p.needsUpdate=true
      }
      const ox=inner?(inner.x-x)/step:0,oz=inner?(inner.z-z)/step:0
      if(layer.ox!==ox||layer.oz!==oz){
        layer.ox=ox;layer.oz=oz
        let k=0
        for(let j=-half;j<half;j++)for(let i=-half;i<half;i++){
          if(inner&&abs(i+.5-ox)<half/2&&abs(j+.5-oz)<half/2)continue
          const a=(j+half)*width+i+half,b=a+width,idx=index.array
          idx[k++]=a;idx[k++]=b;idx[k++]=a+1
          idx[k++]=b;idx[k++]=b+1;idx[k++]=a+1
        }
        index.needsUpdate=true
        g.setDrawRange(0,k)
      }
      inner=layer
    }
  }
}
export function landscape(scene,phone){
  const sunset=new T.Vector3(.45,.07,.055)
  const sky=new T.Mesh(new T.SphereGeometry(24500,48,24),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    uniform float day,time;
    varying vec3 dir;
    float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(127.1,311.7)))*4375.54);}
    void main(){
      vec3 d=normalize(dir);
      float y=max(0.,d.y),a=atan(d.x,-d.z);
      vec3 night=mix(vec3(.29,.385,.72),vec3(.042,.10,.28),smoothstep(-.06,.25,y));
      night=mix(night,vec3(.016,.03,.14),smoothstep(.26,.8,y));
      float t=time*.075;
      for(int i=0;i<3;i++){
        float f=float(i),u=a+f*2.52;
        float wave=sin(4.*u+t)+.33*sin(9.*u-1.3*t)+.13*cos(17.*u+.9*t);
        float base=.21+.1*f+.055*wave+.061*sin(2.*u-t);
        float h=y-base;
        float s=u+.24*h+.01*sin(u*12.+t);
        float curtain=.8+.12*sin(77.*s+sin(13.*s)*5.+t)+.06*sin(189.*s)+.04*sin(335.*s-t);
        float intensity=smoothstep(-.023,.025,h)*exp(-max(h,0.)*13.)+.14*exp(-abs(h)*19.);
        intensity*=curtain*(.5+.49*sin(3.*u+.7*t+1.));
        night+=mix(vec3(.015,.84,.58),vec3(.27,.1,.6),smoothstep(.015,.17,h))*intensity*(1.-f*.11);
      }
      vec2 uv=vec2(a,asin(d.y))*55.;
      vec2 grid=floor(uv);
      vec2 point=fract(uv)-.16-.68*vec2(hash(grid),hash(grid+5.));
      float k=hash(grid+25.);
      float stars=step(.68,k)*(1.-smoothstep(.0,.036+.06*pow(k,25.),length(point)));
      if(k>.988)stars+=.83*max(0.,1.-abs(point.x*point.y)*310.-length(point)*4.5);
      night+=stars*(.72+.28*sin(2.*time+k*2311.))*smoothstep(.005,.19,y);
      float moon=distance(d,normalize(vec3(1.325,.513,-1.)));
      night+=vec3(.53,.51,.33)*(.48*exp(-moon*9.)+.39*exp(-abs(moon-.046)*65.));
      night=mix(night,vec3(1.,.987,.82),1.-smoothstep(.044,.046,moon));
      vec3 noon=mix(vec3(1.,.88,.72),vec3(.14,.56,.86),smoothstep(-.08,.57,y));
      float sun=distance(d,normalize(vec3(-.52,.44,-1.)));
      noon+=vec3(1.,.93,.53)*(.63*exp(-sun*6.)+1.-smoothstep(.054,.057,sun));
      vec3 col=mix(night,noon,day);
      col+=vec3(.45,.07,.055)*day*(1.-day)*4.*exp(-4.*y);
      gl_FragColor=vec4(col,1.);
    }`
  }))
  sky.renderOrder=-10;scene.add(sky)
  const updateTerrain=terrain(scene,phone)
  const r=random(908),flakes=new Float32Array((phone?980:1900)*3)
  for(let i=0;i<flakes.length;i++)flakes[i]=r()*42
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(flakes,3))
  const snow=new T.Points(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`uniform float time;varying float alpha;
      void main(){
        vec3 p=position+vec3(sin(time+position.y)*.65+time*.39,-time*(.63+position.x*.019),time*.25);
        vec3 off=mod(p-cameraPosition+21.,42.)-21.;
        vec4 v=viewMatrix*vec4(cameraPosition+off,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(36./-v.z,1.,7.);
        alpha=.9*smoothstep(0.,4.,-v.z)*(1.-smoothstep(16.,21.,length(off)));
      }`,
    fragmentShader:`varying float alpha;
      void main(){gl_FragColor=vec4(.95,.99,1.,alpha*(1.-smoothstep(.25,.5,length(gl_PointCoord-.5))));}`
  }))
  snow.frustumCulled=false;snow.renderOrder=4;scene.add(snow)
  return (cam,t,motion)=>{
    updateTerrain(cam.position)
    sky.position.copy(cam.position)
    const d=clamp(.48-.73*cos(t*TAU/210))
    uniforms.day.value=d;uniforms.time.value=motion
    uniforms.haze.value.set(.266+.70*d,.357+.51*d,.68+.05*d).addScaledVector(sunset,d*(1-d)*4)
  }
}
