// Only loaded by test.html. The rehearsal RPC never receives production keys.
(() => {
  if (Date.now() >= Date.UTC(2026,11,31,16)) { location.replace('/'); return; }
  const bar = document.createElement('div');
  bar.id = 'rehearsal';
  bar.innerHTML = '<strong>内测</strong><span>主人可提前拆信</span><button hidden>10 秒倒数</button><button hidden>跳到 01:00</button><a hidden href="test.html?new=1">新开</a>';
  document.body.prepend(bar);
  const [count, one] = bar.querySelectorAll('button');
  const status = bar.querySelector('span'), again = bar.querySelector('a');
  const expired = () => Date.now() >= Date.UTC(2026,11,31,16);
  let busy = false;
  window.NYS_REHEARSAL = {
    render(mode, unlocked, left) {
      const owner = mode === 'owner';
      count.hidden = !owner || unlocked || left <= 10000;
      one.hidden = !owner || unlocked;
      again.hidden = !owner || !unlocked;
      status.textContent = expired() ? '内测结束，请访问正式版' :
        !owner ? '主人可提前拆信 · 请勿填写隐私' :
        unlocked ? '已解封 · 模拟元旦 ' + (left <= -3590000 ? '01:00' : '00:00') :
        left <= 10000 ? '倒数中' : '仅本场';
    },
    init(advance) {
      async function run(mode) {
        if (busy) return;
        busy = true;
        count.disabled = one.disabled = true;
        try { await advance(mode); }
        finally { busy = false; count.disabled = one.disabled = false; }
      }
      count.onclick = () => run('count');
      one.onclick = () => run('one');
    }
  };
})();
