// 上线配置。publishable key 是公开钥匙，本来就会出现在网页里；它只能调用 5 个 nys_ 函数，碰不到任何表。
window.NYS_CONFIG = {
  url: 'https://jwbvihmgraiqobyxievn.supabase.co',
  key: 'sb_publishable_HleuDPBzRCcb08dh15UxAQ_UYYNOeW-',
  // 自己域名上的转发（newyearsky.com/api/rpc/<函数名>，代码在 edge-functions/api/rpc/[fn].js，只在 EdgeOne Pages 上运行）。
  // 页面会先试转发；转发不存在（比如还在 GitHub Pages 上）或连不上，就自动改为直连 supabase.co。
  api: '/api/rpc',
  // 数据统计（PostHog，和 Fluffy Pilots 同一个项目；phc_ 开头的是公开的项目钥匙，本来就会出现在网页里）。
  // 先走自己域名上的转发 /api/ph，不通再直连 host。key 留空就完全不统计。
  ph: { key: 'phc_nV6D9iCxsfsMbCe7FxLUqFneY9r5QrCSM6MUQZHs5gdU', host: 'https://us.i.posthog.com', proxy: '/api/ph' },
  // 测试开关：网址带 ?dev=测试钥匙 时显示“假装到零点”。正式上线前改成 false，
  // 并在数据库执行 update nys.config set value = 'false' where key = 'dev_enabled';
  allowDev: false,
  // 本地假后台：true 时完全不连 Supabase，5 个 nys_ 函数由 mock.js 用本机 localStorage 模拟，并出现开发面板。
  // 正式上线前改成 false。
  mock: false,
};
