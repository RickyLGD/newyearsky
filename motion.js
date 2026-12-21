// New Year Sky: the living sky (lanterns, shooting stars, twinkling stars).
// Shared by the Chinese demo, the English demo and the gift-link page.
// Usage: SkyMotion.attach(frameElement) once the printed scene's <svg> is inside the frame.
// Coordinates are in the scene's own 366 x 652 units, the same as the SVG drawing.
(function () {
  'use strict';
  const SVG = 'http://www.w3.org/2000/svg';
  const INK = '#1d1a17';
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // x, y: where the lantern leaves the rooftops. size: width. rise: how far it climbs.
  // period: seconds for one climb. at: how far along it already is when the page opens.
  const LANTERNS = [
    { x: 60, y: 500, size: 25, rise: 232, period: 40, at: 0.42, sway: 4.6 },
    { x: 244, y: 494, size: 19, rise: 300, period: 52, at: 0.16, sway: 5.4 },
    { x: 170, y: 506, size: 14, rise: 316, period: 63, at: 0.63, sway: 6.3 },
    { x: 118, y: 498, size: 17, rise: 290, period: 57, at: 0.86, sway: 5.1 },
  ];
  const TWINKLES = [[146, 291], [205, 244], [86, 378], [237, 330], [173, 430], [305, 392], [40, 300], [268, 452]];

  const LANTERN_SVG =
    '<svg viewBox="-20 -24 40 48" aria-hidden="true">' +
    `<path d="M-12 -17 Q0 -22 12 -17 L16 -8 L10 12 L5 17 H-5 L-10 12 L-16 -8Z" fill="#d8402b" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
    '<path d="M-11 -15 Q0 -11 11 -15 M-8 10 Q0 14 8 10 M-5 -16 Q-9 -2 -4 10 M5 -16 Q9 -2 4 10" fill="none" stroke="#e8a93a" stroke-width="1.5"/>' +
    '<path d="M-3 13 Q-4 8 0 4 Q5 11 3 14Z" fill="#f7dc9c"/>' +
    `<path d="M-5 17H5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></svg>`;

  const el = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };
  let box = null, last = 0, lively = false;
  // A shooting star. force: skip the 1.2 s throttle (the midnight volley).
  function meteor(x, y, force) {
    if (!box || still) return;
    const now = performance.now();
    if (!force && (now - last < 1200 || document.hidden)) return;
    last = now;
    const m = el('meteor');
    m.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--dur:${(850 + Math.random() * 300).toFixed(0)}ms`;
    box.append(m);
    setTimeout(() => m.remove(), 1400);
  }

  // Printed, unmoving depth: a far mountain ridge behind the rooftops and two faint constellations.
  function decorate(svg) {
    if (!svg || svg.dataset.depth) return;
    svg.dataset.depth = '1';
    const roofs = svg.querySelector('.fills > path.f-navy');
    if (roofs) {
      const ridge = document.createElementNS(SVG, 'g');
      ridge.innerHTML =
        '<path d="M-15 521 Q14 496 35 500 L80 467 Q86 462 91 466 L124 485 L159 462 L183 474 L211 447 Q216 442 222 447 L265 480 L301 458 L332 479 L382 455 V575 H-15Z" fill="#344c80"/>' +
        '<path d="M-12 543 L37 512 L62 521 L101 492 Q109 486 116 491 L153 513 L195 486 L227 502 L267 477 L310 507 L347 489 L385 510 V579 H-12Z" fill="#283f70"/>' +
        '<path d="M67 486l16 -12 10 4 M199 462l15 -13 9 7 M287 474l13 -10 M93 501l14 -9 9 5 M252 491l13 -9 10 6" fill="none" stroke="#79839a" stroke-width="1.1" opacity=".65"/>';
      roofs.before(ridge);
    }
    const sky = document.createElementNS(SVG, 'g');
    sky.setAttribute('aria-hidden', 'true');
    let s = '<path d="M41 233L56 246L67 236L91 259 M271 424L284 435L305 428L320 444" fill="none" stroke="#e8bc70" stroke-width=".85" stroke-dasharray="2 3" opacity=".45"/>';
    [[41, 233], [56, 246], [67, 236], [91, 259], [271, 424], [284, 435], [305, 428], [320, 444]].forEach(([x, y], i) => {
      const r = i % 3 === 0 ? 3.3 : 1.9;
      s += `<path d="M0 -1 L.23 -.24 L1 0 L.23 .24 L0 1 L-.23 .24 L-1 0 L-.23 -.24Z" transform="translate(${x} ${y}) scale(${r})" fill="${i % 3 === 0 ? '#e8bc70' : '#efe1c5'}"/>`;
    });
    sky.innerHTML = s;
    svg.append(sky);
  }

  function attach(frame) {
    if (!frame || !frame.parentNode) return;
    const prev = frame.nextElementSibling;
    if (prev && prev.classList.contains('ambient')) return;
    decorate(frame.querySelector('svg'));

    // The layer takes the frame's own box (class "frame"), so it lines up with the print.
    const layer = el('frame ambient');
    layer.setAttribute('aria-hidden', 'true');
    box = el('amb-box');
    layer.append(box);
    frame.after(layer);
    const fit = () => { if (layer.clientWidth) layer.style.setProperty('--amb-k', (layer.clientWidth / 366).toFixed(4)); };
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(layer); else addEventListener('resize', fit);

    TWINKLES.forEach(([x, y], i) => {
      const t = el('twinkle' + (i % 3 === 0 ? ' gold' : ''));
      t.style.cssText = `left:${x}px;top:${y}px;--t:${(2.4 + (i * 0.47) % 2.2).toFixed(2)}s;--d:${(-i * 0.8).toFixed(1)}s`;
      box.append(t);
    });

    let lastLantern=-Infinity;
    LANTERNS.forEach((L) => {
      const lantern = el('lantern'), sway = el('lantern-sway'), glow = el('lantern-glow');
      lantern.style.cssText = `left:${L.x}px;top:${L.y}px;--size:${(L.size * 1.15).toFixed(1)}px;--rise:${-L.rise}px;--period:${L.period}s;--delay:${(-L.at * L.period).toFixed(1)}s;--sway:${L.sway}s;--at:${L.at}`;
      sway.innerHTML = LANTERN_SVG;
      sway.prepend(glow);
      lantern.append(sway);
      box.append(lantern);
      // 点一下孔明灯：灯火一亮、往上一蹿，再慢慢落回原来的轨道
      sway.addEventListener('animationend',e=>{
        if(e.animationName==='lanternFlare')sway.classList.remove('flare');
      });
      lantern.addEventListener('click', (e) => {
        e.stopPropagation();
        const now=performance.now();
        if(now-lastLantern<150 || sway.classList.contains('flare'))return;
        lastLantern=now;
        if(!still)sway.classList.add('flare');
        window.Sky?.cue('lantern');
        window.Sky?.buzz(8);
      });
    });

    if (still) return;
    // Shooting stars: one every so often (twice as often when the sky is "lively"), and one wherever the sky is tapped.
    const auto = () => {
      if (!layer.isConnected) return;           // the page rebuilt its scene: stop this loop
      meteor(150 + Math.random() * 170, 262 + Math.random() * 130);
      setTimeout(auto, (7000 + Math.random() * 6000) / (lively ? 2 : 1));
    };
    setTimeout(auto, 3500);
    frame.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('[data-tap]')) return; // 点到了云、灯笼、窗户：那边自己有反应，不再放流星
      const r = box.getBoundingClientRect(), k = r.width / 366 || 1;
      const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
      if (y > 500) return;                       // rooftops and below: not sky
      meteor(Math.min(340, Math.max(125, x + 40)), Math.min(440, Math.max(215, y - 20)));
    });
  }

  // Midnight / finale: three shooting stars cross the sky. (The flock of lanterns was removed on 12-01: the user found it ugly.)
  // No fireworks here: fireworks only ever come from a friend's tube, one at a time.
  function cheer() {
    if (!box || still) return;
    [[300, 250], [250, 300], [330, 340]].forEach(([x, y], i) => setTimeout(() => meteor(x, y, true), 250 + i * 420));
  }
  // After midnight, a friend's sky is quieter than the owner's (no fireworks for them): more shooting stars instead.
  function setLively(on) { lively = !!on; }

  window.SkyMotion = { attach, cheer, setLively };
})();
