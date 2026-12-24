import {T,uniforms,random,sin,cos,clamp,TAU,abs,max,min} from './graphics.js'
export const cities=[
  {name:'Rovaniemi',x:0,z:-440,count:3},
  {name:'Sodankylä',x:-390,z:-310,count:4},
  {name:'Kemijärvi',x:440,z:-365,count:5}
]
const fade=v=>{v=clamp(v);return v*v*(3-2*v)}
export function height(x,z){
  const r=Math.hypot(x,z)
  let f=fade((r-45)/76), road=99
  for(const c of cities){
    const d=Math.hypot(x-c.x,z-c.z)
    f*=fade((d-60)/68)
    road=min(road,abs(x*c.z-z*c.x)/Math.hypot(c.x,c.z))
  }
  return f*((.5+.5*sin(x*.045+z*.018)*cos(.042*z))*4+
    fade((road-12)/70)*(13+10*sin(x*.024+z*.01)+9*cos(z*.032-x*.012)+6*sin(x*.06)*cos(z*.031)))
}
// A shared ground texture supplies soft contact shadows across sloped terrain.
export function shadeForest(obstacles,phone){
  const size=phone?1024:2048,c=document.createElement('canvas')
  c.width=c.height=size
  const ctx=c.getContext('2d')
  const stamp=document.createElement('canvas')
  stamp.width=stamp.height=40
  const brush=stamp.getContext('2d')
  const g=brush.createRadialGradient(20,20,0,20,20,20)
  g.addColorStop(0,'#000c');g.addColorStop(.57,'#0007');g.addColorStop(1,'#0000')
  brush.fillStyle=g;brush.fillRect(0,0,40,40)
  ctx.translate(size/2,size/2)
  ctx.scale(size/1650,size/1650)
  for(const {x,z,r} of obstacles){
    const w=r*1.93+.76
    ctx.drawImage(stamp,x-w*1.19,z-w,w*2.46,w*1.9)
  }
  const tex=new T.CanvasTexture(c)
  tex.flipY=false;uniforms.shadowMap={value:tex}
}
export function landscape(scene,phone){
  const sky=new T.Mesh(new T.SphereGeometry(960,48,24),new T.ShaderMaterial({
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
  // Distant rounded, snow-striped fell ranges.
  const ranges=[]
  for(let j=0;j<2;j++){
    const g=new T.PlaneGeometry(1,1,220,phone?6:16),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const a=(p.getX(i)+.5)*TAU, b=p.getY(i)+.5
      const h=(j?72:68)+(j?21:32)*cos(a*7+j*4)+12*sin(16*a)+7*sin(29*a+j)+2*cos(78*a)
      const r=(j?370:540)-155*(1-b)**.93
      p.setXYZ(i,sin(a)*r,h*b-17,-cos(a)*r)
    }
    const m=new T.Mesh(g,new T.ShaderMaterial({
      side:T.DoubleSide,uniforms,depthWrite:false,
      vertexShader:`varying vec3 p;
        void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 haze;varying vec3 p;
        void main(){
          vec3 n=normalize(cross(dFdx(p),dFdy(p)));
          float l=dot(n,vec3(-.63,.7,.32));
          float a=length(p.xz);
          vec3 col=haze*(.57+.15*step(.45,l)+.17*step(.78,l));
          float cap=smoothstep(46.,52.,p.y+7.*sin(.16*p.x)+6.*sin(.18*p.z)+3.*cos(.39*p.z));
          col+=vec3(.27,.285,.29)*cap*(.42+.52*max(l,0.));
          gl_FragColor=vec4(mix(col,haze,clamp((a-180.)/480.,0.,.87)),1.);
        }`
    }))
    m.renderOrder=-9+j;scene.add(m);ranges.push(m)
  }
  const ground=new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`
      varying vec3 p;uniform float day;uniform vec3 haze;uniform sampler2D shadowMap;
      float hash(vec2 p){return fract(sin(dot(p,vec2(71.32,141.85)))*14312.51);}
      void main(){
        float dist=length(cameraPosition-p);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float light=dot(n,vec3(-.54,.8,.26));
        vec3 col=mix(vec3(.485,.595,.793),vec3(.88,.934,1.),day);
        col+=(light-.8)*.28;
        vec2 uv=p.xz;
        col-=vec3(.19,.18,.136)*texture2D(shadowMap,uv/1650.+.5).a;
        float path=min(abs(uv.x),min(abs(dot(uv,vec2(.622,-.783))),abs(dot(uv,vec2(.638,.77)))))+.29*sin(uv.y*.56);
        float noise=sin(uv.x*1.2+sin(uv.y*2.))+sin(uv.y*3.+sin(uv.x*.9));
        col+=vec3(.058,.056,.06)*smoothstep(5.9,7.3,path+noise*.34);
        col-=.055*smoothstep(14.,43.,length(uv))*(1.-smoothstep(.075,.136,abs(path-1.1)))*(1.-smoothstep(28.,95.,dist));
        col+=.041*step(1.1,noise);
        vec2 grain=uv*vec2(2.,4.);
        float k=hash(floor(grain));
        float speck=length(fract(grain)-.5);
        if(speck<.19 && k>.92)col+=k>.96?.12:-.064;
        float glow=max(0.,1.-length(uv-vec2(-8.,-12.))*.11)+max(0.,1.-length(uv-vec2(11.,-8.))*.14);
        col+=glow*vec3(.29,.115,-.036);
        col=mix(col,haze,1.-exp(-.003*dist-.000024*dist*dist));
        gl_FragColor=vec4(col,1.);
      }`
  })
  // The same elevation grid in smaller patches keeps unseen terrain off the GPU.
  const tileSize=1650/7
  const patches=[]
  for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){
    const land=new T.PlaneGeometry(tileSize,tileSize,28,28)
    land.rotateX(-Math.PI/2)
    land.translate(x*tileSize,0,z*tileSize)
    const pts=land.attributes.position
    for(let i=0;i<pts.count;i++)pts.setY(i,height(pts.getX(i),pts.getZ(i)))
    const tile=new T.Mesh(land,ground)
    patches.push({tile,x:x*tileSize,z:z*tileSize})
    scene.add(tile)
  }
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
    for(const {tile,x,z} of patches){
      tile.visible=abs(cam.position.x-x)<510&&abs(cam.position.z-z)<510
    }
    sky.position.copy(cam.position)
    for(const m of ranges)m.position.set(cam.position.x,0,cam.position.z)
    const d=clamp(.48-.73*cos(t*TAU/210))
    uniforms.day.value=d;uniforms.time.value=motion
    uniforms.haze.value.set(.395+.43*d,.537+.27*d,.762+.147*d)
  }
}
