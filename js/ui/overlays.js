/* Bottom sheets (dialogs on desktop), toasts and the account menu. */
(function (EV) {
  'use strict';
  const { esc } = EV.util;
  const { icon } = EV.icons;

  /* ---------- Sheet ---------- */
  let current = null;

  function openSheet({ html, label = 'Dialog', onMount, onClose, size = '' }) {
    if (current) closeSheet(true);
    const root = document.getElementById('sheet-root');
    const lastFocus = document.activeElement;
    root.innerHTML = `
      <div class="sheet-backdrop" data-sheet-close></div>
      <section class="sheet ${size}" role="dialog" aria-modal="true" aria-label="${esc(label)}">
        <span class="sheet__grip" aria-hidden="true"></span>
        <button type="button" class="iconbtn sheet__close" data-sheet-close aria-label="Close">${icon('close')}</button>
        <div class="sheet__content"></div>
      </section>`;
    const el = root.querySelector('.sheet');
    const content = el.querySelector('.sheet__content');
    const api = {
      el, content,
      set(innerHtml) { content.innerHTML = innerHtml; focusFirst(content); },
      close: () => closeSheet(false),
    };
    current = { root, onClose, lastFocus, api };
    document.body.classList.add('has-sheet');
    root.querySelectorAll('[data-sheet-close]').forEach((b) => b.addEventListener('click', () => closeSheet(false)));
    content.innerHTML = html;
    requestAnimationFrame(() => root.classList.add('is-open'));
    enableDrag(el);
    if (onMount) onMount(api);
    focusFirst(content);
    return api;
  }

  /* Drag down to dismiss (mobile). A quick flick is enough: velocity counts, not just distance.
     Dragging up past the top meets increasing resistance instead of a wall. */
  function enableDrag(el) {
    const mobile = () => window.matchMedia('(max-width: 699px)').matches;
    let startY = 0; let startT = 0; let dy = 0; let dragging = false; let tracking = false; let touchId = null;

    function begin(y, id) { if (!mobile()) return; startY = y; startT = Date.now(); dy = 0; tracking = true; dragging = false; touchId = id; }
    function move(y, e) {
      if (!tracking) return;
      const raw = y - startY;
      if (!dragging) {
        if (raw > 6 && el.scrollTop <= 0) { dragging = true; el.classList.add('is-dragging'); startY = y; return; }
        if (Math.abs(raw) > 6) tracking = false; // the user is scrolling the sheet's content
        return;
      }
      if (e && e.cancelable) e.preventDefault();
      dy = raw >= 0 ? raw : -Math.pow(-raw, 0.6); // friction above the resting position
      el.style.transform = `translateY(${dy}px)`;
    }
    function end() {
      if (!tracking) return;
      tracking = false;
      if (!dragging) return;
      dragging = false;
      const velocity = Math.abs(dy) / Math.max(1, Date.now() - startT);
      el.classList.remove('is-dragging');
      el.style.transform = '';
      if (dy > 120 || (dy > 20 && velocity > 0.11)) closeSheet(false);
    }

    el.addEventListener('touchstart', (e) => { if (e.touches.length === 1) begin(e.touches[0].clientY, e.touches[0].identifier); }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      const t = [...e.touches].find((x) => x.identifier === touchId); // ignore a second finger
      if (t) move(t.clientY, e);
    }, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    // Mouse: drag the grip.
    const grip = el.querySelector('.sheet__grip');
    grip.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      begin(e.clientY, null); grip.setPointerCapture(e.pointerId);
      const mv = (ev) => move(ev.clientY + (dragging ? 0 : 7), ev);
      const up = () => { end(); grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); };
      grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up);
    });
  }

  function focusFirst(scope) {
    const target = scope.querySelector('[autofocus], input:not([type=hidden]), textarea, button.btn--primary, button, a[href]');
    if (target) setTimeout(() => target.focus({ preventScroll: true }), 60);
  }

  function closeSheet(silent) {
    if (!current) return;
    const { root, onClose, lastFocus } = current;
    current = null;
    root.classList.remove('is-open');
    document.body.classList.remove('has-sheet');
    setTimeout(() => { if (!current) root.innerHTML = ''; }, 260);
    if (!silent && onClose) onClose();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (current) closeSheet(false); else closeMenu(); }
  });

  /* ---------- Toast ---------- */
  function toast(text, { link, tone = '' } = {}) {
    const root = document.getElementById('toast-root');
    const el = document.createElement(link ? 'a' : 'div');
    el.className = `toast ${tone}`;
    if (link) el.href = link;
    el.innerHTML = `<span class="toast__dot"></span><span>${esc(text)}</span>${link ? icon('chevron') : ''}`;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    const remove = () => { el.classList.remove('is-in'); setTimeout(() => el.remove(), 300); };
    el.addEventListener('click', remove);
    setTimeout(remove, 4600);
    while (root.children.length > 3) root.firstChild.remove();
  }

  /* ---------- Account menu (popover anchored to the top-right button) ---------- */
  let menuEl = null;
  function openMenu(anchor, html) {
    closeMenu();
    menuEl = document.createElement('div');
    menuEl.className = 'menu';
    menuEl.setAttribute('role', 'menu');
    menuEl.innerHTML = html;
    document.body.appendChild(menuEl);
    const r = anchor.getBoundingClientRect();
    menuEl.style.top = `${r.bottom + 8}px`;
    menuEl.style.right = `${Math.max(12, window.innerWidth - r.right)}px`;
    requestAnimationFrame(() => menuEl && menuEl.classList.add('is-open'));
    setTimeout(() => document.addEventListener('click', outside, { once: true }), 0);
    const first = menuEl.querySelector('a,button'); if (first) first.focus();
  }
  function outside(e) { if (menuEl && !menuEl.contains(e.target)) closeMenu(); else if (menuEl) setTimeout(() => document.addEventListener('click', outside, { once: true }), 0); }
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }

  /* ---------- Confirm (small sheet) ---------- */
  function confirm({ title, body = '', confirmLabel = 'Confirm', tone = 'primary' }) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      openSheet({
        label: title, size: 'sheet--small',
        html: `<div class="confirm"><h2 class="sheet__title">${esc(title)}</h2>${body ? `<p class="sheet__lead">${esc(body)}</p>` : ''}
          <div class="confirm__actions"><button type="button" class="btn btn--quiet" data-c="no">Keep it</button><button type="button" class="btn btn--${tone}" data-c="yes">${esc(confirmLabel)}</button></div></div>`,
        onMount(api) {
          api.content.querySelector('[data-c=yes]').addEventListener('click', () => { finish(true); api.close(); });
          api.content.querySelector('[data-c=no]').addEventListener('click', () => { finish(false); api.close(); });
        },
        onClose: () => finish(false),
      });
    });
  }

  EV.ui = Object.assign(EV.ui || {}, { sheet: { open: openSheet, close: () => closeSheet(false) }, toast, menu: { open: openMenu, close: closeMenu }, confirm });
})(window.EV = window.EV || {});
