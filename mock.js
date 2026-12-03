// 本地假后台：config.js 里 mock: true 时，app.js 不发任何网络请求，改调这里。
// 用 localStorage 模拟 5 个 nys_ 函数，返回的数据形状和 backend/001_nys_schema.sql 里的真函数一致：
// 零点前主人只拿到 {id, tube, shape, opened:false}；朋友只拿到数量和自己那一支；每个 friend_key 一片夜空只能放一支。
// 另外给开发面板几个直接改数据的口子（假装到零点、塞示例烟花、清空），这些真后台没有。
(function () {
  'use strict';
  const CFG = window.NYS_CONFIG || {};
  if (!CFG.mock) return;
  const DB_KEY = 'nysmock.db';
  const DEFAULT_UNLOCK = Date.UTC(2026, 11, 31, 16, 0, 0); // 北京时间 2027-01-01 00:00
  const BLOCKED = ['屏蔽词', 'blockedword']; // 测试“不合适的内容”提示用

  const load = () => { try { return JSON.parse(localStorage.getItem(DB_KEY)) || { skies: {}, fireworks: [] }; } catch (e) { return { skies: {}, fireworks: [] }; } };
  const save = (db) => { try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) {} };
  const rand = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
  const newId = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (const b of crypto.getRandomValues(new Uint8Array(10))) s += a[b % a.length]; return s; };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : rand(16).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5'));
  // 和 nys.clean 一样：去掉首尾空白、合并连续空白，空的算 null
  const clean = (p) => { if (p == null) return null; const v = String(p).replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim(); return v ? v : null; };
  const len = (s) => [...(s || '')].length;
  const blocked = (s) => !!s && BLOCKED.some((w) => s.toLowerCase().includes(w));

  const fns = {
    nys_create_sky({ p_name, p_lang }) {
      const name = clean(p_name);
      if (!name) return { error: 'name_required' };
      if (len(name) > 12) return { error: 'too_long' };
      if (blocked(name)) return { error: 'blocked' };
      const db = load(); let id; do id = newId(); while (db.skies[id]);
      const key = rand(24);
      db.skies[id] = { id, owner_key: key, owner_name: name, lang: p_lang === 'en' ? 'en' : 'zh', unlock_at: DEFAULT_UNLOCK, is_test: false, created_at: Date.now() };
      save(db);
      return { id, owner_key: key };
    },
    nys_get_sky({ p_id, p_owner_key, p_friend_key }) {
      const db = load(), s = db.skies[p_id];
      if (!s) return { error: 'not_found' };
      const owner = !!p_owner_key && p_owner_key === s.owner_key, open = Date.now() >= s.unlock_at;
      const fw = db.fireworks.filter((f) => f.sky_id === s.id).sort((a, b) => a.created_at - b.created_at || (a.id < b.id ? -1 : 1));
      let items = null, mine = null;
      if (owner) items = fw.map((f) => (open
        ? { id: f.id, tube: f.tube, shape: f.shape, opened: f.opened_at != null, signer: f.signer, message: f.message }
        : { id: f.id, tube: f.tube, shape: f.shape, opened: false }));
      if (p_friend_key && !owner) {
        const f = fw.find((x) => x.friend_hash === p_friend_key);
        if (f) mine = { id: f.id, tube: f.tube, shape: f.shape, signer: f.signer, message: f.message };
      }
      return { id: s.id, owner_name: s.owner_name, lang: s.lang, role: owner ? 'owner' : 'friend', unlock_at: new Date(s.unlock_at).toISOString(),
        now: new Date().toISOString(), unlocked: open, count: fw.length, items, mine, is_test: s.is_test };
    },
    nys_add_firework({ p_id, p_friend_key, p_tube, p_shape, p_message, p_signer }) {
      const db = load(), s = db.skies[p_id];
      if (!s) return { error: 'not_found' };
      if (!p_friend_key || p_friend_key.length < 32 || p_friend_key.length > 128) return { error: 'bad_key' };
      if (p_friend_key === s.owner_key) return { error: 'is_owner' };
      if (p_tube == null || p_tube < 0 || p_tube > 4) return { error: 'bad_tube' };
      if (!['ju', 'xin', 'xing'].includes(p_shape)) return { error: 'bad_shape' };
      const msg = clean(p_message), sig = clean(p_signer) || '';
      if (!msg) return { error: 'message_required' };
      if (len(msg) > 60 || len(sig) > 12) return { error: 'too_long' };
      if (db.fireworks.some((f) => f.sky_id === s.id && f.friend_hash === p_friend_key)) return { error: 'already_sent' };
      if (Date.now() > s.unlock_at + 14 * 864e5) return { error: 'closed' };
      if (db.fireworks.filter((f) => f.sky_id === s.id).length >= 300) return { error: 'full' };
      if (blocked(msg) || blocked(sig)) return { error: 'blocked' };
      const f = { id: uuid(), sky_id: s.id, friend_hash: p_friend_key, tube: p_tube, shape: p_shape, message: msg, signer: sig, opened_at: null, created_at: Date.now() };
      db.fireworks.push(f); save(db);
      return { ok: true, count: db.fireworks.filter((x) => x.sky_id === s.id).length, mine: { id: f.id, tube: f.tube, shape: f.shape, signer: f.signer, message: f.message } };
    },
    nys_mark_opened({ p_id, p_owner_key, p_firework }) {
      const db = load(), s = db.skies[p_id];
      if (!s || !p_owner_key || p_owner_key !== s.owner_key) return { error: 'forbidden' };
      if (Date.now() < s.unlock_at) return { error: 'locked' };
      const f = db.fireworks.find((x) => x.id === p_firework && x.sky_id === s.id);
      if (f && f.opened_at == null) f.opened_at = Date.now();
      save(db); return { ok: true };
    },
    nys_dev_set_unlock({ p_id, p_owner_key, p_unlocked }) {
      const db = load(), s = db.skies[p_id];
      if (!s || p_owner_key !== s.owner_key) return { error: 'forbidden' };
      s.unlock_at = p_unlocked ? Date.now() - 1000 : DEFAULT_UNLOCK; save(db); return { ok: true };
    },
  };

  const SAMPLE = {
    zh: { msg: ['元旦快乐！明年一起去看海', '拿到心仪offer', '天天开心，少熬夜', '考试全过！', '谢谢你今年一直在', '年年暴富', '早日脱单哈哈哈', '身体健康，万事如意', '明年也要一起吃火锅', '愿你被这个世界温柔以待'],
      sig: ['小林', '阿哲', '', '室友', '王同学', '', '豆豆', '学姐', 'Momo', ''] },
    en: { msg: ['Happy New Year! Beach trip next summer?', 'Land that dream offer', 'Stay happy, sleep more', 'Ace every exam!', 'Thanks for being there this year', 'Get rich', 'Hotpot again soon', 'Good health, all the best'],
      sig: ['Lin', 'Zhe', '', 'Roomie', 'Wang', '', 'Momo', ''] },
  };

  window.NYS_MOCK = {
    // 模拟网络：有一点延迟；开发面板可以“断网”“慢网 3 秒”“下次丢回包”，测网差时的体验
    async rpc(fn, body) {
      const slow = localStorage.getItem('nysmock.slow') === '1';
      // 来回各走一半：服务器的“现在”落在请求正中间，和真网络一样（页面按来回的中点校准本机时间）
      const lag = slow ? 3200 + Math.random() * 800 : 180 + Math.random() * 220, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await wait(lag / 2);
      if (localStorage.getItem('nysmock.offline') === '1') return { error: 'network' };
      const f = fns[fn]; if (!f) return { error: 'network' };
      const out = JSON.parse(JSON.stringify(f(body || {})));
      await wait(lag / 2);
      // 服务器做了，但回包在路上丢了一次（用一次自动复位）
      if (localStorage.getItem('nysmock.droprsp') === '1' && fn !== 'nys_get_sky') { localStorage.setItem('nysmock.droprsp', '0'); return { error: 'network' }; }
      return out;
    },
    setUnlock(id, at) { const db = load(); if (!db.skies[id]) return; db.skies[id].unlock_at = at; save(db); },
    unlockAt(id) { const s = load().skies[id]; return s ? s.unlock_at : null; },
    seed(id, n, lang) {
      const db = load(); if (!db.skies[id]) return 0; const S = SAMPLE[lang] || SAMPLE.zh; let k = 0;
      for (let i = 0; i < n; i++) {
        if (db.fireworks.filter((f) => f.sky_id === id).length >= 300) break;
        const j = Math.floor(Math.random() * S.msg.length);
        db.fireworks.push({ id: uuid(), sky_id: id, friend_hash: 'seed' + rand(16), tube: Math.floor(Math.random() * 5), shape: ['ju', 'xin', 'xing'][Math.floor(Math.random() * 3)],
          message: S.msg[j], signer: S.sig[Math.floor(Math.random() * S.sig.length)], opened_at: null, created_at: Date.now() + i });
        k++;
      }
      save(db); return k;
    },
    wipe() { try { Object.keys(localStorage).filter((k) => /^nys(mock)?\./.test(k)).forEach((k) => localStorage.removeItem(k)); sessionStorage.clear(); } catch (e) {} },
  };
})();
