// 数据统计的转发：newyearsky.com/api/ph → PostHog。国内访问 PostHog 不稳定，走自己域名更可靠。
// 顺手补上访客所在国家/地区（EdgeOne 在边缘就知道），方便看国内外各占多少。
const POSTHOG = 'https://us.i.posthog.com/i/v0/e/';
const MAX_BODY = 16384;

export async function onRequest(context) {
  const { request } = context;
  if (request.method !== 'POST') return new Response('', { status: 405, headers: { Allow: 'POST' } });
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return new Response('', { status: 413 });
  let text = await request.text();
  if (text.length > MAX_BODY) return new Response('', { status: 413 });
  try {
    const ev = JSON.parse(text);
    if (!ev || typeof ev !== 'object' || typeof ev.event !== 'string' || !/^nys_/.test(ev.event)) return new Response('', { status: 400 });
    const geo = request.eo && request.eo.geo;
    if (geo && geo.countryCodeAlpha2) ev.properties = { ...(ev.properties || {}), country: geo.countryCodeAlpha2, region: geo.regionName || null };
    ev.properties = { ...(ev.properties || {}), via_proxy: true };
    text = JSON.stringify(ev);
  } catch (e) {
    return new Response('', { status: 400 });
  }
  try {
    const r = await fetch(POSTHOG, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: text });
    return new Response(null, { status: r.ok ? 204 : 502, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return new Response('', { status: 502 });
  }
}
