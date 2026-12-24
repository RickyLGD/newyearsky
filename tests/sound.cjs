const assert=require('node:assert/strict');
const events={},starts=[],rates=[],levels=[];
global.window={addEventListener(){}};
global.location={search:''};
let saved="2";
global.localStorage={getItem:()=>saved,setItem:(_,v)=>saved=v};
global.document={hidden:false,documentElement:{lang:'zh'},addEventListener(k,f){events[k]=f}};
global.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});
require('../taps.js');require('../effects.js');require('../sound.js');
let graphs=0;
const changes=[],ramps=[];
const gain={setTargetAtTime(v){changes.push(v)},setValueAtTime(v){levels.push(v)},linearRampToValueAtTime(...x){ramps.push(x)},exponentialRampToValueAtTime(...x){ramps.push(x)},cancelScheduledValues(){}};
const notes=[];
const ctx={currentTime:0,
 createOscillator(){
   const n={frequency:{setValueAtTime(hz,t){n.hz=hz;n.at=t}},
     connect(amp){return amp},

     start(t){n.startAt=t},stop(t){n.stopAt=t}};
   notes.push(n);return n;
 },createBuffer(ch,len,hz){
   assert.deepEqual([ch,hz],[1,24000]);
   const samples=new Float32Array(len);
   return {duration:len/hz,getChannelData:()=>samples,samples};
 },createGain:()=>({gain,connect(){}}),decodeAudioData:(data,ok)=>ok({}),
 createBufferSource:()=>({playbackRate:{},connect:x=>x,start(...args){if(this.buffer.samples?.length===2184)assert(Math.abs(Math.max(...this.buffer.samples.map(Math.abs))-.68)<.0001);starts.push(args);rates.push(this.playbackRate.value)}}),
 suspend:async()=>ctx.state='suspended',resume:async()=>ctx.state='running'};
