/* Home: the feed of invitations for the selected mode, led by personal picks. */
(function (EV) {
  'use strict';
  const { esc, plural } = EV.util;
  const { icon } = EV.icons;
  const WHEN = [['any', 'Anytime'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['weekend', 'This weekend']];
  let when = 'any';

  EV.screens.home = {
    modeSwitch: true, live: true, keepScroll: true,
    render() {
      const mode = EV.store.get().mode;
      const dating = mode === 'dating';
      const m = EV.catalog.MODES[mode];
      const me = EV.select.me();
      const list = EV.select.feed(mode, { when });
      const picks = when === 'any' ? EV.select.picks(mode) : [];
      const label = WHEN.find((w) => w[0] === when)[1].toLowerCase();
      return `
        <section class="hero hero--${mode}">
          <h1 class="hero__title">${esc(m.headline)}</h1>
          <p class="hero__sub">${esc(m.sub)}</p>
        </section>
        ${picks.length ? `
        <section class="home-picks" aria-label="Picked for you">
          <h2 class="section-title">${me ? `Picked for you, ${esc(me.name)}` : dating ? 'Dates this week' : 'Worth a look'}</h2>
          <div class="picks">${picks.map(EV.ui.pick).join('')}</div>
        </section>` : ''}
        <h2 class="section-title section-title--feed">${dating ? 'All dates' : 'All plans'}<span class="section-title__count">${plural(list.length, dating ? 'date' : 'plan')}</span></h2>
        <div class="chips chips--scroll quick" role="group" aria-label="When">
          ${WHEN.map(([v, l]) => EV.ui.chip(l, { active: when === v, attrs: `data-when="${v}"` })).join('')}
        </div>
        <div class="feed">
          ${list.length ? list.map((inv) => EV.ui.ticket(inv)).join('') : EV.ui.empty({
            title: when === 'any' ? 'No plans here yet' : `Nothing planned for ${label} yet`,
            body: when === 'any' ? 'Be the first: post a plan and let people ask to join.' : 'Try another day, or post the plan you had in mind.',
            action: `<div class="empty__actions">${when !== 'any' ? '<button type="button" class="btn btn--quiet" data-when="any">See all dates</button>' : ''}<a class="btn btn--primary" href="#/create">Post a plan</a></div>`,
            art: 'plans',
          })}
          ${list.length ? `
          <aside class="feed__end">
            <span class="feed__end-icon">${icon('spark')}</span>
            <div><h2 class="feed__end-title">${dating ? 'Got a better idea for a date?' : 'Don’t see your thing?'}</h2><p>${dating ? 'Post it. Someone who likes the plan can ask to join, and you decide.' : 'Post the plan you actually want to do. People nearby can ask to join.'}</p></div>
            <a class="btn btn--primary" href="#/create">Post a plan</a>
          </aside>` : ''}
        </div>`;
    },
    mount(el) {
      el.querySelectorAll('[data-when]').forEach((b) => b.addEventListener('click', () => {
        when = b.dataset.when;
        EV.router.render({ preserve: true });
      }));
    },
  };
})(window.EV = window.EV || {});
