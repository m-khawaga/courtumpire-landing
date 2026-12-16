// Instructional playback is independent of host export and marketing capabilities.
export function offerDrill(grid, publicView) {
  const panel = grid.querySelector('.drill-demo');
  const toggle = panel.querySelector('button'),
    download = panel.querySelector('a[download]');
  const player = panel.querySelector('.drill-player'),
    status = panel.querySelector('.drill-status');
  const poster = panel.querySelector('.drill-still');
  const id = grid.dataset.drill;
  let playback,
    preparing = false,
    disposed = false;
  const updateDownload = () => {
    download.hidden = !publicView();
  };
  updateDownload();
  const host = new MutationObserver(updateDownload);
  host.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-cu-app', 'data-cu-native-pdf', 'data-cu-native-png'],
  });
  function switchMode(simple) {
    panel.classList.toggle('simple', simple);
    toggle.textContent = simple ? 'Show illustrated drill' : 'Show simple diagram';
    playback?.setSimple(simple);
  }
  toggle.hidden = false;
  toggle.onclick = () => switchMode(!panel.classList.contains('simple'));
  const failedPoster = () => {
    panel.classList.add('no-poster');
    if (!playback) toggle.hidden = true;
  };
  poster.addEventListener('error', failedPoster);
  if (poster.complete && !poster.naturalWidth) failedPoster();
  let nearby, assets;
  async function preparePlayer() {
    if (preparing || disposed) return;
    preparing = true;
    nearby?.disconnect();
    try {
      const { prepare } = await import('./drill-player.mjs?v=advanced1');
      if (disposed) return;
      assets = new AbortController();
      const controller = await prepare(player, id, assets.signal);
      if (disposed) {
        controller.destroy();
        return;
      }
      playback = controller;
      toggle.hidden = false;
      panel.classList.add('show-player');
      playback.setSimple(panel.classList.contains('simple'));
    } catch {
      assets?.abort();
      if (!disposed) {
        panel.classList.add('static-only');
        player.replaceChildren();
        status.textContent = 'Animation unavailable. Follow the written steps below.';
      }
    }
  }
  if ('IntersectionObserver' in window) {
    nearby = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) preparePlayer();
      },
      { rootMargin: '240px' },
    );
    nearby.observe(panel);
  } else preparePlayer();
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    disposed = true;
    host.disconnect();
    nearby?.disconnect();
    playback?.destroy();
    assets?.abort();
  });
}
