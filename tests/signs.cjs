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
// V5 has a new set of phrases. Preserve exact labels and images for archived letters.
for (const lang of ['zh','en']) {
  document.documentElement.lang=lang;
  const unique=new Set();
  for(let i=0;i<6;i++)for(let j=0;j<6;j++)for(let k=0;k<6;k++){
    const a=[i,j,k];
    const current=s.phrase(a,lang);
    unique.add(current);
    for(const n of [1,2,3]){
      const old=s.phrase(a.slice(0,n),lang,true);
      assert.deepEqual(s.read(old),a.slice(0,n));
      const unpacked=s.unseal({message:old+(n===3?' ✧':' ✦'),shape:'xin',tube:0});
      assert.equal(unpacked.message,old);
      assert.equal(unpacked.bloom,s.images[n===1?i:j]);
    }
  }
  assert.equal(unique.size,216);
  console.log(lang,unique.size,'unique promises and legacy compatibility passed');
}
document.documentElement.lang='zh';
const mix=s.results([{msg:s.phrase([5,3,4],'zh',true)},{msg:s.phrase([5,3,4],'zh')}]);
assert.deepEqual(mix.categories[2].map(x=>x.name),['去唱歌','听场演出']);
for(const lang of ['zh','en']){
  for(const i of [0,1]){
    const choices=[3,5,i];
    const prior=s.phrase(choices,lang,'v12'),next=s.phrase(choices,lang);
    assert.notEqual(prior,next);
    assert.equal(s.unseal({message:prior+' ✧'}).message,prior);
    assert.deepEqual(s.read(prior),choices);
    assert.equal(s.results([{msg:prior},{msg:next}]).categories[2].length,2);
  }
}
