// The stick owns one pointer. A second thumb can change height or deliver
// without interrupting a turn. A third contact may drag the camera.
export function bindTouch(deliver){
  const stick=document.getElementById('stick')
  const knob=document.getElementById('knob')
  const buttons=document.querySelectorAll('#touch button')
  const active=new Map()
  const axis={drive:0,turn:0}
  let pointer=null,center
  function move(e){
    if(e.pointerId!==pointer)return
    const x=(e.clientX-center.x)/center.radius
    const y=(center.y-e.clientY)/center.radius
    const mag=Math.max(1,Math.hypot(x,y))
    const dx=x/mag,dy=y/mag
    knob.style.transform='translate('+dx*72+'%,'+(-dy*72)+'%)'
    axis.drive=Math.abs(dy)>.26?Math.sign(dy):0
    axis.turn=Math.sign(dx)*Math.min(1,Math.max(0,(Math.abs(dx)-.23)/.59))
  }
  function release(){
    pointer=null
    axis.drive=axis.turn=0
    knob.style.transform=''
  }
  stick.onpointerdown=e=>{
    if(pointer!==null)return
    pointer=e.pointerId
    stick.setPointerCapture(pointer)
    const r=stick.getBoundingClientRect()
    center={x:r.left+r.width/2,y:r.top+r.height/2,radius:r.width*.40}
    move(e)
  }
  stick.onpointermove=move
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(e.pointerId===pointer)release()
  }
  for(const b of buttons){
    b.onpointerdown=e=>{
      b.setPointerCapture(e.pointerId)
      active.set(e.pointerId,b)
      b.classList.add('held')
      if(b.dataset.key==='KeyE')deliver()
    }
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
      active.delete(e.pointerId)
      if(![...active.values()].includes(b))b.classList.remove('held')
    }
  }
  return {axis,held(code){
    for(const button of active.values())if(button.dataset.key===code)return true
    return false
  },reset(){
    release()
    for(const b of buttons)b.classList.remove('held')
    active.clear()
  }}
}
