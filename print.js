// Woodblock keepsakes. No external QR service, no message or guest name in the output.
(() => {
  'use strict';
  const ink = '#1d1a17', paper = '#f2e6cf', red = '#d8402b', gold = '#e8a93a', blue = '#243b78';
  const family=getComputedStyle(document.documentElement).getPropertyValue('--song').trim()||'serif';
  const heading=getComputedStyle(document.documentElement).getPropertyValue('--han').trim()||family;
  // Same type stacks, ink plates, mountains, windows and lanterns as the live scene.
  let plate,qrLoader;
  function loadImage(src){
    const img=new Image();img.decoding='async';img.src=src;
    return img.decode().then(()=>img);
  }
  function loadQR(){
    if(window.qrcode)return;
    if(!qrLoader)qrLoader=new Promise((ok,fail)=>{
      const script=document.createElement('script');
      script.onload=ok;script.onerror=()=>{qrLoader=null;fail(Error('QR'));};
      script.src='qr.js';document.head.append(script);
    });
    return qrLoader;
  }
  function woodblock(){
    if(plate)return plate;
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
    plate=loadImage('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(sky))).catch(e=>{plate=null;throw e;});
    return plate;
  }
  function qr(c, url) {
    // Retain only the public identifier, never the owner's secret or test parameters.
    const id = new URL(url, location.href).searchParams.get('s');
    if (!/^[a-z0-9]{1,10}$/i.test(id || '')) throw Error('Missing public sky ID');
    const link = new URL('sky.html', location.href);
    link.searchParams.set('s', id);
    const code = window.qrcode(0, 'M');
    code.addData(link.href);
    code.make();
    const n = code.getModuleCount(), unit = Math.floor(272 / (n + 8)), d = Math.floor(n * unit / 2);
    c.fillStyle = '#fff';
    c.fillRect(744, 1116, 272, 272);
    c.fillStyle = ink;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (code.isDark(y, x)) c.fillRect(880 - d + unit*x, 1252 - d + unit*y, unit, unit);
    }
  }
  function paint({owner, url, results}, en, images, counts) {
    const mock = window.NYS_CONFIG?.mock;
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
    }else{
      type(txt('给我留一束烟花吧','Leave me a firework'),73,1202,66,640,ink);
      type(txt('选三次，零点一起看。','Three picks. Open at midnight.'),77,1293,43,635,ink);
      type(mock?txt('二〇二七 · 元旦','January 1, 2027'):txt('长按识别二维码 · 北京时间','Scan to join · Beijing time'),78,1370,33,630,red);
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
    if(!results&&!mock)qr(c,url);
    if(!results&&mock){
      c.save();c.translate(883,1250);c.rotate(.045);
      box(-95,-95,190,190,red);c.strokeStyle=paper;c.lineWidth=4;c.strokeRect(-85,-85,170,170);
      const stamps=en?['D','E','M','O']:['仅','供','预','览'];
      stamps.forEach((z,i)=>type(z,-37+i%2*74,-12+Math.floor(i/2)*74,64,66,paper,'center'));
      c.restore();
    }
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
    const img=new Image();
    img.style.cssText='height:auto;width:min(100%,53vh,460px);user-select:auto;-webkit-user-select:auto;-webkit-touch-callout:default;pointer-events:auto';
    img.alt=report?txt('跨年纪念','Keepsake'):txt('跨年邀请','Invitation');
    dlg.setAttribute('aria-label',img.alt);
    const row=document.createElement('div');
    row.style.cssText='display:flex;gap:12px';
    const close=document.createElement('button'), save=document.createElement('a');
    const style='font:inherit;min-height:44px;box-sizing:border-box;border:2px solid #1d1a17;box-shadow:3px 3px #1d1a17;padding:9px 26px;text-decoration:none;cursor:pointer;';
    close.style.cssText=style+'background:'+paper+';color:'+ink;
    save.style.cssText=style+'background:'+red+';color:'+paper;
    close.textContent=txt('返回','Back');
    save.textContent=txt('下载图片','Download');
    save.download=report?'sky-2027.png':'invite-2027.png';
    const log=(event)=>window.NYS_TRACK?.capture((report?'finale_poster_':'invite_poster_')+event);
    save.onclick=()=>log('download_click');
    close.onclick=()=>dlg.close?dlg.close():dlg.remove();
    let blobURL,revision=0;
    dlg.onclose=()=>{if(blobURL)URL.revokeObjectURL(blobURL);dlg.remove();};
    row.append(close); body.append(hint,row); dlg.append(body); document.body.append(dlg);
    if(dlg.showModal) dlg.showModal(); else dlg.style.display='block';
    try {
      const motif=data.results?.blooms?.[0]||'yuan';
      const images=await Promise.all([woodblock(),loadImage(`fw/${motif}.png`),loadImage('nian.webp'),!report&&!window.NYS_CONFIG?.mock?loadQR():null]);
      if(!dlg.isConnected) return;
      const showTraits=document.createElement('input');
      showTraits.type='checkbox';
      showTraits.checked=report && data.results.groups.reduce((n,g)=>n+g.n,0)>=3;
      const toggle=document.createElement('input');
      toggle.type='checkbox';
      toggle.style.cssText='accent-color:#d8402b;width:18px;height:18px;vertical-align:middle';
      const update=()=>{
        const output=report&&!showTraits.checked?{...data,results:{...data.results,groups:[]}}:data;
        const id=++revision;
        save.hidden=true;
        paint(output,en,images,toggle.checked).toBlob(blob=>{
          if(id!==revision||!dlg.isConnected)return;
          if(!blob){hint.textContent=txt('请返回重试','Please retry');return;}
          if(blobURL)URL.revokeObjectURL(blobURL);
          img.src=save.href=blobURL=URL.createObjectURL(blob);
          save.hidden=false;hint.textContent=txt('长按图片保存到相册','Press and hold the image to save');
        },'image/png');
      };
      update(); body.prepend(img);
      if(report) {
        const label=document.createElement('label');
        label.append(toggle,txt(' 在图上显示数量',' Show counts'));
        body.insertBefore(label,row);
        toggle.onchange=update;
        if(data.results.groups.length){
          const traits=document.createElement('label');
          showTraits.style.cssText=toggle.style.cssText;
          traits.append(showTraits,txt(' 显示印象词（最多三个）',' Include up to three traits'));
          body.insertBefore(traits,row);
          showTraits.onchange=update;
        }
      }
      row.append(save);
      log('view');
    } catch {
      hint.textContent=txt('年画生成失败，请返回重试','Could not print. Go back and retry.');
    }
  };
})();
