const assert=require('node:assert/strict');
const events={},starts=[];
global.window={addEventListener(){}};
global.location={search:''};
let saved="2";
global.localStorage={getItem:()=>saved,setItem:(_,v)=>saved=v};
global.document={hidden:false,documentElement:{lang:'zh'},addEventListener(k,f){events[k]=f}};
global.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});
require('../foley.js');require('../sound.js');
let graphs=0;
const changes=[];
const gain={setTargetAtTime(v){changes.push(v)},setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}};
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
 const before=changes.slice();
 assert.equal(before.at(-1),.22);
 a.cue('launch');ctx.currentTime+=1;a.cue('launch');await tick();
 assert.deepEqual(changes,before);
 assert.equal(starts.filter(x=>x[1]===1.14&&x.length===2).length,1);
 const n=starts.length;a.block(true);click();ctx.currentTime++;a.cue('lamp');await tick();
 assert.equal(starts.length,n);assert.equal(saved,'2');assert.equal(a.enabled(),false);
 a.block(false);assert.equal(a.enabled(),true);
 document.hidden=true;events.visibilitychange();assert.equal(a.enabled(),false);
 document.hidden=false;events.visibilitychange();assert.equal(a.enabled(),true);
 location.search='?mute=1';saved='0';const c=install();click();assert.equal(c.enabled(),false);
 console.log('Audio activation, single BGM, icon cues, mute and visibility passed');
})();
