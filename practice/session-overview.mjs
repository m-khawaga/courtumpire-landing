import { byId } from './catalogue.mjs?v=advanced1';
import { total } from './core.mjs?v=advanced1';
import { court, escape } from './render.mjs?v=session1';
import { preview } from './illustrations.mjs?v=lanes1';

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
export function mountOverview({ read, visit, print }) {
  const dock = document.createElement('div');
  dock.id = 'session-dock';
  dock.hidden = true;
  dock.innerHTML = `<button type="button" aria-controls="session-sheet" aria-haspopup="dialog" aria-expanded="false">
    ${icon('clipboard')}<span>My session<small></small></span>${icon('up')}</button>`;
  const sheet = document.createElement('dialog');
  sheet.id = 'session-sheet';
  sheet.setAttribute('aria-labelledby','session-title');
  sheet.innerHTML = `<header>
    <button type="button" id="session-title" aria-label="Collapse My session" autofocus>My session ${icon('down')}</button>
    <div class="session-meta"></div></header>
    <div class="session-time">${icon('clock')}<span></span></div>
    <ol aria-label="Session activities" tabindex="0"></ol>
    <div class="session-feedback" role="status"></div>
    <footer><button type="button" class="session-pdf">${icon('file')}Export PDF</button>
    <div class="session-actions"><button type="button" data-visit="edit">Edit session</button>
    <button type="button" class="primary" data-visit="start">${icon('play')}Start practice</button></div></footer>`;
  document.body.append(dock, sheet);
  const bar = dock.querySelector('button'), list = sheet.querySelector('ol');
  const find = selector => sheet.querySelector(selector);
  const status = find('.session-feedback');
  let afterClose, opener;
  function refresh() {
    const s = read(), n = s?.blocks.length || 0;
    dock.hidden = !n;
    document.body.classList.toggle('has-session', !!n);
    const summary = n ? count(n,'drill') + ' · ' + total(s) + ' min' : '';
    bar.querySelector('small').textContent = summary;
    if (!sheet.open) return;
    find('.session-meta').textContent = n ? count(s.settings.players,'player')+' · '+summary : 'No drills yet';
    find('footer').hidden = find('.session-time').hidden = !n;
    const gaps = Math.max(0, n-1);
    find('.session-time span').textContent = n ? (total(s)-gaps)+' min drills  +  '+gaps+' min transitions' : '';
    const top = list.scrollTop;
    list.innerHTML = (s?.blocks || []).map(({id,minutes},i)=>{
      const a = byId.get(id);
      return `<li data-row="${i}"><span class="session-number">${i+1}</span>
        <span class="session-thumb" aria-hidden="true">${preview(id,true) || court(a,true)}</span>
        <span class="session-name">${escape(a.title)}</span><span class="session-duration">${minutes} min</span></li>`;
    }).join('');
    list.scrollTop = top;
  }
  function display() {
    if (!read()?.blocks.length || sheet.open) return;
    opener = document.activeElement;
    bar.setAttribute('aria-expanded','true');
    sheet.showModal();
    refresh();
    list.scrollTop = 0;
    document.dispatchEvent(new Event('session-visibility'));
  }
  function collapse() {
    sheet.close();
    bar.setAttribute('aria-expanded','false');
    list.replaceChildren();
    if (opener?.isConnected && !dock.hidden) opener.focus({preventScroll:true});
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
  refresh();
  return {refresh};
}
