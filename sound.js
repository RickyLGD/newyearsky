// 迎春锣鼓 • one shared AudioContext, one looping source, no animation loop.
window.installSkySound = function (getGraph) {
  const button=document.getElementById('soundBtn');
  const key='nys.sound', forced=new URLSearchParams(location.search).has('mute');
  let mode=1, ctx, bus, bed, music, loading=false, retry=0, duckUntil=0;
  let lastClick=-1, blocked=forced;
  try { mode=localStorage.getItem(key)==='2'?2:1; } catch {}
  const enabled=()=>!blocked && mode!==2 && !document.hidden;
  const label=()=>{
    const en=document.documentElement.lang.startsWith('en');
    const labels=en?['Music and sounds · tap for sounds only','Sounds only · tap to mute','Muted · tap for music and sounds']:['音乐和音效，点按只保留音效','仅音效，点按静音','静音，点按开启音乐和音效'];
    const m=blocked?2:mode;
    if(!ctx&&m===0)labels[0]=en?'Play music and sounds':'点按播放音乐和音效';
    button.dataset.mix=m;
    button.title=labels[m];button.setAttribute('aria-label',labels[m]);
  };
  label();
  new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function volume(){
    if(!bed)return;
    const t=ctx.currentTime,g=bed.gain;
    g.cancelScheduledValues(t);g.setTargetAtTime((!enabled() || mode || t<duckUntil) ? 0 : .14,t,.055);
    if(enabled()&&!mode&&duckUntil>t)g.setTargetAtTime(.14,duckUntil,.58);
  }
  async function score(){
    if(loading||music||mode||!enabled()||Date.now()<retry)return;
    loading=true;
    try {
      const response=await fetch('lantern.mp3?v=9',{priority:'low'});
      if(!response.ok)throw Error('music');
      const data=await response.arrayBuffer();
      const buffer=await new Promise((ok,fail)=>ctx.decodeAudioData(data,ok,fail));
      music=ctx.createBufferSource();music.buffer=buffer;music.loop=true;
      music.connect(bed);music.start();volume();
    } catch { music=null;retry=Date.now()+15000; }
    finally {loading=false;}
  }
  function wake(){
    if(!enabled())return false;
    try{
      if(!ctx){
        const graph=getGraph();if(!graph)return false;
        ctx=graph.ctx;bus=graph.bus;bed=ctx.createGain();bed.gain.value=0;bed.connect(bus);label();
      }
      if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
      score();return true;
    }catch{return false;}
  }
  function update(){
    label();volume();
    if(!ctx)return;
    bus.gain.setTargetAtTime(enabled() ? .45 : 0,ctx.currentTime,.012);
    if(!enabled())ctx.suspend().catch(()=>{});
    else wake();
  }
  button.onclick=()=>{
    if(forced)return;
    if(!ctx&&!mode&&!blocked){wake();return;}
    mode=blocked?0:(mode+1)%3;blocked=false;
    try{localStorage.setItem(key,mode)}catch{}
    update();if(enabled())wake();
  };
  if(forced)button.disabled=true;
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pagehide',()=>{if(ctx)ctx.suspend().catch(()=>{});});
  window.addEventListener('pageshow',update);
  // Decode once, independently of the much larger background track.
  let bank, pending;
  function prepare(){
    if(!pending){
      const bytes=Uint8Array.from(atob(window.skyFoley.audio),c=>c.charCodeAt(0));
      pending=new Promise((ok,fail)=>ctx.decodeAudioData(bytes.buffer,ok,fail))
        .then(b=>bank=b).catch(()=>{pending=null});
    }
    return pending;
  }
  function cue(kind){
    if(kind!=='launch'&&kind!=='seal')return;
    if(!wake())return;
    const t=ctx.currentTime;
    if(kind==='launch'){duckUntil=t+3.7;volume();return;}
    if(t<duckUntil||t-lastClick<.31)return;
    lastClick=t;
    function play(){
      if(!bank||!enabled()||ctx.currentTime-t>.17||ctx.currentTime<duckUntil)return;
      const src=ctx.createBufferSource(),amp=ctx.createGain(),now=ctx.currentTime;
      src.buffer=bank;
      amp.gain.setValueAtTime(.63,now);
      amp.gain.setValueAtTime(.63,now+.235);
      amp.gain.linearRampToValueAtTime(0,now+.29);
      src.connect(amp).connect(bus);src.start(now);
    }
    if(bank)play();else prepare().then(play);
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('.dp:not(:disabled)'))cue('seal');
  },true);
  return {cue,enabled,block(v){blocked=forced||v;update();}};
};
