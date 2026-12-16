const assert=require('node:assert/strict');
const events={},starts=[],btn={dataset:{},setAttribute(){},contains(t){return t===this}};
global.window={addEventListener(){}};
global.MutationObserver=class{observe(){}};
global.location={search:''};
let saved;
global.localStorage={getItem:()=>saved,setItem:(_,v)=>saved=v};
global.document={hidden:false,documentElement:{lang:'zh'},getElementById:()=>btn,addEventListener(k,f){events[k]=f}};
global.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});
require('../foley.js');require('../sound.js');
let graphs=0;
const gain={setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}};
const ctx={currentTime:0,createGain:()=>({gain,connect(){}}),decodeAudioData:(data,ok)=>ok({}),
 createBufferSource:()=>({playbackRate:{},connect:x=>x,start(...args){starts.push(args)}}),
 suspend:async()=>ctx.state='suspended',resume:async()=>ctx.state='running'};
const install=()=>window.installSkySound(()=>{graphs++;return {ctx,bus:{gain}}});
const tick=()=>new Promise(r=>setImmediate(r));
const click=(isTrusted=true)=>events.click({isTrusted,target:{closest:()=>null}});
(async()=>{
 const a=install();click(false);a.cue('lamp',1);await tick();assert.equal(graphs,0);
 click();await tick();assert.deepEqual(starts,[[0,1.14]]);
 click();await tick();assert.equal(starts.length,1);
 for(const k of ['lamp','cloud','nian','lantern','wish','bag','walk','photo','ball','song','chat','seal']){
   ctx.currentTime+=1;const n=starts.length;a.cue(k,2);a.cue(k,2);await tick();assert.equal(starts.length,n+(k==='walk'?2:1));
 }
 const n=starts.length;btn.onclick({isTrusted:true});click();ctx.currentTime++;a.cue('lamp');await tick();
 assert.equal(starts.length,n);assert.equal(saved,'2');assert.equal(a.enabled(),false);
 btn.onclick({isTrusted:true});assert.equal(a.enabled(),true);
 document.hidden=true;events.visibilitychange();assert.equal(a.enabled(),false);
 document.hidden=false;events.visibilitychange();assert.equal(a.enabled(),true);
 btn.onclick({isTrusted:true});const b=install();click();assert.equal(b.enabled(),false);
 location.search='?mute=1';saved='0';const c=install();click();assert.equal(c.enabled(),false);
 console.log('Audio activation, single BGM, icon cues, mute and visibility passed');
})();
