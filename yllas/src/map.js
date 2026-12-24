// The game uses a rotated DEM with 7.5 real metres per world unit.
// Keep all drawing and input transforms in the same north-up projection.
const metres=7.5, X=8000/metres, Z=15000/metres
const angle=Math.atan2(.530,.848), C=Math.cos(angle), S=Math.sin(angle)
const clamp=(n,a,b)=>Math.min(b,Math.max(n,a))
const km=d=>d>=1000?(d/1000).toLocaleString('en',{maximumFractionDigits:1})+' km':Math.round(d)+' m'
const TAU=Math.PI*2
function button(id,label,d,cls=''){
  return '<button class="'+cls+'" id="atlas-'+id+'" aria-label="'+label+'" title="'+label+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg></button>'
}
const layout=`
<canvas tabindex="-1" aria-label="Map of Ylläs. North is up. Drag to pan and pinch or scroll to zoom."></canvas>
<div class="panel atlas-title">
  <svg viewBox="0 0 60 72" aria-hidden="true">
    <text x="30" y="12" fill="currentColor" text-anchor="middle" font-family="Fraunces,serif" font-size="14">N</text>
    <circle cx="30" cy="42" r="22" fill="none" stroke="currentColor"/>
    <path fill="currentColor" opacity=".7" d="M14 26 30 37 46 26 35 42 46 58 30 47 14 58 25 42Z"/>
    <path fill="currentColor" d="M30 14 36 37 59 42 36 47 30 70 24 47 1 42 24 37Z"/>
    <path fill="#b06636" d="M30 14 30 42 36 37Z M59 42 30 42 36 47Z M30 70 30 42 24 47Z M1 42 30 42 24 37Z"/>
    <circle cx="30" cy="42" r="3" fill="#18284a"/>
  </svg>
  <div><h2 id="atlas-name">Ylläs trail map</h2><div id="atlas-guide"></div></div>
</div>
${button('close','Close map (M)','M6 6 18 18M6 18 18 6','panel')}
<div class="panel atlas-tools">
  ${button('locate','Find my sleigh (Home)','M12 2 21 21 12 17 3 21Z')}
  ${button('fit','Show entire area','M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15')}
  ${button('in','Zoom in (+)','M5 12H19M12 5V19')}
  ${button('out','Zoom out (−)','M5 12H19')}
</div>
<div class="panel atlas-key">
  <span><i></i>Road</span><span><i data-sign="trail"></i>Ski trail</span>
  <span><i data-sign="slope"></i>Slope</span><span><i data-sign="lift"></i>Ski lift</span>
</div>
<div class="panel" id="atlas-scale"><span></span><i></i></div>
<button class="panel" id="atlas-clear">Clear waypoint</button>
<div class="atlas-source">
  © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors (ODbL)</a>
  · National Land Survey of Finland 10 m DEM 2019 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>
</div>`

