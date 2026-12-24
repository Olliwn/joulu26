import {T} from './graphics.js'

// Small differences in inverse depth pick out ink contours. Flat faces stay clear.
export function createInk(renderer,phone){
  const target=new T.WebGLRenderTarget(1,1,{
    samples:phone?0:4, depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const size=new T.Vector2()
  const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{pixels:{value:target.texture},depth:{value:target.depthTexture},res:{value:size}},
    vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform vec2 res;
      uniform sampler2D pixels,depth;
      float z(vec2 uv){return 1.-texture2D(depth,uv).x;}
      void main(){
        vec2 p=gl_FragCoord.xy/res;
        vec2 dx=vec2(1./res.x,0.),dy=vec2(0.,1./res.y);
        float center=z(p);
        float line=max(z(p+dx)+z(p-dx),z(p+dy)+z(p-dy))-2.*center;
        float pen=smoothstep(.00016,.0007,line);
        vec3 color=texture2D(pixels,p).rgb;
        color=mix(color,vec3(.055,.038,.125),pen*.49);
        vec2 d=p-.5;
        color*=1.028-.32*dot(d,d);
        gl_FragColor=vec4(color,1.);
      }`
  }))
  pass.frustumCulled=false
  const screen=new T.Camera()
  return (scene,cam)=>{
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x,size.y)
    renderer.setRenderTarget(target)
    renderer.render(scene,cam)
    renderer.setRenderTarget(null)
    renderer.render(pass,screen)
  }
}
