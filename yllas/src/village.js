import {T,Model,Lights,Shadows,group,PI,TAU,sin,cos,random,rgb} from './graphics.js'
import {elf,gift} from './team.js'
const wood='713442',timber='542638',snow='e5f3ff',trim='ffe8b7',red='d72329',gold='ffb635',lamp='!ffe582'
const bulbs=['!ff4032','!ffdb34','!58ff98','!ff9132','!ff587c','!9cffff']
export function pine(b,x,y,z,h,v=0){
  b.tube('492937',x,y+.145*h,z,.047*h,.03*h,.32*h,6)
  // Staggered scalloped boughs under the snow, in a single mesh per forest tile.
  const count=16
  const phase=x*2.7+z*1.577
  const width=.244+.038*sin(phase)
  for(let j=0;j<4;j++){
    const w=h*width*(1-j*.193),base=y+h*(.107+.18*j)
    const start=b.vertices.length/3
    const colors=[['13384c','14455a','154a46','173b4b'][v%4],'8eb1d8',['c3ddfc','d9efff','eefaff','f7fcff'][j]]
    for(let tier=0;tier<=2;tier++){
      for(let i=0;i<count;i++){
        const a=i*TAU/count+.52*j+phase
        const tip=i%2===0
        const h1=h*((tip?0:.044)+.014*sin(phase+23*i+31*j))
        const r=w*(tip?1:.78)*(1+.06*cos(phase+47*i))*[1,1.013,.86][tier]
        b.vertices.push(x+r*sin(a),base+h1+[0,.041,.085][tier]*h,z+r*cos(a))
        b.colors.push(...rgb(colors[tier===0?0:tier]))
      }
    }
    const peak=start+count*3
    b.vertices.push(x+.012*h*sin(phase),base+h*(.368-.023*j/3),z)
    b.colors.push(...rgb(colors[2]))
    for(let i=0;i<count;i++){
      const a=start+i,c=start+(i+1)%count
      b.triangles.push(a,c,a+count,a+count,c,c+count)
      b.triangles.push(a+count,c+count,a+count*2,a+count*2,c+count,c+count*2)
      b.triangles.push(a+count*2,c+count*2,peak)
    }
  }
}
function lightString(b,lights,points){
  b.line('3a3037',points,.03,5)
  points.forEach(([x,y,z],i)=>{
    let c=bulbs[i%bulbs.length]
    b.ball(c,x,y-.071,z,.093,.128,.093,null,7)
    lights.add(x,y-.07,z,.928,c)
  })
}
function windowPane(b,lights,x,y,z,w,h,side=false){
  const frame=(c,u,v,t,a,d,l)=>side?b.box(c,x+t,y+v,z+u,l,d,a):b.box(c,x+u,y+v,z+t,a,d,l)
  frame(timber,0,0,0,w+.28,h+.32,.19)
  frame('!ffb33b',0,0,.11,w,h,.12)
  frame(lamp,0,.07,.18,w*.87,h*.8,.03)
  frame(wood,0,0,.23,.098,h,.11)
  frame(wood,0,.12,.22,w,.105,.11)
  frame(trim,0,-h*.5-.083,.14,w+.35,.16,.34)
  frame(snow,0,h*.5+.11,.154,w+.43,.205,.41)
  lights.add(x+(side?.44:0),y,z+(side?0:.44),3.7)
}
export function house(parent,x,z,yaw,scale,style=0){
  const root=group(parent,x,0,z),b=new Model(),s=new Shadows(),l=new Lights()
  root.rotation.y=yaw;root.scale.setScalar(scale)
  const color=['aa3430','bf6431','236864','4c658a','d54c2f','b52c2b'][style]
  const dark=['791e24','924323','1c4950','343b59','a23122','781c27'][style]
  s.add(0,0,0,7.9,6.8,.57)
  s.build(root)
  b.box(dark,0,2.245,0,9,4.65,7)
  for(let i=0;i<11;i++)b.box(color,0,.22+.414*i,0,9.1,.383,7.09)
  b.box(timber,0,.245,0,9.27,.49,7.24)
  for(let j=0;j<10;j++)b.box(color,0,4.63+j*.35,0,9.1-j*.941,.36,7.06)
  for(const d of [-1,1]){
    const a=.632*d
    b.box(timber,d*2.5,6.37,0,6.62,.515,8.25,[0,0,-a])
    b.box(snow,d*2.56,6.674,0,6.77,.476,8.53,[0,0,-a])
    for(let i=0;i<=9;i++){
      let u=i*.546
      b.ball(snow,d*u,8.51-u*.73,4.22,.448,.263+.123*sin(i*82),.255,[0,0,-a],8)
    }
    b.box(trim,d*2.57,6.124,4.153,6.4,.179,.16,[0,0,-a])
    for(const e of [-1,1]){
      b.box(trim,d*4.396,2.33,e*3.412,.283,4.37,.451)
      windowPane(b,l,d*2.819,2.231,e*3.54,1.916,1.929)
      if(d===1)windowPane(b,l,4.55,2.231,e*1.656,1.88,1.929,true)
    }
  }
  b.box('80312a',0,1.63,3.612,1.75,3.26,.21)
  b.box('217066',0,1.508,3.741,1.49,2.97,.16)
  b.box(lamp,0,2.218,3.861,.824,.83,.098)
  b.ball(gold,.529,1.225,3.9,.099)
  b.box(snow,0,.143,3.968,2.253,.293,.866)
  const pts=[]
  for(let i=0;i<=24;i++){
    const u=(i-12)*.414
    pts.push([u,7.87-Math.abs(u)*.72-.26*sin(i*PI/6)**2,4.325])
  }
  lightString(b,l,pts)
  windowPane(b,l,0,5.679,3.616,1.61,1.49)
  b.box(wood,-2.85,6.907,-1.04,1.16,3.62,1.086)
  b.box(snow,-2.85,8.737,-1.04,1.43,.272,1.29)
  b.mesh(root);l.build(root)
  return root
}
function spruce(parent,x,z){
  const tree=group(parent,x,0,z),b=new Model(),l=new Lights(),rnd=random(765)
  tree.scale.setScalar(.863)
  b.tube(wood,0,1,0,.422,.38,2)
  for(let j=0;j<5;j++){
    const w=3.71-.537*j,y=1.05+j*1.78,h=3.5-j*.136
    b.tube(j%2?'09634b':'0c5249',0,y+h*.48,0,w,.25,h,14)
    b.tube('21765a',0,y+h*.54,0,w*.973,.21,h*.898,14)
    for(let i=0;i<15;i++){
      const a=i*TAU/15,r=w*.718
      b.ball(snow,r*sin(a),y+.795+.216*sin(4*a+j),r*cos(a),w*.226,.29,w*.24,[0,a,0],7)
    }
    b.tube('104237',0,y+.12,0,w*.93,w,.23,14)
    let pts=[]
    for(let i=0;i<=27;i++){
      let a=i*TAU/27+j,dy=.386+.31*sin(3*a+j),r=w*(1-dy/h)+.096
      const u=r*sin(a),v=r*cos(a)
      pts.push([u,dy+y,v])
      if(i%3===1){
        const color=['e62336','ffc52b','ed3357','3e93ff'][Math.floor(rnd()*4)]
        b.ball(color,u*1.062,dy+y-.26,v*1.062,.19)
        b.ball('!fff6ca',u*1.062-.07,dy+y-.165,v*1.062+.125,.041)
      }
    }
    lightString(b,l,pts)
  }
  b.at(0,11.46,0,-.75,()=>b.star('!ffdb48',0,0,-.11,1.033))
  l.add(-.29,11.52,.34,8,'ffba29')
  for(let i=0;i<19;i++){
    const a=TAU*i/19,r=2.7+rnd()*.913
    b.at(r*sin(a),0,r*cos(a),a,()=>gift(b,0,0,0,.574+rnd()*.63,i))
  }
  b.mesh(tree);l.build(tree)
}
function lantern(b,l,x,z){
  b.tube(timber,x,1.634,z,.136,.104,3.25)
  b.tube('36405b',x,.237,z,.308,.189,.474)
  for(let i of [1,2.93,3.36])b.tube(gold,x,i,z,.157,.157,.12)
  b.tube('30263d',x,3.381,z,.184,.41,.27,6)
  b.tube(lamp,x,3.939,z,.334,.424,.855,6)
  for(let d of [-1,1])for(let e of [-1,1])b.rod(timber,[x+d*.225,3.48,z+e*.208],[x+d*.272,4.39,z+e*.262],.04)
  b.tube('332b40',x,4.598,z,.574,.095,.486,8)
  b.tube(snow,x,4.773,z,.521,.06,.4,8)
  b.ball(gold,x,5.038,z,.112)
  l.add(x,3.978,z,5.778,'ffae37')
  l.add(x,.241,z,3,'ff9429')
}

