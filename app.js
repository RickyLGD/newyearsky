// 我的跨年夜空 · 正式版页面逻辑：连后台、认身份、开夜空、邀请、切语言、测试开关。
// 画面（场景、年兽、筒、烟花、音效）全在 index.html 和 core.js 里，这里不改观感。
(function () {
  'use strict';
  const CFG = window.NYS_CONFIG, STR = window.NYS_STR;
  const DEFAULT_UNLOCK = Date.UTC(2026, 11, 31, 16, 0, 0); // 北京时间 2027-01-01 00:00

  // ---------- 本机存储：所有键以 nys. 开头；读写失败（隐私模式等）就退回内存 ----------
  // 假后台模式下，一台手机可以扮演好几个人：每个“身份”的钥匙存在各自的前缀下（nys.@f1. 是朋友 1），语言设置大家共用
  const query=new URLSearchParams(location.search);
  // A real invitation always wins. The sample never reads or persists account data.
  const trial=!CFG.mock && query.get('play')==='1' && !query.has('s') && !query.has('new');
  const sample={mine:null,midnight:0};
  function trySky(fn,b) {
    if(fn==='nys_add_firework'){
      if(sample.mine)return {error:'already_sent'};
      sample.mine={id:'sample',tube:b.p_tube,shape:b.p_shape,signer:b.p_signer,message:b.p_message,opened:false};
      return {mine:sample.mine,count:1};
    }
    if(fn==='nys_mark_opened'&&sample.mine){sample.mine.opened=true;return {}}
    if(fn!=='nys_get_sky')return {error:'network'};
    const owner=!!sample.midnight;
    return {id:'sample',owner_name:'Ricky',role:owner?'owner':'friend',count:sample.mine?1:0,
      now:new Date().toISOString(),unlock_at:new Date(sample.midnight||Math.max(DEFAULT_UNLOCK,Date.now()+86400000)).toISOString(),
      unlocked:owner,mine:owner?null:sample.mine,items:owner?[sample.mine]:null};
  }
  const MOCK = !!(CFG.mock && window.NYS_MOCK);
  const persona = MOCK ? (localStorage.getItem('nysmock.persona') || 'me') : 'me';
  const pre = (k) => 'nys.' + (persona !== 'me' && k !== 'lang' ? '@' + persona + '.' : '') + k;
  const mem = {};
  const store = {
    get(k) { if(trial)return mem[k]??null; try { return localStorage.getItem(pre(k)); } catch (e) { return mem[k] ?? null; } },
    set(k, v) { mem[k] = v; if(trial)return; try { localStorage.setItem(pre(k), v); } catch (e) {} },
  };
  const sess = {
    get(k) { if(trial)return null; try { return sessionStorage.getItem('nys.' + k); } catch (e) { return null; } },
    set(k, v) { if(trial)return; try { sessionStorage.setItem('nys.' + k, v); } catch (e) {} },
  };
  const randHex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');

  // ---------- 语言 ----------
  const qs = query;
  let lang = qs.get('lang') === 'en' || qs.get('lang') === 'zh' ? qs.get('lang') : store.get('lang') || (/^zh/i.test(navigator.language || 'zh') ? 'zh' : 'en');
  if (qs.get('lang') === 'en' || qs.get('lang') === 'zh') store.set('lang', lang);
  function t(key, vars) {
    // 英文单数：有 key_1 这条文案、且 n 是 1 时用它（"1 friend" 而不是 "1 friends"）
    if (vars && String(vars.n) === '1' && STR[lang] && STR[lang][key + '_1'] != null) key += '_1';
    let v = (STR[lang] && STR[lang][key]) ?? STR.zh[key] ?? key;
    if (Array.isArray(v)) return vars ? v.map((x) => fill(x, vars)) : v;
    return fill(v, vars);
  }
  const fill = (s, vars) => (vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m)) : s);

  // ---------- 网址：?s=夜空编号；?dev=测试钥匙。所有人的链接都一个样，主人就是开夜空的那台手机 ----------
  let skyId = trial ? 'sample' : (qs.get('s') || '').toLowerCase().replace(/[^0-9a-z]/g, '').slice(0, 10) || null;
  if (CFG.allowDev && qs.get('dev')) sess.set('dev', qs.get('dev'));
  const devKey = CFG.allowDev ? sess.get('dev') : null;
  // 网址里只留 ?s=（和 ?lang=），测试钥匙不留，免得转发时带出去
  function cleanUrl() {
    const u = new URL(location.href); u.hash = ''; u.search = '';
    if(trial){u.searchParams.set('v','33');u.searchParams.set('play','1');}
    else if (skyId) u.searchParams.set('s', skyId);
    if (qs.get('lang')) u.searchParams.set('lang', lang);
    history.replaceState(null, '', u.pathname + u.search);
  }
  cleanUrl();
  const baseUrl = () => location.origin + location.pathname;
  const skyUrl = (id) => baseUrl() + '?s=' + id;

  let friendKey = store.get('friend');
  if (!friendKey || friendKey.length < 32) { friendKey = randHex(24); store.set('friend', friendKey); }

  // ---------- 后台：只调用 5 个 nys_ 函数 ----------
  // 两条路：先走自己域名上的转发（国内连得上），转发不存在或不通就直连 Supabase。走通的那条记在本次会话里，下次直接用。
  const ROUTES = [CFG.api ? { via: 'proxy', url: (fn) => `${CFG.api}/${fn}` } : null, { via: 'direct', url: (fn) => `${CFG.url}/rest/v1/rpc/${fn}` }].filter(Boolean);
  let route = Math.min(+(sess.get('route') || 0) || 0, ROUTES.length - 1);
  const track = (ev, p) => { if(trial)return; try { window.NYS_TRACK && NYS_TRACK.capture(ev, p); } catch (e) {} };
  async function rpcOnce(i, fn, body, ms) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const r = await fetch(ROUTES[i].url(fn), { method: 'POST', headers: { apikey: CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      // 404/405：这条路不存在（比如转发还没部署）；5xx：转发或上游出错。这几种换另一条路再试
      if (r.status === 404 || r.status === 405 || r.status >= 500) return { retry: true };
      if (!r.ok) return { data: { error: 'network' } };
      let j = null; try { j = await r.json(); } catch (e) { return { retry: true }; } // 回来的不是 JSON（比如静态站的 404 页）
      return { data: j || { error: 'network' } };
    } catch (e) { return { retry: true }; } finally { clearTimeout(timer); }
  }
  async function rpc(fn, body) {
    if(trial)return trySky(fn,body);
    if (MOCK) return window.NYS_MOCK.rpc(fn, body); // 假后台：一个请求都不发
    if (CFG.mock) return { error: 'network' }; // 开了 mock 但 mock.js 没加载：宁可报错也不连真库
    for (let k = 0; k < ROUTES.length; k++) {
      const i = (route + k) % ROUTES.length;
      const res = await rpcOnce(i, fn, body, k === 0 && ROUTES.length > 1 ? 7000 : 12000);
      if (res.retry) continue;
      if (i !== route) { route = i; sess.set('route', String(i)); }
      if (!trial && window.NYS_TRACK) NYS_TRACK.set({ via: ROUTES[i].via });
      return res.data;
    }
    track('rpc_failed', { fn });
    return { error: 'network' };
  }

  // Overlap the first read with building the scene and controls. Never race writes.
  const readSky=(id,key)=>rpc('nys_get_sky',{p_id:id,p_owner_key:key,p_friend_key:key?null:friendKey});
  let pending=skyId?{id:skyId,time:Date.now(),promise:readSky(skyId,store.get('owner.'+skyId))}:null;

  // ---------- 状态 ----------
  // sawCount：这台设备在主人/朋友视角下陪着数过倒数（零点前至少跳过一次），零点才演完整版；cheerUntil：大印章盖着时年兽只跳不说
  const app = { mode: skyId ? 'loading' : 'landing', data: null, offset: 0, rtt: Infinity, unlockAt: DEFAULT_UNLOCK, isTest: false, sawCount: false, zeroAt: 0, cheerUntil: 0 };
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
    shapeIcon: (s) => `<span class="sh-ic" aria-hidden="true"><img src="fw/${(FW_BY_SHAPE[s] || [])[0]}.webp" alt=""></span>`,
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
      const loading = app.mode === 'loading', failed = app.mode === 'error', landing = app.mode === 'landing' || loading || failed;
      // 记下“这台设备陪着数过倒数”：只有这样零点才演完整版
      if ((app.mode === 'owner' || app.mode === 'friend') && !o.after && !o.zero) app.sawCount = true;
      document.getElementById('stage').classList.toggle('is-loading', loading); // 加载中题签、黄历先不出现
      const newYear = o.after || o.zero, unsealing = o.zero && !o.after && o.view === 'owner' && !landing;
      const cartTxt = landing ? t('siteTitle') : t('cart', { owner: o.owner });
      set('cart', esc(cartTxt));
      const cart=document.getElementById('cart'),len=[...cartTxt].length>13?'xl':[...cartTxt].length>9?'l':'';
      if(cart.dataset.len!==len)cart.dataset.len=len;
      const offerTrial=!MOCK&&!trial&&(app.mode==='landing'||(app.mode==='owner'&&!o.n));
      const tip = offerTrial ? `<a class="play-link" href="sky.html?v=33&play=1&amp;lang=${lang}">${lang==='zh'?'试玩三道题 →':'Try the quiz →'}</a>` : loading ? esc(t('tipLoading')) : landing || o.view !== 'owner' ? ''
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
        set('calTime', esc(t('calLast'))); set('calFoot', esc(app.isTest ? t('calFootTest') : t('calFoot')));
        if (lastSec !== o.s) { lastSec = o.s; const n = document.getElementById('calNum');
          if (n.animate) n.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }); }
      } else if (!newYear) {
        set('calHead', esc(t('calBefore'))); set('calNum', o.d); set('calUnit', esc(t('calDays')));
        set('calTime', `${o.h}<small>${t('calH')}</small>${o.m}<small>${t('calM')}</small>${o.s}<small>${t('calS')}</small>`); set('calFoot', esc(app.isTest ? t('calFootTest') : t('calFoot')));
      } else {
        set('calHead', esc(t('calJan'))); set('calNum', '1'); set('calUnit', esc(t('calUnitAfter'))); set('calTime', esc(t('calYear'))); set('calFoot', esc(t('calFootAfter')));
      }
      const owner = o.view === 'owner', left = owner && o.after ? o.n - (o.opened || 0) : 0;
      const friendBtn = [...(o.owner || '')].length <= (lang === 'en' ? 8 : 5) ? t('btnFriend', { owner: o.owner }) : t('btnFriendShort');
      set('mainBtn', esc(loading ? t('btnLoading') : failed ? t('btnRetry') : landing ? t('btnCreate')
        : owner ? (unsealing ? t('btnUnsealing') : o.armed ? t(o.arming ? 'btnArming' : 'btnHold') : o.busy && o.card ? t('btnCard') : o.busy ? t('btnBusy') : left > 0 ? t('btnNext') : o.after && o.n ? t('btnFinale') : t('btnInvite'))
        : o.depositing ? t('sending') : o.mine ? (trial?(lang==='zh'?'到零点，看我的烟花':'Jump to midnight'):t('btnMine')) : friendBtn));
      const mb = document.getElementById('mainBtn'); mb.disabled=!!o.depositing; mb.classList.toggle('is-wait', o.depositing || loading || unsealing || (owner && !!o.busy)); mb.classList.toggle('is-hold', owner && !!o.armed);
    },
    async add(d) {
      // The locked API exposes tube and shape. For generated messages, use independent
      // wrapping until the words are unlocked. Manual designs retain their own artwork.
      const answers=SkySigns.read(d.msg);
      const wrapped=answers.length && (d.generated ||
        (d.shape===SkySigns.shapes[answers[1]??answers[0]] && d.ink===answers[0]%5 &&
        ['zh','en'].some(l=>SkySigns.phrase(answers,l)===d.msg)));
      const body = { p_id: skyId, p_friend_key: friendKey, p_tube: wrapped?Math.floor(Math.random()*5):d.ink, p_shape: wrapped?['ju','xin','xing'][Math.floor(Math.random()*3)]:d.shape, p_message: wrapped?d.msg+(answers.length===3?" ✧":" ✦"):d.msg, p_signer: d.name };
      let r = await rpc('nys_add_firework', body);
      if (r.error === 'network') { // 网断了：等一下自动再试一次
        await new Promise((ok) => setTimeout(ok, 1200));
        r = await rpc('nys_add_firework', body);
        // 第一次其实放成功了、只是回包丢了：服务器会说 already_sent，取回自己那支，当作成功
        if (r.error === 'already_sent') { const g = await rpc('nys_get_sky', { p_id: skyId, p_owner_key: null, p_friend_key: friendKey }); if (g.mine) return { item: toItem(g.mine, true), count: g.count }; }
      }
      if (r.error) return r;
      store.set('answers.'+skyId,'');
      if (d.name) store.set('signer', d.name); // 以后自己开夜空时，昵称框先填上这个署名
      track('firework_sent', { sky_id: skyId, ...(answers.length ? {} : {tube:d.ink,shape:d.shape}), has_message: !!(d.msg && d.msg.trim()), signed: !!d.name, sky_count: r.count });
      return { item: toItem(r.mine, true), count: r.count };
    },
    // 记“已放”：先记在本机账本里（放过的筒永远是“已放”），再告诉服务器；失败了下次刷新时再补
    opened(it) {
      if (app.mode !== 'owner' || !it.id) return;
      const s = ledger(); const first = !s.has(it.id); s.add(it.id); store.set('opened.' + skyId, JSON.stringify([...s]));
      if (first) track('firework_opened', { sky_id: skyId, opened_n: s.size });
      rpc('nys_mark_opened', { p_id: skyId, p_owner_key: store.get('owner.' + skyId), p_firework: it.id });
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
      if (st.items.some((x) => x.mine)) { goMySky(); return false; }
      track('firework_panel_open', { sky_id: skyId }); // 朋友点了“给 TA 放一支”：和 firework_sent 相比，就是朋友这一步的转化率
      openSigns(); return false;
    },
    // 本机到零点：先在本机庆祝（不等后台），再错峰去问后台要解封的数据——先随机等 0–1.5 秒，之后每 3–5 秒问一次，别整齐地打服务器
    zero() {
      if (app.mode !== 'owner' && app.mode !== 'friend') return; // 加载中、首页、出错都不算（元旦当天打开链接，加载那一下 ms 也是 0）
      if (!app.zeroAt) {
        app.zeroAt = Date.now();
        if (app.sawCount && !store.get('cheer.' + skyId)) { store.set('cheer.' + skyId, '1'); celebrate('full'); }
      }
      if (!zeroPoll) { zeroPoll = -1; setTimeout(() => { if (zeroPoll !== -1) return; zeroPoll = setInterval(() => refresh(true), 3000 + Math.random() * 2000); refresh(true); }, Math.random() * 1500); }
    },
  };
  let zeroPoll = null, lastSec = '';
  const ledger = () => { try { return new Set(JSON.parse(store.get('opened.' + skyId) || '[]')); } catch (e) { return new Set(); } };
  if (qs.has('mute')) Sky.mute(true);
  let sky; sky = startSky(T);

  // ---------- 读一片夜空 ----------
  // quiet：后台定时刷新、切回页面时的刷新，失败了不打扰人；只有用户自己点的操作失败才提示
  async function refresh(quiet) {
    if (!skyId) return;
    const ownerKey = store.get('owner.' + skyId), firstLoad = app.mode === 'loading';
    const initial=pending?.id===skyId?pending:null;pending=null;
    const t0=initial?.time??Date.now();
    const r=await (initial?.promise??readSky(skyId,ownerKey));
    const t1 = Date.now();
    if (r.error === 'not_found') { sky.toast(t('notFound'), 3200); skyId = null; cleanUrl(); return landing(); }
    if (r.error) {
      // 第一次就没打开：别让按钮一直停在“正在打开”，换成“重新加载”
      if (app.mode === 'loading' || app.mode === 'error') { if (app.mode === 'loading') track('load_failed', { sky_id: skyId, error: r.error, ms: Date.now() - t0 }); app.mode = 'error'; sky.tick(); }
      if (!quiet) sky.toast(t('err_network'), 3200);
      return;
    }
    // 校准本机时间：服务器的“现在”大约是请求来回的正中间；只信来回最快的那一次（网慢时那次误差大）
    if (t1 - t0 <= app.rtt) { app.rtt = t1 - t0; app.offset = Date.parse(r.now) - (t0 + t1) / 2; }
    app.data = r; app.unlockAt = Date.parse(r.unlock_at); app.isTest = !!r.is_test;
    if (!r.unlocked && nowMs() < app.unlockAt) { app.zeroAt = 0; if (zeroPoll > 0) clearInterval(zeroPoll); zeroPoll = null; } // 回到零点前（测试开关）：下次到零点再算一次
    if (r.unlocked && zeroPoll) { if (zeroPoll > 0) clearInterval(zeroPoll); zeroPoll = null; }
    app.mode = r.role === 'owner' ? 'owner' : 'friend';
    if (app.mode === 'owner') store.set('mine', skyId);
    document.title = t('docTitleSky', { owner: r.owner_name });
    let items = r.mine ? [toItem(r.mine, true)] : [];
    if (app.mode === 'owner') {
      const L = r.unlocked ? ledger() : new Set();
      items = (r.items || []).map((f) => { const it = toItem(f); if (L.has(f.id)) it.opened = true; return it; });
      // 本机记过“已放”、服务器还没记上的：悄悄补一次，不等结果
      (r.items || []).forEach((f) => { if (L.has(f.id) && !f.opened) rpc('nys_mark_opened', { p_id: skyId, p_owner_key: ownerKey, p_firework: f.id }); });
    }
    sky.load({ view: app.mode === 'owner' ? 'owner' : 'friend', owner: r.owner_name, count: r.count, after: r.unlocked, items });
    if(r.unlocked && app.mode==='owner'){
      const next=items.findIndex(it=>!it.opened);
      if(next>=0)warmBloom(items[next],next);
    }
    if (firstLoad) {
      if (!trial && window.NYS_TRACK) NYS_TRACK.set({ sky_id: skyId, role: app.mode });
      track('sky_view', { role: app.mode, unlocked: !!r.unlocked, count: r.count || 0, already_sent: !!r.mine, load_ms: t1 - t0, just_made: justMade });
    }
    if (window.SkyMotion && SkyMotion.setLively) SkyMotion.setLively(app.mode === 'friend' && r.unlocked);
    if (firstLoad && app.mode==='friend' && !r.mine) openSigns();
    if(firstLoad && app.mode==='owner' && qs.has('reply') && !justMade)openShare();
    if (firstLoad) stampCart(); // 打开链接：数据到了，题签像开好夜空时那样盖章落下
    if (r.unlocked && !store.get('cheer.' + skyId)) {
      store.set('cheer.' + skyId, '1');
      // 零点后才新开的夜空：开它的人不演。陪着数过倒数、只是后台先回了话：照样演完整版。其他（零点后才第一次打开）：迟到版
      if (!justMade) celebrate(app.sawCount ? 'full' : 'late'); // 同步演：迟到版的“元旦快乐！”直接顶替平常那句，不先闪一下
    }
    devBar(); mockDev();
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
          + `<div class="cal-time">${esc(t('calLast'))}</div><div class="cal-foot">${esc(app.isTest ? t('calFootTest') : t('calFoot'))}</div>`;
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
  function openSigns(){
    if($('signs') || !app.data) return;
    if(T.draft.get()?.msg){sky.openSheet();return;}
    let initial=[];
    try{initial=JSON.parse(store.get('answers.'+skyId)||'[]')}catch{}
    if(!Array.isArray(initial)||initial.length>3||initial.some(i=>!Number.isInteger(i)||i<0||i>5))initial=[];
    track('sign_open');
    SkySigns.mount({owner:app.data.owner_name,track,initial,
      save:a=>store.set('answers.'+skyId,JSON.stringify(a)),
      submit:sky.sendSign,manual:sky.customize,close:()=>{sky.tick();$('mainBtn').focus({preventScroll:true})}});
  }
  function landing() {
    app.mode = 'landing'; app.unlockAt = DEFAULT_UNLOCK; app.isTest = false; document.title = t('docTitle');
    if (!trial && window.NYS_TRACK) NYS_TRACK.set({ role: 'none', sky_id: null });
    track('landing_view', { has_own_sky: !!store.get('mine') });
    sky.load({ view: 'owner', owner: '', count: 0, after: false, items: [] });
    devBar(); mockDev();
  }
  function goMySky() {
    if(trial){
      sample.midnight=Date.now()-1000;
      app.sawCount=false;
      refresh();
      return;
    }
    const mine = store.get('mine');
    // 自己还没有夜空：回首页并直接弹出“开一片跨年夜空”，少点一下
    track('return_invite_start');
    sess.set('returnTo',app.data.owner_name);
    location.href = mine && store.get('owner.' + mine) ? skyUrl(mine)+'&reply=1' : baseUrl() + '?new=1&reply=1' + (lang === 'en' ? '&lang=en' : '');
  }

  // ---------- 开夜空、邀请：和放烟花同一种纸面板 ----------
  const stage = document.getElementById('stage');
  stage.insertAdjacentHTML('beforeend', `
    <div class="sheet-wrap" id="createWrap" hidden><div class="sheet">
      <button class="sheet-close" type="button" data-close data-ta="close">×</button>
      <h2 data-t="createTitle"></h2>
      <input id="ownerName" maxlength="12" autocomplete="nickname" data-tp="namePh">
      <p class="field-err" id="nameErr" hidden></p>
      <button class="fuse" id="createBtn"><i></i><span data-t="createGo"></span></button>
    </div></div>
    <div class="sheet-wrap" id="shareWrap" hidden><div class="sheet">
      <button class="sheet-close" type="button" data-close data-ta="close">×</button>
      <h2 data-t="shareTitle"></h2>
      <button class="pill" id="sgInvite" data-t="poster"></button>
      <button class="fuse" id="shareBtn"><i></i><span id="shareGoTxt"></span></button>
      <button class="mini-link" id="copyMini" type="button" data-t="copyLink"></button>
      <div class="linkbox"><input id="shareLink" readonly data-ta="inviteLink"><button class="pill" id="copyShare" type="button" data-t="copyLink"></button></div>
      <p class="owner-note" data-t="ownerKeyNote"></p>
    </div></div>
    <div class="wx-guide" id="wxGuide" hidden>
      <svg class="wx-arrow" viewBox="0 0 120 150" aria-hidden="true"><path d="M20 144 C24 112 40 84 62 62 C76 48 88 38 100 26" /><path d="M74 21 C84 22 92 21 102 19 C100 29 99 38 99 47" /></svg>
      <p class="wx-guide-text"><span data-t="wxStep1"></span><br><span class="wx-sub" data-t="wxStep2"></span></p>
      <button class="pill" type="button" data-t="wxGot"></button>
    </div>
    <button class="lang-btn" id="langBtn" type="button"></button>
    <div class="dev-bar" id="devBar" hidden></div>
    <div class="mock-dev" id="mockDev" hidden></div>`);
  const $ = (id) => document.getElementById(id);
  $('sgReset').onclick=()=>{
    if($('fuse').disabled)return;
    if($('msg').value.trim() && !confirm(lang==='zh'?'放弃当前留言，回到选烟花？':'Discard the draft and return to the choices?'))return;
    T.draft.set(null);
    $('msg').value=$('sign').value='';
    sky.closeSheet(); openSigns();
  };
  const isWeChat = /MicroMessenger/i.test(navigator.userAgent);
  ['createWrap', 'shareWrap'].forEach((id) => $(id).addEventListener('click', (e) => { if (e.target.id === id || e.target.closest('[data-close]')) $(id).hidden = true; }));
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
    if(qs.has('reply')&&sess.get('returnTo')){
      $('createWrap').querySelector('h2').textContent=lang==='zh'?'开一片自己的夜空':'Create your own sky';
      $('createBtn').querySelector('span').textContent=lang==='zh'?'开好后，邀对方回赠':'Create & invite them back';
    }
    $('createWrap').hidden = false; track('create_open'); if (focus) setTimeout(() => nm.focus({ preventScroll: true }), 380);
  }
  let creating = false;
  $('createBtn').addEventListener('click', async () => {
    const name = $('ownerName').value.trim();
    if (!name) return fieldErr($('ownerName'), $('nameErr'), t('err_name_required'));
    if (creating) return; creating = true; $('createBtn').querySelector('span').textContent = t('creating');
    const r = await rpc('nys_create_sky', { p_name: name, p_lang: lang, p_dev: devKey });
    creating = false; $('createBtn').querySelector('span').textContent = t('createGo');
    if (r.error) track('create_failed', { error: r.error });
    if (r.error) return /^(too_long|blocked|name_required)$/.test(r.error) ? fieldErr($('ownerName'), $('nameErr'), t('err_' + r.error)) : sky.toast(t('err_' + r.error), 3200);
    skyId = r.id; store.set('owner.' + r.id, r.owner_key); store.set('mine', r.id); cleanUrl();
    track('sky_created', { sky_id: r.id, name_len: [...name].length });
    $('createWrap').hidden = true; document.getElementById('toast').hidden = true; justMade = true; await refresh(); openShare();
  });
  let justMade = false;

  $('sgInvite').onclick=()=>{
    if(app.mode!=='owner')return;

    skyPrint({owner:app.data.owner_name,url:skyUrl(skyId)});
  };
  $('cardBody').addEventListener('click',e=>{
    if(e.target.id!=='sgReport'||app.mode!=='owner'||!app.data.unlocked)return;

    skyPrint({owner:app.data.owner_name,results:SkySigns.results(sky.st.items.filter(x=>x.opened))});
  });
  function openShare() {
    if(trial){window.top.location.href='sky.html?lang='+lang;return}
    const to=qs.has('reply')?sess.get('returnTo'):null;
    if(to)sess.set('returnTo','');
    $('shareWrap').querySelector('h2').textContent=to?(lang==='zh'?'邀请 '+to+' 回赠':'Invite '+to+' back'):t('shareTitle');
    $('shareLink').value = skyUrl(skyId);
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
  $('copyMini').addEventListener('click', async () => { track('share_click', { sky_id: skyId, method: 'copy_link_wx' }); if (!(await copyText($('shareLink').value, $('copyMini')))) sky.toast(t('copyFail'), 3200); });
  $('shareBtn').addEventListener('click', async () => {
    track('share_click', { sky_id: skyId, method: isWeChat ? 'wechat_guide' : navigator.share ? 'native_share' : 'copy_fallback' });
    if (isWeChat) { $('wxGuide').hidden = false; return; } // 微信里网页没法直接发卡片：指给他看右上角的「···」
    if (navigator.share) { try { await navigator.share({ title: document.title, text: t('shareText'), url: $('shareLink').value }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    if (!(await copyText($('shareLink').value, $('copyShare')))) { $('shareLink').select(); sky.toast(t('copyFail'), 3200); }
  });
  $('wxGuide').addEventListener('click', () => ($('wxGuide').hidden = true));


  // ---------- 语言 ----------
  if(trial){
    document.body.classList.add('quiz-demo');
    document.body.insertAdjacentHTML('beforeend','<nav id="quizBar"><small></small><a id="again"></a><a target="_top" id="realSky"></a></nav>');
  }
  function applyLang() {
    if(trial){
      $('quizBar').firstElementChild.textContent=lang==='zh'?'试玩 · 不会发送':'Demo · not sent';
      $('again').textContent=lang==='zh'?'重玩':'Replay';
      $('again').href='sky.html?v=33&play=1&lang='+lang;
      $('realSky').textContent=lang==='zh'?'建我的夜空 →':'My sky →';
      $('realSky').href='sky.html?lang='+lang;
    }
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    $('langBtn').textContent = t('langBtn');
    $('signs')?.relabel();
    T.inks.forEach((k, i) => (k.name = t('inks')[i]));
    document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
    document.querySelectorAll('[data-tp]').forEach((el) => (el.placeholder = t(el.dataset.tp)));
    document.querySelectorAll('[data-ta]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.ta)));
    if (app.data && app.mode !== 'landing') document.title = t('docTitleSky', { owner: app.data.owner_name });
    else document.title = t(app.mode === 'loading' || app.mode === 'error' ? 'docTitleLoading' : 'docTitle'); // 打开别人的链接还没拿到名字时，别写“我的”
    sayKey = ''; sky.relabel(); devBar(); mockDev();
  }
  $('langBtn').addEventListener('click', () => { lang = lang === 'zh' ? 'en' : 'zh'; store.set('lang', lang); applyLang(); track('lang_switch', { to: lang }); });

  // ---------- 测试开关（只在 ?dev=测试钥匙 时出现，正式版 allowDev=false 就整个没有）----------
  function devBar() {
    const bar = $('devBar'); if (!devKey) return (bar.hidden = true);
    bar.hidden = false;
    const canFlip = app.mode === 'owner' && app.isTest;
    bar.innerHTML = `<b>${esc(t('devTag'))}</b>` + (canFlip ? `<button data-dev="after">${esc(t('devAfter'))}</button><button data-dev="before">${esc(t('devBefore'))}</button>` : '') + `<button data-dev="new">${esc(t('devNew'))}</button>`;
  }
  $('devBar').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-dev]'); if (!b) return;
    if (b.dataset.dev === 'new') { skyId = null; cleanUrl(); landing(); return openCreate(true); }
    const r = await rpc('nys_dev_set_unlock', { p_id: skyId, p_owner_key: store.get('owner.' + skyId), p_dev: devKey, p_unlocked: b.dataset.dev === 'after' });
    if (r.error) return sky.toast(r.error);
    refresh();
  });

  // ---------- 假后台的开发面板（只在 mock 模式出现）：切身份、假装到零点、塞示例烟花、断网、清空 ----------
  let devOpen = sess.get('mockdev') === '1';
  function mockDev() {
    const el = $('mockDev'); if (!MOCK) return; el.hidden = false;
    const who = persona === 'me' ? '我' : '朋友 ' + persona.slice(1);
    const role = app.mode === 'owner' ? '主人' : app.mode === 'friend' ? '朋友' : app.mode === 'landing' ? '首页' : app.mode;
    const at = skyId && window.NYS_MOCK.unlockAt(skyId), after = at != null && Date.now() >= at;
    const off = localStorage.getItem('nysmock.offline') === '1', muted = localStorage.getItem('nysmock.mute') === '1';
    const slow = localStorage.getItem('nysmock.slow') === '1', drop = localStorage.getItem('nysmock.droprsp') === '1';
    el.classList.toggle('open', devOpen);
    el.innerHTML = `<button class="md-tab" data-md="toggle">DEV · ${esc(who)}</button>` + (devOpen ? `<div class="md-body">
      <p>身份：<b>${esc(who)}</b> · 在这片夜空是 <b>${esc(role)}</b>${skyId ? ` · <code>${esc(skyId)}</code>` : ''}</p>
      <div class="md-row"><button data-md="me"${persona === 'me' ? ' class="on"' : ''}>我（主人）</button><button data-md="friend"${persona !== 'me' ? ' class="on"' : ''}>朋友</button><button data-md="newfriend">换个新朋友</button></div>
      ${skyId ? `<p>时间：${after ? '<b>零点已过</b>' : '零点前'}</p>
      <div class="md-row"><button data-md="after">假装到零点</button><button data-md="soon">10 秒后零点</button><button data-md="before">回到零点前</button></div>
      <div class="md-row"><button data-md="recheer">重看零点仪式</button><button data-md="late">看迟到版</button></div>
      <div class="md-row"><button data-md="seed" data-n="3">塞 3 支</button><button data-md="seed" data-n="12">塞 12 支</button><button data-md="seed" data-n="40">塞 40 支</button></div>` : '<p>先开一片夜空，才能切时间、塞烟花。</p>'}
      <div class="md-row"><button data-md="slow"${slow ? ' class="on"' : ''}>慢网 3 秒</button><button data-md="droprsp"${drop ? ' class="on"' : ''}>下次丢回包</button></div>
      <div class="md-row"><button data-md="offline"${off ? ' class="on"' : ''}>${off ? '已断网' : '模拟断网'}</button><button data-md="mute"${muted ? ' class="on"' : ''}>${muted ? '已静音' : '静音'}</button><button data-md="home">回首页</button></div>
      <div class="md-row"><button data-md="wipe" class="danger">清空重来</button></div></div>` : '');
  }
  if (MOCK && localStorage.getItem('nysmock.mute') === '1') Sky.mute(true);
  if (MOCK) $('mockDev').addEventListener('click', (e) => {
    const b = e.target.closest('[data-md]'); if (!b) return;
    const k = b.dataset.md, here = () => (skyId ? skyUrl(skyId) : baseUrl()) + (lang === 'en' ? (skyId ? '&' : '?') + 'lang=en' : '');
    const as = (p) => { localStorage.setItem('nysmock.persona', p); location.href = here(); };
    if (k === 'toggle') { devOpen = !devOpen; sess.set('mockdev', devOpen ? '1' : '0'); return mockDev(); }
    if (k === 'me') return as('me');
    if (k === 'friend') return as(persona !== 'me' ? persona : localStorage.getItem('nysmock.lastFriend') || 'f1');
    if (k === 'newfriend') { const n = +(localStorage.getItem('nysmock.friends') || 0) + 1; localStorage.setItem('nysmock.friends', n); localStorage.setItem('nysmock.lastFriend', 'f' + n); return as('f' + n); }
    if (k === 'after' || k === 'before' || k === 'soon') { window.NYS_MOCK.setUnlock(skyId, k === 'after' ? Date.now() - 1000 : k === 'soon' ? Date.now() + 10000 : DEFAULT_UNLOCK); return refresh(); }
    if (k === 'seed') { const n = window.NYS_MOCK.seed(skyId, +b.dataset.n, lang); sky.toast('塞进 ' + n + ' 支示例烟花'); return refresh(); }
    if (k === 'recheer') { store.set('cheer.' + skyId, ''); app.zeroAt = 0; window.NYS_MOCK.setUnlock(skyId, Date.now() + 12000); return refresh(); } // 12 秒后零点：正好看到最后 10 秒
    if (k === 'late') { store.set('cheer.' + skyId, ''); app.sawCount = false; app.unlockAt = nowMs() - 60000; window.NYS_MOCK.setUnlock(skyId, Date.now() - 60000); return refresh(); } // 零点后才第一次打开（本机时间也先拨过去，免得等回包时又“数过一次倒数”）
    if (k === 'slow' || k === 'droprsp') { const key = 'nysmock.' + k; localStorage.setItem(key, localStorage.getItem(key) === '1' ? '0' : '1'); return mockDev(); }
    if (k === 'offline') { localStorage.setItem('nysmock.offline', localStorage.getItem('nysmock.offline') === '1' ? '0' : '1'); return mockDev(); }
    if (k === 'mute') { const m = localStorage.getItem('nysmock.mute') !== '1'; localStorage.setItem('nysmock.mute', m ? '1' : '0'); Sky.mute(m); return mockDev(); }
    if (k === 'home') { location.href = baseUrl() + '?new=1' + (lang === 'en' ? '&lang=en' : ''); return; }
    if (k === 'wipe') { if (!confirm('清空假后台里所有夜空、烟花和身份？')) return; const l = store.get('lang'); window.NYS_MOCK.wipe(); if (l) localStorage.setItem('nys.lang', l); location.href = baseUrl(); }
  });

  // ---------- 开始 ----------
  if (skyId) app.mode = 'loading';
  applyLang();
  if (skyId) refresh();
  else {
    const mine = store.get('mine');
    if (mine && store.get('owner.' + mine) && !qs.has('new') && !devKey) { skyId = mine; app.mode = 'loading'; document.title = t('docTitleLoading'); cleanUrl(); sky.tick(); refresh(); }
    else { landing(); if (qs.has('new')) setTimeout(() => openCreate(false), 450); }
  }
  // 页面开着时，每 30 秒悄悄更新一次（主人能看到新放进来的筒）；切回页面时也更新。失败了不提示
  setInterval(() => { if (skyId && !document.hidden) refresh(true); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && skyId) refresh(true); });
})();