// Bake shaded relief once, on first use. Hill shading and 25 m contour
// lines come from the same samples that the sleigh travels over.
function relief(world){
  const sheet=document.createElement('canvas')
  const w=sheet.width=800,h=sheet.height=1500
  const ctx=sheet.getContext('2d'),image=ctx.createImageData(w,h)
  const terrain=new Float32Array(w*h),water=new Uint8Array(w*h)
  let seed=9157
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(i+.5)*2*X/w-X,z=(j+.5)*2*Z/h-Z,k=j*w+i
    terrain[k]=200+world.height(x,z)*metres
    water[k]=world.water(x,z)?1:0
  }
  for(let k=0;k<terrain.length;k++){
    const a=terrain[k],l=k%w?k-1:k,r=(k+1)%w?k+1:k
    const u=k>=w?k-w:k,d=k+w<terrain.length?k+w:k
    let red,green,blue
    if(water[k]){
      const coast=water[l]&&water[r]&&water[u]&&water[d]?0:1
      const wave=Math.cos(Math.floor(k/w)*2.1+k*.032)*4
      red=73+coast*65+wave;green=152+coast*54+wave;blue=193+coast*30+wave
    }else{
      const dx=terrain[r]-terrain[l],dz=terrain[d]-terrain[u]
      const slope=Math.hypot(dx,dz)
      const contour=clamp(1-Math.abs(a-25*Math.round(a/25))/(.25+slope*.44),0,1)
      const snow=clamp((a-205)/270,0,1)
      const light=clamp((dx*3+dz)*1.4,-40,34)+(rand()-.5)*9-contour*26
      red=153+snow*94+light;green=199+snow*46+light;blue=191+snow*35+light*.73
    }
    const pixel=k*4
    image.data[pixel]=red;image.data[pixel+1]=green;image.data[pixel+2]=blue;image.data[pixel+3]=255
  }
  ctx.putImageData(image,0,0)
  // Small grouped spruce hachures in the lower forest belt.
  ctx.translate(w/2,h/2)
  ctx.fillStyle='rgba(24,96,87,.31)'
  for(let i=0;i<1800;i++){
    const a=rand()*w,b=rand()*h
    for(let n=0;n<4;n++){
      const x=a+rand()*20,y=b+rand()*12,k=Math.floor(y)*w+Math.floor(x)
      if(x>=w||y>=h||water[k]||terrain[k]>355+rand()*54)continue
      ctx.save()
      ctx.translate(x-w/2,y-h/2)
      ctx.rotate(-angle)
      const s=rand()*.74+.65
      ctx.scale(s,s)
      ctx.beginPath()
      ctx.moveTo(0,-4);ctx.lineTo(-2.1,.5);ctx.lineTo(-1,.5)
      ctx.lineTo(-2.7,3);ctx.lineTo(2.7,3);ctx.lineTo(1,.5);ctx.lineTo(2.1,.5)
      ctx.closePath();ctx.fill();ctx.restore()
    }
  }
  return sheet
}

function network(tracks){
  const paths={},names=[]
  for(const t of tracks){
    if(t.points.length<2)continue
    const path=paths[t.kind]??=new Path2D()
    path.moveTo(...t.points[0])
    let length=0
    for(let i=1;i<t.points.length;i++){
      const [x,z]=t.points[i],[a,b]=t.points[i-1]
      length+=Math.hypot(a-x,b-z)
      path.lineTo(x,z)
    }
    if(t.name&&t.kind!=='link')names.push({...t,length})
  }
  names.sort((a,b)=>b.length-a.length)
  return {paths,names}
}

function drawTracks(c,paths,zoom){
  function line(key,tint,width,dash=[]){
    if(!paths[key])return
    c.lineCap='round';c.lineJoin='round'
    c.strokeStyle=tint;c.lineWidth=width/zoom
    c.setLineDash(dash.map(n=>n/zoom))
    c.stroke(paths[key])
  }
  const fine=clamp(zoom*1.38,.47,1.35)
  line('slope','#488bbd',7*fine)
  line('slope','#ace6ff',5*fine)
  line('road','#574837',3.85*fine)
  line('road','#ffedbf',2.3*fine)
  line('trail','#fff8dc',2.8*fine)
  line('trail','#c63e48',1.7*fine,[4,3])
  line('lift','#443675',2.3*fine,[1,3])
  if(zoom>.83)line('link','#8a5562',1,[1,3])
  c.setLineDash([])
}

