// A single graph for StockMusic, recorded gestures and the fireworks.
window.installSkySound=function(getGraph){
  const forced=new URLSearchParams(location.search).has('mute');
  let active=false, blocked=forced, ctx,bus,bed,music,track;
  const clips=new Map();
  let uiQuietUntil=0,last=-1,playing=false;
  const enabled=()=>active&&!blocked&&!document.hidden;
  function volume(){
    if(!bed)return;
    const t=ctx.currentTime,g=bed.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(enabled() ? .22:0,t,.025);
  }
  // Fetch and decode silently. Only a trusted user gesture can start a source.
  function load(){
    if(track)return track;
    const job=fetch('lantern.mp3?v=182996',{priority:'low'}).then(r=>{
      if(!r.ok)throw Error('music');
      return r.arrayBuffer();
    }).then(async bytes=>{
      const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      if(!Offline)return bytes;
      try{return await decode(new Offline(2,1,32000),bytes.slice(0))}catch{return bytes}
    }).catch(()=>{track=null;return null});
    return track=job;
  }
  const decode=(graph,data)=>new Promise((ok,fail)=>graph.decodeAudioData(data,ok,fail));
  if(!blocked){
    // A gesture can still start fetching music immediately via score().
    if(document.readyState==='complete')load();
    else window.addEventListener('load',()=>{if(!blocked)load()},{once:true});
  }
  async function score(){
    if(music||playing||!enabled())return;
    playing=true;
    try{
      const data=await load();
      if(!data||!enabled())return;
      const buffer=data instanceof ArrayBuffer?await decode(ctx,data.slice(0)):data;
      if(!enabled())return;
      const source=ctx.createBufferSource();
      source.buffer=buffer;source.loop=true;source.loopStart=1.14;
      source.connect(bed);volume();source.start(0,1.14);music=source;
    }catch{track=null}finally{playing=false}
  }
  function wake(){
    if(!enabled())return false;
    try{
      if(!ctx){
        const graph=getGraph();if(!graph)return false;
        ctx=graph.ctx;bus=graph.bus;bed=ctx.createGain();bed.gain.value=0;bed.connect(bus);
      }
      if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
      score();return true;
    }catch{return false}
  }
  function update(){
    if(enabled())wake();
    if(!ctx)return;
    volume();
    bus.gain.setTargetAtTime(enabled() ? .45:0,ctx.currentTime,.009);
    if(!enabled()){ctx.suspend().catch(()=>{})}
  }
  document.addEventListener('visibilitychange',update);
  document.addEventListener('keydown',e=>{
    if(e.isTrusted&&!blocked&&!e.repeat&&(e.key==='Enter'||e.key===' ')&&e.target.matches?.('.nian')){
      active=true;wake();
    }
  },true);
  window.addEventListener('pagehide',()=>{if(ctx)ctx.suspend().catch(()=>{})});
  window.addEventListener('pageshow',update);
  // Original string lights: one random pitch per tap, plus a delayed overtone.
  function ringLamp(){
    const t=ctx.currentTime+0.01;
    const f=1046*Math.pow(2,(Math.floor(Math.random()*5)*2)/12);
    function tone(hz,type,peak,duration,delay=0){
      const osc=ctx.createOscillator(),amp=ctx.createGain(),at=t+delay;
      osc.type=type;
      osc.frequency.setValueAtTime(hz,at);
      amp.gain.setValueAtTime(0,at);
      amp.gain.linearRampToValueAtTime(peak,at+0.006);
      amp.gain.exponentialRampToValueAtTime(0.0005,at+duration);
      osc.connect(amp).connect(bus);
      osc.start(at);
      osc.stop(at+duration+0.02);
    }
    tone(f,'triangle',0.06,0.5);
    tone(f*2.01,'sine',0.025,0.35,0.01);
  }
  // The same tactile vocabulary is used on the three sets of illustrated cards.
  const effects={
    lantern:['paper',.24,.79],seal:['seal',.63],cloud:['cloud',.27],nian:['cloud',.68],
    wish:['burst',.34],
  };
  // Decode only the tapped clip, synchronously, once. The original recording
  // and pitch are available even when the larger secondary effects are delayed.
  function sampleBuffer(sample){
    if(clips.has(sample))return clips.get(sample);
    const encoded=window.skyTaps?.[sample]||window.skyEffects?.[sample];
    if(!encoded)return null;
    const bytes=atob(encoded), buffer=ctx.createBuffer(1,bytes.length/2,24000);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const v=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);
      data[i]=(v>=32768?v-65536:v)/32768;
    }
    clips.set(sample,buffer);
    return buffer;
  }
  function cue(kind,i=0){
    if(!enabled()||!ctx)return;
    const t=ctx.currentTime;
    if(kind==='launch'){uiQuietUntil=t+3.7;return}
    if(kind!=='choice' && (t<uiQuietUntil || (kind!=='lamp'&&!effects[kind])))return;
    const gap=['lamp','lantern','cloud','nian'].includes(kind) ? .032 : .145;
    if(kind!=='choice' && t-last<gap)return;
    if(kind==='lamp'){last=t;ringLamp();return}
    const [sample,level,speed=1]=kind==='choice'?['choice',.24]:effects[kind];
    const buffer=sampleBuffer(sample);
    if(!buffer)return;
    last=t;
    const rate=kind==='nian'?[.84,1,1.26][i]||.84:kind==='wish'?[1.14,1.04,.95,1.08,.87,.98][i]||1:speed;
    const src=ctx.createBufferSource(),amp=ctx.createGain();
    src.buffer=buffer;src.playbackRate.value=rate;
    amp.gain.setValueAtTime(level,t);
    if(kind!=='choice'){
      const duration=buffer.duration/rate;
      amp.gain.setValueAtTime(level,t+duration*.8);
      amp.gain.linearRampToValueAtTime(0,t+duration);
    }
    src.connect(amp);amp.connect(bus);src.start(t);
  }
  document.addEventListener('click',e=>{
    // Saving an image or following a link must never start or resume audio.
    if(!e.isTrusted||blocked||e.target.closest('#sky-print,a'))return;
    active=true;
    if(!wake())return;
    // Only explicit game objects have sounds. Navigation and new UI controls
    // default to silent, including share, copy, back and close.
    const b=e.target.closest('.dp,.tube,.ink-sw,.shape-sw');
    if(!b||b.disabled||b.closest('#guide,#devBar,#signs[data-picking]'))return;
    if(b.matches('.dp,.tube,.ink-sw'))cue('seal');
    else if(b.matches('.shape-sw'))cue('wish',Number(b.dataset.ans)||0);
  },true);
  return {cue,enabled,block(v){blocked=forced||v;update()}};
};
