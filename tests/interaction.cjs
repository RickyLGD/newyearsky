// Exercise boundary cases with a deterministic clock, without a browser or live requests.
const assert=require('node:assert/strict'),fs=require('node:fs');
const source=file=>fs.readFileSync(__dirname+'/../'+file,'utf8');
const core=source('core.js'),quiz=source('impression.js');
function section(text,from,to){
  const a=text.indexOf(from),b=text.indexOf(to,a+1);
  assert(a>=0&&b>a,from);
  return text.slice(a,b);
}
const noop=()=>{};
const fake={style:{setProperty:noop},classList:{remove:noop}};
const release=new Function('env',`
 const {performance,mb,stage,ignite,toast}=env;
 let arming=true,armT0=0,armRaf,armT,armBuzz;
 const st={},ARM=1000,T={},cancelAnimationFrame=()=>{},fizz=()=>{},buzz=()=>{},tick=()=>{},setPose=()=>{},t=k=>k;
 ${section(core,'    function armEnd(', '    function armStart(')}
 return armEnd;
`);
for(const [time,type,ok] of [[985,'pointerup',false],[1000,'pointerup',true],[1001,'keyup',true],[1200,'pointercancel',false],[1100,'blur',false],[1000,null,true]]){
  const feedback=[];
  const end=release({performance:{now:()=>time},mb:fake,stage:fake,ignite:()=>feedback.push('lit'),toast:t=>feedback.push(t)});
  end(type?{type}:undefined);end();
  assert.deepEqual(feedback,[ok?'lit':'holdLonger']);
}
const cards=new Function('env',`
 const {fws,setTimeout,clearTimeout,display}=env,$=()=>({hidden:true}),st={items:[{}]};
 ${section(core,'    function scheduleCard(', '      const it = st.items[i], can = st.view')}
 display(i);}
 return {openCard,scheduleCard};
`);
const f={i:0},timers=new Set(),opened=[];
const card=cards({fws:[f],setTimeout:fn=>{timers.add(fn);return fn},clearTimeout:fn=>timers.delete(fn),display:i=>opened.push(i)});
card.scheduleCard(f,2300);card.scheduleCard(f,380);assert.equal(timers.size,1);
card.openCard(0);assert.equal(timers.size,0);
f.out=1;card.openCard(0);assert.deepEqual(opened,[0]);
const pick=new Function('env',`
 const {performance,draw,answers}=env;
 const el={isConnected:true,dataset:{}},pages=Array(3).fill({contains:()=>true}),littleMotion={matches:true},window={},workshop=null;
 const save=()=>{},track=()=>{};
 let step=0,busy=false,choosing=false,editing=false;
 ${section(quiz,'    let lastPick;', '    el.onkeydown=')}
 return el.onclick;
`);
let clock=0;
const answers=[];
const click=pick({performance:{now:()=>clock},draw:noop,answers});
const tap=(x,i,detail=1)=>click({detail,clientX:x,clientY:50,target:{closest:()=>({dataset:{ans:String(i)},classList:fake.classList})}});
tap(42,1);clock=135;tap(44,1);assert.deepEqual(answers,[1]);
tap(146,3);assert.deepEqual(answers,[1,3]);
tap(146,4,0);assert.deepEqual(answers,[1,3,4]);
console.log('PASS ignition boundaries, single card and quiz tap guard');
