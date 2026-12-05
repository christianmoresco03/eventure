/* Someone else's profile. No direct messages or invites: you meet people through their plans. */
(function (EV) {
  'use strict';
  const { icon } = EV.icons;
  const sel = EV.select;

  EV.screens.user = {
    live: true,
    render([id]) {
      const me = sel.me();
      if (me && id === me.id) { setTimeout(() => EV.router.go('#/profile'), 0); return ''; }
      const u = sel.user(id);
      if (!u) return `${EV.ui.backBar()}${EV.ui.empty({ title: 'Profile not found', action: '<a class="btn btn--primary" href="#/home">Back to the feed</a>', art: 'user' })}`;
      const shared = me ? u.interests.filter((x) => me.interests.includes(x)) : [];
      return `
        ${EV.ui.backBar('', `<button type="button" class="iconbtn" data-report="${u.id}" aria-label="Report or block">${icon('dots')}</button>`)}
        ${shared.length ? `<p class="shared-note">${icon('spark')}You both like ${EV.util.esc(shared.slice(0, 3).join(', '))}</p>` : ''}
        ${EV.ui.profileView(u)}
        <p class="section-note section-note--center">On Eventure you meet people through plans. Ask to join one of ${EV.util.esc(u.name)}’s, or post your own.</p>`;
    },
    mount(el) {
      const r = el.querySelector('[data-report]');
      if (r) r.addEventListener('click', () => EV.app.report(r.dataset.report));
    },
  };
})(window.EV = window.EV || {});
