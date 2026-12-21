(() => {
  const target = new URL('sky.html', document.currentScript.src);
  const q = new URLSearchParams(location.search);
  target.searchParams.set('v','44');
  if (/^[a-z0-9]{10}$/i.test(q.get('s') || '')) target.searchParams.set('s',q.get('s'));
  location.replace(target.href);
})();
