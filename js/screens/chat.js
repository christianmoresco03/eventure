/* Private chat for a confirmed plan. Opens on confirmation, closes 3 days after the plan. */
(function (EV) {
  'use strict';
  const { esc, fmt, plural } = EV.util;
  const { icon } = EV.icons;
  const sel = EV.select;

  function messagesHtml(inv) {
    const me = sel.me();
    let lastDay = '';
    return sel.messages(inv.id).map((m) => {
      const day = fmt.relDay(m.at);
      const divider = day !== lastDay ? `<div class="msg-day">${esc(day)}</div>` : '';
      lastDay = day;
      if (m.from === 'system') return `${divider}<div class="msg-system">${icon('lock')}${esc(m.text)}</div>`;
      const mine = m.from === me.id; const u = sel.user(m.from) || { name: '?' };
      return `${divider}<div class="msg ${mine ? 'msg--me' : ''}">
        ${mine ? '' : `<a href="#/user/${u.id}" class="msg__avatar">${EV.ui.avatar(u, 'sm')}</a>`}
        <div class="msg__bubble">${mine ? '' : `<span class="msg__name">${esc(u.name)}</span>`}${esc(m.text)}<span class="msg__time">${fmt.time(m.at)}</span></div>
      </div>`;
    }).join('');
  }

  function scrollDown(smooth) {
    const list = document.querySelector('.chat__list');
    if (list) list.lastElementChild && list.lastElementChild.scrollIntoView({ block: 'end', behavior: smooth ? 'smooth' : 'auto' });
    window.scrollTo({ top: document.body.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  }

  EV.screens.chat = {
    hideTabbar: true,
    render([id]) {
      const inv = sel.invite(id);
      if (!sel.isAuthed()) return `${EV.ui.backBar('Chat')}${EV.ui.empty({ title: 'Sign in to see your chats', action: '<button type="button" class="btn btn--primary" data-act="signin">Sign in</button>', art: 'chat' })}`;
      if (!inv || !sel.chatUnlocked(inv)) {
        return `${EV.ui.backBar('Chat')}${EV.ui.empty({ title: 'This chat isn’t open', body: 'Chats unlock when the host confirms you for a plan.', action: '<a class="btn btn--primary" href="#/plans">Go to My Plans</a>', art: 'lock' })}`;
      }
      const closed = sel.chatClosed(inv);
      const people = [inv.hostId, ...inv.participants].map((p) => sel.user(p)).filter(Boolean);
      const others = people.filter((u) => u.id !== sel.me().id);
      const placeholder = others.length === 1 ? `Message ${others[0].name}` : 'Message the group';
      return `
      <div class="chat">
        <header class="chat__head">
          <button type="button" class="iconbtn" data-act="back" aria-label="Go back">${icon('back')}</button>
          <a class="chat__plan" href="#/invite/${inv.id}">
            <span class="chat__thumb media">${EV.ui.img(inv.cover, '')}</span>
            <span><b>${esc(inv.title)}</b><small>${esc(fmt.when(inv.startsAt))}, ${esc(inv.area)}</small></span>
          </a>
          ${EV.ui.avatarStack(people.map((u) => u.id), 3)}
        </header>
        <div class="chat__pinned">
          ${icon('pin')}<span>${esc(inv.venue || inv.area)}</span>
          <span class="chat__people">${plural(people.length, 'person', 'people')}</span>
        </div>
        <div class="chat__list" aria-live="polite">${messagesHtml(inv)}</div>
        ${closed ? `<p class="chat__closed">${icon('lock')}This chat closed 3 days after the plan. Met someone you clicked with? Look out for their next plan.</p>` : `
        <form class="chat__composer" autocomplete="off">
          <label class="sr-only" for="chat-input">Message</label>
          <input id="chat-input" class="input" name="text" placeholder="${esc(placeholder)}" maxlength="1000">
          <button type="submit" class="sendbtn" aria-label="Send">${icon('send')}</button>
        </form>
        <p class="chat__expiry">Open until ${esc(sel.chatClosesAt(inv).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }))}</p>`}
      </div>`;
    },
    mount(el, [id]) {
      const form = el.querySelector('.chat__composer');
      EV.api.chat.markRead(id);
      requestAnimationFrame(() => scrollDown(false));
      if (!form) return;
      const input = form.text;
      if (window.matchMedia('(min-width: 900px)').matches) input.focus();
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = input.value; if (!text.trim()) return;
        input.value = '';
        try { await EV.api.chat.send(id, text); } catch (ex) { input.value = text; EV.ui.toast(ex.message); }
      });
    },
    /** Append new messages without touching the composer. */
    update(el, [id], meta) {
      const inv = sel.invite(id);
      const list = el.querySelector('.chat__list');
      if (!inv || !list) { EV.router.render({ preserve: true }); return; }
      list.innerHTML = messagesHtml(inv);
      if (meta.message === id) {
        const last = list.lastElementChild;
        if (last) last.classList.add('is-new');
        EV.api.chat.markRead(id); scrollDown(true);
      }
      EV.app.syncChrome(EV.screens.chat);
    },
  };
})(window.EV = window.EV || {});
