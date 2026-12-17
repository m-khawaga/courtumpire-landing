// Coordinate only inline courts. The instructional player owns its own timeline.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const previews = new Set();
const main = document.querySelector('.drill-demo');
let touch = !matchMedia('(hover: hover) and (pointer: fine)').matches;
const visibleCourts = new Set();
let settling,
  requested,
  hovered,
  current,
  incumbent,
  pending,
  timer,
  update,
  away = false,
  paused = false;

const toggle = document.querySelector('.preview-toggle');
const preference = 'courtumpire.previews.paused';
function readPreference() {
  try { paused = localStorage.getItem(preference) === '1'; } catch { /* Per-page preference. */ }
}
readPreference();

function candidate() {
  if (document.querySelector("#session-sheet[open]") || away || document.hidden || !previews.size) return;
  const top = Math.max(0, document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0);
  const dock = document.querySelector('#session-dock')?.getBoundingClientRect();
  const bottom = dock?.height ? Math.min(innerHeight, dock.top) : innerHeight;
  const visible = (box) => Math.max(0, Math.min(box.bottom, bottom) - Math.max(box.top, top));
  if (main && visible(main.getBoundingClientRect())) return;
  if (requested) {
    const box = requested.getBoundingClientRect();
    if (box.height && visible(box) >= box.height * 0.5) return requested;
    requested = undefined;
  }
  if (paused || reduced.matches) return;
  if (!touch) return hovered && visible(hovered.getBoundingClientRect()) ? hovered : undefined;
  if (settling || document.readyState !== 'complete' ||
      (document.body.dataset.page === 'library' && !document.body.dataset.practiceReady)) return;

  // Rank only intersecting courts. Keep the incumbent through near ties.
  let best, nearest = Infinity;
  for (const court of viewport ? visibleCourts : previews) {
    const box = court.getBoundingClientRect();
    if (!box.height || visible(box) < 0.65 * box.height) continue;
    const distance = Math.hypot(box.x + box.width / 2 - innerWidth / 2,
      box.y + box.height / 2 - (top + bottom) / 2) - (court === incumbent ? 20 : 0);
    if (distance < nearest) {
      nearest = distance;
      best = court;
    }
  }
  return best;
}
function select() {
  const next = candidate();
  if (current !== next) current?.stop();
  if (pending === next && !requested) return;
  clearTimeout(timer);
  pending = undefined;
  if (!next || current === next) return;
  if (next === requested) return next.play();
  pending = next;
  timer = setTimeout(() => {
    pending = undefined;
    if (candidate() === next) next.play();
    else select();
  }, touch ? 240 : 175);
}
function schedule() {
  // The pending settle timer already selects from the latest intersections.
  if (touch && settling && !requested) return;
  if (!update)
    update = requestAnimationFrame(() => {
      update = undefined;
      select();
    });
}
const viewport = window.IntersectionObserver && new IntersectionObserver((entries) => {
  for (const {target, isIntersecting} of entries) {
    if (isIntersecting && previews.has(target)) visibleCourts.add(target);
    else visibleCourts.delete(target);
  }
  schedule();
}, { threshold: [0, 0.65, 1] });
const layout = window.ResizeObserver && new ResizeObserver(schedule);
function watchDock() {
  const dock = document.querySelector('#session-dock');
  if (dock) layout?.observe(dock);
  schedule();
}
if (document.body.dataset.page === 'library' && !document.body.dataset.practiceReady) {
  const ready = new MutationObserver(() => {
    ready.disconnect();
    watchDock();
  });
  ready.observe(document.body, {attributes:true, attributeFilter:['data-practice-ready']});
}
window.addEventListener('load', watchDock);
if (main) viewport?.observe(main);
window.addEventListener('scroll', () => {
  if (!touch || requested) return schedule();
  // No layout reads while swiping. Invalidate even a start awaiting a module.
  if (!settling) {
    current?.stop();
    clearTimeout(timer);
    pending = undefined;
  }
  clearTimeout(settling);
  settling = setTimeout(() => {
    settling = undefined;
    select();
  }, 45);
}, { passive: true });
window.addEventListener('resize', schedule);
document.addEventListener('toggle', schedule, true);
document.addEventListener('visibilitychange', select);
document.addEventListener('session-visibility', select);
window.addEventListener('pagehide', () => {
  away = true;
  select();
});
window.addEventListener('pageshow', () => {
  away = false;
  readPreference();
  syncMotion();
});

window.addEventListener('storage', (event) => {
  if (event.key === preference || event.key === null) {
    requested = undefined;
    readPreference();
    syncMotion();
  }
});
function syncMotion() {
  for (const court of previews) court.button.hidden = !paused && !reduced.matches;
  if (toggle) {
    toggle.hidden = reduced.matches || !previews.size;
    toggle.classList.toggle('resume', paused);
    toggle.textContent = paused ? 'Resume autoplay' : 'Pause autoplay';
    toggle.title = paused
      ? 'Automatically preview a visible court on touch or a hovered court with a mouse.'
      : 'Stop automatic previews. You can still play individual previews.';
    toggle.setAttribute('aria-description', toggle.title);
  }
  select();
}
reduced.addEventListener?.('change', () => { requested = undefined; syncMotion(); });
document.addEventListener('click', (event) => {
  if (!event.target.closest('.preview-toggle')) return;
  requested = undefined;
  paused = !paused;
  try { localStorage.setItem(preference, paused ? '1' : '0'); } catch { /* Storage unavailable. */ }
  syncMotion();
});

