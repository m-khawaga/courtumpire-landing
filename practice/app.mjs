import { mountOverview } from './session-overview.mjs?v=ux521';
import {saveEmbeddedPdf} from '../tools/embedded-pdf.mjs?v=ux2';
import {track} from '../tools/usage.mjs';
import { activities, byId } from './catalogue.mjs?v=a12';
import { defaults, SESSION_KEY, compatible, generate, conflicts, add, swapOptions, total, load, save, restore, summary, activityLabel } from './core.mjs?v=a12';
import { illustrations } from './illustrations.mjs?v=b11';
import { linkedPreview, instructions, escape } from './render.mjs?v=b11';
import { hydrateVideos } from './video.mjs';
import { printReport } from './print-plan.mjs?v=b11';
import { adMode } from './ads-config.mjs';
// No advertising renderer/provider script is fetched in off mode.
const mountAds = adMode(location) === 'preview' ? (await import('./ads.mjs')).mountAds : () => {};
const $ = selector => document.querySelector(selector);
const storage = { getItem:key => localStorage.getItem(key), setItem:(key,value) => localStorage.setItem(key,value) };
const loaded = load(storage);
let session = loaded.session;
let savedHere = !!session;
let unverified = loaded.invalid || loaded.unavailable;
let lastSaved = JSON.stringify(session);
// Compare the same validated representation as load(), including defaulted fields.
const storedSignature = plan => JSON.stringify(restore(JSON.stringify(plan)));

// An unsaved copy can coexist with a different version on disk. Neither may
// disappear on Back, a storage event, or an unsuccessful replacement.
function sessionStatus() {
  if (unverified) return savedHere ? 'Unverified' : 'Unsaved';
  return savedHere ? 'Saved' : lastSaved === 'null' ? 'This visit only' : 'Unsaved edits';
}

function readPractice() {
  const stored = load(storage);
  unverified = stored.invalid || stored.unavailable;
  const signature = JSON.stringify(stored.session);
  if (!unverified && signature !== lastSaved && (!session || savedHere)) {
    lastSaved = signature;
    forgetRemovals();
    session = stored.session;
    savedHere = !!session;
    if (!checkpoint()) forgetProgress();
    courtsideIndex = null;
    renderPlan();
    refreshSession();
  }
  overview.refreshTotals();
  if (unverified) return {blocked:true, local:session};
  const local = !savedHere && session?.blocks.length ? session : null;
  if (!local && !stored.session?.blocks.length) return null;
  return {stored:stored.session, local, signature:JSON.stringify([stored.session,local])};
}

// Commit before swapping the active plan. Only a genuinely empty slot can
// accept a visit-only draft when the device refuses the write.
function adoptPractice(plan, visitOnly = false) {
  const saved = !visitOnly && save(storage,plan);
  if (!saved && session?.blocks.length) return false;
  session = plan;
  savedHere = saved;
  if (saved) {
    lastSaved = storedSignature(plan);
    forgetProgress();
  } else warnUnsaved();
  courtsideIndex = null;
  forgetRemovals();
  renderPlan();
  refreshSession();
  return true;
}
let courtsideIndex = null;
// Only the invoking history entry can resume automatically. The tab checkpoint
// remembers a position (including repeats), never a completed drill or a plan to load.
const checkpointKey = 'courtumpire.courtside.v1';
function checkpoint() {
  try {
    const item = JSON.parse(sessionStorage.getItem(checkpointKey));
    if (item && session && item.signature === JSON.stringify(session) &&
        Number.isInteger(item.row) && session.blocks[item.row]) return item;
  } catch { /* Storage is optional. */ }
  return null;
}
function forgetProgress() {
  try { sessionStorage.removeItem(checkpointKey); } catch { /* Current document only. */ }
  if (history.state?.activeCourt) setActiveEntry(null);
}
function setActiveEntry(activeCourt) {
  const {drillReturn, ...state} = history.state || {};
  history.replaceState({...state,activeCourt},'');
}
function resumeLabel() {
  const item = checkpoint();
  return item ? 'Resume activity '+(item.row+1)+' of '+session.blocks.length : '';
}
function showActivity(row) {
  if (!session?.blocks[row]) return;
  courtsideIndex = row;
  const id = Math.random().toString(36).slice(2);
  try {
    sessionStorage.setItem(checkpointKey,JSON.stringify({id,row,signature:JSON.stringify(session)}));
  } catch { /* Navigation still works in memory. */ }
  setActiveEntry(id);
  renderPlan();
  focusActivity();
}
function focusActivity() {
  const heading = $('#session-blocks h3');
  heading.tabIndex = -1;
  heading.setAttribute('aria-describedby','court-position');
  heading.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
}
let printDetails = [], previousCourtside = null;
const page = document.body.dataset.page;
// Only the regular website opts in. Native PDF preparation below always uses printReport.
let browserPlan, browserReady;
export function enableBrowserPlan(module, isPublic) {
  browserReady = module.then(plan => {
    browserPlan = { ...plan, isPublic };
    if (session?.blocks.length && isPublic()) plan.warm(session);
  }).catch(()=>{}); // The original report works without the optional layout.
}
async function printWhenReady(button) {
  button.disabled = true;
  let timer;
  try {
    const ready = browserReady?.then(()=>browserPlan?.isPublic() && browserPlan.readyForPrint(session));
    if (ready) await Promise.race([ready, new Promise(resolve=>{timer=setTimeout(resolve,2200)})]).catch(()=>{});
    if (button.isConnected && document.documentElement.dataset.cuNativePdf !== '1') window.print();
  } finally {
    clearTimeout(timer);
    button.disabled = false;
  }
}
let overviewPrinting = false;
async function exportPractice(button) {
  if (!session?.blocks.length) return;
  if (document.documentElement.dataset.cuNativePdf !== '1') { await printWhenReady(button); return; }
  try {
    const prepared = document.createElement('template');
    prepared.innerHTML = printReport(session);
    const report = prepared.content.firstElementChild;
    document.body.append(report);
    try {
      const captured = { ...session, blocks: session.blocks.map(block => ({ ...block })) };
      await saveEmbeddedPdf(report, { preparePractice: async imageData => {
        const {practiceDefinition} = await import('./native-plan.mjs?v=b11');
        return practiceDefinition(captured,report,imageData);
      }});
    } finally { report.remove(); }
  } catch { announce('Could not prepare the practice plan PDF. Try again.'); }
  return;
}
function visit(mode) {
  if (!session?.blocks.length) return;
  if (page !== 'planner' || $('#pick-review:not([hidden]), #builder-review:not([hidden])')) {
    if (!savedHere || unverified) {
      overview.notify('Storage unavailable. Export your session here before leaving this page.');
      return;
    }
    const url = new URL('/practice-planner/', location.origin);
    if (document.documentElement.dataset.cuApp === '1') {
      url.searchParams.set('cu-app','1');
      url.searchParams.set('cu-theme',document.documentElement.dataset.cuTheme || 'dark');
    }
    url.hash = mode === 'start' ? 'courtside' : 'session-area';
    const item = checkpoint();
    if (mode === 'start' && item) {
      try { sessionStorage.setItem(checkpointKey,JSON.stringify({...item,pending:true})); }
      catch { /* A fresh start is safe. */ }
    }
    location.assign(url.href);
  } else if (mode === 'start') {
    $('[data-start]').click();
  } else {
    const area = $('#session-area');
    area.tabIndex = -1;
    area.focus({preventScroll:true});
    area.scrollIntoView({block:'start',behavior:'instant'});
  }
}

