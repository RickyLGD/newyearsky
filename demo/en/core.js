// My New Year Sky · 风格样张共用引擎（v2）
// 每个风格页面自己写版式、场景和烟花画法，然后调用 startSky(theme)。
(function () {
  const TARGET = Date.UTC(2026, 11, 31, 16, 0, 0); // Beijing time 2027-01-01 00:00
  const SAMPLES = [
    ['Jay', 'May every deadline be finished early this year!'], ['Lulu', 'Let us visit the ocean together in 2027!'], ['Cheng', 'Sleep well, eat well, and keep in touch.'],
    ['Mia', 'Thinking of you from London!'], ['Wang', 'Wishing you a year of good fortune!'], ['Dodo', 'Thank you for being there all year.'],
    ['Cat', 'May the new year treat you kindly.'], ['Jane', 'May all your 8 a.m. classes be canceled!'], ['Kev', 'See you this summer. It is a promise!'], ['Orange', 'Here is to another year of friendship in 2027!'],
  ];
  const SHAPES = ['ju', 'xin', 'xing'];
  const SHAPE_NAME = { ju: 'Bloom', xin: 'Heart', xing: 'Star' };
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const back = (p) => { const c = 1.9; p = clamp(p) - 1; return 1 + (c + 1) * p * p * p + c * p * p; };

  // ---------- Shape：给定角度返回半径（0–1），三种烟花都用它 ----------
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

  // ---------- 年兽：舞狮头造型。只给形状和类名，Color / 线条由各风格的 CSS 决定 ----------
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
    if (!soundOn) return null;
    if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); master = ac.createGain(); master.gain.value = 0.45; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.25; master.connect(lim).connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    // 第一次有声音时，趁空闲先把噪声和回响备好，免得第一支烟花升空时卡一下
    if (!audio.warm) { audio.warm = true; setTimeout(() => { try { noise(); space(); } catch (e) {} }, 30); }
    return ac.state === 'running' ? ac : null;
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
    bang(t, 1, 1.9 + R() * 0.3);
  }
  let sizzle;
  function fizz(on) { if (on) { if (!audio()) return; const n = noise(3), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 3200; g.gain.value = 0.05; n.loop = true; n.connect(f).connect(g).connect(master); n.start(); sizzle = n; } else if (sizzle) { try { sizzle.stop(); } catch (e) {} sizzle = null; } }
  let touched = false;
  addEventListener('pointerdown', () => (touched = true), { capture: true });
  function buzz(p) { if (!touched) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

  // ================= 主程序 =================
  window.Sky = { shapeR, nian, clamp, back, SHAPE_NAME };
  window.startSky = function (T) {
    const $ = (s) => document.querySelector(s);
    const stage = $('#stage'), cv = $('#fx'), ctx = cv.getContext('2d');
    const embedded = window.self !== window.top;
    const guided = embedded && new URLSearchParams(location.search).has('guided');
    stage.classList.toggle('guided', guided);
    const st = { view: guided ? 'friend' : 'owner', after: false, items: [], owner: 'Zhou' };
    const mk = (k) => ({ name: SAMPLES[k % 10][0], msg: SAMPLES[k % 10][1], ink: k % T.inks.length, shape: SHAPES[k % 3] });
    const seed = (n) => { st.items = []; for (let k = 0; k < n; k++) st.items.push(mk(k)); };
    seed(guided ? 0 : (+new URLSearchParams(location.search).get('n') || 6));

    stage.insertAdjacentHTML('beforeend', `
      <div class="sheet-wrap" id="sheetWrap" hidden><div class="sheet">
        <button type="button" class="sheet-close" id="sheetClose" aria-label="Close wish form">×</button>
        <h2>${T.sheetTitle || 'Leave a firework'}</h2>
        <div class="row"><label>${T.inkLabel || 'Color'}</label><div class="inks" id="inks"></div></div>
        <div class="row"><label>Shape</label><div class="shapes" id="shapes"></div></div>
        <div class="quick" id="quick" aria-label="Sample wishes"><button type="button">Wishing you great fortune!</button><button type="button">Land your dream offer!</button><button type="button">Be happy every day!</button><button type="button">Stay healthy and strong!</button><button type="button">May everything go well!</button><button type="button">Ace every exam this year!</button><button type="button">Get rich this year!</button><button type="button">Find your special someone!</button></div>
        <label for="msg">Your wish</label><textarea id="msg" maxlength="60" rows="3" placeholder="Tap a wish above or write your own (up to 60 characters)"></textarea>
        <label for="sign">Your name <small>(optional)</small></label><input id="sign" maxlength="12" placeholder="Name or nickname">
        <button class="fuse" id="fuse"><i></i><span>${T.depot ? 'Save my wish' : 'Hold to ignite'}</span></button>
      </div></div>
      <div class="card-wrap" id="cardWrap" hidden><div class="card"><div class="card-body" id="cardBody"></div><button class="card-close" id="cardClose">Close wish</button></div></div>
      <div class="toast" id="toast" hidden></div>`);
    // Sample wishes: tap to fill the box, then edit if you like
    stage.querySelector('#quick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const m = stage.querySelector('#msg'); m.value = b.textContent; m.focus(); });
    if (T.depot) stage.insertAdjacentHTML('beforeend', '<div class="depot" id="depot"><div class="depot-head" id="depotHead"></div><div class="depot-row" id="depotRow"></div></div><div class="sheet-wrap depot-sheet-wrap" id="depotSheet" hidden><div class="depot-sheet"><div class="ds-head"><b id="dsTitle"></b><button id="dsClose">Close</button></div><div class="ds-grid" id="dsGrid"></div></div></div>');
    if (!embedded) {
      document.body.insertAdjacentHTML('beforeend', `<div class="proto">
        <button data-view="owner">Owner view</button><button data-view="friend">Friend view</button>
        <button data-after="0">Before midnight</button><button data-after="1">After midnight</button><button data-act="demo">Auto demo</button></div>`);
    } else document.body.classList.add('embedded');

    // ---------- 尺寸 ----------
    let W = 0, H = 0;
    function resize() {
      const r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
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
        const label = !st.after ? (it.mine && st.view === 'friend' ? 'Mine' : 'Ready') : (st.view === 'owner' ? it.name : it.mine ? 'Mine' : 'Friend');
        return `<button class="dp${it.opened ? ' done' : ''}${st.onPad === i ? ' out' : ''}${dropLast && i === st.items.length - 1 ? ' new' : ''}" data-i="${i}"><span class="dp-art">${T.tubeIcon(it, i)}</span><span class="dp-name">${escH(label)}</span></button>`;
      }).join('');
    }
    function renderDepot(dropLast) {
      const row = $('#depotRow'), html = depotItems(dropLast), many = st.view === 'owner' && st.items.length > (T.depotFit || 7);
      row.innerHTML = html; $('#depot').classList.toggle('many', many);
      if (dropLast) { const el = row.querySelector('.dp.new'); if (el) row.scrollLeft = Math.max(0, el.offsetLeft - row.clientWidth / 2); }
      if (!$('#depotSheet').hidden) { $('#dsGrid').innerHTML = html; $('#dsTitle').textContent = `Firework collection · ${st.items.length}`; }
    }
    function depotSheet(show) {
      const w = $('#depotSheet'); w.hidden = !show;
      if (show) { $('#dsGrid').innerHTML = depotItems(false); $('#dsTitle').textContent = `Firework collection · ${st.items.length}`; }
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
    function tubeTop(i) {
      if (T.depot) { const pt = tubesEl.ownerSVGElement.createSVGPoint(); pt.x = T.pad.x; pt.y = T.pad.y - (T.pad.h || 34) * (T.pad.s || 1); const q = pt.matrixTransform(tubesEl.getScreenCTM()), b = stage.getBoundingClientRect(); return { x: q.x - b.left, y: q.y - b.top }; }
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
      const it = st.items[i], from = tubeTop(i);
      let s = (i + 1) * 7919; const rnd = []; for (let k = 0; k < 64; k++) { s = (s * 9301 + 49297) % 233280; rnd.push(s / 233280); }
      const n = st.items.length, scale = Math.min(W, 420) / 390;
      const f = { i, item: it, shape: it.shape, color: T.inks[it.ink].css, color2: T.inks[(it.ink + 1) % T.inks.length].css, sx: from.x, sy: from.y, born: performance.now() + delay, dur: 950, rnd,
        R0: (T.R || 44) * scale * (0.88 + 0.24 * rnd[7]), data: {} };
      f.at = (u) => { u = clamp(u); const e = 1 - Math.pow(1 - u, 2.4); return [f.sx + (f.tx - f.sx) * Math.pow(e, 1.8), f.sy + (f.ty - f.sy) * e]; };
      place(f); fws.push(f);
    }
    // 没有烟花时不重画画布：画布一变，整片带滤镜的版画都要重新合成，手机上会很卡
    let dirty = true;
    // 炸开时画面一震。用 Web Animations 直接动，不用强制整页重新排版（那会在炸开那一帧卡一下）
    const frameEl = stage.querySelector('.frame');
    function shake() {
      if (frameEl && frameEl.animate) frameEl.animate([{ transform: 'none' }, { transform: 'translate(1.5px, 2px)', offset: 0.2 }, { transform: 'translate(-1px, -1px)', offset: 0.5 }, { transform: 'none' }], { duration: 280, easing: 'ease-out' });
    }
    function frame(now) {
      if (!fws.length) { if (dirty) { ctx.clearRect(0, 0, W, H); dirty = false; } requestAnimationFrame(frame); return; }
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
        if (!f.started) { f.started = true; whoosh(f.dur / 1000); const g = tubesEl.querySelector(`.tube[data-i="${T.depot ? f.i : f.i % MAX}"]`); if (g) { g.classList.add('fired'); setTimeout(() => g.classList.add('spent'), 500); } }
        const q = Math.min(p, 1), [rx, ry] = f.at(q);
        T.rocket(ctx, f, q, rx, ry, f.at);
        if (p >= 1) { f.burst = f.born + f.dur; if (f.auto) setTimeout(() => { if (fws.includes(f)) openCard(f.i); }, 1100); boom(); buzz(25); shake(); }
      }
      requestAnimationFrame(frame);
    }

    // ---------- 状态刷新 ----------
    function setPose(p, ms) {
      document.querySelectorAll('.nian').forEach((n) => (n.dataset.pose = p));
      clearTimeout(setPose.t); if (ms) setPose.t = setTimeout(() => setPose(st.after ? 'cheer' : 'idle'), ms);
    }
    function tick() {
      let ms = TARGET - Date.now(); if (ms < 0) ms = 0;
      const s = Math.floor(ms / 1000), p2 = (v) => String(v).padStart(2, '0');
      T.tick({ guided, demoOn, d: String(Math.floor(s / 86400)), h: p2(Math.floor((s % 86400) / 3600)), m: p2(Math.floor((s % 3600) / 60)), s: p2(s % 60), after: st.after, n: st.items.length, armed: !!st.armed, busy: !!st.busy, mine: st.items.filter((x) => x.mine).length, opened: st.items.filter((x) => x.opened).length, view: st.view, owner: st.owner });
      document.querySelectorAll('.proto [data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === st.view));
      document.querySelectorAll('.proto [data-after]').forEach((b) => b.classList.toggle('on', (b.dataset.after === '1') === st.after));
      const d = document.querySelector('.proto [data-act="demo"]'); if (d) d.classList.toggle('on', demoOn);
    }
    setInterval(() => { if (!st.after) tick(); }, 1000);

    function open() {
      fws.length = 0; st.busy = false; st.onPad = null; st.armed = false; $('#nametag').hidden = true; if (T.depot) $('#depotSheet').hidden = true; $('#cardWrap').hidden = true; $('#sheetWrap').hidden = true;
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
      tag.textContent = T.tag ? T.tag(it, can) : (can ? it.name : 'A friend') + '’s firework';
      tag.style.left = clamp(at.x / W) * 100 + '%'; tag.style.top = at.y + 'px'; tag.hidden = false; tag.classList.toggle('keep', !!keep);
      tag.style.animation = 'none'; void tag.offsetWidth; tag.style.animation = '';
      clearTimeout(showTag.t); if (!keep) showTag.t = setTimeout(() => (tag.hidden = true), 1900);
    }
    function fire(i) {
      const it = st.items[i]; if (!it) return;
      if (T.depot) {
        if (st.view !== 'owner') return it.mine ? openCard(i) : toast(`Only ${st.owner} can launch these fireworks.`);
        if (!st.after) return toast('Wait until midnight to launch.');
        if (st.busy) return;
        if (it.opened) return openCard(i); // 放过的不再重放，只把祝福重新拿出来看
        st.onPad = i; st.armed = true; fws.length = 0; renderTubes(); tick(); showTag(i, true); buzz(12);
        return;
      }
      if (fws.some((x) => x.i === i)) return;
      showTag(i); buzz(12);
      launch(i, 750); const f = fws[fws.length - 1]; f.auto = true; f.dur = 1350;
    }
    function ignite() {
      const i = st.onPad; if (i == null || !st.armed) return;
      st.armed = false; st.busy = true; st.ignitedAt = performance.now(); tick(); setTimeout(() => ($('#nametag').hidden = true), 500);
      launch(i, 250); const f = fws[fws.length - 1]; f.auto = true; f.dur = 1350;
    }

    // ---------- 点天上的烟花看祝福 ----------
    function openCard(i) {
      const it = st.items[i], can = st.view === 'owner' || it.mine;
      $('#cardBody').innerHTML = T.card(it, can, T.inks[it.ink]);
      $('#cardWrap').hidden = false; $('#cardClose').focus({preventScroll:true}); buzz(15);
    }
    // Receive wish：仓库模式下这束烟花散去，筒记为“已放”，可以点下一支
    function closeCard() {
      const w = $('#cardWrap'); if (w.hidden) return; w.hidden = true;
      if (!T.depot) return;
      const now = performance.now(); fws.forEach((f) => { if (!f.out) f.out = now; });
      if (st.onPad != null && st.items[st.onPad]) st.items[st.onPad].opened = true;
      setTimeout(() => { for (let k = fws.length - 1; k >= 0; k--) if (fws[k].out) fws.splice(k, 1); st.onPad = null; st.busy = false; renderTubes(); tick(); }, 650);
    }
    $('#cardClose').addEventListener('click', closeCard);
    $('#cardWrap').addEventListener('click', (e) => { if (e.target.id === 'cardWrap') closeCard(); });
    if (T.depot) {
      $('#depot').addEventListener('click', (e) => { const b = e.target.closest('.dp'); if (b) { audio(); return fire(+b.dataset.i); } if (e.target.closest('.depot-all')) depotSheet(true); });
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
        if (f.burst) { f.flash = performance.now(); tg.classList.remove('fired'); void tg.getBoundingClientRect(); tg.classList.add('fired'); return void setTimeout(() => openCard(i), 380); }
        return; }
      const hit = document.elementsFromPoint(e.clientX, e.clientY).some((el) => el.closest && el.closest('.nian'));
      if (hit) { document.querySelectorAll('.nian').forEach((n) => { n.classList.remove('boing'); void n.getBoundingClientRect(); n.classList.add('boing'); }); buzz(10); }
    });

    // ---------- 朋友放烟花 ----------
    const pick = { ink: 0, shape: 'ju' };
    function closeSheet() {
      $('#sheetWrap').hidden = true;
      $('#mainBtn').focus({preventScroll:true});
    }
    $('#sheetClose').addEventListener('click', closeSheet);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !$('#sheetWrap').hidden) closeSheet();
    });
    function openSheet() {
      $('#inks').innerHTML = T.inks.map((k, i) => T.inkIcon ? `<button class="ink-sw pic${i === pick.ink ? ' on' : ''}" data-i="${i}">${T.inkIcon(k, i)}<span>${k.name}</span></button>` : `<button class="ink-sw${i === pick.ink ? ' on' : ''}" data-i="${i}" style="--c:${k.css}" aria-label="${k.name}"></button>`).join('');
      $('#shapes').innerHTML = SHAPES.map((s) => `<button class="shape-sw${s === pick.shape ? ' on' : ''}" data-s="${s}">${SHAPE_NAME[s]}</button>`).join('');
      $('#sheetWrap').hidden = false;
      $('#sheetClose').focus({preventScroll:true});
    }
    $('#inks').addEventListener('click', (e) => { const b = e.target.closest('.ink-sw'); if (!b) return; pick.ink = +b.dataset.i; buzz(8); $('#inks').querySelectorAll('.ink-sw').forEach((x) => x.classList.toggle('on', x === b)); });
    $('#shapes').addEventListener('click', (e) => { const b = e.target.closest('.shape-sw'); if (!b) return; pick.shape = b.dataset.s; buzz(8); $('#shapes').querySelectorAll('.shape-sw').forEach((x) => x.classList.toggle('on', x === b)); });
    $('#sheetWrap').addEventListener('click', (e) => { if (e.target.id === 'sheetWrap') closeSheet(); });

    function addItem(item) {
      st.items.push(item); const i = st.items.length - 1;
      if (st.after) { item.fresh = true; renderTubes(true); tick(); fws.forEach(place); if (!T.depot) setTimeout(() => launch(i, 0), 650); else setPose('ears', 1500); }
      else { renderTubes(true); tick(); setPose('ears', 1500); }
    }
    const HOLD = 1300, fuse = $('#fuse');
    let holding = false, raf, holdT, buzzT, t0;
    function holdStart(e) {
      e.preventDefault();
      if (!$('#msg').value.trim()) { toast('Write a wish first.'); return; }
      holding = true; t0 = performance.now(); fuse.classList.add('burning'); fuse.querySelector('span').textContent = 'Lighting the fuse…';
      fizz(true); buzzT = setInterval(() => buzz(12), 150);
      const step = (now) => { const p = clamp((now - t0) / HOLD); fuse.style.setProperty('--p', p); if (holding && p < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
      holdT = setTimeout(holdDone, HOLD);
    }
    function holdEnd() {
      if (!holding) return; holding = false; cancelAnimationFrame(raf); clearTimeout(holdT); clearInterval(buzzT); fizz(false);
      fuse.classList.remove('burning'); fuse.style.setProperty('--p', 0); fuse.querySelector('span').textContent = T.depot ? 'Save my wish' : 'Hold to ignite';
    }
    function holdDone() {
      if (!holding) return; holdEnd(); buzz([40, 30, 60]);
      addItem({ name: $('#sign').value.trim() || 'A friend', msg: $('#msg').value.trim(), ink: pick.ink, shape: pick.shape, mine: true });
      $('#sheetWrap').hidden = true; $('#msg').value = '';
      if (guided) { $('#mainBtn').focus({preventScroll:true}); return; }
      if (T.depot) toast(st.after ? `Added! Waiting for ${st.owner} to launch it.` : `Added! ${st.owner} can launch it after midnight.`); else if (!st.after) toast('Ready to burst at midnight, Beijing time.');
    }
    if (T.depot) { // 朋友只是把筒Add to collection，不会当场炸，所以点一下就行；“按住点燃”留给主人放烟花
      fuse.addEventListener('click', () => { if (!$('#msg').value.trim()) return toast('Write a wish first.'); holding = true; holdDone(); });
    } else {
      fuse.addEventListener('pointerdown', holdStart);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => fuse.addEventListener(ev, holdEnd));
      fuse.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    // 主人：筒上了发射台以后，按住底部按钮点燃引信，烧完才升空
    const ARM = 1000, mb = $('#mainBtn'); let arming = false, armRaf, armT, armBuzz, armT0;
    function armEnd() { if (!arming) return; arming = false; cancelAnimationFrame(armRaf); clearTimeout(armT); clearInterval(armBuzz); fizz(false); mb.classList.remove('burning'); mb.style.setProperty('--p', 0); }
    function armStart(e) {
      if (!(T.depot && st.armed) || arming) return; e.preventDefault(); audio();
      arming = true; armT0 = performance.now(); mb.classList.add('burning'); fizz(true); armBuzz = setInterval(() => buzz(12), 150);
      const step = (now) => { mb.style.setProperty('--p', clamp((now - armT0) / ARM)); if (arming) armRaf = requestAnimationFrame(step); };
      armRaf = requestAnimationFrame(step);
      armT = setTimeout(() => { if (!arming) return; armEnd(); buzz([40, 30, 60]); ignite(); }, ARM);
    }
    mb.addEventListener('pointerdown', armStart);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => mb.addEventListener(ev, armEnd));
    mb.addEventListener('contextmenu', (e) => e.preventDefault());
    // 键盘：按住回车或空格等于按住按钮
    let heldKey = '';
    mb.addEventListener('keydown', (e) => { if ((e.key !== 'Enter' && e.key !== ' ') || !st.armed) return; e.preventDefault(); if (e.repeat || heldKey) return; heldKey = e.key; armStart(e); });
    mb.addEventListener('keyup', (e) => { if (e.key !== heldKey) return; e.preventDefault(); heldKey = ''; armEnd(); });
    mb.addEventListener('blur', () => { heldKey = ''; armEnd(); });

    let toastT;
    function toast(s) { const el = $('#toast'); el.textContent = s; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 2400); }
    $('#mainBtn').addEventListener('click', () => {
      if (st.busy || (st.ignitedAt != null && performance.now() - st.ignitedAt < 800)) return; // 刚按住点燃、松手时的那下点击不算
      audio(); if (T.depot && st.armed) return;
      if (guided) {
        const ownIndex = st.items.findIndex(item => item.mine);
        if (ownIndex < 0) return openSheet();
        if (st.view === 'friend') {
          st.view = 'owner';
          st.after = true;
          open();
        }
        fire(ownIndex);
        return;
      }
      if (st.view === 'owner') return toast('Prototype only: real sharing is not available yet.');
      if (T.depot && st.items.some((x) => x.mine)) return toast('Creating your own sky is planned for the full version.'); // 每位朋友只放一支
      openSheet();
    });

    // ---------- Auto demo（像 GIF 一样循环） ----------
    let demoOn = false, demoRun = 0;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    async function demo() {
      const run = ++demoRun; demoOn = true;
      while (run === demoRun) {
        st.view = 'owner'; st.after = false; seed(5); open();
        await wait(3800); if (run !== demoRun) return;
        addItem(mk(5)); await wait(1500); if (run !== demoRun) return;
        addItem(mk(6)); await wait(1700); if (run !== demoRun) return;
        st.after = true; open();
        await wait(1500); if (run !== demoRun) return;
        fire(2); await wait(1500); if (run !== demoRun) return; if (T.depot) ignite(); await wait(5400); if (run !== demoRun) return;
        closeCard(); await wait(1200); if (run !== demoRun) return;
        fire(5); await wait(1500); if (run !== demoRun) return; if (T.depot) ignite(); await wait(5400); if (run !== demoRun) return;
        closeCard(); await wait(1600);
      }
    }
    function stopDemo() { if (!demoOn) return; demoOn = false; demoRun++; tick(); }
    stage.addEventListener('pointerdown', () => { if (demoOn) { stopDemo(); window.parent !== window && window.parent.postMessage({ type: 'sky-demo-stopped' }, '*'); } }, { capture: true });

    document.querySelectorAll('.proto [data-view]').forEach((b) => b.addEventListener('click', () => { stopDemo(); st.view = b.dataset.view; open(); }));
    document.querySelectorAll('.proto [data-after]').forEach((b) => b.addEventListener('click', () => { stopDemo(); audio(); st.after = b.dataset.after === '1'; open(); }));
    const db = document.querySelector('.proto [data-act="demo"]'); if (db) db.addEventListener('click', () => (demoOn ? stopDemo() : demo()));
    addEventListener('message', (e) => {
      const d = e.data || {}; if (d.type !== 'sky') return;
      if (d.demo === true) return demo();
      stopDemo();
      if (d.view) st.view = d.view;
      if (typeof d.after === 'boolean') st.after = d.after;
      if (d.reset) seed(d.count || 6);
      if (typeof d.sound === 'boolean') soundOn = d.sound;
      open();
    });

    resize(); requestAnimationFrame(frame);
    if (new URLSearchParams(location.search).has('demo')) demo(); else open();
  };
})();
