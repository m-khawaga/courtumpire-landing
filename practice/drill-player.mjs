import { loadDrill } from './drill-loader.mjs?v=advanced1';
import { makeScene } from './drill-scene.mjs?v=advanced1';

export async function prepare(root, id, signal) {
  const drill = await loadDrill(id),
    { chapters, lessons, duration } = drill;
  const svg = root.querySelector('svg'),
    render = await makeScene(svg, drill, signal);

  const [play, reset, speed] = root.querySelectorAll('.drill-controls button');
  const jumps = root.querySelectorAll('.drill-chapters button');
  const slider = root.querySelector('input'),
    time = slider.nextElementSibling;
  const [phase, action, description] = root.querySelector('.drill-cue').children;
  let t = 0,
    rate = 1,
    playing = false,
    previous,
    raf,
    step = -1;
  function draw() {
    render(t);
    const i = lessons.findLastIndex(([at]) => t >= at);
    if (i !== step) {
      step = i;
      const [, title, copy] = lessons[i],
        j = chapters.findLastIndex(([at]) => t >= at);
      phase.textContent = drill.phase(t) + ' / ' + chapters[j][1];
      action.textContent = title;
      description.textContent = copy;
      svg.setAttribute('aria-label', title + ' ' + copy);
      jumps.forEach((b, k) => b.setAttribute('aria-pressed', String(k === j)));
    }
    slider.value = (t === duration ? t : Math.min(t, duration - 0.01)).toFixed(2);
    // A final bounce can fall between tenths. Show the exact endpoint during the hold.
    const elapsed = t === duration ? String(duration) : t.toFixed(1);
    const label = elapsed + ' / ' + duration + ' s';
    if (time.textContent !== label) {
      time.textContent = label;
      slider.setAttribute('aria-valuetext', elapsed + ' seconds, ' + action.textContent);
    }
    const text = playing ? 'Pause' : t === duration ? 'Replay' : t ? 'Resume' : 'Play';
    if (play.textContent !== text) play.textContent = text;
  }
  // User intent survives viewport changes, backgrounding and diagram toggles.
  const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let wantsPlay = !!media && !media.matches && 'IntersectionObserver' in window;
  let visible = false,
    simple = false,
    away = false,
    finishedAt;
  function cancel() {
    if (raf !== undefined) cancelAnimationFrame(raf);
    raf = previous = finishedAt = undefined;
    playing = false;
  }
  function tick(now) {
    raf = undefined;
    if (!playing) return;
    if (t === duration) {
      finishedAt ??= now;
      if (now - finishedAt >= 2200) {
        t = 0;
        finishedAt = undefined;
      }
    } else if (previous !== undefined) t = Math.min(duration, t + ((now - previous) * rate) / 1000);
    previous = now;
    draw();
    raf = requestAnimationFrame(tick);
  }
  function sync() {
    const shouldPlay = wantsPlay && visible && !document.hidden && !away && !simple;
    if (!shouldPlay) cancel();
    else if (!playing) {
      playing = true;
      raf = requestAnimationFrame(tick);
    }
    draw();
  }
  function seek(at) {
    wantsPlay = false;
    t = at;
    sync();
  }
  play.onclick = () => {
    wantsPlay = !playing;
    if (wantsPlay && t === duration) t = 0;
    sync();
  };
  reset.onclick = () => {
    t = 0;
    previous = finishedAt = undefined;
    sync();
  };
  speed.onclick = () => {
    rate = rate === 1 ? 0.5 : 1;
    speed.textContent = rate + '× speed';
  };
  jumps.forEach((button, j) => (button.onclick = () => seek(chapters[j][0])));
  slider.oninput = () => seek(slider.valueAsNumber);
  function changed() {
    if (media.matches) seek(t);
  }
  function hide() {
    away = true;
    sync();
  }
  function show() {
    away = false;
    sync();
  }
  function checkViewport() {
    const r = svg.getBoundingClientRect();
    visible = r.bottom > 0 && r.top < innerHeight && r.height > 0;
    sync();
  }
  let observer;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
        sync();
      },
      { threshold: [0, 0.15] },
    );
    observer.observe(svg);
  } else {
    window.addEventListener('scroll', checkViewport, { passive: true });
    window.addEventListener('resize', checkViewport);
  }
  media?.addEventListener?.('change', changed);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', show);
  draw();
  return {
    setSimple(value) {
      simple = value;
      if (!observer) checkViewport();
      else sync();
    },
    destroy() {
      cancel();
      observer?.disconnect();
      media?.removeEventListener?.('change', changed);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', show);
      window.removeEventListener('scroll', checkViewport);
      window.removeEventListener('resize', checkViewport);
    },
  };
}
