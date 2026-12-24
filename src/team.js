import {T,Model,Lights,Shadows,group,PI,TAU,sin,cos,clamp,random} from './graphics.js'
const red='e32229',dark='94172a',gold='ffb129',cream='fff6d9',white='fffaf2',boot='392537'
const wrapping=['f12b3f','1ba683','507adb','fe9d23','be3e8e','75be3c']
export function gift(b,x,y,z,w,i=0){
  const h=w*(i%3===1?1.14:.84),r=i%3===0?'ffce36':'fff1bd',c=wrapping[i%6]
  b.box(c,x,y+h/2,z,w,h,w)
  b.box(c,x,y+h*.86,z,w*1.06,h*.23,w*1.06)
  for(const d of [-1,1]){
    b.box(r,x,y+h/2,z,w*(d===1?.16:1.073),h*1.016,w*(d===1?1.073:.16))
    b.ball(r,x+w*.115*d,y+h*1.075,z,.15*w,.072*w,.085*w,[0,0,d*.44],6)
  }
}
function hat(b,y,r,c,tilt=1,striped=false){
  const point=(a,h,z=0)=>[r*tilt*a,y+r*h,z*r]
  const pts=[point(0,0),point(.12,.54),point(.49,.88),point(.99,.92),point(1.42,.43)]
  const sizes=[1,.84,.59,.34,.06]
  for(let i=0;i<4;i++){
    b.rod(striped&&i===1?cream:c,pts[i],pts[i+1],r*sizes[i],r*sizes[i+1],12)
    if(i)b.ball(c,...pts[i],r*sizes[i]*.99,r*sizes[i]*.91,r*sizes[i],null,12)
  }
  b.ball(white,...pts[4],r*.29)
  b.tube(cream,0,y,0,r*1.065,r*1.04,r*.36,16)
  for(let i=0;i<16;i++)b.ball(white,sin(i*PI/8)*r*.92,y-.04,cos(i*PI/8)*r*.92,r*.22,r*.2,r*.22,null,7)
}
function santa(b){
  b.ball(red,0,1.54,-.48,.79,.94,.69)
  b.tube(boot,0,1.42,-.48,.806,.81,.18,14)
  for(const d of [-1,1]){
    b.rod(red,[d*.57,2,-.53],[d*.88,1.71,-1.16],.314,.215)
    b.rod(cream,[d*.88,1.71,-1.16],[d*.88,1.73,-1.32],.241,.24)
    b.ball('125648',d*.88,1.76,-1.43,.205,.19,.23)
  }
  b.ball(white,0,2.1,-.51,.88,.305,.71)
  b.ball('ffac76',0,2.52,-.57,.64,.57,.62)
  b.ball(white,0,2.55,-.35,.692,.56,.55)
  for(let i=-4;i<=4;i++){
    let x=sin(i*.375),z=cos(i*.375)
    b.ball(cream,x*.58,2.29,-.56-z*.56,.21,.3+z*.18,.215)
    b.ball(white,x*.57,2.39,-.41+z*.58,.18,.24,.19)
  }
  for(const d of [-1,1]){
    b.ball('371e31',d*.28,2.68,-1.14,.044,.068,.045)
    b.ball(white,d*.18,2.44,-1.24,.27,.117,.12,[0,0,-d*.32])
    b.ball('ff9365',d*.61,2.57,-.64,.13)
  }
  b.ball('ef6a4d',0,2.57,-1.26,.171,.14,.175)
  b.at(0,2.85,-.51,-.7,()=>hat(b,0,.707,red,-1))
}
function sled(b){
  b.box(dark,0,.67,0,2.18,.46,3.25)
  b.box(gold,0,.465,0,2.25,.12,3.34)
  b.box(red,0,.995,1.55,2.18,.78,.21,[-.18,0,0])
  b.box(gold,0,1.39,1.635,2.25,.135,.2,[-.18,0,0])
  b.box(red,0,1.04,-1.5,2.18,.62,.21,[.25,0,0])
  b.box(gold,0,1.38,-1.59,2.23,.12,.2)
  b.star(gold,0,.99,1.69,.396)
  for(let d of [-1,1]){
    let x=1.07*d
    b.box(red,x,.94,0,.16,.72,3.22)
    b.box('ff5620',x*1.08,.76,0,.037,.08,3.19)
    const edge=[[x,1.48,1.73],[x,1.32,.7],[x,1.24,-.71],[x,1.42,-1.66],[x,1.69,-1.83],[x,1.78,-1.69]]
    b.line(gold,edge,.077)
    for(let p of edge)b.ball('ffc644',...p,.087)
    b.ball(gold,x,1.47,1.7,.14)
    let rail=[[x,.24,1.99],[x,.1,1.68],[x,.1,-1.59],[x,.23,-1.96],[x,.54,-2.17],[x,.76,-2.1],[x,.8,-1.94]]
    b.line('ffb932',rail,.09)
    for(let p of rail)b.ball(gold,...p,.091)
    for(let z of [-1.1,.99]){
      b.rod('eba22a',[x,.09,z-.1],[x,.51,z+.12],.088)
      b.rod('d47913',[x,.09,z-.1],[x,.51,z-.46],.062)
    }
    for(let i=-2;i<=2;i++)b.ball(gold,x*1.08,1,i*.55,.034,.065,.065)
    b.line(gold,[[d*.31,.99,1.7],[d*.63,.97,1.7],[d*.87,1.11,1.704]],.035)
  }
  santa(b)
  b.ball('ae4724',.29,1.45,.723,.81,.75,.74)
  b.rod('bc5725',[.27,1.87,.76],[.49,2.33,.8],.18,.429,10)
  b.ball(gold,.377,2.06,.78,.29,.095,.285)
  gift(b,-.62,1.01,.98,.784,1)
  b.at(-.58,1.93,.97,.21,()=>gift(b,0,0,0,.53,0))
  gift(b,.33,1.21,1.32,.52,3)
  gift(b,.81,1.12,.47,.43,2)
}
function deer(root,x,z,i){
  const node=group(root,x,0,z),b=new Model()
  const coat=['ac6235','d18140','97502c','c77338'][i],light='ffdfa9',hoof='432836'
  b.ball(coat,0,1.03,0,.456,.494,.85,null,12)
  b.ball(light,0,1.01,.546,.36,.41,.359)
  b.ball(cream,0,1.21,.827,.151,.14,.283,[-.43,0,0])
  b.rod(coat,[0,1.12,-.46],[0,1.855,-.916],.435,.233,12)
  b.rod(light,[0,1.09,-.73],[0,1.63,-1.01],.283,.185)
  b.ball(coat,0,1.886,-1,.416,.416,.469,null,12)
  b.ball(light,0,1.785,-1.33,.313,.252,.37)
  b.ball(i===3?'!ff1e16':'332235',0,1.85,-1.617,.153,.129,.136)
  b.rod(red,[0,1.449,-.651],[0,1.639,-.768],.371,.353,12)
  b.rod(gold,[0,1.57,-.726],[0,1.608,-.75],.381,.36,12)
  b.tube('6b3034',0,1.044,-.19,.51,.51,.166,14,[PI/2,0,0])
  for(let d of [-1,1]){
    b.ball(cream,d*.32,1.974,-1.235,.078,.124,.098)
    b.ball('271c2d',d*.36,1.973,-1.272,.061,.089,.06)
    b.ball(white,d*.39,2.02,-1.29,.023)
    b.ball('ffb721',d*.36,1.497,-.68,.112)
    b.ball(coat,d*.43,2.09,-.917,.301,.123,.144,[0,0,d*.39])
    b.ball(light,d*.48,2.1,-.831,.218,.088,.069,[0,0,d*.39])
    const horn='633330',pt=(a,h,s)=>[d*a,h,s]
    const pts=[pt(.188,2.129,-.92),pt(.285,2.5,-.855),pt(.58,2.674,-.753),pt(.749,2.89,-.64),pt(.78,3.05,-.675)]
    for(let j=1;j<pts.length;j++)b.rod(horn,pts[j-1],pts[j],.108-j*.013,.091-j*.014)
    for(const [j,a,h,s] of [[1,.245,2.931,-1.01],[2,.5,3.048,-.9],[2,.795,2.715,-.98]]){
      b.rod(horn,pts[j],pt(a,h,s),.064,.027)
      b.ball(horn,d*a,h,s,.028)
    }
  }
  b.mesh(node)
  const legs=[]
  for(const d of [-1,1])for(const e of [-1,1]){
    let p=new Model()
    p.rod(coat,[0,.04,0],[0,-.47,.084*e],.155,.092)
    p.rod(light,[0,-.44,.084*e],[0,-.894,0],.093,.065)
    p.ball(hoof,0,-.912,-.041,.106,.104,.165)
    legs.push(p.mesh(node,d*.245,.986,e*.514))
  }
  return {node,legs}
}
export function makeTeam(scene){
  const root=group(scene),body=group(root),b=new Model(),animals=[]
  sled(b)
  const shade=new Shadows()
  shade.add(0,0,0,1.64,2.59,.56)
  for(let i=0;i<4;i++){
    let d=i%2?1:-1,z=i<2?-3.57:-6.38,x=d*1.09
    animals.push(deer(body,x,z,i))
    shade.add(x,0,z,.646,1.276,.53)
    for(let f of [-1,1]){
      let u=x+f*.437
      b.line('622630',[[u,1.18,z-.23],[u,.903,z+1.23],i<2?[d*.897,1.71,-1.4]:[u,1.18,z+2.58]],.035)
      for(let j=0;j<3;j++)b.ball(gold,u,1.17-.061*j,z-.19+j*.33,.058)
    }
  }
  b.mesh(body)
  const under=group(scene);shade.build(under)
  let step=0
  return {root,update(dt,speed,air,steer,slope){
    under.position.copy(root.position);under.position.y-=air
    under.rotation.x=slope*(1-clamp(air))
    under.rotation.y=root.rotation.y
    under.visible=air<6
    under.scale.setScalar(clamp(1-air*.13,.2,1))
    body.rotation.z=steer*.083
    body.rotation.x=slope
    step+=dt*(4+speed*.27)
    const stride=clamp(speed/10+air*.25)
    for(const [i,{node,legs}] of animals.entries()){
      const phase=step+i*2.32
      node.position.y=(.04+.112*stride)*sin(phase*2)+stride*.13+.032
      node.rotation.x=sin(phase)*.041
      legs.forEach((leg,j)=>leg.rotation.x=(j===1||j===2?1:-1)*(.07+stride*.69*sin(phase)))
    }
  }}
}
// Different silhouettes, faces and work clothes for the workshop crew.
export function elf(parent,x,z,angle,i,size=1){
  const b=new Model(),rnd=random(86+i*93)
  const skin=['ffa679','fdbb85','bd724d','ffd2a3'][i%4],hair=['f48824','6e3433','fff2d9','402339','ffca51'][i%5]
  const c=['148562','e53632','1d71a7','8b3a91','dc5129','138675'][i%6]
  const h=.81+rnd()*.36,w=.3+rnd()*.159
  for(let d of [-1,1]){
    b.tube('4b2738',d*.157,.28,0,.09,.119,.46)
    b.ball(boot,d*.16,.115,.068,.146,.119,.229)
    b.ball(gold,d*.16,.187,.277,.047)
    b.rod(c,[d*w*.72,h-.132,0],[d*(w+.12),h-.36,.23],.145,.118)
    b.ball(dark,d*(w+.12),h-.36,.258,.14)
  }
  b.tube(c,0,h*.5+.17,0,w,w*.73,h-.34,12)
  b.tube(boot,0,.543,0,w*.96,w*.938,.11)
  b.box(gold,0,.55,w*.94,.148,.117,.043)
  b.ball(hair,0,h+.248,-.097,.462,.441,.398)
  b.ball(skin,0,h+.256,.054,.433,.403,.418,null,12)
  for(let d of [-1,1]){
    b.rod(skin,[d*.364,h+.22,.04],[d*.638,h+.43,.012],.118,.018)
    b.ball('341f2b',d*.162,h+.305,.446,.039,.066,.034)
    b.ball('fa7562',d*.223,h+.184,.403,.09,.046,.035)
    if(i%3===0)for(let j=0;j<4;j++)b.ball(hair,d*.391,h+.37-j*.143,.188,.116)
    if(i%3===2)b.ball(hair,d*.153,h+.09,.434,.172,.082,.084,[0,0,d*-.29])
    if(i%4===1){
      let pts=[]
      for(let j=0;j<=10;j++)pts.push([d*.16+.129*sin(j*TAU/10),h+.297+.119*cos(j*TAU/10),.474])
      b.line(boot,pts,.016,5)
    }
  }
  b.ball('fa7651',0,h+.209,.494,.103+.072*rnd(),.112,.133)
  b.line(boot,[[-.065,h+.09,.44],[0,h+.063,.44],[.064,h+.09,.44]],.015)
  if(i%4===2)b.rod(cream,[0,h+.139,.223],[0,h-.35,.441],.369,.036,12)
  const cap=i%3?red:c
  if(i%2)hat(b,h+.53,.462,cap,i%3?-1:1,i%5===1)
  else{
    b.rod(cap,[0,h+.484,0],[.227,h+1.34,-.08],.503,.043,12)
    b.ball(white,.227,h+1.34,-.08,.111)
    b.tube(cream,0,h+.51,0,.512,.49,.115,14)
  }
  if(i%3===1)gift(b,0,h-.65,.523,.514,i)
  const m=b.mesh(parent,x,0,z)
  m.rotation.y=angle;m.scale.setScalar(size)
  return m
}
