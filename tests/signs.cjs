// Run with Node, no network access or production configuration.
const assert = require('node:assert/strict');
global.window = {};
global.document = { documentElement: { lang: 'zh' } };
require('../impression.js');
const s = window.SkySigns;
for (const lang of ['zh','en']) {
  document.documentElement.lang = lang;
  const items = [];
  function test(a) {
    const msg = s.phrase(a,lang);
    assert.ok([...msg+' ✦'].length <= 60);
    for (const suffix of ['', ' ✦', ' ✧', ' !!']) assert.deepEqual(s.read(msg+suffix),a);
    for (const stamp of a.length===3?[' ✦',' ✧']:[' ✦']) {
      const received=s.unseal({message:msg+stamp,tube:4,shape:'ju'});
      assert.equal(received.message,msg);
      assert.equal(received.tube,(stamp===' ✦'?(a[2]??a[0]):a[0])%5);
      assert.equal(received.shape,s.shapes[a[1]??a[0]]);
      assert.equal(received.bloom,s.images[a[1]??a[0]]);
    }
    items.push({msg});
    if(a.length<3)for(let i=0;i<6;i++)test([...a,i]);
  }
  for(let i=0;i<6;i++)test([i]);
  assert.equal(items.length,258);
  const r=s.results(items);
  r.categories.forEach((c,i)=>assert.deepEqual(c.map(x=>x.n),Array(6).fill([43,42,36][i])));
  assert.deepEqual(s.read('Friends forever'),[]);
  console.log(lang, items.length, 'passed');
}

assert.equal(s.unseal({message:null,shape:'ju',tube:4}).bloom,null);
assert.equal(s.unseal({message:'祝你开心 ✧',shape:'ju',tube:4}).message,'祝你开心 ✧');
assert.equal(s.unseal({message:'我眼中的你是「定心丸」。愿你逢考必过！明年一起打场球吧。 ✧',tube:0,shape:'xin'}).bloom,'yuan');
