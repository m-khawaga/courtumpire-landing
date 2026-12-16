// Practice pages establish the theme in the head. Load the bridge and app
// concurrently there, retaining the original ordering for other entry points.
const presentation = new URLSearchParams(location.search).get('cu-app') === '1'
  ? import('../weekly/embedded.mjs').catch(()=>{}) : null;
if (presentation && !document.documentElement.dataset.cuApp) await presentation;
const groups=[...document.querySelectorAll('.nav-group')];
function placeMenu(group){const panel=group.querySelector('.nav-submenu');panel.style.transform='none';if(!group.open || group.closest('#mobile-navigation'))return;const r=panel.getBoundingClientRect(),shift=r.left<12?12-r.left:r.right>innerWidth-12?innerWidth-12-r.right:0;panel.style.transform=`translateX(${shift}px)`;}
function syncMenus(){for(const group of groups){group.querySelector('summary').setAttribute('aria-expanded',String(group.open));placeMenu(group);}}
window.addEventListener('resize',syncMenus);
for(const group of groups){
  group.querySelector('summary').addEventListener('click',()=>{if(!group.open)for(const other of groups)if(other!==group){other.open=false;other.querySelector('summary').setAttribute('aria-expanded','false');}group.querySelector('summary').setAttribute('aria-expanded',String(!group.open));});
  group.addEventListener('toggle',()=>{if(group.open)for(const other of groups)if(other!==group)other.open=false;syncMenus();});
}
document.addEventListener('click',event=>{if(!event.target.closest('.nav-group')||event.target.closest('.nav-group a')){groups.forEach(n=>n.open=false);syncMenus();}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){const open=groups.find(g=>g.open);if(open){event.preventDefault();open.open=false;syncMenus();open.querySelector('summary').focus();}}});syncMenus();
// Enhance the existing links in place so the same destinations and Play listener
// work on both layouts. Without scripting, the original navigation stays usable.
function installCompactMenu(nav) {
  const app = nav?.querySelector('[data-play-placement="header"]');
  const media = window.matchMedia?.('(max-width: 1050px)');
  if (!app || !media) return;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'menu-toggle';
  toggle.setAttribute('aria-label', 'Main menu');
  toggle.setAttribute('aria-controls', 'mobile-navigation');
  toggle.setAttribute('aria-expanded', 'false');
  const links = document.createElement('div');
  links.id = 'mobile-navigation';
  links.hidden = true;

  function closeMenu() {
    if (links.hidden) return;
    links.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    for (const group of groups) group.open = false;
    syncMenus();
  }
  function layout() {
    const focused = document.activeElement;
    closeMenu();
    for (const group of groups) group.open = false;
    document.documentElement.classList.toggle('compact-navigation', media.matches);
    if (media.matches) {
      for (const child of [...nav.children]) if (child !== app) links.append(child);
      nav.append(toggle, links);
      if (links.contains(focused)) toggle.focus({preventScroll:true});
    } else if (toggle.isConnected) {
      app.before(...links.children);
      toggle.remove();
      links.remove();
      if (focused === toggle) nav.firstElementChild.focus({preventScroll:true});
    }
    syncMenus();
  }
  toggle.addEventListener('click', () => {
    if (!links.hidden) return closeMenu();
    links.hidden = false;
    links.scrollTop = 0;
    toggle.setAttribute('aria-expanded', 'true');
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target) && (!links.contains(event.target) || event.target.closest('a'))) closeMenu();
  });
  document.addEventListener('focusin', event => {
    if (event.target !== toggle && !links.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !links.hidden) {
      event.preventDefault();
      closeMenu();
      toggle.focus({preventScroll:true});
    }
  });
  window.addEventListener('pagehide', closeMenu);
  if (media.addEventListener) media.addEventListener('change', layout);
  else media.addListener?.(layout);
  layout();
}
installCompactMenu(document.querySelector('.site-header nav'));
if(document.querySelector('[data-product-gallery]')) await import('../assets/gallery/gallery.mjs');
const kind=document.body.dataset.page;
if(['practice','planner','library','activity','players'].includes(kind)){
  // Start the picker graph while the shared practice module loads. Its owner
  // still awaits the same cached module when the session is ready.
  if (kind==='practice') import('./practice-home.mjs?v=ux4b1').catch(()=>{});
  let app;
  try {
    [app] = await Promise.all([import('./app.mjs?v=ux4b2'),presentation]);
  } finally {
    const form = document.querySelector('form[data-pending-fields]');
    if (form) {
      delete form.dataset.pendingFields;
      form.inert = false;
    }
  }
  document.body.dataset.practiceReady='true';
  const publicPlanner = () => publicView() && !document.documentElement.dataset.cuNativePng;
  if (kind === 'planner' && publicPlanner()) {
    app.enableBrowserPlan(import('./browser-plan.mjs?v=ux2'), publicPlanner);
  }
}
if(['scoreboard','helper','result','quiz','rotation','checklist','kit','rules','score-sheet'].includes(kind) && !(kind==='scoreboard' && document.documentElement.dataset.cuApp==='1'))await import('../tools/app.mjs?v=ux2');

if(kind==='contact')(await import('../tools/contact.mjs')).initContact();

function publicView() {
  const {cuApp,cuNativePdf}=document.documentElement.dataset;
  return !new URLSearchParams(location.search).getAll('cu-app').includes('1')
    && !cuApp && !cuNativePdf && !document.documentElement.dataset.cuNativePng && !window.courtUmpirePresentation;
}
const drillGrid=document.querySelector('#complete-instructions .detail-grid[data-drill]');
if(drillGrid) {
  import('./drill-launcher.mjs?v=session1').then(({offerDrill})=>offerDrill(drillGrid,publicView)).catch(()=>{
    // This optional enhancement must never prevent the original instructions from working.
  });
}
const matchInvite = document.querySelector('main > .match-invite');
if (matchInvite) {
  const wide = window.matchMedia?.('(min-width: 681px)');
  const shot = matchInvite.querySelector('template');
  const syncInvite = () => {
    matchInvite.hidden = !publicView();
    const image = matchInvite.querySelector('img');
    if (matchInvite.hidden || !wide?.matches) image?.remove();
    else if (!image && shot) matchInvite.append(shot.content.cloneNode(true));
  };
  syncInvite();
  wide?.addEventListener?.('change', syncInvite);
  new MutationObserver(syncInvite).observe(document.documentElement, {
    attributes:true, attributeFilter:['data-cu-app','data-cu-native-pdf','data-cu-native-png']
  });
}

// Static cards may also be inserted after filtering or editing a session.
function fallbackStill(image) {
  if (image.matches?.('img.drill-still')) image.hidden = true;
}
document.addEventListener('error', event=>fallbackStill(event.target), true);
for(const img of document.querySelectorAll('img.drill-still')) if(img.complete&&!img.naturalWidth) fallbackStill(img);
