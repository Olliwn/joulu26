import {T,Model,Lights,Shadows,label,group,PI,TAU,sin,cos,clamp,random,rgb} from './graphics.js'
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
  const factory=style===5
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
  b.box(factory?'176353':'217066',0,1.508,3.741,1.49,2.97,.16)
  b.box(lamp,0,2.218,3.861,.824,.83,.098)
  b.ball(gold,.529,1.225,3.9,.099)
  b.box(snow,0,.143,3.968,2.253,.293,.866)
  const pts=[]
  for(let i=0;i<=24;i++){
    const u=(i-12)*.414
    pts.push([u,7.87-Math.abs(u)*.72-.26*sin(i*PI/6)**2,4.325])
  }
  lightString(b,l,pts)
  if(factory){
    b.box(timber,0,4.114,3.78,6.27,1.148,.316)
    for(let d of [-1,1]){
      b.box(gold,0,4.114+d*.508,3.96,6.19,.052,.057)
      b.box(gold,d*3.091,4.114,3.96,.068,1.1,.057)
      b.star('!ffcf4a',d*2.694,4.1,3.99,.231)
    }
    label(root,'TOY FACTORY',0,4.11,4.009,4.92,1.05,118)
    // Clock face under the gable.
    for(const [c,r,z] of [[timber,1.061,3.595],[gold,.942,3.735],['!fff1b9',.832,3.787]]){
      b.tube(c,0,6.048,z,r,r,.168,24,[PI/2,0,0])
    }
    for(let i=0;i<12;i++)b.ball(wood,.703*sin(i*PI/6),6.048+.703*cos(i*PI/6),3.895,.051)
    b.line(timber,[[.334,6.32,3.907],[0,6.048,3.91],[-.44,6.45,3.91]],.053)
    for(let d of [-1,1]){
      const x=d*3.08
      for(let i=0;i<10;i++)b.tube(i%2?red:trim,x,5.892+i*.532,-.96,.545,.53,.54,12)
      b.tube(wood,x,10.96,-.96,.69,.69,.337,12)
      b.tube(snow,x,11.166,-.96,.727,.701,.174,12)
    }
  }else{
    windowPane(b,l,0,5.679,3.616,1.61,1.49)
    b.box(wood,-2.85,6.907,-1.04,1.16,3.62,1.086)
    b.box(snow,-2.85,8.737,-1.04,1.43,.272,1.29)
  }
  b.mesh(root);l.build(root)
  return root
}
function spruce(parent,x,z){
  const tree=group(parent,x,0,z),b=new Model(),l=new Lights(),rnd=random(765)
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
export function village(scene,obstacles){
  const root=group(scene),b=new Model(),s=new Shadows(),l=new Lights(),rnd=random(42)
  const crew=[],smoke=[],packages=[]
  function building(x,z,a,k,v){
    const h=house(root,x,z,a,k,v)
    obstacles.push({x,z,r:4.75*k,h:8*k})
    return h
  }
  const factory=building(-9.44,-20.7,.294,1.31,5)
  for(let d of [-1,1])for(let j=0;j<6;j++){
    let puff=new Model()
    puff.ball('a2b1d7',0,0,0,.56,.45,.48)
    smoke.push({m:puff.mesh(factory),d,j})
  }
  building(-17,1,1.36,1.27,2)
  building(-11,-35,.24,1.09,1)
  building(11,-32,-.48,.95,0)
  building(20,-17,-.86,1.17,2)
  building(19,-2,-1.49,1.17,1)
  building(10,17,2.86,1.2,3)
  building(-14,19,-2.6,1.23,0)
  spruce(root,10.6,-8.2)
  obstacles.push({x:10.6,z:-8.2,r:3.4,h:11})
  s.add(10.6,0,-8.2,5.3,4.88,.54)
  for(let [x,z] of [[-9.35,-3.6],[6.23,-6.7],[-4.1,-20],[4.66,-19],[6,5],[-9,9]]){
    lantern(b,l,x,z);s.add(x,0,z,.81,.64)
  }
  for(let [x,z,h] of [[-12.8,-3,9],[-11.7,-5,6],[-17.1,-21,9],[-18,-22,15],[9.2,-21,7.8],[13.3,-17.6,10],[15,1,10],[14,-9,7],[17,3,14],[-14,9,12],[12,12,6],[5,-34,10],[-6,-35,12]]){
    pine(b,x,0,z,h,3);s.add(x,0,z,.31*h,.31*h)
    obstacles.push({x,z,r:h*.17,h})
  }
  for(let i=0;i<63;i++){
    const a=i*2.4,r=24+rnd()*16,x=sin(a)*r,z=cos(a)*r
    if(Math.abs(x)<6||z<0&&Math.abs(Math.abs(x)+z*1.24)<9)continue
    pine(b,x,-.1,z,6+rnd()*9,i%3)
  }
  // A small packing conveyor in front of the workshop.
  const belt=group(root,-6.7,0,-7.76)
  belt.rotation.y=.54
  const machine=new Model()
  machine.box('633340',0,.68,0,5.44,.438,1.06)
  machine.box('29435b',0,.817,0,5.53,.155,1.125)
  for(let i=-5;i<=5;i++)machine.ball(gold,i*.494,.67,.553,.109)
  for(let d of [-1,1])machine.box(wood,d*2.1,.267,0,.24,.553,.752)
  machine.mesh(belt)
  for(let i=0;i<5;i++){
    const pack=new Model()
    gift(pack,0,0,0,.621,i);packages.push(pack.mesh(belt))
  }
  for(const [x,z,angle,i,size] of [[-4.06,-2.53,.43,1,1.07],[-3.36,-7.86,.17,2,1],[-5.5,-12.7,.17,3,.87],[-7.57,-5.76,1.9,6,1],[5.34,-3.96,-.68,5,1.13],[7,-4.42,-1.56,4,.92],[5.4,-9.89,-.87,7,1.04],[4.8,-15,-1,8,.92],[10.7,-2.67,-1,9,1.07],[-8,4,1.14,10,.91],[-3.47,-19,.6,11,.86],[4.75,2,-1.6,12,1]]){
    const m=elf(root,x,z,angle,i,size)
    crew.push({m,i,x,z,angle});s.add(x,0,z,.82,.633)
  }
  for(let j=0;j<70;j++){
    const x=(j%2?1:-1)*(4.27+rnd()*12),z=rnd()*32-24
    const k=.3+rnd()*.91
    b.ball(snow,x,.01,z,1.32*k,.409*k,k,null,7)
  }
  for(let i=0;i<3;i++){
    gift(b,4.74+i*.646,0,-2.68,.572+.13*(i%2),2+i)
    gift(b,-5.43+i*.55,0,-1.21,.602,i)
  }
  b.mesh(root);l.build(root);s.build(root)
  return (t,camera)=>{
    root.visible=camera.position.length()<155
    if(!root.visible)return
    for(const {m,i,angle,x} of crew){
      m.rotation.y=angle+.23*sin(i+t*1.284)
      m.rotation.z=.064*sin(3.2*t+i*2)
      m.position.y=.107*Math.abs(sin(t*2+i*16))
      m.position.x=x+.188*sin(t*1.5+i)
    }
    for(const {m,d,j} of smoke){
      const u=(j*.706+t*.903)%4.236
      m.position.set(3.08*d+.148*u*u,11.33+u,-.96)
      m.scale.setScalar(Math.sin(u/4.236*PI)**.61*(.83+.196*u))
    }
    packages.forEach((m,i)=>m.position.set((i*1.006+t*.416)%5.03-2.51,.916,0))
  }
}
