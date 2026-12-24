// Shared friend UI. Sending, identity and storage stay with the calling page.
(() => {
  const tr=(zh,english)=>document.documentElement.lang==='en'?english:zh;
  // The printed face carries common characters only. A name outside it would mix
  // two styles in one line, so that whole line uses the system face instead.
  const system='"Songti SC","PingFang SC","Noto Serif CJK SC",sans-serif';
  async function printable(text){
    try{
      await document.fonts.load('500 32px SkySong',text);
      const c=document.createElement('canvas');c.width=c.height=40;
      const x=c.getContext('2d',{willReadFrequently:true});
      const draw=(ch,font)=>{
        x.clearRect(0,0,40,40);x.font='500 32px '+font;x.fillText(ch,2,33);
        return x.getImageData(0,0,40,40).data.join();
      };
      return [...new Set(text.replace(/[\s\x00-\x7f]/g,''))].every(ch=>draw(ch,'SkySong,'+system)!==draw(ch,system));
    }catch{return true}
  }
  function invite(stage,name,start,restore){
    const view=document.createElement('section');
    view.id='welcomeSky';
    view.setAttribute('aria-labelledby','welcomeTitle');
    view.innerHTML=`<div class="invite-print">
      <div class="invite-sky" aria-hidden="true"><img src="fw/mei.png" alt=""></div>
      <h1 id="welcomeTitle"><span></span><b></b></h1>
      <p></p>
      <button type="button" class="btn" id="makeSky"></button>
      <button type="button" id="browseSky"></button>
    </div><button type="button" id="recoverSky"></button>`;
    const $=s=>view.querySelector(s);
    view.relabel=()=>{
      $('#welcomeTitle span').textContent=tr(name+' 邀你一起跨年','An invitation from '+name);
      $('#welcomeTitle b').textContent=tr('送一束跨年烟花','Make a firework');
      $('p').textContent=tr('答三道小题，做一支烟花。\n元旦零点后，等 TA 来点亮。','Answer three quick questions.\nThey light it after midnight on New Year.');
      $('#makeSky').textContent=tr('开始做烟花','Make yours');
      $('#browseSky').textContent=tr('先看看夜空','Explore the sky');
      $('#recoverSky').textContent=tr('找回夜空','Restore');
    };
    stage.classList.add('choosing','welcoming');
    stage.append(view);view.relabel();fitScene();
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
  window.NYS_WORKSHOP={invite,decorate,printable};
})();