// A pair of snow-capped gables over the grocery hall and its glass entrance.
function kauppa(parent,x,z,yaw){
  const shop=group(parent,x,0,z),b=new Model(),l=new Lights(),s=new Shadows()
  shop.rotation.y=yaw
  const cedar='c66a36', beam='673136', fascia='262134', pinewood='e8924a'
  for(let wing=0;wing<2;wing++){
    const mid=-10.8*wing, w=wing?5.1:5.7, eave=wing?4.8:5.89, pitch=wing ? .31 : .49
    const front=-1.7*wing, depth=10+front, ridge=eave+w*pitch
    b.box(beam,mid,eave*.5,front-depth*.5,w*2,eave,depth)
    b.box(cedar,mid,eave*.5,front-depth*.5,w*2+.08,eave-.19,depth+.065)
    // Vertical wooden boards run up into the triangular end walls.
    for(let i=-19;i<=19;i++){
      const u=i*w/19.5,h=ridge-Math.abs(u)*pitch
      b.box(i%2?cedar:'ac522a',mid+u,h*.5,front-depth*.5,w/19.6,h,depth+.16)
    }
    b.box(fascia,mid,.35,front-depth*.5,w*2+.19,.74,depth+.35)
    for(const side of [-1,1]){
      const span=w+.64, run=Math.hypot(span,span*pitch)
      const tilt=[0,0,-side*Math.atan(pitch)]
      const cx=mid+side*span*.5,cy=ridge-pitch*span*.5
      b.box(fascia,cx,cy,front-depth*.5,run+.09,.4,depth+2.4,tilt)
      b.box(pinewood,cx,cy,front+1.235,run+.07,.15,.125,tilt)
      b.box(snow,cx,cy+.355,front-depth*.5,run+.28,.47,depth+2.56,tilt)
      b.box(beam,mid+side*(w-.14),eave*.5,front+.13,.3,eave,.38)
    }
    const strand=[]
    for(let i=0;i<=26;i++){
      const u=(i-13)*(w+.54)/13,h=ridge-Math.abs(u)*pitch
      strand.push([mid+u,h-.19-.215*sin(PI*i/6.5)**2,front+1.32])
      if(i%3===1)b.ball(snow,mid+u,h+.285,front+1.21,.35,.22,.19)
    }
    lightString(b,l,strand)
    s.add(mid,0,front-depth/2+(wing?1:0),w*(wing?1.29:1.58),wing?6.82:8.55,.52)

    const n=wing?6:7
    for(let i=0;i<n;i++){
      const u=mid+(i-(n-1)*.5)*1.45, entry=!wing&&i>=2&&i<=4
      const near=front+.127
      b.box(fascia,u,2.07,near,1.48,3.73,.17)
      b.box('!ffa134',u,entry?2.06:2.41,near+.106,1.32,entry?3.39:2.69,.08)
      b.box('!ffde76',u,entry?2.14:2.22,near+.161,1.27,entry?2.89:2.15,.04)
      if(entry){
        b.box(fascia,u,1.3,near+.25,1.45,.145,.12)
        b.box('!ffc965',u,3.5,near+.25,1.31,.52,.075)
        b.box(fascia,u,3.08,near+.258,1.43,.13,.112)
        b.box('54404a',u,.372,near+.261,1.356,.262,.12)
      }else{
        b.box(fascia,u,3.084,near+.215,1.42,.121,.122)
        b.box(snow,u,.956,near+.35,1.47,.193,.435)
        b.star('!fff8dc',u,2.22,near+.213,.374)
      }
      if(i%2)l.add(u,2.5,near+.611,4.13,'ffa02d')
    }
  }
  for(let i=0;i<4;i++)windowPane(b,l,5.71,2.412,-1.388-i*2.332,1.74,2.61,true)
  // An illuminated storefront with a separate roof-mounted orange K.
  b.box(fascia,0,4.91,.35,10.97,1.846,.532)
  for(let side of [-1,1]){
    b.box('!ff9339',0,4.91+side*.873,.644,10.91,.058,.07)
    b.box(beam,side*5.216,2.064,.925,.355,4.14,.349)
    b.box(fascia,side*5.216,.564,.925,.443,1.136,.499)
    b.rod(beam,[side*5.207,3,.94],[side*4.087,3.866,.94],.124)
  }
  b.box('!ff6717',0,6.966,.287,2.081,2.028,.421)
  b.box('!ffffff',-.485,6.97,.556,.42,1.53,.105)
  for(const d of [-1,1])b.box('!ffffff',.164,6.97+d*.337,.566,1.165,.389,.113,[0,0,d*.805])
  b.box(beam,0,3.941,.612,11.27,.197,1.615)
  b.box(snow,0,4.055,1.083,11.4,.188,.746)
  b.box('787588',0,.08,.693,10.95,.16,1.44)
  const c=document.createElement('canvas')
  c.width=1536;c.height=220
  const ink=c.getContext('2d')
  ink.textAlign='center';ink.textBaseline='middle'
  ink.font='1000 202px Nunito, Arial, sans-serif'
  ink.fillStyle='#fff8db'
  ink.fillText('JOUNIN KAUPPA',768,117,1492)
  const map=new T.CanvasTexture(c)
  const sign=new T.Mesh(new T.PlaneGeometry(10.48,1.57),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  sign.position.set(0,4.905,.662);shop.add(sign)
  b.mesh(shop);l.build(shop);s.build(shop)
}

function car(b,shade,x,z,a,paint,rack){
  const tire='1d2034', chrome='bec8e2', glass='3b6385'
  b.at(x,0,z,a,()=>{
    b.box(tire,0,.476,0,1.928,.369,4.18)
    b.box(paint,0,.854,0,2.038,.71,4.335)
    b.box(glass,0,1.415,-.232,1.858,.694,2.762)
    b.box(paint,0,1.771,-.234,1.949,.185,2.841)
    b.box(snow,0,1.914,-.244,1.975,.13,2.868)
    b.box(snow,0,1.233,1.849,2.019,.107,.566)
    b.box(glass,0,1.464,1.394,1.876,.875,.132,[-.747,0,0])
    b.box(tire,0,.867,2.206,.941,.296,.113)
    b.box(chrome,0,.607,2.247,.473,.157,.107)
    for(const d of [-1,1]){
      b.box('!fff4bf',d*.757,.964,2.172,.441,.226,.133)
      b.box('!ff4423',d*.741,.903,-2.186,.395,.266,.122)
      b.box(paint,d*.924,1.448,1.401,.089,.876,.112,[-.747,0,0])
      b.box(paint,d*.931,1.47,-.191,.08,.668,.122)
      b.box(paint,d*.931,1.47,-1.564,.095,.668,.144)
      b.box(paint,d*1.051,1.311,1.192,.34,.154,.196)
      if(rack)b.box('30334b',0,2.019,d*.814,1.569,.124,.167)
      for(const h of [-1,1]){
        b.tube(tire,d*.983,.419,1.35*h,.462,.462,.251,12,[0,0,PI/2])
        b.tube(chrome,d*1.113,.419,1.35*h,.268,.268,.049,8,[0,0,PI/2])
      }
    }
    if(rack)b.ball('324967',0,2.264,0,.66,.337,1.672)
  })
  for(const d of [-1,1])shade.add(x+sin(a)*d*.946,0,z+cos(a)*d*.946,1.826,1.841,.52)
}

// The giant wooden reindeer stands on its own island in the car park.
function monument(parent,x,z){
  const root=group(parent,x,0,z),b=new Model(),l=new Lights()
  root.rotation.y=-.34
  const coat='c17a42',top='eda95a',velvet='77422c',cream='fff2cd',hoof='493044'
  b.box('454258',0,.324,0,6.24,.684,3.189)
  b.box('aa7451',0,.534,0,6.44,.25,3.353)
  b.box(snow,0,.731,0,6.612,.211,3.47)
  b.box(wood,0,.432,1.696,2.12,.467,.12)
  for(let i=-1;i<=1;i++)b.star('!ffdb65',i*.686,.432,1.77,.215)
  for(const d of [-1,1]){
    // A stride frozen in carved timber, with the farther feet offset.
    for(const side of [-1,1]){
      const thigh=[.29+side*1.407,3.924,d*.57]
      const knee=[.29+side*1.635+d*.249,2.455,d*.655]
      const ankle=[.126+side*1.613+d*.466,1.098,d*.711]
      b.rod(coat,thigh,knee,.551,.295,9)
      b.ball(coat,...knee,.297,.36,.292)
      b.rod(top,knee,ankle,.261,.184)
      b.ball(hoof,ankle[0]-.073,1.017,ankle[2],.405,.264,.295)
    }
  }
  b.ball(coat,.426,4.021,0,2.541,1.394,1.094,null,16)
  b.ball(cream,2.341,4.061,0,.716,.936,.749)
  b.ball(top,2.938,4.581,0,.584,.314,.272,[0,0,.374])
  b.ball(snow,.634,5.246,0,1.673,.192,.631)
  b.rod(coat,[-1.09,4.029,0],[-2.037,6.33,0],1.131,.687,14)
  b.rod(cream,[-1.874,3.369,0],[-2.415,5.929,0],.157,.611,10)
  b.ball(red,-1.899,5.582,0,.993,.459,1.015,[0,0,.298],14)
  b.ball(gold,-2.874,5.018,.117,.403)
  b.ball(hoof,-2.909,4.711,.115,.111)
  b.ball(coat,-2.182,6.42,0,1.124,1.083,.951,null,14)
  b.ball(cream,-2.982,6.191,0,1.012,.664,.742)
  b.ball('!f23924',-3.807,6.455,0,.398,.367,.371)
  l.add(-4.13,6.526,.229,1.77,'ff4821')
  for(const d of [-1,1]){
    b.ball(cream,-2.55,6.698,.818*d,.242,.331,.169)
    b.ball(hoof,-2.595,6.686,.944*d,.133,.231,.083)
    b.ball('!ffffff',-2.647,6.787,1.009*d,.054)
    b.ball(top,-1.224,6.949,.75*d,.738,.331,.317,[0,-d*.31,.396])
    b.ball(velvet,-1.173,6.975,.943*d,.499,.195,.21,[0,-d*.31,.396])
    // The two crowns flare in opposite directions for a readable silhouette.
    const point=(x,y,z)=>[x+d*(y-7)*.338,y,z*d]
    const sweep=[point(-2.022,7,.38),point(-1.912,8.011,1.073),point(-1.338,8.882,1.487),
      point(-.313,9.151,1.818),point(.515,9.494,1.93),point(.792,10.271,2.007)]
    for(let i=1;i<sweep.length;i++){
      b.rod(velvet,sweep[i-1],sweep[i],.282-i*.034,.262-i*.034,9)
      b.ball(velvet,...sweep[i],.264-i*.034)
    }
    for(const [i,u,v,w] of [[1,-2.841,8.757,1.352],[2,-1.806,9.985,1.687],[3,-.519,10.242,1.943],[4,.338,10.356,2.032]]){
      const p=point(u,v,w)
      b.rod(velvet,sweep[i],p,.178,.087)
      b.ball(top,...p,.103)
    }
  }
  b.mesh(root);l.build(root)
}

// The distant landmark, including its car park and trees, takes one draw call.
function distantShop(b,x,z,a){
  b.at(x,0,z,a,()=>{
    for(const [mid,w,h,rise,front] of [[0,5.7,5.89,2.79,0],[-10.8,5.1,4.8,1.58,-1.7]]){
      const depth=10+front
      b.box('ba5e32',mid,h/2,front-depth/2,w*2,h,depth)
      for(let i=1;i<5;i++)b.box('ba5e32',mid,h+rise*(i-.5)/5,front-depth/2,2*w*(1-i/5),rise/5,depth)
      for(const d of [-1,1]){
        b.box(snow,mid+d*w/2,h+rise/2+.29,front-depth/2,Math.hypot(w,rise)+1,.68,depth+2.5,[0,0,-d*Math.atan(rise/w)])
      }
      for(let i=-3;i<=3;i++)b.box(lamp,mid+i*1.38,2.27,front+.14,1.12,2.81,.32)
    }
    b.box(timber,0,4.95,.42,10.87,1.8,.49)
    b.box('!ff6717',0,6.97,.35,2.08,2.03,.42)
    b.box('!fff9dd',-.45,6.97,.62,.4,1.5,.14)
    for(const d of [-1,1])b.box('!fff9dd',.14,6.97+d*.33,.62,1.23,.42,.14,[0,0,d*.79])
  })
  b.at(9.8,0,-11,-.34,()=>{
    b.box('625060',0,.41,0,6.44,.82,3.35)
    b.ball('c17a42',.426,4.021,0,2.541,1.394,1.094,null,7)
    b.rod('c17a42',[-1.09,4.029,0],[-2.037,6.33,0],1.13,.69)
    b.ball('eda95a',-2.51,6.42,0,1.47,.96,.91,null,7)
    b.ball('!f23924',-3.807,6.455,0,.398,.367,.371,null,5)
    for(const d of [-1,1]){
      for(const e of [-1,1])b.rod('c17a42',[d*1.48,.72,e*.67],[d*1.39,4,e*.58],.22,.45,5)
      b.line('77422c',[[-2,7,d*.41],[-1.4+d*.61,8.88,d*1.5],[.52+d*.8,9.49,d*1.93],[.79+d,10.27,d*2]],.18,5)
      b.rod('77422c',[-1.4+d*.61,8.88,d*1.5],[-1.8+d,10,d*1.7],.19,.12,5)
    }
  })
  for(let i=0;i<5;i++)b.tube('13624c',13.8,2.4+i*1.48,-6.4,3.21-i*.49,.17,3,9)
  b.ball('!ffdb48',13.8,9.87,-6.4,.71,.88,.71,null,5)
}

export function village(scene,obstacles,world){
  const {x:homeX,z:homeZ}=world.home
  const base=world.height(homeX,homeZ),root=group(scene,homeX,base,homeZ)
  const b=new Model(),s=new Shadows(),l=new Lights(),rnd=random(42)
  const crew=[],packages=[]
  const block=(x,z,r,h)=>obstacles.add({x:homeX+x,z:homeZ+z,r,h})

  // The exposed right corner leaves a lane straight out of the forecourt.
  const sx=-11.59,sz=-18.6,a=.34
  const distant=new Model()
  distantShop(distant,sx,sz,a)
  kauppa(root,sx,sz,a)
  for(const u of [-13,-8,-3,0,3]){
    for(const v of [-7.43,u< -4?-4.2:-2.45]){
      block(sx+u*cos(a)+v*sin(a),sz-u*sin(a)+v*cos(a),2.77,u< -4?6.2:8.6)
    }
  }
  monument(root,9.8,-11)
  block(9.8,-11,3.39,10.42)
  s.add(9.8,0,-11,4.979,3.371,.52)
  spruce(root,13.8,-6.4)
  block(13.8,-6.4,2.964,10.8)
  s.add(13.8,0,-6.4,4.691,4.316,.54)
  for(const [x,z,angle,color,roof] of [
    [-11.78,-8.73,1.22,'2376b9',true],[-13.54,-5.02,1.22,'d9432e',false],
    [8.97,-22.68,-.92,'cc352f',true],[11.38,-19.73,-.92,'36958d',false],
    [13.79,-16.79,-.92,'ebbc51',false],[15.22,4.069,-1.67,'1579ae',true],
    [11.69,10.43,-2.11,'bf3948',false],[-12.37,10.06,2.32,'f7ab27',true]
  ]){
    car(b,s,x,z,angle,color,roof)
    distant.box(color,x,.85,z,2,1.57,4.27,[0,angle,0])
    for(const d of [-1,1])block(x+sin(angle)*d*.944,z+cos(angle)*d*.944,1.219,roof?2.59:2)
  }

  for(const [x,z] of [[-12.84,-3.27],[-6.23,-21.72],[6.49,-15.83],[6.35,-26.8],[10.91,-2.58],[9.42,8.79],[-9.374,5.17]]){
    lantern(b,l,x,z);s.add(x,0,z,.81,.64);block(x,z,.244,5.034)
  }
  // A new road or a lake can begin just beyond the car park, so keep the
  // landscaping close to the building and sample the terrain at its edges.
  for(const [x,z,h] of [[-9.32,-12.3,3.5],[-10.48,-11.24,4.1],[-20.7,1.4,11],
    [-21.6,4.49,6],[-26.1,-1.7,13],[-29.3,-5,8],[-17.7,-29.1,13.5],
    [-12.42,-32.69,9.92],[-15.84,-32.33,7.28],[14.87,-27.99,6.61],[19.41,-26.74,10],
    [18.88,-13.64,9.81],[22.36,-14.59,13.43],[22.38,-10.09,8.885],
    [15.86,1.04,8.06],[18.37,3.04,10.42],[11.67,17.49,8.73],[8,22,13.49],
    [-15.04,17.33,9.06],[-19.09,16.46,13.66]]){
    const y=world.height(homeX+x,homeZ+z)-base
    pine(b,x,y-.108,z,h,3);s.add(x,y,z,.31*h,.31*h)
    distant.tube('bcd5ef',x,y+h*.55,z,h*.236,0,h*.9,6)
    block(x,z,h*.17,h)
  }
  for(let j=0;j<52;j++){
    const side=j%2?1:-1
    const x=side*(6.71+rnd()*14.31),z=rnd()*29-17
    if(side===-1&&z< -4||side===1&&z< -7)continue
    const k=.284+rnd()*.817
    b.ball(snow,x,.01,z,1.33*k,.38*k,k,null,7)
  }

  const belt=group(root,-8.576,0,-6.99)
  belt.rotation.y=.543
  const machine=new Model()
  machine.box('633340',0,.68,0,5.44,.438,1.06)
  machine.box('29435b',0,.817,0,5.53,.155,1.125)
  for(let i=-5;i<=5;i++)machine.ball(gold,i*.494,.67,.553,.109)
  for(const d of [-1,1]){
    machine.box(wood,d*2.1,.267,0,.24,.553,.752)
    block(-8.576+d*1.68,-6.99-d*1.013,.886,1.46)
  }
  machine.mesh(belt)
  for(let i=0;i<5;i++){
    const pack=new Model()
    gift(pack,0,0,0,.621,i);packages.push(pack.mesh(belt))
  }
  s.add(-8.576,0,-6.99,3.56,1.551,.337)
  for(const [x,z,angle,i,size] of [
    [-5.949,-2.38,.39,1,1.08],[-6.19,-9.91,.16,2,1],[-8.277,-8.493,.15,3,.948],
    [-8.63,-5.486,1.7,6,1.06],[5.91,-2.949,-.68,5,1.138],[7.31,-4.785,-1.56,4,.922],
    [6.63,-8.47,-.904,7,.938],[6.1,-13.67,-1,8,.924],[9.22,-3.642,-1,9,1.08],
    [-8.53,3.06,1.12,10,.94],[-6.32,-15.68,.248,11,.92],[6.98,1.46,-1.62,12,1]
  ]){
    const m=elf(root,x,z,angle,i,size)
    crew.push({m,i,x,angle});s.add(x,0,z,.82,.633)
  }
  for(let i=0;i<3;i++){
    gift(b,5.93+i*.74,0,-1.653,.623+.137*(i%2),2+i)
    gift(b,-7.49+i*.62,0,-.752,.632,i)
  }
  b.mesh(root);l.build(root);s.build(root)
  const far=distant.mesh(scene,homeX,base,homeZ)
  far.visible=false
  return (t,camera)=>{
    const d2=camera.position.distanceToSquared(root.position)
    root.visible=d2<90*90
    far.visible=!root.visible&&d2<400*400
    if(!root.visible)return
    for(const {m,i,angle,x} of crew){
      m.rotation.y=angle+.23*sin(i+t*1.284)
      m.rotation.z=.064*sin(3.2*t+i*2)
      m.position.y=.107*Math.abs(sin(t*2+i*16))
      m.position.x=x+.188*sin(t*1.5+i)
    }
    packages.forEach((m,i)=>m.position.set((i*1.006+t*.416)%5.03-2.51,.916,0))
  }
}
