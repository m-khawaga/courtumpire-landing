import { drills } from './drill-sequences.mjs';
import { makeScene } from './drill-scene.mjs';

export async function prepare(root, id, signal) {
  const drill = drills[id],
    { chapters, lessons, duration } = drill;
  root.innerHTML = `<svg viewBox="0 0 440 518" role="img" aria-label="Illustrated drill"></svg>
 <div class="drill-track"><input type="range" min="0" step="0.01" value="0" max="${duration}" aria-label="Move through the drill"><span></span></div>
 <div class="drill-controls"><button type="button">Play</button><button type="button">Restart</button><button type="button" title="Toggle half speed">1× speed</button></div>
 <div class="drill-cue" role="status" aria-atomic="true"><small></small><strong></strong><span></span></div>
 <div class="drill-chapters" role="group" aria-label="Jump to a step">${chapters.map(([, label], i) => `<button type="button">0${i + 1} ${label}</button>`).join('')}</div>
 <small>Yellow badge = hitter · Ring = bounce${drill.footwork ? ' · Dashes = reset' : ''}</small>`;
  const svg = root.querySelector('svg'),
    render = await makeScene(svg, drill);
  if (signal.aborted) return;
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
    slider.value = t.toFixed(2);
    const label = t.toFixed(1) + ' / ' + duration + ' s';
    if (time.textContent !== label) {
      time.textContent = label;
      slider.setAttribute('aria-valuetext', t.toFixed(1) + ' seconds, ' + action.textContent);
    }
    const text = playing ? 'Pause' : t === duration ? 'Replay' : t ? 'Resume' : 'Play';
    if (play.textContent !== text) play.textContent = text;
  }
  function stop(at) {
    cancelAnimationFrame(raf);
    t = at;
    playing = false;
    draw();
  }
  function tick(now) {
    if (previous !== undefined) t = Math.min(duration, t + ((now - previous) * rate) / 1000);
    previous = now;
    if (t === duration) return stop(duration);
    draw();
    raf = requestAnimationFrame(tick);
  }
  function run() {
    if (document.hidden) return;
    if (t === duration) t = 0;
    previous = undefined;
    playing = true;
    draw();
    raf = requestAnimationFrame(tick);
  }
  play.onclick = () => (playing ? stop(t) : run());
  reset.onclick = () => stop(0);
  speed.onclick = () => {
    rate = rate === 1 ? 0.5 : 1;
    speed.textContent = rate + '× speed';
  };
  jumps.forEach((button, j) => (button.onclick = () => stop(chapters[j][0])));
  slider.oninput = () => stop(slider.valueAsNumber);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stop(t);
    },
    { signal },
  );
  signal.addEventListener('abort', () => cancelAnimationFrame(raf), { once: true });
  draw();
  return () => {
    play.focus({ preventScroll: true });
    const header = document.querySelector('.site-header').getBoundingClientRect().height;
    const panel = root.parentElement;
    panel.style.setProperty('--drill-header', header + 'px');
    panel.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) run();
  };
}
