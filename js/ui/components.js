/* Reusable view pieces. Each returns an HTML string; interactions are wired through data-act attributes (see app.js). */
(function (EV) {
  'use strict';
  const { esc, fmt, plural } = EV.util;
  const { icon } = EV.icons;
  const sel = () => EV.select;

  /** Image with graceful fallback: if it fails, the tinted container shows through. */
  const img = (src, alt = '', cls = '', attrs = '') =>
    src ? `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" ${attrs} onerror="this.classList.add('is-broken')">` : '';

  /** First letter as a grapheme (so an emoji or accented initial isn't split). */
  function initial(name) {
    const n = String(name || '?').trim();
    if (window.Intl && Intl.Segmenter) { const it = new Intl.Segmenter().segment(n)[Symbol.iterator]().next(); return (it.value ? it.value.segment : '?').toUpperCase(); }
    return n.charAt(0).toUpperCase();
  }

  function avatar(user, size = 'md', opts = {}) {
    if (!user) return `<span class="avatar avatar--${size}"></span>`;
    const ring = opts.ring ? ' avatar--ring' : '';
    return `<span class="avatar avatar--${size}${ring}" data-initial="${esc(initial(user.name))}">${img(user.photo, '')}</span>`;
  }

  function avatarStack(ids, max = 4) {
    const users = ids.map((id) => sel().user(id)).filter(Boolean);
    const shown = users.slice(0, max);
    const extra = users.length - shown.length;
    return `<span class="stack">${shown.map((u) => avatar(u, 'xs')).join('')}${extra > 0 ? `<span class="stack__more">+${extra}</span>` : ''}</span>`;
  }

  const chip = (label, { active = false, attrs = '', cls = '', iconName = '' } = {}) =>
    `<button type="button" class="chip ${active ? 'is-active' : ''} ${cls}" aria-pressed="${active}" ${attrs}>${iconName ? icon(iconName) : ''}${esc(label)}</button>`;

  const tag = (label, cls = '', iconName = '') => `<span class="tag ${cls}">${iconName ? icon(iconName) : ''}${esc(label)}</span>`;

  /** Real checks get the orange tick; the prototype's simulated check gets a dashed ring and says so. */
  function verified(u) {
    if (!u || !u.verified) return '';
    if (u.verified === 'demo') return `<span class="verified verified--demo" title="Demo verification (simulated, not a real check)" aria-label="Demo verification, simulated">${icon('check')}</span>`;
    return `<span class="verified" title="Photo verified" aria-label="Photo verified">${icon('check')}</span>`;
  }

  function spotsText(inv) {
    if (inv.mode === 'dating') return 'Just the two of you';
    const left = sel().spotsLeft(inv);
    return left === 0 ? 'Full' : `${plural(left, 'spot')} left`;
  }

  /** Who's in and what's open. Groups show the table filling up; dates show a pair. */
  function seats(inv) {
    if (inv.mode === 'dating') {
      const host = sel().user(inv.hostId);
      return `<span class="seats"><span class="seats__row">${avatar(host, 'xs')}<span class="seat seat--open"></span></span>
        <span class="seats__label"><b>Just the two of you</b><span>One-to-one</span></span></span>`;
    }
    const ids = [inv.hostId, ...inv.participants];
    const left = sel().spotsLeft(inv);
    const shownOpen = Math.min(left, 3);
    const people = ids.slice(0, 4).map((id) => avatar(sel().user(id), 'xs')).join('');
    const more = ids.length > 4 ? `<span class="stack__more">+${ids.length - 4}</span>` : '';
    const hot = left === 1;
    return `<span class="seats ${hot ? 'seats--hot' : ''}"><span class="seats__row">${people}${Array.from({ length: shownOpen }).map(() => '<span class="seat seat--open"></span>').join('')}</span>${more}
      <span class="seats__label"><b>${left === 0 ? 'Full' : hot ? 'Last spot' : `${left} spots left`}</b><span>${plural(ids.length, 'person', 'people')} going</span></span></span>`;
  }

  /** Primary action for an invitation, based on the viewer's relation to it. */
  function inviteCta(inv, { block = false, size = '' } = {}) {
    const rel = sel().relation(inv);
    const b = `${block ? ' btn--block' : ''}${size ? ` btn--${size}` : ''}`;
    if (sel().isPast(inv)) return `<span class="btn btn--quiet${b}" aria-disabled="true">Ended</span>`;
    switch (rel) {
      case 'host': {
        const n = sel().pendingFor(inv.id).length;
        return `<a class="btn btn--dark${b}" href="#/invite/${inv.id}">${n ? `Review ${plural(n, 'request')}` : 'Manage plan'}</a>`;
      }
      case 'going': return `<a class="btn btn--dark${b}" href="#/chat/${inv.id}">${icon('chat')}Open chat</a>`;
      case 'pending': return `<a class="btn btn--soft${b}" href="#/invite/${inv.id}">${icon('clock')}Requested</a>`;
      case 'declined': return `<span class="btn btn--quiet${b}" aria-disabled="true">Not this time</span>`;
      default:
        if (sel().isFull(inv)) return `<span class="btn btn--quiet${b}" aria-disabled="true">Full</span>`;
        if (!sel().canRequest(inv)) return `<button type="button" class="btn btn--soft${b}" data-act="verify">${icon('shield')}Verify to join</button>`;
        return `<button type="button" class="btn btn--primary${b}" data-act="request-join" data-id="${inv.id}">Ask to join</button>`;
    }
  }

  function datebox(inv, cls = '') {
    return `<div class="datebox ${inv.mode === 'dating' ? 'datebox--dating' : ''} ${cls}" aria-hidden="true">
      <span class="datebox__wd">${esc(fmt.weekday(inv.startsAt))}</span><span class="datebox__d">${fmt.dayNum(inv.startsAt)}</span><span class="datebox__m">${esc(fmt.month(inv.startsAt))}</span></div>`;
  }

  /** The signature feed card: the experience leads, the host signs it. */
  function ticket(inv, { host: hostOverride, preview = false } = {}) {
    const host = hostOverride || sel().user(inv.hostId) || { name: 'Someone', age: '', area: '' };
    const cat = EV.catalog.categoryById(inv.category);
    const rel = preview ? 'none' : sel().relation(inv);
    const me = sel().me();
    const isMe = me && host.id === me.id;
    return `
    <article class="ticket" data-rel="${rel}" aria-label="${esc(inv.title)}">
      <a class="ticket__media media" href="#/invite/${inv.id}" data-morph="${inv.id}" tabindex="-1" aria-hidden="true">
        ${img(inv.cover, '')}
        <span class="ticket__labels">${tag(cat.label, 'tag--glass')}${inv.mood[0] ? tag(inv.mood[0], 'tag--glass') : ''}${inv.audience === 'verified' ? tag('Verified only', 'tag--glass', 'shield') : ''}</span>
        ${rel === 'going' || rel === 'host' ? `<span class="stamp">${rel === 'host' ? 'Hosting' : 'Going'}</span>` : ''}
      </a>
      <div class="ticket__body">
        <a href="#/invite/${inv.id}" class="ticket__title-link" data-morph="${inv.id}"><h3 class="ticket__title">${esc(inv.title)}</h3></a>
        <a class="byline" href="${host.id ? `#/user/${host.id}` : '#/profile'}">${avatar(host, 'xs')}<span class="byline__text"><span>${isMe ? '<b>You’re hosting</b>' : `<b>${esc(host.name)}</b>${host.age ? `, ${host.age}` : ''}`}</span>${verified(host)}</span><small>${preview ? 'just now' : `${fmt.ago(inv.createdAt)} ago`}</small></a>
        ${inv.description ? `<p class="ticket__desc">${esc(inv.description)}</p>` : ''}
      </div>
      <div class="ticket__stub">
        ${datebox(inv)}
        <div class="stub__meta">
          <span class="stub__time">${esc(fmt.relDay(inv.startsAt))}, ${esc(fmt.time(inv.startsAt))}</span>
          <span class="stub__place">${icon('pin')}${esc(inv.area)}</span>
        </div>
        <div class="stub__foot">
          ${seats(inv)}
          ${preview ? '<span class="btn btn--primary" aria-disabled="true">Ask to join</span>' : inviteCta(inv)}
        </div>
      </div>
    </article>`;
  }

  /** Compact recommendation card for the "Picked for you" rail. */
  function pick({ invite: inv, reason }) {
    return `
    <a class="pick media" href="#/invite/${inv.id}" data-morph="${inv.id}">
      ${img(inv.cover, '')}
      <span class="pick__reason">${tag(reason, 'tag--glass', 'spark')}</span>
      <span class="pick__body">
        <span class="pick__title">${esc(inv.title)}</span>
        <span class="pick__meta">${icon('clock')}${esc(fmt.relDay(inv.startsAt))}, ${esc(fmt.time(inv.startsAt))}</span>
        <span class="pick__meta">${icon('pin')}${esc(inv.area)}${inv.mode === 'friendship' ? `<span class="row__sep"></span>${esc(spotsText(inv))}` : ''}</span>
      </span>
    </a>`;
  }

  /** Compact horizontal row used in Explore results and My Plans. */
  function row(inv, { extra = '', href } = {}) {
    const host = sel().user(inv.hostId) || {};
    return `
    <a class="row" href="${href || `#/invite/${inv.id}`}">
      <span class="row__media media">${img(inv.cover, '')}</span>
      <span class="row__body">
        <span class="row__title">${esc(inv.title)}</span>
        <span class="row__meta">${icon('clock')}${esc(fmt.when(inv.startsAt))}</span>
        <span class="row__meta">${icon('pin')}${esc(inv.area)}<span class="row__sep"></span>${avatar(host, 'xxs')}<span class="row__trunc" title="${esc(host.name || '')}">${esc(host.name || '')}</span></span>
        ${extra}
      </span>
      ${icon('chevron', 'row__chev')}
    </a>`;
  }

  function personCard(u, shared = [], next = null) {
    return `
    <a class="person" href="#/user/${u.id}">
      <span class="person__photo media">${img(u.photos[0] || u.photo, '')}<span class="person__avatar">${avatar(u, 'lg', { ring: true })}</span></span>
      <span class="person__body">
        <span class="person__name"><span>${esc(u.name)}, ${u.age}</span>${verified(u)}</span>
        <span class="person__area">${icon('pin')}${esc(u.area)}</span>
        <span class="person__shared">${shared.length ? `You both like ${esc(shared.slice(0, 2).join(' and '))}` : esc(u.interests.slice(0, 2).join(', '))}</span>
        ${next ? `<span class="person__next"><b>${esc(next.title)}</b>${esc(fmt.when(next.startsAt))}</span>` : ''}
      </span>
    </a>`;
  }

  function empty({ title, body = '', action = '', art = 'ticket' }) {
    return `<div class="empty"><span class="empty__art">${icon(art)}</span><h3 class="empty__title">${esc(title)}</h3>${body ? `<p class="empty__body">${esc(body)}</p>` : ''}${action}</div>`;
  }

  const backBar = (title = '', right = '') => `
    <div class="backbar">
      <button type="button" class="iconbtn" data-act="back" aria-label="Go back">${icon('back')}</button>
      <span class="backbar__title">${esc(title)}</span>
      <span class="backbar__right">${right}</span>
    </div>`;

  EV.ui = Object.assign(EV.ui || {}, { img, avatar, avatarStack, chip, tag, verified, spotsText, seats, inviteCta, datebox, ticket, pick, row, personCard, empty, backBar });
})(window.EV = window.EV || {});
