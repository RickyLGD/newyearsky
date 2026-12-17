// 数据统计：把关键动作记到 PostHog（项目和 Fluffy Pilots 同一个，事件都以 nys_ 开头）。
// 不装 PostHog 的 SDK，只发很小的请求：先走自己域名上的转发 /api/ph（国内更稳），不通再直连 PostHog。
// 不记录任何祝福内容、名字或钥匙；只记动作和数量。
(function () {
  'use strict';
  const CFG = window.NYS_CONFIG || {}, P = CFG.ph || {};
  const off = { capture() {}, set() {} };
  if (!P.key || CFG.mock || (new URLSearchParams(location.search).get('play')==='1' && !new URLSearchParams(location.search).has('s'))) { window.NYS_TRACK = off; return; }

  const rand = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  let id = null;
  try { id = localStorage.getItem('nys.did'); if (!id) { id = 'nys_' + rand(); localStorage.setItem('nys.did', id); } } catch (e) { id = 'nys_' + rand(); }

  const ua = navigator.userAgent || '';
  const qs = new URLSearchParams(location.search);
  let ref = '';
  try { ref = document.referrer ? new URL(document.referrer).host : ''; } catch (e) {}
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  const base = {
    app: 'newyearsky',
    is_wechat: /MicroMessenger/i.test(ua),
    is_mobile: /Mobi|Android|iPhone|iPad/i.test(ua),
    browser_lang: navigator.language || '',
    tz,
    came_from: qs.get('from') || qs.get('utm_source') || ref || 'direct',
  };
  const extra = {};

  // 发送：targets[0] 是自己域名上的转发（能读到成败），targets[1] 是 PostHog 本身（no-cors，读不到结果，只要不报网络错就算发出）
  const targets = [P.proxy, P.host ? P.host.replace(/\/$/, '') + '/i/v0/e/' : ''].filter(Boolean);
  let first = 0;
  function send(body, i) {
    if (i >= targets.length) return;
    const direct = targets[i] !== P.proxy;
    fetch(targets[i], { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' }, mode: direct ? 'no-cors' : 'same-origin' })
      .then((r) => { if (!direct && !r.ok) throw new Error(String(r.status)); first = i; })
      .catch(() => { if (i === first) first = i + 1; send(body, i + 1); });
  }

  window.NYS_TRACK = {
    set(p) { Object.assign(extra, p || {}); },
    capture(event, props) {
      try {
        const body = JSON.stringify({
          api_key: P.key, event: 'nys_' + event, distinct_id: id, timestamp: new Date().toISOString(),
          properties: Object.assign({
            $current_url: location.origin + location.pathname, $host: location.host, $pathname: location.pathname,
            $raw_user_agent: ua, $lib: 'nys-lite', $referrer: document.referrer || '$direct',
          }, base, extra, props || {}),
        });
        send(body, Math.min(first, targets.length - 1));
      } catch (e) {}
    },
  };
})();
