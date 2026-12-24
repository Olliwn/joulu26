// An original 6/8 winter tune. Each bar pairs a harp voicing with six
// eighth-note slots for the music box. Zero leaves room for the bell to ring.
const D=[50,57,62,66], G=[43,55,59,62], Bm=[47,54,59,62], A=[45,52,57,61]
const Em=[47,52,55,64], Fsm=[42,54,57,61]
const score=[
  [D,  69,0,74,78,0,76], [G,  74,0,0,71,0,0],
  [Bm, 66,0,69,74,0,73], [A,  69,0,0,0,0,0],
  [G,  71,0,74,79,0,78], [D,  76,0,74,69,0,66],
  [Em, 67,0,71,76,0,74], [A,  73,0,0,0,0,0],
  [Bm, 74,0,73,71,0,66], [Fsm,69,0,0,0,0,73],
  [G,  71,0,67,62,0,67], [D,  69,0,0,0,0,0],
  [Em, 64,0,67,71,0,69], [Bm, 66,0,0,62,0,66],
  [G,  67,0,71,74,0,76], [A,  73,0,0,0,0,69],
  [D,  74,0,78,81,0,78], [G,  79,0,0,74,0,71],
  [Bm, 78,0,76,74,0,69], [Fsm,73,0,0,0,0,0],
  [Em, 71,0,74,76,0,79], [A,  76,0,73,69,0,0],
  [D,  74,0,0,0,0,0],    [D,   0,0,0,0,0,0]
]
const beat=.335
const chimes={
  start:[69,74,78], deliver:[74,78,81,86], win:[62,69,74,78,81,0,78,81,86],
  boost:[74,76,78,81], land:[50,57], miss:[66,62], star:[81,86]
}
const limit=x=>Math.min(1,Math.max(x,0))

// Render each instrument just once. Slightly detuned stereo overtones keep
// the resonances moving without a constantly running synth or large assets.
function instrument(ctx,note,length,attack,partials){
  const rate=24000
  const buffer=ctx.createBuffer(2,length*rate,rate)
  for(let channel=0;channel<2;channel++){
    const data=buffer.getChannelData(channel)
    for(const [ratio,level,decay] of partials){
      const hz=440*2**((note-69)/12)*ratio*(1+channel*.00075)
      for(let i=0;i<data.length;i++){
        const t=i/rate
        data[i]+=Math.sin(2*Math.PI*hz*t)*level*Math.exp(-t/decay)
      }
    }
    for(let i=0;i<data.length;i++){
      data[i]*=limit(i/(rate*attack))*limit((data.length-i)/(rate*.06))
    }
  }
  return {buffer,note}
}

export class Sound {
  constructor(){
    this.enabled=false
    this.paused=false
    this.step=0
    this.nextBeat=0
    this.nextBell=0
    this.lastCue={}
    this.unlock=()=>this.wake()
  }

  init(){
    const Context=window.AudioContext||window.webkitAudioContext
    const ctx=this.ctx=new Context()
    this.master=ctx.createGain()
    this.master.gain.value=0
    this.master.connect(ctx.destination)

    this.harp=instrument(ctx,55,1.85,.009,[[1,.73,.52],[2,.28,.31],[3,.15,.17],[4,.04,.08]])
    this.bell=instrument(ctx,74,2.35,.006,[[1,.7,.6],[2.003,.17,.3],[3.01,.08,.22],[4.21,.12,.075]])
    this.jingle=instrument(ctx,90,.36,.002,[[1,.2,.06],[1.62,.4,.055],[2.35,.31,.045],[3.32,.19,.065],[4.52,.25,.025]])

    // One filtered echo for the whole ensemble.
    this.echo=ctx.createDelay(1)
    this.echo.delayTime.value=beat*1.5
    const tone=ctx.createBiquadFilter()
    tone.frequency.value=2400
    const tail=ctx.createGain()
    tail.gain.value=.18
    this.echo.connect(tone).connect(tail)
    tail.connect(this.echo)
    tail.connect(this.master)

    const noise=ctx.createBuffer(2,24000*3,24000)
    for(let i=0;i<2;i++){
      const channel=noise.getChannelData(i)
      for(let j=0;j<channel.length;j++)channel[j]=Math.random()*2-1
    }
    const air=ctx.createBufferSource()
    air.buffer=noise
    air.loop=true
    this.wind=ctx.createGain()
    this.wind.gain.value=0
    this.filter=ctx.createBiquadFilter()
    this.filter.type='lowpass'
    this.filter.Q.value=-3
    air.connect(this.filter).connect(this.wind).connect(this.master)
    air.start()
    ctx.onstatechange=()=>this.listen()
  }