const overview = mountOverview({
  read:()=>session, sessionStatus, resumeLabel, visit, remove, move, undo, clear, setMinutes,
  async print(button) {
    if (!browserReady && !document.documentElement.dataset.cuApp) {
      enableBrowserPlan(import('./browser-plan.mjs?v=b11'), () => !document.documentElement.dataset.cuApp);
    }
    overviewPrinting = document.documentElement.dataset.cuNativePdf !== '1';
    await exportPractice(button);
  }
});
function notice(message, actions = []) {
  const node = $('#planner-notice') || $('#library-notice');
  if (!node) return;
  node.replaceChildren();
  const p = document.createElement('p'); p.textContent = message; node.append(p);
  for (const action of actions) {
    const button = document.createElement('button'); button.className = 'secondary'; button.type = 'button'; button.textContent = action.label;
    button.addEventListener('click',action.run); node.append(button);
  }
  node.focus();
}
// Undo keeps only removed blocks, never a competing session. Any other edit,
// including a cross-tab replacement, retires the stack.
const removals = [];
let expiry;
function forgetRemovals() {
  clearTimeout(expiry);
  removals.length = 0;
  overview.offerUndo(null);
}
function showLatest() {
  clearTimeout(expiry);
  const last = removals.at(-1);
  overview.offerUndo(last && byId.get(last.block.id).title);
  if (last) expiry = setTimeout(forgetRemovals, Math.max(0,last.until-Date.now()));
}
function remove(index) {
  if (!session?.blocks[index]) return;
  const [block] = session.blocks.splice(index,1);
  removals.push({block,index,edited:session.edited,until:Date.now()+8000});
  session.edited = true;
  renderPlan();
  persist(true);
  showLatest();
}
function undo() {
  const last = removals.at(-1);
  if (!last || !session || last.until <= Date.now()) return forgetRemovals();
  removals.pop();
  session.blocks.splice(last.index,0,last.block);
  session.edited = last.edited;
  renderPlan();
  persist(true);
  showLatest();
  return last.index;
}
function move(from,to) {
  if (from===to || !session?.blocks[from] || !session.blocks[to]) return;
  const [block] = session.blocks.splice(from,1);
  session.blocks.splice(to,0,block);
  session.edited = true;
  renderPlan();
  persist();
}
function clear() {
  const before = load(storage);
  if (before.invalid || before.unavailable || JSON.stringify(before.session) !== lastSaved) {
    return overview.notify('Cannot verify the saved session. Nothing was cleared.');
  }
  let cleared = false;
  try { localStorage.removeItem(SESSION_KEY); cleared = localStorage.getItem(SESSION_KEY)===null; }
  catch { /* Report the persistence failure. */ }
  if (!cleared) return overview.notify('Could not clear storage. Your session is still here.');
  forgetProgress();
  forgetRemovals();
  session = null;
  savedHere = false;
  lastSaved = 'null';
  courtsideIndex = null;
  renderPlan();
  refreshSession();
  overview.notify('Session cleared.');
}
function persist(keepUndo = false) {
  if (page === 'planner') updateResume();
  if (!keepUndo) forgetRemovals();
  refreshSession();
  return saveSession();
}
function saveSession() {
  const stored = load(storage);
  unverified = stored.invalid || stored.unavailable;
  const unchanged = !unverified && JSON.stringify(stored.session) === lastSaved;
  savedHere = unchanged && save(storage,session);
  if (savedHere) {
    unverified = false;
    lastSaved = storedSignature(session);
    forgetProgress();
  } else warnUnsaved();
  overview.refreshTotals();
  return savedHere;
}
function warnUnsaved() {
  const warning = 'Changes are only available for this visit. Copy or print your session before leaving.';
  announce(warning);
  overview.notify(warning);
}
function announce(message) {
  const node = $('#planner-notice') || $('#library-notice'); if (node) node.textContent = message;
}
function refreshSession() {
  overview.refresh();
  exposeAdd();
}
// Derive card membership from the same blocks as the overview, including
// deliberate repeats. Filtering can replace the cards without changing a plan.
function exposeAdd() {
  const counts = new Map();
  for (const {id} of session?.blocks || []) counts.set(id,(counts.get(id) || 0)+1);
  for (const button of document.querySelectorAll('[data-add]')) {
    button.hidden = false;

    const id = button.dataset.add;
    const count = counts.get(id) || 0;
    if (button.closest('.guide-copy')) {
      const blocks = session?.blocks.filter(block=>block.id===id) || [];
      $('#assigned-times').textContent = count ? 'Assigned in My session: '+blocks.map((b,i)=>
        (count>1 ? 'No. '+(i+1)+' · ' : '')+b.minutes+' min').join(' / ') : '';
    }
    const label = count ? (count > 1 ? count+' in session' : 'In session')+' · Add again' : 'Add to session';
    if (button.textContent !== label) {
      button.textContent = label;
      button.setAttribute('aria-label',label+': '+byId.get(id).title);
      button.toggleAttribute('data-in-session',count > 0);
    }
  }
}
exposeAdd();
document.addEventListener('click',event => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  const a = byId.get(button.dataset.add);
  if (!a) return;
  const compatible = () => ({ version:1, settings:{ ...structuredClone(defaults), players:a.players[0], facilities:[...a.facilities] }, blocks:[], edited:false });
  const current = session || compatible();
  const issues = conflicts(a,current.settings);
  if (issues.length) {
    notice(issues.join(' ')+' Start a new compatible session to add it. This replaces your current saved plan.',[
      { label:'Start new compatible session', run:() => {
        session = add(compatible(),a.id);
        added(a,persist());
      } }, { label:'Keep my current session', run:() => announce('Your current session is unchanged.') }
    ]);
    return;
  }
  if (current.blocks.some(b=>b.id===a.id) && !confirm('This activity is already in your session. Add a deliberate repeat?')) return;
  try { session = add(current,a.id); added(a,persist()); } catch (error) { notice(error.message); }
});
function added(a,stored) {
  track('drill_used',{player_count:String(a.players[0]),source_context:page});
  if (stored) {
    announce('');
    overview.notify(a.title+' added.');
  }
  if (page === 'planner') renderPlan();
}
// Some WebViews rebuild the document on Back. Keep UI state on this history
// entry only. Never load a preset or modify the saved practice on navigation.
document.addEventListener('click', event => {
  const link = event.target.closest('.drill-link, .activity-card a, .preset-card li a');
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const form = document.querySelector('#library-filters');
  const drillReturn = {
    layout: document.body.dataset.layout,
    moreFilters: form?.querySelector('details').open,
    filters: form && Object.fromEntries(new FormData(form)),
    expanded: [...document.querySelectorAll('.preset-card details[open]')].map(details => details.closest('.preset-card').id),
    index: [...document.querySelectorAll('.drill-link, .activity-card a, .preset-card li a')].indexOf(link),
    path: link.pathname, top: link.getBoundingClientRect().top
  };
  history.replaceState({...history.state, drillReturn}, '');
});
function restorePreviewPosition() {
  const state = history.state?.drillReturn;
  if (!state || performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
  for (const id of state.expanded) {
    const details = document.getElementById(id)?.querySelector('details');
    if (details) details.open = true;
  }
  requestAnimationFrame(() => {
    const link = document.querySelectorAll('.drill-link, .activity-card a, .preset-card li a')[state.index];
    if (link?.pathname === state.path) {
      link.focus({preventScroll:true});
      window.scrollBy({top:link.getBoundingClientRect().top-state.top,behavior:'instant'});
    }
  });
}
const params = new URLSearchParams(location.search);
const desiredPlayers = Number(params.get('players'));
const groupEntry = page === 'planner' && [1,2,3,4].includes(desiredPlayers);
if (page === 'practice' || (groupEntry && !location.hash)) {
  const {mountPicker, picker} = await import('./practice-home.mjs?v=ux521');
  if (groupEntry) {
    // The existing Android group chooser opens the planner with ?players=N.
    // Reuse its four preset records and keep the original form and anchors below.
    const curated = [...document.querySelectorAll('[data-preset]')].map(button => ({
      plan:restore(button.dataset.preset),
      objective:button.closest('.preset-card').querySelector('.plan-objective').textContent
    })).filter(entry => entry.plan);
    const intro = $('.practice-intro');
    const existing = $('#practice-picker');
    if (existing) existing.dataset.curated = JSON.stringify(curated);
    else intro.before(document.createRange().createContextualFragment(picker(curated)));
    intro.hidden = true;
    const syncEntry = () => {
      const explicit = !!location.hash;
      $('#practice-picker').hidden = explicit;
      intro.hidden = !explicit;
      $('#ready-made-plans').hidden = !explicit;
    };
    syncEntry();
    window.addEventListener('hashchange',syncEntry);
  }
  const root = $('#practice-picker');
  if (root) mountPicker(root, {
    read:readPractice,
    apply(plan) {
      if (!adoptPractice(plan)) return false;
      if (savedHere) overview.notify('Practice saved. Open My session to edit or start.');
      return true;
    }
  });
}
// Keep a single native form value for deep links, restoration and submission.
for (const group of document.querySelectorAll('.segments')) {
  const field = group.querySelector('select');
  const choices = group.querySelectorAll('button');
  const reflect = () => {
    for (const b of choices) b.setAttribute('aria-pressed', b.dataset.choiceValue === field.value);
  };
  field.form.addEventListener('input',reflect);
  field.form.addEventListener('change',reflect);
  for (const b of choices) b.onclick = () => {
    field.value = b.dataset.choiceValue;
    for (const type of ['input','change']) field.dispatchEvent(new Event(type,{bubbles:true}));
  };
  reflect();
}
if (page === 'library') {
  const form = $('#library-filters');
  // Older URLs used Advanced and Mixed for adaptations, not catalogue levels.
  if (['Advanced','Mixed'].includes(params.get('level'))) {
    const level = params.get('level');
    form.elements.level.add(new Option(level+' adaptations (all levels)',level));
  }
  const restored = performance.getEntriesByType('navigation')[0]?.type === 'back_forward' && history.state?.drillReturn;
  for (const [key,value] of Object.entries(restored?.filters || Object.fromEntries(params))) {
    const field = form.elements.namedItem(key);
    if (field && field.name && 'value' in field) field.value = value;
  }
  form.dispatchEvent(new Event('input'));
  const options = form.querySelector('.filter-options');
  const extraCount = () => [...options.querySelectorAll('select')].filter(s=>s.value).length;
  options.open = restored?.moreFilters ?? (extraCount() > 0);
  const grid = $('#results');
  const mode = $('#view-switch');
  const compact = matchMedia('(max-width:760px)');
  let chosen = restored?.layout;
  try { chosen ||= sessionStorage.getItem('cu.drillLayout'); } catch { /* Optional. */ }
  function layout() {
    const list = (chosen || (compact.matches?'list':'grid')) === 'list';
    document.body.dataset.layout = list ? 'list' : 'grid';
    mode.textContent = list ? 'Grid' : 'List';
    mode.setAttribute('aria-label',list ? 'Grid view' : 'List view');
    mode.hidden = false;
  }
  layout();
  compact.addEventListener?.('change',layout);
  mode.onclick = () => {
    chosen = document.body.dataset.layout === 'grid' ? 'list' : 'grid';
    try { sessionStorage.setItem('cu.drillLayout',chosen); } catch { /* Per-page layout. */ }
    layout();
  };

  function filter() {
    options.querySelector('summary span').textContent = extraCount() ? ' ('+extraCount()+')' : '';
    const data = Object.fromEntries(new FormData(form));
    const search = data.search.trim().toLowerCase();
    const filtered = activities.filter(a =>
      (!data.players || a.players.includes(Number(data.players))) &&
      (!data.wall || a.facilities.includes('wall') === (data.wall === 'required')) &&
      (!data.guide || illustrations.has(a.id) === (data.guide === 'animated')) &&
      (!data.equipment || (data.equipment === 'pair' ? a.id === 'parallel-lane-pairs' :
        a.equipment.includes('balls') === (data.equipment === 'balls'))) &&
      (!data.type || a.type === data.type) && (!data.focus || a.focus.includes(data.focus)) &&
      (!data.level || ['Advanced','Mixed'].includes(data.level) || a.level === data.level) &&
      `${a.title} ${a.description} ${a.focus.join(' ')} ${a.facilities.join(' ')}`.toLowerCase().includes(search));
    $('#result-count').textContent = `${filtered.length} ${filtered.length===1?'drill':filtered.length?'drills':'activities'}${['Advanced','Mixed'].includes(data.level) ? ' · use the listed level adaptations' : ''}`;
    // Keep the original SVG nodes, detaching non-matches so preview observers stop.
    grid.replaceChildren(...filtered.map(a=>cards.get(a.id)));
    if (!filtered.length) grid.innerHTML = '<div class="empty"><h2>No activities match yet.</h2><p>Try fewer filters or clear them to explore all '+activities.length+' activities.</p></div>';
    exposeAdd(); mountAds();
  }
  const cards = new Map([...grid.querySelectorAll('.activity-card')].map(card=>[card.querySelector('[data-add]').dataset.add,card]));
  form.addEventListener('input',filter);
  form.onsubmit = event => event.preventDefault();
  $('#reset-filters').hidden = false;
  $('#reset-filters').onclick = () => {
    form.reset();
    options.open = false;
    form.dispatchEvent(new Event('input'));
    form.elements.search.focus();
  };
  if ([...new FormData(form).values()].some(Boolean)) filter();
}
if (page === 'planner') {
  // Warm the logo (the QR is embedded in the print module) before a synchronous browser print event.
  new Image().src = '/assets/report-logo.webp';
  const form = $('#planner-form'); form.querySelector('button[type=submit]').disabled = false;
  const customEntry = groupEntry && location.hash === '#build-your-own' && params.has('duration');
  function fill(s) {
    for (const key of ['players','goal','level','focus']) form.elements.namedItem(key).value = String(s[key]);
    const count = form.elements.namedItem('activityCount');
    if (count) count.value = String(s.activityCount ?? defaults.activityCount);
    form.elements.duration.value = [30,45,60,90].includes(s.duration) ? String(s.duration) : 'custom';
    form.elements.custom.value = s.duration;
    if (s.players === 1) form.elements.wall.checked = s.facilities.includes('wall');
    form.dispatchEvent(new Event('input'));
  }

  // Hydrate the existing preset tab and saved plan in one render. Otherwise
  // selecting the tab above an already visible fragment moves the form by two cards.
  const [{showProposal}, entry] = await Promise.all([
    import('./practice-home.mjs?v=ux521'),
    customEntry ? import('./recommend.mjs?v=a12') : null
  ]);
  const keepBuilder = location.hash === '#build-your-own' && !history.state?.drillReturn &&
    !history.state?.reviewCustom && scrollY > 0;
  const previousTop = keepBuilder ? form.getBoundingClientRect().top : null;

  // Use the same validated session, form controls and save/print path as a generated plan.
  const presets = $('#ready-made-plans');
  if (presets) {
    const cards = [...presets.querySelectorAll('.preset-card')];
    const formats = [...presets.querySelectorAll('.plan-formats a')];
    let format = desiredPlayers === 4 ? 'doubles' : 'singles';
    function selectFormat(hash, reveal) {
      const current = cards.find(card => '#'+card.id === hash);
      if (current) format = current.id.split('-')[0];
      for (const card of cards) card.hidden = !card.id.startsWith(format+'-');
      for (const link of formats) {
        if (link.hash.startsWith('#'+format)) link.setAttribute('aria-current','true');
        else link.removeAttribute('aria-current');
      }
      const building = ['#build-your-own','#planner-form','#session-area'].includes(hash);
      for (const link of presets.querySelectorAll('.practice-nav a')) {
        if (link.hash === (building ? '#build-your-own' : '#ready-made-plans')) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
      if (current && reveal) {
        current.focus({preventScroll:true});
        current.scrollIntoView({block:'start',behavior:'instant'});
      }
    }
    // A format switch only changes the overview. Normal links and deep
    // links still work without script and never apply a preset.
    for (const link of formats) link.addEventListener('click',event=>{
      if (event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(history.state,'',link.hash);
      selectFormat(link.hash,event.detail===0);
    });
    window.addEventListener('hashchange',()=>selectFormat(location.hash,true));
    selectFormat(location.hash, !history.state?.drillReturn);
    for (const button of presets.querySelectorAll('[data-preset]')) {
      const next = restore(button.dataset.preset);
      if (!next || total(next) !== next.settings.duration) continue;
      button.hidden = false;
      button.addEventListener('click', () => {
        if (!button.getClientRects().length) return;
        // Re-read storage in case another tab saved a session after page load.
        const current = readPractice();
        if (current?.blocked) return announce('Cannot verify your saved session. Check device storage and try again.');
        if (current && !confirm('Use this plan? This replaces your current practice and any saved edits on this device.')) return;
        const latest = readPractice();
        if (latest?.blocked || current?.signature !== latest?.signature) return announce('Session changed. Review again.');
        if (!adoptPractice(structuredClone(next))) return announce('Could not save. Your session and progress are unchanged.');
        fill(session.settings);
        if (savedHere) announce('Practice loaded and saved on this device. Edit the minutes, swap activities or change their order.');
        const area = $('#session-area');
        area.tabIndex = -1;
        area.focus({preventScroll:true});
        area.scrollIntoView({behavior:'instant',block:'start'});
      });
    }
  }
  if (customEntry) {
    fill(entry.preferences(params));
    if ([1,3].includes(desiredPlayers)) {
      const showPresets = () => { presets.hidden = location.hash === '#build-your-own'; };
      showPresets();
      window.addEventListener('hashchange',showPresets);
    }
  } else {
    fill(groupEntry ? {...defaults, players:desiredPlayers} : session?.settings || defaults);
  }

  const review = $('#builder-review');
  const adjust = $('#adjust-plan');
  const submit = form.querySelector('[type=submit]');
  const fields = form.elements;
  let committed = false;

  function proposal() {
    // Wall availability is a solo preference. Keep its checkbox state on group
    // switches, but never let an irrelevant facility affect the generator seed.
    const solo = fields.players.value === '1';
    fields.wall.disabled = !solo;
    fields.wall.closest('label').hidden = !solo;
    const custom = fields.duration.value === 'custom';
    $('#custom-duration-label').hidden = !custom;
    fields.custom.disabled = !custom;
    const settings = {
      players:Number(fields.players.value), duration:Number(custom ? fields.custom.value : fields.duration.value),
      goal:fields.goal.value, level:fields.level.value, focus:fields.focus.value,
      facilities:['court',...(solo && fields.wall.checked?['wall']:[])], equipment:['rackets','balls'],
      activityCount:Number(fields.activityCount.value)
    };
    const pool = compatible(settings);
    const gaps = settings.activityCount-1;
    const feedback = $('#builder-feedback');
    const summary = document.createElement('strong');
    summary.textContent = !custom || fields.custom.validity.valid ?
      `${settings.duration-gaps} min of drills · ${gaps} min to change` : 'Check your practice time';
    const note = document.createElement('p');
    note.textContent = `${pool.length} eligible drills · 1 min between drills. `+
      (settings.focus && !pool.some(a=>a.focus.includes(settings.focus)) ?
        'No exact skill matches. Other skills will be used.' : 'Focus is a preference.');
    feedback.replaceChildren(summary,note);
    adjust.hidden = true;
    try {
      const plan = generate(settings);
      submit.disabled = false;
      return {plan,custom:true};
    } catch (error) {
      submit.disabled = true;
      const warning = document.createElement('p');
      warning.textContent = error.message;
      feedback.append(warning);
      // Ask the generator itself for a feasible change. Do not copy its ranking or minimum rules.
      if (custom && !fields.custom.validity.valid) return;
      for (let count=settings.activityCount; count>=3; count--) {
        if (count > pool.length) continue;
        // Feasibility is monotonic for a fixed count. Find the first working minute.
        const fits = duration => {
          try { generate({...settings,duration,activityCount:count}); return true; }
          catch { return false; }
        };
        if (fits(180)) {
          let minutes = settings.duration, end = 180;
          while (minutes < end) {
            const mid = Math.floor((minutes + end)/2);
            if (fits(mid)) end = mid;
            else minutes = mid+1;
          }
          const alternative = {...settings,duration:minutes,activityCount:count};
          adjust.textContent = `Use ${count} drills · ${minutes} min`;
          adjust.hidden = false;
          adjust.onclick = () => { fill(alternative); submit.focus(); };
          return;
        }
      }
    }
  }

  function update() {
    const draft = proposal();
    history.replaceState({...history.state,builderFields:Object.fromEntries(new FormData(form)),soloWall:fields.wall.checked},'');
    return draft;
  }
  function display(draft, focus) {
    review.hidden = !draft;
    if (!draft) {
      review.replaceChildren();
      if (focus) submit.focus({preventScroll:true});
      return;
    }
    showProposal(review,draft,{
      read:readPractice,
      apply(plan, visitOnly) {
        if (!adoptPractice(plan,visitOnly)) return false;
        track('plan_generated',{tool_id:'practice_planner'});
        if (savedHere) announce(`Plan generated with ${activityLabel(session.blocks.length)}. One-minute transitions are included in your session time.`);
        committed = true;
        return true;
      }
    },focus);
  }

  const stored = history.state?.builderFields;
  if (stored) {
    for (const [name,value] of Object.entries(stored)) {
      const field = fields.namedItem(name);
      if (field && field.type !== 'checkbox') field.value = value;
    }
    fields.wall.checked = history.state.soloWall ?? (stored.players==='1' && stored.wall==='1');
  }
  form.addEventListener('input',update);
  form.dispatchEvent(new Event('input'));
  if (history.state?.reviewCustom) display(proposal(),false);
  form.onsubmit = event => {
    event.preventDefault();
    const draft = update();
    if (!draft) return;
    history.pushState({...history.state,reviewCustom:true},'');
    display(draft,true);
  };
  window.addEventListener('popstate',()=>{
    if (!!history.state?.reviewCustom === !review.hidden) return;
    display(history.state?.reviewCustom ? proposal() : null, true);
    if (committed) {
      committed = false;
      requestAnimationFrame(()=>visit('edit'));
    }
  });
  renderPlan();
  if (session && groupEntry && desiredPlayers !== session.settings.players && !$('#practice-picker')) announce(`Your saved ${session.settings.players}-player session is open. Use the form to create a ${desiredPlayers}-player plan.`);
  if (previousTop !== null && previousTop >= 0 && previousTop < innerHeight) {
    window.scrollBy({top:form.getBoundingClientRect().top-previousTop,behavior:'instant'});
  }
}
function activitySteps(index, near) {
  const last = index === session.blocks.length-1;
  const previous = '<button type="button" class="secondary" data-previous '+(index===0?'disabled':'')+'>'+(near?'Previous activity':'← Previous')+'</button>';
  const next = last ? '<button type="button" class="button" data-exit>Back to plan</button>' :
    '<button type="button" class="button" data-next>'+(near?'Next activity':'Next →')+'</button>';
  return '<div class="activity-steps'+(near?'':' courtside-controls')+'">'+previous+next+
    '<span>'+(last?'Last activity':'Next: 1-minute transition')+'</span></div>';
}
function updateResume() {
  const start = $('[data-start]');
  if (!start) return;
  const item = checkpoint();
  start.textContent = resumeLabel() || 'Start session';
  $('[data-restart-plan]').hidden = !item;
  $('#resume-title').hidden = !item;
  $('#resume-title').textContent = item ? byId.get(session.blocks[item.row].id).title : '';
}
function renderBlock(block,index,active=false) {
  const a = byId.get(block.id);
  const swaps = swapOptions(session,index);
  return `<article class="session-block" data-block="${index}"><div class="block-heading"><div><p class="block-number">${index===0?'INTRODUCTION':index===session.blocks.length-1?'FINISH':'MAIN PRACTICE'} · ${String(index+1).padStart(2,'0')}</p><h3>${escape(a.title)}</h3></div><span class="block-time">${block.minutes} min</span></div><div class="block-overview">${linkedPreview(a)}<div><p>${escape(a.objective)}</p>${active?activitySteps(index,true):''}<p><strong>Rotation:</strong> ${escape(a.rotation)}</p>${session.settings.level==='Advanced'?`<p><strong>Advanced:</strong> ${escape(a.harder)}</p>`:session.settings.level==='Mixed'?`<p><strong>Mixed levels:</strong> ${escape(a.mixed)}</p>`:''}</div></div><details ${active?'open':''}><summary>Instructions, scoring & variations</summary>${instructions(a)}</details>${active?'':`<div class="block-controls"><label>Minutes<input type="number" min="${a.minimum}" max="180" step="1" value="${block.minutes}" data-minutes="${index}" aria-label="Minutes for ${escape(a.title)}"></label><div class="block-order" role="group" aria-label="Reorder ${escape(a.title)}"><button class="secondary" type="button" data-up="${index}" ${index===0?'disabled':''} aria-label="Move ${escape(a.title)} up">↑ Up</button><button class="secondary" type="button" data-down="${index}" ${index===session.blocks.length-1?'disabled':''} aria-label="Move ${escape(a.title)} down">↓ Down</button></div><button class="secondary" type="button" data-swap="${index}" ${swaps.length?'':'disabled'} title="${swaps.length?'Swap for '+escape(swaps[0].title):'No unused compatible activity fits this duration; add from the library or increase this block’s minutes.'}">Swap activity</button><button class="secondary" type="button" data-remove="${index}" aria-label="Remove ${escape(a.title)}">Remove</button></div>${!swaps.length?'<p class="video-note">No unused compatible swap fits this block. Increase its time or explore the library.</p>':''}`}</article>`;
}
function renderPlan() {
  if (session?.blocks.length && browserPlan?.isPublic()) browserPlan.warm(session);
  if (page !== 'planner') return;
  const active = courtsideIndex !== null;
  document.body.classList.toggle('courtside',active);
  $('#session-area').querySelector('.courtside-header')?.remove();
  $('#session-area').querySelector('.courtside-controls')?.remove();
  if (!session?.blocks.length) {
    $('#session-summary').innerHTML = '<h2>A plan that fits your court.</h2><p class="muted">Choose a time and activity count to generate a session, or add activities from the library.</p>';
    $('#session-controls').innerHTML = '<a class="secondary" href="/tennis-drills/">Browse games & drills</a>';
    $('#session-blocks').innerHTML = ''; $('#print-summary').textContent = ''; return;
  }
  const planned = total(session), target = session.settings.duration;
  $('#session-summary').innerHTML = `<h2>Your practice, ready to play.</h2><p class="plan-total ${planned!==target?'over-target':''}">${planned} planned / ${target} target minutes</p><p class="muted">${session.settings.players} player${session.settings.players>1?'s':''} · ${escape(session.settings.level)} · ${escape(session.settings.goal)} · ${activityLabel(session.blocks.length)}${session.edited?' · Edited plan':''}<br>Includes ${Math.max(0,session.blocks.length-1)} one-minute transitions for retrieval, water and role changes. Pause longer if you need to.</p>${planned!==target?'<p class="notice">Your edited plan differs from the target. Adjust block minutes, remove activities or regenerate to match it.</p>':''}`;
  $('#session-controls').innerHTML = '<strong id="resume-title" hidden></strong><button class="button" type="button" data-start>Start session</button><button type="button" class="secondary" data-restart-plan hidden>Start over</button><button class="secondary" type="button" data-print>Print / Save PDF</button><button class="secondary" type="button" data-copy>Copy session summary</button><a class="secondary" href="/tennis-drills/">Add activities</a>';
  updateResume();
  $('#print-summary').textContent = `${session.settings.players} players · ${session.settings.level} · ${activityLabel(session.blocks.length)} · ${planned} planned / ${target} target minutes · Includes one-minute transitions.`;
  if (active) {
    courtsideIndex = Math.max(0,Math.min(courtsideIndex,session.blocks.length-1));
    $('#session-blocks').innerHTML = renderBlock(session.blocks[courtsideIndex],courtsideIndex,true);
    $('#session-area').insertAdjacentHTML('afterbegin',`<div class="courtside-header"><p class="eyebrow" id="court-position">Activity ${courtsideIndex+1} of ${session.blocks.length}</p><button class="secondary" data-exit type="button">Back to plan</button></div>`);
    $('#session-blocks').insertAdjacentHTML('afterend',activitySteps(courtsideIndex,false));
    window.scrollTo({top:0,behavior:'instant'});
  } else $('#session-blocks').innerHTML = session.blocks.map((b,i)=>renderBlock(b,i)+(i<session.blocks.length-1?'<p class="transition">↳ 1 minute · Retrieve, pause and change roles</p>':'')).join('');
  mountAds();
}
function focusControl(attribute,index) {
  const node = $(`[${attribute}="${index}"]`);
  if (node && !node.disabled) node.focus();
  else ($(`[data-minutes="${index}"]`) || $('[data-start]') || $('#planner-form button[type=submit]'))?.focus();
}
// Both editors change one block by position, never the catalogue suggestion.
function setMinutes(index,minutes) {
  const block = session?.blocks[index];
  if (!block || !Number.isInteger(minutes) || minutes < byId.get(block.id).minimum || minutes > 180) return false;
  if (block.minutes === minutes) return true;
  block.minutes = minutes;
  session.edited = true;
  forgetRemovals();
  renderPlan();
  overview.refreshTotals();
  saveSession();
  return true;
}
document.addEventListener('change',event => {
  const node = event.target.closest('[data-minutes]'); if (!node || !session) return;
  const index = Number(node.dataset.minutes), minutes = Number(node.value), minimum = byId.get(session.blocks[index].id).minimum;
  if (!setMinutes(index,minutes)) { node.value = session.blocks[index].minutes; notice(`Choose a whole duration from ${minimum} to 180 minutes for this activity.`); return; }
  focusControl('data-minutes',index);
});
document.addEventListener('click',async event => {
  if (page !== 'planner') return;
  const button = event.target.closest('button'); if (!button) return;
  if (!session?.blocks.length) return;
  if (button.hasAttribute('data-start')) return showActivity(checkpoint()?.row ?? 0);
  if (button.hasAttribute('data-restart-plan')) return showActivity(0);
  if (button.hasAttribute('data-exit')) {
    courtsideIndex = null;
    setActiveEntry(null);
    renderPlan();
    $('[data-start]').focus({preventScroll:true});
    $('#session-area').scrollIntoView({block:'start',behavior:'instant'});
    return;
  }
  if (courtsideIndex !== null && button.closest('.activity-steps')) {
    return showActivity(courtsideIndex + (button.hasAttribute('data-next') ? 1 : -1));
  }
  if (button.hasAttribute('data-print')) {
    await exportPractice(button); return;
  }
  if (button.hasAttribute('data-copy')) {
    try { await navigator.clipboard.writeText(summary(session)); announce('Session summary copied.'); }
    catch {
      const node = $('#planner-notice'); node.classList.add('copy-fallback'); node.innerHTML = '<p>Clipboard access is unavailable. Select and copy this summary:</p><textarea readonly aria-label="Session summary to copy"></textarea><p>Use Ctrl+C on Windows or Copy from your device’s selection menu.</p>';
      const textarea = node.querySelector('textarea'); textarea.value = summary(session); textarea.focus(); textarea.select();
    } return;
  }
  let index, focusAttribute;
  if (button.hasAttribute('data-remove')) {
    index=Number(button.dataset.remove);
    remove(index);
    if (session.blocks.length) focusControl('data-remove',Math.min(index,session.blocks.length-1));
    else overview.focusUndo();
    return;
  }
  if (button.hasAttribute('data-up') || button.hasAttribute('data-down')) {
    const up = button.hasAttribute('data-up');
    const from = Number(up ? button.dataset.up : button.dataset.down);
    const to = from + (up ? -1 : 1);
    move(from,to);
    focusControl(up ? 'data-up' : 'data-down',to);
    return;
  }
  if (button.hasAttribute('data-swap')) { index=Number(button.dataset.swap); const options = swapOptions(session,index); if (!options.length) return; session.blocks[index].id = options[0].id; announce(`Swapped to ${options[0].title}. Duration preserved.`); focusAttribute='data-swap'; }
  else return;
  session.edited = true; renderPlan(); persist(); focusControl(focusAttribute,Math.min(index,session.blocks.length-1));
});
window.addEventListener('beforeprint',() => {
  if(page!=='planner' && !overviewPrinting)return;
  if(session?.blocks.length)track('print_requested',{document_type:'practice_plan'});
  previousCourtside = courtsideIndex;
  if (courtsideIndex !== null) { courtsideIndex = null; renderPlan(); }
  printDetails = [...document.querySelectorAll('#session-blocks details')].map(node => [node,node.open]);
  printDetails.forEach(([node])=> { node.open = true; });
  document.getElementById('print-report')?.remove();
  if (session?.blocks.length) {
    const report = browserPlan?.isPublic() && browserPlan.browserReport(session);
    document.body.insertAdjacentHTML('beforeend', report || printReport(session));
  }
});
window.addEventListener('afterprint',() => {
  overviewPrinting = false;
  document.getElementById('print-report')?.remove();
  printDetails.forEach(([node,wasOpen])=> { node.open = wasOpen; });
  if (previousCourtside !== null) { courtsideIndex = previousCourtside; previousCourtside = null; renderPlan(); focusActivity(); }
});
window.addEventListener('storage',event => {
  if (event.key !== null && event.key !== SESSION_KEY) return;
  previousCourtside = null;
  readPractice();
  announce('Storage changed in another tab. Review your session before replacing it.');
});
// Reviewed local videos only; native controls, no autoplay, no remote embeds.
hydrateVideos();
if (loaded.invalid) announce('The saved session was invalid or from an unsupported version. Start a new plan; the website remains usable.');
if (loaded.unavailable) announce('Local storage is unavailable. You can use the planner for this visit; copy or print before leaving.');
mountAds();

// Restore before resolving the guide link. No activity number travels in a URL.
if (page === 'planner' && history.state?.activeCourt) {
  const item = checkpoint();
  if (item?.id === history.state.activeCourt) {
    courtsideIndex = item.row;
    renderPlan();
    focusActivity();
  } else setActiveEntry(null);
}
restorePreviewPosition();
if (page === 'planner' && location.hash === '#courtside' && session?.blocks.length) {
  history.replaceState(history.state,'','#session-area');
  showActivity(checkpoint()?.pending ? checkpoint().row : 0);
}
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  readPractice();
  if (page === 'planner') {
    if (courtsideIndex !== null && checkpoint()?.id !== history.state?.activeCourt) {
      courtsideIndex = null;
      setActiveEntry(null);
      renderPlan();
    }
    updateResume();
  }
});
