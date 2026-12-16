/* The chosen sentences are the message. No new server fields, hidden IDs or personal telemetry. */
window.SkySigns = (() => {
  const archive = {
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
  const copy = {
    zh: [
      ['小太阳','开心果','定心丸','灵感王','行动派','松弛派'],
      archive.zh[1],
      ['涮火锅','自驾兜风','拍张合照','打场球','去唱歌','聊到天亮']
    ],
    en: [
      ['Sunshine','Comic relief','My anchor','Idea machine','Go-getter','Easygoing'],
      archive.en[1],
      ['Hot pot','Road trip','Take photos','Play ball','Karaoke','Stay up']
    ]
  };
  const previous=Object.fromEntries(['zh','en'].map(lang=>[lang,copy[lang].slice()]));
  copy.zh[2]=['去逛街','散散步',...previous.zh[2].slice(2)];
  copy.en[2]=['Go shopping','Take a walk',...previous.en[2].slice(2)];
  const edition=old=>old==='v12'?previous:old?archive:copy;
  const portraits=[
    '有你在，阴天也能晒到太阳。',
    '每次笑到肚子疼，都有你在。',
    '有你在，我就特别安心。',
    '你的那些鬼点子，我都想试试。',
    '你总能把「改天」变成今天。',
    '跟你一起发呆，也很舒服。'
  ];
  const images=['xingguang','mei','huan','caihong','yuan','liu'];
  const tubes=['jing','mei','yun','zhu','lian'];
  const shapes=['xing','ju','xing','xin','ju','xin'];
  const en=()=>document.documentElement.lang==='en';
  const tr=(z,e)=>en()?e:z;
  function phrase(a,lang,old=false){
    const list=edition(old)[lang], [i,j,k]=a;
    if(i==null)return '';
    if(old!==true&&lang==='zh'){
      return portraits[i]+(j!=null?'愿你'+list[1][j]+'！':'')+(k!=null?'下次见面，一起'+list[2][k]+'吧。':'');
    }
    if(old!==true)return ['My sunshine.','You crack me up.','You ground me.','So many ideas!','You take action!','So easygoing!'][i]+
      (j!=null?' '+['Good luck!','Dream big!','Stay happy!','Stay healthy!','Ace those exams!','Get rich!'][j]:'')+
      (k!=null?' '+[old?'Hot pot soon?':'Go shopping?',old?'Road trip soon?':'Take a walk?','Photo time?','Play ball soon?','Karaoke soon?','Stay up late?'][k]:'');
    return lang==='zh'?'我眼中的你是「'+list[0][i]+'」。'+(j!=null?'愿你'+list[1][j]+'！':'')+(k!=null?'明年一起'+list[2][k]+'吧。':''):
      'You: '+list[0][i]+'.'+(j!=null?' Wish: '+list[1][j]+'.':'')+(k!=null?' Us: '+list[2][k]+'.':'');
  }
  // Prefixes also let a friend add a line without losing their three choices.
  // Older sealed notes keep their own vocabulary and exact text.
  const lexicons=[];
  for(const lang of ['zh','en'])for(const old of [false,'v12',true]){
    const prefixes=[0,1,2].map(k=>copy[lang][k].map((_,i)=>{
      const prev=Array(k).fill(0);
      return phrase([...prev,i],lang,old).slice(phrase(prev,lang,old).length);
    }));
    lexicons.push({prefixes,lang,old});
  }
  function parse(msg){
    let best={answers:[],old:false};
    if(!msg)return best;
    for(const {prefixes,old} of lexicons){
      let offset=0;
      const a=[];
      for(const list of prefixes){
        const i=list.findIndex(text=>msg.startsWith(text,offset));
        if(i<0)break;
        a.push(i);
        offset+=list[i].length;
      }
      if(a.length>best.answers.length)best={answers:a,old};
      if(a.length===3)return best;
    }
    return best;
  }
  function read(msg){return parse(msg).answers}
  // Keep V3 envelopes readable. The V4 tube follows the first choice.
  function unseal(f){
    const a=read(f.message||'');
    if(!a.length)return {...f,bloom:null};
    const motif=a[1]??a[0];
    const exact=suffix=>lexicons.some(({lang,old})=>phrase(a,lang,old)+suffix===f.message);
    const current=a.length===3&&exact(' ✧');
    if(current||exact(' ✦')){
      const tube=(current?a[0]:(a[2]??a[0]))%5;
      return {...f,message:f.message.slice(0,-2),tube,shape:shapes[motif],bloom:images[motif]};
    }
    return {...f,bloom:f.shape===shapes[motif]?images[motif]:null};
  }
  function results(items){
    const lang=en()?'en':'zh';
    const all=items.map(x=>parse(x.msg));
    const categories=copy[lang].map((list,k)=>{
      const names=[...new Set([...list,...archive[lang][k],...previous[lang][k]])];
      const counts=new Map(names.map(name=>[name,0]));
      for(const {answers,old} of all){
        if(answers[k]==null)continue;
        const name=edition(old)[lang][k][answers[k]];
        counts.set(name,counts.get(name)+1);
      }
      return [...counts].map(([name,n])=>({name,n})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
    });
    const blooms=items.map(x=>x.bloom || ({ju:'mei',xin:'liu',xing:'xingguang'})[x.shape]).filter(Boolean);
    return {count:items.length,groups:categories[0],categories,blooms};
  }
  const prompts={
    zh:{
      steps:['印象','心愿','约定'],
      chapters:['第一问','第二问','第三问','送烟花'],
      questions:[['你眼里的 @','是哪种朋友？'],['想送给 @','哪一份好运？'],['下次见到 @','想一起做什么？'],['给 @ 的','新年烟花']],
      anonymous:'匿名送出烟花', extra:'添句话或署名', back:'上一题', exit:'看夜空',
      seal:'元旦零点，只有对方能拆开。', open:'这封祝福只有对方能读。', sending:'正在封存…',retry:'再试一次',
      hints:['点选三次，送我一束烟花！','选哪一朵，就放哪一朵。','说好了，可要算数哦！']
    },
    en:{
      steps:['Friend','Wish','Plans'],
      chapters:['1 / 3','2 / 3','3 / 3','2027'],
      questions:[['Which one reminds you','of @?'],['What do you wish','for @?'],['Next time you see @,','what’s the plan?'],['A firework','for @']],
      anonymous:'Send anonymously',extra:'Add a note or sign',back:'Back',exit:'View sky',
      seal:'Only they can read it after midnight.',open:'For their eyes only.',sending:'Sealing…',retry:'Retry',
      hints:['Pick three to send a firework!','This is the burst they’ll see.','Make plans together!']
    }
  };
  // Two transparent 3x2 woodblock sheets. Wishes use the exact launch textures.
  function art(step,i){
    if(step===1)return `<img class="sg-bloom" alt="" decoding="async" data-bloom="${i}">`;
    return `<span class="sg-print" aria-hidden="true" style="background-position:${i%3*50}% ${i<3?0:100}%"></span>`;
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

    const slot=s=>s.replace('@',()=>owner);
    const page=k=>`<div class="sg-options sg-page-${k}" hidden>${copy.zh[k].map((_,i)=>
      `<button class="sg-choice" data-ans="${i}" type="button">${art(k,i)}<span class="sg-label"></span></button>`).join('')}</div>`;
    el.innerHTML=`<div class="sg-scene">
        <div id="sgChapter" class="cart" aria-hidden="true"></div>
        <h2 id="sgTitle" tabindex="-1" aria-live="polite"><span></span> <b></b></h2>
        ${[0,1,2].map(page).join('')}
        <div id="sgReview" hidden>
          <div class="sg-letter"><p id="sgMessage"></p><button type="button" id="sgEdit"></button></div>
          <button type="button" id="sgSend" class="btn"></button>
        </div>
      </div>
      <div class="sg-foot">
        <button id="sgBack" type="button"></button>
        <button id="sgExit" type="button"></button>
        <div class="sg-steps">${[0,1,2].map(k=>`<button type="button" data-edit="${k}"><i></i><b></b></button>`).join('')}</div>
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
    const badge=document.createElement('span');
    badge.className='sg-print sg-badge';
    badge.setAttribute('aria-hidden','true');
    $('#sgReview').prepend(preview);
    $('.sg-letter').append(badge);
    stage.append(el,note,tube);
    const title=$('#sgTitle');
    title.classList.toggle('long-name',[...owner].length>7);
    const thumb=i=>`fw/${images[i]}.webp`;
    const warmWishes=()=>{
      if(!el.isConnected)return;
      pages[1].querySelectorAll('[data-bloom]:not([src])').forEach(img=>{
        img.fetchPriority=step===1?'high':'low';img.src=thumb(+img.dataset.bloom);
      });
    };
    const plans=new Image();plans.decoding='async';plans.fetchPriority='low';
    const warmPlans=()=>{if(el.isConnected&&!plans.src)plans.src='promises.webp';};
    const later=(fn)=>requestAnimationFrame(()=>requestAnimationFrame(fn));
    if(step===0)later(warmWishes);
    stage.classList.add('choosing');
    fitScene();
    function placeMoon(){
      const frame=document.getElementById('frame'),r=frame.getBoundingClientRect();
      if(!r.width)return;
      frame.style.setProperty('--moon-slide',Math.round(652-r.height*366/r.width-107)+'px');
      stage.classList.toggle('tight-sky',r.height/r.width<1.02);
    }
    placeMoon();window.addEventListener('resize',placeMoon);
    function leave(){
      window.removeEventListener('resize',placeMoon);
      stage.classList.remove('tight-sky');
      document.getElementById('frame').style.removeProperty('--moon-slide');
      stage.classList.remove('choosing','sg-ready');
      el.remove();note.remove();tube.remove();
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
      if(step===1){warmWishes();later(warmPlans);}
      const first=step===0&&!editing;
      $('#sgBack').hidden=first;
      $('#sgExit').hidden=!first;
      $('#sgBack').textContent=editing?tr('返回','Return'):w.back;
      stage.classList.toggle('sg-ready',done);
      $('#sgChapter').textContent=w.chapters[step];
      tabs.forEach((tab,k)=>{
        const picked=answers[k]!=null;
        tab.disabled=k>answers.length||k===step;
        tab.setAttribute('aria-current',k===step?'step':'false');
        tab.querySelector('i').textContent=k!==step&&picked?'✓':(en()?String(k+1):'一二三'[k]);
        tab.querySelector('b').textContent=picked&&k!==step&&!en()?copy.zh[k][answers[k]]:w.steps[k];
        tab.classList.toggle('picked',picked&&k!==step);
        tab.setAttribute('aria-label',w.steps[k]+(picked?' · '+copy[lang()][k][answers[k]]:''));
        pages[k].hidden=k!==step;
      });
      title.firstElementChild.textContent=slot(w.questions[step][0]);
      title.lastElementChild.textContent=slot(w.questions[step][1]);
      $('#sgReview').hidden=!done;
      $('#sgError').hidden=true;
      note.textContent=done?(isOpen()?w.open:w.seal):w.hints[step];
      if(done){
        const msg=phrase(answers,lang());
        badge.style.backgroundPosition=(answers[2]%3*50)+'% '+(answers[2]<3?0:100)+'%';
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
        preview.src=thumb(motif);preview.dataset.motif=motif;
      }
      preview.hidden=motif==null||!done;

      if(focus&&el.matches(':focus-within'))title.focus({preventScroll:true});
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
