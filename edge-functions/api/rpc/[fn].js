// 国内访问用的转发：newyearsky.com/api/rpc/<函数名> → Supabase。部署在 EdgeOne Pages 上才会生效。
// 为什么要它：部分地区连不上 supabase.co，但连得上我们自己的域名。
// 规则（见 .github/claude-review.md）：只收 POST、只转白名单里的 nys_ 函数、请求体有大小上限、只转到 /rest/v1/rpc/<名字>。
const SUPABASE = 'https://jwbvihmgraiqobyxievn.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_HleuDPBzRCcb08dh15UxAQ_UYYNOeW-'; // 公开钥匙，本来就在网页里
const ALLOW = new Set(['nys_get_sky', 'nys_create_sky', 'nys_create_once', 'nys_add_firework', 'nys_mark_opened']); // 不含测试函数
const MAX_BODY = 4096; // 字节；最长的请求（放烟花）也远小于这个

const reply = (status, obj, extra) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(extra || {}) } });

export async function onRequest(context) {
  const { request, params } = context;
  const env = context.env || {};
  if (request.method !== 'POST') return reply(405, { error: 'method' }, { Allow: 'POST' });
  const fn = String((params && params.fn) || '');
  if (!ALLOW.has(fn)) return reply(404, { error: 'not_found' });
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return reply(413, { error: 'too_large' });
  const body = await request.text();
  if (body.length > MAX_BODY) return reply(413, { error: 'too_large' });

  const headers = { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json' };
  // 把真实访客 IP 交给数据库做限流（nys.ip_hash 只在暗号对上时才信这个 IP）。
  // 没设暗号或拿不到 IP 就不发：否则所有国内访客会共用一个限流额度。
  const ip = (request.eo && request.eo.clientIp) || '';
  const secret = env.NYS_PROXY_SECRET || '';
  if (secret && ip) { headers['x-nys-proxy'] = secret; headers['x-nys-client-ip'] = ip; }

  let r;
  try {
    r = await fetch(`${SUPABASE}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body });
  } catch (e) {
    return reply(502, { error: 'upstream' });
  }
  return new Response(await r.text(), {
    status: r.status,
    headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'no-store' },
  });
}
