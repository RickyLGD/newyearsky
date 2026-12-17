const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../app.js','utf8');
const start=src.indexOf('  const query='),end=src.indexOf('  // ---------- 状态');
const setup=new Function('location','CFG','history','window','navigator','DEFAULT_UNLOCK','crypto', src.slice(start,end)+'; return {trial,skyId,sample,rpc,pending};');
function open(search){
 const href='https://newyearsky.com/sky.html'+search;
 return setup({search,href},{},{replaceState(){}},{},{language:'zh'},Date.now()+86400000,require('crypto').webcrypto);
}
(async()=>{
 const a=open('?play=1');assert(a.trial);assert.equal((await a.pending.promise).role,'friend');
 const msg=await a.rpc('nys_add_firework',{p_message:'hello',p_shape:'ju',p_tube:0});
 assert.equal(msg.count,1);assert.equal((await a.rpc('nys_get_sky',{})).items,null);
 a.sample.midnight=Date.now()-1000;
 const sky=await a.rpc('nys_get_sky',{});assert.equal(sky.role,'owner');assert.equal(sky.items[0].message,'hello');
 assert.equal((await open('?play=1').pending.promise).mine,null);
 const mode=new Function('location','CFG',src.slice(start,src.indexOf('  const sample='))+'return trial');
 for(const search of ['?s=abcdefghjk&play=1','?new=1&play=1','?s=abcdefghjk',''])assert.equal(mode({search},{}),false);
 console.log('Trial isolation, send, reveal, replay and invitation precedence passed');
})();
