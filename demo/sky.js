// New Year Sky: gift-link version (Milestone 2)
// Greetings travel inside links. Nothing is sent to a server.
//   Invitation link: sky.html#invite=<data>   (owner -> friends)
//   Gift link:       sky.html#gift=<data>     (friend -> owner, one gift per link)
//   Owner's sky:     sky.html#sky=<skyId>
(function () {
  'use strict';

  // ---------- Settings (from PROJECT_SPEC.md "Decisions") ----------
  const VERSION = 1;
  const REAL_OPEN = Date.UTC(2026, 11, 31, 16, 0, 0); // Beijing time 2027-01-01 00:00
  const DEMO_DELAY = 3 * 60 * 1000;                     // demo sky opens 3 minutes after creation
  const REAL_CUTOFF = 24 * 60 * 60 * 1000;              // gifts close 24 hours after opening
  const DEMO_CUTOFF = 10 * 60 * 1000;                   // demo: 10 minutes after opening
  const OWNER_MAX = 12, NICK_MAX = 12, MSG_MAX = 60, LINK_MAX = 1000;
  const TUBES = ['jing', 'lian', 'mei', 'yun', 'zhu'];
  const TUBE_NAME = ['锦', '莲', '梅', '云', '竹'];
  const SHAPES = ['ju', 'xin', 'xing'];
  const SHAPE_NAME = { ju: '菊', xin: '心', xing: '星' };
  const FW_BY_SHAPE = { ju: ['caihong', 'yuan'], xin: ['mei', 'huan'], xing: ['xingguang', 'liu'] };
  const STORE_KEY = 'newyearsky.v1.skies';             // every key starts with "newyearsky."
  const ID_RE = /^[a-z0-9]{10}$/;

  // ---------- Small helpers ----------
  const app = document.getElementById('app');
  // Add to the page, skipping empty parts (null or false).
  const add = (...kids) => app.append(...kids.flat().filter((k) => k != null && k !== false));
  const len = (s) => Array.from(s).length;               // count Unicode code points
  const now = () => Date.now();

  // Build DOM safely. Strings always become text nodes, never HTML.
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }

  function newId() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = new Uint8Array(10);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => chars[b % 36]).join('');
  }

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('已复制'); }
    catch (e) {
      const ta = h('textarea', {}, text);
      document.body.append(ta); ta.select();
      try { document.execCommand('copy'); toast('已复制'); } catch (e2) { toast('复制失败，请长按链接手动复制'); }
      ta.remove();
    }
  }

  function formatLeft(ms) {
    if (ms <= 0) return '0 秒';
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
    if (d > 0) return `${d} 天 ${hh} 小时 ${mm} 分`;
    if (hh > 0) return `${hh} 小时 ${mm} 分 ${ss} 秒`;
    return `${mm} 分 ${ss} 秒`;
  }

  const isWeChat = /MicroMessenger/i.test(navigator.userAgent);
  const pageUrl = () => location.href.split('#')[0];

  // ---------- Encoding: JSON -> UTF-8 -> base64url ----------
  function encode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(str) {
    if (!/^[A-Za-z0-9_-]+$/.test(str)) throw new Error('bad base64');
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return JSON.parse(text);
  }

  // ---------- Storage (owner's browser only) ----------
  function loadSkies() {
    try {
      const v = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function saveSkies(skies) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(skies)); return true; }
    catch (e) { toast('无法保存：浏览器存储不可用'); return false; }
  }
  const findSky = (skies, id) => skies.find((s) => s.id === id);
  const isOpen = (sky) => now() >= sky.openAt;
  const cutoffOf = (o) => o.openAt + (o.demo ? DEMO_CUTOFF : REAL_CUTOFF);

  // ---------- Text checks ----------
  // Control characters are not allowed. Line breaks are allowed in the greeting only.
  const hasBadChars = (s, allowNewline) =>
    /[\u0000-\u001f\u007f]/.test(allowNewline ? s.replace(/\n/g, '') : s);

  // ---------- Import checks for a gift link (treated as untrusted) ----------
  function checkGift(raw, skies) {
    if (raw.length > LINK_MAX) return { error: '链接太长，不是有效的礼物链接。' };
    let g;
    try { g = decode(raw); } catch (e) { return { error: '链接已损坏，无法读取。' }; }
    if (!g || typeof g !== 'object' || Array.isArray(g)) return { error: '链接内容格式不对。' };
    if (g.v !== VERSION) return { error: '不认识这个链接的版本。' };
    if (typeof g.s !== 'string' || !ID_RE.test(g.s)) return { error: '夜空编号不对。' };
    if (typeof g.g !== 'string' || !ID_RE.test(g.g)) return { error: '礼物编号不对。' };
    if (!Number.isInteger(g.i) || g.i < 0 || g.i > 4) return { error: '不认识这种烟花筒。' };
    if (!SHAPES.includes(g.f)) return { error: '不认识这种烟花形状。' };
    if (typeof g.m !== 'string' || len(g.m) < 1 || len(g.m) > MSG_MAX || hasBadChars(g.m, true))
      return { error: `祝福必须是 1–${MSG_MAX} 个字。` };
    if (typeof g.n !== 'string' || len(g.n) > NICK_MAX || hasBadChars(g.n, false))
      return { error: `昵称最多 ${NICK_MAX} 个字。` };
    const sky = findSky(skies, g.s);
    if (!sky) return { noSky: true };
    return { gift: g, sky };
  }

  function checkInvite(raw) {
    let o;
    try { o = decode(raw); } catch (e) { return null; }
    if (!o || o.v !== VERSION || typeof o.s !== 'string' || !ID_RE.test(o.s)) return null;
    if (typeof o.o !== 'string' || len(o.o) < 1 || len(o.o) > OWNER_MAX || hasBadChars(o.o, false)) return null;
    if (!Number.isFinite(o.t) || typeof o.d !== 'boolean') return null;
    return { skyId: o.s, owner: o.o, openAt: o.t, demo: o.d };
  }

  // ---------- Router ----------
  let tick;
  function route() {
    clearInterval(tick);
    app.replaceChildren();
    const hash = location.hash.slice(1);
    const eq = hash.indexOf('=');
    const key = eq > 0 ? hash.slice(0, eq) : hash;
    const val = eq > 0 ? hash.slice(eq + 1) : '';
    if (key === 'invite') return friendPage(val);
    if (key === 'gift') return importGift(val);
    if (key === 'sky') return ownerPage(val);
    return homePage();
  }
  window.addEventListener('hashchange', route);
  // Another tab changed the sky (for example, it imported a gift): refresh this page.
  window.addEventListener('storage', (e) => {
    if (e.key === STORE_KEY && !location.hash.startsWith('#invite=')) route();
  });

  // ---------- The night-sky print ----------
  // Ported from the reused prototype (woodblock.html): the same woodblock scene,
  // drawn as SVG in a 366 x 652 box. Each shape is drawn twice: a color layer shifted
  // a little, then an ink-line layer on top, like misaligned woodblock printing.
  const SCENE_SVG = (() => {
    const dbl = (s) => `<g class="fills" fill="none" stroke="none" transform="translate(1.3 1.1)">${s}</g><g class="lines" fill="none">${s}</g>`;
    const rnd = (() => { let s = 11; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();
    let S = '<rect class="f-indigo" x="-60" y="-700" width="486" height="1470"/>';
    // carved star lines and four-point stars
    for (let i = 0; i < 110; i++) { const x = rnd() * 366, y = rnd() * 610, l = 3 + rnd() * 10; S += `<path class="carve" d="M${x.toFixed(1)} ${y.toFixed(1)} l${l.toFixed(1)} ${(-l * 0.18).toFixed(1)}" opacity="${(0.18 + rnd() * 0.4).toFixed(2)}"/>`; }
    for (let i = 0; i < 18; i++) { const x = 20 + rnd() * 326, y = 20 + rnd() * 500, r = 2.5 + rnd() * 2.5, q = r * 0.3; S += `<path class="f-cream" d="M${x} ${y - r} L${x + q} ${y - q} L${x + r} ${y} L${x + q} ${y + q} L${x} ${y + r} L${x - q} ${y + q} L${x - r} ${y} L${x - q} ${y - q} Z"/>`; }
    // moon and auspicious clouds
    S += '<g transform="translate(0 50)"><circle class="f-cream k" cx="130" cy="122" r="32"/><path class="k thin" d="M110 134 q20 11 42 -3 M116 143 q14 7 28 -2 M112 112 q8 -8 18 -6"/>';
    const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="f-cream k" d="M0 0 c-13 0 -15 -17 -2 -19 c0 -15 21 -19 27 -6 c9 -11 28 -4 25 9 c13 0 15 16 0 16 Z"/><path class="k thin" d="M12 -8 c5 -7 14 -1 9 5 M30 -6 c5 -5 11 0 7 4"/></g>`;
    S += cloud(176, 172, 0.7) + cloud(292, 262, 0.95) + cloud(8, 396, 1.15) + '</g>';
    // distant rooftops with lit windows
    S += '<path class="f-navy" d="M-8 600 V540 H26 L44 518 H98 L116 540 H150 V506 L172 484 L194 506 V540 H228 L248 516 H312 L330 540 H374 V600 Z"/>';
    [[58, 528], [72, 528], [166, 512], [262, 526], [278, 526], [294, 526]].forEach(([x, y]) => { S += `<rect class="f-ochre" x="${x}" y="${y}" width="7" height="8"/>`; });
    // lantern string
    S += '<path class="k thin" d="M-8 548 Q92 596 183 566 Q282 534 374 572"/>';
    [[34, 566], [92, 580], [150, 576], [216, 558], [276, 552], [336, 560]].forEach(([x, y], i) => { S += `<ellipse class="${i % 2 ? 'f-ochre' : 'f-red'} k" cx="${x}" cy="${y + 9}" rx="7.5" ry="8.5"/><path class="k thin" d="M${x - 4} ${y + 1} h8 M${x - 4} ${y + 17} h8 M${x} ${y + 18} v6"/>`; });
    // roof with carved tiles
    S += '<path class="f-navy k" d="M-8 632 H374 V764 H-8 Z"/>';
    for (let r = 0; r < 7; r++) for (let x = -10 + (r % 2) * 11; x < 370; x += 22) S += `<path class="carve" d="M${x} ${650 + r * 16} q11 12 22 0"/>`;
    S += '<path class="f-red k" d="M-8 632 H374 V644 H-8 Z"/><path class="f-ochre k" d="M-8 618 H374 V632 H-8 Z"/>';
    for (let x = 8; x < 366; x += 24) S += `<circle class="ink" cx="${x}" cy="638" r="1.8"/>`;
    // launch pad on the ridge
    S += '<path class="f-red k" d="M155 618 v-6 h56 v6 Z"/><path class="f-ochre k thin" d="M163 612 v-4 h40 v4 Z"/>';
    return `<svg class="scene-svg" viewBox="0 0 366 652" preserveAspectRatio="xMidYMax slice">${dbl(S)}</svg>`;
  })();
  // Nian sits on the roof at the same spot as in the prototype.
  const NIAN_SVG = '<svg class="scene-svg" viewBox="0 0 366 652" preserveAspectRatio="xMidYMax slice"><g transform="translate(303 625)"><g class="nian"><image href="nian.png" x="-56" y="-118" width="112" height="117.5"/></g></g></svg>';

  // Keep --k = scene width / 366, so the speech bubble lines up with Nian at any size.
  const fitScenes = () => document.querySelectorAll('.scene').forEach((el) => {
    if (el.clientWidth) el.style.setProperty('--k', (el.clientWidth / 366).toFixed(3));
  });
  window.addEventListener('resize', fitScenes);

  const pad = (n) => String(n).padStart(2, '0');
  function skyScene(title, openAt, demo, say, onOpen) {
    const head = h('div', { class: 'cal-head' });
    const num = h('div', { class: 'cal-num' });
    const unit = h('div', { class: 'cal-unit' });
    const time = h('div', { class: 'cal-time', id: 'countdown' });
    const foot = h('div', { class: 'cal-foot' }, demo ? '演示夜空' : '北京时间');
    const draw = () => {
      const left = openAt - now();
      if (left <= 0) {
        head.textContent = '元旦';
        num.textContent = '1';
        unit.textContent = '正月初一';
        time.textContent = '已开放';
        if (onOpen) { const f = onOpen; onOpen = null; f(); }
        return;
      }
      const s = Math.floor(left / 1000);
      head.textContent = demo ? '距开放' : '距元旦';
      num.textContent = String(Math.floor(s / 86400));
      unit.textContent = '天';
      time.replaceChildren(pad(Math.floor(s % 86400 / 3600)), h('small', {}, '时'),
        pad(Math.floor(s % 3600 / 60)), h('small', {}, '分'), pad(s % 60), h('small', {}, '秒'));
    };
    draw();
    tick = setInterval(draw, 1000);
    const frame = h('div', { class: 'frame rough' });
    frame.innerHTML = SCENE_SVG;          // fixed drawing, no user text inside
    const sprites = h('div', { class: 'frame sprites' });
    sprites.innerHTML = NIAN_SVG;
    const el = h('div', { class: 'scene' },
      frame, sprites,
      h('div', { class: 'cart rough' }, title),                       // text via textContent
      h('div', { class: 'cal rough' }, head, num, unit, time, foot),
      say ? h('div', { class: 'say' }, say) : null);
    if (window.SkyMotion) SkyMotion.attach(frame);   // lanterns, shooting stars, twinkling stars (motion.js)
    requestAnimationFrame(fitScenes);
    return el;
  }

  // A paper panel with a header line, like the prototype's warehouse.
  function panel(title, side, ...kids) {
    return h('section', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('b', {}, title), side || null), ...kids);
  }

  function wechatWarning() {
    return isWeChat
      ? h('div', { class: 'warn' }, '你正在用微信内置浏览器。微信的存储和 Safari、Chrome 是分开的。请点右上角“…”，选择在浏览器中打开，并且以后一直用同一个浏览器。')
      : null;
  }

  // ---------- Home: create a sky, or open an existing one ----------
  function homePage() {
    const skies = loadSkies();
    const name = h('input', { type: 'text', id: 'ownerName', maxlength: '40', placeholder: '比如：Ricky' });
    const counter = h('p', { class: 'count' }, `0/${OWNER_MAX}`);
    const err = h('div', { class: 'err', hidden: true });
    name.addEventListener('input', () => { counter.textContent = `${len(name.value.trim())}/${OWNER_MAX}`; });

    function create(demo) {
      const nick = name.value.trim();
      if (len(nick) < 1 || len(nick) > OWNER_MAX || hasBadChars(nick, false)) {
        err.textContent = `昵称需要 1–${OWNER_MAX} 个字。`;
        err.hidden = false;
        return;
      }
      const sky = { id: newId(), owner: nick, openAt: demo ? now() + DEMO_DELAY : REAL_OPEN,
        demo, createdAt: now(), gifts: [] };
      const all = loadSkies();
      all.push(sky);
      if (saveSkies(all)) location.hash = 'sky=' + sky.id;
    }

    add(
      skyScene('我的跨年夜空', REAL_OPEN, false, '起个名字，建一片你自己的夜空吧'),
      h('p', { class: 'page-sub' }, '朋友往你的夜空里放烟花、留祝福；北京时间 2027 年元旦零点后，你一支一支点燃。'),
      wechatWarning(),
      panel('创建我的夜空', null,
        h('label', { for: 'ownerName' }, '你的昵称'),
        name, counter, err,
        h('div', { class: 'row' },
          h('button', { class: 'btn', type: 'button', id: 'createReal', onclick: () => create(false) }, '创建夜空'),
          h('button', { class: 'btn gold', type: 'button', id: 'createDemo', onclick: () => create(true) }, '演示夜空')),
        h('p', { class: 'note' }, '演示夜空 3 分钟后开放，开放 10 分钟后停止收礼物，方便测试。')),
      skies.length
        ? panel('这个浏览器里的夜空', null,
            h('ul', { class: 'sky-list' }, skies.map((s) =>
              h('li', {}, h('a', { href: '#sky=' + s.id }, `${s.owner}的跨年夜空`),
                ` · ${s.gifts.length} 支烟花${s.demo ? ' · 演示' : ''}`))))
        : null
    );
  }

  // ---------- Owner: warehouse, invitation link, import, ignition ----------
  function ownerPage(id) {
    const skies = loadSkies();
    const sky = findSky(skies, id);
    if (!sky) {
      add(h('h2', { class: 'page-title' }, '我的跨年夜空'),
        h('div', { class: 'err' }, '这个浏览器里没有这片夜空。'),
        h('a', { class: 'btn alt', href: '#' }, '返回首页'));
      return;
    }
    const open = isOpen(sky);
    const invite = pageUrl() + '#invite=' + encode({ v: VERSION, s: sky.id, o: sky.owner, t: sky.openAt, d: sky.demo });
    const unlit = sky.gifts.filter((g) => !g.lit).length;
    const say = open
      ? (unlit ? '新年到！点一支烟花，按住按钮点燃' : '烟花都放完啦，新年快乐！')
      : (sky.gifts.length ? `仓库里已经有 ${sky.gifts.length} 支烟花啦` : '叫朋友来放烟花吧，越多越热闹');

    // Warehouse
    let selected = null;
    const igniteBtn = h('button', { class: 'btn wide fuse', type: 'button', id: 'ignite', disabled: true },
      h('i'), h('span', {}, '先点一支烟花'));
    const grid = h('div', { class: 'warehouse', id: 'warehouse' });
    sky.gifts.forEach((g) => {
      const b = h('button', { class: 'tube' + (g.lit ? ' lit' : ''), type: 'button', 'data-gift': g.id },
        h('img', { src: `tubes/${TUBES[g.tube]}.png`, alt: TUBE_NAME[g.tube] + '筒' }),
        g.lit ? (g.nick || '一位朋友') : '待放');
      b.addEventListener('click', () => {
        if (g.lit) { showReveal(g, false); return; }
        if (!isOpen(sky)) { toast('零点后才能点燃哦'); return; }
        grid.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel'));
        b.classList.add('sel');
        selected = g;
        igniteBtn.disabled = false;
        igniteBtn.querySelector('span').textContent = '按住点燃';
      });
      grid.append(b);
    });
    setupHold(igniteBtn, () => selected && lightGift(sky.id, selected.id));

    // Paste a gift link by hand (useful on a computer)
    const paste = h('input', { type: 'text', id: 'pasteGift', placeholder: '粘贴礼物链接' });
    const pasteBtn = h('button', { class: 'btn small alt', type: 'button', id: 'pasteBtn', onclick: () => {
      const v = paste.value.trim();
      const i = v.indexOf('#gift=');
      if (i < 0) { toast('这不是礼物链接'); return; }
      location.hash = v.slice(i + 1);
    } }, '导入');

    add(
      skyScene(`${sky.owner}的跨年夜空`, sky.openAt, sky.demo, say, open ? null : route),
      wechatWarning(),
      panel('烟花仓库',
        h('span', { id: 'giftCount' }, '已收到', h('em', {}, String(sky.gifts.length)), '束', open ? '' : ' · 零点后才能放'),
        sky.gifts.length ? grid : h('p', { class: 'empty' }, '还没有收到烟花，把邀请链接发给朋友吧'),
        open && unlit ? igniteBtn : null,
        open ? null : h('p', { class: 'note' }, '零点前只能看到烟花筒，看不到是谁送的、写了什么。')),
      panel('邀朋友来放烟花', null,
        h('p', {}, '把这条链接发到微信。朋友写好祝福后，会发回给你一条礼物链接。'),
        h('div', { class: 'link-box', id: 'inviteLink' }, invite),
        h('div', { class: 'row' },
          h('button', { class: 'btn', type: 'button', id: 'copyInvite', onclick: () => copy(invite) }, '复制邀请链接'),
          h('button', { class: 'btn alt small', type: 'button', onclick: () => window.open(invite, '_blank') }, '新标签打开（测试用）'))),
      panel('收到礼物链接', null,
        h('p', { class: 'note' }, '在微信里直接点开礼物链接（用你建夜空的那个浏览器），或者粘贴到这里：'),
        h('div', { class: 'row' }, paste, pasteBtn)),
      h('p', {}, h('a', { class: 'btn alt small', href: '#' }, '返回首页'))
    );
  }

  // Press and hold to light a firework.
  function setupHold(btn, done) {
    const HOLD = 1000;
    let raf, start;
    const reset = () => { cancelAnimationFrame(raf); btn.style.setProperty('--p', 0); };
    const step = () => {
      const p = Math.min(1, (now() - start) / HOLD);
      btn.style.setProperty('--p', p);
      if (p >= 1) { reset(); done(); return; }
      raf = requestAnimationFrame(step);
    };
    btn.addEventListener('pointerdown', (e) => {
      if (btn.disabled) return;
      e.preventDefault();
      start = now();
      raf = requestAnimationFrame(step);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, reset));
  }

  function lightGift(skyId, giftId) {
    const skies = loadSkies();
    const sky = findSky(skies, skyId);
    const g = sky && sky.gifts.find((x) => x.id === giftId);
    if (!g || !isOpen(sky)) return;
    if (g.lit) { showReveal(g, false); return; }   // never light a tube twice
    g.lit = true;                                  // save first, so a reload can't lose or repeat it
    g.litAt = now();
    if (!saveSkies(skies)) return;
    showReveal(g, true);
  }

  function showReveal(g, animate) {
    const pool = FW_BY_SHAPE[g.shape] || FW_BY_SHAPE.ju;
    const img = document.getElementById('burstImg');
    img.src = `fw/${pool[g.id.charCodeAt(0) % pool.length]}.png`;
    img.style.animation = animate ? '' : 'none';
    document.getElementById('reveal').style.animationDelay = animate ? '1s' : '0s';
    document.getElementById('revealFrom').textContent = g.nick || '一位朋友';
    document.getElementById('revealMsg').textContent = g.msg;   // textContent: always plain text
    document.getElementById('burst').hidden = false;
  }
  document.getElementById('revealClose').addEventListener('click', () => {
    document.getElementById('burst').hidden = true;
    route();
  });

  // ---------- Owner opens a gift link ----------
  function importGift(raw) {
    const skies = loadSkies();
    const res = checkGift(raw, skies);
    add(h('h2', { class: 'page-title' }, '收到一支烟花'));

    if (res.error) {
      add(h('div', { class: 'err', id: 'importResult' }, '没有保存：' + res.error),
        h('a', { class: 'btn alt', href: '#' }, '返回首页'));
      return;
    }
    if (res.noSky) {
      add(
        h('div', { class: 'err', id: 'importResult' },
          '这个浏览器里没有这片夜空，所以没有保存。请在你创建夜空的那个浏览器里打开这条礼物链接。'),
        isWeChat ? h('div', { class: 'warn' }, '在微信里：点右上角“…”，选择在浏览器中打开。') : null,
        h('a', { class: 'btn alt', href: '#' }, '返回首页'));
      return;
    }

    const { gift, sky } = res;
    let msg;
    if (sky.gifts.some((x) => x.id === gift.g)) {
      msg = '这份礼物已经在仓库里了，没有重复添加。';
    } else {
      sky.gifts.push({ id: gift.g, tube: gift.i, shape: gift.f, nick: gift.n || '一位朋友', msg: gift.m,
        addedAt: now(), lit: false });
      if (!saveSkies(skies)) return;
      // Before opening, show only the count. Never the nickname or greeting.
      msg = `仓库里多了一支烟花！现在共 ${sky.gifts.length} 支。`;
    }
    add(
      h('div', { class: 'warn', id: 'importResult' }, msg),
      h('a', { class: 'btn wide', href: '#sky=' + sky.id }, '去我的夜空'));
  }

  // ---------- Friend: make a gift link ----------
  function friendPage(raw) {
    const inv = checkInvite(raw);
    if (!inv) {
      add(h('h2', { class: 'page-title' }, '放一支烟花'),
        h('div', { class: 'err' }, '邀请链接已损坏，请让朋友重新发一次。'));
      return;
    }
    const closed = now() > cutoffOf(inv);
    add(skyScene(`${inv.owner}的跨年夜空`, inv.openAt, inv.demo,
      closed ? '烟花已经放完啦，明年再来' : `来给${inv.owner}放一支烟花吧`));

    if (closed) {
      add(h('div', { class: 'err', id: 'closedMsg' }, `${inv.owner}的夜空已经停止收礼物了。`));
      return;
    }

    let tube = 0, shape = 'ju';
    const tubeRow = h('div', { class: 'picker', id: 'tubePicker' });
    TUBES.forEach((t, i) => {
      const b = h('button', { class: 'pick' + (i === 0 ? ' on' : ''), type: 'button', 'data-i': i },
        h('img', { src: `tubes/${t}.png`, alt: '' }), TUBE_NAME[i]);
      b.addEventListener('click', () => { tube = i; tubeRow.querySelectorAll('.pick').forEach((x) => x.classList.toggle('on', x === b)); });
      tubeRow.append(b);
    });
    const shapeRow = h('div', { class: 'picker shapes', id: 'shapePicker' });
    SHAPES.forEach((s, i) => {
      const b = h('button', { class: 'pick' + (i === 0 ? ' on' : ''), type: 'button', 'data-f': s }, SHAPE_NAME[s]);
      b.addEventListener('click', () => { shape = s; shapeRow.querySelectorAll('.pick').forEach((x) => x.classList.toggle('on', x === b)); });
      shapeRow.append(b);
    });

    const nick = h('input', { type: 'text', id: 'nick', maxlength: '40', placeholder: '可以不填' });
    const nickCount = h('p', { class: 'count' }, `0/${NICK_MAX}`);
    nick.addEventListener('input', () => { nickCount.textContent = `${len(nick.value.trim())}/${NICK_MAX}`; });
    const msg = h('textarea', { id: 'msg', maxlength: '200', placeholder: '点上面一句，或自己写' });
    // 常用祝福：点一下就填进去，还可以接着改
    const quick = h('div', { class: 'quick' });
    ["恭喜发财", "拿到心仪offer", "天天开心", "身体健康", "万事如意", "考试全过", "年年暴富", "早日脱单"].forEach((w) => quick.append(h('button', { type: 'button', onclick: () => { msg.value = w; msg.dispatchEvent(new Event('input')); msg.focus(); } }, w)));
    const msgCount = h('p', { class: 'count' }, `0/${MSG_MAX}`);
    msg.addEventListener('input', () => { msgCount.textContent = `${len(msg.value.trim())}/${MSG_MAX}`; });
    const err = h('div', { class: 'err', hidden: true });
    const out = h('section', { class: 'panel', id: 'giftOut', hidden: true });

    function makeGift() {
      const n = nick.value.trim(), m = msg.value.trim();
      let problem = '';
      if (len(m) < 1 || len(m) > MSG_MAX) problem = `祝福需要 1–${MSG_MAX} 个字。`;
      else if (len(n) > NICK_MAX) problem = `昵称最多 ${NICK_MAX} 个字。`;
      else if (hasBadChars(m, true) || hasBadChars(n, false)) problem = '文字里有不支持的字符。';
      else if (now() > cutoffOf(inv)) problem = '这片夜空已经停止收礼物了。';
      if (problem) { err.textContent = problem; err.hidden = false; return; }
      err.hidden = true;
      // Nothing is sent anywhere: the gift lives only inside this link.
      const link = pageUrl() + '#gift=' + encode({ v: VERSION, s: inv.skyId, g: newId(), i: tube, f: shape, n, m });
      out.replaceChildren(
        h('div', { class: 'panel-head' }, h('b', {}, '礼物链接做好了')),
        h('p', {}, `把这条链接发给${inv.owner}。零点前 TA 看不到你写了什么。`),
        h('div', { class: 'link-box', id: 'giftLink' }, link),
        h('div', { class: 'row' },
          h('button', { class: 'btn', type: 'button', id: 'copyGift', onclick: () => copy(link) }, '复制礼物链接'),
          navigator.share
            ? h('button', { class: 'btn alt', type: 'button', onclick: () => navigator.share({ url: link }).catch(() => {}) }, '分享')
            : null),
        h('p', { class: 'note' }, '想改祝福的话，重新写一份就行，会变成第二支烟花。'));
      out.hidden = false;
      out.scrollIntoView({ behavior: 'smooth' });
    }

    add(
      panel('放一支烟花', null,
        h('label', {}, '选一个烟花筒'), tubeRow,
        h('label', {}, '选一种炸开的形状'), shapeRow,
        h('label', { for: 'nick' }, '你的昵称'), nick, nickCount,
        h('label', { for: 'msg' }, '新年祝福'), quick, msg, msgCount,
        err,
        h('button', { class: 'btn wide', type: 'button', id: 'makeGift', onclick: makeGift }, '生成礼物链接')),
      out);
  }

  route();
})();
