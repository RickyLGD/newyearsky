// Test the real poster entry with a deterministic offline DOM and timer.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(__dirname+'/../print.js','utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(ua="Desktop"){
  const scripts=[],timers=new Map(),late=[],urls=new Set(),nodes=[];
  let failure='',counter=0;
  const pending=(name,callback)=>failure===name ? late.push(callback) : callback();
  class Element {
    constructor(tag){this.tag=tag;this.style={};this.children=[];nodes.push(this)}
    append(...kids){this.children.push(...kids)}
    prepend(kid){this.children.unshift(kid)}
    remove(){this.removed=true}
    get isConnected(){return !this.removed}
    showModal(){this.open=true}
    close(){this.open=false}
    setAttribute(){}
    removeAttribute(name){delete this[name]}
    getContext(){return {drawImage(){},fillRect(){},fillText(){}}}
    toBlob(fn){pending('blob',()=>fn({}))}
  }
  class Image extends Element {
    constructor(){super('img')}
    set src(url){this.url=url;pending(/^(blob:|data:image)/.test(url)?'preview':'image',()=>this.onload?.())}
  }
  class TestURL extends URL {
    static createObjectURL(){const url='blob:'+ ++counter;urls.add(url);return url}
    static revokeObjectURL(url){urls.delete(url)}
  }
  const document={
    documentElement:{lang:'zh',dataset:{}},body:new Element('body'),
    getElementById:id=>nodes.find(n=>n.id===id&&n.isConnected),
    createElement:tag=>new Element(tag),
    head:{append(script){scripts.push(script.src);pending('qr',()=>{
      env.qrcode=()=>({addData(){},make(){},getModuleCount:()=>0});
      script.onload?.();
    })}},
    fonts:{get ready(){return new Promise(resolve=>pending('fonts',resolve))}}
  };
  const env={URL:TestURL,location:{href:'https://example.invalid/'},Image,document,
    navigator:{userAgent:ua},File:require('node:buffer').File,FileReader:class {readAsDataURL(){pending('encode',()=>{this.result='data:image/png;base64,AAAA';this.onload?.()})}},getComputedStyle:()=>({getPropertyValue:()=>''}),
    setTimeout(fn,ms){assert.equal(ms,8000);timers.set(fn,ms);return fn},
    clearTimeout(fn){timers.delete(fn)}};
  env.window=env;vm.runInNewContext(source,env);
  return {
    env,nodes,print(fail){failure=fail;return env.skyPrint({owner:'小满',url:'?s=debugsky'})},
    controls(){return document.getElementById('sky-print').children[0].children.at(-1).children},
    async retry(){failure='';await this.controls()[1].onclick()},
    timeout(){assert.equal(timers.size,1);[...timers.keys()][0]()},
    late(){late.forEach(fn=>fn())},urls,timers,scripts
  };
}
(async()=>{
  for(const ua of ['MicroMessenger','XiaoHongShu','iPhone','Android']){
    const f=fixture(ua);await f.print('');
    const [close,,save]=f.controls();
    assert.equal(save.hidden,true);assert.equal(save.href,undefined);
    assert.equal(f.nodes.some(n=>n.tag==='a'),false);
    assert(f.nodes.some(n=>n.url?.startsWith('data:image/png;')));
    assert.equal(f.urls.size,0);close.onclick();
  }
  const m=fixture('iPhone');let sent;
  m.env.navigator.canShare=()=>true;m.env.navigator.share=async p=>{sent=p};
  await m.print('');const btn=m.controls()[2];assert.equal(btn.hidden,false);await btn.onclick();
  assert.equal(sent.files[0].type,'image/png');assert.equal(sent.files[0].name,'invite-2027.png');
  m.env.navigator.share=async()=>{throw Error('unavailable')};
  await btn.onclick();assert(btn.hidden);assert.equal(m.urls.size,0);
  const r=fixture('MicroMessenger'),pending=r.print('encode');await tick();r.timeout();await pending;
  assert(!r.controls()[1].hidden);await r.retry();assert(r.controls()[2].hidden);
  for(const stage of ['qr','image','fonts','blob','preview']){
    const f=fixture(),run=f.print(stage);
    await tick();f.timeout();await run;
    const [close,retry,save]=f.controls();
    assert.equal(retry.hidden,false);assert.equal(save.hidden,true);assert.equal(f.urls.size,0);
    await f.retry();assert.equal(save.hidden,false);assert.equal(retry.hidden,true);
    if(stage==='qr')assert.deepEqual(f.scripts,['qr.js','qr.js?retry=1']);
    const href=save.href;f.late();await tick();assert.equal(save.href,href);
    close.onclick();assert.equal(f.urls.size,0);assert.equal(f.timers.size,0);
  }
  const f=fixture(),run=f.print('blob');
  await tick();f.controls()[0].onclick();await run;await f.print('');
  const save=f.controls()[2],href=save.href;
  assert(href);f.late();await tick();assert.equal(save.href,href);assert.equal(f.urls.size,1);
  console.log('PASS poster deadlines, retry, close and stale callbacks');
})().catch(e=>{console.error(e);process.exitCode=1});
