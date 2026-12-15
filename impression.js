/* The chosen sentences are the message. No new server fields, hidden IDs or personal telemetry. */
window.SkySigns = (() => {
  const copy = {
    zh: [
      ['小太阳','开心果','定心丸','灵感王','行动派','慢热派'],
      ['好运连连','梦想成真','天天开心','身体健康','逢考必过','钱包鼓鼓'],
      ['吃顿大餐','去趟旅行','拍张合照','打场球','听场演出','聊到天亮']
    ],
    en: [
      ['Sunshine','Comic relief','My anchor','Idea machine','Go-getter','Slow burner'],
      ['Good luck','Big dreams','Joy','Health','Top marks','Wealth'],
      ['Eat out','Travel','Take photos','Play ball','See a show','Stay up']
    ]
  };
  const images=['xingguang','mei','huan','caihong','yuan','liu'];
  const tubes=['jing','mei','yun','zhu','lian'];
  const shapes=['xing','ju','xing','xin','ju','xin'];
  const en=()=>document.documentElement.lang==='en';
  const tr=(z,e)=>en()?e:z;
  function phrase(a,lang){
    const list=copy[lang], [i,j,k]=a;
    if(i==null)return '';
    return lang==='zh'?'我眼中的你是「'+list[0][i]+'」。'+(j!=null?'愿你'+list[1][j]+'！':'')+(k!=null?'明年一起'+list[2][k]+'吧。':''):
      'You: '+list[0][i]+'.'+(j!=null?' Wish: '+list[1][j]+'.':'')+(k!=null?' Us: '+list[2][k]+'.':'');
  }
  function read(msg){
    for(const lang of ['zh','en']){
      const list=copy[lang], a=[];
      for(let k=0;k<3;k++){
        const i=list[k].findIndex((_,index)=>msg.startsWith(phrase([...a,index],lang)));
        if(i<0)break;
        a.push(i);
      }
      if(a.length)return a;
    }
    return [];
  }
  function results(items){
    const all=items.map(x=>read(x.msg));
    const categories=copy[en()?'en':'zh'].map((list,k)=>list.map((name,i)=>({
      name,n:all.filter(a=>a[k]===i).length
    })).filter(x=>x.n).sort((a,b)=>b.n-a.n));
    const blooms=items.map(x=>x.bloom || ({ju:'mei',xin:'liu',xing:'xingguang'})[x.shape]).filter(Boolean);
    return {count:items.length,groups:categories[0],categories,blooms};
  }
  function mount({owner,submit,manual,track,close,initial=[],after=false,save}){
    const el=document.createElement('section');
    el.id='signs'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true');
    document.getElementById('stage').append(el);
    let a=initial.slice(),step=a.length?-1:0,busy=false;
    const stage=el.parentElement;
    const siblings=[...stage.children].filter(x=>x!==el&&!x.inert);
    siblings.forEach(x=>x.inert=true);
    const town=Array.from({length:17},(_,i)=>`<i style="height:${[45,68,54,82,63,38,57][i%7]}%"></i>`).join('');
    const leave=()=>{siblings.forEach(x=>x.inert=false);el.remove();close()};
    function draw(){
      const lang=en()?'en':'zh',list=copy[lang];
      const preview=step===-1, motif=a[1]??a[0]??0, ink=(a[2]??a[0]??0)%5;
      const msg=phrase(a,lang); save(a);
      const title=preview?tr('这束烟花，送给 ','For '):[tr('你眼里的 ','To you, '),tr('想送给 ','What do you wish '),tr('明年，想和 ','What would you do with ')][step];
      const tail=preview?'':[tr(' 像哪束烟花？',' is…'),tr(' 什么祝愿？','?'),tr(' 一起做什么？','?')][step];
      el.innerHTML=`<div class="sg-sky">
        <img class="sg-bloom" src="fw/${images[motif]}.png" alt="">
        <div class="sg-stars" aria-hidden="true">✦　　✧<br>　✧　　 ✦</div><div class="sg-town">${town}</div><img class="sg-beast" src="nian.png" alt="">
        <img class="sg-tube" src="tubes/${tubes[ink]}.png" alt="">
        <b>${tr('跨年夜空','New Year Sky')}</b>
        <button id="sgExit" aria-label="${tr('关闭','Close')}">×</button></div>
        <div class="sg-paper"><div class="sg-label">${preview?tr('烟花签 · 待封','Ready to seal'):[tr('印 象','Impression'),tr('心 愿','Wish'),tr('约 定','Plans')][step]}</div>
        <h2 id="sgTitle"></h2>
        ${preview?`<p class="sg-msg">${msg}</p>
        <div class="sg-tabs">${a.map((v,k)=>`<button data-edit="${k}">${list[k][v]} ↺</button>`).join('')}</div>
        <small>${after?tr('对方现在就能拆开','They can open it now'):tr('北京时间元旦零点后，只有对方能拆开','Only they can open it after Beijing midnight')}</small>
        <button id="sgSend">${tr('匿名送出烟花','Send anonymously')}</button>
        <div class="sg-tools">${a.length<3?`<button id="sgMore">${tr(a.length===1?'＋ 添个心愿':'＋ 添个约定',a.length===1?'＋ Wish':'＋ Plans')}</button>`:''}
        <button id="sgEdit">${tr('加留言或署名','Add a note or name')}</button>
        </div>`:
        `<p>${[tr('选一个就能送，不用打字','Pick one. No typing needed.'),tr('给这束烟花换个花型','Choose the bloom'),tr('选一个约定，换上新筒身','Pick a plan and a wrapper')][step]}</p>
        <div class="sg-grid">${list[step].map((v,i)=>`<button data-answer="${i}" aria-pressed="${a[step]===i}"><img src="${step===2?'tubes/'+tubes[i%5]:'fw/'+images[i]}.png" alt="">${v}</button>`).join('')}</div>
        ${step>0 && step===a.length-1?`<button class="sg-free" id="sgRemove">${tr('撤掉这一项','Remove choice')}</button>`:''}
        <button class="sg-free" id="sgFree">${a.length?tr('返回烟花签','Back to preview'):tr('我想自己写','Write my own')}</button>`}
        <div id="sgError" role="alert"></div></div>`;
      el.querySelector('h2').textContent=title+owner+tail;
      el.scrollTop=0;
      const h=el.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});
      el.setAttribute('aria-labelledby','sgTitle');
      el.onkeydown=e=>{if(e.key==='Escape'&&!busy)leave()};
      el.onclick=async e=>{
        const b=e.target.closest('button'); if(!b||busy)return;
        const draft={msg,ink,shape:shapes[motif],name:'',generated:true};
        if(b.dataset.edit!=null){step=+b.dataset.edit;draw();return}
        if(b.dataset.answer!=null){
          a[step]=+b.dataset.answer;track('answer_pick',{step:step+1});step=-1;draw();return;
        }
        switch(b.id){
          case 'sgRemove': a.pop();step=-1;draw();break;
          case 'sgExit':leave();break;
          case 'sgFree': if(a.length){step=-1;draw()}else{leave();manual()}break;

          case 'sgMore':step=a.length;draw();break;
          case 'sgEdit':leave();manual(draft);break;
          case 'sgSend':
            busy=true;b.disabled=true;b.textContent=tr('正在封存…','Sealing…');
            const err=await submit(draft,el.querySelector('.sg-tube').getBoundingClientRect());
            if(!err){save([]);track('sign_sent',{steps:a.length});leave();return}
            busy=false;b.disabled=false;b.textContent=tr('再试一次','Try again');el.querySelector('#sgError').textContent=err;
        }
      };
    }
    draw();
  }
  return {mount,copy,phrase,read,results,images,shapes};
})();