const install=()=>window.installSkySound(()=>{graphs++;return {ctx,bus:{gain}}});
const tick=()=>new Promise(r=>setImmediate(r));
const press=(selector)=>{
  const b={dataset:{},matches:s=>s.split(',').includes(selector),closest:()=>null};
  events.click({isTrusted:true,target:{closest:s=>b.matches(s)?b:null}});
};
const click=(isTrusted=true)=>events.click({isTrusted,target:{closest:()=>null}});
(async()=>{
 const a=install();click(false);a.cue('lamp',1);await tick();assert.equal(graphs,0);
 press('#makeSky');await tick();assert.deepEqual(starts,[[0,1.14]]);
 for(const selector of ['button:not(:disabled)','#mainBtn','#sgInvite','#sgBack','#copyMini','#sgSend','#cardClose','#sgReport','#sky-print','a']){
   ctx.currentTime+=.3;press(selector);await tick();
   assert.equal(starts.length,1,selector);assert.equal(notes.length,0,selector);
 }
 click();await tick();assert.equal(starts.length,1);
 for(const page of [0,1,2])for(let i=0;i<6;i++){
   const b={dataset:{ans:String(i)},matches:s=>s==='.sg-choice',closest:s=>s==='.sg-page-'+page?{}:null};
   ctx.currentTime+=.16;const n=starts.length;
   const pick=()=>events.click({isTrusted:true,target:{closest:s=>s.includes('.sg-choice')?b:null}});
   pick();pick();assert.equal(starts.length,n);a.cue("choice");await tick();
   assert.equal(starts.length,n);
 }
 for(const k of ['seal','wish','choice'])a.cue(k);
 assert.equal(starts.length,1);
 const random=Math.random;
 try{
   for(let i=0;i<5;i++){
     Math.random=()=>(i+.5)/5;
     ctx.currentTime+=1;
     const t=ctx.currentTime+.01,f=1046*2**(i*2/12),n=starts.length;
     a.cue('lamp',5-i);a.cue('lamp',5-i);await tick();
     assert.equal(starts.length,n);
     assert.equal(notes.length,2*(i+1));
     const pair=notes.slice(-2);
     assert.deepEqual(pair.map(o=>[o.type,o.hz,o.startAt,o.stopAt]),[
       ['triangle',f,t,t+.5+.02],['sine',f*2.01,t+.01,t+.01+.35+.02]]);
     assert.deepEqual(ramps.slice(-4),[[.06,t+.006],[.0005,t+.5],[.025,t+.01+.006],[.0005,t+.01+.35]]);
   }
 }finally{Math.random=random}
 for(const k of ['cloud','nian','lantern']){
   ctx.currentTime+=1;const n=starts.length;a.cue(k,2);a.cue(k,2);await tick();assert.equal(starts.length,n+1);
 }
 for(const [i,rate] of [.84,1,1.26].entries()){
   ctx.currentTime+=.3;
   const n=starts.length;
   const cub={dataset:{},matches:s=>s==='.nian',closest:()=>null};
   events.click({isTrusted:true,target:{closest:s=>s.includes('.nian')?cub:null}});
   a.cue('nian',i);await tick();
   assert.equal(starts.length,n+1);assert.equal(rates[n],rate);
   assert.deepEqual(starts[n],[ctx.currentTime]);
 }
 const before=changes.slice();
 assert.equal(before.at(-1),.22);
 a.cue('launch');ctx.currentTime+=1;a.cue('launch');await tick();
 assert.deepEqual(changes,before);
 assert.equal(starts.filter(x=>x[1]===1.14&&x.length===2).length,1);
 const n=starts.length;a.block(true);click();ctx.currentTime++;a.cue('lamp');await tick();
 assert.equal(notes.length,10);assert.equal(starts.length,n);assert.equal(saved,'2');assert.equal(a.enabled(),false);
 a.block(false);assert.equal(a.enabled(),true);
 document.hidden=true;events.visibilitychange();assert.equal(a.enabled(),false);
 document.hidden=false;events.visibilitychange();assert.equal(a.enabled(),true);
 location.search='?mute=1';saved='0';const c=install();click();assert.equal(c.enabled(),false);
 location.search='';starts.length=0;ctx.currentTime=0;
 window.OfflineAudioContext=class {decodeAudioData(data,ok){ok({})}};
 const firstInstall=install();await tick();assert.equal(starts.length,0);
 const first={dataset:{ans:'0'},matches:s=>s==='.sg-choice',closest:()=>null};
 events.click({isTrusted:true,target:{closest:s=>s.includes('.sg-choice')?first:null}});firstInstall.cue('choice');await tick();
 assert.equal(starts.length,1);press('#mainBtn');await tick();assert.equal(starts.length,1);
 assert(starts.some(x=>x[1]===1.14));
 delete window.skyEffects;
 starts.length=0;
 const late=install();press('.lantern');late.cue('lantern');await tick();
 assert.deepEqual(starts,[[0],[0,1.14]]);
 assert.equal(rates.at(-2),.79);
 ctx.currentTime+=.3;late.cue('lantern');
 assert.equal(rates.at(-1),.79);
 for(const kind of ['lantern','lamp','nian','cloud']){
   const before=kind==='lamp'?notes.length:starts.length;
   for(let i=0;i<8;i++){
     ctx.currentTime+=.06;
     late.cue(kind);late.cue(kind);await tick();
   }
   assert.equal(kind==='lamp'?(notes.length-before)/2:starts.length-before,8,kind);
 }
 // WeChat can begin without a tap, and a later tap must not add a second track.
 starts.length=0;
 window.WeixinJSBridge={invoke:(name,_,done)=>{assert.equal(name,'getNetworkType');done()}};
 install();await tick();assert.equal(starts.length,1);click();await tick();assert.equal(starts.length,1);
 starts.length=0;location.search='?mute=1';install();await tick();assert.equal(starts.length,0);
 console.log('Audio activation, single BGM, icon cues, mute and visibility passed');
})();
