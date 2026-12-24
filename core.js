// 我的跨年夜空 · 引擎（正式上线版，基于课程版 core.js）
// 页面自己写版式、场景、烟花画法和文案；数据由页面通过 startSky() 返回的 load() 交给这里。
// 和样张相比：去掉了假数据、样张控制条和自动演示；时间、身份、保存都交给页面（T.now / T.target / T.add / T.opened / T.main / T.t）。
(function () {
  const SHAPES = ['ju', 'xin', 'xing'];
  // 花型的内部编号（后台校验用，不改）；显示的名字按烟花图的长相起：ju=团花、xin=垂柳、xing=星光（见 i18n.js shape_*）
  const SHAPE_NAME = { ju: '团花', xin: '垂柳', xing: '星光' };
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const back = (p) => { const c = 1.9; p = clamp(p) - 1; return 1 + (c + 1) * p * p * p + c * p * p; };

  // ---------- 花型：给定角度返回半径（0–1），三种烟花都用它 ----------
  const heart = (() => {
    const t = new Float32Array(360); let max = 0;
    for (let k = 0; k < 4000; k++) {
      const a = (k / 4000) * Math.PI * 2;
      const x = 16 * Math.sin(a) ** 3;
      const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 2.5;
      const d = (Math.round((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360;
      const r = Math.hypot(x, y);
      if (r > t[d]) t[d] = r; if (r > max) max = r;
    }
    for (let d = 0; d < 360; d++) { if (!t[d]) t[d] = t[(d + 359) % 360] || t[(d + 1) % 360]; t[d] /= max; }
    return t;
  })();
  function shapeR(shape, th) {
    const two = Math.PI * 2;
    if (shape === 'xing') {
      const step = Math.PI / 5;
      const a = (((th + Math.PI / 2) % two) + two) % two;
      const k = Math.floor(a / step), a0 = k * step;
      const r0 = k % 2 ? 0.46 : 1, r1 = k % 2 ? 1 : 0.46;
      return (r0 * r1 * Math.sin(step)) / (r0 * Math.sin(a - a0) + r1 * Math.sin(a0 + step - a));
    }
    if (shape === 'xin') {
      const d = ((((th * 180) / Math.PI) % 360) + 360) % 360;
      const i = Math.floor(d), f = d - i;
      return heart[i] * (1 - f) + heart[(i + 1) % 360] * f;
    }
    return 1;
  }

  // ---------- 年兽：舞狮头造型。只给形状和类名，颜色 / 线条由各风格的 CSS 决定 ----------
  function nian() {
    const eyeW = (x) => `<circle class="n-w n-k" cx="${x}" cy="-1" r="10"/>`;
    const brow = `<path class="n-f3 n-k" d="M-34 -10 q1 -10 10 -8 q5 -7 13 -1 q8 0 6 9 q-8 -5 -14 -2 q-8 -3 -15 2 Z"/>`;
    const maneSide = `<path class="n-f2 n-k" d="M-38 -14 Q-55 -12 -50 2 Q-60 10 -49 18 Q-52 30 -36 27 Z"/>`;
    const ear = `<circle class="n-f1 n-k" cx="-33" cy="-26" r="10"/><circle class="n-f3 n-ear" cx="-33" cy="-26" r="4.5"/>`;
    const swirl = `<path class="n-l" d="M-37 13 a5.5 5.5 0 1 1 5.5 5.5 a3 3 0 1 1 -2.5 -5"/>`;
    const flip = (s) => `<g transform="scale(-1 1)">${s}</g>`;
    return `
<g class="nian" data-pose="idle"><g class="n-bob">
  <path class="n-f2 n-k" d="M24 -20 C50 -16 60 -44 44 -58 C50 -44 42 -34 28 -36 Z"/>
  <path class="n-l" d="M45 -38 c-6 -2 -9 4 -4 7"/>
  <ellipse class="n-f1 n-k" cx="-17" cy="-6" rx="12" ry="7.5"/><ellipse class="n-f1 n-k" cx="17" cy="-6" rx="12" ry="7.5"/>
  <path class="n-f1 n-k" d="M-30 -14 C-35 -42 -18 -52 0 -52 C18 -52 35 -42 30 -14 C28 -3 -28 -3 -30 -14 Z"/>
  <path class="n-f3 n-k" d="M-15 -9 C-19 -30 -8 -40 0 -40 C8 -40 19 -30 15 -9 C11 -5 -11 -5 -15 -9 Z"/>
  <path class="n-l" d="M-8 -28 q8 7 16 0 M-9 -18 q9 7 18 0"/>
  <path class="n-l" d="M-22 -3 v-4 M-17 -2 v-4 M-12 -3 v-4 M12 -3 v-4 M17 -2 v-4 M22 -3 v-4"/>
  <g class="p-cheer"><path class="n-arm-k" d="M-27 -42 Q-60 -58 -52 -102"/><path class="n-arm" d="M-27 -42 Q-60 -58 -52 -102"/>
    <path class="n-arm-k" d="M27 -42 Q60 -58 52 -102"/><path class="n-arm" d="M27 -42 Q60 -58 52 -102"/></g>
  <g transform="translate(0 -74)">
    <path class="n-f3 n-k" d="M-30 22 Q-29 38 -20 31 Q-16 45 -7 36 Q0 48 7 36 Q16 45 20 31 Q29 38 30 22 Z"/>
    ${maneSide}${flip(maneSide)}${ear}${flip(ear)}
    <path class="n-f3 n-k" d="M-8 -30 C-9 -46 -2 -56 6 -58 C2 -48 9 -40 8 -30 Z"/>
    <path class="n-l" d="M-5 -40 q4 -2 9 0 M-3 -47 q3 -2 7 0"/>
    <path class="n-f1 n-k" d="M-42 0 C-42 -26 -24 -36 0 -36 C24 -36 42 -26 42 0 C42 22 26 34 0 34 C-26 34 -42 22 -42 0 Z"/>
    <circle class="n-f2 n-k" cx="0" cy="-23" r="5.5"/>
    ${brow}${flip(brow)}
    <g class="p-idle">${eyeW(-17)}${eyeW(17)}
      <circle class="n-ink" cx="-14.5" cy="0" r="5.6"/><circle class="n-ink" cx="14.5" cy="0" r="5.6"/>
      <circle class="n-hl" cx="-12.5" cy="-2.4" r="2"/><circle class="n-hl" cx="16.5" cy="-2.4" r="2"/></g>
    <g class="p-ears"><path class="n-l n-lb" d="M-24 -6 l10 5 l-10 5 M24 -6 l-10 5 l10 5"/></g>
    <g class="p-cheer"><path class="n-l n-lb" d="M-26 2 q8.5 -12 17 0 M9 2 q8.5 -12 17 0"/></g>
    ${swirl}${flip(swirl)}
    <path class="n-mouth n-k" d="M-19 11 Q-9 18 0 11 Q9 18 19 11 Q15 29 0 29 Q-15 29 -19 11 Z"/>
    <path class="n-tongue" d="M-8 24 Q0 17 8 24 Q4 29 0 29 Q-4 29 -8 24 Z"/>
    <path class="n-w n-k" d="M-13 14.4 l2.6 6 l3 -5.2 Z M7.4 15.2 l3 5.2 l2.6 -6 Z"/>
    <ellipse class="n-ink" cx="0" cy="7" rx="5" ry="3.6"/>
  </g>
  <g class="p-idle"><ellipse class="n-f1 n-k" cx="-25" cy="-30" rx="7" ry="9" transform="rotate(18 -25 -30)"/><ellipse class="n-f1 n-k" cx="25" cy="-30" rx="7" ry="9" transform="rotate(-18 25 -30)"/></g>
  <g class="p-ears"><path class="n-arm-k" d="M-27 -42 Q-64 -62 -40 -100"/><path class="n-arm" d="M-27 -42 Q-64 -62 -40 -100"/>
    <path class="n-arm-k" d="M27 -42 Q64 -62 40 -100"/><path class="n-arm" d="M27 -42 Q64 -62 40 -100"/></g>
</g></g>`;
  }

  // ---------- 音效（浏览器合成，占位用） ----------
  let ac, master, soundOn = true;
  function audio() {
    if (!soundOn || (sound && !sound.enabled())) return null;
    if (!ac) { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); master = ac.createGain(); master.gain.value = 0.45; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.25; master.connect(lim).connect(ac.destination); } catch {ac=null;return null;} }
    if (ac.state === 'suspended'||ac.state==='interrupted') ac.resume().catch(()=>{});
    // 第一次有声音时，趁空闲先把噪声和回响备好，免得第一支烟花升空时卡一下
    if (!audio.warm) { audio.warm = true; setTimeout(() => { try { noise(); space(); } catch (e) {} }, 30); }
    return ac;
  }
  // 噪声只生成一次（4 秒），每次播放都复用它，不在烟花炸开那一帧现算几万个随机数
  let noiseBuf;
  function noise() { if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = noiseBuf; return s; }
  // 真实烟花的声音分三段：地面发射药的一声闷响“咚”；升空时几乎没声，只有一点气流；
  // 高空开爆是一记硬脆的“啪”紧跟一团低沉的“轰”，轰声带着回响慢慢滚远，随后是零星的噼啪。
  let verbIn;
  function space() { // 开阔地的余响：一段越来越暗、越来越弱的噪声做卷积
    if (verbIn) return verbIn;
    const len = Math.floor(ac.sampleRate * 3), b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.3 - 0.24 * k); d[i] = lp * Math.pow(1 - k, 2.4); } }
    const cv = ac.createConvolver(), g = ac.createGain(); cv.buffer = b; g.gain.value = 0.9; cv.connect(g).connect(master);
    return (verbIn = cv);
  }
  function env(g, t, peak, attack, decay) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay); }
  // 一下“爆”：照真实录音的量法做的。能量集中在 100～1000 赫兹；只有开头几十毫秒是亮的，随后迅速变闷；
  // 音量按每秒约 40 分贝平滑衰减。peak 是响度，tail 是衰减到听不见要多少秒。
  function bang(at, peak, tail) {
    const n = noise(tail + 0.05), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain();
    hp.type = 'highpass'; hp.frequency.value = 70; lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(5200, at); lp.frequency.exponentialRampToValueAtTime(1300, at + 0.04); lp.frequency.exponentialRampToValueAtTime(360, at + Math.max(0.12, tail * 0.65));
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + 0.0012); g.gain.exponentialRampToValueAtTime(peak * 0.01, at + tail * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, at + tail);
    n.connect(hp).connect(lp).connect(g).connect(master); n.start(at); n.stop(at + tail + 0.05);
    const o = ac.createOscillator(), og = ac.createGain(); o.frequency.setValueAtTime(190, at); o.frequency.exponentialRampToValueAtTime(85, at + 0.22); env(og, at, peak * 0.5, 0.002, Math.min(0.3, tail * 0.5)); o.connect(og).connect(master); o.start(at); o.stop(at + 0.4);
  }
  function thump(t) { bang(t, 0.3, 0.16); } // 地面发射的那一声：短，一下就收
  // 升空：烟花哨子的尖啸“嗖——”。真实的哨音是一根管子里的药剂边烧边共鸣，音很尖很纯，
  // 实测在 2～3 千赫；药剂越烧越短、空腔越来越长，再加上越飞越远，所以音高一路往下掉、音量渐弱。
  function whoosh(d = 0.95) {
    if (!audio()) return; const t = ac.currentTime; thump(t);
    const t0 = t + 0.04, end = t + d, bp = ac.createBiquadFilter(), g = ac.createGain();
    bp.type = 'bandpass'; bp.Q.value = 2.2; bp.frequency.setValueAtTime(3300, t0); bp.frequency.exponentialRampToValueAtTime(2000, end);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.04); g.gain.exponentialRampToValueAtTime(0.11, t0 + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, end);
    bp.connect(g); g.connect(master); g.connect(space());
    const jit = ac.createOscillator(), jg = ac.createGain(); jit.type = 'sawtooth'; jit.frequency.value = 73; jg.gain.value = 22; jit.connect(jg); jit.start(t0); jit.stop(end + 0.02); // 一点毛刺，不是大颤音
    [['sine', 1, 1], ['square', 1, 0.22], ['sine', 2, 0.3], ['sine', 3, 0.12]].forEach(([type, m, vol]) => {
      const o = ac.createOscillator(), og = ac.createGain(); o.type = type; og.gain.value = vol;
      o.frequency.setValueAtTime(3200 * m, t0); o.frequency.exponentialRampToValueAtTime(1900 * m, end); jg.connect(o.frequency);
      o.connect(og); og.connect(m === 1 ? bp : g); o.start(t0); o.stop(end + 0.02);
    });
    const n = noise(d), f = ac.createBiquadFilter(), ng = ac.createGain(); f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(2600, t0); f.frequency.exponentialRampToValueAtTime(1100, end);
    ng.gain.setValueAtTime(0.0001, t0); ng.gain.exponentialRampToValueAtTime(0.05, t0 + 0.15); ng.gain.exponentialRampToValueAtTime(0.0001, end);
    n.connect(f).connect(ng).connect(master); n.start(t); n.stop(end);
  }
  // 高空开爆：一记主爆，头 0.1 秒里叠几下错开的小爆（真实录音里这一段是毛的、不整齐的），之后约两秒平滑收尾。
  // 没有噼啪、没有另加的回响——录音里的单发烟花就是这样干净的一声。
  function boom() {
    if (!audio()) return; const t = ac.currentTime + 0.05, R = Math.random;
    bang(t, .45, 1.9 + R() * 0.3);
  }
  let sizzle;
  function fizz(on) { if (on) { if (!audio()) return; const n = noise(3), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 3200; g.gain.value = 0.05; n.loop = true; n.connect(f).connect(g).connect(master); n.start(); sizzle = n; } else if (sizzle) { try { sizzle.stop(); } catch (e) {} sizzle = null; } }
  let touched = false;
  addEventListener('pointerdown', () => (touched = true), { capture: true });
  function buzz(p) { if (!touched) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

  // ================= 主程序 =================
  window.Sky = { shapeR, nian, clamp, back, SHAPE_NAME };
  const sound=window.installSkySound?.(()=>{audio();return ac&&{ctx:ac,bus:master};});
  window.Sky.cue = (kind,i) => sound?.cue(kind,i);
  window.Sky.leave = (go) => sound?.leave ? sound.leave(go) : go();
  window.Sky.mute = (v) => { soundOn = !v; sound?.block(v); }; // 测试时 ?mute=1 关声音
  window.Sky.buzz = (p) => buzz(p);
  window.startSky = function (T) {
    const $ = (s) => document.querySelector(s);
    const stage = $('#stage'), cv = $('#fx'), ctx = cv.getContext('2d');
    const t = T.t;
    const st = { view: 'owner', after: false, items: [], owner: '', count: 0 };

    stage.insertAdjacentHTML('beforeend', `
      <div class="sheet-wrap" id="sheetWrap" hidden><div class="sheet">
        <button class="sheet-close" type="button" id="sheetClose" data-ta="close" aria-label="${t('close')}">×</button>
        <h2 data-t="sheetTitle">${t('sheetTitle')}</h2>
        <div class="row"><label data-t="inkLabel">${t('inkLabel')}</label><div class="inks" id="inks"></div></div>
        <div class="row"><label data-t="shapeLabel">${t('shapeLabel')}</label><div class="shapes" id="shapes"></div></div>
        <button type="button" id="sgReset" data-t="backSigns"></button><div class="quick" id="quick"></div>
        <div class="msg-box"><textarea id="msg" maxlength="60" rows="3" data-tp="msgPh" placeholder="${t('msgPh')}"></textarea><span class="msg-count" id="msgCount">0/60</span></div>
        <p class="field-err" id="msgErr" hidden></p>
        <input id="sign" maxlength="12" data-tp="signPh" placeholder="${t('signPh')}">
        <button class="fuse" id="fuse"><i></i><span data-t="putIn">${t('putIn')}</span></button>
      </div></div>
      <div class="card-wrap" id="cardWrap" hidden><div class="card"><div class="card-body" id="cardBody"></div><button class="card-close" id="cardClose" data-t="keepCard">${t('keepCard')}</button></div></div>
      <div class="toast" id="toast" hidden></div>`);
    // 常用祝福：点一下就填进去，还可以接着改
    const countMsg = () => { const m = stage.querySelector('#msg'), n = [...m.value].length; stage.querySelector('#msgCount').textContent = n + '/60'; stage.querySelector('#msgCount').classList.toggle('full', n >= 55); drawShapes(); };
    // 草稿：写的字、选的款式花型、署名都存本机，放成功才清掉（网断了、关面板、刷新都不丢）
    const saveDraft = () => T.draft && T.draft.set({ msg: stage.querySelector('#msg').value, name: stage.querySelector('#sign').value, ink: pick.ink, shape: pick.shape });
    const clearMsgErr = () => { stage.querySelector('#msgErr').hidden = true; stage.querySelector('#msg').classList.remove('bad'); };
    function msgErr(s) { const m = $('#msg'), e = $('#msgErr'); e.textContent = s; e.hidden = false; m.classList.remove('bad'); void m.offsetWidth; m.classList.add('bad'); buzz(30); }
    stage.querySelector('#msg').addEventListener('input', () => { countMsg(); clearMsgErr(); saveDraft(); });
    stage.querySelector('#sign').addEventListener('input', saveDraft);
    // 点常用祝福：框里空着或只是另一句常用祝福，就换成这句；自己写了字，就接在后面；不主动弹键盘
    stage.querySelector('#quick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
      const m = stage.querySelector('#msg'), w = b.textContent, cur = m.value.trim(), chips = t('quick');
      if (!cur || chips.includes(cur)) m.value = w;
      else if (cur.includes(w)) return;
      else { const joined = cur.replace(/[，,。.！!～~、\s]+$/, '') + (/[\u3400-\u9fff]/.test(cur) ? '，' : ', ') + w;
        if ([...joined].length > 60) return toast(t('chipFull')); m.value = joined; }
      countMsg(); clearMsgErr(); saveDraft(); buzz(8);
      stage.querySelectorAll('#quick button').forEach((x) => x.classList.toggle('on', x === b));
      // 选中的那颗完整露出来（只滚这一行，不用 scrollIntoView：那会把整个舞台也滚走）
      const q = stage.querySelector('#quick'), qr = q.getBoundingClientRect(), br = b.getBoundingClientRect();
      if (br.right > qr.right - 28) q.scrollBy({ left: br.right - qr.right + 28, behavior: 'smooth' });
      else if (br.left < qr.left) q.scrollBy({ left: br.left - qr.left - 12, behavior: 'smooth' }); });
    // 常用祝福一行：右边渐隐提示还能滑，滑到底渐隐消失
    stage.querySelector('#quick').addEventListener('scroll', (e) => { const q = e.currentTarget; q.classList.toggle('end', q.scrollLeft + q.clientWidth >= q.scrollWidth - 4); }, { passive: true });
    // 手机长按：除了输入框，整个舞台都不弹“拷贝 / 保存图片”菜单
    stage.addEventListener('contextmenu', (e) => { if (!e.target.closest('textarea, input')) e.preventDefault(); });
    if (T.depot) stage.insertAdjacentHTML('beforeend', `<div class="depot" id="depot"><div class="depot-head" id="depotHead"></div><div class="depot-row" id="depotRow"></div></div><div class="sheet-wrap depot-sheet-wrap" id="depotSheet" hidden><div class="depot-sheet"><div class="ds-head"><b id="dsTitle"></b><button class="sheet-close" id="dsClose" type="button" data-ta="close" aria-label="${t('close')}">×</button></div><div class="ds-grid" id="dsGrid"></div></div></div>`);
    document.body.classList.add('embedded'); // 正式版没有样张控制条，舞台占满整屏
    const renderQuick = () => { const q = $('#quick'); q.setAttribute('aria-label', t('quickLabel')); q.innerHTML = t('quick').map((w) => `<button type="button">${escH(w)}</button>`).join(''); };

    // ---------- 尺寸 ----------
    let W = 0, H = 0;
    function resize() {
      const r = stage.getBoundingClientRect();
      // Bound fill cost on tablets and low-memory devices.
      const limit=window.navigator?.deviceMemory<=4?2:3;
      const dpr=Math.min(window.devicePixelRatio||1,limit,Math.max(1,Math.sqrt(3200000/Math.max(1,r.width*r.height))));
      if (W === r.width && H === r.height && cv.width===Math.floor(W*dpr)) return;
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fws.forEach((f) => place(f));
    }
    addEventListener('resize', resize);

    // ---------- 地面的烟花筒 ----------
    const tubesEl = $('#tubes');
    const MAX = T.maxTubes || 12;
    const escH = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    // 仓库模式：所有烟花筒收在底部仓库里，地上只有一个发射台，一次放一支
    // 仓库里的顺序：没放过的在前，放过的排到后面；一排放不下就横向滑动，
    // 超过 T.depotFit 支时面板标题里出现“全部 N 支”，点开是一整页的格子，可以上下滑着找。
    function depotItems(dropLast) {
      const order = st.items.map((_, i) => i).filter((i) => st.view === 'owner' || st.items[i].mine).sort((x, y) => (st.items[x].opened ? 1 : 0) - (st.items[y].opened ? 1 : 0) || x - y);
      return order.map((i) => { const it = st.items[i];
        // 零点前主人仓库：筒下不写字（都是“待放”，写了是噪音）；零点后有署名写名字，匿名的盖一枚朱红“贺”字小印
        const anonSeal = st.after && st.view === 'owner' && it.anon;
        const label = !st.after ? (it.mine && st.view === 'friend' ? t('lblMine') : '') : (st.view === 'owner' ? it.name : it.mine ? t('lblMine') : t('lblFriend'));
        const nameHtml = anonSeal ? `<span class="dp-name dp-anon" role="img" aria-label="${escH(t('anon'))}">贺</span>` : `<span class="dp-name">${label ? escH(label) : '&nbsp;'}</span>`;
        const lit = it.opened || (st.onPad === i && st.busy); // 已经点燃升空的那支，不等收下祝福，立刻算“已放”
        return `<button class="dp${lit ? ' done' : ''}${st.onPad === i && !st.busy ? ' out' : ''}${dropLast && i === st.items.length - 1 ? ' new' : ''}${it.landing === 1 ? ' landing' : it.landing === 2 ? ' landed' : ''}" data-i="${i}"><span class="dp-art">${T.tubeIcon(it, i)}</span>${nameHtml}</button>`;
      }).join('');
    }
    function renderDepot(dropLast) {
      const row = $('#depotRow'), html = depotItems(dropLast), many = st.view === 'owner' && st.items.length > (T.depotFit || 7);
      row.innerHTML = html; $('#depot').classList.toggle('many', many);
      if (dropLast) { const el = row.querySelector('.dp.new'); if (el) row.scrollLeft = Math.max(0, el.offsetLeft - row.clientWidth / 2); }
      if (!$('#depotSheet').hidden) { $('#dsGrid').innerHTML = html; $('#dsTitle').innerHTML = dsTitle(); } // 标题只来自文案表和数字，不含用户输入
    }
    // “全部”页标题：零点后主人看“还剩 40 · 共 53 支”
    function dsTitle() {
      const opened = st.items.filter((x) => x.opened).length;
      return st.after && st.view === 'owner' && opened < st.items.length ? t('dsTitleLeft', { n: st.items.length, left: st.items.length - opened }) : t('dsTitle', { n: st.items.length });
    }
    function depotSheet(show) {
      const w = $('#depotSheet'); w.hidden = !show;
      if (show) { $('#dsGrid').innerHTML = depotItems(false); $('#dsTitle').innerHTML = dsTitle(); }
    }
    function renderTubes(dropLast) {
      if (T.depot) {
        const sl = $('#depotRow').scrollLeft; renderDepot(dropLast); if (!dropLast) $('#depotRow').scrollLeft = sl;
        const i = st.onPad, cur = tubesEl.querySelector('.tube');
        if (i == null) tubesEl.innerHTML = '';
        else if (!cur || +cur.dataset.i !== i) tubesEl.innerHTML = `<g class="tube" data-i="${i}" transform="translate(${T.pad.x} ${T.pad.y}) scale(${T.pad.s || 1})"><g class="tube-in hop">${T.tube(st.items[i], i)}</g></g>`;
        return;
      }
      const shown = st.items.slice(0, MAX).map((it, i) => ({ it, i, s: T.slot(i) }));
      shown.sort((a, b) => (a.s.z || 0) - (b.s.z || 0));
      tubesEl.innerHTML = shown.map(({ it, i, s }) =>
        `<g class="tube${st.after && !it.fresh ? ' spent' : ''}${it.mine && st.view === 'friend' ? ' mine' : ''}" data-i="${i}" transform="translate(${s.x} ${s.y}) scale(${s.s || 1})"><g class="tube-in${dropLast && i === st.items.length - 1 ? ' drop' : ''}">${T.tube(it, i)}</g></g>`).join('');
    }
    // 发射台上方 h 个筒图单位处，在舞台里的坐标
    function padPoint(h) { const pt = tubesEl.ownerSVGElement.createSVGPoint(); pt.x = T.pad.x; pt.y = T.pad.y - h * (T.pad.s || 1); const q = pt.matrixTransform(tubesEl.getScreenCTM()), b = stage.getBoundingClientRect(); return { x: q.x - b.left, y: q.y - b.top }; }
    function tubeTop(i) {
      if (T.depot) return padPoint(T.pad.h || 34);
      const g = tubesEl.querySelector(`.tube[data-i="${i % MAX}"]`);
      if (!g) return { x: W / 2, y: H * 0.8 };
      const m = g.querySelector('[data-mouth]'), r = (m || g).getBoundingClientRect(), s = stage.getBoundingClientRect();
      return { x: r.left + r.width / 2 - s.left, y: m ? r.top + r.height / 2 - s.top : r.top - s.top + 4 };
    }

    // ---------- 天上的位置 ----------
    function spot(i, n, R) {
      const k = typeof T.sky === 'function' ? T.sky(st) : T.sky, cols = Math.max(2, Math.ceil(Math.sqrt(n * 1.15))), per = Math.max(1, Math.ceil(n / cols)), rows = Math.max(2, per);
      const xs = []; for (let j = 0; j < n; j++) xs.push(T.slot(j % MAX).x + j * 1e-3);
      let rank = 0; for (let j = 0; j < n; j++) if (xs[j] < xs[i]) rank++;
      const c = Math.floor(rank / per), r = (rank % per + c) % per;
      // 每束占一格：格子放不下就缩小，抖动量不超过格子里的余量，所以互不重叠
      const cw = (k.x1 - k.x0) * W / cols, ch = (k.y1 - k.y0) * H / rows, maxR = Math.min(cw, ch * 0.8) / 2 * 0.97, rr = Math.min(R || maxR, maxR);
      const ax = Math.max(0, cw / 2 - rr) / cw, ay = Math.max(0, ch * 0.4 - rr) / ch;
      const jx = (((i * 9301 + 49297) % 233280) / 233280 - 0.5) * 2 * ax, jy = (((i * 4271 + 1297) % 9973) / 9973 - 0.5) * 2 * ay;
      const fx = (c + 0.5 + jx) / cols, fy = (r + 0.5 + (c % 2 ? 0.1 : -0.1) + jy) / rows;
      return { x: (k.x0 + fx * (k.x1 - k.x0)) * W, y: (k.y0 + fy * (k.y1 - k.y0)) * H, maxR };
    }

    // ---------- 烟花 ----------
    const fws = [];
    function place(f) {
      if (T.depot) { const at = tubeTop(f.i); f.sx = f.tx = at.x; f.sy = at.y; f.ty = H * (T.burstY || 0.36); f.R = Math.min(T.R || 100, W * 0.36, H * 0.18); return; }
      const p = spot(f.i, st.items.length, f.R0); f.tx = p.x; f.ty = p.y; f.R = Math.min(f.R0, p.maxR); }
    function launch(i, delay) {
      sound?.cue("launch");
      const it = st.items[i], from = tubeTop(i);
      let s = (i + 1) * 7919; const rnd = []; for (let k = 0; k < 64; k++) { s = (s * 9301 + 49297) % 233280; rnd.push(s / 233280); }
      const n = st.items.length, scale = Math.min(W, 420) / 390;
      const f = { i, item: it, shape: it.shape, color: T.inks[it.ink].css, color2: T.inks[(it.ink + 1) % T.inks.length].css, sx: from.x, sy: from.y, born: performance.now() + delay, dur: 950, rnd,
        R0: (T.R || 44) * scale * (0.88 + 0.24 * rnd[7]), data: {} };
      f.at = (u) => { u = clamp(u); const e = 1 - Math.pow(1 - u, 2.4); return [f.sx + (f.tx - f.sx) * Math.pow(e, 1.8), f.sy + (f.ty - f.sy) * e]; };
      place(f); fws.push(f); wakeFrame();
    }
    // 没有烟花时不重画画布：画布一变，整片带滤镜的版画都要重新合成，手机上会很卡
    let dirty = false, pendingFrame = 0;
    function wakeFrame() {
      if (!pendingFrame) pendingFrame = requestAnimationFrame(frame);
    }
    // 炸开时画面一震。用 Web Animations 直接动，不用强制整页重新排版（那会在炸开那一帧卡一下）
    const frameEl = stage.querySelector('.frame');
    function shake() {
      if (frameEl && frameEl.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) frameEl.animate([{ transform: 'none' }, { transform: 'translate(1.5px, 2px)', offset: 0.2 }, { transform: 'translate(-1px, -1px)', offset: 0.5 }, { transform: 'none' }], { duration: 280, easing: 'ease-out' });
    }
    function frame(now) {
      pendingFrame = 0;
      if (!fws.length) {
        if (dirty) { ctx.clearRect(0, 0, W, H); dirty = false; }
        return;
      }
      dirty = true;
      ctx.clearRect(0, 0, W, H);
      const t = now / 1000;
      for (const f of fws) if (f.burst) {
        T.bloom(ctx, f, (now - f.burst) / 1000, t);
        if (f.flash && now - f.flash < 700) { const k = (now - f.flash) / 700; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.tx, f.ty, f.R * (1 + 0.35 * k), 0, 7); ctx.stroke(); ctx.restore(); }
      }
      for (const f of fws) {
        if (f.burst) continue;
        const p = (now - f.born) / f.dur; if (p < 0) continue;
        if (!f.started) { f.started = true; whoosh(f.dur / 1000); const g = tubesEl.querySelector(`.tube[data-i="${T.depot ? f.i : f.i % MAX}"]`); if (g) { g.classList.add('fired'); setTimeout(() => g.classList.add('spent'), 500); } if (T.depot) { const d = $(`#depotRow .dp[data-i="${f.i}"]`); if (d) { d.classList.remove('out'); d.classList.add('done'); } } }
        const q = Math.min(p, 1), [rx, ry] = f.at(q);
        T.rocket(ctx, f, q, rx, ry, f.at);
        if (p >= 1) { f.burst = f.born + f.dur; if (f.auto) scheduleCard(f,2300); boom(); buzz(25); shake(); }
      }
      // When the letter covers a settled bloom, keep its last frame.
      // closeCard wakes the canvas for the exit fade.
      if(!T.depot||$('#cardWrap').hidden||fws.some(f=>!f.burst||f.out))wakeFrame();
    }

    // ---------- 状态刷新 ----------
    function setPose(p, ms) {
      document.querySelectorAll('.nian').forEach((n) => (n.dataset.pose = p));
      clearTimeout(setPose.t); if (ms) setPose.t = setTimeout(() => setPose(st.after ? 'cheer' : 'idle'), ms);
    }
    function tick() {
      let ms = T.target() - T.now(); if (ms < 0) ms = 0;
      if (ms === 0 && !st.after && T.zero) T.zero();
      // 向上取整：最后一秒显示 1，零点那一刻才是 0（向下取整的话，零点前一整秒就停在 0）
      const s = Math.ceil(ms / 1000), p2 = (v) => String(v).padStart(2, '0');
      T.tick({ d: String(Math.floor(s / 86400)), h: p2(Math.floor((s % 86400) / 3600)), m: p2(Math.floor((s % 3600) / 60)), s: p2(s % 60), zero: ms === 0, arming: !!st.arming,
        after: st.after, n: st.view === 'owner' ? st.items.length : st.count, armed: !!st.armed, busy: !!st.busy, card: !$('#cardWrap').hidden,
        depositing: st.view==='friend' && st.items.some(x=>x.mine&&x.landing), mine: st.items.filter((x) => x.mine && !x.landing).length, opened: st.items.filter((x) => x.opened).length, view: st.view, owner: st.owner });
    }
    // 对齐整秒：每次在“剩余毫秒数”刚跨过整千之后 8ms 跳，倒数和零点都不会晚最多 1 秒（setInterval 1000 和整秒不对齐）
    (function loop() { if (!st.after) tick(); const ms = T.target() - T.now(); setTimeout(loop, ms > 0 ? (ms % 1000) + 8 : 1000); })();

    function open() {
      fws.length = 0; if (dirty) wakeFrame(); st.busy = false; st.onPad = null; st.armed = false; $('#nametag').hidden = true; if (T.depot) $('#depotSheet').hidden = true; $('#cardWrap').hidden = true;
      // A midnight refresh should not dismiss an in-progress letter.
      if (st.view !== 'friend') $('#sheetWrap').hidden = true;
      stage.classList.toggle('is-after', st.after);
      st.items.forEach((it) => delete it.fresh);
      renderTubes(false); tick();
      if (!st.after) { setPose('idle'); return; }
      setPose('cheer');
      const n = st.items.length, gap = Math.max(170, Math.min(520, 4200 / n));
      // 先把筒摆成“未放”的样子，再一束束升空
      tubesEl.querySelectorAll('.tube').forEach((g) => g.classList.remove('spent'));

    }

    // ---------- 点一支筒：先亮出是谁的，再升空、炸开、送上祝福 ----------
    stage.insertAdjacentHTML('beforeend', '<div class="nametag" id="nametag" hidden></div>');
    function showTag(i, keep) {
      const it = st.items[i], can = st.view === 'owner' || it.mine, at = tubeTop(i), tag = $('#nametag');
      tag.textContent = t('tag', { name: can ? it.name : t('aFriend') });
      // 名牌挂在整支筒（连同引信火花）的上方，不挡住筒顶
      const top = T.depot && T.pad.top ? padPoint(T.pad.top).y : at.y;
      tag.style.left = clamp(at.x / W) * 100 + '%'; tag.style.top = top + 'px'; tag.hidden = false; tag.classList.toggle('keep', !!keep);
      tag.style.animation = 'none'; void tag.offsetWidth; tag.style.animation = '';
      clearTimeout(showTag.t); if (!keep) showTag.t = setTimeout(() => (tag.hidden = true), 1900);
    }
    function fire(i) {
      const it = st.items[i]; if (!it) return;
      if (T.depot) {
        if (st.view !== 'owner') return it.mine ? openCard(i) : toast(t('onlyOwner', { owner: st.owner }));
        if (!st.after) { sealed(i); return toast(t(T.now() >= T.target() ? 'sayUnsealing' : 'waitZero')); } // 本机已到零点、后台还没回话：说“正在解封”
        if (st.busy) return;
        if (it.opened) return openCard(i); // 放过的不再重放，只把祝福重新拿出来看
        T.warmBloom?.(it,i); st.onPad = i; st.armed = true; fws.length = 0; renderTubes(); tick(); showTag(i, true); buzz(12);
        return;
      }
      if (fws.some((x) => x.i === i)) return;
      showTag(i); buzz(12);
      launch(i, 750); const f = fws[fws.length - 1]; f.auto = true; f.dur = 1350;
    }
    // 零点前点筒：筒晃一下，冒出一枚小封条“零点启封”
    function sealed(i) {
      const b = document.querySelector(`#depotRow .dp[data-i="${i}"]`); if (!b) return; buzz(10);
      const art = b.querySelector('.dp-art'); if (art.animate) art.animate([{ transform: 'none' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      b.querySelectorAll('.dp-seal').forEach((x) => x.remove());
      const sl = document.createElement('span'); sl.className = 'dp-seal'; sl.textContent = t('sealTag'); b.append(sl); setTimeout(() => sl.remove(), 1400);
    }
    function ignite() {
      const i = st.onPad; if (i == null || !st.armed) return;
      st.armed = false; st.busy = true; st.ignitedAt = performance.now(); tick(); setTimeout(() => ($('#nametag').hidden = true), 500);
      launch(i, 250); const f = fws[fws.length - 1]; f.auto = true; f.dur = 1350;
    }

    // ---------- 点天上的烟花看祝福 ----------
    function scheduleCard(f,delay) {
      clearTimeout(f.cardTimer);
      f.cardTimer=setTimeout(()=>{
        if (!f.out && fws.includes(f) && $('#cardWrap').hidden) openCard(f.i);
      },delay);
    }
    // Size a Chinese wish so its longest phrase fits on one line, measured in the lettering actually shown.
    function fitLines(m) {
      const text = m.textContent; m.textContent = text; m.style.fontSize = '';
      const base = parseFloat(getComputedStyle(m).fontSize) || 23, room = m.clientWidth;
      const segs = text.match(/[^，。！？、；：」,.!?;:\s]+[，。！？、；：」,.!?;:\s]*/g) || [text];
      const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;white-space:nowrap;visibility:hidden'; m.append(probe);
      const widths = segs.map((x) => { probe.textContent = x.trim(); return probe.offsetWidth + 1; });
      const size = Math.max(17, Math.min(base, Math.floor(base * room / Math.max(...widths) * 2) / 2));
      m.style.fontSize = size + 'px';
      const long = segs.map((x) => { probe.textContent = x.trim(); return probe.offsetWidth > room; });
      probe.remove();
      if (!long.includes(true)) return;
      // Still too long at the smallest size: only that phrase may break between characters.
      let at = 0; m.textContent = '';
      segs.forEach((x, n) => {
        const from = text.indexOf(x, at);
        m.append(text.slice(at, from));
        if (long[n]) { const s = document.createElement('span'); s.className = 'c-long'; s.textContent = x; m.append(s); }
        else m.append(x);
        at = from + x.length;
      });
      m.append(text.slice(at));
    }
    function openCard(i) {
      const flight=fws.find(f=>f.i===i);
      if (flight?.out || !st.items[i]) return;
      if (flight) clearTimeout(flight.cardTimer);
      const it = st.items[i], can = st.view === 'owner' || it.mine;
      $('#cardBody').innerHTML = T.card(it, can, T.inks[it.ink]);
      // 刚放完的这支是“收下祝福”；重看已放的、朋友看自己写的，只是“收起”
      const cb = $('#cardClose'); cb.dataset.t = st.busy && st.view === 'owner' ? 'keepCard' : 'close'; cb.textContent = t(cb.dataset.t);
      const w = $('#cardWrap'); w.classList.remove('finale'); w.classList.toggle('fresh', !!st.busy); w.hidden = false;
      // 中文祝福：按最长的一句（到标点为止）缩字号，让它一行放得下（最小 17px），配合 CSS 只在标点后换行，“火锅”不被拆开。英文不处理
      document.querySelectorAll('#cardBody :is(.c-msg,.c-from)').forEach((el) => window.NYS_WORKSHOP?.dress(el));
      const m = $('#cardBody .c-msg');
      if (m && can && /[\u3400-\u9fff]/.test(m.textContent)) {
        fitLines(m);
        // The brush lettering may still be on its way, and it is wider than the stand-in font.
        window.NYS_WORKSHOP?.printable(m.textContent).then(() => m.isConnected && fitLines(m));
      }
      buzz(15); tick();
    }
    // 全放完：一张写满署名的收尾卡，和祝福卡同一个位置
    function openFinale() {
      if (!T.finale || !st.items.length || st.view !== 'owner') return;
      $('#cardBody').innerHTML = T.finale(st.items); const cb = $('#cardClose'); cb.dataset.t = 'close'; cb.textContent = t('close');
      const w = $('#cardWrap'); w.classList.remove('fresh'); w.classList.add('finale'); w.hidden = false; buzz(15); tick();
      // 每页第一次打开收尾卡：划过三颗流星（不放烟花，也不放一群孔明灯）
      if (!openFinale.lit && window.SkyMotion && SkyMotion.cheer) { openFinale.lit = true; SkyMotion.cheer(); }
    }
    // 收下祝福：仓库模式下这束烟花散去，筒记为“已放”，可以点下一支
    function closeCard() {
      const w = $('#cardWrap'); if (w.hidden) return; w.hidden = true; w.classList.remove('fresh', 'finale');
      if (!T.depot) return tick();
      // 只是重看一支已放的（或朋友看自己那支）：关掉卡片就好，别动发射台上待命的筒
      if (!st.busy) return tick();
      const now = performance.now(); fws.forEach((f) => { if (!f.out) f.out = now; });
      wakeFrame();
      if (st.onPad != null && st.items[st.onPad] && !st.items[st.onPad].opened) { st.items[st.onPad].opened = true; if (T.opened) T.opened(st.items[st.onPad]); }
      setTimeout(() => {
        for (let k = fws.length - 1; k >= 0; k--) if (fws[k].out) fws.splice(k, 1);
        st.onPad = null; st.busy = false;
        const next = st.items.findIndex((x) => !x.opened);
        if (next >= 0) return fire(next);              // 下一支自动上发射台，主人只剩“按住”这一步
        renderTubes(); tick();
        if (st.items.length) setTimeout(()=>{ if ($('#cardWrap').hidden && !st.armed && !st.busy && st.items.every(it=>it.opened)) openFinale(); }, 450); // 全放完：收尾卡
      }, 650);
    }
    $('#cardClose').addEventListener('click', closeCard);
    $('#cardWrap').addEventListener('click', (e) => { if (e.target.id === 'cardWrap' && !st.busy) closeCard(); }); // 刚放完的那张只能点按钮收下，免得误触
    if (T.depot) {
      $('#depot').addEventListener('click', (e) => { if (e.target.closest('.depot-finale')) return openFinale(); const b = e.target.closest('.dp'); if (b) { audio(); return fire(+b.dataset.i); } if (e.target.closest('.depot-all')) depotSheet(true); });
      $('#depotSheet').addEventListener('click', (e) => { const b = e.target.closest('.dp'); if (b) { audio(); depotSheet(false); return fire(+b.dataset.i); } if (e.target.id === 'depotSheet' || e.target.id === 'dsClose') depotSheet(false); });
    }
    stage.addEventListener('click', (e) => {
      if (e.target.closest('button, .sheet, .card, textarea, input')) return;
      const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = null, bd = 1e9;
      for (const f of fws) { if (!f.burst) continue; const d = Math.hypot(f.tx - x, f.ty - y); if (d < f.R * 0.95 && d < bd) { bd = d; best = f; } }
      if (best) return openCard(best.i);
      const tg = st.after && e.target.closest && e.target.closest('.tube');
      if (tg) { const i = +tg.dataset.i, f = fws.find((x) => x.i === i);
        if (!f) return fire(i);
        if (f.burst && !f.out) { f.flash = performance.now(); tg.classList.remove('fired'); void tg.getBoundingClientRect(); tg.classList.add('fired'); return scheduleCard(f,380); }
        return; }
    });

    // Only a direct tap on the cub counts. Never hit-test through a sheet.
    const cub=stage.querySelector('.sprites .nian');
    if(cub){
      const reduce=matchMedia('(prefers-reduced-motion: reduce)');
      let lastPet=-Infinity,combo=0,hop;
      function pet(){
        const now=performance.now();
        if(st.arming||st.busy||now-lastPet<32||!$('#cardWrap').hidden)return;
        combo=now-lastPet<1050?(combo+1)%3:0;
        lastPet=now;
        sound?.cue('nian',combo);
        buzz(8);
        if(!cub.animate)return;
        hop?.cancel();
        hop=cub.animate(reduce.matches?[{opacity:.72},{opacity:1}]:[
          {transform:'none'},
          {transform:'scale(1.04,.94)',offset:.18},
          {transform:'translateY(-'+[4,7,11][combo]+'px)',offset:.47},
          {transform:'scale(1.025,.98)',offset:.82},
          {transform:'none'}
        ],{duration:reduce.matches?130:360,easing:'ease-out'});
        if(reduce.matches)return;
        const rays=combo===2?[[-48,-7],[-30,-29],[0,-38],[28,-28],[45,-9]]:[[combo?27:-27,-22]];
        rays.forEach(([dx,dy],i)=>{
          const star=document.createElementNS('http://www.w3.org/2000/svg','path');
          star.setAttribute('d','M0 -7 Q1 -1 6 0 Q1 1 0 7 Q-1 1 -6 0 Q-1 -1 0 -7Z');
          star.setAttribute('fill',i%2?'#f2e6cf':'#f6ba46');
          star.setAttribute('pointer-events','none');
          cub.parentNode.append(star);
          const fx=star.animate([
            {transform:'translate(0,-111px) scale(.25)',opacity:0},
            {transform:'translate('+dx*.75+'px,'+(-111+dy*.75)+'px)',opacity:1,offset:.4},
            {transform:'translate('+dx+'px,'+(-109+dy)+'px) scale(.5)',opacity:0}
          ],{duration:540,easing:'ease-out'});
          fx.onfinish=fx.oncancel=()=>star.remove();
        });
      }
      cub.addEventListener('click',e=>{e.stopPropagation();pet()});
      cub.addEventListener('keydown',e=>{
        if(e.key!=='Enter'&&e.key!==' ')return;
        e.preventDefault();
        if(!e.repeat)pet();
      });
    }

    // ---------- 朋友放烟花 ----------
    const pick = { ink: 0, shape: 'ju' };
    // 三问选出的烟花有六种，花型按钮只有三个：文字里还留着那三个答案时，对应的按钮画成他真正选的那一种
    let shapesKey = '';
    function drawShapes() {
      const msg = $('#msg').value, art = SHAPES.map((s) => (T.shapeArt && T.shapeArt(msg, s)) || '');
      const key = [t('shapeLabel'), pick.shape, ...art].join('|'); if (key === shapesKey) return; shapesKey = key;
      $('#shapes').innerHTML = SHAPES.map((s, i) => `<button class="shape-sw${s === pick.shape ? ' on' : ''}" data-s="${s}">${T.shapeIcon ? T.shapeIcon(s, art[i]) : ''}<span>${t('shape_' + (art[i] || s))}</span></button>`).join('');
    }
    function openSheet() {
      const d = T.draft && T.draft.get();
      if (d && !$('#msg').value) { $('#msg').value = d.msg || ''; $('#sign').value = d.name || ''; if (d.ink != null) pick.ink = d.ink; if (d.shape) pick.shape = d.shape; }
      $('#inks').innerHTML = T.inks.map((k, i) => T.inkIcon ? `<button class="ink-sw pic${i === pick.ink ? ' on' : ''}" data-i="${i}">${T.inkIcon(k, i)}<span>${k.name}</span></button>` : `<button class="ink-sw${i === pick.ink ? ' on' : ''}" data-i="${i}" style="--c:${k.css}" aria-label="${k.name}"></button>`).join('');
      renderQuick(); countMsg();
      if (sending) lockLetter(true);
      $('#sheetWrap').hidden = false;
    }
    $('#inks').addEventListener('click', (e) => { const b = e.target.closest('.ink-sw'); if (sending || !b) return; pick.ink = +b.dataset.i; buzz(8); saveDraft(); $('#inks').querySelectorAll('.ink-sw').forEach((x) => x.classList.toggle('on', x === b)); });
    $('#shapes').addEventListener('click', (e) => { const b = e.target.closest('.shape-sw'); if (sending || !b) return; pick.shape = b.dataset.s; buzz(8); saveDraft(); drawShapes(); });
    $('#sheetWrap').addEventListener('click', (e) => { if (!sending && (e.target.id === 'sheetWrap' || e.target.id === 'sheetClose')) e.currentTarget.hidden = true; });

    function addItem(item) {
      st.items.push(item); const i = st.items.length - 1;
      if (st.after) { item.fresh = true; renderTubes(true); tick(); fws.forEach(place); if (!T.depot) setTimeout(() => launch(i, 0), 650); else setPose('ears', 1500); }
      else { renderTubes(true); tick(); setPose('ears', 1500); }
    }
    const HOLD = 1300, fuse = $('#fuse');
    let holding = false, raf, holdT, buzzT, t0;
    function holdStart(e) {
      e.preventDefault();
      if (!$('#msg').value.trim()) { msgErr(t('needMsg')); return; }
      holding = true; t0 = performance.now(); fuse.classList.add('burning'); fuse.querySelector('span').textContent = t('burning');
      fizz(true); buzzT = setInterval(() => buzz(12), 150);
      const step = (now) => { const p = clamp((now - t0) / HOLD); fuse.style.setProperty('--p', p); if (holding && p < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
      holdT = setTimeout(holdDone, HOLD);
    }
    function holdEnd() {
      if (!holding) return; holding = false; cancelAnimationFrame(raf); clearTimeout(holdT); clearInterval(buzzT); fizz(false);
      fuse.classList.remove('burning'); fuse.style.setProperty('--p', 0); fuse.querySelector('span').textContent = t('putIn');
    }
    let sending = false;
    function lockLetter(locked) {
      const sheet = $('#sheetWrap');
      sheet.setAttribute('aria-busy', String(locked));
      sheet.querySelectorAll('button, textarea, input').forEach(control => {
        control.disabled = locked;
      });
      fuse.querySelector('span').textContent = t(locked ? 'sending' : 'putIn');
    }
    async function holdDone(ready,origin) {
      if (!holding) return; holdEnd();
      if (sending) return;
      const draft = ready || { name: $('#sign').value.trim(), msg: $('#msg').value.trim(), ink: pick.ink, shape: pick.shape };
      if (!ready) saveDraft();
      sending = true; lockLetter(true);
      const slowT = setTimeout(() => (fuse.querySelector('span').textContent = t('sendingSlow')), 3000); // 网慢：3 秒后告诉他还在放，不是卡住了
      let res; try { res = await T.add(draft); } catch (e) { res = { error: 'network' }; }
      clearTimeout(slowT); sending = false; lockLetter(false);
      if (!res || res.error) {
        const er = (res && res.error) || 'network';
        if (ready) return t(er === "network" ? "err_network_kept" : "err_"+er);
        if (/^(message_required|too_long|blocked)$/.test(er)) return msgErr(t('err_' + er));
        return toast(t(er === 'network' ? 'err_network_kept' : 'err_' + er), 3600);
      }
      buzz([40, 30, 60]);
      if (T.draft) T.draft.set(null);
      const count = res.count != null ? res.count : st.count + 1; // 落地以后才算进“已有 N 位朋友”，飞的时候标题不跳
      const from = origin || (() => { const im = $('#inks .ink-sw.on img'); return im ? im.getBoundingClientRect() : null; })(); // 先记下面板里那支筒的位置
      $('#sheetWrap').hidden = true; $('#msg').value = ''; $('#sign').value = ''; countMsg(); stage.querySelectorAll('#quick button').forEach((x) => x.classList.remove('on'));
      if (res.notice) toast(res.notice, 6000);
      // landing：筒还在飞，先不算“已经放了”（按钮、标题、“我的”都等落地以后再变）
      // A background read may have received the same receipt before this POST returned.
      if (res.item.id && st.items.some(it => it.id === res.item.id)) {
        st.count = Math.max(st.count, count);
        tick();
        return;
      }
      addItem(Object.assign({ mine: true, landing: 1 }, res.item));
      flyIn(from, st.items.length - 1, () => { setPose('cheer', 1800); }, () => { st.count = count; });
    }
    // 放进仓库：筒从面板里它原来的位置飞起，划一道弧落进仓库自己的格子，落地压扁一下再弹回
    // 时间线：0–640ms 筒飞、仓库那格空着、按钮不变；落地压扁弹回 + 年兽欢呼；再过 0.18 秒“我的”出现、标题和按钮一起换，按钮轻轻弹一下
    function flyIn(from, i, onLand, onSettle) {
      const it = st.items[i];
      const settle = () => { if (it) delete it.landing; if (onSettle) onSettle(); renderTubes(); tick(); };
      const slot = $(`#depotRow .dp[data-i="${i}"]`), art = slot && slot.querySelector('.dp-art');
      if (!art || !from || !stage.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { settle(); if (onLand) onLand(); return; }
      const to = art.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const fly = document.createElement('div'); fly.className = 'fly-tube'; fly.innerHTML = T.tubeIcon(it, i);
      fly.style.cssText = `left:${to.left - sr.left}px;top:${to.top - sr.top}px;width:${to.width}px;height:${to.height}px`;
      stage.append(fly); slot.classList.remove('new');
      const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2), k = from.width / to.width;
      const a = fly.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(${k})` },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 90}px) scale(${k * 1.15}) rotate(-12deg)`, offset: 0.45 },
        { transform: 'none' },
      ], { duration: 640, easing: 'cubic-bezier(.35, .05, .35, 1)' });
      a.onfinish = a.oncancel = () => {
        fly.remove(); if (it) it.landing = 2; renderTubes(); // 落地：筒出现，名字先不出
        const a2 = $(`#depotRow .dp[data-i="${i}"] .dp-art`);
        if (a2 && a2.animate) a2.animate([{ transform: 'scale(1.12, .84)' }, { transform: 'scale(.94, 1.08)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
        buzz(20); if (onLand) onLand();
        setTimeout(() => {
          settle();
          const b = $('#mainBtn'); if (b.animate) b.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
        }, 180);
      };
    }
    if (T.depot) { // 朋友只是把筒放进仓库，不会当场炸，所以点一下就行；“按住点燃”留给主人放烟花
      fuse.addEventListener('click', () => { if (!$('#msg').value.trim()) return msgErr(t('needMsg')); holding = true; holdDone(); });
    } else {
      fuse.addEventListener('pointerdown', holdStart);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => fuse.addEventListener(ev, holdEnd));
      fuse.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    // 主人：筒上了发射台以后，按住底部按钮点燃引信，烧完才升空
    const ARM = 1000, mb = $('#mainBtn'); let arming = false, armRaf, armT, armBuzz, armT0;
    function armEnd(e) {
      if (!arming) return;
      const released=e?.type==='pointerup'||e?.type==='keyup';
      const ok=!e || (released && performance.now()-armT0>=ARM);
      arming=false; st.arming=false;
      cancelAnimationFrame(armRaf); clearTimeout(armT); clearInterval(armBuzz); fizz(false);
      mb.classList.remove('burning'); mb.style.setProperty('--p',0);
      stage.classList.remove('arming','arming-late'); stage.style.setProperty('--fp',0);
      if(T.fuse)T.fuse(ok?1:0);
      if(ok){buzz([40,30,60]);ignite();}
      else {tick();toast(t('holdLonger'));setPose('ears',700);}
    }
    function armStart(e) {
      if (!(T.depot && st.armed) || arming) return; e.preventDefault(); audio();
      arming = true; st.arming = true; armT0 = performance.now(); tick(); mb.classList.add('burning'); stage.classList.add('arming'); fizz(true); armBuzz = setInterval(() => buzz(12), 150);
      // 引信在筒上烧：火星越按越大，最后 40% 筒本身微微抖；按钮里的进度条留着作辅助
      const step = (now) => { const p = clamp((now - armT0) / ARM); mb.style.setProperty('--p', p); stage.style.setProperty('--fp', p.toFixed(3)); if (T.fuse) T.fuse(p); stage.classList.toggle('arming-late', p > 0.6); if (arming) armRaf = requestAnimationFrame(step); };
      armRaf = requestAnimationFrame(step);
      armT = setTimeout(armEnd, ARM);
    }
    mb.addEventListener('pointerdown', armStart);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => mb.addEventListener(ev, armEnd));
    document.addEventListener('visibilitychange',e=>{if(document.hidden){heldKey='';armEnd(e);}});
    mb.addEventListener('contextmenu', (e) => e.preventDefault());
    // 键盘：按住回车或空格等于按住按钮
    let heldKey = '';
    mb.addEventListener('keydown', (e) => { if ((e.key !== 'Enter' && e.key !== ' ') || !st.armed) return; e.preventDefault(); if (e.repeat || heldKey) return; heldKey = e.key; armStart(e); });
    mb.addEventListener('keyup', (e) => { if (e.key !== heldKey) return; e.preventDefault(); heldKey = ''; armEnd(e); });
    mb.addEventListener('blur', (e) => { heldKey = ''; armEnd(e); });

    let toastT;
    // 提示：年兽看得见时由年兽说（T.speak）；被面板/卡片挡住时才出一张纸条
    function toast(s, ms) { if (T.speak && T.speak(s, ms)) { $('#toast').hidden = true; return; } const el = $('#toast'); el.textContent = s; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), ms || 2400); }
    $('#mainBtn').addEventListener('click', () => {
      if (st.busy || (st.ignitedAt && performance.now() - st.ignitedAt < 800)) return; // 刚按住点燃、松手时的那下点击不算
      audio(); if (T.depot && st.armed) return;
      if (T.main && T.main(st) === false) return; // 页面自己处理：主人邀请朋友、朋友去开自己的夜空、首页开夜空
      openSheet();
    });

    resize();
    // 页面拿到数据后调 load()；切语言后调 relabel()
    function load(d) {
      const changed = st.view !== d.view || st.after !== !!d.after;
      st.view = d.view; st.owner = d.owner; st.count = d.count || 0; st.items = d.items;
      // 身份、零点前后没变（比如每 30 秒的刷新）或者正在放烟花：只更新仓库，不关掉正在写的面板
      if (!changed || st.busy || st.armed) { renderTubes(); tick(); return; }
      st.after = !!d.after; open();
    }
    function relabel() {
      document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
      document.querySelectorAll('[data-tp]').forEach((el) => (el.placeholder = t(el.dataset.tp)));
      if (!$('#sheetWrap').hidden) openSheet();
      renderTubes(); tick();
    }
    open();
    function sendSign(draft,origin) {
      holding=true;
      return holdDone(draft,origin);
    }
    function customize(draft) {
      if(draft){
        Object.assign(pick,{ink:draft.ink,shape:draft.shape});
        $('#msg').value=draft.msg;
        saveDraft();
      }
      openSheet();
    }
    return { sendSign, customize, st, load, relabel, toast, tick, audio, openSheet, openFinale, fire, closeSheet: () => ($('#sheetWrap').hidden = true) };
  };
})();
