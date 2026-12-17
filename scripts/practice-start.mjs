import {arrangePractice} from '../practice/practice-home.mjs';

// Emitted before the Practice stylesheets. A parser-time decision is required:
// the page may paint before any deferred module or WebView callback runs.
function present(kind) {
  const params = new URLSearchParams(location.search);
  const root = document.documentElement;
  if (params.get('cu-app') === '1') {
    root.dataset.cuApp = '1';
    root.dataset.cuTheme = params.get('cu-theme') === 'light' ? 'light' : 'dark';
  }
  if (kind === 'practice' && (history.state?.picker || ['players','duration','focus','level'].some(k=>params.has(k)))) {
    root.dataset.pickPending = 'home';
  }
  if (kind === 'planner' && /^[1-4]$/.test(params.get('players')) && !location.hash) {
    root.dataset.pickPending = 'group';
  }
}

// Restore only the visible choices. Never deserialize markup, generate a plan,
// read local storage or install actions here. The real picker owns those steps.
function presentChoices(arrange) {
  const root = document.documentElement;
  const home = document.getElementById('pick-form');
  if (home && root.dataset.cuApp) arrange(home);
  if (!root.dataset.pickPending) {
    if (!home?.classList.contains('shared-practice')) return;
    // Controls are live during a slow module fetch. Preserve the user's actual
    // selections and withdraw stale suggestions until the engine catches up.
    home.onchange = event => {
      home.dataset.changed = 'true';
      const fields = home.elements;
      const solo = fields.players.value === '1';
      if (event.target === fields.level) home.dataset.levelChosen = 'true';
      if (!home.dataset.levelChosen) fields.level.value = solo ? 'Beginner' : 'Intermediate';
      fields.wall.parentElement.hidden = !solo;
      const args = new URLSearchParams(new FormData(home));
      if (!solo) args.delete('wall');
      home.querySelector('[data-custom]').href = '/practice-planner/?'+args+'#build-your-own';
      home.querySelector('[role=status]').textContent = 'Preparing your suggestion…';
      home.querySelector('[data-match]').hidden = true;
      home.querySelector('.pick-shortcuts').hidden = fields.players.value !== '2';
    };
    return;
  }
  const state = history.state;
  const params = new URLSearchParams(state?.picker?.params || location.search);
  if (root.dataset.pickPending === 'group') {
    const template = document.getElementById('group-picker');
    template.replaceWith(template.content);
  }
  const form = document.getElementById('pick-form');
  const players = params.get('players');
  if (!form) return;
  const fields = form.elements;
  for (const key of ['players','duration','level']) {
    const control = fields.namedItem(key);
    const value = params.get(key);
    const choices = control.options || control;
    if ([...choices].some(input=>input.value===value)) control.value = value;
  }
  if (players === '1' && !params.has('level')) fields.level.value = 'Beginner';
  const focus = params.get('focus');
  if (focus) {
    if (state?.picker && ![...fields.focus.options].some(o=>o.value===focus)) fields.focus.add(new Option(focus,focus));
    if ([...fields.focus.options].some(o=>o.value===focus)) fields.focus.value = focus;
  }
  fields.wall.parentElement.hidden = players!=='1';
  fields.wall.checked = params.get('wall')==='1';
  const card = form.querySelector('[role=status]');
  const label = document.createElement('h2');
  label.textContent = `${fields.players.value==='1'?'Solo':fields.players.value+' players'} · ${fields.duration.value} min`;
  const detail = document.createElement('p');
  detail.textContent = [fields.level.value,fields.focus.value].filter(Boolean).join(' · ');
  card.replaceChildren(label,detail);
  if (Number.isFinite(state?.pickerHeight)) card.style.minHeight = state.pickerHeight+'px';
  const match = form.querySelector('[data-match] span');
  match.textContent = 'Browse matching drills';
  form.inert = true;
  form.setAttribute('aria-busy','true');
  form.dataset.presented = '';
  // The parser hasn't reached the sections below the form yet. Reserve
  // enough scroll range for this entry before the first frame is painted.
  if (Number.isFinite(state?.pickerScroll) && performance.getEntriesByType('navigation')[0]?.type==='back_forward') {
    root.style.setProperty('--pick-range', (innerHeight+state.pickerScroll)+'px');
    scrollTo({top:state.pickerScroll,behavior:'instant'});
  }
}

// These snippets must be available before the document's first deferred script.
// Only build-time page types enter the script source.
export function practiceHead(kind) {
  return `<script>(${present})('${kind}')</script>
<style media="screen">
html[data-cu-app="1"] :is(.site-header,.breadcrumbs,.app-invite,.match-invite,.footer-columns) {display:none!important}
html[data-cu-app="1"] {background:#05111b}
html[data-cu-app="1"][data-cu-theme="light"] {background:#fafbfd}
</style>`;
}
export const initialChoices = `<script>(${presentChoices})(${arrangePractice})</script>`;

// Seed the controls only. Never duplicate filtering or session generation.
// A drill return can include edits to the filters that aren't in the URL.
function presentFields() {
  const library = document.getElementById('library-filters');
  const form = library || document.getElementById('planner-form');
  const query = new URLSearchParams(location.search);
  const back = performance.getEntriesByType('navigation')[0]?.type==='back_forward';
  const restored = library && back && history.state?.drillReturn;
  const values = restored?.filters || (!library && history.state?.builderFields) || Object.fromEntries(query);
  if (library) {
    if (matchMedia('(max-width:760px)').matches) document.body.dataset.layout = 'list';
    try {
      const mode = restored?.layout || sessionStorage.getItem('cu.drillLayout');
      if (['list','grid'].includes(mode)) document.body.dataset.layout = mode;
    } catch { /* Default responsive layout. */ }
  }
  if (!library && !history.state?.builderFields && !(location.hash==='#build-your-own' && values.players && values.duration)) return;
  if (library && !['players','focus','type','level','search','wall','guide','equipment'].some(k=>values[k])) return;
  for (const control of form.elements) {
    const value = values[control.name];
    if (!value) continue;
    if (control.type==='checkbox') control.checked = value==='1';
    else if (control.type==='search' || (control.options && [...control.options].some(o=>o.value===value))) control.value = value;
  }
  if (!library && form.elements.players.value==='1') {
    form.elements.wall.disabled = false;
    form.elements.wall.closest('label').hidden = false;
  }
  if (library) {
    form.querySelector('details').open = restored?.moreFilters ?? !!(values.guide || values.equipment || values.type || values.wall);
  }
  for (const button of form.querySelectorAll('[data-choice-value]')) {
    button.setAttribute('aria-pressed',button.dataset.choiceValue === button.parentElement.querySelector('select').value);
  }
  form.inert = true;
  form.dataset.pendingFields = '';
}

export const initialFields = `<script>(${presentFields})()</script>`;
