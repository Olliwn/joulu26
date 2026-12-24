import map from '../data/features.js'
import local from '../data/terrain.js'
import distant from '../data/horizon.js'

const {abs,min,max,floor,hypot}=Math
const {home,tracks}=map
export const rounds=map.rounds
export const X=8000/7.5,Z=2000
async function unpack(data,width){
  const s=atob(data),bytes=new Uint8Array(s.length)
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const raw=await new Response(stream).arrayBuffer()
  if(!width)return new Uint8Array(raw)
  const h=new Int16Array(raw)
  for(let i=0;i<h.length;i+=width)
    for(let j=i+1;j<i+width;j++)h[j]+=h[j-1]
  return h
}
const [near,far,lakes]=await Promise.all([unpack(local,1153),unpack(distant,817),unpack(map.water)])
function sample(h,w,x,z){
  const i=floor(x),j=floor(z),k=j*w+i
  const u=x-i,v=z-j
  return ((h[k]*(1-u)+h[k+1]*u)*(1-v)+(h[k+w]*(1-u)+h[k+w+1]*u)*v)/30
}
const at=(x,z)=>sample(near,1153,576+x*.5,1056+z*.5)
const level=at(home.x,home.z),c=Math.cos(32*Math.PI/180),s=Math.sin(32*Math.PI/180)
function height(x,z){
  const edge=max(abs(x)-X,abs(z)-Z)
  if(edge>0){
    const u=max(.001,min(815.999,408+(x*c-z*s)/32)),v=max(.001,min(815.999,408+(x*s+z*c)/32))
    const h=sample(far,817,u,v)
    if(edge>=80)return h
    return h+(at(x,z)-h)*(1-edge/80)
  }
  const y=at(x,z)
  if(abs(x-home.x)>43||abs(z-home.z)>43)return y
  const t=max(0,min(1,(hypot(x-home.x,z-home.z)-30)/13))
  return level+(y-level)*t*t*(3-2*t)
}
function water(x,z){
  return abs(x)<1152&&abs(z)<2048&&!!lakes[floor(x+1152)+2304*floor(z+2048)]
}

// Index short lane segments for ski assistance and procedural scenery placement.
const bins=new Map(),nodes=new Map()
const cell=(x,z)=>x*10000+z
function node(x,z){
  const key=x+','+z
  if(!nodes.has(key))nodes.set(key,{x,z,edges:[],cost:Infinity})
  return nodes.get(key)
}
function connect(a,b,kind){
  const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz
  if(!len)return
  const cost=Math.sqrt(len)*(kind==='trail'?1/1.2:1)
  a.edges.push({next:b,cost});b.edges.push({next:a,cost})
  const key=cell(floor((a.x+b.x)/32),floor((a.z+b.z)/32))
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push({x:a.x,z:a.z,dx,dz,len,kind})
}
for(const {points,kind} of tracks){
  if(kind==='slope'||kind==='lift')continue
  let a=node(...points[0])
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i],start=a,n=Math.ceil(hypot(x-a.x,z-a.z)/8)
    for(let j=1;j<=n;j++){
      const b=j===n?node(x,z):node(start.x+(x-start.x)*j/n,start.z+(z-start.z)*j/n)
      connect(a,b,kind);a=b
    }
  }
}
function nearest(x,z,r=6){
  let d=r*r,hit=null
  for(let i=floor((x-r-4)/16);i<=floor((x+r+4)/16);i++)
    for(let j=floor((z-r-4)/16);j<=floor((z+r+4)/16);j++){
      const edges=bins.get(cell(i,j))
      if(!edges)continue
      for(const a of edges){
        const t=min(1,max(0,((x-a.x)*a.dx+(z-a.z)*a.dz)/a.len))
        const u=a.x+a.dx*t,v=a.z+a.dz*t,l=(u-x)**2+(v-z)**2
        if(l<d){hit={x:u,z:v,kind:a.kind,dx:a.dx,dz:a.dz};d=l}
      }
    }
  if(hit)hit.distance=Math.sqrt(d)
  return hit
}
// Route only on the network reachable from the shop. Off-piste endpoints
// have a direct final leg, so a disconnected lane can't trap the arrow.
const network=[node(home.x,home.z)]
network[0].connected=true
for(const n of network)for(const {next} of n.edges)if(!next.connected){
  next.connected=true;network.push(next)
}
function closest(p){
  let best=Infinity,result
  for(const v of network){
    const d=(v.x-p.x)**2+(v.z-p.z)**2
    if(d<best){result=v;best=d}
  }
  return result
}
function route(from,to){
  const start=closest(from),end=closest(to)
  const heap=[],path=[{x:to.x,z:to.z}]
  for(const n of network)n.cost=Infinity
  function visit(n,cost,prev){
    if(cost>=n.cost)return
    n.cost=cost;n.prev=prev
    const rank=cost+hypot(n.x-end.x,n.z-end.z)/1.2
    let i=heap.length
    while(i>0){
      const j=(i-1)>>1
      if(heap[j].rank<=rank)break
      heap[i]=heap[j];i=j
    }
    heap[i]={n,rank,cost}
  }
  visit(start,0,null)
  while(heap.length){
    const {n,cost}=heap[0],last=heap.pop()
    if(n===end)break
    if(heap.length){
      let i=0
      while(i*2+1<heap.length){
        let j=i*2+1
        if(heap[j+1]?.rank<heap[j].rank)j++
        if(last.rank<=heap[j].rank)break
        heap[i]=heap[j];i=j
      }
      heap[i]=last
    }
    if(cost===n.cost)for(const edge of n.edges)visit(edge.next,cost+edge.cost,n)
  }
  for(let v=end;v;v=v.prev)path.push({x:v.x,z:v.z})
  return path.reverse()
}
export const world={...map,water,height,nearest,route}

export class Obstacles{
  bins=new Map()
  add(o){
    const key=cell(floor(o.x/40),floor(o.z/40))
    if(!this.bins.has(key))this.bins.set(key,new Set())
    this.bins.get(key).add(o)
    return o
  }
  remove(o){this.bins.get(cell(floor(o.x/40),floor(o.z/40)))?.delete(o)}
  near(x,z){
    const list=[],u=floor(x/40),v=floor(z/40)
    for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
      const bin=this.bins.get(cell(i,j))
      if(bin)list.push(...bin)
    }
    return list
  }
}
