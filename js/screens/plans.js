/* My Plans: a calendar of what's coming (with each plan's chat built in), requests, hosting, past. */
(function (EV) {
  'use strict';
  const { esc, fmt, plural, toInputParts } = EV.util;
  const { icon } = EV.icons;
  const sel = EV.select;
  const TABS = [['upcoming', 'Upcoming'], ['requests', 'Requests'], ['hosting', 'Hosting'], ['past', 'Past']];
  const dayKey = (iso) => toInputParts(iso).date;

  /* ---------- Upcoming: calendar strip + plans grouped by day ---------- */
  function calendar(p) {
    const byDay = {};
    p.upcoming.forEach((i) => { (byDay[dayKey(i.startsAt)] = byDay[dayKey(i.startsAt)] || []).push(i); });
    const cells = Array.from({ length: 14 }, (_, n) => {
      const iso = EV.util.atDay(n, '12:00'); const k = dayKey(iso); const list = byDay[k] || [];
      const label = `${fmt.relDay(iso)}${list.length ? `, ${plural(list.length, 'plan')}` : ''}`;
      return `<${list.length ? `a href="#day-${k}" data-jump="${k}"` : 'span'} class="cal__day ${list.length ? 'has-plans' : ''} ${n === 0 ? 'is-today' : ''}" aria-label="${esc(label)}">
        <span class="cal__wd">${esc(fmt.weekday(iso).charAt(0))}</span><span class="cal__n num">${fmt.dayNum(iso)}</span>
        <span class="cal__dots">${list.slice(0, 3).map((i) => `<i class="${i.mode === 'dating' ? 'is-dating' : ''}"></i>`).join('')}</span></${list.length ? 'a' : 'span'}>`;
    }).join('');
    const first = new Date(EV.util.atDay(0, '12:00'));
    const last = new Date(EV.util.atDay(13, '12:00'));
    const range = first.getMonth() === last.getMonth() ? fmt.month(first.toISOString()) : `${fmt.month(first.toISOString())} to ${fmt.month(last.toISOString())}`;
    return `<section class="cal" aria-label="Next two weeks"><div class="cal__head"><b>Next two weeks</b><span>${esc(range)}</span></div><div class="cal__grid">${cells}</div></section>`;
  }

  function planCard(i) {
    const me = sel.me();
    const hosting = i.hostId === me.id;
    const pending = hosting ? sel.pendingFor(i.id).length : 0;
    const open = sel.chatUnlocked(i);
    const status = hosting ? EV.ui.tag('Hosting', 'tag--hot') : EV.ui.tag('Going', 'tag--ok', 'check');
    let footer;
    if (open) {
      const last = sel.lastMessage(i.id); const unread = sel.unread(i.id);
      const from = last && last.from !== 'system' ? sel.user(last.from) : null;
      const text = last ? `${from ? `${from.id === me.id ? 'You' : esc(from.name)}: ` : ''}${esc(last.text)}` : 'Say hi to the group';
      footer = `<a class="plan__chat ${unread ? 'is-unread' : ''}" href="#/chat/${i.id}">${EV.ui.avatarStack([i.hostId, ...i.participants], 3)}<span class="plan__last">${text}</span>${unread ? `<span class="plan__n num">${unread}</span>` : icon('chevron', 'plan__chev')}</a>`;
    } else if (pending) {
      footer = `<a class="plan__chat plan__chat--todo" href="#/invite/${i.id}">${icon('bell')}<span class="plan__last"><b>${plural(pending, 'person', 'people')} asked to join</b></span><span class="btn btn--primary btn--sm">Review</span></a>`;
    } else {
      footer = `<p class="plan__chat plan__chat--locked">${icon('lock')}<span class="plan__last">The chat opens when you confirm someone</span></p>`;
    }
    return `
      <article class="plan">
        <a class="plan__main" href="#/invite/${i.id}">
          <span class="plan__media media">${EV.ui.img(i.cover, '')}</span>
          <span class="plan__body">
            <span class="plan__title">${esc(i.title)}</span>
            <span class="row__meta">${icon('clock')}${esc(fmt.time(i.startsAt))}<span class="row__sep"></span>${esc(i.area)}</span>
            <span class="row__tags">${status}${EV.ui.tag(EV.catalog.MODES[i.mode].label, 'tag--soft')}</span>
          </span>
        </a>
        ${footer}
      </article>`;
  }

  function upcoming(p) {
    const waiting = p.waiting.length ? `<a class="notice" href="#/plans/requests">${icon('clock')}<span>${plural(p.waiting.length, 'request')} waiting on hosts</span>${icon('chevron')}</a>` : '';
    if (!p.upcoming.length) {
      return `${calendar(p)}${waiting}${EV.ui.empty({ title: 'Nothing on the calendar yet', body: 'Ask to join a plan from the feed, or post your own. Confirmed plans show up here with their chat.', action: '<div class="empty__actions"><a class="btn btn--quiet" href="#/create">Post a plan</a><a class="btn btn--primary" href="#/home">Find a plan</a></div>', art: 'plans' })}`;
    }
    const groups = [];
    p.upcoming.forEach((i) => { const k = dayKey(i.startsAt); const g = groups.find((x) => x.k === k); if (g) g.list.push(i); else groups.push({ k, iso: i.startsAt, list: [i] }); });
    return `${calendar(p)}${waiting}
      ${groups.map((g) => `<section class="day" id="day-${g.k}"><h2 class="day__title">${esc(fmt.relDay(g.iso))}<span>${esc(new Date(g.iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }))}</span></h2>
        <div class="day__list">${g.list.map(planCard).join('')}</div></section>`).join('')}`;
  }

  /* ---------- Requests ---------- */
  function requests(p) {
    const received = p.received.map((r) => {
      const u = sel.user(r.userId); const inv = sel.invite(r.inviteId);
      return `
      <article class="req">
        <a class="req__who" href="#/user/${u.id}">${EV.ui.avatar(u, 'lg')}<span class="req__id"><span class="req__name"><b>${esc(u.name)}, ${u.age}</b>${EV.ui.verified(u)}</span><small>${esc(u.area)}, ${fmt.ago(r.createdAt)} ago</small></span>${icon('chevron', 'row__chev')}</a>
        <p class="req__for">wants to join <a href="#/invite/${inv.id}">${esc(inv.title)}</a></p>
        ${r.note ? `<blockquote class="req__note">${esc(r.note)}</blockquote>` : ''}
        ${u.interests.length ? `<div class="req__shared">${u.interests.slice(0, 3).map((x) => `<span class="tag tag--soft">${esc(x)}</span>`).join('')}</div>` : ''}
        <div class="req__actions">
          <button type="button" class="btn btn--quiet" data-respond="${r.id}" data-ok="0">Decline</button>
          <button type="button" class="btn btn--primary" data-respond="${r.id}" data-ok="1">${icon('check')}Confirm</button>
        </div>
      </article>`;
    }).join('');
    const waiting = p.waiting.map((r) => {
      const inv = sel.invite(r.inviteId); const host = sel.user(inv.hostId);
      return `<div class="sent">${EV.ui.row(inv, { extra: `<span class="row__tags">${EV.ui.tag(`Waiting for ${host.name}`, 'tag--wait', 'clock')}</span>` })}
        <button type="button" class="linkbtn sent__withdraw" data-withdraw="${r.id}">Withdraw request</button></div>`;
    }).join('');
    const declined = p.declined.map((r) => EV.ui.row(sel.invite(r.inviteId), { extra: `<span class="row__tags">${EV.ui.tag('Not this time', 'tag--muted')}</span>` })).join('');
    if (!received && !waiting && !declined) {
      return EV.ui.empty({ title: 'No requests right now', body: 'When someone asks to join your plan, or you ask to join one, it shows up here.', action: '<a class="btn btn--primary" href="#/home">Find a plan</a>', art: 'bell' });
    }
    return `
      <h2 class="section-title">Waiting for you ${p.received.length ? `<span class="seg__n">${p.received.length}</span>` : ''}</h2>
      ${received || '<p class="section-note">No one is waiting for your answer.</p>'}
      <h2 class="section-title">Waiting on hosts</h2>
      ${waiting ? `<div class="rows">${waiting}</div>` : '<p class="section-note">Requests you send to join other plans show up here until the host answers.</p>'}
      ${declined ? `<details class="declined"><summary>Not this time (${p.declined.length})</summary><div class="rows">${declined}</div></details>` : ''}`;
  }

  /* ---------- Hosting ---------- */
  function hosting(p) {
    if (!p.hosting.length) return EV.ui.empty({ title: 'You’re not hosting anything yet', body: 'Post a plan with a time and a place. People ask to join and you choose who comes.', action: '<a class="btn btn--primary" href="#/create">Post a plan</a>', art: 'create' });
    return `<div class="rows">${p.hosting.map((i) => {
      const pending = sel.pendingFor(i.id).length;
      return EV.ui.row(i, { extra: `<span class="row__tags">${pending ? EV.ui.tag(plural(pending, 'request'), 'tag--hot') : ''}${EV.ui.tag(i.mode === 'dating' ? (i.participants.length ? 'Confirmed' : 'One-to-one') : `${i.participants.length} of ${i.maxParticipants} confirmed`, 'tag--soft')}${i.audience === 'verified' ? EV.ui.tag('Verified only', 'tag--soft', 'shield') : ''}</span>` });
    }).join('')}</div>
    <a class="btn btn--outline btn--block plans__post" href="#/create">${icon('create')}Post another plan</a>`;
  }

  function past(p) {
    if (!p.past.length) return EV.ui.empty({ title: 'Nothing here yet', body: 'Plans you went to or hosted end up here after they happen.', art: 'clock' });
    const c = EV.store.get().checkins;
    return `<div class="rows">${p.past.map((i) => EV.ui.row(i) + (c[i.id]
      ? `<p class="checkin checkin--done">${icon('check')}${c[i.id] === 'yes' ? 'You met up. Thanks for telling us.' : 'Noted, it didn’t happen. Thanks for telling us.'}</p>`
      : `<div class="checkin"><span>Did this plan happen?</span><button type="button" class="btn btn--sm btn--quiet" data-checkin="${i.id}" data-v="0">No</button><button type="button" class="btn btn--sm btn--dark" data-checkin="${i.id}" data-v="1">Yes, we met</button></div>`)).join('')}</div>`;
  }

  EV.screens.plans = {
    live: true,
    render([tab = 'upcoming']) {
      if (!sel.isAuthed()) {
        return `<section class="page-head"><h1 class="page-title">My Plans</h1></section>
          ${EV.ui.empty({ title: 'Your plans live here', body: 'Sign in to keep track of plans you host, requests you send and the chats that open once you’re confirmed.', action: '<button type="button" class="btn btn--primary" data-act="signin">Sign in</button>', art: 'plans' })}`;
      }
      const p = sel.plans();
      const views = { upcoming, requests, hosting, past };
      const active = views[tab] ? tab : 'upcoming';
      const unread = p.chats.reduce((n, c) => n + (sel.chatClosed(c.invite) ? 0 : c.unread), 0);
      const counts = { upcoming: unread, requests: p.received.length };
      return `
        <section class="page-head"><h1 class="page-title">My Plans</h1></section>
        <nav class="seg seg--tabs plans__tabs" aria-label="My Plans sections">
          ${TABS.map(([id, l]) => `<a class="seg__btn ${active === id ? 'is-active' : ''}" href="#/plans/${id}" ${active === id ? 'aria-current="page"' : ''}>${l}${counts[id] ? `<span class="seg__n">${counts[id]}</span>` : ''}</a>`).join('')}
        </nav>
        <div class="plans-body">${views[active](p)}</div>`;
    },
    mount(el) {
      el.querySelectorAll('[data-respond]').forEach((b) => b.addEventListener('click', async () => {
        const ok = b.dataset.ok === '1';
        const card = b.closest('.req'); card.classList.add('is-leaving');
        try {
          const r = await EV.api.invites.respond(b.dataset.respond, ok);
          const u = sel.user(r.userId);
          EV.ui.toast(ok ? `${u.name} is confirmed. Your chat is open.` : `Request declined. ${u.name} will see “Not this time”.`, ok ? { link: `#/chat/${r.inviteId}` } : {});
        } catch (ex) { card.classList.remove('is-leaving'); EV.ui.toast(ex.message); }
      }));
      el.querySelectorAll('[data-withdraw]').forEach((b) => b.addEventListener('click', async () => {
        const ok = await EV.ui.confirm({ title: 'Withdraw this request?', body: 'The host won’t see it any more. You can ask again later.', confirmLabel: 'Withdraw', tone: 'dark' });
        if (!ok) return;
        await EV.api.invites.cancelRequest(b.dataset.withdraw); EV.ui.toast('Request withdrawn.');
      }));
      el.querySelectorAll('[data-checkin]').forEach((b) => b.addEventListener('click', () => EV.api.profile.checkIn(b.dataset.checkin, b.dataset.v === '1')));
      el.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault();
        const target = document.getElementById(`day-${a.dataset.jump}`);
        if (target) target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      }));
    },
  };
})(window.EV = window.EV || {});
