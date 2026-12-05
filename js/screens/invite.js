/* Invitation detail: everything about a plan, plus the host's request management. */
(function (EV) {
  'use strict';
  const { esc, fmt, plural } = EV.util;
  const { icon } = EV.icons;
  const C = EV.catalog;
  const sel = EV.select;

  function hostPanel(inv) {
    const pending = sel.pendingFor(inv.id);
    const confirmed = inv.participants.map((id) => sel.user(id)).filter(Boolean);
    return `
      <section class="panel">
        <h2 class="section-title">Requests ${pending.length ? `<span class="tabs__n">${pending.length}</span>` : ''}</h2>
        ${pending.length ? pending.map((r) => {
          const u = sel.user(r.userId);
          return `<article class="req req--compact">
            <a class="req__who" href="#/user/${u.id}">${EV.ui.avatar(u, 'md')}<span class="req__id"><span class="req__name"><b>${esc(u.name)}, ${u.age}</b>${EV.ui.verified(u)}</span><small>${esc(u.area)}</small></span>${icon('chevron', 'row__chev')}</a>
            ${r.note ? `<blockquote class="req__note">${esc(r.note)}</blockquote>` : ''}
            <div class="req__actions"><button type="button" class="btn btn--quiet btn--sm" data-respond="${r.id}" data-ok="0">Decline</button><button type="button" class="btn btn--primary btn--sm" data-respond="${r.id}" data-ok="1">${icon('check')}Confirm</button></div>
          </article>`;
        }).join('') : `<p class="section-note">${sel.isFull(inv) ? 'Your plan is full.' : 'No requests yet. We’ll notify you when someone asks to join.'}</p>`}
        ${confirmed.length ? `<h2 class="section-title">Confirmed</h2><div class="going">${confirmed.map((u) => `<a href="#/user/${u.id}" class="going__item">${EV.ui.avatar(u, 'md')}<span>${esc(u.name)}</span></a>`).join('')}</div>` : ''}
        <button type="button" class="linkbtn linkbtn--danger" data-cancel>${icon('trash')}Cancel this plan</button>
      </section>`;
  }

  EV.screens.invite = {
    live: true, hideTabbar: true,
    render([id]) {
      const inv = sel.invite(id);
      if (!inv) return `${EV.ui.backBar()}${EV.ui.empty({ title: 'This plan isn’t available', body: 'The host may have cancelled it.', action: '<a class="btn btn--primary" href="#/home">Back to the feed</a>' })}`;
      const host = sel.user(inv.hostId);
      const rel = sel.relation(inv);
      const cat = C.categoryById(inv.category);
      const insider = rel === 'host' || rel === 'going';
      const people = [inv.hostId, ...inv.participants].map((pid) => sel.user(pid)).filter(Boolean);
      const req = sel.myRequest(inv.id);
      return `
      <article class="detail">
        <div class="detail__hero media">
          ${EV.ui.img(inv.cover, inv.title, '', EV.router.morphId() === inv.id ? 'style="view-transition-name: plan-hero"' : '')}
          <button type="button" class="iconbtn iconbtn--float detail__back" data-act="back" aria-label="Go back">${icon('back')}</button>
          <button type="button" class="iconbtn iconbtn--float detail__share" data-share aria-label="Share this plan">${icon('share')}</button>
          <span class="detail__tags">${EV.ui.tag(cat.label, 'tag--glass')}${EV.ui.tag(C.MODES[inv.mode].label, 'tag--glass', inv.mode === 'dating' ? 'heart' : 'users')}</span>
        </div>
        <div class="detail__sheet">
          <h1 class="detail__title">${esc(inv.title)}</h1>
          <a class="host host--lg" href="#/user/${host.id}">${EV.ui.avatar(host, 'md')}<span class="host__text"><span class="host__name"><span>${rel === 'host' ? 'Hosted by you' : `Hosted by ${esc(host.name)}, ${host.age}`}</span>${EV.ui.verified(host)}</span><span class="host__meta">${esc(host.area)}, ${host.stats ? plural(host.stats.hosted, 'plan') + ' hosted' : ''}</span></span>${icon('chevron', 'host__chev')}</a>

          <div class="detail__ticket">
            <div class="datebox datebox--lg ${inv.mode === 'dating' ? 'datebox--dating' : ''}"><span class="datebox__wd">${esc(fmt.weekday(inv.startsAt))}</span><span class="datebox__d">${fmt.dayNum(inv.startsAt)}</span><span class="datebox__m">${esc(fmt.month(inv.startsAt))}</span></div>
            <ul class="detail__facts">
              <li>${icon('clock')}<span><b>${esc(fmt.relDay(inv.startsAt))}, ${esc(fmt.time(inv.startsAt))}</b></span></li>
              <li>${icon('pin')}<span><b>${esc(inv.area)}</b>${insider && inv.venue ? `<small>${esc(inv.venue)}</small>` : !insider ? `<small class="locked">${icon('lock')}Exact place shared once you’re confirmed</small>` : ''}</span></li>
              <li>${icon(inv.mode === 'dating' ? 'heart' : 'users')}<span><b>${esc(EV.ui.spotsText(inv))}</b>${inv.mode !== 'dating' ? `<small>${plural(inv.participants.length + 1, 'person', 'people')} going, including the host</small>` : '<small>You and the host</small>'}</span></li>
              <li>${icon('shield')}<span><b>${inv.audience === 'verified' ? 'Verified members only' : 'Open to everyone'}</b><small>${rel === 'host' ? 'You approve every request' : `${esc(host.name)} approves every request`}</small></span></li>
            </ul>
          </div>

          ${inv.mood.length ? `<div class="chips chips--static">${inv.mood.map((m) => `<span class="chip">${esc(m)}</span>`).join('')}</div>` : ''}
          ${inv.description ? `<p class="detail__desc">${esc(inv.description)}</p>` : ''}

          ${inv.mode !== 'dating' && people.length > 1 ? `
            <h2 class="section-title">Who’s going</h2>
            <div class="going">${people.map((u) => `<a href="#/user/${u.id}" class="going__item">${EV.ui.avatar(u, 'md')}<span>${esc(u.id === (sel.me() || {}).id ? 'You' : u.name)}</span></a>`).join('')}
              ${Array.from({ length: sel.spotsLeft(inv) }).map(() => '<span class="going__item going__item--open"><span class="avatar avatar--md avatar--empty"></span><span>Open</span></span>').join('')}</div>` : ''}

          ${rel === 'host' ? hostPanel(inv) : ''}
          ${rel === 'pending' && req ? `<p class="detail__status">${icon('clock')}<span>You asked ${fmt.ago(req.createdAt)} ago. ${esc(host.name)} will confirm or decline. <button type="button" class="linkbtn" data-withdraw="${req.id}">Withdraw request</button></span></p>` : ''}
          ${rel !== 'host' ? `<p class="detail__safety">${icon('shield')}<span>Meet in public, tell a friend where you’re going, and <button type="button" class="linkbtn" data-report="${host.id}">report</button> anything that feels off.</span></p>` : ''}
        </div>
      </article>
      <div class="actionbar">${rel === 'host' ? `<a class="btn btn--dark btn--block btn--lg" href="${inv.participants.length ? `#/chat/${inv.id}` : '#/plans/hosting'}">${inv.participants.length ? `${icon('chat')}Open group chat` : 'Back to My Plans'}</a>` : EV.ui.inviteCta(inv, { block: true }).replace('class="btn ', 'class="btn btn--lg ')}</div>`;
    },
    mount(el, [id]) {
      el.querySelectorAll('[data-respond]').forEach((b) => b.addEventListener('click', async () => {
        const ok = b.dataset.ok === '1';
        try {
          const r = await EV.api.invites.respond(b.dataset.respond, ok);
          const u = sel.user(r.userId);
          EV.ui.toast(ok ? `${u.name} is confirmed. Your chat is open.` : 'Request declined.', ok ? { link: `#/chat/${r.inviteId}` } : {});
        } catch (ex) { EV.ui.toast(ex.message); }
      }));
      const w = el.querySelector('[data-withdraw]');
      if (w) w.addEventListener('click', async () => { await EV.api.invites.cancelRequest(w.dataset.withdraw); EV.ui.toast('Request withdrawn.'); });
      const c = el.querySelector('[data-cancel]');
      if (c) c.addEventListener('click', async () => {
        const ok = await EV.ui.confirm({ title: 'Cancel this plan?', body: 'It disappears from the feed, open requests are closed and the chat is removed.', confirmLabel: 'Cancel plan', tone: 'dark' });
        if (!ok) return;
        await EV.api.invites.cancel(id); EV.ui.toast('Plan cancelled.'); EV.router.go('#/plans/hosting');
      });
      const rep = el.querySelector('[data-report]');
      if (rep) rep.addEventListener('click', () => EV.app.report(rep.dataset.report));
      const share = el.querySelector('[data-share]');
      if (share) share.addEventListener('click', async () => {
        const inv = sel.invite(id); const url = `${location.origin}${location.pathname}#/invite/${id}`;
        // Native share sheet on phones; clipboard elsewhere.
        if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: inv.title, url }); } catch (e) { /* dismissed */ } return; }
        try { await navigator.clipboard.writeText(url); EV.ui.toast('Link copied. Send it to a friend who might come.'); }
        catch (e) { EV.ui.toast('Couldn’t copy the link. Copy it from the address bar.'); }
      });
    },
  };
})(window.EV = window.EV || {});
