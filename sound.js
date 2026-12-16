// 迎春锣鼓 • one shared AudioContext, one looping source, no animation loop.
window.installSkySound = function (getGraph) {
  const button=document.getElementById('soundBtn');
  const key='nys.sound', forced=new URLSearchParams(location.search).has('mute');
  let mode=0, ctx, bus, bed, music, loading=false, retry=0, duckUntil=0;
  let pet=0, lastPet=-1, lastClick=-1, blocked=forced;
  try { mode=[0,1,2][Number(localStorage.getItem(key))]||0; } catch {}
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
    g.cancelScheduledValues(t);g.setTargetAtTime((!enabled() || mode || t<duckUntil) ? 0 : .32,t,.055);
    if(enabled()&&!mode&&duckUntil>t)g.setTargetAtTime(.32,duckUntil,.58);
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
    if(!ctx&&!mode&&!blocked){cue('invite');return;}
    mode=blocked?0:(mode+1)%3;blocked=false;
    try{localStorage.setItem(key,mode)}catch{}
    update();if(enabled())cue('tap');
  };
  if(forced)button.disabled=true;
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pagehide',()=>{if(ctx)ctx.suspend().catch(()=>{});});
  window.addEventListener('pageshow',update);
  // Decode once, independently of the much larger background track.
  let bank, pending, turn=0, currentLion;
  function prepare(){
    if(!pending){
      const bytes=Uint8Array.from(atob(window.skyFoley.audio),c=>c.charCodeAt(0));
      pending=new Promise((ok,fail)=>ctx.decodeAudioData(bytes.buffer,ok,fail))
        .then(b=>bank=b).catch(()=>{pending=null});
    }
    return pending;
  }
  function cue(kind,i=0){
    if(!wake())return;
    const t=ctx.currentTime;
    if(kind==='launch'){
      if(currentLion)currentLion.stop();
      duckUntil=t+3.7;volume();return;
    }
    if(t<duckUntil)return;
    const petTap=kind==='nian';
    if(petTap && t-lastPet<.7)return;
    if(petTap)lastPet=t;
    const rapid=t-lastClick<.2;
    if(t-lastClick<.065&&!petTap)return;
    lastClick=t;
    const wood=['wood1','wood2','wood3'];
    const id=({friend:wood[i%3],wish:'wish',plan:'seal',seal:'box',letter:'page',
      back:'paper',invite:'seal',land:'gong',finale:'lion',nian:'lion',cloud:'cloud'})[kind]||wood[turn++%3];
    const play=()=>{
      if(!bank||!enabled()||ctx.currentTime-t>.17||ctx.currentTime<duckUntil)return;
      let [start,len]=window.skyFoley.marks[id];
      const src=ctx.createBufferSource(),amp=ctx.createGain(),now=ctx.currentTime;
      src.buffer=bank;
      if(id==='lion'){
        if(currentLion)currentLion.stop();
        currentLion=src;
        src.onended=()=>{if(currentLion===src)currentLion=null};
        if(petTap){start+=[0,1.12,2.23][pet++%3];len=.62;}
        else {duckUntil=now+len-.15;volume();}
      }
      const gain=(rapid ? .52 : 1)*(id==='lion' ? .46 : id==='gong' ? .44 : .63);
      amp.gain.setValueAtTime(gain,now);
      amp.gain.setValueAtTime(gain,now+len-.055);
      amp.gain.linearRampToValueAtTime(0,now+len);
      src.connect(amp).connect(bus);src.start(now,start,len);
    };
    if(bank)play();else prepare().then(play);
  }
  // Capture before the question replaces its controls. Never count a scene tap twice.
  document.addEventListener('click',e=>{
    const b=e.target.closest('button,a,.sheet-wrap,.wx-guide,.ink-sw,.shape-sw');
    if(e.target.closest('[data-tap="win"]'))return;
    if(b===button||b?.closest('#guide,#mockDev,#devBar'))return;
    wake();
    if(!b||b.disabled||b.matches('[data-ans],.depot-finale')||b.id==='mainBtn'&&document.querySelector('.stage.arming'))return;
    if(b.matches('.sheet-wrap')&&b!==e.target)return;
    if(b.matches('[data-close],.sheet-close,#sgBack,#sgExit,#cardClose,#dsClose,[data-edit],.sheet-wrap,.wx-guide'))cue('back');
    else if(b.matches('#sgInvite,#sgReport,#shareBtn,#copyShare,#copyMini,#createBtn,#sgSend,#fuse'))cue('invite');
    else if(b.matches('.dp'))cue('seal');
    else if(b.matches('.ink-sw,.shape-sw'))cue('friend',Number(b.dataset.i||2)%6);
    else cue('tap');
  },true);
  return {cue,enabled,block(v){blocked=forced||v;update();}};
};
