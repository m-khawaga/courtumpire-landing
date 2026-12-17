import { byId, activities } from './catalogue.mjs?v=a12';
import { levels, total } from './core.mjs?v=a12';
import { court, escape } from './render.mjs?v=b11';
import { preview } from './illustrations.mjs?v=b11';
import { counts, preferences, recommend, discovery } from './recommend.mjs?v=a12';

const icon = path => `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const arrow = icon('M4 12h16m-7-7 7 7-7 7');
const group = n => `${n} player${n === 1 ? '' : 's'}`;
const image = a => `<div class="pick-art" aria-hidden="true">${preview(a.id,true) || court(a,true)}</div>`;
const options = (choices,selected) => choices.map(c => `<option${c===selected?' selected':''}>${escape(c)}</option>`).join('');
const choices = (name, values, active) => values.map(n =>
  `<label><input type="radio" name="${name}" value="${n}" ${active===n?'checked':''}><span>${
    name === 'players' ? `<b>${n}</b>${n===1?'Solo':'players'}` : `${n} min`}</span></label>`).join('');

function feature({plan, objective}) {
  const {players, level} = plan.settings;
  const title = objective ? (players===2?'Singles':'Doubles') : players===1?'Solo practice':`Practice for ${players}`;
  const drills = plan.blocks.map(b=>byId.get(b.id));
  const featured = drills.find(a=>a.focus.includes(plan.settings.focus)) || drills[0];
  const example = objective ? byId.get(players===2?'crosscourt-rally':'doubles-serve-return') : featured;
  return `<div><strong>${objective?'Quick Practice':'Recommended'}</strong>
    <h2>${title} · ${total(plan)} min</h2>${plan.blocks.length} drills · ${escape(level)}
    <p>${escape(objective || featured.title+' · '+featured.objective)}</p></div>${image(example)}`;
}

// Pre-render the first suggestion from the same curated sessions as the planner.
function picker(curated) {
  const initial = preferences(new URLSearchParams());
  const {skills, matches, filters} = discovery(initial);
  return `<div id="practice-picker" data-curated="${curated ? escape(JSON.stringify(curated)) : ""}">
    <form id="pick-form" autocomplete="off">
      <div>
        <h1 id="pick-group">Who’s on court?</h1>
        <div class="pick-choices" role="radiogroup" aria-labelledby="pick-group">${choices('players',[1,2,3,4],initial.players)}</div>
        <h2 id="pick-time">How much time do you have?</h2>
        <div class="pick-choices" role="radiogroup" aria-labelledby="pick-time">${choices('duration',[...counts.keys()],initial.duration)}</div>
        <div class="pick-fields">
          <label>Focus<select name="focus"><option value="">Any skill</option>${options(skills)}</select></label>
          <label>Practice level<select name="level" aria-describedby="pick-note">${options(levels,initial.level)}</select></label>
        </div>
        <label hidden class="pick-wall"><input name="wall" type="checkbox" value="1"> I have a permitted practice wall</label>
      </div>
      <div>
        <section class="pick-card"><div role="status">${curated ? feature(recommend(initial,curated)) : ''}</div>
          <button type="submit" disabled>Review practice ${arrow}</button></section>
        <div class="pick-links">
          <a data-match href="/tennis-drills/?${escape(filters.toString())}">${icon('M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0')}<span>Browse ${matches.length} matching drills</span>${arrow}</a>
          <a href="/tennis-drills/">${icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z')}Browse all ${activities.length} drills${arrow}</a>
          <a data-custom href="/practice-planner/#build-your-own">${icon('M3 5h18M3 12h18M3 19h18M9 3v4M16 10v4M7 17v4')}Build a custom practice${arrow}</a>
        </div>
        <p id="pick-note"></p>
      </div>
    </form>
    <section id="pick-review" hidden></section>
  </div>`;
}

function describe(plan) {
  const {players,level,focus} = plan.settings;
  return `${group(players)} · ${total(plan)} min · ${level} · ${focus || 'Any skill'} · ${plan.blocks.length} drills`;
}

// Both the picker and custom builder compare storage again at the moment of use.
export function showProposal(review, draft, {read, apply}, focus, confirm = false) {
  const {plan,objective} = draft;
  const gaps = plan.blocks.length-1;
  const saved = read();
  const replacing = confirm && saved;
  review.innerHTML = `<strong>${draft.custom?'Custom practice':objective?'Quick Practice':'Recommended'}</strong>
    <h2 tabindex="-1">${replacing?'Replace your session?':group(plan.settings.players)+' · '+total(plan)+' min'}</h2>
    ${replacing ? `<p>Current session<br><b>${escape(saved.label)}</b></p><p>Proposed practice<br><b>${escape(describe(plan))}</b></p>` :
      `<p>${escape(plan.settings.level)} · ${escape(plan.settings.focus || 'Any skill')} · ${plan.blocks.length} drills</p>`}
    <div class="pick-total">${total(plan)-gaps} min drills + ${gaps} min transitions · ${total(plan)} min</div>
    <ol>${plan.blocks.map(({id,minutes},i)=>{
      const a = byId.get(id);
      return `<li>${i+1}${image(a)}<a href="/tennis-drills/${a.slug}/">${escape(a.title)}</a><b>${minutes} min</b></li>`;
    }).join('')}</ol>
    <p>${replacing?'This replaces the current order and all saved edits on this device.':saved?'Your current session stays saved until you confirm.':'Allow one minute between drills.'}</p>
    <div class="pick-actions"><button type="button">Cancel</button><button type="button" data-use>${replacing?'Replace session':'Use this plan'}</button></div>`;
  if (focus) {
    review.querySelector('h2').focus({preventScroll:true});
    (review.closest('#practice-picker') || review).scrollIntoView({block:'start',behavior:'instant'});
  }
  review.querySelector('button').onclick = () => history.back();
  review.querySelector('[data-use]').onclick = () => {
    const current = read();
    if (current && (!replacing || current.signature !== saved.signature)) {
      showProposal(review,draft,{read,apply},true,true);
      return;
    }
    apply(structuredClone(plan));
    history.back();
  };
}

function mountPicker(root, {read, apply}) {
  const form = root.querySelector('form');
  const review = root.querySelector('#pick-review');
  const fields = form.elements;
  const button = form.querySelector('button');
  // Move the existing destination, so tab order follows the visible order.
  // Leave the embedded chooser and the no-script fallback in their original order.
  if (document.body.dataset.page === 'practice' && !document.documentElement.dataset.cuApp) {
    const actions = document.createElement('div');
    actions.className = 'pick-actions';
    button.before(actions);
    actions.append(button,form.querySelector('[data-custom]'));
  }
  const curated = JSON.parse(root.dataset.curated);
  const query = new URLSearchParams(location.search);
  let draft, explicit, wall, view;

  function update(params) {
    const settings = preferences(params);
    const {skills, matches, filters} = discovery(settings);
    fields.players.value = settings.players;
    fields.duration.value = settings.duration;
    fields.level.value = settings.level;
    fields.wall.checked = wall;
    fields.wall.parentElement.hidden = settings.players !== 1;
    fields.focus.innerHTML = '<option value="">Any skill</option>'+options(skills);
    fields.focus.value = settings.focus;
    const match = form.querySelector('[data-match]');
    match.href = '/tennis-drills/?'+filters;
    match.querySelector('span').textContent = `Browse ${matches.length} matching drill${matches.length===1?'':'s'}`;
    const context = new URLSearchParams(new FormData(form));
    if (settings.players !== 1) context.delete('wall');
    form.querySelector('[data-custom]').href = '/practice-planner/?'+context+'#build-your-own';
    form.querySelector('#pick-note').textContent = (settings.level==='Beginner' ?
      'Beginner practices use beginner drills only.' : 'Practice may include foundational drills. Matches span all difficulties.')+
      ' Focus guides the plan and filters matches.';
    const content = form.querySelector('[role=status]');
    try {
      draft = recommend(settings, curated);
      content.innerHTML = feature(draft);
    } catch (error) {
      draft = null;
      content.textContent = error.message;
    }
    content.style.removeProperty('min-height');
    button.disabled = !draft;
    history.replaceState({...history.state, picker:{params:String(context),explicit,wall}},'');
  }

  function show(next, focus) {
    view = next;
    form.hidden = !!view;
    review.hidden = !view;
    if (!view) {
      review.replaceChildren();
      if (focus) button.focus({preventScroll:true});
      return;
    }
    showProposal(review,draft,{read,apply},focus);
  }

  function restore() {
    const state = history.state?.picker;
    const params = state ? new URLSearchParams(state.params) : query;
    explicit = state?.explicit ?? levels.includes(params.get('level'));
    wall = state?.wall ?? params.get('wall')==='1';
    update(params);
    show(history.state?.reviewPractice && draft ? 'review' : '',false);
  }
  form.onchange = event => {
    if (event.target===fields.level) explicit = true;
    wall = fields.wall.checked;
    const params = new URLSearchParams(new FormData(form));
    if (!explicit) params.delete('level');
    update(params);
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (!draft) return;
    history.pushState({...history.state,reviewPractice:true},'');
    show('review',true);
  };
  window.addEventListener('popstate', () => {
    if (!!history.state?.reviewPractice !== !!view) show(history.state?.reviewPractice?'review':'',true);
  });
  // Back can rebuild the document and restore scroll before the selected
  // recommendation (or embedded theme) has settled. Keep this entry's offset.
  root.addEventListener('click', event => {
    if (!event.target.closest('a') || event.defaultPrevented || event.button ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    history.replaceState({...history.state, pickerScroll:scrollY, pickerHeight:form.querySelector('[role=status]').offsetHeight},'');
  });
  restore();
  form.inert = false;
  form.removeAttribute('aria-busy');
  delete document.documentElement.dataset.pickPending;
  document.documentElement.style.removeProperty('--pick-range');
  const offset = history.state?.pickerScroll;
  if (Number.isFinite(offset) && performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    const align = () => requestAnimationFrame(()=>scrollTo({top:offset,behavior:'instant'}));
    align();
    if (document.readyState !== 'complete') window.addEventListener('pageshow',align,{once:true});
  }
}
export { picker, mountPicker, describe };
