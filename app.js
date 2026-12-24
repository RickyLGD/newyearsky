// 我的跨年夜空 · 正式版页面逻辑：连后台、认身份、开夜空、邀请、切语言。
// 画面（场景、年兽、筒、烟花、音效）全在 index.html 和 core.js 里，这里不改观感。
(function () {
  'use strict';
  const CFG = window.NYS_CONFIG, STR = window.NYS_STR;
  const DEFAULT_UNLOCK = Date.UTC(2026, 11, 31, 16, 0, 0); // 北京时间 2027-01-01 00:00

  // ---------- 本机存储：所有键以 nys. 开头；读写失败（隐私模式等）就退回内存 ----------
  const rehearsal = document.documentElement.dataset?.rehearsal === '1';
  const workshop = window.NYS_WORKSHOP;
  const preview = rehearsal && window.NYS_REHEARSAL?.preview;
  if (rehearsal && !preview) {
    const request = new URLSearchParams(location.search);
    if (request.get('preview') === '1' && !request.has('s')) {
      // Never fall back to a stored rehearsal identity when the simulator fails to load.
      const retry = document.createElement('button');
      retry.textContent = '预览加载失败，点此重试';
      retry.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:#152441;color:#fff3ce;font-size:18px';
      retry.onclick = () => location.reload();
      document.body.replaceChildren(retry);
      return;
    }
  }
  const backupPrefix = rehearsal ? 'NYST.' : 'NYS1.';
  const pre = k => (rehearsal ? 'nys.rehearsal.' : 'nys.') + k;
  const mem = new Map();
  const store = {
    get(k) {
      if (preview || mem.has(k)) return mem.get(k);
      try { return localStorage.getItem(pre(k)); } catch { return null; }
    },
    set(k, v) {
      if(preview){mem.set(k,v);return true;}
      try {
        localStorage.setItem(pre(k), v);
        if (localStorage.getItem(pre(k)) === v) { mem.delete(k); return true; }
      } catch {}
      mem.set(k, v);
      return false;
    },
    clear(k) {
      mem.delete(k);
      if(preview)return;
      try { localStorage.removeItem(pre(k)); } catch {}
    },
  };
  // Keep retries durable across reloads, without sharing a key across nicknames.
  // The legacy 'creating' value has no name binding, so never replay it.
  function prepareCreation(slot) {
    const previous = store.get(slot);
    const key = /^[a-f0-9]{48}$/.test(previous || '') ? previous : randHex(24);
    return store.set(slot, key) ? key : null;
  }
  function rememberOwner(id, key) {
    return store.set('owner.' + id, key) && store.set('mine', id);
  }
  function parseBackup(value) {
    if (!value.trim().startsWith(backupPrefix)) return null;
    const match = /^([a-z0-9]{1,10})[.]([a-zA-Z0-9_-]{32,128})$/.exec(value.trim().slice(backupPrefix.length));
    return match ? {id:match[1],key:match[2]} : null;
  }
  const sess = {
    get(k) { try { return sessionStorage.getItem(pre(k)); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(pre(k), v); } catch (e) {} },
  };
  const randHex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');

  // ---------- 语言 ----------
  const qs = new URLSearchParams(location.search);
  // 每次打开都从中文开始，手动切换只影响当前页面。
  let lang = 'zh';
  function t(key, vars) {
    // 英文单数：有 key_1 这条文案、且 n 是 1 时用它（"1 friend" 而不是 "1 friends"）
    if (vars && String(vars.n) === '1' && STR[lang] && STR[lang][key + '_1'] != null) key += '_1';
    let v = (STR[lang] && STR[lang][key]) ?? STR.zh[key] ?? key;
    if (Array.isArray(v)) return vars ? v.map((x) => fill(x, vars)) : v;
    return fill(v, vars);
  }
  const fill = (s, vars) => (vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m)) : s);

  // Public links carry the sky ID only.
  let skyId = (qs.get('s') || '').toLowerCase().replace(/[^0-9a-z]/g, '').slice(0, 10) || null;
  if (skyId === 'ricky8sky' || skyId === 'sample') skyId = null;
  function cleanUrl() {
    const u = new URL(location.href); u.hash = ''; u.search = '';
    if (skyId) u.searchParams.set('s', skyId);
    history.replaceState(null, '', u.pathname + u.search);
  }
  if(preview)skyId='illustrate';else cleanUrl();
  const baseUrl = () => new URL(rehearsal ? 'test.html' : 'sky.html', location.href).href;
  const skyUrl = (id) => baseUrl() + '?s=' + id;

  let friendKey = storedFriend() || validFriend(sess.get('friend')) || randHex(24);
  function validFriend(key) {
    return key && key.length >= 32 && key.length <= 128 ? key : null;
  }
  function storedFriend() {
    // Do not count the in-memory draft fallback as a reload-safe identity.
    try { return validFriend(localStorage.getItem(pre('friend'))); } catch { return null; }
  }
  function rememberFriend() {
    const existing = storedFriend();
    if (existing) return existing === friendKey;
    if (store.set('friend', friendKey)) return true;
    if (sess.get('friend') !== friendKey) sess.set('friend', friendKey);
    return sess.get('friend') === friendKey;
  }
  if(!preview)rememberFriend();

  // ---------- 后台 ----------
  // 两条路：先走自己域名上的转发（国内连得上），转发不存在或不通就直连 Supabase。走通的那条记在本次会话里，下次直接用。
  const ROUTES = rehearsal ? [{ via:'rehearsal', url:()=>CFG.url+'/rest/v1/rpc/nys_rehearsal_rpc' }] : [CFG.api ? { via: 'proxy', url: (fn) => `${CFG.api}/${fn}` } : null, { via: 'direct', url: (fn) => `${CFG.url}/rest/v1/rpc/${fn}` }].filter(Boolean);
  let route = Math.min(+(sess.get('route') || 0) || 0, ROUTES.length - 1);
  const track = (ev, p) => { try { window.NYS_TRACK && NYS_TRACK.capture(ev, p); } catch (e) {} };
  // Mirror nys.clean for comparing a recovered receipt. Leave draft text intact.
  function receiptText(value) {
    return (value || '').replace(/[\x01-\x08\x0b-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
      .replace(/^ +| +$/g, '').replace(/[ \t\n]{3,}/g, '  ');
  }
  function validReceipt(mine) {
    return !!mine && typeof mine.id === 'string' && !!mine.id.trim() &&
      typeof mine.message === 'string' && !!mine.message.trim() &&
      typeof mine.signer === 'string' && Number.isInteger(mine.tube) &&
      mine.tube >= 0 && mine.tube <= 4 && ['ju','xing','xin'].includes(mine.shape);
  }
  function validTime(value) {
    return typeof value === 'string' &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value.slice(0,10) + 'T00:00:00Z').toISOString().slice(0,10) === value.slice(0,10);
  }
  function validResponse(fn, body, data) {
    if (data.error) return typeof data.error === 'string';
    if (fn === 'nys_create_once') return typeof data.id === 'string' && /^[a-z0-9]{1,10}$/.test(data.id);
    if (fn === 'nys_get_sky') {
      return data.id === body.p_id && ['owner','friend'].includes(data.role) &&
        validTime(data.now) && validTime(data.unlock_at) && typeof data.unlocked === 'boolean' &&
        (data.mine == null || validReceipt(data.mine));
    }
    if (fn === 'nys_add_firework') return validReceipt(data.mine) &&
      Number.isInteger(data.count) && data.count > 0;
    return true;
  }
  async function rpcOnce(i, fn, body, ms) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const r = await fetch(ROUTES[i].url(fn), { method: 'POST', headers: { apikey: CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify(rehearsal ? {op:fn,args:body} : body), signal: ctrl.signal });
      // 404/405：这条路不存在（比如转发还没部署）；5xx：转发或上游出错。这几种换另一条路再试
      if ([404, 405, 408].includes(r.status) || r.status >= 500) return { retry: true };
      if (!r.ok) return { data: { error: 'network' } };
      let j = null; try { j = await r.json(); } catch (e) { return { retry: true }; } // 回来的不是 JSON（比如静态站的 404 页）
      if (!j || typeof j !== 'object' || Array.isArray(j)) return { retry:true };
      if (!validResponse(fn, body, j)) return {retry:true};
      return { data: j };
    } catch (e) { return { retry: true }; } finally { clearTimeout(timer); }
  }
  async function rpc(fn, body, budgetMs) {
    if (preview) return preview(fn,body);
    if (CFG.mock) return { error: 'network' };
    const start = route, deadline = budgetMs ? Date.now()+budgetMs : Infinity;
    for (let k = 0; k < ROUTES.length; k++) {
      const i = (start + k) % ROUTES.length;
      const remaining=deadline-Date.now();
      if(remaining<=0)break;
      const limit=k===0 && ROUTES.length>1 ? 3500 : 8000;
      const res=await rpcOnce(i,fn,body,Math.min(remaining,limit));
      if (res.retry) continue;
      if (i !== route) { route = i; sess.set('route', String(i)); }
      if (window.NYS_TRACK) NYS_TRACK.set({ via: ROUTES[i].via });
      return res.data;
    }
    track('rpc_failed', { fn });
    return { error: 'network' };
  }

  // Overlap the first read with building the scene and controls. Never race writes.
  const readSky=(id,key,budget)=>rpc('nys_get_sky',{p_id:id,p_owner_key:key,p_friend_key:key?null:friendKey},budget);
  let pending=skyId?{id:skyId,time:Date.now(),promise:readSky(skyId,store.get('owner.'+skyId))}:null;

  // ---------- 状态 ----------
  // sawCount：这台设备在主人/朋友视角下陪着数过倒数（零点前至少跳过一次），零点才演完整版；cheerUntil：大印章盖着时年兽只跳不说
  const app = { mode: skyId ? 'loading' : 'landing', data: null, offset: 0, rtt: Infinity, unlockAt: DEFAULT_UNLOCK, sawCount: false, zeroAt: 0, cheerUntil: 0 };
  const nowMs = () => Date.now() + app.offset;
  const toItem = (f, mine) => {
    f=SkySigns.unseal(f);
    return {bloom:f.bloom, id: f.id, ink: f.tube, shape: f.shape || 'ju', name: f.signer || t('aFriend'), msg: f.message || '', opened: !!f.opened, mine: !!mine, anon: !f.signer }; };

  // ---------- 年兽的话 ----------
  let sayKey = '', sayOver = null;
  const last10 = (o) => !o.after && !o.zero && o.d === '0' && o.h === '00' && o.m === '00' && +o.s <= 10;
  function say(o) {
    const el = document.getElementById('say');
    if (!el) return;
    const txt = !o.arming && !o.busy && app.mode !== 'loading' && !(app.cheerUntil > Date.now())
      && sayOver && Date.now() < sayOver.until && sayOver.txt;
    if (!txt) { el.hidden = true; sayKey = ''; return; }
    el.hidden = false; if (txt === sayKey) return; sayKey = txt; el.innerHTML = sayHtml(txt);
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    document.querySelectorAll('.nian').forEach((n) => { n.classList.remove('talk'); void n.getBoundingClientRect(); n.classList.add('talk'); });
  }
  // 中文气泡两行：在最靠中间的标点后面断行（“放进仓库啦！/零点后小雨来点燃”），不让词被拆开；没有合适的标点就交给浏览器均衡折行
  function sayHtml(txt) {
    const a = [...txt]; if (lang === 'en' || a.length <= 11) return esc(txt);
    let best = -1, score = 1e9;
    a.forEach((c, i) => {
      if (!'，。！？、：；…'.includes(c) || i >= a.length - 1 || '，。！？、：；…'.includes(a[i + 1])) return;
      const l = i + 1, r = a.length - l, sc = Math.abs(l - r);
      if (Math.max(l, r) <= 12 && sc < score) { score = sc; best = l; }
    });
    return best < 0 ? esc(txt) : esc(a.slice(0, best).join('')) + '<br>' + esc(a.slice(best).join(''));
  }
  // 提示优先让年兽说：同一时刻屏幕上只有一个声音。年兽被面板/卡片/引导盖住、烟花在天上、还在加载时返回 false，由 core 用纸条提示
  function speak(txt, ms) {
    if (app.mode === 'loading' || !sky || sky.st.busy) return false;
    if (document.querySelector('.sheet-wrap:not([hidden]), .card-wrap:not([hidden]), .wx-guide:not([hidden])')) return false;
    ms = Math.max(2600, ms || 0);
    sayOver = { txt, until: Date.now() + ms }; sayKey = '';
    clearTimeout(speak.t); speak.t = setTimeout(() => { sayOver = null; sayKey = ''; sky.tick(); }, ms);
    sky.tick(); return true;
  }

  // ---------- 引擎 ----------
  const inks = () => ['#d8402b', '#e8a93a', '#f2e6cf', '#4a9a80', '#ef8f86'].map((css, i) => ({ name: t('inks')[i], css }));
  const T = {
    t, now: nowMs, target: () => app.unlockAt,
    inks: inks(), depot: true, speak: (s, ms) => speak(s, ms),
    inkIcon: (k, i) => `<img src="tubes/${TUBE_KIND[i]}.png?v=2" width="30" height="63" alt="">`,
    sky: (st) => (st.after ? { x0: 0.07, x1: 0.93, y0: 0.15, y1: 0.61 } : { x0: 0.15, x1: 0.85, y0: 0.33, y1: 0.67 }), R: 132, maxTubes: 16, depotFit: 7, pad: { x: 183, y: 608, s: 1.4, h: 39.6, top: 62 }, burstY: 0.25,
    // 花型缩略图：只放这一组的第一张，放大到一眼能认（同组另一张长得像）
    shapeArt: (msg, s) => SkySigns.unseal({ message: msg, shape: s }).bloom, // 和真正绽放时用同一套判断
    shapeIcon: (s, art) => `<span class="sh-ic" aria-hidden="true"><img src="fw/${art || (FW_BY_SHAPE[s] || [])[0]}.webp" alt=""></span>`,
    tubeIcon: (it) => `<img src="tubes/${TUBE_KIND[it.ink % 5]}.png?v=2" width="23" height="48" alt="">`,
    slot: (i) => (i < 8 ? { x: 22 + i * 27, y: 618, s: 1.12, z: 1 } : { x: 35 + (i - 8) * 27, y: 613, s: 0.9, z: 0 }),
    warmBloom, tube: (it, i) => TUBE(it, i), fuse: (p) => FUSE(p),
    rocket: WB.rocket, bloom: WB.bloom,
    card: (it, can, ink) => `<div class="c-top" style="background:${ink.css}">${esc(t('cardTop'))}</div><p class="c-msg">${can ? esc(it.msg) : esc(t('cardSecret'))}</p>${can ? `<p class="c-from">${esc(it.name)}<b>${esc(it.anon ? '贺' : [...it.name][0] || '贺')}</b></p>` : ''}`,
    // 全放完的收尾卡：写满署名的“全家福”，和祝福卡同一张纸、同一个位置
    finale(items) {
      // 同名的朋友合并成一个签：“学姐 ×2”（按第一次出现的先后）
      const summary=SkySigns.results(items);
      const heads=lang==='zh'?['朋友眼中的我','收到的心愿','下次的约定']:['How they see me','Wishes','Plans'];
      const report=summary.categories.map((g,k)=>g.length?`<section><b>${heads[k]}</b><p>${g.map(v=>v.name+' × '+v.n).join(' · ')}</p></section>`:'').join('');
      const seen = new Map(); items.forEach((x) => { if (!x.anon) seen.set(x.name, (seen.get(x.name) || 0) + 1); });
      const named = [...seen], anon = items.filter((x) => x.anon).length, show = named.slice(0, 40);
      const me = app.data ? app.data.owner_name : '';
      return `<div class="c-top" style="background:var(--ochre)">${esc(t('finaleTop'))}</div>`
        + `<p class="f-big">${t('finaleBig', { n: items.length })}</p>`
        + `<div class="sg-report">${report}<button class="pill" id="sgReport">${lang==='zh'?'生成纪念年画':'Make a keepsake'}</button></div>`
        + `<p class="f-names">${show.map(([n, c]) => `<span>${esc(n)}${c > 1 ? `<i>×${c}</i>` : ''}</span>`).join('')}`
        + (named.length > 40 ? `<span>${esc(t('finaleMore', { n: named.length - 40 }))}</span>` : '')
        + (anon ? `<span class="f-anon">${esc(t('finaleAnon', { n: anon }))}</span>` : '') + `</p>`
        + `<p class="c-from">${esc(me)}<b>${esc([...me][0] || '贺')}</b></p><p class="f-foot">${esc(t('siteTitle'))}</p>`;
    },
    // 朋友写到一半的草稿：存在本机，关面板、刷新、网断了都不丢，放成功才清掉
    draft: { get: () => { try { return JSON.parse(store.get('draft.' + skyId) || 'null'); } catch (e) { return null; } },
             set: (d) => store.set('draft.' + skyId, d ? JSON.stringify(d) : '') },
    tick(o) {
      if (rehearsal) window.NYS_REHEARSAL?.render(app.mode, o.after, app.unlockAt-nowMs());
      const loading = app.mode === 'loading', failed = app.mode === 'error', landing = app.mode === 'landing' || loading || failed;
      // 记下“这台设备陪着数过倒数”：只有这样零点才演完整版
      if ((app.mode === 'owner' || app.mode === 'friend') && !o.after && !o.zero) app.sawCount = true;
      document.getElementById('stage').classList.toggle('is-loading', loading); // 加载中题签、黄历先不出现
      const newYear = o.after || o.zero, unsealing = o.zero && !o.after && o.view === 'owner' && !landing;
      const cartTxt = landing ? t('siteTitle') : t('cart', { owner: o.owner });
      set('cart', esc(cartTxt));
      // A rare character in a name would switch faces halfway down the banner.
      window.NYS_WORKSHOP?.printable(cartTxt).then(ok=>document.getElementById('cart').classList.toggle('plain',!ok));
      const cart=document.getElementById('cart'),len=[...cartTxt].length>13?'xl':[...cartTxt].length>9?'l':'';
      if(cart.dataset.len!==len)cart.dataset.len=len;
      const tip = loading ? esc(t('tipLoading')) : landing || o.view !== 'owner' ? ''
        : unsealing ? t('tipUnsealing', { n: o.n })
        : !o.n ? '' : !o.after ? t('tipOwnerBefore', { n: o.n })
        : o.opened >= o.n ? `<button class="depot-finale" type="button">${t('tipOwnerAllDone', { n: o.n })}</button>`
        : t('tipOwnerAfter', { n: o.n, opened: o.opened || 0 });
      set('depotHead', `<b>${esc(t('depot'))}</b><span><span class="dh-txt">${tip}</span><button class="depot-all">${esc(t('all'))}</button></span>`);
      const row=document.getElementById('depotRow');
      const emptyHint=failed ? t('emptyError') : '';
      if(row.dataset.empty!==emptyHint)row.dataset.empty=emptyHint;
      if (!document.getElementById('signs')) say(o);
      if (last10(o)) { // 最后 10 秒：黄历的大数字换成秒数，每跳一下放大再弹回
        set('calHead', esc(t('calBefore'))); set('calNum', String(+o.s)); set('calUnit', esc(t('calSecs')));
        set('calTime', esc(t('calLast'))); set('calFoot', esc(t('calFoot')));
        if (lastSec !== o.s) { lastSec = o.s; const n = document.getElementById('calNum');
          if (n.animate) n.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }); }
      } else if (!newYear) {
        set('calHead', esc(t('calBefore'))); set('calNum', o.d); set('calUnit', esc(t('calDays')));
        set('calTime', `${o.h}<small>${t('calH')}</small>${o.m}<small>${t('calM')}</small>${o.s}<small>${t('calS')}</small>`); set('calFoot', esc(t('calFoot')));
      } else {
        set('calHead', esc(t('calJan'))); set('calNum', '1'); set('calUnit', esc(t('calUnitAfter'))); set('calTime', esc(t('calYear'))); set('calFoot', esc(t('calFootAfter')));
      }
      const owner = o.view === 'owner', left = owner && o.after ? o.n - (o.opened || 0) : 0;
      const friendBtn = [...(o.owner || '')].length <= (lang === 'en' ? 8 : 5) ? t('btnFriend', { owner: o.owner }) : t('btnFriendShort');
      set('mainBtn', esc(loading ? t('btnLoading') : failed ? t('btnRetry') : landing ? t('btnCreate')
        : owner ? (unsealing ? t('btnUnsealing') : o.armed ? t(o.arming ? 'btnArming' : 'btnHold') : o.busy && o.card ? t('btnCard') : o.busy ? t('btnBusy') : left > 0 ? t('btnNext') : o.after && o.n ? t('btnFinale') : t('btnInvite'))
        : o.depositing ? t('sending') : o.mine ? (preview ? (lang==='zh'?'再做一束烟花':'Make another') : t('btnMine')) : friendBtn));
      const mb = document.getElementById('mainBtn'); mb.disabled=!!o.depositing; mb.classList.toggle('is-wait', o.depositing || loading || unsealing || (owner && !!o.busy)); mb.classList.toggle('is-hold', owner && !!o.armed);
    },
    async add(d) {
      if (!preview && !rememberFriend()) return { error: 'friend_storage' };
      // The locked API exposes tube and shape. For generated messages, use independent
      // wrapping until the words are unlocked. Manual designs retain their own artwork.
      const answers=SkySigns.read(d.msg);
      const wrapped=answers.length && (d.generated ||
        (d.shape===SkySigns.shapes[answers[1]??answers[0]] && d.ink===answers[0]%5 &&
        ['zh','en'].some(l=>SkySigns.phrase(answers,l)===d.msg)));
      const body = { p_id: skyId, p_friend_key: friendKey, p_tube: wrapped?Math.floor(Math.random()*5):d.ink, p_shape: wrapped?['ju','xin','xing'][Math.floor(Math.random()*3)]:d.shape, p_message: wrapped?(answers.length===3?SkySigns.seal(d.msg):d.msg+" ✦"):d.msg, p_signer: d.name };
      // Keep a full 3.5s opportunity on each path. If one fails quickly,
      // the other can use its remaining time. Never race two writes.
      const budget=7000;
      let r = await rpc('nys_add_firework', body, budget);
      if (r.error === 'already_sent' || r.error === 'network') {
        // Check the sender's receipt even if the first route lost its response.
        const receipt = await readSky(skyId, null, budget);
        if (!receipt.mine) return { error: receipt.error || r.error };
        r = receipt;
      }
      if (r.error) return r;
      const mine = r.mine;
      if (receiptText(mine.message) !== receiptText(body.p_message) ||
          receiptText(mine.signer) !== receiptText(body.p_signer) ||
          (!wrapped && (mine.shape !== body.p_shape || mine.tube !== body.p_tube))) {
        return { error: 'already_sent' };
      }
      readVersion++;
      store.set('answers.'+skyId,'');
      if (d.name) store.set('signer', d.name); // 以后自己开夜空时，昵称框先填上这个署名
      track('firework_sent', { sky_id: skyId, ...(answers.length ? {} : {tube:d.ink,shape:d.shape}), has_message: !!(d.msg && d.msg.trim()), signed: !!d.name, sky_count: r.count });
      return { item: toItem(r.mine, true), count: r.count,
        notice: preview ? (lang==='zh'?'预览完成，未实际发送':'Preview only. Nothing sent.') : storedFriend() === friendKey ? null : t('sentSessionOnly') };
    },
    // 记“已放”：先记在本机账本里（放过的筒永远是“已放”），再告诉服务器；失败了下次刷新时再补
    opened(it) {
      if (app.mode !== 'owner' || !it.id) return;
      const s = ledger(); const first = !s.has(it.id); s.add(it.id); store.set('opened.' + skyId, JSON.stringify([...s]));
      if (first) track('firework_opened', { sky_id: skyId, opened_n: s.size });
      queueOpened(skyId, it.id);
    },
    main(st) {
      if (app.mode === 'loading') return false;
      if (app.mode === 'error') { app.mode = 'loading'; sky.tick(); refresh(); return false; }
      if (app.mode === 'landing') { openCreate(true); return false; }
      if (app.mode === 'owner') {
        // 零点后还有没放的：主按钮直接把下一支送上发射台，不用先去仓库里找
        if (!st.after && nowMs() >= app.unlockAt) return false; // 本机到零点、仓库还在解封：按钮先不动
        const next = st.after ? st.items.findIndex((x) => !x.opened) : -1;
        if (next >= 0) sky.fire(next); else if (st.after && st.items.length) sky.openFinale(); else openShare();
        return false;
      }
      if (st.items.some((x) => x.mine && x.landing)) return false; // 筒还在往仓库里飞
      if (st.items.some((x) => x.mine)) { if(preview)location.reload();else goMySky(); return false; }
      track('firework_panel_open', { sky_id: skyId }); // 朋友点了“给 TA 放一支”：和 firework_sent 相比，就是朋友这一步的转化率
      openSigns(); return false;
    },
    // 本机到零点：先在本机庆祝（不等后台），再错峰去问后台要解封的数据——主人优先取信，访客稍后刷新，持续失败时退避
    zero() {
      if (app.mode !== 'owner' && app.mode !== 'friend') return; // 加载中、首页、出错都不算（元旦当天打开链接，加载那一下 ms 也是 0）
      if (!app.zeroAt) {
        app.zeroAt = Date.now();
        if (app.sawCount && !store.get('cheer.' + skyId)) { store.set('cheer.' + skyId, '1'); celebrate('full'); }
      }
      if (zeroPoll === null) {
        const delay = app.mode === 'owner' ? Math.random()*2000 : 2500 + Math.random()*10000;
        zeroPoll = setTimeout(pollUnlock, delay);
      }
    },
  };
  let zeroPoll = null, zeroAttempts = 0, lastSec = '';
  function pollUnlock() {
    const gap = Math.min(24000, 3000 * 2 ** Math.min(3, zeroAttempts));
    zeroPoll = setTimeout(pollUnlock, gap * (1 + Math.random() * 0.5));
    if (document.hidden || activeRead || navigator.onLine === false) return;
    zeroAttempts++;
    refresh(true);
  }
  function stopUnlockPoll() {
    zeroAttempts = 0;
    clearTimeout(zeroPoll);
    zeroPoll = null;
  }
  const ledger = () => { try { return new Set(JSON.parse(store.get('opened.' + skyId) || '[]')); } catch (e) { return new Set(); } };
  if (qs.has('mute')) Sky.mute(true);
  let sky; sky = startSky(T);

  // Disconnects can leave a full collection to sync. Bound the backlog and
  // let the next successful read retry any unconfirmed marks.
  const marks = new Map();
  let writing = 0;
  function queueOpened(id, firework) {
    if (marks.has(firework)) return;
    marks.set(firework, {id, started:false});
    drainMarks();
  }
  function drainMarks() {
    for (const [firework, mark] of marks) {
      if (writing >= 2) return;
      if (mark.started) continue;
      const key = store.get('owner.' + mark.id);
      if (!key) { marks.delete(firework); continue; }
      writing++;
      mark.started = true;
      rpc('nys_mark_opened', {p_id:mark.id, p_owner_key:key, p_firework:firework})
        .then(result => {
          if (result.error) {
            // Stop the queued batch on failure, without dropping the local ledger.
            for (const [k,v] of marks) if (!v.started) marks.delete(k);
          }
        }).finally(() => { marks.delete(firework); writing--; drainMarks(); });
    }
  }

  // ---------- 读一片夜空 ----------
  // quiet：后台定时刷新、切回页面时的刷新，失败了不打扰人；只有用户自己点的操作失败才提示
  let activeRead = null, readVersion = 0, lastReadAt = 0;
  let retryTimer = null, retryCount = 0;
  function retryFirstRead(id) {
    if (retryTimer !== null || retryCount >= 2 || document.hidden || navigator.onLine === false) return;
    const delay = [1800, 5500][retryCount++] + Math.random()*1200;
    retryTimer = setTimeout(function retryLoad() {
      retryTimer = null;
      if (id === skyId && app.mode === 'error' && navigator.onLine !== false) refresh(true);
    }, delay);
  }
  function refresh(quiet) {
    if (!skyId || (quiet && document.hidden)) return;
    if (activeRead && activeRead.id === skyId) return activeRead.promise;
    const task = {id:skyId};
    activeRead = task;
    task.promise = applyRefresh(quiet, task, ++readVersion).finally(() => {
      if (activeRead === task) activeRead = null;
    });
    return task.promise;
  }
  async function applyRefresh(quiet, task, version) {
    if (!skyId) return;
    const id = task.id;
    // A background read can be the first successful load after a network error.
    const ownerKey = store.get('owner.' + skyId), firstLoad = app.mode === 'loading' || app.mode === 'error';
    const initial=pending?.id===skyId?pending:null;pending=null;
    let t0=initial?.time??Date.now();
    let r=await (initial?.promise??readSky(skyId,ownerKey));
    // If connectivity returned during a failing request, retry that read once
    // after both routes finish. Never replay writes in response to online.
    if (task.reconnected && r.error === 'network' && !document.hidden && version === readVersion && id === skyId) {
      t0 = Date.now();
      r = await readSky(id,ownerKey);
    }
    if (version !== readVersion || id !== skyId) return;
    if (app.data?.id === id && app.data.unlocked && r.unlocked === false) return;
    const t1 = Date.now();
    if (rehearsal && r.error === 'closed') {
      stopUnlockPoll(); skyId = null; location.replace('/'); return;
    }
    if (r.error === 'not_found') { stopUnlockPoll(); sky.toast(t('notFound'), 3200); skyId = null; cleanUrl(); return landing(); }
    if (r.error) {
      // 第一次就没打开：别让按钮一直停在“正在打开”，换成“重新加载”
      if (app.mode === 'loading' || app.mode === 'error') { if (app.mode === 'loading') track('load_failed', { sky_id: skyId, error: r.error, ms: Date.now() - t0 }); app.mode = 'error'; sky.tick(); if (r.error === 'network') retryFirstRead(id); }
      if (!quiet) sky.toast(t('err_network'), 3200);
      return;
    }
    // 校准本机时间：服务器的“现在”大约是请求来回的正中间；只信来回最快的那一次（网慢时那次误差大）
    if (t1 - t0 <= app.rtt) { app.rtt = t1 - t0; app.offset = Date.parse(r.now) - (t0 + t1) / 2; }
    clearTimeout(retryTimer); retryTimer = null; retryCount = 0;
    lastReadAt = t1;
    app.data = r; app.unlockAt = Date.parse(r.unlock_at);
    if (r.unlocked || nowMs() < app.unlockAt) {
      if (!r.unlocked) app.zeroAt = 0;
      stopUnlockPoll();
    }
    app.mode = r.role === 'owner' ? 'owner' : 'friend';
    if (app.mode === 'owner') store.set('mine', skyId);
    document.title = t('docTitleSky', { owner: r.owner_name });
    let items = r.mine ? [toItem(r.mine, true)] : [];
    if (app.mode === 'owner') {
      const L = r.unlocked ? ledger() : new Set();
      items = (r.items || []).map((f) => { const it = toItem(f); if (L.has(f.id)) it.opened = true; return it; });
      // 本机记过“已放”、服务器还没记上的：悄悄补一次，不等结果
      (r.items || []).forEach((f) => { if (L.has(f.id) && !f.opened) queueOpened(skyId, f.id); });
    }
    sky.load({ view: app.mode === 'owner' ? 'owner' : 'friend', owner: r.owner_name, count: r.count, after: r.unlocked, items });
    if(r.unlocked && app.mode==='owner'){
      const next=items.findIndex(it=>!it.opened);
      if(next>=0)warmBloom(items[next],next);
    }
    if (firstLoad) {
      if (window.NYS_TRACK) NYS_TRACK.set({ sky_id: skyId, role: app.mode });
      track('sky_view', { role: app.mode, unlocked: !!r.unlocked, count: r.count || 0, already_sent: !!r.mine, load_ms: t1 - t0, just_made: justMade });
    }
    if (window.SkyMotion && SkyMotion.setLively) SkyMotion.setLively(app.mode === 'friend' && r.unlocked);
    if (workshop && (r.mine || r.role!=='friend')) $('welcomeSky')?.dismiss?.();
    if (firstLoad && app.mode==='friend' && !r.mine) openSigns(true);

    if (firstLoad && !justMade) stampCart(); // 打开链接：数据到了，题签像开好夜空时那样盖章落下
    if (r.unlocked && !store.get('cheer.' + skyId)) {
      store.set('cheer.' + skyId, '1');
      // 零点后才新开的夜空：开它的人不演。陪着数过倒数、只是后台先回了话：照样演完整版。其他（零点后才第一次打开）：迟到版
      if (!justMade) celebrate(app.sawCount ? 'full' : 'late'); // 同步演：迟到版的“元旦快乐！”直接顶替平常那句，不先闪一下
    }
    if (firstLoad && app.mode==='owner' && (justMade || replying)) openShare();
  }
  // 零点仪式。full：陪着数到零点的人——撕页、朱红大印章、年兽跳、孔明灯、流星；late：零点后才第一次打开——只有灯、跳和一句“元旦快乐”
  // 不放烟花（烟花一次只放一支、只放朋友的）
  function celebrate(kind) {
    track('celebrate', { kind, role: app.mode, count: app.data ? app.data.count : null });
    const full = kind === 'full', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (full) {
      const cal = document.querySelector('.cal:not(.cal-tear)');
      if (!still && cal && cal.animate) {
        // 撕下来的就是刚才数到 0 的那一页
        const page = document.createElement('div');
        page.className = 'cal cal-tear'; page.setAttribute('aria-hidden', 'true');
        page.innerHTML = `<div class="cal-head">${esc(t('calBefore'))}</div><div class="cal-num">0</div><div class="cal-unit">${esc(t('calSecs'))}</div>`
          + `<div class="cal-time">${esc(t('calLast'))}</div><div class="cal-foot">${esc(t('calFoot'))}</div>`;
        // 撕口：上沿一排不齐的锯齿（夹子那一截留在原处）
        const zz = []; for (let k = 0; k <= 14; k++) zz.push(`${(k / 14 * 100).toFixed(1)}% ${[3, 9, 1, 7, 4, 10, 2, 8, 5, 1, 9, 3, 7, 2, 6][k]}px`);
        page.style.clipPath = `polygon(${zz.join(',')}, 100% 100%, 0 100%)`;
        cal.after(page);
        // 一整张不透明的纸：先被拽一下，再往左下翻落、一直飞出屏幕底边（先移再转，方向才是屏幕上的左下）
        const a = page.animate([
          { transform: 'translate(0, 0) rotate(2.2deg)' },
          { transform: 'translate(-6px, 8px) rotate(-4deg)', offset: 0.21, easing: 'ease-in' },
          { transform: 'translate(-150px, 160vh) rotate(-38deg)' }, // 160vh：小屏黄历本身缩到 .74，位移也跟着缩，要多给一点才真的飞出底边
        ], { duration: 1650, easing: 'cubic-bezier(.45, 0, .8, .4)', fill: 'forwards' });
        a.onfinish = a.oncancel = () => page.remove();
      }
      // 题签、黄历：等撕页落走后再缩到零点后的大小（只有这里有动画，打开页面、刷新都直接是最终大小）
      stage.classList.add('cheering', 'is-after'); setTimeout(() => stage.classList.remove('cheering'), 2600);
      bigStamp(still);
      app.cheerUntil = Date.now() + 3200; setTimeout(() => sky.tick(), 3250);
    } else {
      speak(t('sayLate'), 2400);
    }
    document.querySelectorAll('.nian').forEach((n) => { n.classList.remove('leap'); void n.getBoundingClientRect(); n.classList.add('leap'); setTimeout(() => n.classList.remove('leap'), 2200); });
    if (window.SkyMotion && SkyMotion.cheer) SkyMotion.cheer();
    const mb = document.getElementById('mainBtn'); mb.classList.add('hint'); setTimeout(() => mb.classList.remove('hint'), 9000);
  }
  // 朱红大印章“跨年啦 / 元旦快乐”：啪地盖下来，停 2.5 秒，往上抽走飞出屏幕。全程不透明
  function bigStamp(still) {
    const s = document.createElement('div'); s.className = 'ny-stamp'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<b>${esc(t('stampBig'))}</b><span>${esc(t('stampSmall'))}</span>`;
    stage.append(s);
    if (still || !s.animate) return void setTimeout(() => s.remove(), 3000);
    s.animate([
      { transform: 'translate(-50%, -50%) rotate(4deg) scale(1.8)' },
      { transform: 'translate(-50%, -50%) rotate(-7deg) scale(.94)', offset: 0.7 },
      { transform: 'translate(-50%, -50%) rotate(-6deg)' },
    ], { duration: 320, easing: 'cubic-bezier(.2, 1.3, .4, 1)' });
    setTimeout(() => {
      const a = s.animate([{ transform: 'translate(-50%, -50%) rotate(-6deg)' }, { transform: 'translate(-50%, -420%) rotate(-14deg) scale(.7)' }],
        { duration: 420, easing: 'cubic-bezier(.5, 0, .9, .5)', fill: 'forwards' });
      a.onfinish = a.oncancel = () => s.remove();
    }, 2780);
  }
  function openSigns(onArrival=false){
    if($('signs') || !app.data) return;
    if(T.draft.get()?.msg){sky.openSheet();return;}
    let initial=[];
    try{initial=JSON.parse(store.get('answers.'+skyId)||'[]')}catch{}
    if(!Array.isArray(initial)||initial.length>3||initial.some(i=>!Number.isInteger(i)||i<0||i>5))initial=[];
    const welcomeKey='welcomed.'+skyId;
    const restore=preview?null:()=>privatePanel(false);
    if(onArrival && workshop && !initial.length && (preview||!(store.get(welcomeKey)||sess.get(welcomeKey)))){
      workshop.invite(stage,app.data.owner_name,()=>openSigns(),restore);
      // Count the first display, even if a friend closes WeChat before tapping.
      if(!preview && (rehearsal||!store.set(welcomeKey,'1')))sess.set(welcomeKey,'1');
      return;
    }
    track('sign_open');
    SkySigns.mount({owner:app.data.owner_name,track,initial,workshop,restore,
      save:a=>store.set('answers.'+skyId,JSON.stringify(a)),
      submit:sky.sendSign,manual:sky.customize,close:()=>{sky.tick();$('mainBtn').focus({preventScroll:true})}});
  }
  function landing() {
    app.mode = 'landing'; app.unlockAt = DEFAULT_UNLOCK; document.title = t('docTitle');
    if (window.NYS_TRACK) NYS_TRACK.set({ role: 'none', sky_id: null });
    track('landing_view', { has_own_sky: !!store.get('mine') });
    sky.load({ view: 'owner', owner: '', count: 0, after: false, items: [] });
  }
  function goMySky() {
    const mine = store.get('mine');
    // 自己还没有夜空：回首页并直接弹出“开一片跨年夜空”，少点一下
    track('return_invite_start');
    sess.set('returnTo',app.data.owner_name);
    // Stay on this page: loading a new one cuts the music off and starts it again.
    replying = true;
    stopUnlockPoll(); clearTimeout(retryTimer); retryTimer = null; retryCount = 0; readVersion++;
    Object.assign(app, { data: null, sawCount: false, zeroAt: 0, cheerUntil: 0, unlockAt: DEFAULT_UNLOCK });
    clearTimeout(speak.t); sayOver = null; sayKey = '';
    document.getElementById('cardWrap').hidden = true; document.getElementById('toast').hidden = true;
    if (window.SkyMotion && SkyMotion.setLively) SkyMotion.setLively(false);
    if (sky.st) Object.assign(sky.st, { busy: false, armed: false }); // a firework still in the air must not hold up the new sky
    skyId = mine && store.get('owner.' + mine) ? mine : null;
    history.pushState(null, '', location.pathname + (skyId ? '?s=' + skyId : ''));
    if (!skyId) { landing(); setTimeout(() => { if (app.mode === 'landing') openCreate(false); }, 450); return; }
    app.mode = 'loading'; document.title = t('docTitleLoading');
    sky.load({ view: 'owner', owner: '', count: 0, after: false, items: [] });
    refresh();
  }
  // Fade the music before a page load that cannot be avoided.
  const leave = (go) => window.Sky?.leave ? Sky.leave(go) : go();
  // Back returns to the friend's sky.
  window.addEventListener('popstate', () => {
    if (!preview && (new URLSearchParams(location.search).get('s') || null) !== skyId) leave(() => location.reload());
  });

  // ---------- 开夜空、邀请：和放烟花同一种纸面板 ----------
  const stage = document.getElementById('stage');
  stage.insertAdjacentHTML('beforeend', `
    <div class="sheet-wrap" id="createWrap" hidden><div class="sheet">
      <button class="sheet-close" type="button" data-close data-ta="close">×</button>
      <h2 data-t="createTitle"></h2>
      <input id="ownerName" maxlength="12" autocomplete="nickname" data-tp="namePh">
      <p class="field-err" id="nameErr" hidden></p>
      <button class="fuse" id="createBtn"><i></i><span data-t="createGo"></span></button>
      <button class="mini-link recovery" id="restoreSky" data-t="restoreSky" type="button"></button>
    </div></div>
    <div class="sheet-wrap" id="shareWrap" hidden><div class="sheet">
      <button class="sheet-close" type="button" data-close data-ta="close">×</button>
      <h2 data-t="shareTitle"></h2>
      <button class="pill" id="sgInvite" data-t="poster"></button>
      <button class="fuse" id="shareBtn"><i></i><span id="shareGoTxt"></span></button>
      <button class="mini-link" id="copyMini" type="button" data-t="copyLink"></button>
      <div class="linkbox"><input id="shareLink" readonly data-ta="inviteLink"><button class="pill" id="copyShare" type="button" data-t="copyLink"></button></div>
      <p class="owner-note" data-t="ownerKeyNote"></p>
      <button class="mini-link recovery" id="backupSky" data-t="backupSky" type="button"></button>
    </div></div>
    <div class="sheet-wrap" id="privateWrap" hidden><div class="sheet">
      <button class="sheet-close" type="button" data-close data-ta="close">×</button>
      <h2 id="privateTitle"></h2>
      <p class="owner-note" data-t="privateNote"></p>
      <input id="privateCode" autocomplete="off" spellcheck="false" autocapitalize="off" data-ta="privateLabel">
      <button type="button" class="pill" id="copyPrivate" data-t="copyPrivate" hidden></button>
      <p class="field-err" id="privateErr" hidden></p>
      <button class="fuse" id="privateGo" type="button"><span></span></button>
    </div></div>
    <div class="wx-guide" id="wxGuide" hidden>
      <svg class="wx-arrow" viewBox="0 0 120 150" aria-hidden="true"><path d="M20 144 C24 112 40 84 62 62 C76 48 88 38 100 26" /><path d="M74 21 C84 22 92 21 102 19 C100 29 99 38 99 47" /></svg>
      <p class="wx-guide-text"><span data-t="wxStep1"></span><br><span class="wx-sub" data-t="wxStep2"></span></p>
      <button class="pill" type="button" data-t="wxGot"></button>
    </div>
    <button class="lang-btn" id="langBtn" type="button"></button>`);
  const $ = (id) => document.getElementById(id);
  $('sgReset').onclick=()=>{
    if($('fuse').disabled)return;
    if($('msg').value.trim() && !confirm(lang==='zh'?'放弃当前留言，回到选烟花？':'Discard the draft and return to the choices?'))return;
    T.draft.set(null);
    $('msg').value=$('sign').value='';
    sky.closeSheet(); openSigns();
  };
  const isWeChat = /MicroMessenger/i.test(navigator.userAgent);
  // Android WeChat scales text through its bridge; iOS is handled in app.css.
  function plainTextSize() {
    try {
      const reset = () => WeixinJSBridge.invoke('setFontSizeCallback', { fontSize: 0 });
      reset(); WeixinJSBridge.on('menu:setfont', reset);
    } catch {}
  }
  if (isWeChat && /Android/i.test(navigator.userAgent)) {
    if (window.WeixinJSBridge) plainTextSize();
    else document.addEventListener('WeixinJSBridgeReady', plainTextSize, { once: true });
  }
  let creation = null;
  function setCreation(task) {
    creation=task;
    $('ownerName').readOnly=!!task;
    $('createBtn').disabled=!!task;
    $('restoreSky').disabled=!!task;
    $('createBtn').querySelector('span').textContent=t(task?'creating':'createGo');
  }
  ['createWrap','shareWrap'].forEach(id=>$(id).addEventListener('click',e=>{
    if(e.target.id!==id && !e.target.closest('[data-close]'))return;
    $(id).hidden=true;
    if(id==='createWrap' && creation)setCreation(null);
  }));
  $('ownerName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('createBtn').click(); } });
  // 输入错误就地提示：框变朱红、抖一下，下面一行小红字；一开始打字就消失
  function fieldErr(input, errEl, msg) {
    errEl.textContent = msg; errEl.hidden = false;
    input.classList.remove('bad'); void input.offsetWidth; input.classList.add('bad');
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
  }
  $('ownerName').addEventListener('input', () => { $('nameErr').hidden = true; $('ownerName').classList.remove('bad'); });

  // focus：只有用户亲手点了按钮才自动聚焦（微信里没有点击也弹不出键盘，聚焦只会引起滚动）；preventScroll 防止面板上升途中把舞台滚走
  function openCreate(focus) {
    const nm = $('ownerName'); if (!nm.value) nm.value = store.get('signer') || ''; // 放过烟花的朋友：署名先填进来
    if(replying&&sess.get('returnTo')){
      $('createWrap').querySelector('h2').textContent=lang==='zh'?'开一片自己的夜空':'Create your own sky';
      $('createBtn').querySelector('span').textContent=lang==='zh'?'开好后，邀对方回赠':'Create & invite them back';
    }
    $('createWrap').hidden = false; track('create_open'); if (focus) setTimeout(() => nm.focus({ preventScroll: true }), 380);
  }
  function closePrivate() {
    $('privateWrap').hidden = true;
    $('privateCode').value = '';
  }
  function privatePanel(backup) {
    const code = $('privateCode');
    if (backup && (app.mode !== 'owner' || !store.get('owner.' + skyId))) return;
    $('copyPrivate').hidden = !backup;
    code.readOnly = backup;
    code.value = backup ? backupPrefix + skyId + '.' + store.get('owner.' + skyId) : '';
    $('privateErr').hidden = true;
    const label = backup ? 'backupSky' : 'restoreSky';
    $('privateTitle').dataset.t = label;
    $('privateTitle').textContent = t(label);
    const span = $('privateGo').querySelector('span');
    span.dataset.t = backup ? 'close' : 'restoreSky';
    span.textContent = t(span.dataset.t);
    $('privateWrap').hidden = false;
    if (backup) code.select(); else code.focus();
  }
  $('copyPrivate').onclick = async () => {
    const code = $('privateCode');
    if (!code.readOnly || !code.value || $('privateWrap').hidden) return;
    if (!await copyText(code.value, null, t('privateCopied')) && code.readOnly && code.value) {
      code.select();
      fieldErr(code, $('privateErr'), t('copyPrivateFail'));
    }
  };
  $('restoreSky').onclick = () => privatePanel(false);
  $('backupSky').onclick = () => privatePanel(true);
  $('privateWrap').onclick = e => {
    if (e.target === $('privateWrap') || e.target.closest('[data-close]')) closePrivate();
  };
  $('privateGo').onclick = async () => {
    const code = $('privateCode'), btn = $('privateGo');
    if (code.readOnly) return closePrivate();
    const fail = key => fieldErr(code, $('privateErr'), t(key));
    const input = code.value, data = parseBackup(input);
    if (!data) return fail('badBackup');
    if (app.mode === 'friend' && skyId && data.id !== skyId) return fail('wrongSky');
    btn.disabled = true;
    const r = await readSky(data.id, data.key);
    btn.disabled = false;
    if ($('privateWrap').hidden || code.value !== input || code.readOnly) return;
    if (r.error === 'network') return fail('err_network');
    if (r.role !== 'owner') return fail('badBackup');
    if (!rememberOwner(data.id, data.key)) return fail('storageFail');
    closePrivate();
    leave(() => location.replace(skyUrl(data.id)));
  };
  $('createBtn').addEventListener('click', async () => {
    const name = $('ownerName').value.trim();
    if (!name) return fieldErr($('ownerName'), $('nameErr'), t('err_name_required'));
    if (creation) return;
    const task={}; setCreation(task);
    const slot = 'creating.' + name;
    const key = prepareCreation(slot);
    const r = key ? await rpc('nys_create_once', { p_name:name, p_lang:lang, p_key:key, p_device:friendKey }) : {error:'storageFail'};
    // Closing detaches this request. Keep the same idempotency key for a retry.
    if(creation!==task)return;
    setCreation(null);
    if (!r.error && !rememberOwner(r.id,key)) r.error='storageFail';
    if (r.error === 'storageFail') return fieldErr($('ownerName'), $('nameErr'), t('storageFail'));
    if (r.error && r.error !== 'network' && store.get(slot) === key) store.clear(slot);
    if (r.error) track('create_failed', { error: r.error });
    if (r.error) return /^(too_long|blocked|name_required)$/.test(r.error) ? fieldErr($('ownerName'), $('nameErr'), t('err_' + r.error)) : sky.toast(t('err_' + r.error), 3200);
    if (store.get(slot) === key) store.clear(slot);
    skyId = r.id; app.mode = 'loading'; cleanUrl(); sky.tick();
    track('sky_created', { sky_id: r.id, name_len: [...name].length });
    $('createWrap').hidden = true; document.getElementById('toast').hidden = true; justMade = true; await refresh();
  });
  let justMade = false, replying = qs.has('reply');

  $('sgInvite').onclick=()=>{
    if(app.mode!=='owner')return;

    skyPrint({owner:app.data.owner_name,url:skyUrl(skyId)});
  };
  $('cardBody').addEventListener('click',e=>{
    if(e.target.id!=='sgReport'||app.mode!=='owner'||!app.data.unlocked)return;

    skyPrint({owner:app.data.owner_name,results:SkySigns.results(sky.st.items.filter(x=>x.opened))});
  });
  function openShare() {
    const to=replying?sess.get('returnTo'):null;
    if(to)sess.set('returnTo','');
    $('shareWrap').querySelector('h2').textContent=to?(lang==='zh'?'邀请 '+to+' 回赠':'Invite '+to+' back'):t('shareTitle');
    $('shareLink').value = skyUrl(skyId);
    $('shareWrap').classList.remove('manual-copy');
    $('shareGoTxt').textContent = t(isWeChat ? 'shareGoWx' : 'shareGo');
    $('shareWrap').classList.toggle('in-wx', isWeChat); // 微信里不露长网址：主按钮指向右上角，复制链接退成一行小字
    $('shareWrap').hidden = false; track('share_open', { sky_id: skyId, just_made: justMade });
    if (justMade) { justMade = false; stampCart(); }
  }
  // 开好夜空：题签像盖章一样落下来一下
  function stampCart() {
    const c = $('cart'); if (!c.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    c.animate([{ transform: 'translateY(-18px) scale(1.5) rotate(-6deg)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: 0.62 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2, 1.2, .4, 1)', delay: 260, fill: 'backwards' });
  }
  // 复制成功：按钮上的字变成“已复制”一会儿，再出一张纸条
  function copied(btn, msg) {
    sky.toast(msg || t('copied'));
    if (!btn) return; const lab = btn.querySelector('span') || btn, key = lab.dataset.t;
    lab.textContent = t('copiedShort'); btn.classList.add('ok');
    clearTimeout(btn._t); btn._t = setTimeout(() => { lab.textContent = t(key); btn.classList.remove('ok'); }, 1600);
  }
  // 复制：先用剪贴板接口，不行就临时放一个看不见的文本框来复制
  async function copyText(text, btn, msg) {
    try { await navigator.clipboard.writeText(text); copied(btn, msg); return true; } catch (e) {}
    const ta = document.createElement('textarea'); ta.value = text; ta.readOnly = true;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.append(ta);
    let ok = false; try { ta.select(); ta.setSelectionRange(0, 9999); ok = document.execCommand('copy'); } catch (e) {} ta.remove();
    if (ok) { copied(btn, msg); return true; }
    return false;
  }
  $('copyShare').addEventListener('click', async () => { track('share_click', { sky_id: skyId, method: 'copy_link' }); if (!(await copyText($('shareLink').value, $('copyShare')))) { $('shareLink').select(); sky.toast(t('copyFail'), 3200); } });
  $('shareLink').addEventListener('click', (e) => e.target.select());
  $('copyMini').addEventListener('click', async () => {
    track('share_click', { sky_id: skyId, method: 'copy_link_wx' });
    if (!(await copyText($('shareLink').value, $('copyMini')))) {
      $('shareWrap').classList.add('manual-copy');
      $('shareLink').select();
      sky.toast(t('copyFail'), 3200);
    }
  });
  $('shareBtn').addEventListener('click', async () => {
    track('share_click', { sky_id: skyId, method: isWeChat ? 'wechat_guide' : navigator.share ? 'native_share' : 'copy_fallback' });
    if (isWeChat) { $('wxGuide').hidden = false; return; } // 微信里网页没法直接发卡片：指给他看右上角的「···」
    if (navigator.share) { try { await navigator.share({ title: document.title, text: t('shareText'), url: $('shareLink').value }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    if (!(await copyText($('shareLink').value, $('copyShare')))) { $('shareLink').select(); sky.toast(t('copyFail'), 3200); }
  });
  $('wxGuide').addEventListener('click', () => ($('wxGuide').hidden = true));


  // ---------- 语言 ----------
  function applyLang() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    $('langBtn').textContent = t('langBtn');
    $('welcomeSky')?.relabel?.();
    $('signs')?.relabel();
    T.inks.forEach((k, i) => (k.name = t('inks')[i]));
    document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
    document.querySelectorAll('[data-tp]').forEach((el) => (el.placeholder = t(el.dataset.tp)));
    document.querySelectorAll('[data-ta]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.ta)));
    if (app.data && app.mode !== 'landing') document.title = t('docTitleSky', { owner: app.data.owner_name });
    else document.title = t(app.mode === 'loading' || app.mode === 'error' ? 'docTitleLoading' : 'docTitle'); // 打开别人的链接还没拿到名字时，别写“我的”
    sayKey = ''; sky.relabel();
  }
  $('langBtn').addEventListener('click', () => { lang = lang === 'zh' ? 'en' : 'zh'; applyLang(); track('lang_switch', { to: lang }); });

  if (rehearsal) window.NYS_REHEARSAL?.init(async mode => {
    if (app.mode !== 'owner' || !skyId || app.data?.unlocked) return;
    const result = await rpc('advance', {p_id:skyId, p_owner_key:store.get('owner.'+skyId), mode});
    if (!result.ok) return sky.toast(t(result.error === 'closed' ? 'err_closed' : 'err_network'));
    if (activeRead) await activeRead.promise;
    await refresh();
  });

  // ---------- 开始 ----------
  if (skyId) app.mode = 'loading';
  applyLang();
  if (skyId) refresh();
  else {
    const mine = store.get('mine');
    if (mine && store.get('owner.' + mine) && !qs.has('new')) { skyId = mine; app.mode = 'loading'; document.title = t('docTitleLoading'); cleanUrl(); sky.tick(); refresh(); }
    else { landing(); if (qs.has('new')) setTimeout(() => openCreate(false), 450); }
  }
  // 页面开着时，每 30 秒悄悄更新一次（主人能看到新放进来的筒）；切回页面时也更新。失败了不提示
  setInterval(() => {
    const elapsed = Date.now() - lastReadAt;
    if (zeroPoll === null && (elapsed < 0 || elapsed >= 3000)) refresh(true);
  }, 30000);
  window.addEventListener('pageshow', e => {
    if (e.persisted && skyId) refresh(true);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && skyId) refresh(true); });
  window.addEventListener('online', () => {
    if (!skyId || document.hidden) return;
    zeroAttempts = 0;
    if (activeRead?.id === skyId) activeRead.reconnected = true;
    else refresh(true);
  });
})();
