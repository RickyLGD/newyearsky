// Woodblock keepsakes. No external QR service, no message or guest name in the output.
(() => {
  'use strict';
  const ink = '#1d1a17', paper = '#f2e6cf', red = '#d8402b', gold = '#e8a93a', blue = '#243b78';
  const family=getComputedStyle(document.documentElement).getPropertyValue('--song').trim()||'serif';
  const heading=getComputedStyle(document.documentElement).getPropertyValue('--han').trim()||family;
  // Same type stacks, ink plates, mountains, windows and lanterns as the live scene.
  // A timed-out resource may still be in flight when the user retries.
  let retryId=0;
  function loadImage(src,cleanups){
    // Some embedded browsers can paint a loaded image but have no decode().
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.decoding='async';
      img.onload=()=>resolve(img);
      img.onerror=()=>reject(Error('Image unavailable'));
      cleanups.push(()=>{img.onload=img.onerror=null;});
      img.src=src;
    });
  }
  function loadQR(cleanups,suffix){
    if(window.qrcode)return;
    return new Promise((ok,fail)=>{
      const script=document.createElement('script');
      cleanups.push(()=>{script.onload=script.onerror=null;script.remove();});
      script.onerror=()=>fail(Error('QR'));
      script.onload=()=>window.qrcode?ok():script.onerror();
      script.src='qr.js'+suffix;document.head.append(script);
    });
  }
  function woodblock(cleanups){
    const sky=document.querySelector('#frame svg.scene').cloneNode(true);
    sky.removeAttribute('class');
    sky.setAttribute('width',1016);sky.setAttribute('height',1048);
    sky.setAttribute('viewBox','0 274 366 378');
    sky.querySelectorAll('.hit,.lamp-ring,.lamp-glow,[aria-hidden="true"]').forEach(n=>n.remove());
    sky.querySelectorAll('.deco').forEach(g=>{
      g.setAttribute('transform','translate(172 237)');
      g.querySelector('[data-id=c1]').setAttribute('transform','translate(-57 41)');
      g.querySelector('[data-id=c2]').remove();
      g.querySelector('[data-id=c3]').setAttribute('transform','translate(-155 -99) scale(.84)');
    });
    // Filter once on both plates together, with the original ink displacement.
    const ns='http://www.w3.org/2000/svg', group=document.createElementNS(ns,'g');
    group.setAttribute('filter','url(#print)');
    for(const g of [...sky.children]){g.removeAttribute('filter');group.append(g);}
    const defs=document.createElementNS(ns,'defs'),css=document.createElementNS(ns,'style');
    const filter=document.getElementById('print').cloneNode(true);
    filter.querySelector('feDisplacementMap').setAttribute('scale','1.55');
    defs.append(filter);
    css.textContent=`.fills .f-indigo{fill:${blue}}.fills .f-navy{fill:#172a5c}.fills .f-red{fill:${red}}.fills .f-ochre{fill:${gold}}.fills .f-cream{fill:${paper}}
      .fills .carve{stroke:${paper};stroke-width:1.5;stroke-linecap:round}.lines .k{stroke:${ink};stroke-width:2.6;stroke-linejoin:round;stroke-linecap:round}
      .lines .k.thin{stroke-width:1.5}.lines .ink{fill:${ink}}`;
    sky.append(defs,css,group);
    return loadImage('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(sky)),cleanups);
  }
  function qr(c, url) {
    // Retain only the public identifier, never the owner's secret or test parameters.
    const id = new URL(url, location.href).searchParams.get('s');
    if (!/^[a-z0-9]{1,10}$/i.test(id || '')) throw Error('Missing public sky ID');
    const link = new URL(document.documentElement.dataset.rehearsal === '1' ? 'test.html' : 'sky.html', location.href);
    link.searchParams.set('s', id);
    const code = window.qrcode(0, 'M');
    code.addData(link.href);
    code.make();
    const n = code.getModuleCount(), unit = Math.floor(369 / (n + 8)), d = Math.floor(n * unit / 2);
    c.fillStyle = paper;
    c.fillRect(76, 1459, 369, 369);
    c.fillStyle = ink;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (code.isDark(y, x)) c.fillRect(260 - d + unit*x, 1644 - d + unit*y, unit, unit);
    }
  }
  const COPY='二〇二七元旦来我的夜空放支烟花吧长按，把祝福藏进我亲手点燃，才读得到你的话北京时间零点揭晓三道选择题可匿名免打字跨年朋友眼中纪念愿明还能一起看共收到束内测邀请主人可以提前拆信仅供勿填写隐私';
  // Canvas text does not fetch fonts by itself, so ask for every character first.
  const lettering=data=>window.NYS_WORKSHOP?.printable(JSON.stringify([data.owner,data.results?.groups])+COPY);
  function invitation(owner,url,art,en){
    const canvas=document.createElement('canvas');
    canvas.width=1080;canvas.height=1920;
    const c=canvas.getContext('2d');
    c.drawImage(art,0,0);
    const paperColor=paper, vermilion=red;
    function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
    function line(str,x,y,size,max,color,font=family,align='left'){
      c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
      c.font='700 '+size+'px '+font;c.fillText(str,x,y,max);
    }
    // Replace only the variable portion of the printed nameplate.
    rect(117,238,74,139,vermilion);
    const name=Array.from((owner||'我').trim());
    if(!en&&name.length<=2){
      name.forEach((z,i)=>line(z,154,name.length===1?307:277+65*i,46,62,paperColor,heading,'center'));
    }else{
      rect(117,238,74,480,vermilion);
      const suffix=en?'': '的跨年夜空', latin=/^[\x20-\x7e]+$/.test(owner)||en;
      const step=Math.min(65,470/(latin?8:name.length+5));
      if(latin){
        c.save();c.translate(154,en?478:316);c.rotate(Math.PI/2);
        line(en?owner+"'s New Year Sky":owner,0,0,43,en?445:143,paperColor,heading,'center');c.restore();
      }
      const chars=Array.from(latin?suffix:owner+suffix);
      chars.forEach((ch,i)=>line(ch,154,latin?414+i*65:478+(i-(chars.length-1)/2)*step,Math.min(46,step*.9),62,paperColor,heading,'center'));
    }
    rect(76,1459,369,369,paperColor);
    qr(c,url);
    if(document.documentElement.dataset.rehearsal === '1'){
      c.fillStyle=red; c.fillRect(0,0,1080,64);
      c.fillStyle=paper; c.textAlign='center'; c.font='32px '+family;
      c.fillText('内测邀请 · 主人可以提前拆信',540,44);
    }
    if(!en){
      rect(288,70,502,102,paperColor);line('二〇二七 · 元旦',540,122,46,460,vermilion,heading,'center');
      rect(65,1140,950,265,paperColor);
      line('来我的夜空',540,1204,82,865,ink,heading,'center');
      line('放支烟花吧',540,1326,136,840,vermilion,heading,'center');
      rect(456,1467,556,376,paperColor);
      [['长按，把祝福藏进烟花',50],['我亲手点燃，才读得到你的话',38],['北京时间 · 元旦零点揭晓',42,vermilion],['三道选择题 · 可匿名 · 免打字',37],['newyearsky.com',35]]
        .forEach(([s,size,color],i)=>line(s,469,1514+i*76,size,521,color||ink));
    }
    if(en){
      rect(288,70,502,102,paperColor);line('JANUARY 1, 2027',540,122,42,460,vermilion,family,'center');
      rect(65,1140,950,265,paperColor);
      line('Light a firework',540,1212,86,865,ink,heading,'center');
      line('in my sky',540,1332,109,840,vermilion,heading,'center');
      rect(456,1467,556,318,paperColor);
      ['Scan to leave a wish','I’ll open it at midnight','Beijing time · January 1','Three picks · No typing'].forEach((s,i)=>line(s,469,1525+i*76,i?39:49,521,i===2?vermilion:ink));
    }
    if(document.documentElement.dataset.rehearsal === '1'){
      rect(456,1558,554,147,paperColor);
      line(en?'Host can open early':'主人可提前拆信',469,1597,38,510,ink);
      line(en?'Test only · No private info':'仅供内测，请勿填写隐私',469,1667,33,510,vermilion);
    }
    return canvas;
  }
  function paint({owner, url, results}, en, images, counts) {
    if(!results)return invitation(owner,url,images[0],en);
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1440;
    const c = canvas.getContext('2d');
    const txt = (zh, eng) => en ? eng : zh;
    function box(x,y,w,h,color,stroke=0) {
      c.fillStyle = color; c.fillRect(x,y,w,h);
      if (stroke) { c.lineWidth = stroke; c.strokeStyle = ink; c.strokeRect(x,y,w,h); }
    }
    function type(str,x,y,size,width,color,align='left') {
      c.textAlign = align; c.fillStyle = color;
      c.font = '700 ' + size + 'px ' + (size>=45?heading:family);
      const fit = Math.min(size, size * width / (c.measureText(str).width || 1));
      c.font = '700 ' + fit + 'px ' + (size>=45?heading:family);
      c.fillText(str,x,y,width);
    }
    function pic(i,x,y,w) {
      const img = images[i];
      c.drawImage(img,x,y,w,w * img.height / img.width);
    }
    let seed = 2342;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    box(0,0,1080,1440,paper);
    c.drawImage(images[0],32,32,1016,1048);
    // A single bloom. Keep the rest of the sky clear for the moon and inscription.
    const bloom=images[1],ratio=443/Math.max(bloom.width,bloom.height);
    c.drawImage(bloom,501-bloom.width*ratio/2,473-bloom.height*ratio/2,bloom.width*ratio,bloom.height*ratio);
    pic(2,723,682,283);
    c.save();c.translate(89,74);c.rotate(-.028);
    box(8,7,84,267,ink);box(0,0,84,267,red,5);
    box(10,13,64,2,paper);box(10,250,64,2,paper);
    if(en){
      c.translate(28,136);c.rotate(Math.PI/2);type(results?'KEEPSAKE':'INVITATION',0,28,32,213,paper,'center');
    }else [...(results?'跨年留念':'跨年之邀')].forEach((z,i)=>type(z,42,66+i*55,47,60,paper,'center'));
    c.restore();
    type(en?owner+"'s New Year Sky":owner+'的跨年夜空',551,157,78,682,paper,'center');
    if(results){
      const names=results.groups.slice(0,3).map(g=>g.name+(counts?' × '+g.n:''));
      type(names.length?txt('朋友眼中的我',"Through my friends’ eyes"):txt('我的跨年纪念','A midnight keepsake'),540,1178,43,920,red,'center');
      type(names.join('  ·  ')||txt('愿明年还能一起看烟花','Until the next New Year'),540,1280,68,950,ink,'center');
      type(counts?txt('共收到 '+results.count+' 束烟花',results.count+' fireworks'):txt('二〇二七 · 元旦','January 1, 2027'),540,1370,36,900,ink,'center');
    }
    // Small repeating paper tile in lieu of a full 1.55M-pixel canvas readback.
    const tile=document.createElement('canvas');tile.width=tile.height=197;
    const tc=tile.getContext('2d'),r=tc.createImageData(197,197);
    for(let j=0;j<r.data.length;j+=4){
      const v=random()<.012;
      r.data[j]=v?242:57;r.data[j+1]=v?230:42;r.data[j+2]=v?207:25;
      r.data[j+3]=v?Math.floor(140*random()):Math.floor(24*random());
    }
    tc.putImageData(r,0,0);c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,1080,1440);
    return canvas;

  }
  window.skyPrint = async function (data) {
    if(document.getElementById('sky-print')) return;
    const en=document.documentElement.lang.startsWith('en'), report=!!data.results;
    const txt=(zh,eng)=>en?eng:zh;
    const dlg=document.createElement('dialog');
    dlg.id='sky-print';
    dlg.style.cssText='max-width:none;max-height:none;width:100%;height:100%;box-sizing:border-box;position:fixed;inset:0;border:none;padding:12px;margin:auto;background:rgba(9,16,37,.9);color:'+paper+';font:700 15px/1.5 '+family+';text-align:center;overflow:auto;z-index:2147483647';
    const body=document.createElement('div');
    body.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:100%;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);box-sizing:border-box';
    const hint=document.createElement('div');
    hint.textContent=txt('年画套印中…','Printing…');
    hint.setAttribute('aria-live','polite');
    let img=new Image();
    img.style.cssText='height:auto;width:min(100%,53vh,460px);user-select:auto;-webkit-user-select:auto;-webkit-touch-callout:default;pointer-events:auto';
    if(!report)img.style.width='min(100%,45vh,420px)';
    img.alt=report?txt('跨年纪念','Keepsake'):txt('跨年邀请','Invitation');
    dlg.setAttribute('aria-label',img.alt);
    const row=document.createElement('div');
    row.style.cssText='display:flex;gap:12px';
    const mobile=/Android|iPhone|iPad|iPod|Mobile|MicroMessenger|XiaoHongShu|RedNote/i.test(navigator.userAgent)
      || (navigator.maxTouchPoints>1 && /Macintosh/.test(navigator.userAgent));
    const close=document.createElement('button'), save=document.createElement(mobile?'button':'a');
    const filename=report?'sky-2027.png':'invite-2027.png';
    const hold=txt('长按上方图片，选择「保存图片」','Touch and hold the image to save it.');
    const style='font:inherit;min-height:44px;box-sizing:border-box;border:2px solid #1d1a17;box-shadow:3px 3px #1d1a17;padding:9px 26px;text-decoration:none;cursor:pointer;';
    close.style.cssText=style+'background:'+paper+';color:'+ink;
    save.style.cssText=style+'background:'+red+';color:'+paper;
    close.textContent=txt('返回','Back');
    save.textContent=mobile?txt('分享图片','Share image'):txt('下载图片','Download');
    if(!mobile)save.download=filename;
    const log=(event)=>window.NYS_TRACK?.capture((report?'finale_poster_':'invite_poster_')+event);
    let shareFile;
    save.onclick=mobile?async()=>{
      const file=shareFile;
      if(!file||save.disabled)return;
      save.disabled=true;
      try{
        await navigator.share({files:[file]});
        log('image_shared');
      }catch(e){
        if(file===shareFile && e.name!=='AbortError'){
          hint.textContent=hold;
          save.hidden=true;
        }
      }finally{save.disabled=false}
    }:()=>log('download_click');
    const retry=document.createElement('button');
    retry.style.cssText=save.style.cssText;
    retry.textContent=txt('重新生成','Retry');
    retry.hidden=save.hidden=true;
    let active,images,blobURL,viewed=false;
    function discardPreview(){
      img.remove();
      save.hidden=true;
      shareFile=null;
      save.removeAttribute('href');
      if(blobURL)URL.revokeObjectURL(blobURL);
      blobURL=null;
    }
    function cleanup(){
      active?.cancel();
      discardPreview();
      dlg.remove();
    }
    close.onclick=()=>{
      if(dlg.open && dlg.close)dlg.close();
      cleanup();
    };
    dlg.onclose=cleanup;
    row.append(close,retry,save); body.append(hint,row); dlg.append(body); document.body.append(dlg);
    if(dlg.showModal) dlg.showModal(); else dlg.style.display='block';
    const showTraits=document.createElement('input'),toggle=document.createElement('input');
    if(report){
      showTraits.checked=data.results.groups.reduce((n,g)=>n+g.n,0)>=3;
      const option=(input,caption)=>{
        const label=document.createElement('label');
        input.type='checkbox';
        input.style.cssText='accent-color:#d8402b;width:18px;height:18px;vertical-align:middle';
        input.onchange=update;
        label.append(input,caption);
        body.insertBefore(label,row);
      };
      option(toggle,txt(' 在图上显示数量',' Show counts'));
      if(data.results.groups.length)option(showTraits,txt(' 显示印象词（最多三个）',' Include up to three traits'));
    }

    // One deadline covers assets, fonts, PNG encoding and decoding the preview.
    // Cache only completed assets within this dialog, never a stalled promise.
    async function update(){
      active?.cancel();
      discardPreview();
      retry.hidden=true;
      hint.hidden=false;
      hint.textContent=txt('年画套印中…','Printing…');
      const cleanups=[];
      let cancel;
      const stopped=new Promise((_,reject)=>{cancel=()=>reject(Error('Cancelled'));});
      const task=active={cancel};
      const timer=setTimeout(cancel,8000);
      const current=()=>active===task && dlg.isConnected && (!dlg.showModal||dlg.open);
      try {
        const motif=data.results?.blooms?.[0]||'yuan';
        const suffix=retryId?'?retry='+retryId:'';
        const assets=images || (report
          ? [woodblock(cleanups),loadImage(`fw/${motif}.png`+suffix,cleanups),loadImage('nian.webp'+suffix,cleanups)]
          : [loadImage('invite.webp'+suffix,cleanups),loadQR(cleanups,suffix)]);
        const [loaded]=await Promise.race([Promise.all([Promise.all(assets),document.fonts?.ready,lettering(data)]),stopped]);
        if(!current())return;
        images=loaded;
        const output=report&&!showTraits.checked?{...data,results:{...data.results,groups:[]}}:data;
        const canvas=paint(output,en,images,toggle.checked);
        const blob=await Promise.race([new Promise(resolve=>canvas.toBlob(resolve,'image/png')),stopped]);
        if(!current())return;
        if(!blob)throw Error('PNG');
        // A data-backed IMG survives long-press menus in webviews that
        // cannot resolve a blob URL outside the page. Keep the PNG local.
        let previewURL;
        if(mobile){
          const encoded=new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result);
            reader.onerror=()=>reject(Error('PNG preview'));
            cleanups.push(()=>{reader.onload=reader.onerror=null;if(reader.readyState===1)reader.abort()});
            reader.readAsDataURL(blob);
          });
          previewURL=await Promise.race([encoded,stopped]);
          if(!current())return;
        }else previewURL=blobURL=URL.createObjectURL(blob);
        const preview=await Promise.race([loadImage(previewURL,cleanups),stopped]);
        if(!current())return;
        preview.style.cssText=img.style.cssText;
        preview.alt=img.alt;
        img=preview;
        body.prepend(img);
        if(mobile){
          hint.textContent=hold;
          if(navigator.share && navigator.canShare){
            try{
              const file=new File([blob],filename,{type:'image/png'});
              if(navigator.canShare({files:[file]})){
                shareFile=file;
                save.hidden=false;
              }
            }catch{} // The image itself remains available.
          }
        }else{
          save.href=blobURL;
          save.hidden=false;
          hint.hidden=true;
        }
        if(!viewed){viewed=true;log('view');}
      } catch {
        if(!current())return;
        discardPreview();
        images=null;
        retryId++;
        retry.hidden=false;
        hint.textContent=txt('年画生成失败，请重新生成','Could not print. Please retry.');
      } finally {
        clearTimeout(timer);
        for(const dispose of cleanups)dispose();
        if(active===task)active=null;
      }
    }
    retry.onclick=update;
    return update();
  };
})();
