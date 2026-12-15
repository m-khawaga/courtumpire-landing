// The same timeline as the teaching page, in the space already reserved for a
// card. Shadow roots keep SVG gradients and pose IDs local to each court.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current;
const viewport = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
  for (const entry of entries) {
    const court = entry.target;
    if (!entry.isIntersecting || entry.intersectionRatio < 0.5) court.stop();
    else if (!document.hidden && !reduced.matches && !court.started && !current &&
             !court.closest('.related')) court.play();
  }
}, {threshold:[0, 0.5]});
document.addEventListener('visibilitychange', () => { if (document.hidden) current?.stop(); });
window.addEventListener('pagehide', () => current?.stop());
reduced.addEventListener?.('change', () => { if (reduced.matches) current?.stop(); });

class InlineRally extends HTMLElement {
  connectedCallback() {
    const root = this.shadowRoot || this.attachShadow({mode:'open'});
    root.innerHTML = `<style>
      button {display:block;position:relative;width:100%;height:100%;border:0;
        padding:0;background:transparent;cursor:pointer;border-radius:12px}
      button:focus-visible {outline:3px solid #ffad57;outline-offset:2px}
      svg {display:block;width:100%;height:100%;font:bold 15px "DejaVu Sans",sans-serif}
      svg[hidden],slot[hidden] {display:none}
      span {position:absolute;right:3px;top:3px;display:grid;place-items:center;
        border:1px solid #8da7bd;background:#081729;color:white;border-radius:50%;
        width:30px;height:30px;font:700 15px Arial,sans-serif}
      span[data-play]::before {content:"";margin-left:3px;border:6px solid transparent;
        border-left:10px solid currentColor;border-right:none}
      button:hover span,button:focus-visible span {color:#dcff26;border-color:currentColor}
    </style>
    <button type="button"><slot></slot><svg hidden aria-hidden="true" viewBox="0 0 440 518"></svg>
      <span aria-hidden="true"></span></button>`;
    this.button = root.querySelector('button');
    this.svg = root.querySelector('svg');
    this.name = (this.closest('li')?.querySelector('a') || this.closest('article').querySelector('h3')).textContent.trim();
    this.at = 0;
    this.label('Play');
    this.button.onclick = () => current === this ? this.stop() : this.play();
    const poster = this.querySelector('img');
    const failed = () => {
      if (!this.draw && this.isConnected) this.classList.add('unavailable');
    };
    poster.onerror = failed;
    if (poster.complete && !poster.naturalWidth) failed();
    if (viewport) viewport.observe(this);
  }
  label(action,icon='') {
    this.button.setAttribute('aria-label',action+' '+this.name+' animation');
    const badge = this.button.querySelector('span');
    badge.toggleAttribute('data-play', !icon);
    badge.textContent=icon;
  }
  async play() {
    if (!this.isConnected || this.loading) return;
    current?.stop();
    current = this;
    this.started = true;
    if (!this.draw) {
      this.loading = true;
      this.label('Cancel loading','…');
      const controller = this.controller = new AbortController();
      try {
        const [{makeScene},{drills}] = await Promise.all([
          import('./drill-scene.mjs'), import('./drill-sequences.mjs')
        ]);
        if (controller.signal.aborted) return;
        const drill = drills[this.dataset.id];
        const render = await makeScene(this.svg,drill,controller.signal);
        if (controller.signal.aborted) return;
        this.draw = render;
        this.duration = drill.duration;
        render(0);
        this.classList.remove('unavailable');
        this.shadowRoot.querySelector('slot').hidden = true;
        this.svg.removeAttribute('hidden');
      } catch {
        if (!controller.signal.aborted) {
          this.stop();
          controller.abort();
          this.button.disabled = true;
          if (viewport) viewport.unobserve(this);
          this.button.querySelector('span').remove();
          this.button.setAttribute('aria-label',this.name+' – static illustration');
        }
        return;
      } finally {
        if (this.controller === controller) this.loading = false;
      }
    }
    if (current !== this) return;
    if (this.at >= this.duration) this.at = 0;
    this.label('Pause','Ⅱ');
    let last;
    const frame = now => {
      if (last !== undefined) this.at = Math.min(this.duration,this.at+(now-last)/1000);
      last = now;
      this.draw(this.at);
      if (this.at < this.duration) this.frame = requestAnimationFrame(frame);
      else this.stop();
    };
    this.frame = requestAnimationFrame(frame);
  }
  stop() {
    if (current !== this) return;
    current = null;
    cancelAnimationFrame(this.frame);
    if (this.at >= this.duration) this.label('Replay','↻');
    else this.label(this.at ? 'Resume' : 'Play');
  }
  disconnectedCallback() {
    viewport && viewport.unobserve(this);
    this.stop();
    this.controller?.abort();
    this.draw = null;
    this.loading = false;
  }
}
customElements.define('cu-rally', InlineRally);
