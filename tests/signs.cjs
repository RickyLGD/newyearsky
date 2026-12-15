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
    for (const suffix of ['', ' ✦', ' !!']) assert.deepEqual(s.read(msg+suffix),a);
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
