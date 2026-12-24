// Offline regression runner. Execute the production scripts with simulated storage,
// transport, UI controls and clock events. Never contact an actual database.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const {webcrypto:crypto}=require('node:crypto');
const source=file=>fs.readFileSync(__dirname+'/../'+file,'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const id='debugsky', noop=()=>{}, base='https://example.invalid/';
function fixture(handler,params='',data=new Map(),{blocked=false,session,language='zh',workshop,production=false}={}){
  let lastTimeout,restoreFromQuiz;const attempts=new Map(),gaps=[];
  const calls=[],views=[],controls={},timers=[],events=[],listeners={},polls=new Map();
  let failWrite=blocked,api,redirect,mounts=0;const pushed=[];
  function el(name){
    const classes=new Set();
    return controls[name]??={hidden:true,value:'',dataset:{},style:{},insertAdjacentHTML:noop,
      focus:noop,select:noop,remove:noop,setSelectionRange:noop,
      classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),toggle:noop,contains:c=>classes.has(c)},
      querySelector:s=>el(name+s),addEventListener(type,cb){this['on'+type]=cb}};
  }
  const document={documentElement:{},getElementById:n=>n==='signs'?null:el(n),querySelectorAll:()=>[],
    addEventListener(t,f){this[t]=f},body:{append:noop,replaceChildren:el=>controls.failure=el},createElement:el,execCommand:()=>false};
  const location={href:base+params,search:params,replace:url=>redirect=url};
  const localStorage={getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k),
    setItem(k,v){if(failWrite)throw Error('QuotaExceededError');data.set(k,v)}};
  const env={WB:{},warmBloom:noop,NYS_CONFIG:{api:'/proxy',url:'https://direct.invalid'},crypto,document,location,localStorage,
    navigator:{language,userAgent:'MicroMessenger'},history:{replaceState:noop,pushState:(_,__,url)=>pushed.push(url)},URL,URLSearchParams,
    AbortController,addEventListener:(t,f)=>listeners[t]=f,
    setTimeout(f,ms){
      if(f.name==='retryLoad'){const token=Symbol();attempts.set(token,f);return token}
      if(f.name==='pollUnlock')gaps.push(ms);
      if(f.name!=='pollUnlock'){lastTimeout=ms;return setTimeout(f,ms)}
      const token=Symbol();polls.set(token,f);return token;
    },
    clearTimeout(token){if(!attempts.delete(token)&&!polls.delete(token))clearTimeout(token)},
    setInterval:f=>timers.push(f),clearInterval:noop,
    NYS_TRACK:{set:noop,capture:(type,props)=>events.push([type,props])},
    startSky(t){api=t;return {load:v=>views.push(v),tick:noop,relabel:noop,toast:noop}},
    async fetch(url,opt){
      const request={url,timeout:lastTimeout,fn:url.split('/').pop(),body:JSON.parse(opt.body)};
      calls.push(request);
      const r=await handler(request,calls.length);
      const status=r.status||200;
      return {ok:status===200,status,json:async()=>r};
    }};
  if(workshop===null)document.documentElement.dataset={rehearsal:'1'};
  if(workshop)env.NYS_WORKSHOP=workshop;
  if(workshop&&!production){document.documentElement.dataset={rehearsal:'1'};env.NYS_REHEARSAL={init:noop,render:noop,...workshop};}
  env.window=env;
  if(session)env.sessionStorage={getItem:k=>session.get(k)??null,setItem:(k,v)=>session.set(k,v)};
  vm.createContext(env);
  for(const file of ['i18n.js','impression.js','app.js'])vm.runInContext(source(file),env,{filename:file});
  env.SkySigns.mount=opts=>{mounts++;restoreFromQuiz=opts.restore};
  el('ownerName').value='QA';
  return {el,calls,views,data,events,api,mounts:()=>mounts,create:()=>el('createBtn').onclick(),
    online:()=>listeners.online(),hidden:v=>document.hidden=v,periodic:()=>timers.at(-1)(),
    restore:()=>restoreFromQuiz(),gaps,attempts,retry(){const [k,fn]=attempts.entries().next().value;attempts.delete(k);fn()},
    polls,poll(){const [token,fn]=polls.entries().next().value;polls.delete(token);fn()},
    refresh:()=>document.visibilitychange(),block:v=>failWrite=v,redirect:()=>redirect,pushed,location};
}
const sky=(unlocked=false)=>({id,role:'owner',owner_name:'QA',items:[],count:0,unlocked,
  now:new Date().toISOString(),unlock_at:'2026-12-31T16:00:00Z'});
