// Production must not expose the former trial, even from old bookmarks.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(__dirname+'/../'+p,'utf8');
const page=read('index.html'),src=read('app.js');
assert.equal(page,read('sky.html'));
assert.doesNotMatch(page+src+read('i18n.js')+read('print.js'),/试玩|演示版|仅供预览|NYS_MOCK|mockDev|devBar|trySky|quizBar|<iframe|final project|play=1/i);
for(const m of page.matchAll(/(?:src|href)="([^"?]+)/g))assert(fs.existsSync(__dirname+'/../'+m[1]),m[1]);
const enter=new Function('location','document',read('enter.js'));
for (const path of ['demo/index.html','demo/woodblock.html','demo/en/index.html','demo/en/woodblock.html','demo/sky.html']){
 const html=read(path),script=new URL(html.match(/src="([^"]+)/)[1],'https://newyearsky.com/'+path);
 assert.equal(script.pathname,'/enter.js');
 let dest;
 enter({pathname:'/'+path,search:'?play=1&dev=1&lang=en&s=abcdefghjk',replace:href=>dest=new URL(href)},{currentScript:{src:script.href}});
 assert.equal(dest.pathname,'/sky.html');assert.equal(dest.searchParams.get('s'),'abcdefghjk');
 assert(!dest.searchParams.has('dev')&&!dest.searchParams.has('play'));
}
const route=new Function('location','history','qs','lang','rehearsal','preview',src.slice(src.indexOf('  let skyId ='),src.indexOf('  let friendKey ='))+'return [skyId,skyUrl("abcdefghjk")];');
for (const q of ['?play=1&lang=zh','?s=ricky8sky','?s=abcdefghjk&play=1','?home=1','?dev=1']){
 let clean;
 const [id,url]=route({href:'https://newyearsky.com/'+q},{replaceState:(a,b,c)=>clean=c},new URLSearchParams(q),'zh');
 assert.equal(id,q.includes('abcdefghjk')?'abcdefghjk':null);
 assert.equal(url,'https://newyearsky.com/sky.html?s=abcdefghjk');
 assert(!/home=|play=|dev=|ricky8sky/.test(clean));
}
console.log('Production entries, invite routing and legacy links passed');

const rehearsal=read('test.html');
assert.match(rehearsal,/data-rehearsal="1"/);
assert.doesNotMatch(page,/data-rehearsal|rehearsal\.(js|css)/);
for(const entry of [page,rehearsal]){
  assert.match(entry,/href="workshop\.css/);
  assert.match(entry,/src="workshop\.js[^"]*"><\/script>\s*<script defer src="app\.js/);
}
assert.doesNotMatch(read('workshop.js'),/nys_rehearsal_rpc|location\.replace|new URLSearchParams/);
assert.doesNotMatch(rehearsal,/src="track\.js/);
assert(rehearsal.indexOf('rehearsal.css')>rehearsal.indexOf('core.css'));
const scripts=s=>[...s.matchAll(/<script defer src="([^"]+)/g)].map(m=>m[1]);
assert.deepEqual(scripts(rehearsal).filter(s=>!s.startsWith('rehearsal.js')),scripts(page).filter(s=>!s.startsWith('track.js')));
const [,invite]=route({href:'https://newyearsky.com/test.html'}, {replaceState(){}},new URLSearchParams(),'zh',true);
assert.equal(invite,'https://newyearsky.com/test.html?s=abcdefghjk');
assert.doesNotMatch(read('migrations/rehearsal.sql'),/\bnys\.(skies|fireworks|config)\b/i);
console.log('Rehearsal entry isolation and shared scripts passed');
