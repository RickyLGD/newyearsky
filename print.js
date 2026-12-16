// Woodblock keepsakes. No external QR service, no message or guest name in the output.
(() => {
  'use strict';
  const ink = '#1d1a17', paper = '#f2e6cf', red = '#d8402b', gold = '#e8a93a', blue = '#243b78';
  const family = 'SkySong,"Songti SC","Noto Serif CJK SC",serif';
  const art = ['fw/liu', 'fw/mei', 'fw/xingguang', 'nian', 'tubes/mei', 'tubes/jing', 'tubes/yun'];
  async function asset(path) {
    const img = new Image();
    img.src = path + '.png';
    await img.decode();
    return img;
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
      c.font = '700 ' + size + 'px ' + family;
      const fit = Math.min(size, size * width / (c.measureText(str).width || 1));
      c.font = '700 ' + fit + 'px ' + family;
      c.fillText(str,x,y,width);
    }
    function pic(i,x,y,w) {
      const img = images[i];
      c.drawImage(img,x,y,w,w * img.height / img.width);
    }
    let seed = 2342;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    box(0,0,1080,1440,paper);
    box(32,32,1016,1376,paper,7);
    box(33,33,1014,1048,blue,6);
    for (let i=0; i<125; i++) {
      const x=55+970*random(), y=58+900*random(), r=2+random()*8;
      if (y<320 && (x<830 || y>150)) continue;
      c.fillStyle=i%3?paper:gold;
      c.beginPath();
      for (let j=0;j<8;j++) {
        const a=j*Math.PI/4, radius=j%2?r*.25:r;
        c.lineTo(x+Math.cos(a)*radius,y+Math.sin(a)*radius*1.45);
      }
      c.fill();
    }
    box(79,78,318,68,red,5);
    type(results?txt('跨 年 纪 念','KEEPSAKE'):txt('跨 年 邀 请','INVITATION'),238,128,42,268,paper,'center');
    type('2027   /   01   /   01',435,129,41,375,gold);
    type(en ? owner+"'s New Year Sky" : owner+'的跨年夜空',75,273,98,920,paper);
    if(results?.blooms?.length){
      pic(0,225,308,580);
      if(results.blooms.length>1)pic(1,74,548,293);
      if(results.blooms.length>2)pic(2,773,357,223);
    }else{pic(0,65,350,510); pic(2,672,302,295); pic(1,427,609,236);}
    // A lit skyline behind the stage
    for(let x=37; x<1040;) {
      const h=95+random()*168,w=Math.min(64+random()*86,1044-x);
      box(x,1040-h,w,h,'#172a5c',4);
      for(let j=x+17;j<x+w-19;j+=24) for(let k=1065-h;k<1020;k+=32)
        if(random()>.4) box(j,k,11,16,random()>.35?gold:paper);
      x+=w;
    }
    pic(3,616,610,390);
    pic(4,112,785,99); pic(5,235,734,122); pic(6,382,806,89);
    box(35,1008,1010,28,gold,5); box(35,1036,1010,46,red,5);
    if (results) {
      const names = results.groups.slice(0,3).map(g=>g.name+(counts?' × '+g.n:''));
      type(names.length?txt('朋友眼中的我', "Through my friends' eyes"):txt('我的跨年纪念','A midnight keepsake'),80,1178,49,930,red);
      type(names.join('  ·  ') || txt('每一束烟花都值得珍藏','A sky full of good wishes'),80,1283,76,920,ink);
      type(counts ? txt('共收到 '+results.count+' 束烟花',results.count+' fireworks') : txt('愿我们明年也在彼此的生活里',"Here's to another year together"),80,1360,36,900,blue);
    } else {
      type(txt('你眼里的我，', 'How do you see me?'),75,1184,59,638,ink);
      type(txt('是哪种朋友？','Three picks, one firework.'),75,1274,72,635,red);
      type(mock ? txt('演示版 · 仅供预览','Demo · Preview only') : txt('长按识别  ·  北京时间零点启封','Scan to send · Midnight in Beijing'),76,1360,36,647,blue);
    }
    // Print texture. Draw the code last so the grain cannot touch it.
    const raster=c.getImageData(0,0,1080,1440), pixels=raster.data;
    for(let i=0;i<pixels.length;i+=4) {
      const v=(random()-.5)*17;
      pixels[i]+=v; pixels[i+1]+=v; pixels[i+2]+=v;
    }
    c.putImageData(raster,0,0);
    if (!results && !mock) qr(c,url);
    if (!results && mock) {
      pic(3,775,1130,209);
      type(txt('仅演示','DEMO'),883,1387,31,180,red,'center');
    }
    return canvas.toDataURL('image/png');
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
    dlg.onclose=()=>dlg.remove();
    row.append(close); body.append(hint,row); dlg.append(body); document.body.append(dlg);
    if(dlg.showModal) dlg.showModal(); else dlg.style.display='block';
    try {
      const [images]=await Promise.all([Promise.all(art.map((path,i)=>asset(i<3 && data.results?.blooms?.[i]?'fw/'+data.results.blooms[i]:path))), document.fonts?.ready]);
      if(!dlg.isConnected) return;
      const showTraits=document.createElement('input');
      showTraits.type='checkbox';
      showTraits.checked=report && data.results.groups.reduce((n,g)=>n+g.n,0)>=3;
      const toggle=document.createElement('input');
      toggle.type='checkbox';
      toggle.style.cssText='accent-color:#d8402b;width:18px;height:18px;vertical-align:middle';
      const update=()=>{
        const output=report&&!showTraits.checked?{...data,results:{...data.results,groups:[]}}:data;
        img.src=save.href=paint(output,en,images,toggle.checked);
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
      hint.textContent=txt('长按图片保存到相册','Press and hold the image to save');
      log('view');
    } catch {
      hint.textContent=txt('年画生成失败，请返回重试','Could not print. Go back and retry.');
    }
  };
})();
