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
  // The server keeps 60 characters. When a friend's own words would not fit after a
  // long letter, send the three answers as numbers and write them out on opening.
  // Never reorder the answers: sealed letters point at them by position.
  function seal(msg){
    const whole=msg+' ✧';
    if([...whole].length<=60)return whole;
    const a=read(msg),lang=['zh','en'].find(l=>a.length===3&&msg.startsWith(phrase(a,l)));
    return lang?'✧'+lang+a.join('')+' '+msg.slice(phrase(a,lang).length).trim()+' ✧':whole;
  }
  function expand(f){
    const m=/^✧(zh|en)([0-5])([0-5])([0-5]) (.+)$/.exec(f.message||'');
    if(!m)return f;
    return {...f,message:phrase([+m[2],+m[3],+m[4]],m[1])+(m[1]==='en'?' ':'')+m[5]};
  }
  // Keep V3 envelopes readable. The V4 tube follows the first choice.
  function unseal(f){
    f=expand(f);
    const a=read(f.message||'');
    if(!a.length)return {...f,bloom:null};
    const motif=a[1]??a[0];
    const exact=suffix=>lexicons.some(({lang,old})=>phrase(a,lang,old)+suffix===f.message);
    // Three complete answers may be followed by a friend's own few words.
    const current=a.length===3&&f.message.endsWith(' ✧')&&lexicons.some(({lang,old})=>f.message.startsWith(phrase(a,lang,old)));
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
      sending:'正在封存…',retry:'再试一次',
    },
    en:{
      steps:['Friend','Wish','Plans'],
      chapters:['1 / 3','2 / 3','3 / 3','2027'],
      questions:[['Which one reminds you','of @?'],['What do you wish','for @?'],['Next time you see @,','what’s the plan?'],['A firework','for @']],
      anonymous:'Send anonymously',extra:'Add a note or sign',back:'Back',exit:'View sky',
      sending:'Sealing…',retry:'Retry',
    }
  };
  // Each cell is one full hand-drawn pose. The rest frame also serves
  // as the still preview in the confirmation letter.
  // [pose, exposure in ms]. Hold the expressive poses, pass through the transitions.
  const beats=[
    [[0,510],[1,275],[2,490],[3,315],[1,245]],
    [[0,400],[1,190],[2,215],[3,265],[2,185],[3,240],[2,180],[1,205]],
    [[0,540],[1,250],[2,290],[3,710],[2,285],[1,260]],
    [[2,460],[0,365],[1,310],[2,235],[3,380],[2,195],[1,220]],
    [[0,132],[1,114],[2,119],[3,143],[4,132],[5,114],[6,119],[7,143]],
    [[3,890],[2,360],[0,460],[1,640],[2,400]],
    [[0,445],[1,260],[2,240],[3,430],[2,255],[1,260]],
    [[0,235],[1,240],[2,230],[3,235]],
    [[0,560],[1,285],[2,245],[3,740]],
    [[0,330],[1,190],[2,150],[3,110],[4,120],[5,110],[6,140],[7,240]],
    [[2,285],[1,225],[2,195],[3,360],[2,205],[1,235],[0,340],[1,215]],
    [[0,570],[1,305],[2,430],[3,580],[2,310],[1,285]]
  ];
  const connection=window.navigator?.connection;
  const compact=connection?.saveData||/^(slow-)?2g$/.test(connection?.effectiveType);
  const dense=!compact && (window.devicePixelRatio||1)>1.8;
  // Light pictures first, so a slow phone sees them move early. The sharp set
  // replaces them one by one, and only when the light set arrived quickly.
  const sharp=new Set(),pulled=new Map(),watchers=new Set();
  const light=[[0,1,2].map(n=>`cels${n}.webp`),images.map(k=>`fw/${k}.webp`),[3,4,5].map(n=>`cels${n}.webp`)];
  const crisp=f=>f.startsWith('cels')?'hd/'+f:f.replace('.webp','.png');
  const best=f=>sharp.has(f)?crisp(f):f;
  const sheet=n=>best('cels'+Math.floor(n/2)+'.webp');
  function pull(src,priority){
    if(pulled.has(src))return pulled.get(src);
    const im=new Image();im.decoding='async';im.fetchPriority=priority;
    const job=new Promise(done=>{
      im.onload=()=>Promise.resolve(im.decode?.()).catch(()=>{}).then(()=>done(im));
      // Forget a failed picture so the next page can ask again.
      im.onerror=()=>{pulled.delete(src);done(null)};
      im.src=src;
    });
    pulled.set(src,job);
    return job;
  }
  let warming=null;
  function warm(from=0){
    if(warming)return warming;
    const order=[from,...[0,1,2].filter(k=>k!==from)],start=performance.now();
    let quick=false;
    warming=(async()=>{
      for(const k of order){
        const got=await Promise.all(light[k].map(f=>pull(f,k===from?'high':'low')));
        if(k===from)quick=got.every(Boolean)&&performance.now()-start<3000;
      }
    })();
    warming.then(async()=>{
      if(!dense||!quick)return;
      for(const f of order.flatMap(k=>light[k])){
        if(!await pull(crisp(f),'low'))continue;
        sharp.add(f);watchers.forEach(tell=>tell(f));
      }
    });
    return warming;
  }
  // Sheet 2: two running rows then sleep. Sheet 4: photos then two basketball rows.
  const tallSheet=n=>n===4||n===5||n===8||n===9;
  function position(n,pose){
    const row=(n===5?2:n%2)+Math.floor(pose/4);
    return (pose%4)*100/3+'% '+row*(tallSheet(n)?50:100)+'%';
  }
  function still(n){
    const size=tallSheet(n)?'background-size:400% 300%;':'';
    return 'filter:url(#cel'+Math.floor(n/2)+');background-image:url("'+sheet(n)+'");'+size+'background-position:'+position(n,beats[n][0][0]);
  }
  // One frame clock for all six wish previews, independent of the main sky.
  const bursts=new Set();
  let clock=0;
  function drawBursts(now){
    clock=0;
    bursts.forEach(draw=>draw(now));
    if(bursts.size)clock=requestAnimationFrame(drawBursts);
  }
  const wishSpeed=.42;
  function bloom(node,speed=wishSpeed){
    const img=node.querySelector('img'),canvas=node.querySelector('canvas');
    if(!img.complete||!img.naturalWidth||!node.isConnected)return;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    node.stopBurst?.();
    // Keep the original 224-unit motion coordinates on denser backing stores.
    const side=dense?Math.max(224,Math.min(384,Math.ceil(canvas.getBoundingClientRect().width*window.devicePixelRatio))):224;
    if(canvas.width!==side)canvas.width=canvas.height=side;
    ctx.setTransform(side/224,0,0,side/224,0,0);
    const i=+img.dataset.bloom;
    const f={i,item:{bloom:images[i]},tx:112,ty:112,R:98,rnd:[0,0,0,(i+1)*.47]};
    const start=performance.now();
    let prev=-100;
    img.style.opacity='0';
    const stop=()=>{
      bursts.delete(frame);
      if(!bursts.size&&clock){cancelAnimationFrame(clock);clock=0}
      ctx.clearRect(0,0,224,224);
      img.style.opacity='';node.stopBurst=null;
    };
    node.stopBurst=stop;
    const frame=now=>{
      const a=Math.max(0,now-start)*speed/1000;
      if(a>=.64||!node.isConnected||document.hidden)return stop();
      if(now-prev<(a<.44?32:64))return;prev=now;
      ctx.clearRect(0,0,224,224);
      window.WB.bloom(ctx,f,a,now/1000,img);
    };
    bursts.add(frame);
    if(!clock)clock=requestAnimationFrame(drawBursts);
  }
  function art(step,i){
    if(step===1)return `<span class="sg-bloom" aria-hidden="true"><img alt="" decoding="async" data-bloom="${i}"><canvas width="224" height="224"></canvas></span>`;
    return `<span class="sg-print" aria-hidden="true" style='${still(i+(step===2?6:0))}'></span>`;
  }
  // Short on purpose: five characters with Chinese in it, otherwise three words.
  const hasHan=text=>/[\u3400-\u9fff\uf900-\ufaff]/.test(text);
  function short(value,limit){
    const text=value.replace(/^\s+/,'').replace(/\s+/g,' ');
    const kept=hasHan(text)?[...text].slice(0,5):[...text.split(' ').slice(0,3).join(' ')];
    return kept.slice(0,limit).join('');
  }
  // The server accepts at most 12 characters for a name.
  const shortName=value=>short(value,12);
  const shortNote=value=>short(value,24);
  function mount({owner,submit,manual,track,close,restore,workshop,initial=[],save}){
    const stage=document.getElementById('stage');
    const el=document.createElement('section');
    el.id='signs';
    el.setAttribute('aria-labelledby','sgTitle');
    const answers=initial.slice();
    let step=answers.length, busy=false, editing=false, enableSend;
    const lang=()=>en()?'en':'zh';
    const words=()=>prompts[lang()];

    const slot=s=>s.replace('@',()=>owner);
    const page=k=>`<div class="sg-options sg-page-${k}" hidden>${copy.zh[k].map((_,i)=>
      `<button class="sg-choice" data-ans="${i}" type="button">${art(k,i)}<span class="sg-label"></span></button>`).join('')}</div>`;
    el.innerHTML=`<div class="sg-scene">
        <button type="button" id="sgRestore"></button>
        <div id="sgChapter" class="cart" aria-hidden="true"></div>
        <h2 id="sgTitle" tabindex="-1" aria-live="polite"><span></span><small id="sgGuide" hidden></small><b></b></h2>
        ${[0,1,2].map(page).join('')}
        <div id="sgReview" hidden>
          <div class="sg-letter"><p id="sgMessage"></p><p id="sgAdded" hidden></p>${workshop?'<button type="button" id="sgSign"><span></span><b></b></button>':''}<button type="button" id="sgEdit"></button></div>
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
    const tube=document.createElement('img');
    tube.className='sg-tube';tube.alt='';tube.hidden=true;
    const preview=document.createElement('img');
    preview.className='sg-preview';preview.alt='';preview.hidden=true;
    const badge=document.createElement('span');
    badge.className='sg-print sg-badge';
    badge.setAttribute('aria-hidden','true');
    $('#sgReview').prepend(preview);
    $('.sg-letter').append(badge);
    stage.append(el,tube);
    const littleMotion=matchMedia('(prefers-reduced-motion: reduce)');
    // Schedule only cel changes. No joint masks, cross-fades or per-frame drawing.
    const timers=new Set();
    function schedule(fn,ms){
      const timer=setTimeout(()=>{timers.delete(timer);fn()},ms);
      timers.add(timer);
    }
    function pauseActors(){
      timers.forEach(clearTimeout);timers.clear();
    }
    function playActors(){
      const page=step,offset=page===0?0:6;
      [...pages[page].children].forEach((button,i)=>{
        const seq=beats[i+offset],node=button.firstElementChild;
        let cursor=0;
        function advance(){
          if(step!==page||!el.isConnected||document.hidden||littleMotion.matches)return;
          const [pose,hold]=seq[cursor];
          node.style.backgroundPosition=position(i+offset,pose);
          cursor=(cursor+1)%seq.length;
          schedule(advance,hold);
        }
        advance();
      });
    }
    const flowers=[...pages[1].querySelectorAll('.sg-bloom')];
    let shown=-1,choosing=false;
    function stopShow(){
      pauseActors();
      flowers.forEach(n=>{n.running=false;n.stopBurst?.();n.classList.remove('sg-ember');n.querySelector('img').style.opacity='';});
    }
    function showMotion(){
      stopShow();
      if(littleMotion.matches||document.hidden||!el.isConnected||choosing){
        if(littleMotion.matches&&(step===0||step===2)){
          [...pages[step].children].forEach((b,i)=>b.firstElementChild.style.cssText=still(i+(step===2?6:0)));
        }
        return;
      }
      if(step===0||step===2)return playActors();
      if(step!==1)return;
      flowers.forEach(startFlower);
    }
    // A short opening ripple, then a single new flower at a time.
    function startFlower(node,i){
      const img=node.querySelector('img');
      if(node.running||!img.complete||!img.naturalWidth||step!==1||choosing||document.hidden||littleMotion.matches||!el.isConnected)return;
      node.running=true;
      img.style.opacity='0';
      schedule(()=>bloom(node),[0,110,220,165,275,385][i]);
      function rekindle(){
        if(step!==1||document.hidden||!el.isConnected||littleMotion.matches||choosing)return;
        node.classList.add('sg-ember');
        schedule(()=>{
          node.classList.remove('sg-ember');
          bloom(node);
        },360);
        schedule(rekindle,5280);
      }
      schedule(rekindle,1610+[0,4,2,3,1,5][i]*880);
    }
    document.addEventListener('visibilitychange',showMotion);
    littleMotion.addEventListener?.('change',showMotion);
    const title=$('#sgTitle');
    title.classList.toggle('long-name',[...owner].length>7);
    const original=i=>`fw/${images[i]}.png`;
    const thumb=i=>best(`fw/${images[i]}.webp`);
    const warmWishes=()=>{
      if(!el.isConnected)return;
      pages[1].querySelectorAll('[data-bloom]:not([src])').forEach(img=>{
        img.onload=()=>startFlower(img.parentNode,+img.dataset.bloom);
        img.fetchPriority=step===1?'high':'low';img.src=thumb(+img.dataset.bloom);
      });
    };
    const later=(fn)=>requestAnimationFrame(()=>requestAnimationFrame(fn));
    warm(Math.min(step,2));
    if(step===0)later(warmWishes);
    // Swap in one sharp picture without restarting the movement.
    function sharpen(f){
      [pages[0],pages[2]].forEach((page,k)=>[...page.children].forEach((b,i)=>{
        const n=i+k*6;
        if('cels'+Math.floor(n/2)+'.webp'===f)b.firstElementChild.style.backgroundImage='url("'+sheet(n)+'")';
      }));
      pages[1].querySelectorAll('[data-bloom][src]').forEach(img=>{
        if(`fw/${images[+img.dataset.bloom]}.webp`===f)img.src=crisp(f);
      });
    }
    watchers.add(sharpen);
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
      clearTimeout(enableSend);
      watchers.delete(sharpen);
      stopShow();document.removeEventListener('visibilitychange',showMotion);
      littleMotion.removeEventListener?.('change',showMotion);
      window.removeEventListener('resize',placeMoon);
      stage.classList.remove('tight-sky');
      document.getElementById('frame').style.removeProperty('--moon-slide');
      stage.classList.remove('choosing','sg-ready');
      el.remove();tube.remove();
      fitScene();
      close();
    }
    // Extras: a few words and a name. Both are optional and start out empty.
    let ownWords='',ownName='';
    const base=()=>phrase(answers,lang());
    const extras=()=>shortNote(ownWords).trim();
    const signer=()=>workshop?ownName:'';
    function showExtras(){
      if(!workshop||answers.length<3)return;
      const line=extras(),added=$('#sgAdded');
      added.hidden=!line;added.textContent=line;
      workshop.printable(line).then(ok=>added.classList.toggle('plain',!ok));
      // The name comes first: a full signing line on the letter. Words stay a small link.
      const sign=$('#sgSign'),name=sign.querySelector('b');
      sign.querySelector('span').textContent=tr('署名','From');
      name.textContent=ownName||tr('写上你的名字','Write your name');
      sign.classList.toggle('signed',!!ownName);
      workshop.printable(name.textContent).then(ok=>name.classList.toggle('plain',!ok));
      $('#sgEdit').textContent=line?tr('改这句话','Change the words'):tr('＋ 添句话','+ Add a few words');
    }
    const panel=workshop?document.createElement('form'):null;
    if(panel){
      panel.id='sgExtras';panel.hidden=true;panel.noValidate=true;
      panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
      panel.setAttribute('aria-labelledby','sgExtrasTitle');
      const box=k=>`<label><span><b></b><i></i><output></output></span><input id="${k}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>`;
      panel.innerHTML=`<div class="sg-sheet"><h3 id="sgExtrasTitle" tabindex="-1"></h3>
        <button type="button" id="sgExtrasClose">✕</button>
        ${box('sgName')}${box('sgWords')}<p></p>
        <button type="submit" class="btn" id="sgExtrasDone"></button></div>`;
      el.append(panel);
      const fields=[$('#sgWords'),$('#sgName')];
      let opener=null;
      const count=field=>{
        const text=field.value.trim(),han=hasHan(text)||(!text&&!en());
        const n=!text?0:han?[...text].length:text.split(/\s+/).length;
        field.parentElement.querySelector('output').textContent=n+'/'+(han?5:3);
      };
      const trim=field=>{
        const v=field.id==='sgName'?shortName(field.value):shortNote(field.value);
        if(v!==field.value)field.value=v;
        count(field);
      };
      fields.forEach(field=>{
        // Pinyin input holds more letters than the words it becomes, so wait for it.
        field.addEventListener('input',e=>{if(!e.isComposing)trim(field)});
        field.addEventListener('compositionend',()=>trim(field));
      });
      panel.open=field=>{
        opener=document.activeElement;
        [fields[0].value,fields[1].value]=[ownWords,ownName];
        fields.forEach(trim);panel.hidden=false;
        el.querySelectorAll('.sg-scene,.sg-foot').forEach(x=>x.inert=true);
        // Focused inside the tap, so the phone brings its keyboard up with the sheet.
        field.focus({preventScroll:true});
      };
      panel.shut=()=>{
        if(panel.hidden)return;
        panel.hidden=true;
        el.querySelectorAll('.sg-scene,.sg-foot').forEach(x=>x.inert=false);
        (opener?.isConnected&&el.contains(opener)?opener:$('#sgSign')).focus({preventScroll:true});
      };
      panel.onsubmit=e=>{
        e.preventDefault();
        fields.forEach(trim);
        ownWords=fields[0].value.trim();ownName=fields[1].value.trim();
        document.activeElement?.blur?.();
        panel.shut();showExtras();sendLabel();
      };
      panel.addEventListener('click',e=>{if(e.target===panel)panel.shut()});
    }
    function labelExtras(){
      const set=(id,title)=>{
        const span=$(id).parentElement.firstElementChild;
        span.children[0].textContent=title;span.children[1].textContent=id==='#sgWords'?tr('选填','optional'):'';
      };
      $('#sgExtrasTitle').textContent=tr('署上你的名字','Sign your name');
      $('#sgExtrasClose').setAttribute('aria-label',tr('收起','Close'));
      set('#sgWords',tr('一句话','A few words'));set('#sgName',tr('署名','Your name'));
      $('#sgWords').placeholder=tr('五个字以内','Up to 3 words');
      $('#sgName').placeholder=tr('五个字以内','Up to 3 words');
      panel.querySelector('p').textContent=tr('不署名，就匿名送出。','No name? It goes anonymously.');
      $('#sgExtrasDone').textContent=tr('写好了','Done');
    }
    function sendLabel(){
      if(window.NYS_REHEARSAL?.preview){$('#sgSend').textContent=tr('模拟送出烟花','Simulate sending');return}
      $('#sgSend').textContent=signer()?tr('署名送出烟花','Sign and send'):words().anonymous;
    }
    function label(){
      const w=words();
      tabs.forEach((tab,k)=>{
        tab.querySelector('b').textContent=w.steps[k];
        pages[k].querySelectorAll('.sg-choice').forEach((b,i)=>b.querySelector(".sg-label").textContent=copy[lang()][k][i]);
      });
      $('#sgRestore').textContent=tr('找回夜空','Restore');
      $('#sgExit').textContent=w.exit;
      $('#sgEdit').textContent=w.extra;
      if(workshop){labelExtras();showExtras();}
    }
    function draw(focus=true){
      const w=words(), done=step===3;
      if(step===1)warmWishes();
      const first=step===0&&!editing;
      $('#sgBack').hidden=first;
      $('#sgExit').hidden=!first;
      $('#sgRestore').hidden=!first || !restore || !!workshop;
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
      // A second tap on a bottom-row answer can land on Send after the transition.
      if(done&&shown!==step&&focus){
        const sendButton=$('#sgSend');
        clearTimeout(enableSend);
        sendButton.disabled=true;
        enableSend=setTimeout(()=>{if(!busy)sendButton.disabled=false},260);
      }
      if(shown!==step){shown=step;showMotion()}
      const guide=$('#sgGuide');
      el.classList.toggle('sg-intro',first);
      guide.hidden=!first;
      if(first){
        const recipient=title.firstElementChild;
        recipient.textContent=slot(tr('给@','A firework for @'));
        if(!en()){
          const gift=document.createElement('em');
          gift.textContent='送一束跨年烟花';
          recipient.append(gift);
        }
        guide.textContent=tr('选好样子，确认后送出 · 元旦零点揭晓','Choose its look, then send. Opens at midnight in Beijing.');
        title.lastElementChild.textContent=tr('TA 是哪种朋友？','Which feels like them?');
      }else{
        title.firstElementChild.textContent=slot(w.questions[step][0]);
        title.lastElementChild.textContent=slot(w.questions[step][1]);
      }
      $('#sgReview').hidden=!done;
      $('#sgError').hidden=true;
      if(done){
        const msg=phrase(answers,lang());
        badge.style.cssText=still(6+answers[2]);
        $('#sgMessage').textContent=en()?msg:msg.replace(/([。！])(?=.)/g,'$1\n');
        showExtras();sendLabel();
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
        preview.src=compact?thumb(motif):original(motif);preview.dataset.motif=motif;
      }
      preview.hidden=motif==null||!done;

      if(workshop)workshop.decorate({el,stage,step,answers,owner,tubes,images,focus});
      if(focus&&el.matches(':focus-within'))title.focus({preventScroll:true});
    }
    function jump(k){
      if(busy||choosing||k<0||k>answers.length)return;
      editing=answers.length===3&&k!==3;
      step=k;draw();
    }
    function draft(){
      const line=workshop?extras():'';
      return {msg:base()+(line?(en()?' ':'')+line:''),ink:answers[0]%5,shape:shapes[answers[1]],name:signer(),generated:true};
    }
    async function send(){
      if(step!==3||answers.length!==3||busy)return;
      busy=true;
      const b=$('#sgSend');
      b.disabled=true;b.textContent=words().sending;
      const rect=(tube.offsetHeight?tube:$('.letter-tube')||tube).getBoundingClientRect();
      $('#sgError').hidden=true;
      const slow=setTimeout(()=>{b.textContent=tr('还在送，稍等一下','Still sending…')},3000);
      let err;
      try{err=await submit(draft(),rect)}
      catch{err=tr('没送出去，点一下重试','Could not send. Try again.')}
      finally{clearTimeout(slow)}
      if(!err){save([]);track('sign_sent',{steps:3});leave();return;}
      busy=false;b.disabled=false;b.textContent=words().retry;
      $('#sgError').textContent=err;$('#sgError').hidden=false;
    }
    // The answers change one real scene: the tube drops onto the stand, the chosen
    // firework leaves that tube and opens large, then the plan is written on the letter.
    function landTube(){
      const at=tube.getBoundingClientRect();
      if(!at.height)return;
      tube.animate?.([
        {transform:`translate(-50%,${-at.height*2.6}px) rotate(-9deg)`,opacity:0,easing:'cubic-bezier(.5,0,.9,.6)'},
        {transform:`translate(-50%,${-at.height*1.9}px) rotate(-7deg)`,opacity:1,offset:.2,easing:'cubic-bezier(.5,0,.9,.6)'},
        {transform:'translate(-50%,0) scale(1.09,.9)',offset:.66},
        {transform:'translate(-50%,-7%) scale(.98,1.02)',offset:.82},
        {transform:'translate(-50%,0)'}
      ],{duration:560});
    }
    // The midnight rocket and flower (scene.js), at the letter page's size and on a canvas
    // with the screen's own sharpness. Each print opens from its own burst point, measured
    // on the picture: [x, y, height / width]. Weeping shapes burst near their top.
    const burstPoint=[[.525,.575,.969],[.51,.52,1],[.558,.49,.943],[.475,.246,.725],[.527,.505,.951],[.53,.3,.757]];
    function launchWish(i,done){
      const home=el.getBoundingClientRect(),at=tube.getBoundingClientRect();
      const W=home.width,H=home.height;
      const cv=document.createElement('canvas');
      cv.className='sg-launch';cv.setAttribute('aria-hidden','true');
      const limit=navigator.deviceMemory<=4?2:3;
      const dpr=Math.min(window.devicePixelRatio||1,limit,Math.max(1,Math.sqrt(3200000/Math.max(1,W*H))));
      cv.width=W*dpr;cv.height=H*dpr;
      const ctx=cv.getContext('2d');
      if(!ctx)return done();
      ctx.setTransform(dpr,0,0,dpr,0,0);
      // The full print normally arrives while the rocket climbs. The card's small one stands in.
      const small=flowers[i].querySelector('img'),full=new Image();
      if(!compact)full.src=original(i);
      const sky=document.getElementById('frame').getBoundingClientRect();
      const x=(at.height?at.left+at.width/2:sky.left+sky.width/2)-home.left;
      const y=(at.height?at.top+at.height*.25:sky.bottom-20)-home.top;
      const [ox,oy,shape]=burstPoint[i],R=Math.min(96,W*.25,H*.13);
      const rise=650,f={i,item:{bloom:images[i]},color:'#d8402b',sx:x,tx:x,sy:y,origin:[ox,oy],
        ty:H*.35+(oy-.5)*2*R*shape,R,rnd:Array.from({length:64},(_,k)=>((k+1)*(i+3)*.377)%1)};
      f.at=u=>[x,y+(f.ty-y)*(1-Math.pow(1-Math.min(1,Math.max(0,u)),2.4))];
      const born=performance.now();
      let over=false;
      const finish=()=>{
        if(over)return;over=true;
        cv.remove();delete el.dataset.launching;
        done();
      };
      const fade=()=>{
        if(over||cv.classList.contains('sg-leaving'))return;
        cv.classList.add('sg-leaving');setTimeout(finish,180);
      };
      function frame(now){
        if(over||!cv.isConnected)return;
        const ms=Math.max(0,now-born);
        ctx.clearRect(0,0,W,H);
        if(ms<rise)window.WB.rocket(ctx,f,ms/rise,...f.at(ms/rise),f.at);
        else window.WB.bloom(ctx,f,(ms-rise)/1000,now/1000,full.complete&&full.naturalWidth?full:small);
        requestAnimationFrame(frame);
      }
      cv.onclick=()=>{if(performance.now()-born>200)fade()};
      el.append(cv);el.dataset.launching='1';
      tube.animate?.([{transform:'translate(-50%,0)'},{transform:'translate(-50%,0) scale(1.1,.88)',offset:.35},{transform:'translate(-50%,-5%) scale(.97,1.04)',offset:.6},{transform:'translate(-50%,0)'}],{duration:300});
      requestAnimationFrame(frame);
      // The flower opens at its midnight speed (0.42 s), then holds still for a moment.
      setTimeout(fade,rise+900);
    }
    function writePlan(){
      const p=$('#sgMessage'),text=p.textContent;
      const plan=phrase(answers,lang()).length-phrase(answers.slice(0,2),lang()).length;
      const parts=en()?text.slice(-plan).match(/\s*\S+/g):[...text.slice(-plan)];
      p.textContent=text.slice(0,-plan);
      const pace=en()?130:62;
      parts.forEach((part,i)=>{
        const s=document.createElement('span');
        s.className='sg-ink';s.textContent=part;s.style.animationDelay=260+i*pace+'ms';
        p.append(s);
      });
      const end=260+parts.length*pace;
      badge.animate?.([{transform:'scale(1.5) rotate(12deg)',opacity:0},{transform:'scale(.94) rotate(4deg)',opacity:1,offset:.7},{transform:'rotate(5deg)',opacity:1}],{duration:260,delay:end,fill:'backwards',easing:'ease-out'});
      // Plain text again once written, for screen readers and copying.
      setTimeout(()=>{if(p.querySelector('.sg-ink')&&p.textContent===text)p.textContent=text},end+240);
    }
    let lastPick;
    el.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||busy||choosing||b.disabled)return;
      if(b.dataset.edit!=null)return jump(+b.dataset.edit);
      if(b.dataset.ans!=null){
        if(step>2||!pages[step].contains(b))return;
        // Reject a second tap carried over from the previous question.
        // Keyboard and accessibility activation have no pointer coordinates.
        const now=performance.now();
        if(e.detail && lastPick && step===lastPick.step+1 &&
          now-lastPick.time<260 && Math.hypot(e.clientX-lastPick.x,e.clientY-lastPick.y)<24)return;
        lastPick=e.detail?{time:now,step,x:e.clientX,y:e.clientY}:null;
        const k=step;
        answers[k]=+b.dataset.ans;
        save(answers);
        track('answer_pick',{step:k+1});
        const next=editing?3:k+1;
        const advance=()=>{
          if(!el.isConnected)return;
          b.classList.remove('sg-picked');choosing=false;delete el.dataset.picking;editing=false;
          step=next;draw();
          if(workshop&&!littleMotion.matches){
            if(k===0)landTube();
            if(k===2)writePlan();
          }
        };
        if(littleMotion.matches){advance();return;}
        choosing=true;el.dataset.picking='1';b.classList.add('sg-picked');
        // Preserve the flower's current size instead of shrinking it to zero on touch.
        if(k===1)stopShow();
        if(k===1&&workshop){launchWish(answers[1],advance);return;}
        setTimeout(advance,k===1?110:85);
        return;
      }
      if(b.id==='sgRestore')restore?.();
      else if(b.id==='sgExit')leave();
      else if(b.id==='sgBack')jump(editing?3:step-1);
      else if(b.id==='sgSend')send();
      else if(b.id==='sgExtrasClose')panel.shut();
      else if(b.id==='sgSign')panel.open($('#sgName'));
      else if(b.id==='sgEdit'&&workshop)panel.open($('#sgWords'));
      else if(b.id==='sgEdit'){const d=draft();leave();manual(d);}
    };
    el.onkeydown=e=>{
      if(e.key!=='Escape'||busy||choosing)return;
      if(panel&&!panel.hidden)panel.shut();else leave();
    };
    el.relabel=()=>{label();draw(false);};
    label();draw(false);
  }
  return {mount,warm,warming:()=>warming,shortName,shortNote,seal,copy,phrase,read,unseal,results,images,shapes};
})();