export function makeMap(world,onClose,onWaypoint){
  const root=document.createElement('section')
  root.id='atlas';root.hidden=true
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','atlas-name')
  root.innerHTML=layout
  document.body.appendChild(root)
  const ui=name=>root.querySelector('#atlas-'+name)
  const canvas=root.querySelector('canvas'),c=canvas.getContext('2d')
  const scale=ui('scale'),ink='#122846',gold='#ffd169',paper='#fff6d9'
  let w,h,dpr,zoom,minZoom,cx,cz,ride,chart,roads,frame,focus
  const maxZoom=6
  const screen=p=>[w/2+zoom*((p.x-cx)*C-(p.z-cz)*S),h/2+zoom*((p.x-cx)*S+(p.z-cz)*C)]
  const point=(x,y)=>({
    x:cx+((x-w/2)*C+(y-h/2)*S)/zoom,
    z:cz+((y-h/2)*C-(x-w/2)*S)/zoom
  })
  function draw(){
    frame=null
    if(root.hidden)return
    c.setTransform(dpr,0,0,dpr,0,0)
    c.clearRect(0,0,w,h)
    c.save()
    c.translate(w/2,h/2);c.scale(zoom,zoom);c.rotate(angle);c.translate(-cx,-cz)
    c.drawImage(chart,-X,-Z,X*2,Z*2)
    c.beginPath();c.rect(-X,-Z,X*2,Z*2)
    c.lineWidth=3/zoom;c.strokeStyle=gold;c.stroke()
    c.clip();drawTracks(c,roads.paths,zoom)
    c.restore()
    const target=ride.mode==='free'?ride.waypoint:ride.target
    const [px,py]=screen(ride)
    if(target){
      c.beginPath();c.moveTo(px,py)
      for(const p of ride.path||[])c.lineTo(...screen(p))
      c.lineTo(...screen(target))
      c.lineCap='round';c.lineJoin='round'
      c.lineWidth=6;c.strokeStyle=ink;c.stroke()
      c.lineWidth=3.4;c.strokeStyle=gold;c.setLineDash([10,6]);c.stroke();c.setLineDash([])
    }
    const compact=w<700||h<530
    const blocked=[]
    function box(x,y,width,height){
      return [x-width/2-3,y-height/2-2,x+width/2+3,y+height/2+2]
    }
    function clear([l,t,r,b]){
      return l>4&&r<w-4&&t>4&&b<h-18&&!blocked.some(([x0,y0,x1,y1])=>l<x1&&r>x0&&t<y1&&b>y0)
    }
    for(const panel of root.querySelectorAll('.panel:not([hidden]),.atlas-source')){
      const rect=panel.getBoundingClientRect()
      blocked.push([rect.left-4,rect.top-4,rect.right+4,rect.bottom+4])
    }
    function disk(x,y,size,fill,line=ink,border=2){
      c.beginPath();c.arc(x,y,size,0,TAU);c.fillStyle=fill;c.fill()
      c.lineWidth=border;c.strokeStyle=line;c.stroke()
    }
    function text(str,x,y,color,halo=paper,weight=3){
      c.strokeStyle=halo;c.lineWidth=weight;c.strokeText(str,x,y)
      c.fillStyle=color;c.fillText(str,x,y)
    }
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
    blocked.push(box(px,py,32,32))
    const markers=[]
    function pin(p,title,mark,fill,priority){
      if(!p)return
      const [x,y]=screen(p)
      if(x<0||x>w||y<0||y>h)return
      const near=Math.hypot(x-px,y-py)<28
      const cy=y-(near?43:15)
      if(cy<0)return
      markers.push({x,y,cy,title,mark,fill,priority})
      blocked.push(box(x,cy,26,26))
    }
    const home=world.home,free=ride.mode==='free'
    if(!free)ride.stops.forEach((p,i)=>{
      const done=i<ride.delivered,active=i===ride.delivered
      pin(p,active?p.name:null,done?'✓':i+1,done?'#89edba':active?gold:paper,active?3:1)
    })
    if(ride.mode!=='return')pin(home,'Jounin Kauppa','home',paper,2)
    else pin(home,'Jounin Kauppa','home',gold,3)
    if(free&&target)pin(target,'Waypoint','✦',gold,3)
    markers.sort((a,b)=>b.priority-a.priority)
    for(const {x,cy,title,fill} of markers){
      if(!title)continue
      const size=compact?12:14
      c.font='900 '+size+'px Nunito,sans-serif'
      const tw=c.measureText(title).width+18,th=size+10
      for(const [a,b] of [[0,-30],[tw/2+14,0],[-tw/2-14,0],[0,49]]){
        const rect=box(x+a,cy+b,tw,th)
        if(!clear(rect))continue
        c.fillStyle=ink;c.beginPath();c.roundRect(x+a-tw/2,cy+b-th/2,tw,th,th/2);c.fill()
        c.fillStyle=fill;c.fillText(title,x+a,cy+b+1)
        blocked.push(rect);break
      }
    }
    for(const {x,y,cy,mark,fill} of markers.reverse()){
      c.beginPath();c.moveTo(x-6,cy+8);c.lineTo(x,y);c.lineTo(x+6,cy+8);c.fillStyle=ink;c.fill()
      disk(x,cy,12,fill)
      if(mark==='home'){
        c.fillStyle=ink;c.fillRect(x-5,cy-1,10,7)
        c.fillStyle=paper;c.fillRect(x-1.5,cy+2,3,4)
        c.beginPath();c.moveTo(x-8,cy);c.lineTo(x,cy-7);c.lineTo(x+8,cy);c.fillStyle='#b13d38';c.fill()
      }else{
        c.font='1000 15px Nunito,sans-serif';c.fillStyle=ink;c.fillText(mark,x,cy+.7)
      }
    }
    // Place labels in priority order and keep them clear of the controls.
    function place(p,type){
      const [x,y]=screen(p)
      if(x<-5||x>w+5||y<0||y>h)return
      const peak=type==='peak',lake=type==='lake',village=type==='village'
      if(!peak&&!lake&&!village&&zoom<.5)return
      const size=(village?20:peak?15:lake?15:13)-(compact?2:0)
      c.font=(lake?'italic ': '')+(village||lake?'740 '+size+'px Fraunces,serif':'900 '+size+'px Nunito,sans-serif')
      const title=p.name
      if(!title)return
      const tw=c.measureText(title).width+5
      const space=lake?0:18
      const positions=[[0,-space],[0,space],[tw/2+8,0],[-tw/2-8,0]]
      const dot=box(x,y,peak?15:9,10)
      const canMark=clear(dot)
      if(canMark&&!lake){
        if(peak){
          c.beginPath()
          c.moveTo(x-8,y+5);c.lineTo(x,y-7);c.lineTo(x+8,y+5);c.closePath()
          c.lineWidth=3;c.strokeStyle=paper;c.stroke();c.fillStyle=ink;c.fill()
          c.beginPath();c.moveTo(x-3,y);c.lineTo(x,y-4);c.lineTo(x+3,y);c.fillStyle=paper;c.fill()
        }else disk(x,y,village?5:3,village?'#9e3140':ink,paper)
      }
      for(const [a,b] of positions){
        const rect=box(x+a,y+b,tw,size+3)
        if(!clear(rect))continue
        text(title,x+a,y+b,lake?'#0c4771':ink,lake?'#bfeaf9':paper,village?4:3)
        blocked.push(rect);break
      }
      if(canMark&&!lake)blocked.push(dot)
    }
    for(const p of world.places)if(p.kind==='village')place(p,p.kind)
    for(const p of world.peaks)place(p,'peak')
    for(const p of world.places)if(p.kind!=='village')place(p,p.kind)

    if(zoom>.65){
      const seen=new Set()
      c.font='850 12px Nunito,sans-serif'
      for(const {points,name,length,kind} of roads.names){
        if(length*zoom<110||seen.has(name))continue
        const [x,z]=points[Math.floor(points.length/2)]
        const [a,b]=screen({x,z})
        if(a<0||a>w||b<0||b>h)continue
        const rect=box(a,b,c.measureText(name).width+4,13)
        if(!clear(rect))continue
        seen.add(name);blocked.push(rect);text(name,a,b,kind==='trail'?'#8c2635':'#584738')
      }
    }
    c.save();c.translate(px,py);c.rotate(ride.heading+angle)
    disk(0,0,16,ink,paper)
    c.beginPath();c.moveTo(0,-12);c.lineTo(9,10);c.lineTo(0,6);c.lineTo(-9,10);c.closePath()
    c.fillStyle=gold;c.fill();c.restore()

    const step=(compact?74:115)*metres/zoom
    const d=[10000,5000,2000,1000,500,200,100,50].find(n=>n<=step)||25
    scale.firstElementChild.textContent=km(d)+' · 1∶7.5'
    scale.lastElementChild.style.width=d*zoom/metres+'px'
    ui('out').disabled=zoom<=minZoom
    ui('in').disabled=zoom>=maxZoom
  }

  function redraw(){
    cx=clamp(cx,-X,X);cz=clamp(cz,-Z,Z)
    if(!frame)frame=requestAnimationFrame(draw)
  }
  function overview(){
    const target=ride.mode==='free'?ride.waypoint:ride.target
    const tx=target?.x??ride.x,tz=target?.z??ride.z
    cx=(ride.x+tx)/2;cz=(ride.z+tz)/2
    const dx=tx-ride.x,dz=tz-ride.z
    const scale=Math.min((w-96)/(Math.abs(dx*C-dz*S)+1),(h-166)/(Math.abs(dx*S+dz*C)+1))
    zoom=Math.max(minZoom,Math.min(scale,Math.max(w/2840,h/1780,.3)))
  }
  function resize(){
    if(root.hidden)return
    w=canvas.clientWidth;h=canvas.clientHeight
    dpr=Math.min(window.devicePixelRatio||1,2)
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    minZoom=Math.min((w-26)/(2*(X*C+Z*S)),(h-46)/(2*(X*S+Z*C)))
    overview();redraw()
  }
  function move(ax,ay,bx,by,ratio=1){
    const a=point(ax,ay)
    zoom=clamp(zoom*ratio,minZoom,maxZoom)
    const b=point(bx,by)
    cx+=a.x-b.x;cz+=a.z-b.z
    redraw()
  }
  function magnify(k,x=w/2,y=h/2){move(x,y,x,y,k)}
  function choose(loc){
    if(ride.mode!=='free')return
    if(loc&&(Math.abs(loc.x)>X||Math.abs(loc.z)>Z))return
    onWaypoint(loc);onClose()
  }
  ui('clear').onclick=()=>choose(null)
  ui('close').onclick=()=>onClose()
  ui('locate').onclick=()=>{cx=ride.x;cz=ride.z;zoom=Math.max(.95,zoom);redraw()}
  ui('fit').onclick=()=>{cx=cz=0;zoom=minZoom;redraw()}
  ui('in').onclick=()=>magnify(1.55)
  ui('out').onclick=()=>magnify(1/1.55)
  const pointers=new Map()
  let tap
  function gesture(){
    const [a,b=a]=pointers.values()
    return [(a.x+b.x)/2,(a.y+b.y)/2,Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))]
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.focus({preventScroll:true})
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    tap=pointers.size===1?{x:e.clientX,y:e.clientY}:null
  }
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return
    const [x,y,d]=gesture()
    if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<6)return
    tap=null
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const [u,v,s]=gesture()
    move(x,y,u,v,s/d)
  }
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return
    if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<6)choose(point(e.clientX,e.clientY))
    tap=null
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointers.delete(e.pointerId))tap=null}
  canvas.onwheel=e=>{
    e.preventDefault()
    magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode?14:1),-200,200)*.0024),e.clientX,e.clientY)
  }
  root.onkeydown=e=>{
    const key=e.key
    if(key==='Tab'){
      const all=[...root.querySelectorAll('button:not([disabled]):not([hidden]),a')]
      const i=all.indexOf(document.activeElement)
      all[(i+(e.shiftKey?-1:1)+all.length)%all.length].focus()
    }else if(key==='+'||key==='=')magnify(1.3)
    else if(key==='-')magnify(1/1.3)
    else if(key==='Home')ui('locate').click()
    else if(key.startsWith('Arrow'))move(0,0,key==='ArrowLeft'?70:key==='ArrowRight'?-70:0,key==='ArrowUp'?70:key==='ArrowDown'?-70:0)
    else return
    e.preventDefault();e.stopPropagation()
  }
  window.addEventListener('resize',resize)
  function open(current){
    ride=current
    chart??=relief(world)
    roads??=network(world.tracks)
    focus=document.activeElement
    root.hidden=false
    const free=ride.mode==='free',target=free?ride.waypoint:ride.target
    root.classList.toggle('free',free)
    ui('clear').hidden=!(free&&target)
    const distance=target&&km(Math.hypot(ride.x-target.x,ride.z-target.z))
    ui('guide').textContent=free
      ?(target?'Waypoint · '+distance+' · Tap to move':'Tap the map to set a waypoint')
      :ride.mode==='return'?'Return to Jounin Kauppa · '+distance
      :(target?.name||'Delivery round')+' · '+ride.delivered+'/'+ride.stops.length+(target?.kind==='peak'?' summits':' delivered')
    ui('close').focus({preventScroll:true})
    resize()
  }
  function close(){
    root.hidden=true;pointers.clear();tap=null
    focus?.focus({preventScroll:true})
  }
  return {open,close}
}
