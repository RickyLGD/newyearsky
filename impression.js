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
  // Keep V3 envelopes readable. The V4 tube follows the first choice.
  function unseal(f){
    const a=read(f.message||'');
    if(!a.length)return {...f,bloom:null};
    const motif=a[1]??a[0];
    const exact=suffix=>['zh','en'].some(lang=>phrase(a,lang)+suffix===f.message);
    const current=a.length===3&&exact(' ✧');
    if(current||exact(' ✦')){
      const tube=(current?a[0]:(a[2]??a[0]))%5;
      return {...f,message:f.message.slice(0,-2),tube,shape:shapes[motif],bloom:images[motif]};
    }
    return {...f,bloom:f.shape===shapes[motif]?images[motif]:null};
  }
  function results(items){
    const all=items.map(x=>read(x.msg));
    const categories=copy[en()?'en':'zh'].map((list,k)=>list.map((name,i)=>({
      name,n:all.filter(a=>a[k]===i).length
    })).filter(x=>x.n).sort((a,b)=>b.n-a.n));
    const blooms=items.map(x=>x.bloom || ({ju:'mei',xin:'liu',xing:'xingguang'})[x.shape]).filter(Boolean);
    return {count:items.length,groups:categories[0],categories,blooms};
  }
  // Keep the clock, roof, lanterns, Nian and drawing surface in place. Only
  // the depot becomes a set of three printed pages; each is built once.
  const prompts = {
    zh: {
      steps:['印象','心愿','约定'],
      questions:['你眼里的 @ 是哪种朋友？','最想把哪份好运送给 @？','下次见面，想和 @ 做什么？'],
      anonymous:'匿名送出烟花', extra:'添句话或署名', ready:'给 @ 的烟花', back:'上一题', exit:'看夜空',
      seal:'元旦零点再拆，只有对方能看。', open:'对方现在就能拆开啦。', sending:'正在封存…',retry:'再试一次',
      hints:['答三题，送一束烟花！','这份好运会在天上开花。','最后，约件想做的事吧！'],

    },
    en: {
      steps:['Friend','Wish','Plans'],
      questions:['What kind of friend is @?', 'What do you wish for @?', 'Next time you see @, what will you do?'],
      anonymous:'Send anonymously', extra:'Add a note or sign', ready:'A firework for @', back:'Back', exit:'View sky',
      seal:'Just for them, after midnight in Beijing.', open:'They can open it now.', sending:'Sealing…',retry:'Retry',
      hints:['Three picks, one firework!', 'Pick the burst they’ll see.', 'One last pick. Make a plan!'],

    }
  };
  // Tiny two-colour print blocks for the first and last pages.
  const marks = [
    '<path class="gold" d="M22 2l4 8 8-5-1 10 9 1-7 7 6 6-9 1 1 10-8-6-5 8-4-8-9 4 2-9-8-3 7-6-6-7 10 1 1-10 5 6Z"/><circle class="red" cx="22" cy="22" r="11"/><path class="white" d="M16 22q5 10 12-1M17 18v1m9-1v1"/>',
    '<path class="green" d="M22 17Q3 17 5 4q15 0 17 13Zm0-4Q27 1 38 5q-3 10-16 8Z"/><path class="gold" d="M21 13C6 9 1 29 14 37q8 6 17-1c14-12 4-30-10-23Z"/><path d="M12 23q3-4 6 0m7 0q3-4 6 0M15 27q8 12 14-1Z" class="red"/><path d="M17 33l2 1"/>',
    '<path d="M21 15Q3 1 14 3q12 2 8 12 11-20 11-8 0 7-12 8Z" class="gold"/><path class="red" d="M8 17l7-6h14l7 6-1 22-26 1Z"/><path d="M8 18h28M22 34c-16-9-4-16 0-9 5-8 16 0 0 9Z" class="gold"/>',
    '<path class="gold" d="M15 31c0-7-7-7-6-15C10 1 33 0 35 15c1 8-6 11-6 16Z"/><path class="red" d="M14 31h16l-2 7-6 3-6-3Z"/><path d="M17 35h10M21 30l-4-11 5 3 5-4-4 12M3 8l3 3M38 6l-2 3M2 20h4m33 1h3"/><path class="white" d="M15 15q1-4 5-4"/>',
    '<path d="M3 12h12M2 18h8M7 36h28"/><path class="red" d="M18 7l9 4-1 8 13 6q4 2 2 7L8 31l2-9Z"/><path d="M9 27l32 1v5H8Z" class="gold"/><path class="white" d="M23 17l-3 3m8 0-3 3m7-1-2 2"/>',
    '<path class="gold" d="M24 4C-5 3 0 44 26 39q11-2 14-14C20 36 10 13 24 4Z"/><path class="red" d="M32 2l2 7 7 2-6 4-2 6-3-6-6-3 6-3Z"/><path d="M9 21q2 3 5 0m2 7 3 1"/>',
    '<path class="red" d="M3 19q2 18 19 18t19-18Z"/><path class="gold" d="M3 18q3-8 10-4 5-10 12-2 10-4 15 6Z M14 36h16v4H14Z"/><path d="M28 15 37 2m-6 14L42 6M12 8q-4-2-1-6M20 6q-2-2 0-4"/><path class="white" d="M9 24q11 7 26 0"/>',
    '<path class="gold" d="M15 12V6q7-4 14-1v7M6 34v5m30-6v6"/><path class="red" d="M4 12l35-1 1 23-36 1Z"/><path class="gold" d="M10 12h4v22h-4Zm20 0h4v22h-4Z"/><path class="cream" d="m17 20 10-4 2 10-10 3Z"/>',
    '<path class="red" d="M4 13h9l3-6h12l3 5h9v23L4 36Z"/><path d="M5 16h34M9 10h2"/><circle class="gold" cx="22" cy="24" r="11"/><circle class="blue" cx="22" cy="24" r="7"/><path class="white" d="M19 24q0-3 3-3"/>',
    '<circle class="red" cx="22" cy="22" r="17.5"/><path d="M8 13q17 4 26 21M17 5q11 18-5 31M6 29q21 1 24-22M38 16q-14-1-13 23"/><path class="white" d="M11 12l3-3"/>',
    '<path class="red" d="M14 10 36 4v23h-3V12l-16 5v15h-3Z"/><ellipse cx="10" cy="33" rx="7" ry="5" class="gold"/><ellipse cx="29" cy="28" rx="7" ry="5" class="gold"/><path class="gold" d="M6 9l2 5 4 1-4 2-2 5-2-5-3-1 3-2Z"/>',
    '<path class="gold" d="M3 7h27v18H15l-7 6v-6H3Z"/><path class="red" d="M16 17h25v17h-5v6l-8-6H16Z"/><path d="M8 13h14"/><path class="white" d="M22 25h1m5 0h1m5 0h1"/>'
  ];
  function art(step,i){
    if(step===1) return `<span class="wish-ink"><img alt="" decoding="async" src="fw/${images[i]}.png"></span>`;
    return `<svg viewBox="0 0 44 44" aria-hidden="true" class="seal-art">${marks[i+(step===2?6:0)]}</svg>`;
  }
  function mount({owner,submit,manual,track,close,initial=[],isOpen,save}){
    const stage=document.getElementById('stage');
    const el=document.createElement('section');
    el.id='signs';
    el.setAttribute('aria-labelledby','sgTitle');
    const answers=initial.slice();
    let step=answers.length, busy=false, editing=false;
    const lang=()=>en()?'en':'zh';
    const words=()=>prompts[lang()];

    const short=()=>[...owner].length>7 ? tr('这位朋友','your friend') : owner;
    const slot=(s)=>s.replace('@',()=>short());
    const page=(k)=>`<div class="sg-options" hidden>${copy.zh[k].map((_,i)=>
      `<button class="sg-choice" data-ans="${i}" type="button">${art(k,i)}<span></span></button>`).join('')}</div>`;
    el.innerHTML=`<div class="sg-top">
        <button id="sgBack" type="button"></button>
        <div class="sg-steps">${[0,1,2].map(k=>`<button type="button" data-edit="${k}"><i></i><b></b></button>`).join('')}</div>
        <button id="sgExit" type="button"></button></div>
      <h2 id="sgTitle" tabindex="-1" aria-live="polite"></h2>
      ${[0,1,2].map(page).join('')}
      <div id="sgReview" hidden>
        <p id="sgMessage"></p>
        <button type="button" id="sgEdit"></button>
        <button type="button" id="sgSend" class="btn"></button>
      </div>
      <p id="sgError" role="alert" hidden></p>`;
    const $=s=>el.querySelector(s);
    const pages=[...el.querySelectorAll('.sg-options')];
    const tabs=[...el.querySelectorAll('[data-edit]')];
    const note=document.createElement('div');
    note.className='say sg-say';
    const tube=document.createElement('img');
    tube.className='sg-tube';tube.alt='';tube.hidden=true;
    const preview=document.createElement('img');
    preview.className='sg-preview';preview.alt='';preview.hidden=true;
    stage.append(el,note,tube,preview);
    stage.classList.add('choosing');
    fitScene();
    function leave(){
      stage.classList.remove('choosing');
      el.remove();note.remove();tube.remove();preview.remove();
      fitScene();
      close();
    }
    function label(){
      const w=words();
      tabs.forEach((tab,k)=>{
        tab.querySelector('b').textContent=w.steps[k];
        pages[k].querySelectorAll('.sg-choice').forEach((b,i)=>b.lastElementChild.textContent=copy[lang()][k][i]);
      });
      $('#sgExit').textContent=w.exit;
      $('#sgEdit').textContent=w.extra;
    }
    function draw(focus=true){
      const w=words(), done=step===3;
      $('#sgBack').disabled=step===0 && !editing;
      $('#sgBack').textContent=step===0&&!editing?'':(editing?tr('返回','Return'):w.back);
      tabs.forEach((tab,k)=>{
        const picked=answers[k]!=null;
        tab.disabled=k>answers.length||k===step;
        tab.setAttribute('aria-current',k===step?'step':'false');
        tab.querySelector('i').textContent=k!==step&&picked?'✓':(en()?String(k+1):'一二三'[k]);
        tab.setAttribute('aria-label',w.steps[k]+(picked?' · '+copy[lang()][k][answers[k]]:''));
        pages[k].hidden=k!==step;
      });
      $('#sgTitle').textContent=slot(done?w.ready:w.questions[step]);
      $('#sgReview').hidden=!done;
      $('#sgError').hidden=true;
      note.textContent=done?(isOpen()?w.open:w.seal):w.hints[step];
      if(done){
        const msg=phrase(answers,lang());
        $('#sgMessage').textContent=en()?msg:msg.replace(/([。！])(?=.)/g,'$1\n');
        $('#sgSend').textContent=w.anonymous;
      }else{
        [...pages[step].children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===answers[step])));
      }
      const style=answers[0];
      if(style!=null&&tube.dataset.style!==String(style)){
        tube.src=`tubes/${tubes[style%5]}.png?v=2`;tube.dataset.style=style;
      }
      tube.hidden=style==null;
      const motif=answers[1];
      if(motif!=null&&preview.dataset.motif!==String(motif)){
        preview.src=`fw/${images[motif]}.png`;preview.dataset.motif=motif;
      }
      preview.hidden=motif==null||step<2;

      if(focus && el.matches(':focus-within'))$('#sgTitle').focus({preventScroll:true});
    }
    function jump(k){
      if(busy||k<0||k>answers.length)return;
      editing=answers.length===3&&k!==3;
      step=k;draw();
    }
    function draft(){
      return {msg:phrase(answers,lang()),ink:answers[0]%5,shape:shapes[answers[1]],name:'',generated:true};
    }
    async function send(){
      if(step!==3||answers.length!==3||busy)return;
      busy=true;
      const b=$('#sgSend');
      b.disabled=true;b.textContent=words().sending;
      const rect=tube.getBoundingClientRect();
      const err=await submit(draft(),rect);
      if(!err){save([]);track('sign_sent',{steps:3});leave();return;}
      busy=false;b.disabled=false;b.textContent=words().retry;
      $('#sgError').textContent=err;$('#sgError').hidden=false;
    }
    el.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||busy||b.disabled)return;
      if(b.dataset.edit!=null)return jump(+b.dataset.edit);
      if(b.dataset.ans!=null){
        if(step>2||!pages[step].contains(b))return;
        const k=step;
        answers[k]=+b.dataset.ans;
        step=editing?3:k+1;editing=false;
        draw();
        save(answers);
        track('answer_pick',{step:k+1});
        return;
      }
      if(b.id==='sgExit')leave();
      else if(b.id==='sgBack')jump(editing?3:step-1);
      else if(b.id==='sgSend')send();
      else if(b.id==='sgEdit'){const d=draft();leave();manual(d);}
    };
    el.onkeydown=e=>{if(e.key==='Escape'&&!busy)leave()};
    el.relabel=()=>{label();draw(false);};
    el.unlock=()=>{if(step===3)note.textContent=words().open;};
    label();draw(false);
  }
  return {mount,copy,phrase,read,unseal,results,images,shapes};
})();
