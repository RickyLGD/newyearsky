// A single graph for StockMusic, recorded gestures and the fireworks.
window.installSkySound=function(getGraph){
  const button=document.getElementById('soundBtn'), key='nys.sound';
  const forced=new URLSearchParams(location.search).has('mute');
  let active=false, muted=false, blocked=forced, ctx,bus,bed,music,track,bank;
  let duckUntil=0,last=-1,generation=0,playing=false;
  try{muted=localStorage.getItem(key)==='2'}catch{}
  const enabled=()=>active&&!muted&&!blocked&&!document.hidden;
  function label(){
    const en=document.documentElement.lang.startsWith('en'),off=muted||blocked;
    button.dataset.mix=off?2:0;
    button.title=off?(en?'Turn on music and sounds':'开启音乐和音效'):active?
      (en?'Mute music and sounds':'关闭音乐和音效'):(en?'Tap anywhere for music and sounds':'轻点页面开启音乐和音效');
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(active&&!off));
    button.disabled=blocked;
  }
  label();
  new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function volume(){
    if(!bed)return;
    const t=ctx.currentTime,g=bed.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(enabled()&&t>=duckUntil ? .22:0,t,.025);
    if(enabled()&&duckUntil>t)g.setTargetAtTime(.22,duckUntil,.55);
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
  if(!muted&&!blocked)load();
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
      if(!bank){
        const bytes=Uint8Array.from(atob(window.skyFoley.audio),c=>c.charCodeAt(0));
        bank=decode(ctx,bytes.buffer).catch(()=>{bank=null;return null});
      }
      score();return true;
    }catch{return false}
  }
  function update(){
    label();
    if(enabled())wake();
    if(!ctx)return;
    volume();
    bus.gain.setTargetAtTime(enabled() ? .45:0,ctx.currentTime,.009);
    if(!enabled()){generation++;ctx.suspend().catch(()=>{})}
  }
  button.onclick=e=>{
    if(!e.isTrusted||blocked)return;
    muted=active&&!muted;active=true;
    try{localStorage.setItem(key,muted?'2':'0')}catch{}
    update();
  };
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pagehide',()=>{if(ctx)ctx.suspend().catch(()=>{})});
  window.addEventListener('pageshow',update);
  const tones=[0,2,4,7,9,12];
  // The same tactile vocabulary is used on the three sets of illustrated cards.
  const effects={
    lantern:['paper',.24,.79],seal:['seal',.63],lamp:['bell',.27],cloud:['cloud',.27],nian:['wood',.36,.86],
    page:['paper',.24],send:['stamp',.34],tap:['wood',.23],wish:['bell',.22],
    bag:['paper',.35],walk:['step',.27,.87],photo:['stamp',.32,1.18],
    ball:['cloud',.35,.8],song:['bell',.24,1.1],chat:['wood',.26,.84]
  };
  function cue(kind,i=0){
    if(!enabled()||!ctx)return;
    const t=ctx.currentTime;
    if(kind==='launch'){duckUntil=t+3.7;generation++;volume();return}
    if(!effects[kind]||!bank||t<duckUntil||t-last<(kind==='lamp' ? .085:.145))return;
    last=t;
    const token=++generation,[sample,level,speed=1]=effects[kind];
    const [offset,duration]=window.skyFoley.marks[sample];
    const rate=kind==='lamp'?2**((tones[i]-5)/12):kind==='wish'||kind==='tap'?1+i*.035:speed;
    bank.then(buffer=>{
      if(!buffer||token!==generation||!enabled()||ctx.currentTime-t>.2)return;
      const play=(delay,gain,r)=>{
        const src=ctx.createBufferSource(),amp=ctx.createGain(),now=ctx.currentTime+delay;
        src.buffer=buffer;src.playbackRate.value=r;
        amp.gain.setValueAtTime(gain,now);
        amp.gain.setValueAtTime(gain,now+duration*.8/r);
        amp.gain.linearRampToValueAtTime(0,now+duration/r);
        src.connect(amp).connect(bus);src.start(now,offset,duration);
      };
      play(0,level,rate);
      if(kind==='walk')play(.135,level*.72,1.03);
    });
  }
  const plans=['bag','walk','photo','ball','song','chat'];
  document.addEventListener('click',e=>{
    if(!e.isTrusted||blocked||muted||button.contains(e.target))return;
    if(!active){active=true;label()}
    if(!wake())return;
    const b=e.target.closest('button:not(:disabled),.tube,.ink-sw,.shape-sw,[role="button"]');
    if(!b||b.closest('#guide,#devBar'))return;
    const i=Number(b.dataset.ans)||0;
    if(b.matches('.dp,.tube,.ink-sw'))cue('seal');
    else if(b.closest('.sg-page-2'))cue(plans[i]);
    else if(b.closest('.sg-page-1')||b.matches('.shape-sw'))cue('wish',i);
    else if(b.matches('#sgSend,#createBtn,#copyShare,#copyMini'))cue('send');
    else if(b.matches('#mainBtn,#sgInvite,#sgEdit,#sgBack,#sgExit,[data-edit],#shareBtn,#cardClose,#sheetClose'))cue('page');
    else cue('tap',i);
  },true);
  return {cue,enabled,block(v){blocked=forced||v;update()}};
};
