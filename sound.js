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
  function note(f,delay,amp,duration,end=f,bright=false){
    const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+.006+delay;
    o.type=bright?'triangle':'sine';
    o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+duration*.5);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.005);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g).connect(bus);o.start(t);o.stop(t+duration+.01);
  }
  // A short version of the hanging lantern's triangle + slightly sharp octave.
  // Different strikes share the same key as the score. No pitch sweep or hard cutoff.
  const bellScale=[783.99,880,987.77,1174.66,1318.51,1567.98];
  const turns=[0,2,1,3,2,0,1,2];
  let strike=0;
  function bell(index,delay=0,gain=1,tail=.23){
    const f=bellScale[index]*(1+(Math.random()-.5)*.004);
    note(f,delay,.072*gain,tail,f,true);
    note(f*2.01,delay+.007,.026*gain,tail*.71);
    note(f*.5,delay,.045*gain,.083);
  }
  let paper;
  function fold(){
    if(!paper){
      paper=ctx.createBuffer(1,Math.round(ctx.sampleRate*.18),ctx.sampleRate);
      const ch=paper.getChannelData(0);
      for(let i=0;i<ch.length;i++){
        const u=i/ch.length;
        ch[i]=(Math.random()*2-1)*(.14*Math.sin(Math.PI*u)**2+.09*Math.exp(-120*(u-.23)**2))*(.65+.35*Math.sin(47*u));
      }
    }
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();
    f.type='bandpass';f.frequency.value=1860;s.buffer=paper;s.connect(f).connect(bus);s.start();
  }
  const scale=[392,440,494,587.33,659.25,784,880,988,1174.66];
  function cue(kind,i=0){
    if(!wake())return;
    const t=ctx.currentTime;
    if(kind==='launch'){duckUntil=t+3.7;volume();return;}
    if(kind==='nian'){
      if(t-lastPet<.13)return;
      lastPet=t;
      const line=[[0,3],[2,4,3],[3,5],[5,4,3,0]][pet++%4];
      note(168,0,.22,.19,90);
      line.forEach((k,j)=>{const f=scale[k];note(f*.82,j*.102,.205,.265,f);note(f*2,j*.102,.04,.175,f*2.05,true);});
      return;
    }
    if(kind==='letter'||kind==='finale'||kind==='back')fold();
    if(kind==='letter'){bell(2,.07,.84,.4);bell(4,.19,.7,.42);return;}
    if(kind==='finale'||kind==='land'){[0,2,3,5].forEach((k,j)=>bell(k,j*.085,1,.41));return;}
    if(t<duckUntil||t-lastClick<.058)return;
    const quick=t-lastClick<.2;
    lastClick=t;
    const level=quick ? .64 : 1;
    const pitch=turns[strike++%turns.length];
    if(kind==='back'){bell(0,.015,.67*level,.16);return;}
    if(kind==='seal'){bell(1,0,level,.18);return;}
    if(kind==='friend'){bell([0,1,2,0,2,1][i],0,level,.26);return;}
    if(kind==='wish'){bell([2,3,4,2,3,4][i],0,level,.39);return;}
    if(kind==='plan'){bell([1,2,3,1,2,3][i],0,level,.27);if(!quick)bell(5,.086,.76,.38);return;}
    if(kind==='invite'){bell(2,0,level);if(!quick)bell(3,.079,.86,.33);return;}
    bell(pitch,0,level,quick ? .14 : .225);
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
