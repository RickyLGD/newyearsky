// No live analytics. Exercise proxy failure and limit attribution to safe fields.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const calls = [];
const window = { NYS_CONFIG: { ph: {key:'test',proxy:'/api/ph',host:'https://analytics.invalid'} } };
const env = {
  window, crypto:require('node:crypto').webcrypto, URL, URLSearchParams,
  location:new URL('https://example.invalid/sky.html?s=abc&from=https%3A%2F%2Fother.invalid%2Fprivate'),
  document:{referrer:'https://example.invalid/path?name=private#private'},
  navigator:{userAgent:'Mobile XiaoHongShu'},
  async fetch(url,{body}){ calls.push({url,body}); return {ok:url!='/api/ph'}; }
};
vm.runInNewContext(fs.readFileSync(__dirname+'/../track.js','utf8'),env);
window.NYS_TRACK.capture('sign_open');
setImmediate(()=>{
  assert.equal(calls.length,2);
  assert.equal(calls[1].url,'https://analytics.invalid/i/v0/e/');
  assert.equal(calls[0].body,calls[1].body);
  assert(!calls[0].body.includes('private'));
  const {event,properties:p}=JSON.parse(calls[0].body);
  assert.equal(event,'nys_sign_open');
  assert.equal(p.is_xiaohongshu,true);
  assert.equal(p.$referrer,'example.invalid');
  assert.equal(p.came_from,'example.invalid');
  console.log('PASS analytics fallback and attribution');
});