  listen(){
    const waiting=this.enabled&&!this.paused&&this.ctx.state!=='running'
    for(const event of ['pointerdown','keydown','touchend']){
      if(waiting)window.addEventListener(event,this.unlock,{passive:true})
      else window.removeEventListener(event,this.unlock)
    }
  }

  wake(){
    clearTimeout(this.sleepTimer)
    const ctx=this.ctx
    if(this.enabled&&!this.paused){
      this.master.gain.setTargetAtTime(1,ctx.currentTime,.035)
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
    }else{
      this.master.gain.setTargetAtTime(0,ctx.currentTime,.012)
      this.sleepTimer=setTimeout(()=>ctx.suspend().catch(()=>{}),95)
    }
    this.listen()
  }

  enable(on){
    if(on&&!this.ctx){
      try{this.init()}catch{
        this.ctx?.close().catch(()=>{})
        this.ctx=null
        return false
      }
    }
    this.enabled=Boolean(on)
    if(this.ctx)this.wake()
    return this.enabled
  }

  play(voice,pitch,level,at){
    const source=this.ctx.createBufferSource()
    source.buffer=voice.buffer
    source.playbackRate.value=2**((pitch-voice.note)/12)
    const gain=this.ctx.createGain()
    gain.gain.value=level
    source.connect(gain)
    gain.connect(this.master)
    if(voice!==this.jingle)gain.connect(this.echo)
    source.start(at)
  }

  cue(name){
    if(!this.enabled||this.paused||!chimes[name])return
    const now=this.ctx.currentTime
    if(now-(this.lastCue[name]??-1)<.19)return
    this.lastCue[name]=now
    const step=name==='boost' ? .06 : name==='win' ? .18 : .119
    const voice=name==='land'||name==='miss'?this.harp:this.bell
    const level=name==='boost'||name==='star' ? .052 : .105
    chimes[name].forEach((pitch,i)=>{
      if(pitch)this.play(voice,pitch,level,now+i*step)
    })
    if(name==='land'||name==='deliver')this.play(this.jingle,89,.064,now)
  }

  update(speed,air,paused){
    if(this.paused!==paused){
      this.paused=paused
      if(this.ctx)this.wake()
    }
    if(!this.enabled||paused||this.ctx.state!=='running')return
    const now=this.ctx.currentTime
    const motion=limit(Math.abs(speed)/55),flight=limit(air/9)
    if(now>=(this.nextWind||0)){
      this.nextWind=now+.09
      this.wind.gain.setTargetAtTime(.009+.146*motion+.032*flight,now,.25)
      this.filter.frequency.setTargetAtTime(245+motion*670+flight*215+45*Math.sin(now*1.8),now,.26)
    }
    if(motion>.06&&now>=this.nextBell){
      const pitch=86+Math.random()*8
      const level=(.019+.027*motion)*(1-.55*flight)
      this.play(this.jingle,pitch,level,now)
      this.play(this.jingle,pitch+3,level*.66,now+.035+Math.random()*.053)
      this.nextBell=now+(.42+Math.random()*.17)/(1+motion*1.77)
    }

    if(this.nextBeat>now+.12)return
    const at=Math.max(now,this.nextBeat)
    const bar=Math.floor(this.step/6)%score.length
    const pass=Math.floor(this.step/(score.length*6))
    const slot=this.step%6
    const [chord,...tune]=score[bar]
    const pattern=pass%2?[0,2,1,3,-1,2]:[0,-1,1,2,3,-1]
    const note=chord[pattern[slot]]
    if(note)this.play(this.harp,note,slot===0 ? .073 : .041,at)
    // Alternate full phrases with instrumental breaks on subsequent passes.
    const rest=pass%3===2&&bar<8||pass%2===1&&bar>=8&&bar<16
    if(tune[slot]&&!rest)this.play(this.bell,tune[slot],slot===0 ? .043 : .034,at+.014)
    this.nextBeat=at+beat
    this.step++
  }
}
