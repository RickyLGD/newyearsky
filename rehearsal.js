// Only loaded by test.html. The rehearsal RPC never receives production keys.
(() => {
  if (Date.now() >= Date.UTC(2026,11,31,16)) { location.replace('/'); return; }
  const bar = document.createElement('div');
  bar.id = 'rehearsal';
  bar.innerHTML = '<strong>内测</strong><span>主人可提前拆信</span><button hidden>10 秒倒数</button><button hidden>跳到 01:00</button><a hidden href="test.html?new=1">新开</a>';
  document.body.prepend(bar);
  const [count, one] = bar.querySelectorAll('button');
  const status = bar.querySelector('span'), again = bar.querySelector('a');
  const expired = () => Date.now() >= Date.UTC(2026,11,31,16);
  const query=new URLSearchParams(location.search);
  const sample=query.get('preview')==='1'&&!query.has('s');
  const en=()=>document.documentElement.lang==='en';
  const tr=(zh,english)=>en()?english:zh;
  let receipt=null;
  // The sample is local to this page. It never calls an RPC or uses a real invite.
  function simulate(fn,body){
    if(fn==='nys_add_firework'){
      if(receipt)return {error:'already_sent'};
      receipt={id:'paper',tube:body.p_tube,shape:body.p_shape,message:body.p_message,signer:body.p_signer,opened:false};
    }else if(fn!=='nys_get_sky')return {error:'network'};
    return {id:'illustrate',role:'friend',owner_name:'小满',count:receipt?1:0,mine:receipt,
      now:new Date().toISOString(),unlock_at:'2027-01-01T00:00:00+08:00',unlocked:false};
  }
  function invite(stage,name,seen,start,restore){
    const view=document.createElement('section');
    view.id='welcomeSky';
    view.setAttribute('aria-labelledby','welcomeTitle');
    view.innerHTML=`<div class="invite-print">
      <div class="invite-sky" aria-hidden="true"><img src="fw/mei.webp" alt=""><img src="fw/xingguang.webp" alt=""></div>
      <h1 id="welcomeTitle"><span></span><b></b></h1>
      <p></p>
      <ol class="invite-steps">
        <li><img alt="" src="tubes/mei.png?v=2"><span></span></li>
        <li><img alt="" src="fw/huan.webp"><span></span></li>
        <li><svg viewBox="0 0 54 44" aria-hidden="true"><g transform="rotate(-9 27 22)" stroke="#241b17" stroke-width="2"><path fill="#f5e5c5" d="M4 7H50V38H4Z"/><path fill="none" d="M4 38L23 20M50 38L31 20"/><path fill="#eac990" d="M4 7L27 26L50 7Z"/><circle cx="27" cy="24" r="6" fill="#d8402b"/></g></svg><span></span></li>
      </ol>
      <button type="button" class="btn" id="makeSky"></button>
      <button type="button" id="browseSky"></button>
    </div><div class="invite-note"></div><button type="button" id="recoverSky"></button>`;
    const $=s=>view.querySelector(s);
    view.relabel=()=>{
      $('#welcomeTitle span').textContent=tr(name+' 邀你一起跨年','An invitation from '+name);
      $('#welcomeTitle b').textContent=tr('送一束跨年烟花','Make a firework');
      $('p').textContent=tr('选三次，做一束专属烟花。\n元旦零点后，TA 点燃烟花就能读到你的信。','Three choices, one firework. After midnight in Beijing, they can light it and read your wish.');
      const steps=tr(['印象定筒身','心愿定花形','约定写进信'],['Trait → Tube','Wish → Burst','Plan → Note']);
      view.querySelectorAll('li span').forEach((s,i)=>s.textContent=steps[i]);
      $('#makeSky').textContent=tr('开始选印象','Make yours');
      $('#browseSky').textContent=tr('先看看夜空','Explore the sky');
      $('.invite-note').textContent=tr('可匿名或署名  ·  确认后才送出','Review first · Signing is optional');
      $('#recoverSky').textContent=tr('找回夜空','Restore');
    };
    stage.classList.add('choosing','welcoming');
    stage.append(view);view.relabel();fitScene();
    view.dismiss=()=>{
      if(!view.isConnected)return;
      view.remove();stage.classList.remove('choosing','welcoming');fitScene();seen();
    };
    $('#makeSky').onclick=()=>{
      view.dismiss();start();
      document.getElementById('sgTitle')?.focus({preventScroll:true});
    };
    $('#browseSky').onclick=()=>{view.dismiss();document.getElementById('mainBtn').focus({preventScroll:true})};
    $('#recoverSky').hidden=sample;
    $('#recoverSky').onclick=restore;
  }
  function decorate({el,stage,step,answers,owner,tubes,images,focus}){
    const $=s=>el.querySelector(s);
    const heading=$('#sgTitle'),guide=$('#sgGuide');
    el.classList.remove('sg-intro');
    el.dataset.workshop=step;
    if(step<3){
      heading.firstElementChild.textContent=tr(['选烟花筒','挑花形','写下约定'][step],['Choose the tube','Choose the burst','Make a plan'][step]);
      heading.lastElementChild.textContent=tr(['TA 是哪种朋友？','送 TA 什么好运？','下次一起做什么？'][step],
        ['What are they like?','What do you wish them?','Next time together?'][step]);
      guide.hidden=false;
      guide.textContent=tr(['点选一个印象，配上对应的烟花筒','点选一朵烟花，TA 点燃时就会看到它','选一个约定，自动写进祝福信'][step],
        ['Your choice sets the tube design.','This is the burst they’ll see.','Your plan becomes the last line of the note.'][step]);
    }else{
      heading.firstElementChild.textContent=tr('送给 '+owner,'For '+owner);
      heading.lastElementChild.textContent=tr('烟花做好了','Ready to send');
      let stamp=$('.letter-tube');
      if(!stamp){
        stamp=new Image();stamp.className='letter-tube';stamp.alt='';
        $('.sg-letter').append(stamp);
      }
      stamp.src='tubes/'+tubes[answers[0]%tubes.length]+'.png?v=2';
      if(sample)$('#sgSend').textContent=tr('模拟送出烟花','Simulate sending');
    }
    if(!$('.tube-option')){
      el.querySelectorAll('.sg-page-0 .sg-choice').forEach((b,i)=>{
        const img=new Image();img.className='tube-option';img.alt='';
        img.src='tubes/'+tubes[i%tubes.length]+'.png?v=2';b.firstElementChild.append(img);
      });
      const flower=new Image();flower.className='chosen-flower';flower.alt='';el.append(flower);
    }
    const flower=$('.chosen-flower');
    flower.hidden=step!==2||answers[1]==null;
    if(!flower.hidden)flower.src='fw/'+images[answers[1]]+'.webp';
    if(focus && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const cub=stage.querySelector('.sprites .nian');
      cub?.animate?.([{transform:'none'},{transform:'translateY(-10px) rotate(-6deg)',offset:.4},{transform:'none'}],{duration:360,easing:'ease-out'});
    }
  }
  let busy = false;
  window.NYS_REHEARSAL = {
    invite,decorate,preview:sample?simulate:null,
    render(mode, unlocked, left) {
      if(sample){
        status.textContent=tr('朋友视角 · 不会实际发送','Preview only');
        again.hidden=false;again.href='test.html?preview=1';again.textContent=tr('重来','Reset');
        return;
      }
      const owner = mode === 'owner';
      count.hidden = !owner || unlocked || left <= 10000;
      one.hidden = !owner || unlocked;
      again.hidden = !owner || !unlocked;
      status.textContent = expired() ? '内测结束，请访问正式版' :
        !owner ? '主人可提前拆信 · 请勿填写隐私' :
        unlocked ? '已解封 · 模拟元旦 ' + (left <= -3590000 ? '01:00' : '00:00') :
        left <= 10000 ? '倒数中' : '仅本场';
    },
    init(advance) {
      async function run(mode) {
        if (busy) return;
        busy = true;
        count.disabled = one.disabled = true;
        try { await advance(mode); }
        finally { busy = false; count.disabled = one.disabled = false; }
      }
      count.onclick = () => run('count');
      one.onclick = () => run('one');
    }
  };
})();