const tests={
  async welcomeFlow(){
    let invites=0,start;
    const session=new Map(),workshop={invite(stage,name,begin){invites++;start=begin}};
    const friend=()=>({...sky(),role:'friend'}),options={session,workshop};
    const first=fixture(friend,'?s='+id,new Map(),options);
    await tick();assert.equal(invites,1);assert.equal(first.mounts(),0);
    start();assert.equal(first.mounts(),1);
    const again=fixture(friend,'?s='+id,new Map(),options);
    const draft=fixture(friend,'?s='+id,new Map([['nys.rehearsal.answers.'+id,'[2]']]),{workshop});
    const owner=fixture(()=>sky(),'?s='+id,new Map(),{workshop});
    const sent=fixture(()=>({...friend(),mine:{id:'x',tube:1,shape:'xin',message:'hi',signer:''}}),'?s='+id,new Map(),{workshop});
    await tick();assert.equal(invites,1);
    assert.equal(again.mounts(),1);assert.equal(draft.mounts(),1);
    assert.equal(owner.mounts(),0);assert.equal(sent.mounts(),0);
  },
  async productionWelcome(){
    const names=[], data=new Map(), workshop={invite:(_,name)=>names.push(name)};
    const open=(key,opts={})=>fixture(()=>({...sky(),id:key,owner_name:key,role:'friend'}),'?s='+key,data,{production:true,workshop,...opts});
    open(id);await tick();
    assert.equal(data.get('nys.welcomed.'+id),'1');
    const reopened=open(id);
    open('another');
    await tick();assert.equal(reopened.mounts(),1);
    assert.deepEqual(names,[id,'another']);
    const session=new Map();
    open('blocked',{blocked:true,session});await tick();
    const retry=open('blocked',{blocked:true,session});await tick();
    assert.equal(retry.mounts(),1);
    assert.deepEqual(names,[id,'another','blocked']);
  },
  async missingSimulator(){
    const f=fixture(()=>assert.fail('unexpected request'),'?preview=1',new Map(),{workshop:null});
    assert.match(f.el('failure').textContent,/重试/);
    assert.equal(f.calls.length,0);
    assert.equal(f.data.size,0);
  },
  async sampleIsolation(){
    const data=new Map(),workshop={preview:fn=>fn==='nys_get_sky'?{...sky(),role:'friend',id:'illustrate'}:{mine:{id:'x',tube:0,shape:'ju',message:'QA',signer:''},count:1},invite:noop};
    const f=fixture(()=>assert.fail('unexpected request'),'?preview=1',data,{workshop});
    await tick();
    const result=await f.api.add({msg:'QA',name:'',ink:0,shape:'ju'});
    assert.equal(result.item.id,'x');assert.equal(f.calls.length,0);assert.equal(data.size,0);
    const live=fixture(()=>sky(),'?preview=1&s='+id);
    await tick();assert.equal(live.calls[0].body.p_id,id);
  },
  async defaultChinese(){
    for(const params of ['', '?lang=en','?s='+id+'&lang=en']){
      const f=fixture(()=>({...sky(),role:'friend',lang:'en'}),params,new Map([['nys.lang','en']]),{language:'en-US'});
      await tick();
      assert.equal(f.api.t('restoreSky'),'找回我的夜空');
      f.el('langBtn').onclick();
      assert.equal(f.api.t('restoreSky'),'Restore my sky');
      f.el('langBtn').onclick();
      assert.equal(f.api.t('restoreSky'),'找回我的夜空');
    }
  },
  async recoverThroughInvite(){
    const f=fixture(({body})=>body.p_owner_key?sky():{...sky(),role:'friend'},'?s='+id);
    await tick();f.restore();assert.equal(f.el('copyPrivate').hidden,true);
    const key='a'.repeat(48);
    f.el('privateCode').value='NYS1.other.'+key;await f.el('privateGo').onclick();
    assert.equal(f.calls.length,1);assert.equal(f.redirect(),undefined);
    f.el('privateCode').value='NYS1.'+id+'.'+key;await f.el('privateGo').onclick();
    assert.equal(f.redirect(),base+'sky.html?s='+id);
    assert.equal(f.el('privateCode').value,'');
  },
  async readBackoff(){
    const f=fixture(()=>({status:503}),'?s='+id);
    await tick();f.retry();await tick();f.retry();await tick();
    assert.equal(f.attempts.size,0);assert.equal(f.calls.length,6);
    assert(f.calls.every(c=>c.fn==='nys_get_sky'));
    const g=fixture((_,n)=>n<=2?{status:503}:sky(),'?s='+id);
    await tick();g.online();await tick();assert.equal(g.attempts.size,0);
  },
  async midnightBackoff(){
    for(const role of ['friend','owner']){
      const f=fixture(()=>({...sky(),role,now:'2026-12-31T16:00:01Z'}),'?s='+id);
      await tick();f.api.zero();
      assert(role==='owner'?f.gaps[0]<2000:f.gaps[0]>=2500);
      for(let i=0;i<8;i++){f.poll();await tick()}
      assert(f.gaps[4]>=24000&&f.gaps[8]<36000);
    }
  },
  async fullLedger(){
    const ids=Array.from({length:300},(_,i)=>String(i));
    const data=new Map([['nys.owner.'+id,'a'.repeat(48)],['nys.opened.'+id,JSON.stringify(ids)],['nys.cheer.'+id,'1']]);
    let active=0,peak=0,done=0,release;
    const gate=new Promise(r=>release=r);
    const f=fixture(async r=>{
      if(r.fn==='nys_get_sky')return {...sky(true),count:ids.length,items:ids.map(id=>({id,tube:1,shape:'ju',opened:false}))};
      active++;peak=Math.max(peak,active);await gate;active--;done++;return {ok:true};
    },'?s='+id,data);
    await tick();f.refresh();await tick();assert.equal(active,2);release();await tick();
    assert.equal(done,300);assert.equal(peak,2);
    assert.equal(new Set(f.calls.filter(c=>c.fn==='nys_mark_opened').map(c=>c.body.p_firework)).size,300);
  },
  async weakNetworkReceipt(){
    const mine={id:'slow',message:'QA',signer:'',tube:0,shape:'ju'};
    let saved=false;
    const f=fixture(({fn,url,timeout})=>{
      if(url.startsWith('https://direct'))return {status:503};
      if(fn==='nys_add_firework'){
        saved=true;
        return {status:503}; // Lost response after commit
      }
      if(saved && timeout<3000)return {status:503};
      return {...sky(),role:'friend',mine:saved?mine:null,count:saved?1:0};
    },'?s='+id);
    await tick();
    const sent=await f.api.add({msg:'QA',name:'',ink:0,shape:'ju'});
    assert.equal(sent.item.id,'slow');
    assert.equal(f.calls[1].timeout,3500);
    assert(f.calls[2].timeout<=7000);
    assert.equal(f.calls[3].timeout,3500);
  },
  async dismissCreation(){
    let finish;
    const f=fixture(({fn},n)=>n===1?new Promise(r=>finish=r):fn==='nys_get_sky'?sky():{id});
    const pending=f.create();
    f.el('createWrap').onclick({target:{id:'createWrap'}});
    finish({id});await pending;
    assert.equal(f.views.length,1);
    assert.equal(f.data.has('nys.mine'),false);
    assert.equal(f.el('shareWrap').hidden,true);
    await f.create();
    assert.equal(f.calls[0].body.p_key,f.calls[1].body.p_key);
    assert.equal(f.data.get('nys.mine'),id);
  },
  async onlineRecovery(){
    const f=fixture((r,n)=>n<=2?{status:503}:{...sky(),role:'friend'},'?s='+id);
    await tick();assert.equal(f.calls.length,2);
    f.hidden(true);f.online();assert.equal(f.calls.length,2);
    f.hidden(false);f.online();f.online();f.refresh();await tick();
    assert.equal(f.mounts(),1);assert.equal(f.calls.length,3);
    assert(f.calls.every(c=>c.fn==='nys_get_sky'));
  },
  async onlineDuringRead(){
    let release;
    const f=fixture((r,n)=>n===1?new Promise(resolve=>release=resolve):
      n===2?{status:503}:{...sky(),role:'friend'},'?s='+id);
    f.online();f.online();f.refresh();assert.equal(f.calls.length,1);
    release({status:503});await tick();
    assert.equal(f.mounts(),1);assert.equal(f.calls.length,3);
    assert(!f.events.some(([k])=>k==='load_failed'));
  },
  async unlockPolling(){
    const data=new Map([['nys.cheer.'+id,'1']]);
    const f=fixture((r,n)=>({...sky(n>=3),now:'2026-12-31T16:00:01Z'}),'?s='+id,data);
    await tick();f.api.zero();f.api.zero();
    assert.equal(f.polls.size,1);
    f.hidden(true);f.poll();assert.equal(f.calls.length,1);
    f.hidden(false);f.poll();f.refresh();f.online();await tick();
    assert.equal(f.calls.length,2);assert.equal(f.polls.size,1);
    f.periodic();assert.equal(f.calls.length,2);
    f.poll();await tick();
    assert.equal(f.calls.length,3);assert.equal(f.polls.size,0);
    f.periodic();assert.equal(f.calls.length,3);
    assert.equal(f.views.at(-1).after,true);
  },
  async quietRecovery(){
    const f=fixture((r,n)=>n<=2?{status:503}:{...sky(),role:'friend'},'?s='+id);
    await tick();assert.equal(f.views.length,0);
    f.refresh();await tick();assert.equal(f.mounts(),1);
    f.refresh();await tick();assert.equal(f.mounts(),1);
    assert.equal(f.events.filter(([k])=>k==='sky_view').length,1);
  },
  async sessionFriend(){
    const session=new Map(),data=new Map(),params='?s='+id;
    const mine={id:'one',message:'QA',shape:'ju',tube:0,signer:''};
    let sender;
    const handler=({fn,body})=>{
      if(fn==='nys_add_firework'){sender=body.p_friend_key;return {mine,count:1}}
      return {...sky(),role:'friend',mine:sender===body.p_friend_key?mine:null};
    };
    const f=fixture(handler,params,data,{blocked:true,session});
    await tick();assert.equal(f.mounts(),1);
    const sent=await f.api.add({msg:'QA',name:'',shape:'ju',ink:0});
    assert.equal(sent.item.id,'one');
    assert.match(sent.notice,/已送达/);
    assert.equal(session.get('nys.friend'),sender);
    const reload=fixture(handler,params,data,{blocked:true,session});
    await tick();assert.equal(reload.calls[0].body.p_friend_key,sender);
    assert.equal(reload.mounts(),0);
    fixture(handler,params,data,{session});
    await tick();assert.equal(data.get('nys.friend'),sender);
  },
  async noFriendStorage(){
    const f=fixture(()=>({...sky(),role:'friend'}),'?s='+id,new Map(),{blocked:true});
    await tick();assert.equal(f.mounts(),1);
    assert.equal((await f.api.add({msg:'QA'})).error,'friend_storage');
    assert.equal(f.calls.length,1);
    const key='a'.repeat(48);
    const owner=fixture(()=>sky(), '?s='+id,new Map([['nys.owner.'+id,key]]),{blocked:true});
    await tick();assert.equal(owner.calls[0].body.p_owner_key,key);
    assert.equal(owner.views[0].view,'owner');
  },
  async storage(){
    const f=fixture(()=>({id}));
    f.block(true);await f.create();
    assert.equal(f.calls.length,0);assert.equal(f.el('nameErr').hidden,false);
  },
  async replay(){
    const f=fixture(({fn},n)=>{if(n===1)throw Error('lost response');return fn==='nys_get_sky'?sky():{id}});
    await f.create();
    assert.equal(f.calls.length,3);assert.deepEqual(f.calls[0].body,f.calls[1].body);
    assert.notEqual(f.calls[0].url,f.calls[1].url);
    const key=f.data.get('nys.owner.'+id);
    assert.equal(key.length,48);assert.equal(f.el('shareWrap').hidden,false);
    assert.equal(f.el('shareLink').value,base+'sky.html?s='+id);
    f.el('backupSky').onclick();
    const code=f.el('privateCode').value;
    assert(code.endsWith(key));assert(!JSON.stringify(f.events).includes(key));
    const restore=fixture(()=>sky());restore.el('restoreSky').onclick();
    restore.el('privateCode').value=code;await restore.el('privateGo').onclick();
    assert.equal(restore.redirect(),base+'sky.html?s='+id);
    assert.equal(restore.data.get('nys.owner.'+id),key);
    const wrong=fixture(()=>({...sky(),role:'friend'}));wrong.el('restoreSky').onclick();
    wrong.el('privateCode').value=code;await wrong.el('privateGo').onclick();
    assert.equal(wrong.redirect(),undefined);assert(!wrong.data.has('nys.mine'));
    await f.el('copyMini').onclick();assert(f.el('shareWrap').classList.contains('manual-copy'));
  },
  async resume(){
    const f=fixture(()=>({status:503}));await f.create();
    const g=fixture(({fn})=>fn==='nys_get_sky'?sky():{id},'',f.data);await g.create();
    assert.equal(g.calls[0].body.p_key,f.calls[0].body.p_key);
  },
  async separateTabs(){
    const data=new Map(), fail=()=>({status:503});
    const a=fixture(fail,'',data), b=fixture(fail,'',data);
    b.el('ownerName').value='Other';
    await Promise.all([a.create(),b.create()]);
    assert(a.calls[0].body.p_key!==b.calls[0].body.p_key);
    await a.create();
    assert(a.calls[0].body.p_key===a.calls[2].body.p_key);
  },
  async renameAfterTimeout(){
    const f=fixture(()=>({status:502}));
    await f.create();
    f.el('ownerName').value='Other';
    await f.create();
    assert(f.calls[0].body.p_key!==f.calls[2].body.p_key);
  },
  async normalizedReceipt(){
    const mine={id:'one',message:'新年  快乐',signer:'小  雨',tube:0,shape:'ju'};
    const f=fixture(r=>r.fn==='nys_get_sky'?{...sky(),role:'friend',mine,count:1}:{error:'already_sent'},'?s='+id);
    await tick();
    const result=await f.api.add({msg:'新年   快乐',name:'小    雨',ink:0,shape:'ju'});
    assert.equal(result.item.id,'one');
  },
  async partialReceipt(){
    const mine={id:'one',message:'QA',signer:'',tube:0,shape:'ju'};
    let healthy=false;
    const f=fixture((r,n)=>{
      const record=healthy||n===1?mine:{};
      return r.fn==='nys_get_sky'?{...sky(),role:'friend',mine:record,count:1}:{mine:record,count:1};
    },'?s='+id);
    await tick();
    const draft={msg:'QA',name:'',ink:0,shape:'ju'};
    f.api.draft.set(draft);
    f.data.set('nys.answers.'+id,'[1,2,3]');
    assert.equal((await f.api.add(draft)).error,'network');
    assert.equal(f.api.draft.get().msg,'QA');
    assert.equal(f.data.get('nys.answers.'+id),'[1,2,3]');
    assert(!f.events.some(([k])=>k==='firework_sent'));
    healthy=true;
    assert.equal((await f.api.add(draft)).item.id,'one');
  },
  async invalidTime(){
    for(const bad of [{now:'bad'},{unlock_at:null},{now:'2026-02-30T00:00:00Z'}]){
      const f=fixture((r,n)=>n===1?{...sky(),...bad}:sky(),'?s='+id);
      await tick();
      assert.equal(f.calls.length,2);
      assert.notEqual(f.calls[0].url,f.calls[1].url);
      assert.equal(f.views.length,1);
    }
    const f=fixture((r,n)=>n<=2?{...sky(),now:null}:{...sky(),now:'2026-12-18T10:00:00.123456+00:00'},'?s='+id);
    await tick();assert.equal(f.views.length,0);
    f.api.main({});await tick();assert.equal(f.views.length,1);
  },
  async receipt(){
    const mine={id:'one',message:'QA',shape:'ju',tube:0,signer:''};
    const f=fixture(({fn},n)=>fn==='nys_get_sky'?{...sky(),role:'friend',mine,count:1}:
      n===2?{status:502}:{error:'already_sent'},'?s='+id);
    await tick();
    const r=await f.api.add({msg:'QA',name:'',ink:0,shape:'ju'});
    assert.equal(r.item.id,'one');assert.equal(f.calls.length,4);
    assert.equal(f.calls[3].body.p_friend_key,f.calls[1].body.p_friend_key);
    const edited=await f.api.add({msg:'different',name:'',ink:0,shape:'ju'});
    assert.equal(edited.error,'already_sent');
  },
  // Going from a friend's sky to one's own must not load a page: that cuts the music.
  async ownSkyWithoutReload(){
    const mine={id:'one',message:'QA',shape:'ju',tube:0,signer:''};
    const friend={...sky(),role:'friend',owner_name:'Host',mine,count:1};
    const sent={items:[{mine:true}]},href=base+'?s='+id;
    const fresh=fixture(()=>friend,'?s='+id);await tick();
    fresh.api.main(sent);
    assert.equal(fresh.location.href,href);assert.equal(fresh.redirect(),undefined);
    assert.equal(fresh.pushed.length,1);assert(!fresh.pushed[0].includes(id));
    assert.equal(fresh.views.at(-1).view,'owner');assert.equal(fresh.views.at(-1).owner,'');
    const own='myownsky1',data=new Map([['nys.mine',own],['nys.owner.'+own,'k'.repeat(48)]]),session=new Map();
    const back=fixture(({body})=>body.p_id===own?{...sky(),id:own,owner_name:'Me'}:friend,'?s='+id,data,{session});
    await tick();back.api.main(sent);await tick();
    assert.equal(back.location.href,href);assert.equal(back.redirect(),undefined);
    assert(back.pushed[0].endsWith('?s='+own));assert.equal(back.views.at(-1).owner,'Me');
    assert.equal(back.el('shareWrap').hidden,false);
    assert.match(back.el('shareWraph2').textContent,/Host/);
  },
  async midnight(){
    let release;
    const f=fixture((_,n)=>n===1?new Promise(r=>release=r):sky(false),'?s='+id,new Map([['nys.cheer.'+id,'1']]));
    f.refresh();f.refresh();assert.equal(f.calls.length,1);
    release(sky(true));await tick();f.refresh();await tick();
    assert.equal(f.calls.length,2);assert.equal(f.views.at(-1).after,true);
  }
};
(async()=>{for(const [name,test] of Object.entries(tests)){
  try{await test();console.log('PASS',name)}catch(err){console.error('FAIL',name,err);process.exitCode=1}
}})();
