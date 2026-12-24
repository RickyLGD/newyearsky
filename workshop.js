// Shared friend UI. Sending, identity and storage stay with the calling page.
(() => {
  const tr=(zh,english)=>document.documentElement.lang==='en'?english:zh;
  function invite(stage,name,start,restore){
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
      view.remove();stage.classList.remove('choosing','welcoming');fitScene();
    };
    $('#makeSky').onclick=()=>{
      view.dismiss();start();
      document.getElementById('sgTitle')?.focus({preventScroll:true});
    };
    $('#browseSky').onclick=()=>{view.dismiss();document.getElementById('mainBtn').focus({preventScroll:true})};
    $('#recoverSky').hidden=!restore;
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
      guide.textContent=tr(['选个印象，配上对应的烟花筒','选朵烟花，TA 点燃时就能看到','选一个约定，自动写进祝福信'][step],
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
      if(window.NYS_REHEARSAL?.preview)$('#sgSend').textContent=tr('模拟送出烟花','Simulate sending');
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
  window.NYS_WORKSHOP={invite,decorate};
})();
