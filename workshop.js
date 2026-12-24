// Shared friend UI. Sending, identity and storage stay with the calling page.
(() => {
  const tr=(zh,english)=>document.documentElement.lang==='en'?english:zh;
  // Characters outside the site's own words live in small files, fetched only when used.
  const names=document.createElement('link');
  const listed=new Promise(done=>{names.onload=names.onerror=done});
  names.rel='stylesheet';names.href='brush/names.css';document.head.append(names);
  // False when the brush lacks a character: that whole line then uses one fallback
  // face instead of mixing two hands. Emoji look the same either way, so skip them.
  async function printable(text){
    const letters=[...new Set(text.replace(/[\s\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f\u20e3]/gu,''))];
    try{
      await listed;
      await document.fonts.load('32px SkyBrush',letters.join(''));
      const c=document.createElement('canvas');c.width=c.height=40;
      const x=c.getContext('2d',{willReadFrequently:true});
      const draw=(ch,face)=>{
        x.clearRect(0,0,40,40);x.font='32px '+face;x.fillText(ch,2,33);
        return x.getImageData(0,0,40,40).data.join();
      };
      return letters.every(ch=>draw(ch,'SkyBrush,sans-serif')!==draw(ch,'sans-serif'));
    }catch{return true}
  }
  const dress=el=>el&&printable(el.textContent).then(ok=>el.classList.toggle('plain',!ok));
  function invite(stage,name,start,restore){
    const view=document.createElement('section');
    view.id='welcomeSky';
    view.setAttribute('aria-labelledby','welcomeTitle');
    view.innerHTML=`<div class="invite-print">
      <div class="invite-sky" aria-hidden="true"><img src="fw/mei.webp" alt=""></div>
      <h1 id="welcomeTitle"><span></span><b></b></h1>
      <p></p>
      <button type="button" class="btn" id="makeSky"></button>
      <button type="button" id="browseSky"></button>
    </div><button type="button" id="recoverSky"></button>`;
    const $=s=>view.querySelector(s);
    view.relabel=()=>{
      $('#welcomeTitle span').textContent=tr(name+' 邀你一起跨年','An invitation from '+name);
      $('#welcomeTitle b').textContent=tr('送一束跨年烟花','Make a firework');
      $('p').textContent=tr('选好样子和祝福，做一支烟花。\n元旦零点后，等 TA 来点亮。','Choose its look and a wish.\nThey light it after midnight on New Year.');
      $('#makeSky').textContent=tr('开始做烟花','Make yours');
      $('#browseSky').textContent=tr('先看看夜空','Explore the sky');
      $('#recoverSky').textContent=tr('找回夜空','Restore');
    };
    stage.classList.add('choosing','welcoming');
    stage.append(view);view.relabel();fitScene();
    // Fetch the question pictures while the friend reads the invitation.
    const flower=$('.invite-sky img');
    const ready=()=>{
      const start=performance.now();
      window.SkySigns?.warm(0).then(()=>{
        if(!view.isConnected||performance.now()-start>3000)return;
        const big=new Image();big.onload=()=>{flower.src=big.src};big.src='fw/mei.png';
      });
    };
    if(flower.complete)ready();else flower.onload=flower.onerror=()=>{flower.onload=flower.onerror=null;ready()};
    printable(name).then(ok=>$('#welcomeTitle span').classList.toggle('plain',!ok));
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
      guide.textContent=tr(['决定烟花筒的样子','决定烟花绽放的样子','会写进祝福信里'][step],
        ['Sets the tube design','Sets how it bursts','Goes in your note'][step]);
    }else{
      heading.firstElementChild.textContent=tr('送给 '+owner,'For '+owner);
      printable(owner).then(ok=>heading.firstElementChild.classList.toggle('plain',!ok));
      heading.lastElementChild.textContent=tr('烟花做好了','Ready to send');
      let stamp=$('.letter-tube');
      if(!stamp){
        stamp=new Image();stamp.className='letter-tube';stamp.alt='';
        $('.sg-letter').append(stamp);
      }
      stamp.src='tubes/'+tubes[answers[0]%tubes.length]+'.png?v=2';
    }
    if(focus && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const cub=stage.querySelector('.sprites .nian');
      cub?.animate?.([{transform:'none'},{transform:'translateY(-10px) rotate(-6deg)',offset:.4},{transform:'none'}],{duration:360,easing:'ease-out'});
    }
  }
  window.NYS_WORKSHOP={invite,decorate,printable,dress};
})();