// A hybrid can change input without any change to its primary media query.
// Leave scrolling and ordinary link activation (including modifiers) to the browser.
let gesture;
document.addEventListener(
  'pointerdown',
  (event) => {
    touch = event.pointerType === 'touch' || (event.pointerType === 'pen' && !hovered);
    gesture = touch && { link: event.target.closest('.drill-link'), x: event.clientX, y: event.clientY };
    if (touch) hovered = undefined;
    select();
  },
  { passive: true },
);
document.addEventListener(
  'pointermove',
  (event) => {
    if (event.pointerType === 'mouse' && touch) {
      touch = false;
      hovered = event.target.closest('cu-rally');
      select();
    } else if (gesture?.link && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 10)
      gesture.drag = true;
  },
  { passive: true },
);
document.addEventListener('pointercancel', () => {
  if (gesture) gesture.drag = true;
});
document.addEventListener(
  'click',
  (event) => {
    if (gesture?.drag && event.detail && gesture.link?.contains(event.target)) event.preventDefault();
    gesture = undefined;
  },
  true,
);

class InlineRally extends HTMLElement {
  connectedCallback() {
    this.at = 0;
    this.onpointerenter = (e) => {
      if (e.pointerType === 'touch' || (e.pointerType === 'pen' && e.buttons)) return;
      touch = false;
      hovered = this;
      select();
    };
    this.onpointerleave = () => {
      if (hovered === this) {
        hovered = undefined;
        select();
      }
    };
    const poster = this.querySelector('img');
    poster.onerror = () => {
      if (this.draw) return;
      this.classList.add('unavailable');
      this.disable();
    };
    // Keep controls outside the illustration link and its aria-hidden figure.
    const link = this.closest('.drill-link');
    const mark = link?.parentElement.querySelector('.animated-mark');
    const button = this.button = document.createElement('button');
    button.hidden = !paused && !reduced.matches;
    button.type = 'button';
    button.className = 'play-preview';
    this.titleText = link?.querySelector('.drill-link-name')?.textContent.replace(/^View drill: /, '') ||
      this.dataset.id.replaceAll('-', ' ');
    this.label('Play');
    button.onclick = () => {
      hovered = undefined;
      requested = current === this ? undefined : this;
      select();
    };
    if (mark) mark.append(button);
    else link?.after(button);
    previews.add(this);
    if (previews.size === 1) syncMotion();
    viewport?.observe(this);
    this.classList.remove('unavailable');
    if (poster.complete && !poster.naturalWidth) poster.onerror();
    schedule();
  }
  // Leave the parser-discovered poster in normal flow until playback.
  // No per-card SVG, style parsing or re-slotting during library startup.
  mountCourt() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      slot, svg {display:block;position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;overflow:hidden}
      svg {font:bold 15px "DejaVu Sans",sans-serif}
      svg[hidden],slot[hidden] {display:none}
    </style>
    <slot></slot><svg hidden aria-hidden="true" viewBox="0 0 440 518"></svg>`;
    this.svg = root.querySelector('svg');
  }
  label(action) {
    this.button.textContent = action + ' preview';
    this.button.setAttribute('aria-label', this.button.textContent + ' of ' + this.titleText);
    this.button.dataset.action = action;
    if (action === 'Cancel') this.button.setAttribute('aria-description', 'Loading preview. Activate to cancel.');
    else this.button.removeAttribute('aria-description');
  }
  async play() {
    current = this;
    incumbent = this;
    this.label(this.draw ? 'Pause' : 'Cancel');
    if (!this.draw) {
      const controller = (this.controller = new AbortController());
      try {
        const [{ makeScene }, drill] = await Promise.all([
          import('./drill-scene.mjs?v=b1'),
          import('./drill-loader.mjs?v=b11').then(m=>m.loadDrill(this.dataset.id)),
        ]);
        if (controller.signal.aborted) return;

        this.mountCourt();
        const render = await makeScene(this.svg, drill, controller.signal);
        if (controller.signal.aborted) return;
        render(0);
        this.draw = render;
        this.duration = drill.duration;
        this.shadowRoot.querySelector('slot').hidden = true;
        this.svg.removeAttribute('hidden');
      } catch {
        if (!controller.signal.aborted) this.disable();
        return;
      }
    }
    this.label('Pause');
    let last;
    const frame = (now) => {
      if (current !== this) return;
      if (last !== undefined) this.at += (now - last) / 1000;
      last = now;
      // Hold the final frame for a beat, including across pause and resume.
      if (this.at >= this.duration + 1.5) this.at = 0;
      try {
        this.draw(Math.min(this.duration, this.at));
      } catch {
        this.disable();
        return;
      }
      this.frame = requestAnimationFrame(frame);
    };
    this.frame = requestAnimationFrame(frame);
  }
  stop() {
    if (current !== this) return;
    current = undefined;
    this.label(this.at > 0 ? 'Resume' : 'Play');
    cancelAnimationFrame(this.frame);
    if (!this.draw) this.controller?.abort();
  }
  disable() {
    this.stop();
    this.button?.remove();
    if (requested === this) requested = undefined;
    if (incumbent === this) incumbent = undefined;
    visibleCourts.delete(this);
    previews.delete(this);
    viewport?.unobserve(this);
    if (hovered === this) hovered = undefined;
    this.controller?.abort();
    this.draw = undefined;
    if (!previews.size) syncMotion();
    this.svg?.setAttribute('hidden', '');
    if (this.shadowRoot) this.shadowRoot.querySelector('slot').hidden = false;
    schedule();
  }
  disconnectedCallback() {
    this.disable();
  }
}
customElements.define('cu-rally', InlineRally);
