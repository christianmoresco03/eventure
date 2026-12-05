/* Explore: search experiences and people, browse by category, filter. */
(function (EV) {
  'use strict';
  const { esc, plural } = EV.util;
  const { icon } = EV.icons;
  const C = EV.catalog;

  const blank = () => ({ when: 'any', areas: [], categories: [], moods: [], interests: [], size: 'any' });
  const st = { tab: 'experiences', q: '', interest: '', filters: blank() };

  const WHEN = [['any', 'Anytime'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['weekend', 'This weekend'], ['week', 'Next 7 days']];
  const activeCount = (f) => (f.when !== 'any' ? 1 : 0) + f.areas.length + f.categories.length + f.moods.length + f.interests.length + (f.size !== 'any' ? 1 : 0);
  const mode = () => EV.store.get().mode;

  function results() {
    if (st.tab === 'people') {
      const me = EV.select.me();
      const mine = me ? me.interests : [];
      const order = [...mine, ...C.INTERESTS.filter((x) => !mine.includes(x))].slice(0, 14);
      const list = EV.select.people(mode(), st.q, st.interest);
      const chips = `<div class="chips chips--scroll interest-pick" aria-label="Find people by interest">
        ${EV.ui.chip('Everyone', { active: !st.interest, attrs: 'data-interest=""' })}
        ${order.map((x) => EV.ui.chip(x, { active: st.interest === x, attrs: `data-interest="${esc(x)}"`, cls: mine.includes(x) && st.interest !== x ? 'chip--match' : '' })).join('')}</div>`;
      if (!list.length) return `${chips}${EV.ui.empty({ title: st.interest ? `No one into ${st.interest} here yet` : 'No one matches that search', body: st.interest ? 'Try another interest, or post a plan around it and see who asks to join.' : 'Try a name, a neighbourhood or an interest like “jazz”.', action: st.interest ? '<a class="btn btn--primary" href="#/create">Post a plan</a>' : '', art: 'users' })}`;
      return `${chips}
        <h2 class="section-title">${st.q || st.interest ? plural(list.length, 'person', 'people') : me ? 'People who like what you like' : 'People on Eventure'}</h2>
        <p class="section-note">You meet people here through their plans, never by messaging out of the blue. Open a profile to see what they’re hosting.</p>
        <div class="people">${list.map((p) => EV.ui.personCard(p.user, p.shared, p.next)).join('')}</div>`;
    }
    const list = EV.select.feed(mode(), { ...st.filters, q: st.q });
    const browsing = !st.q && !activeCount(st.filters);
    return `
      ${browsing ? `
        <h2 class="section-title">Browse by activity</h2>
        <div class="cats">${C.CATEGORIES.map((c) => {
          const n = EV.select.feed(mode(), { categories: [c.id] }).length;
          return `<button type="button" class="cat media" data-cat="${c.id}">${EV.ui.img(C.coverFor(c.id), '')}<span class="cat__label">${esc(c.label)}</span><span class="cat__count">${n}</span></button>`;
        }).join('')}</div>
        <h2 class="section-title">Happening soon</h2>` : `<h2 class="section-title">${plural(list.length, 'plan')}</h2>`}
      ${list.length ? `<div class="rows">${list.map((i) => EV.ui.row(i, { extra: `<span class="row__tags">${EV.ui.tag(C.categoryById(i.category).label)}${i.mood.slice(0, 1).map((m) => EV.ui.tag(m, 'tag--soft')).join('')}</span>` })).join('')}</div>`
        : EV.ui.empty({ title: 'No plans match these filters', body: 'Remove a filter or two, or post this plan yourself.', action: '<div class="empty__actions"><button type="button" class="btn btn--quiet" data-clear>Clear filters</button><a class="btn btn--primary" href="#/create">Post a plan</a></div>', art: 'search' })}`;
  }

  function activeChips() {
    const f = st.filters; const out = [];
    if (f.when !== 'any') out.push(['when', f.when, WHEN.find((w) => w[0] === f.when)[1]]);
    f.categories.forEach((v) => out.push(['categories', v, C.categoryById(v).label]));
    f.areas.forEach((v) => out.push(['areas', v, v]));
    f.moods.forEach((v) => out.push(['moods', v, v]));
    f.interests.forEach((v) => out.push(['interests', v, v]));
    if (f.size !== 'any') out.push(['size', f.size, f.size === 'one' ? 'One-to-one' : 'Groups']);
    if (!out.length || st.tab === 'people') return '';
    return `<div class="active-filters">${out.map(([k, v, l]) => `<button type="button" class="chip is-active chip--x" data-remove="${k}|${esc(v)}">${esc(l)}${icon('close')}</button>`).join('')}<button type="button" class="linkbtn" data-clear>Clear all</button></div>`;
  }

  EV.screens.explore = {
    modeSwitch: true, live: true, keepScroll: true,
    render() {
      const n = activeCount(st.filters);
      return `
        <section class="page-head">
          <h1 class="page-title">Explore</h1>
        </section>
        <div class="searchbar">
          <label class="search">${icon('search')}<span class="sr-only">Search</span>
            <input id="explore-q" type="search" placeholder="${st.tab === 'people' ? 'Search people, areas, interests' : 'Search plans, places, activities'}" value="${esc(st.q)}" autocomplete="off"></label>
          ${st.tab === 'experiences' ? `<button type="button" class="filterbtn ${n ? 'is-active' : ''}" data-filters aria-label="Filters">${icon('sliders')}${n ? `<span class="filterbtn__n">${n}</span>` : ''}</button>` : ''}
        </div>
        <div class="seg seg--tabs" role="tablist" aria-label="Search in">
          <button type="button" role="tab" class="seg__btn ${st.tab === 'experiences' ? 'is-active' : ''}" aria-selected="${st.tab === 'experiences'}" data-tab="experiences">Experiences</button>
          <button type="button" role="tab" class="seg__btn ${st.tab === 'people' ? 'is-active' : ''}" aria-selected="${st.tab === 'people'}" data-tab="people">People</button>
        </div>
        ${activeChips()}
        <div id="explore-results" class="explore-results">${results()}</div>`;
    },
    mount(el) {
      const input = el.querySelector('#explore-q');
      const refresh = () => { el.querySelector('#explore-results').innerHTML = results(); wireResults(el); };
      input.addEventListener('input', EV.util.debounce(() => { st.q = input.value; refresh(); }, 150));
      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.tab; EV.router.render({ preserve: true }); }));
      const fb = el.querySelector('[data-filters]'); if (fb) fb.addEventListener('click', openFilters);
      el.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => {
        const [k, v] = b.dataset.remove.split('|');
        if (k === 'when' || k === 'size') st.filters[k] = 'any'; else st.filters[k] = st.filters[k].filter((x) => x !== v);
        EV.router.render({ preserve: true });
      }));
      el.querySelectorAll('.active-filters [data-clear]').forEach((b) => b.addEventListener('click', clear));
      wireResults(el);
    },
  };

  function wireResults(el) {
    el.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => {
      st.filters.categories = [b.dataset.cat];
      EV.router.render({ preserve: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }));
    el.querySelectorAll('#explore-results [data-clear]').forEach((b) => b.addEventListener('click', clear));
    el.querySelectorAll('[data-interest]').forEach((b) => b.addEventListener('click', () => {
      st.interest = b.dataset.interest;
      el.querySelector('#explore-results').innerHTML = results(); wireResults(el);
    }));
  }

  function clear() { st.filters = blank(); st.q = ''; EV.router.render({ preserve: true }); }

  /* ---------- Filters sheet ---------- */
  function openFilters() {
    const draft = JSON.parse(JSON.stringify(st.filters));
    const isDating = mode() === 'dating';
    const group = (title, key, options, multi = true) => `
      <fieldset class="fgroup"><legend class="fgroup__title">${title}</legend>
        <div class="chips chips--wrap">${options.map(([v, l]) => EV.ui.chip(l, { active: multi ? draft[key].includes(v) : draft[key] === v, attrs: `data-k="${key}" data-v="${esc(v)}" data-multi="${multi}"` })).join('')}</div>
      </fieldset>`;
    const body = () => `
      <div class="filters">
        <h2 class="sheet__title">Filters</h2>
        ${group('When', 'when', WHEN, false)}
        ${group('Activity', 'categories', C.CATEGORIES.map((c) => [c.id, c.label]))}
        ${group('Area', 'areas', C.AREAS.map((a) => [a, a]))}
        ${group('Mood', 'moods', C.MOODS.filter((m) => isDating || m !== 'Romantic').map((m) => [m, m]))}
        ${isDating ? '' : group('Group size', 'size', [['any', 'Any'], ['one', 'One-to-one'], ['group', 'Groups']], false)}
        ${group('Host’s interests', 'interests', C.INTERESTS.map((x) => [x, x]))}
      </div>
      <div class="sheet__footer">
        <button type="button" class="btn btn--quiet" data-reset>Clear all</button>
        <button type="button" class="btn btn--primary" data-apply></button>
      </div>`;
    EV.ui.sheet.open({
      label: 'Filters', size: 'sheet--tall', html: body(),
      onMount(api) {
        const apply = api.content.querySelector('[data-apply]');
        const count = () => { const n = EV.select.feed(mode(), { ...draft, q: st.q }).length; apply.textContent = n ? `Show ${plural(n, 'plan')}` : 'No plans match'; };
        api.content.addEventListener('click', (e) => {
          const b = e.target.closest('[data-k]'); if (!b) return;
          const { k, v } = b.dataset;
          if (b.dataset.multi === 'true') {
            draft[k] = draft[k].includes(v) ? draft[k].filter((x) => x !== v) : [...draft[k], v];
            b.classList.toggle('is-active'); b.setAttribute('aria-pressed', b.classList.contains('is-active'));
          } else {
            draft[k] = v;
            b.parentElement.querySelectorAll('.chip').forEach((c) => { const on = c === b; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', on); });
          }
          count();
        });
        api.content.querySelector('[data-reset]').addEventListener('click', () => {
          Object.assign(draft, blank());
          api.content.querySelectorAll('[data-k]').forEach((c) => { const on = c.dataset.multi === 'false' && c.dataset.v === 'any'; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', on); });
          count();
        });
        apply.addEventListener('click', () => { st.filters = draft; api.close(); EV.router.render({ preserve: true }); });
        count();
      },
    });
  }
})(window.EV = window.EV || {});
