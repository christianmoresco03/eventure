/* Hash router: #/home, #/explore, #/create, #/plans/:tab, #/profile(/edit), #/invite/:id, #/user/:id, #/chat/:id */
(function (EV) {
  'use strict';
  EV.screens = EV.screens || {};
  const scrollMemory = {};
  const PUSHED = ['invite', 'user', 'chat']; // screens that slide in over a tab
  let currentName = null;
  let currentParams = [];
  let morphId = null;      // plan whose photo morphs from card to detail on this navigation
  let pendingMorph = null;

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function parse() {
    const raw = (location.hash || '#/home').replace(/^#\/?/, '');
    const [name, ...params] = raw.split('/').filter(Boolean);
    return { name: EV.screens[name] ? name : 'home', params };
  }

  function render({ preserve = false, animate = true } = {}) {
    const view = document.getElementById('view');
    const { name, params } = parse();
    const screen = EV.screens[name];
    const changed = name !== currentName || params.join('/') !== currentParams.join('/');
    const fromPushed = PUSHED.includes(currentName);

    if (changed && currentName) scrollMemory[currentName + currentParams.join('/')] = window.scrollY;

    // Keep focus and caret across live re-renders (e.g. a search field while data updates).
    const active = preserve && document.activeElement && document.activeElement.id ? document.activeElement : null;
    const caret = active && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : null;
    const y = window.scrollY;

    currentName = name; currentParams = params;
    document.body.dataset.screen = name;
    view.innerHTML = screen.render(params);
    if (screen.mount) screen.mount(view, params);
    EV.app && EV.app.syncChrome(screen);

    if (preserve) {
      window.scrollTo(0, y);
      if (active) { const again = document.getElementById(active.id); if (again) { again.focus({ preventScroll: true }); if (caret) try { again.setSelectionRange(caret[0], caret[1]); } catch (e) { /* not a text input */ } } }
    } else if (changed) {
      const key = name + params.join('/');
      window.scrollTo(0, screen.keepScroll && scrollMemory[key] ? scrollMemory[key] : 0);
      // Tabs switch instantly (they're used all day); pushed screens get a short entrance.
      if (animate && !morphId && (PUSHED.includes(name) || fromPushed)) { view.classList.remove('view--enter'); void view.offsetWidth; view.classList.add('view--enter'); }
    }
  }

  function go(hash) { if (location.hash === hash) render({ preserve: true }); else location.hash = hash; }

  /* Card → detail: the tapped photo becomes the detail hero (shared-element view transition). */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-morph]');
    if (!link || !document.startViewTransition || reduced()) return;
    const card = link.closest('.ticket, .pick') || link;
    const photo = card.querySelector('img:not(.is-broken)');
    if (!photo) return;
    photo.style.viewTransitionName = 'plan-hero';
    pendingMorph = { id: link.dataset.morph, photo };
  }, true);

  let depth = 0; // in-app navigations, so "back" never leaves the app
  window.addEventListener('hashchange', () => {
    depth += 1; EV.ui.menu.close();
    if (document.body.classList.contains('has-sheet')) EV.ui.sheet.close();
    const m = pendingMorph; pendingMorph = null;
    if (m && location.hash === `#/invite/${m.id}`) {
      morphId = m.id;
      const t = document.startViewTransition(() => render());
      t.finished.finally(() => { morphId = null; const hero = document.querySelector('.detail__hero img'); if (hero) hero.style.viewTransitionName = ''; });
      return;
    }
    if (m) m.photo.style.viewTransitionName = '';
    render();
  });

  EV.router = { render, go, depth: () => depth, morphId: () => morphId, current: () => ({ name: currentName, params: currentParams, screen: EV.screens[currentName] }) };
})(window.EV = window.EV || {});
