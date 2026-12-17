import { byId } from './catalogue.mjs?v=a12';
import { total } from './core.mjs?v=a12';
import { court, escape } from './render.mjs?v=b11';
import { preview } from './illustrations.mjs?v=b11';

const paths = {
  clipboard: 'M8 5H5v16h14V5h-3 M9 3h6v4H9z M9 12h6 M9 16h4',
  up: 'm6 15 6-6 6 6', down:'m6 9 6 6 6-6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l4 2',
  play:'M7 4v16l12-8z', file:'M14 3H5v18h14V8l-5-5v5h5 M9 13h6 M9 17h4',
  more:'M12 5h.1 M12 12h.1 M12 19h.1',
  grip:'M9 6h.1 M15 6h.1 M9 12h.1 M15 12h.1 M9 18h.1 M15 18h.1',
  minus:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M8 12h8',
  undo:'M9 5 4 10l5 5 M4 10h10a5 5 0 0 1 0 10h-4'
};
const icon = name => `<svg width="22" height="22" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${['grip','more'].includes(name)?3.6:1.9}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const count = (n, label) => n+' '+label+(n===1?'':'s');

// The planner owns the session. This view keeps only transient UI state.
export function mountOverview({ read, sessionStatus, resumeLabel, visit, print, remove, undo, move, clear, setMinutes }) {
  const dock = document.createElement('div');
  dock.id = 'session-dock';
  dock.hidden = true;
  dock.innerHTML = `<button type="button" aria-controls="session-sheet" aria-haspopup="dialog" aria-expanded="false">
    ${icon('clipboard')}<span>My session<small></small></span>${icon('up')}</button>`;
  const sheet = document.createElement('dialog');
  sheet.id = 'session-sheet';
  sheet.setAttribute('aria-labelledby','session-title');
  sheet.innerHTML = `<header>
    <button type="button" data-more aria-expanded="false" aria-label="More session options" aria-controls="session-menu">${icon('more')}</button>
    <div class="session-menu" id="session-menu" hidden><button type="button" data-clear>Clear session</button></div>
    <button type="button" id="session-title" aria-label="Collapse My session" autofocus>My session ${icon('down')}</button>
    <div class="session-meta"></div></header>
    <div class="session-time">${icon('clock')}<span></span></div>
    <ol aria-label="Session activities" tabindex="0"></ol>
    <div class="session-status" role="status"></div>
    <dialog class="session-confirm" aria-labelledby="clear-label" aria-describedby="clear-description">
      <h2 id="clear-label">Clear this session?</h2><p id="clear-description"></p>
      <div class="session-actions"><button type="button" data-cancel autofocus>Cancel</button>
      <button type="button" data-confirm>Clear session</button></div>
    </dialog>
    <footer><button type="button" class="session-pdf">${icon('file')}Export PDF</button>
    <div class="session-actions"><button type="button" data-visit="edit">Edit session</button>
    <button type="button" class="primary" data-visit="start">${icon('play')}Start practice</button></div></footer>`;
  const layer = document.createElement('div');
  layer.id = 'session-viewport';
  layer.hidden = true;
  layer.append(sheet);
  document.body.append(dock, layer);
  const bar = dock.querySelector('button'), list = sheet.querySelector('ol');
  const find = selector => sheet.querySelector(selector);
  const status = find('.session-status');
  const menu = find('.session-menu');
  const more = find('[data-more]');
  const confirm = find('.session-confirm');
  const feedback = document.createElement('div');
  feedback.className = 'session-feedback';
  feedback.setAttribute('role','status');
  feedback.hidden = true;
  feedback.innerHTML = `<span></span><button type="button">${icon('undo')}Undo</button>`;
  const undoButton = feedback.querySelector('button');
  let toastTimer;
  function showMessage(message, canUndo) {
    clearTimeout(toastTimer);
    feedback.hidden = !message;
    feedback.firstElementChild.textContent = message || '';
    undoButton.hidden = !canUndo;
    dock.hidden = !read()?.blocks.length && !message;
    if (message && !canUndo) toastTimer = setTimeout(()=>showMessage(null), 3000);
  }
  function notify(message) {
    showMessage(message, false);
  }
  function offerUndo(title) {
    showMessage(title ? title+' removed.' : null, !!title);
    if (!title && sheet.open && !read()?.blocks.length) {
      status.textContent = 'Your session is empty.';
      find('#session-title').focus();
    }
  }
  function focusRow(index,control='grip') {
    const row = list.children[index];
    if (!row) return;
    row.querySelector('[data-'+control+']').focus({preventScroll:true});
    row.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  undoButton.onclick = () => {
    const restored = undo();
    if (restored == null) return;
    if (sheet.open) focusRow(restored);
    else bar.focus({preventScroll:true});
    if (feedback.hidden) notify('Drill restored.');
  };
  function hideMenu() {
    menu.hidden = true;
    more.setAttribute('aria-expanded','false');
  }
  more.onclick = () => {
    if (!menu.hidden) return hideMenu();
    menu.hidden = false;
    more.setAttribute('aria-expanded','true');
    menu.firstElementChild.focus();
  };
  sheet.addEventListener('click',e=>{
    if (!more.contains(e.target) && !menu.contains(e.target)) hideMenu();
  });
  find('[data-clear]').onclick = () => {
    hideMenu();
    confirm.querySelector('p').textContent = read().blocks.length === 1 ? 'This will remove the only drill in your current practice.' :
      'This will remove all '+count(read().blocks.length,'drill')+' from your current practice.';
    confirm.showModal();
    confirm.querySelector('[data-cancel]').focus();
  };
  find('[data-cancel]').onclick = () => confirm.close();
  find('[data-confirm]').onclick = () => {
    confirm.close();
    close(clear);
  };
  confirm.onclose = () => { if (sheet.open) more.focus(); };
  sheet.addEventListener('keydown',e=>{
    if (e.key !== 'Escape' || confirm.open) return;
    if (editor.parentElement) {
      e.preventDefault();
      finishMinutes(true);
    } else if (!menu.hidden) {
      e.preventDefault();
      hideMenu();
      more.focus();
    } else if (list.querySelector('[aria-expanded=true]')) {
      e.preventDefault();
      const grip = list.querySelector('[aria-expanded=true]');
      grip.click();
      grip.focus();
    }
  });

  // Temporarily cover just this row. Its original content keeps the row
  // height, and its drag and remove controls are unavailable while editing.
  const editor = document.createElement('div');
  editor.className = 'minute-editor';
  editor.setAttribute('role','group');
  editor.innerHTML = `<span class="minute-label"></span>
    <div class="minute-stepper">
      <button type="button" data-step="-1" aria-label="Subtract one minute">−</button>
      <input type="number" required step="1" max="180" inputmode="numeric" enterkeyhint="done">
      <button type="button" data-step="1" aria-label="Add one minute">+</button>
    </div>
    <button type="button" data-done>Done</button>`;
  const field = editor.querySelector('input');
  const label = editor.querySelector('.minute-label');
  const [less,moreTime] = editor.querySelectorAll('[data-step]');
  function updateEditor() {
    const row = editor.parentElement;
    const valid = field.validity.valid && field.value !== '';
    const minutes = field.valueAsNumber;
    field.setAttribute('aria-invalid',String(!valid));
    label.textContent = valid ? row.querySelector('.session-name').textContent : 'Use '+field.min+'–180 whole minutes';
    less.disabled = !valid || minutes <= Number(field.min);
    moreTime.disabled = !valid || minutes >= 180;
    // Preview typed values without saving partial numbers while entering digits.
    refreshTotals(valid ? minutes-read().blocks[+row.dataset.row].minutes : 0);
  }
  function commitMinutes() {
    const row = editor.parentElement;
    if (!row) return;
    const index = +row.dataset.row;
    if (!setMinutes(index,field.valueAsNumber)) return;
    const button = row.querySelector('.session-duration');
    button.textContent = read().blocks[index].minutes+' min';
    button.setAttribute('aria-label',button.textContent+' · '+editor.getAttribute('aria-label'));
    status.textContent = button.textContent+' assigned. '+total(read())+' min total.';
  }
  // Removing a focused number input can fire change synchronously. A
  // cancelled edit must never overwrite a restored or newly reordered row.
  function detachEditor() {
    field.onchange = null;
    editor.remove();
  }
  function finishMinutes(focus = false) {
    const row = editor.parentElement;
    if (!row) return;
    detachEditor();
    row.classList.remove('editing-time');
    refreshTotals();
    if (focus) row.querySelector('.session-duration').focus({preventScroll:true});
  }
  function editMinutes(row,index) {
    finishMinutes();
    const block = read().blocks[index], activity = byId.get(block.id);
    const name = 'Edit minutes for '+activity.title+', position '+(index+1);
    editor.setAttribute('aria-label',name);
    field.setAttribute('aria-label',name);
    field.onchange = commitMinutes;
    field.min = activity.minimum;
    field.value = block.minutes;
    row.classList.add('editing-time');
    row.append(editor);
    updateEditor();
    row.scrollIntoView({block:'nearest',behavior:'instant'});
    field.focus({preventScroll:true});
  }
  field.oninput = updateEditor;
  field.onfocus = () => field.select();
  editor.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-step')) {
      field.value = field.valueAsNumber + Number(button.dataset.step);
      commitMinutes();
      updateEditor();
    } else if (field.reportValidity()) {
      commitMinutes();
      finishMinutes(true);
    }
  };
  field.onkeydown = event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      editor.querySelector('[data-done]').click();
    }
  };
  sheet.addEventListener('focusin',event=>{
    if (!editor.contains(event.target)) finishMinutes();
  });

  // Tap the handle for the button alternative. Only a deliberate drag on
  // the handle captures a pointer. All other row surfaces scroll normally.
  function reorder(from,to) {
    if (from===to || !list.children[to]) return;
    move(from,to);
    focusRow(to);
    status.textContent = byId.get(read().blocks[to].id).title+' moved to position '+(to+1)+'.';
  }
  list.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button || !button.closest('li') || editor.contains(button)) return;
    const row = button.closest('li'), i = +row.dataset.row;
    if (button.classList.contains('session-duration')) {
      editMinutes(row,i);
    } else if (button.hasAttribute('data-grip')) {
      const expand = button.getAttribute('aria-expanded') !== 'true';
      for (const handle of list.querySelectorAll('[data-grip]')) {
        const active = handle === button && expand;
        handle.setAttribute('aria-expanded',String(active));
        handle.parentNode.querySelector('.move-options').hidden = !active;
      }
      if (expand) row.scrollIntoView({block:'nearest',behavior:'instant'});
    } else if (button.hasAttribute('data-shift')) {
      reorder(i,i+Number(button.dataset.shift));
    } else if (button.hasAttribute('data-drop')) {
      remove(i);
      if (list.children.length) focusRow(Math.min(i,list.children.length-1),'drop');
      else undoButton.focus();
    }
  });
  list.addEventListener('keydown',event=>{
    if (editor.contains(event.target)) return;
    if (event.altKey && ['ArrowDown','ArrowUp'].includes(event.key)) {
      const row = event.target.closest('li');
      if (!row) return;
      event.preventDefault();
      const i = +row.dataset.row;
      reorder(i,i+(event.key==='ArrowDown'?1:-1));
    }
  });
  let drag;
  function cancelDrag() {
    if (!drag) return;
    cancelAnimationFrame(drag.frame);
    drag.source.classList.remove('dragging');
    drag.target?.classList.remove('drop-before','drop-after');
    drag = null;
  }
  function markTarget() {
    const rows = [...list.children];
    let row = rows.find(n=>n.getBoundingClientRect().bottom > drag.y) || rows.at(-1);
    drag.target?.classList.remove('drop-before','drop-after');
    drag.target = row;
    if (row!==drag.source) row.classList.add(+row.dataset.row < +drag.source.dataset.row?'drop-before':'drop-after');
  }
  function edgeScroll() {
    const box = list.getBoundingClientRect();
    const delta = drag.y < box.top+26 ? -6 : drag.y > box.bottom-26 ? 6 : 0;
    if (delta) { list.scrollTop += delta; markTarget(); }
    drag.frame = requestAnimationFrame(edgeScroll);
  }
  list.addEventListener('pointerdown',e=>{
    const grip = e.target.closest('[data-grip]');
    if (!grip || e.button!==0 || !e.isPrimary || confirm.open) return;
    drag = {source:grip.closest('li'),pointer:e.pointerId,start:e.clientY};
    grip.setPointerCapture(e.pointerId);
  });
  list.addEventListener('pointermove',e=>{
    if (drag?.pointer !== e.pointerId) return;
    if (!drag.frame) {
      if (Math.abs(e.clientY-drag.start)<8) return;
      drag.source.classList.add('dragging');
      drag.frame = requestAnimationFrame(edgeScroll);
    }
    drag.y = e.clientY;
    markTarget();
  });
  list.addEventListener('pointerup',e=>{
    if (drag?.pointer !== e.pointerId) return;
    const {source,target} = drag;
    cancelDrag();
    if (target && source!==target) reorder(+source.dataset.row,+target.dataset.row);
  });
  list.addEventListener('lostpointercapture',cancelDrag);
  list.addEventListener('pointercancel',cancelDrag);

  let afterClose, opener;
  function refreshTotals(delta = 0, preparing = false) {
    const s = read(), n = s?.blocks.length || 0;
    const planned = n ? total(s)+delta : 0;
    const summary = n ? count(n,'drill') + ' · ' + planned + ' min' : '';
    const status = n && document.body.dataset.page === 'practice' && document.documentElement.dataset.cuApp
      ? sessionStatus()+' · ' : '';
    bar.querySelector('small').textContent = status+summary;
    if (!sheet.open && !preparing) return;
    find('[data-visit=start]').textContent = resumeLabel() || 'Start practice';
    find('.session-meta').textContent = n ? status+count(s.settings.players,'player')+' · '+summary : 'No drills yet';
    find('footer').hidden = find('.session-time').hidden = !n;
    const gaps = Math.max(0, n-1);
    find('.session-time span').textContent = n ? (planned-gaps)+' min drills  +  '+gaps+' min transition'+(gaps===1?'':'s') : '';
  }
  function refresh(preparing = false) {
    const s = read(), n = s?.blocks.length || 0;
    detachEditor();
    cancelDrag();
    if (confirm.open) confirm.close();
    hideMenu();
    dock.hidden = !n && feedback.hidden;
    bar.hidden = !n;
    more.hidden = !n;
    status.textContent = n ? '' : 'Your session is empty.';
    document.body.classList.toggle('has-session', !!n);
    refreshTotals(0, preparing);
    if (!sheet.open && !preparing) return;
    const top = list.scrollTop;
    list.innerHTML = (s?.blocks || []).map(({id,minutes},i)=>{
      const a = byId.get(id);
      const name = escape(a.title);
      return `<li data-row="${i}">
        <button type="button" data-grip aria-expanded="false" aria-label="Reorder ${name}, position ${i+1}" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown" title="Drag or tap to reorder">${icon('grip')}</button>
        <span class="session-number">${i+1}</span>
        <span class="session-thumb" aria-hidden="true">${preview(id,true) || court(a,true)}</span>
        <span class="session-name">${escape(a.title)}</span>
        <button type="button" class="session-duration" aria-label="${minutes} min · Edit minutes for ${name}, position ${i+1}">${minutes} min</button>
        <button type="button" data-drop aria-label="Remove ${name}, position ${i+1}">${icon('minus')}</button>
        <div class="move-options" hidden>
          <button type="button" data-shift="-1" ${i?'':'disabled'}>${icon('up')}Move up</button>
          <button type="button" data-shift="1" ${i===n-1?'disabled':''}>${icon('down')}Move down</button>
        </div></li>`;
    }).join('');
    list.scrollTop = top;
  }
  // In a WebView, avoid the top-layer dialog's implicit bottom anchoring.
  // Keep the content and its backdrop in the same visible coordinate space.
  let blocked = [], frame;
  function fit() {
    const view = window.visualViewport;
    const height = view?.height || innerHeight;
    Object.assign(layer.style, {
      top:(view?.offsetTop || 0)+'px', left:(view?.offsetLeft || 0)+'px',
      width:(view?.width || innerWidth)+'px', height:height+'px'
    });
    layer.classList.toggle('compact',height < 440);
    layer.classList.toggle('short',height < 320);
    if (editor.isConnected) {
      const row = editor.getBoundingClientRect(), box = list.getBoundingClientRect();
      list.scrollTop += Math.max(0,row.bottom-box.bottom) + Math.min(0,row.top-box.top);
    }
    const bounds = sheet.getBoundingClientRect(), viewport = layer.getBoundingClientRect();
    if (!bounds.width || Math.min(bounds.bottom,viewport.bottom)-Math.max(bounds.top,viewport.top) < 60) {
      // Fail closed rather than trapping the user behind an unreachable scrim.
      close();
    }
  }
  function resize() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  }
  function showLayer() {
    layer.classList.add('web-layer');
    document.documentElement.classList.add('session-locked');
    layer.hidden = false;
    sheet.setAttribute('aria-modal','true');
    sheet.open = true;
    blocked = [...document.body.children].filter(el=>el!==layer && !el.inert && !el.matches('script,link,style'));
    blocked.forEach(el=>{ el.inert = true; });
    window.addEventListener('resize',resize);
    window.visualViewport?.addEventListener('resize',resize);
    window.visualViewport?.addEventListener('scroll',resize);
    fit();
    find('#session-title').focus({preventScroll:true});
  }
  function hideLayer() {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize',resize);
    window.visualViewport?.removeEventListener('resize',resize);
    window.visualViewport?.removeEventListener('scroll',resize);
    blocked.forEach(el=>{ el.inert = false; });
    blocked = [];
    document.documentElement.classList.remove('session-locked');
    layer.classList.remove('web-layer');
    sheet.removeAttribute('aria-modal');
    sheet.open = false;
    layer.hidden = true;
  }
  layer.onclick = e => { if (e.target===layer) close(); };
  layer.addEventListener('keydown',e=>{
    if (sheet.hasAttribute('aria-modal') && e.key==='Escape' && !e.defaultPrevented && !confirm.open) {
      e.preventDefault();
      close();
    }
  });
  function display() {
    if (!read()?.blocks.length || sheet.open) return;
    if (undoButton.hidden) showMessage(null);
    opener = document.activeElement;
    bar.setAttribute('aria-expanded','true');
    find('footer').before(feedback);
    refresh(true);
    if (document.documentElement.dataset.cuApp || !sheet.showModal) showLayer();
    else {
      layer.hidden = false;
      try { sheet.showModal(); } catch { showLayer(); }
    }
    list.scrollTop = 0;
    document.dispatchEvent(new Event('session-visibility'));
  }
  function collapse() {
    commitMinutes();
    finishMinutes();
    cancelDrag();
    if (confirm.open) confirm.close();
    if (sheet.hasAttribute('aria-modal')) hideLayer();
    else {
      sheet.close();
      layer.hidden = true;
    }
    dock.prepend(feedback);
    bar.setAttribute('aria-expanded','false');
    list.replaceChildren();
    if (opener?.isConnected && !bar.hidden) opener.focus({preventScroll:true});
    else if (!undoButton.hidden) undoButton.focus({preventScroll:true});
    else document.querySelector('#main-content')?.focus({preventScroll:true});
    document.dispatchEvent(new Event('session-visibility'));
    const fn = afterClose;
    afterClose = null;
    fn?.();
  }
  // Give Back one same-document entry, without losing the originating scroll or filters.
  function close(next) {
    if (!sheet.open) return;
    afterClose = next;
    if (history.state?.sessionSheet) history.back();
    else collapse();
  }
  window.addEventListener('popstate', () => {
    if (history.state?.sessionSheet) display();
    else if (sheet.open) collapse();
  });
  bar.onclick = () => {
    if (!history.state?.sessionSheet) history.pushState({...history.state,sessionSheet:true},'');
    display();
  };
  sheet.oncancel = e => { e.preventDefault(); close(); };
  sheet.onclick = e => {
    if (e.target === sheet) {
      const r = sheet.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    }
  };
  find('#session-title').onclick = () => close();
  for (const button of sheet.querySelectorAll('[data-visit]')) {
    button.onclick = () => close(()=>visit(button.dataset.visit));
  }
  find('.session-pdf').onclick = e => {
    const button = e.currentTarget;
    close(()=>print(button));
  };
  // Keep tab stops clear of the fixed dock, including when a toast is visible.
  document.addEventListener('focusin',event=>{
    if (sheet.open || dock.hidden || dock.contains(event.target) || !event.target.matches(':focus-visible')) return;
    const rect = event.target.getBoundingClientRect(), edge = dock.getBoundingClientRect();
    if (edge.height && rect.right>edge.left && rect.bottom>edge.top-6 && rect.height<innerHeight/2) {
      event.target.scrollIntoView({block:'center',behavior:'instant'});
    }
  });
  dock.prepend(feedback);
  refresh();
  return {refresh, refreshTotals, notify, offerUndo, focusUndo:()=>undoButton.focus({preventScroll:true})};
}
