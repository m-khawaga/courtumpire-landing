if (new URLSearchParams(location.search).get('cu-app') === '1') {
  // Keep tools usable if the public presentation asset release is still pending.
  try { await import('../weekly/embedded.mjs'); } catch { }
}
const groups=[...document.querySelectorAll('.nav-group')];
function placeMenu(group){const panel=group.querySelector('.nav-submenu');panel.style.transform='none';if(!group.open)return;const r=panel.getBoundingClientRect(),shift=r.left<12?12-r.left:r.right>innerWidth-12?innerWidth-12-r.right:0;panel.style.transform=`translateX(${shift}px)`;}
function syncMenus(){for(const group of groups){group.querySelector('summary').setAttribute('aria-expanded',String(group.open));placeMenu(group);}}
window.addEventListener('resize',syncMenus);
for(const group of groups){
  group.querySelector('summary').addEventListener('click',()=>{if(!group.open)for(const other of groups)if(other!==group){other.open=false;other.querySelector('summary').setAttribute('aria-expanded','false');}group.querySelector('summary').setAttribute('aria-expanded',String(!group.open));});
  group.addEventListener('toggle',()=>{if(group.open)for(const other of groups)if(other!==group)other.open=false;syncMenus();});
}
document.addEventListener('click',event=>{if(!event.target.closest('.nav-group')||event.target.closest('.nav-group a')){groups.forEach(n=>n.open=false);syncMenus();}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){const open=groups.find(g=>g.open);if(open){open.open=false;syncMenus();open.querySelector('summary').focus();}}});syncMenus();
if(document.querySelector('[data-product-gallery]')) await import('../assets/gallery/gallery.mjs');
const kind=document.body.dataset.page;
if(['planner','library','activity','players'].includes(kind)){
  const app = await import('./app.mjs');
  document.body.dataset.practiceReady='true';
  const publicPlanner = () => publicView() && !document.documentElement.dataset.cuNativePng;
  if (kind === 'planner' && publicPlanner()) {
    app.enableBrowserPlan(import('./browser-plan.mjs'), publicPlanner);
  }
}
if(['scoreboard','helper','result','quiz','rotation','checklist','kit','rules','score-sheet'].includes(kind) && !(kind==='scoreboard' && document.documentElement.dataset.cuApp==='1'))await import('../tools/app.mjs');

if(kind==='contact')(await import('../tools/contact.mjs')).initContact();

function publicView() {
  const {cuApp,cuNativePdf}=document.documentElement.dataset;
  return !new URLSearchParams(location.search).getAll('cu-app').includes('1')
    && !cuApp && !cuNativePdf && !document.documentElement.dataset.cuNativePng && !window.courtUmpirePresentation;
}
const drillGrid=document.querySelector('#complete-instructions .detail-grid[data-drill]');
if(drillGrid) {
  import('./drill-launcher.mjs').then(({offerDrill})=>offerDrill(drillGrid,publicView)).catch(()=>{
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
