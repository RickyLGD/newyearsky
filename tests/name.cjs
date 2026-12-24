const assert=require('node:assert/strict');
global.window={devicePixelRatio:1,addEventListener(){}};
global.document={documentElement:{lang:'zh'}};
require('../impression.js');
const {shortName}=window.SkySigns||global.SkySigns;
for(const [typed,kept] of [
  ['小明','小明'],['一二三四五六七','一二三四五'],['Ricky在这里呀','Ricky'],
  ['Amy','Amy'],['Amy and Ben Lee','Amy and Ben'],['  Mary   Jo ','Mary Jo '],
  ['Christopherson Wellington','Christophers'],['',''],
])assert.equal(shortName(typed),kept,typed);
const s=window.SkySigns;
for(const lang of ['zh','en'])for(let i=0;i<6;i++)for(let j=0;j<6;j++)for(let k=0;k<6;k++){
  const base=s.phrase([i,j,k],lang),gap=lang==='en'?' ':'';
  const line=s.shortNote(lang==='en'?'See you soon friend':'新年快乐呀呀').trim();
  assert.equal(line,lang==='en'?'See you soon':'新年快乐呀');
  const sent=s.seal(base+gap+line);
  assert([...sent].length<=60,sent);
  const seen=s.unseal({message:sent,tube:4,shape:'ju'});
  assert.equal(seen.message,base+gap+line);
  assert.equal(seen.tube,i%5);
  assert.equal(seen.bloom,s.images[j]);
}
console.log('Short signatures passed');
