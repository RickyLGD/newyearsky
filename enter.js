(() => {
  const target = new URL('sky.html', document.currentScript.src);
  const q = new URLSearchParams(location.search);
  target.searchParams.set('v','34');
  if (/^[a-z0-9]{10}$/i.test(q.get('s') || '')) target.searchParams.set('s',q.get('s'));
  if (/^(en|zh)$/.test(q.get('lang'))) target.searchParams.set('lang',q.get('lang'));
  else if (location.pathname.includes('/en/')) target.searchParams.set('lang','en');
  location.replace(target.href);
})();
