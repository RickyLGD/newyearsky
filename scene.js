const INK = '#1d1a17', PAPER = '#f2e6cf', OCHRE = '#e8a93a';
const dbl = (s) => `<g class="fills" fill="none" stroke="none" transform="translate(1.3 1.1)">${s}</g><g class="lines" fill="none">${s}</g>`;
const rnd = (() => { let s = 11; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();

// ---------- 版画场景 ----------
let S = `<rect class="f-indigo" x="-60" y="-700" width="486" height="1470"/>`;
{ let q = 77; const r2 = () => ((q = (q * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 70; i++) { const x = r2() * 366, y = -460 + r2() * 452, l = 3 + r2() * 10; S += `<path class="carve" d="M${x.toFixed(1)} ${y.toFixed(1)} l${l.toFixed(1)} ${(-l * 0.18).toFixed(1)}" opacity="${(0.18 + r2() * 0.4).toFixed(2)}"/>`; }
  for (let i = 0; i < 12; i++) { const x = 20 + r2() * 326, y = -440 + r2() * 430, r = 2.5 + r2() * 2.5, k = r * 0.3; S += `<path class="f-cream" d="M${x} ${y - r} L${x + k} ${y - k} L${x + r} ${y} L${x + k} ${y + k} L${x} ${y + r} L${x - k} ${y + k} L${x - r} ${y} L${x - k} ${y - k} Z"/>`; } }
for (let i = 0; i < 110; i++) { const x = rnd() * 366, y = rnd() * 610, l = 3 + rnd() * 10; S += `<path class="carve" d="M${x.toFixed(1)} ${y.toFixed(1)} l${l.toFixed(1)} ${(-l * 0.18).toFixed(1)}" opacity="${(0.18 + rnd() * 0.4).toFixed(2)}"/>`; }
for (let i = 0; i < 18; i++) { const x = 20 + rnd() * 326, y = 20 + rnd() * 500, r = 2.5 + rnd() * 2.5, q = r * 0.3; S += `<path class="f-cream" d="M${x} ${y - r} L${x + q} ${y - q} L${x + r} ${y} L${x + q} ${y + q} L${x} ${y + r} L${x - q} ${y + q} L${x - r} ${y} L${x - q} ${y - q} Z"/>`; }
// 月亮和祥云（排布不动；云可以点）
S += `<g class="deco" transform="translate(0 50)">`;
const cloud = (x, y, s, id) => `<g class="tap" data-tap="cloud" data-id="${id}"><g transform="translate(${x} ${y}) scale(${s})"><path class="f-cream k" d="M0 0 c-13 0 -15 -17 -2 -19 c0 -15 21 -19 27 -6 c9 -11 28 -4 25 9 c13 0 15 16 0 16 Z"/><path class="k thin" d="M12 -8 c5 -7 14 -1 9 5 M30 -6 c5 -5 11 0 7 4"/><rect x="-18" y="-34" width="88" height="54" fill="transparent" class="hit"/></g></g>`;
S += cloud(176, 172, 0.7, 'c1') + cloud(292, 262, 0.95, 'c2') + cloud(8, 396, 1.15, 'c3') + '</g>';
// 远处的屋脊
S += `<path class="f-navy" d="M-8 600 V540 H26 L44 518 H98 L116 540 H150 V506 L172 484 L194 506 V540 H228 L248 516 H312 L330 540 H374 V600 Z"/>`;
// 屋内常亮的窗光
[[58, 528], [72, 528], [166, 512], [262, 526], [278, 526], [294, 526]].forEach(([x, y]) => (S += `<rect class="f-ochre win" x="${x}" y="${y}" width="7" height="8" pointer-events="none"/>`));
// 灯笼串
S += `<path class="k thin" d="M-8 548 Q92 596 183 566 Q282 534 374 572"/>`;
// 每盏灯笼挂在绳上的那一点转（view-box 坐标），平时灯光一明一暗；点一下晃起来，左右两盏跟着轻轻晃
[[34, 566], [92, 580], [150, 576], [216, 558], [276, 552], [336, 560]].forEach(([x, y], i) => (S += `<g class="tap lamp" data-tap="lamp" data-id="l${i}" data-n="${i}" style="transform-origin:${x}px ${y - 1}px"><circle class="lamp-ring" cx="${x}" cy="${y + 9}" r="10"/><ellipse class="${i % 2 ? 'f-ochre' : 'f-red'} k" cx="${x}" cy="${y + 9}" rx="7.5" ry="8.5"/><ellipse class="lamp-glow" cx="${x}" cy="${y + 10}" rx="3" ry="4.6" style="--gd:${(1.3 + (i * 0.53) % 1.1).toFixed(2)}s;--gl:${(-i * 0.37).toFixed(2)}s"/><path class="k thin" d="M${x - 4} ${y + 1} h8 M${x - 4} ${y + 17} h8 M${x} ${y + 18} v6"/><rect x="${x - 14}" y="${y - 6}" width="28" height="36" fill="transparent" class="hit"/></g>`));
// 屋顶：瓦是刻出来的白线
S += `<path class="f-navy k" d="M-8 632 H374 V764 H-8 Z"/>`;
for (let r = 0; r < 7; r++) for (let x = -10 + (r % 2) * 11; x < 370; x += 22) S += `<path class="carve" d="M${x} ${650 + r * 16} q11 12 22 0"/>`;
S += `<path class="f-red k" d="M-8 632 H374 V644 H-8 Z"/><path class="f-ochre k" d="M-8 618 H374 V632 H-8 Z"/>`;
for (let x = 8; x < 366; x += 24) S += `<circle class="ink" cx="${x}" cy="638" r="1.8"/>`;
// 发射台：屋脊上一张小红案
S += `<path class="f-red k" d="M155 618 v-6 h56 v6 Z"/><path class="f-ochre k thin" d="M163 612 v-4 h40 v4 Z"/>`;

document.getElementById('frame').innerHTML = `<svg class="scene" viewBox="0 0 366 652" preserveAspectRatio="xMidYMax slice">${dbl(S)}</svg>`;
// Only the colour plate carries moonlight. Keep the gradients inside the
// cloned scene so keepsake exports render the same crescent without CSS filters.
document.querySelector('#frame .fills .deco').insertAdjacentHTML('afterbegin', `
  <g class="moon" pointer-events="none">
    <defs>
      <radialGradient id="moon-halo">
        <stop stop-color="#fff1af" stop-opacity=".44"/>
        <stop offset=".4" stop-color="#ffdb8b" stop-opacity=".22"/>
        <stop offset=".72" stop-color="#ffdfad" stop-opacity=".065"/>
        <stop offset="1" stop-color="#ffeab5" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="moon-gold" x2="0" y2="1">
        <stop stop-color="#fffceb" stop-opacity=".98"/>
        <stop offset="1" stop-color="#ffda89" stop-opacity=".86"/>
      </linearGradient>
    </defs>
    <circle cx="130" cy="122" r="77" fill="url(#moon-halo)"/>
    <path d="M126 93.28 A29 29 0 1 0 158.72 126 A25 25 0 0 1 126 93.28Z"
      fill="url(#moon-gold)" stroke="#fff5cf" stroke-opacity=".65" stroke-width=".8"/>
  </g>`);
document.getElementById('sprites').innerHTML = `<svg class="scene" viewBox="0 0 366 652" preserveAspectRatio="xMidYMax slice"><g id="tubes"></g><g transform="translate(303 625)"><g class="nian" data-pose="idle" role="button" tabindex="0" aria-label="年兽 Nian"><g class="n-bob"><image href="nian.webp" x="-56" y="-118" width="112" height="117.5"/><g class="p-ears"><path d="M-46 -112 l-7 -11 M-58 -98 l-12 -5 M46 -112 l7 -11 M58 -98 l12 -5" fill="none" stroke="#e8a93a" stroke-width="4" stroke-linecap="round"/></g></g></g></g></svg>`;

SkyMotion.attach(document.getElementById('frame')); // 孔明灯、流星、闪烁的星：见 motion.js

// ---------- 夜空里的小互动：点云、灯笼（月亮不动） ----------
// 每样东西在“套印”的两层（色块层 + 墨线层）里各有一份，用 data-id 找到两份一起动
(() => {
  const frame = document.getElementById('frame'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Static plates stay in the frame for print.js. Animate one unfiltered
  // group per lamp, with a stationary hit area independent of its swing.
  const svg = name => document.createElementNS('http://www.w3.org/2000/svg',name);
  const lights=svg('g'), lamps=[];
  const lines=frame.querySelectorAll('.lines .lamp');
  let lastFeedback=-Infinity;
  frame.querySelectorAll('.fills .lamp').forEach((source,n)=>{
    const lamp=source.cloneNode(false);
    lamp.removeAttribute('data-tap');
    const fill=svg('g'), ink=svg('g');
    fill.setAttribute('class','fills');
    fill.setAttribute('transform','translate(1.3 1.1)');
    fill.setAttribute('fill','none');
    ink.setAttribute('class','lines');
    ink.setAttribute('fill','none');
    const hit=source.querySelector('.hit').cloneNode();
    hit.setAttribute('class','lamp-target');
    hit.setAttribute('data-tap','lamp');
    hit.setAttribute('data-n',n);
    hit.setAttribute('pointer-events','all');
    hit.style.cssText='touch-action:manipulation;cursor:pointer';
    for(const part of source.children)if(!part.classList.contains('hit'))fill.append(part.cloneNode(true));
    for(const part of lines[n].querySelectorAll('.k'))ink.append(part.cloneNode(true));
    lamp.append(fill,ink);
    lights.append(lamp,hit);
    lamps.push(lamp);
    lamp.addEventListener('animationend',e=>{
      if(e.target!==lamp)return;
      if(e.animationName==='lampSwing')lamp.classList.remove('swing');
      if(e.animationName==='lampSwingS')lamp.classList.remove('swing-s');
    });
  });
  document.querySelector('#sprites svg').prepend(lights);
  const cardOpen=()=>!document.getElementById('cardWrap')?.hidden;
  const echoes=new Map();
  lights.addEventListener('click',e=>{
    const hit=e.target.closest('.lamp-target');
    if(!hit)return;
    e.stopPropagation();
    if(cardOpen())return;
    const n=+hit.dataset.n, lamp=lamps[n], now=performance.now();
    if(now-lastFeedback>=150){
      lastFeedback=now;
      window.Sky.cue('lamp',n);
      Sky.buzz(8);
    }
    if(still || lamp.classList.contains('swing'))return;
    clearTimeout(echoes.get(n));echoes.delete(n);
    lamp.classList.remove('swing-s');
    lamp.classList.add('swing');
    // At most one pending ripple for each neighbour, never interrupt a tap.
    for(const m of [n-1,n+1]){
      const neighbour=lamps[m];
      if(!neighbour || echoes.has(m) || neighbour.matches('.swing,.swing-s'))continue;
      echoes.set(m,setTimeout(()=>{
        echoes.delete(m);
        if(!document.hidden && !neighbour.matches('.swing,.swing-s'))neighbour.classList.add('swing-s');
      },m<n?120:150));
    }
  });
  frame.addEventListener('click',e=>{
    const cloud=e.target.closest('[data-tap="cloud"]');
    if(!cloud || cardOpen() || cloud.classList.contains('boing'))return;
    window.Sky.cue('cloud');Sky.buzz(10);
    if(still)return;
    for(const part of frame.querySelectorAll('[data-id="'+cloud.dataset.id+'"]')){
      part.classList.add('boing');
      part.addEventListener('animationend',()=>part.classList.remove('boing'),{once:true});
    }
  });
})();

function fitScene() {
  const fr = document.getElementById('frame').getBoundingClientRect(); if (!fr.width) return;
  const mode = fr.height / fr.width > 652 / 366 ? 'xMidYMax meet' : 'xMidYMax slice';
  document.querySelectorAll('.scene').forEach(v=>{if(v.getAttribute('preserveAspectRatio')!==mode)v.setAttribute('preserveAspectRatio',mode)});
  document.getElementById('stage').style.setProperty('--k', (fr.width / 366).toFixed(3));
}
fitScene(); addEventListener('resize', fitScene);
// 键盘弹起：算出键盘挡住了多高（--kb），面板整体往上让这么多，输入框和按钮不被盖住
function fitKeyboard() {
  const vv = window.visualViewport; if (!vv) return;
  const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  document.getElementById('stage').style.setProperty('--kb', (kb > 80 ? kb : 0) + 'px');
}
if (window.visualViewport) { visualViewport.addEventListener('resize', () => { fitScene(); fitKeyboard(); }); visualViewport.addEventListener('scroll', fitKeyboard); }
// 输入框获得焦点后，只滚面板自己，把输入框滚到贴底按钮上方（scrollIntoView 会把整个舞台也滚走，面板上升时页面就“跳”一下）
function keepInView(el) {
  const sh = el && el.closest && el.closest('.sheet'); if (!sh) return;
  const r = el.getBoundingClientRect(), b = sh.getBoundingClientRect(), last = sh.lastElementChild;
  const foot = last && last.classList.contains('fuse') ? b.bottom - last.getBoundingClientRect().top + 10 : 8; // 贴底按钮占掉的高度
  if (r.bottom > b.bottom - foot) sh.scrollTop += r.bottom - (b.bottom - foot);
  else if (r.top < b.top + 8) sh.scrollTop -= b.top + 8 - r.top;
}
const typing = () => { const a = document.activeElement; return a && /TEXTAREA|INPUT/.test(a.tagName) && !a.readOnly ? a : null; };
document.addEventListener('focusin', (e) => {
  if (!/TEXTAREA|INPUT/.test(e.target.tagName) || e.target.readOnly) return;
  setTimeout(() => { fitKeyboard(); setTimeout(() => keepInView(e.target), 220); }, 320);
});
// 键盘升到一半、或者换了输入法（高度变了）：面板让开以后再把正在写的框摆回贴底按钮上方
if (window.visualViewport) visualViewport.addEventListener('resize', () => { clearTimeout(keepInView.t); keepInView.t = setTimeout(() => keepInView(typing()), 260); });
// 舞台本身永远不该被滚动（overflow:hidden 也挡不住浏览器为了聚焦而做的程序滚动）
const stageEl = document.getElementById('stage');
stageEl.addEventListener('scroll', () => { if (stageEl.scrollTop || stageEl.scrollLeft) { stageEl.scrollTop = 0; stageEl.scrollLeft = 0; } }, { passive: true });
// iOS 微信里收起键盘后页面常常卡在半截，顺手拉回顶上
document.addEventListener('focusout', e => {if(e.target.matches('textarea,input'))setTimeout(() => { if (!document.activeElement || !/TEXTAREA|INPUT/.test(document.activeElement.tagName)) { window.scrollTo(0, 0); fitKeyboard(); } }, 60);});

// ---------- 烟花画法：像盖上去的木版菊花 ----------
const FW = {}, FW_ORIGIN = { yuan: [0.5, 0.5], liu: [0.5, 0.3], mei: [0.5, 0.5], huan: [0.5, 0.5], xingguang: [0.5, 0.5], caihong: [0.5, 0.18] }, FW_ORDER = ['yuan', 'mei', 'xingguang', 'liu', 'caihong', 'huan'];
Object.keys(FW_ORIGIN).forEach((k) => { FW[k] = new Image(); });
// Only the selected tube needs a full-resolution print. Keep quiz previews separate.
function warmBloom(it,i){
  if(!it)return;
  const k=it.bloom || (FW_BY_SHAPE[it.shape] ? FW_BY_SHAPE[it.shape][i%2] : FW_ORDER[i%FW_ORDER.length]);
  const img=FW[k];
  if(!img || (img.src && (!img.complete || img.naturalWidth)))return;
  img.src=`fw/${k}.png`;img.decode?.().catch(()=>{});
}
const CHARS = ['元', '旦', '吉', '祥', '如', '意', '福', '喜'];
function petal(ctx, th, r0, r1, w) { const c = Math.cos(th), s = Math.sin(th), m = (r0 + r1) / 2; ctx.moveTo(c * r0, s * r0); ctx.quadraticCurveTo(c * m + s * w, s * m - c * w, c * r1, s * r1); ctx.quadraticCurveTo(c * m - s * w, s * m + c * w, c * r0, s * r0); }
const star4 = (ctx, x, y, r, rot = 0) => { for (let k = 0; k < 8; k++) { const th = rot - Math.PI / 2 + k * Math.PI / 4, rr = k % 2 ? r * 0.3 : r; k ? ctx.lineTo(x + Math.cos(th) * rr, y + Math.sin(th) * rr) : ctx.moveTo(x + Math.cos(th) * rr, y + Math.sin(th) * rr); } ctx.closePath(); };
const set = (el, html) => { const e = document.getElementById(el); if (e.dataset.v !== html) { e.dataset.v = html; e.innerHTML = html; } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const TUBE_KIND = ['jing', 'mei', 'yun', 'zhu', 'lian'];
// 筒图（去掉了星星）：每张的原图宽高和引信根的 x，单位是原图像素。引信在原图坐标里画，再整体缩放到筒的坐标
const TUBE_GEO = { jing: [126, 261, 63], lian: [124, 260, 62], mei: [125, 262, 62], yun: [123, 260, 61], zhu: [125, 260, 62] };
const FUSE_D = (cx) => `M${cx} 64 C${cx - 3} 46 ${cx + 9} 36 ${cx + 5} 16`; // 和 tubes/*.png 里烤进去的那根线同一条曲线
// 火头（筒的坐标，1 单位约等于屏幕上 1.4 像素）：芯 + 两组轮流闪的火星 + 往外甩、往下落的小火星
const SPARK = (() => {
  const ray = (a, r0, r1, c, cls) => `<path class="${cls}" d="M${(Math.cos(a) * r0).toFixed(2)} ${(Math.sin(a) * r0).toFixed(2)} L${(Math.cos(a) * r1).toFixed(2)} ${(Math.sin(a) * r1).toFixed(2)}" stroke="${c}"/>`;
  let h = '';
  // 角度和长短都故意不齐，像手刻的火星，不像齿轮
  const JA = [0, .32, -.18, .45, -.36, .12], LA = [5.4, 3.7, 4.8, 3.4, 5.1, 4], JB = [.22, -.3, .4, -.12, .3, -.42], LB = [3.8, 4.9, 3.5, 4.5, 3.7, 5.2];
  for (let k = 0; k < 6; k++) h += ray(-Math.PI / 2 + k * Math.PI / 3 + JA[k], 2.3, LA[k], k % 2 ? '#d8402b' : '#e8a93a', 'sp-a');
  for (let k = 0; k < 6; k++) h += ray(-Math.PI / 2 + Math.PI / 6 + k * Math.PI / 3 + JB[k], 2.3, LB[k], k % 2 ? '#f2e6cf' : '#e8a93a', 'sp-b');
  const P = [[-6, -5, 0], [7, -3, .12], [-3, 5, .24], [5, 6, .36], [-8, 2, .08], [2, -7, .3]];
  h += P.map(([dx, dy, d], k) => `<circle class="sp-p" r="${k % 2 ? .7 : .9}" fill="${['#f2e6cf', '#e8a93a', '#d8402b'][k % 3]}" style="--dx:${dx}px;--dy:${dy + 4}px;--d:${d}s"/>`).join('');
  return h + '<circle r="2.1" fill="#e8a93a"/><circle r="1.1" fill="#f2e6cf"/>';
})();
const TUBE = (it, i) => { const k = TUBE_KIND[it.ink % 5], [W, H, cx] = TUBE_GEO[k], sx = 26 / W, sy = 54.3 / H;
  return `<circle class="pad-disc" cx="0" cy="-29" r="28"/><circle class="pad-ring" cx="0" cy="-29" r="34"/>`
  + `<image class="tb" href="tubes/${k}-pad.png?v=2" x="-13" y="-54.3" width="26" height="54.3" preserveAspectRatio="none"/><rect data-mouth x="-1" y="-40.5" width="2" height="2" fill="none"/>`
  + `<g transform="translate(-13 -54.3) scale(${sx.toFixed(5)} ${sy.toFixed(5)})"><path class="fuse-line" d="${FUSE_D(cx)}" style="stroke-width:${(1.25 / sx).toFixed(2)}"/></g>`
  + `<g class="spark-at" data-sx="${sx}" data-sy="${sy}" transform="translate(${(-13 + (cx + 5) * sx).toFixed(2)} ${(-54.3 + 16 * sy).toFixed(2)})"><g class="pad-spark">${SPARK}</g></g>`; };
// 按住点燃的进度 p（0→1）：引信从顶端往下烧短，火头跟着走；p=1 烧到底（马上升空）
function FUSE(p) {
  const path = document.querySelector('.tube .fuse-line'), at = document.querySelector('.tube .spark-at'); if (!path || !at) return;
  const L = path.getTotalLength(), left = L * (1 - p), pt = path.getPointAtLength(left);
  path.style.strokeDasharray = p > 0 ? `${left.toFixed(2)} ${L.toFixed(2)}` : '';
  path.style.visibility = p >= 1 ? 'hidden' : '';
  const sx = +at.dataset.sx, sy = +at.dataset.sy;
  at.setAttribute('transform', `translate(${(-13 + pt.x * sx).toFixed(2)} ${(-54.3 + pt.y * sy).toFixed(2)})`);
}

// 花型 → 会炸出来的两张图（同一花型两张长得像，轮流用）。id 是后台校验用的老名字，不改；名字按图的长相起：ju=团花、xin=垂柳、xing=星光
const FW_BY_SHAPE = { ju: ['mei', 'yuan'], xin: ['liu', 'caihong'], xing: ['xingguang', 'huan'] };
// 升空和绽放的画法交给 app.js 里的 startSky
window.WB = {
  rocket(ctx, f, p, x, y, at) {
    ctx.save(); ctx.lineCap = 'round';
    if (p < 0.45) { const k = Math.sin(Math.PI * p / 0.45), L = 20 * k; ctx.save(); ctx.translate(f.sx, f.sy);
      for (let j = 0; j < 7; j++) { const th = -Math.PI / 2 + (j - 3) * 0.24, l = L * (0.6 + 0.4 * f.rnd[j + 40]); ctx.beginPath(); petal(ctx, th, 2, 2 + l, 1.6); ctx.fillStyle = j % 2 ? OCHRE : (j % 3 ? PAPER : f.color); ctx.fill(); }
      ctx.restore(); }
    // 尾巴：一截截两头尖的笔触，和烟花本身同一种画法，从米白到赭黄到朱红、越往后越细
    const tail = Math.min(p, 0.3);
    for (let k = 0; k < 7; k++) {
      const u0 = p - tail * (k / 7) - 0.012, u1 = p - tail * ((k + 0.62) / 7) - 0.012; if (u1 < 0) break;
      const [x0, y0] = at(u0), [x1, y1] = at(u1), w = 2.7 * (1 - k / 8), sway = Math.sin(k * 1.9 + f.i) * 0.5 * k;
      const mx = (x0 + x1) / 2 + sway, my = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L * w, ny = (x1 - x0) / L * w;
      ctx.fillStyle = [PAPER, OCHRE, OCHRE, '#d8402b'][Math.min(3, k >> 1)];
      ctx.beginPath(); ctx.moveTo(x0 + sway, y0); ctx.quadraticCurveTo(mx + nx, my + ny, x1 + sway, y1); ctx.quadraticCurveTo(mx - nx, my - ny, x0 + sway, y0); ctx.fill();
    }
    // 火头：一颗赭黄的四角星，米白的芯，边飞边闪
    const tw = 1 + 0.2 * Math.sin(p * 42);
    ctx.beginPath(); star4(ctx, x, y, 9 * tw, p * 1.4); ctx.fillStyle = OCHRE; ctx.fill();
    ctx.beginPath(); star4(ctx, x, y, 4.2 * tw, p * 1.4); ctx.fillStyle = PAPER; ctx.fill();
    ctx.restore();
  },
  // 绽放：直接用参考图里抠出来的六种烟花，每束一种
  bloom(ctx, f, a, t, texture) {
    const style = f.item?.bloom || (FW_BY_SHAPE[f.shape] ? FW_BY_SHAPE[f.shape][f.i % 2] : FW_ORDER[f.i % FW_ORDER.length]), im = texture || FW[style], [ox, oy] = f.origin || FW_ORIGIN[style];
    const cx = f.origin ? ox : .5, cy = f.origin ? oy : .5; // with an origin, the print opens from its own burst point
    const out = f.out ? Sky.clamp((performance.now() - f.out) / 600) : 0;
    const sag = Math.max(0, a - 1.3); // 满开 1.3 秒后：整朵往下坠一点、淡一点，像火星开始落
    ctx.save(); ctx.translate(f.tx, f.ty + Math.min(16, sag * 11));
    if (a < 0.24) { const k = a / 0.24; ctx.globalAlpha = 1 - k; // 炸开的一瞬：一圈向外弹开的短笔触
      for (let j = 0; j < 12; j++) { ctx.beginPath(); petal(ctx, (j / 12) * Math.PI * 2 + f.rnd[3], f.R * (0.08 + 0.5 * k), f.R * (0.26 + 0.85 * k), f.R * 0.032); ctx.fillStyle = j % 3 === 0 ? '#d8402b' : j % 2 ? OCHRE : PAPER; ctx.fill(); }
      ctx.globalAlpha = 1; }
    if (im.complete && im.naturalWidth) {
      const s = 2 * f.R / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
      const p = Sky.clamp(a / 0.36), e = 1 - Math.pow(1 - p, 3), sc = (0.25 + 0.75 * Sky.back(a / 0.42)) * (1 + 0.012 * Math.sin(t * 1.6 + f.i)) * (1 + 0.12 * out);
      ctx.scale(sc, sc);
      if (p < 1) { ctx.beginPath(); ctx.arc((ox - cx) * w, (oy - cy) * h, Math.hypot(w, h) * e + 2, 0, 7); ctx.clip(); }
      ctx.globalAlpha = Math.min(1, a / 0.12) * (1 - out) * (1 - Math.min(0.22, sag * 0.18)); ctx.drawImage(im, -cx * w, -cy * h, w, h);
    }
    ctx.restore();
  }
};
