// Run the live lamp handlers with a deterministic clock. No network or browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../scene.js','utf8');
const begin=source.indexOf("  const svg = name =>"),end=source.indexOf("  frame.addEventListener('click'",begin);
assert(begin>0 && end>begin);
const block=source.slice(begin,end);
assert.doesNotMatch(block,/getBoundingClientRect|offsetWidth/);
function node(){
  const classes=new Set(),listeners={};
  return {dataset:{},style:{},children:[],cloneNode:node,removeAttribute(){},
    setAttribute(k,v){if(k==='data-n')this.dataset.n=v},
    classList:{contains:c=>classes.has(c),add:c=>classes.add(c),remove:c=>classes.delete(c)},
    append(...kids){this.children.push(...kids)},querySelector:node,querySelectorAll:()=>[],
    closest(){return this},matches(){return classes.has('swing')||classes.has('swing-s')},
    addEventListener(k,fn){listeners[k]=fn},listeners};
}
const frame={querySelectorAll:()=>Array.from({length:6},node)};
let now=0,feedback=0,buzz=0,layer;
const timers=new Set(),card={hidden:true},Sky={cue(){feedback++},buzz(){buzz++}};
const document={createElementNS:node,querySelector:()=>({prepend:g=>layer=g}),getElementById:()=>card};
vm.runInNewContext(block,{document,frame,window:{Sky},Sky,still:false,performance:{now:()=>now},
  setTimeout(fn){timers.add(fn);return fn},clearTimeout(fn){timers.delete(fn)}});
const tap=n=>layer.listeners.click({target:layer.children[2*n+1],stopPropagation(){}});
const lamp=n=>layer.children[2*n];
for(let i=0;i<100;i++)tap(1);
assert.equal(feedback,1);assert.equal(buzz,1);assert.equal(timers.size,2);
now=155;tap(2);
assert.equal(timers.size,2);
for(const fn of [...timers]){timers.delete(fn);fn()}
assert(lamp(1).classList.contains('swing'));assert(lamp(2).classList.contains('swing'));
assert(lamp(0).classList.contains('swing-s'));assert(lamp(3).classList.contains('swing-s'));
lamp(1).listeners.animationend({target:lamp(1),animationName:'lampSwing'});
assert(!lamp(1).matches());card.hidden=false;now=400;tap(1);assert(!lamp(1).matches());
card.hidden=true;tap(1);assert(lamp(1).matches());assert.equal(feedback,3);
console.log('PASS lamp burst, ripple bounds, card guard and replay');
