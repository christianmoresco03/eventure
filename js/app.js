/* App shell: layout, navigation chrome, global actions and boot. */
(function (EV) {
  'use strict';
  const { esc, fmt, plural } = EV.util;
  const { icon, logo, logoMark } = EV.icons;
  const sel = EV.select;

  const NAV = [
    { id: 'explore', label: 'Explore', icon: 'explore' },
    { id: 'create', label: 'Create', icon: 'create' },
    { id: 'home', label: 'Home', icon: 'home', center: true },
    { id: 'plans', label: 'My Plans', icon: 'plans' },
    { id: 'profile', label: 'Profile', icon: 'user' },
  ];
  const SIDEBAR_ORDER = ['home', 'explore', 'create', 'plans', 'profile'];

  function shell() {
    const side = SIDEBAR_ORDER.map((id) => NAV.find((n) => n.id === id));
    return `
      <a class="skip" href="#view">Skip to content</a>
      <aside class="sidebar" aria-label="Main">
        <a class="sidebar__logo" href="#/home" aria-label="Eventure home">${logo(34)}</a>
        <nav class="sidebar__nav">${side.map((n) => `<a class="sidenav" href="#/${n.id}" data-nav="${n.id}">${icon(n.icon)}<span>${n.label}</span><span class="badge" data-badge="${n.id}" hidden></span></a>`).join('')}</nav>
        <p class="sidebar__tag">Meet through experiences.</p>
      </aside>

      <div class="main">
        <header class="topbar">
          <a class="topbar__logo" href="#/home" aria-label="Eventure home">${logo(30)}</a>
          <div class="modeswitch" role="tablist" aria-label="Mode">
            <span class="modeswitch__thumb" aria-hidden="true"></span>
            <button type="button" role="tab" class="modeswitch__opt" data-act="mode" data-mode="friendship">${icon('users')}Friendship</button>
            <button type="button" role="tab" class="modeswitch__opt" data-act="mode" data-mode="dating">${icon('heart')}Dating</button>
          </div>
          <button type="button" class="account" data-act="account" aria-haspopup="menu"></button>
        </header>
        <main id="view" class="view" tabindex="-1"></main>
      </div>

      <aside class="rail" aria-label="Your plans"></aside>

      <nav class="tabbar" aria-label="Main">
        ${NAV.map((n) => `<a class="tab ${n.center ? 'tab--center' : ''}" href="#/${n.id}" data-nav="${n.id}" aria-label="${n.label}">
          ${n.center ? `<span class="tab__home">${logoMark(26, 'mono-light')}</span>` : icon(n.icon)}
          <span class="tab__label">${n.label}</span><span class="badge" data-badge="${n.id}" hidden></span></a>`).join('')}
      </nav>`;
  }

  /* ---------- chrome sync ---------- */
  function syncChrome(screen) {
    const s = EV.store.get();
    const { name } = EV.router.current();
    const parentTab = { chat: 'plans', invite: null, user: null };
    const navId = name in parentTab ? parentTab[name] : name;
    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === navId;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.body.classList.toggle('show-mode', !!(screen && screen.modeSwitch));
    document.body.classList.toggle('hide-tabbar', !!(screen && screen.hideTabbar));
    syncMode(s.mode);
    syncAccount();
    syncBadges();
    renderRail();
  }

  function syncMode(mode) {
    document.body.dataset.mode = mode;
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', mode === 'dating' ? '#181818' : '#FFF8F2'); // status bar follows the world
    document.querySelectorAll('.modeswitch__opt').forEach((b) => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on);
    });
  }

  function syncAccount() {
    const btn = document.querySelector('.account'); if (!btn) return;
    const me = sel.me();
    btn.innerHTML = me ? EV.ui.avatar(me, 'sm') : `${icon('user')}<span class="account__label">Sign in</span>`;
    btn.classList.toggle('account--guest', !me);
    btn.setAttribute('aria-label', me ? `Account: ${me.name}` : 'Sign in or create an account');
  }

  function syncBadges() {
    const n = sel.badgeCount();
    document.querySelectorAll('[data-badge=plans]').forEach((b) => { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; });
  }

  function renderRail() {
    const rail = document.querySelector('.rail'); if (!rail) return;
    const me = sel.me();
    const p = sel.plans();
    const next = p.confirmed[0];
    const nextHtml = next ? `
      <section class="rail__card">
        <h2 class="rail__title">Your next plan</h2>
        <a class="rail__next" href="#/invite/${next.id}">
          <span class="rail__date"><span>${fmt.dayNum(next.startsAt)}</span>${esc(fmt.month(next.startsAt))}</span>
          <span><span class="rail__plan">${esc(next.title)}</span><span class="rail__meta">${esc(fmt.when(next.startsAt))}, ${esc(next.area)}</span></span>
        </a>
        <a class="btn btn--dark btn--block btn--sm" href="#/chat/${next.id}">${icon('chat')}Open chat</a>
      </section>` : '';
    const pending = me && p.received.length ? `
      <a class="rail__card rail__alert" href="#/plans/requests">${icon('bell')}<span>${plural(p.received.length, 'request')} waiting for your answer</span>${icon('chevron')}</a>` : '';
    rail.innerHTML = `
      ${pending}${nextHtml}
      <section class="rail__card rail__how">
        <h2 class="rail__title">How Eventure works</h2>
        <ol class="how">
          <li><b>Post a plan.</b> An activity, a place and a time.</li>
          <li><b>People ask to join.</b> You choose who comes.</li>
          <li><b>The chat opens.</b> Only once you’re confirmed.</li>
        </ol>
        ${me ? '' : '<button type="button" class="btn btn--primary btn--block btn--sm" data-act="signin">Join Eventure</button>'}
      </section>
      <p class="rail__foot">Eventure prototype. Milan, ${new Date().getFullYear()}.</p>`;
  }

  /* ---------- global actions ---------- */
  const actions = {
    back() { if (EV.router.depth() > 0) history.back(); else EV.router.go('#/home'); },
    mode(el) {
      const mode = el.dataset.mode; if (mode === EV.store.get().mode) return;
      const swap = () => { window.scrollTo({ top: 0 }); EV.api.ui.setMode(mode); };
      // The whole world changes, so the whole page crossfades through a soft blur.
      if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.documentElement.classList.add('vt-mode');
        document.startViewTransition(swap).finished.finally(() => document.documentElement.classList.remove('vt-mode'));
      } else swap();
    },
    verify() { verify(); },
    signin() { EV.auth.requireAuth().catch(() => {}); },
    account(el) {
      const me = sel.me();
      if (!me) { actions.signin(); return; }
      EV.ui.menu.open(el, `
        <div class="menu__head">${EV.ui.avatar(me, 'md')}<span><b>${esc(me.name)}</b><small>${esc(me.email || '')}</small></span></div>
        <a role="menuitem" href="#/profile">${icon('user')}View profile</a>
        <a role="menuitem" href="#/profile/edit">${icon('edit')}Edit profile</a>
        <a role="menuitem" href="#/plans">${icon('plans')}My plans</a>
        <button role="menuitem" type="button" data-menu="reset">${icon('refresh')}Reset demo data</button>
        <button role="menuitem" type="button" data-menu="signout">${icon('logout')}Sign out</button>`);
      document.querySelector('.menu [data-menu=signout]').addEventListener('click', async () => {
        EV.ui.menu.close(); await EV.api.auth.signOut(); EV.ui.toast('Signed out. You can keep browsing.'); EV.router.go('#/home');
      });
      document.querySelector('.menu [data-menu=reset]').addEventListener('click', async () => {
        EV.ui.menu.close();
        const ok = await EV.ui.confirm({ title: 'Reset the demo?', body: 'This clears your account, plans and chats on this device and restores the sample community.', confirmLabel: 'Reset demo', tone: 'dark' });
        if (ok) { EV.sim.stopAll(); EV.api.ui.resetDemo(); EV.router.go('#/home'); EV.ui.toast('Demo reset.'); }
      });
      document.querySelectorAll('.menu a').forEach((a) => a.addEventListener('click', () => EV.ui.menu.close()));
    },
    'request-join'(el) { requestJoin(el.dataset.id); },
  };

  /** Request flow: sign in if needed, then a short note for the host. */
  async function requestJoin(inviteId) {
    EV.api.auth.intent = inviteId; // lets the demo seed avoid pre-joining this plan during sign-up
    try { await EV.auth.requireAuth('Sign in to request a spot'); } catch (e) { return; } finally { EV.api.auth.intent = null; }
    const inv = sel.invite(inviteId); if (!inv) return;
    const rel = sel.relation(inv);
    if (rel === 'host') { EV.router.go(`#/invite/${inv.id}`); return; }
    if (rel === 'going' || rel === 'pending') { EV.ui.toast(rel === 'going' ? 'You’re already going.' : 'You’ve already asked to join.'); return; }
    if (!sel.canRequest(inv)) { verify(inv); return; }
    const host = sel.user(inv.hostId);
    const ideas = inv.mode === 'dating'
      ? ['I’ve been meaning to try that place.', 'Your profile made me laugh.', 'Free that evening and curious.']
      : ['I’ve wanted to do this for ages.', 'New in Milan, saying yes to more plans.', 'Total beginner, but keen.'];
    EV.ui.sheet.open({
      label: 'Request to join',
      html: `
        <form class="request" novalidate>
          <div class="request__plan">
            <span class="request__media media">${EV.ui.img(inv.cover, '')}</span>
            <span><span class="request__title">${esc(inv.title)}</span><span class="request__meta">${esc(fmt.when(inv.startsAt))}, ${esc(inv.area)}</span></span>
          </div>
          <h2 class="sheet__title">Ask to join ${esc(host.name)}’s plan</h2>
          <p class="sheet__lead">${esc(host.name)} chooses who comes. A short note helps: why this plan, why you.</p>
          <label class="field"><span class="field__label">Note for ${esc(host.name)} <span class="field__opt">optional</span></span>
            <textarea class="input" name="note" rows="3" maxlength="160" placeholder="Why this plan, why you"></textarea>
            <span class="field__count"><span data-count>0</span>/160</span></label>
          <div class="chips chips--scroll request__ideas" aria-label="Quick notes">${ideas.map((t) => `<button type="button" class="chip" data-idea="${esc(t)}">${esc(t)}</button>`).join('')}</div>
          <p class="request__privacy">${icon('lock')}The exact meeting point and the chat unlock once ${esc(host.name)} confirms you.</p>
          <p class="form-error" role="alert" hidden></p>
          <button class="btn btn--primary btn--block btn--lg" type="submit">Send request</button>
        </form>`,
      onMount(api) {
        const form = api.content.querySelector('form');
        const count = form.querySelector('[data-count]');
        form.note.addEventListener('input', () => { count.textContent = form.note.value.length; });
        form.querySelectorAll('[data-idea]').forEach((b) => b.addEventListener('click', () => {
          form.note.value = b.dataset.idea; count.textContent = form.note.value.length; form.note.focus({ preventScroll: true });
        }));
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const btn = form.querySelector('[type=submit]'); EV.ui.busy(btn, 'Sending…');
          try {
            await EV.api.invites.requestJoin(inv.id, form.note.value);
            api.close();
            EV.ui.toast(`Request sent to ${host.name}. You’ll get a notification when they answer.`);
          } catch (ex) { const err = form.querySelector('.form-error'); err.hidden = false; err.textContent = ex.message; EV.ui.idle(btn, 'Send request'); }
        });
      },
    });
  }

  /** Verification. Real builds use a selfie-check provider; the prototype simulates it and labels it as such. */
  async function verify(inv) {
    try { await EV.auth.requireAuth('Sign in to verify your profile'); } catch (e) { return; }
    const me = sel.me();
    if (me.verified) { if (inv) requestJoin(inv.id); else EV.ui.toast(me.verified === 'demo' ? 'You already have a demo verification.' : 'You’re already verified.'); return; }
    EV.ui.sheet.open({
      label: 'Verify your profile', size: 'sheet--small',
      html: `
        <div class="verify">
          <span class="verify__art">${icon('shield')}</span>
          <h2 class="sheet__title">${inv ? 'This host only accepts verified members' : 'Verify your profile'}</h2>
          <p class="sheet__lead">A quick selfie check confirms you’re the person in your photos. Verified members get a tick, and can join plans that are open to verified members only.</p>
          <p class="verify__demo">${icon('flag')}<span><b>Prototype: this check is simulated.</b> No camera is used and nothing is sent. Your badge will be marked as a demo verification, so it never looks like a real one.</span></p>
          <p class="form-error" role="alert" hidden></p>
          <button type="button" class="btn btn--primary btn--block btn--lg" data-go>Run the demo check</button>
        </div>`,
      onMount(api) {
        const go = api.content.querySelector('[data-go]');
        go.addEventListener('click', async () => {
          EV.ui.busy(go, 'Checking your selfie…');
          try {
            await EV.api.profile.verifyDemo();
            api.set(`
              <div class="verify">
                <span class="verify__art verify__art--done">${icon('check')}</span>
                <h2 class="sheet__title">Demo verification added</h2>
                <p class="sheet__lead">Your profile now shows ${EV.ui.verified({ verified: 'demo' })} a dashed tick, which means “simulated in this prototype”. A reviewed check shows a solid tick ${EV.ui.verified({ verified: true })}.</p>
                <button type="button" class="btn btn--primary btn--block btn--lg" data-next>${inv ? 'Continue to your request' : 'Done'}</button>
              </div>`);
            api.content.querySelector('[data-next]').addEventListener('click', () => { api.close(); if (inv) setTimeout(() => requestJoin(inv.id), 320); });
          } catch (ex) { const err = api.content.querySelector('.form-error'); err.hidden = false; err.textContent = ex.message; EV.ui.idle(go, 'Run the demo check'); }
        });
      },
    });
  }

  /** The moment a host says yes: the plan is real now, the place and the chat unlock. */
  function celebrate(inviteId) {
    const inv = sel.invite(inviteId); if (!inv) return;
    const host = sel.user(inv.hostId);
    EV.ui.sheet.open({
      label: 'You’re in', size: 'sheet--small',
      html: `
        <div class="yourein">
          <div class="yourein__photo media">${EV.ui.img(inv.cover, '')}<span class="stamp yourein__stamp">You’re in</span></div>
          <h2 class="sheet__title">${esc(host.name)} confirmed you</h2>
          <p class="sheet__lead">${esc(inv.title)}, ${esc(fmt.when(inv.startsAt))}.</p>
          <ul class="yourein__facts">
            <li>${icon('pin')}<span><b>${esc(inv.venue || inv.area)}</b><small>The exact place is unlocked for you now</small></span></li>
            <li>${icon('chat')}<span><b>Your chat is open</b><small>Until ${esc(sel.chatClosesAt(inv).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }))}, 3 days after the plan</small></span></li>
          </ul>
          <div class="confirm__actions"><button type="button" class="btn btn--quiet btn--lg" data-later>Later</button><a class="btn btn--primary btn--lg" href="#/chat/${inv.id}">${icon('chat')}Say hi</a></div>
        </div>`,
      onMount(api) { api.content.querySelector('[data-later]').addEventListener('click', api.close); },
    });
  }

  /** Safety: report and/or block someone. */
  function report(userId) {
    const u = sel.user(userId); if (!u) return;
    EV.ui.sheet.open({
      label: `Report or block ${u.name}`, size: 'sheet--small',
      html: `
        <h2 class="sheet__title">Report or block ${esc(u.name)}</h2>
        <p class="sheet__lead">Reports are reviewed by the Eventure team. ${esc(u.name)} won’t know who reported them.</p>
        <div class="report">
          ${['Fake profile or photos', 'Inappropriate messages', 'Didn’t show up', 'Felt unsafe'].map((r) => `<label class="report__opt"><input type="radio" name="reason" value="${esc(r)}"><span>${esc(r)}</span></label>`).join('')}
        </div>
        <label class="report__block"><input type="checkbox" name="block" checked><span>Also block ${esc(u.name)}. You won’t see each other’s plans.</span></label>
        <p class="form-error" role="alert" hidden></p>
        <div class="confirm__actions"><button type="button" class="btn btn--quiet" data-x>Cancel</button><button type="button" class="btn btn--dark" data-send>Send report</button></div>`,
      onMount(api) {
        api.content.querySelector('[data-x]').addEventListener('click', api.close);
        api.content.querySelector('[data-send]').addEventListener('click', async () => {
          const reason = api.content.querySelector('[name=reason]:checked');
          if (!reason) { const err = api.content.querySelector('.form-error'); err.hidden = false; err.textContent = 'Choose a reason.'; return; }
          const block = api.content.querySelector('[name=block]').checked;
          await EV.api.profile.report(userId, reason.value);
          if (block && sel.isAuthed()) await EV.api.profile.block(userId);
          api.close();
          EV.ui.toast(block && sel.isAuthed() ? `Thanks. ${u.name} is blocked and our team will review the report.` : 'Thanks. Our team will review the report.');
          if (block && sel.isAuthed()) EV.router.go('#/home');
        });
      },
    });
  }

  function onClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el || el.closest('.sheet') && !el.matches('[data-act=request-join], [data-act=verify]')) return;
    const fn = actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  }

  /* ---------- boot ---------- */
  function boot() {
    document.getElementById('app').innerHTML = shell();
    document.addEventListener('click', onClick);

    EV.store.subscribe((state, meta) => {
      if (meta.celebrate && !document.body.classList.contains('has-sheet') && EV.router.current().name !== 'chat') setTimeout(() => celebrate(meta.celebrate), 0);
      else if (meta.notify) EV.ui.toast(meta.notify.text, { link: meta.notify.link });
      if (meta.quiet) { syncBadges(); return; }
      const cur = EV.router.current();
      if (meta.mode) {
        syncMode(state.mode);
        const view = document.getElementById('view');
        view.classList.remove('is-switching'); void view.offsetWidth; view.classList.add('is-switching');
      }
      if (meta.reset || meta.auth) { EV.router.render({ preserve: false, animate: false }); return; }
      if (cur.screen && cur.screen.update) cur.screen.update(document.getElementById('view'), cur.params, meta);
      else if (cur.screen && cur.screen.live) EV.router.render({ preserve: true });
      else syncChrome(cur.screen);
    });

    EV.router.render({ animate: false });
    EV.sim.resume();
    devToggle();
  }

  /* DEV ONLY: on localhost with ?data=demo|worst, a toggle to flip between the demo data and the worst case. */
  function devToggle() {
    const q = new URLSearchParams(location.search).get('data');
    if (!q || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
    const bar = document.createElement('nav');
    bar.className = 'devbar'; bar.setAttribute('aria-label', 'Dev data');
    bar.innerHTML = `<a href="?data=demo${location.hash}" class="${q !== 'worst' ? 'is-on' : ''}">Demo data</a><a href="?data=worst${location.hash}" class="${q === 'worst' ? 'is-on' : ''}">Worst case</a>`;
    document.body.appendChild(bar);
  }

  EV.app = { syncChrome, actions, requestJoin, report, verify, celebrate };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.EV = window.EV || {});
