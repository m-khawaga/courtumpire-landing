// This module is requested only for public, opted-in detail pages.
export function offerDrill(grid, publicView) {
  const diagram = grid.querySelector(':scope > .court-figure');
  const id = grid.dataset.drill;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/practice/drill.css';
  style.onload = () => {
    if (!publicView()) return;
    const panel = document.createElement('div');
    panel.className = 'drill-demo';
    panel.innerHTML = `<div class="drill-options"><button type="button" class="button">Watch drill</button><a class="text-link" download href="/assets/drills/${id}.pdf">Download drill PDF</a></div><div class="drill-status" role="status"></div>`;
    diagram.before(panel);
    panel.append(diagram);
    const watch = panel.querySelector('button'),
      status = panel.querySelector('.drill-status');
    let session;
    function dismiss() {
      session?.abort();
      session = null;
      panel.classList.remove('show-player');
      panel.querySelector('.drill-player')?.remove();
      watch.textContent = 'Watch drill';
      status.textContent = '';
    }
    watch.onclick = async () => {
      if (session) {
        dismiss();
        return;
      }
      if (!publicView()) return;
      session = new AbortController();
      const { signal } = session;
      const player = document.createElement('div');
      player.className = 'drill-player';
      panel.append(player);
      watch.textContent = 'Cancel';
      status.textContent = 'Loading drill…';
      const timer = setTimeout(() => {
        if (!signal.aborted) {
          dismiss();
          status.textContent = 'Loading took too long. Try again.';
        }
      }, 15000);
      try {
        const { prepare } = await import('./drill-player.mjs');
        if (signal.aborted) return;
        const start = await prepare(player, id, signal);
        if (signal.aborted) return;
        if (!publicView()) {
          dismiss();
          return;
        }
        watch.textContent = 'Show diagram';
        status.textContent = '';
        panel.classList.add('show-player');
        start();
      } catch {
        if (!signal.aborted) {
          dismiss();
          status.textContent = 'Drill unavailable. Try again or use the diagram.';
        }
      } finally {
        clearTimeout(timer);
      }
    };
    window.addEventListener('pagehide', dismiss);
    // A native presentation can also arrive after a redirect.
    const observer = new MutationObserver(() => {
      if (publicView()) return;
      dismiss();
      panel.replaceWith(diagram);
      observer.disconnect();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-cu-app', 'data-cu-native-pdf'],
    });
  };
  document.head.append(style);
}
