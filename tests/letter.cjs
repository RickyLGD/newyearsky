// Exercise the real submit handler with a pending RPC and a racing refresh.
const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync(__dirname + '/../core.js', 'utf8');
const start = source.indexOf('    let sending = false;');
const end = source.indexOf('    function flyIn(', start);
assert(start >= 0 && end > start);
const run = new Function('env', `
  const {st,T,$,stage,fuse,addItem,flyIn,saveDraft,toast} = env;
  const pick = {ink:0,shape:'ju'}, t = k=>k;
  let holding = true;
  function holdEnd(){ holding = false; }
  function buzz(){} function countMsg(){} function tick(){}
  ${source.slice(start,end)}
  return () => { holding = true; return holdDone(); };
`);
async function test(){
  const msg={value:'新年好'}, sign={value:'小满'}, label={};
  const fuse={querySelector:()=>label}, controls=[msg,sign,fuse,{}];
  const sheet={setAttribute(){},querySelectorAll:()=>controls};
  const fields={'#msg':msg,'#sign':sign,'#sheetWrap':sheet};
  let finish, calls=0, saved, notice;
  const st={items:[],count:0};
  const submit=run({
    st, fuse, $:id=>fields[id], stage:{querySelectorAll:()=>[]},
    T:{draft:{set:value=>saved=value},add:d=>{
      calls++;
      assert.equal(d.msg,msg.value);
      return new Promise(resolve=>finish=resolve);
    }},
    saveDraft:()=>saved=msg.value, toast:s=>notice=s,
    addItem:()=>assert.fail('duplicated a receipt'), flyIn:()=>assert.fail('duplicate animation')
  });
  let pending=submit();
  assert(controls.every(c=>c.disabled));
  await submit();
  assert.equal(calls,1);
  finish({error:'network'});
  await pending;
  assert(controls.every(c=>!c.disabled));
  assert.equal(saved,msg.value);
  assert.equal(sign.value,'小满');
  msg.value='一起看烟花';
  pending=submit();
  st.items.push({id:'mine'});
  finish({item:{id:'mine'},count:1,notice:'sent'});
  await pending;
  assert.equal(st.count,1);
  assert.equal(notice,'sent');
  assert.equal(saved,null);
  assert.equal(msg.value,'');
  assert(sheet.hidden);
  console.log('PASS letter lock, retry and concurrent receipt');
}
test().catch(e=>{console.error(e);process.exitCode=1});
