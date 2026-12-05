/* Create: publish an invitation in three short steps. Anyone can fill it in; signing in is asked for at publish time. */
(function (EV) {
  'use strict';
  const { esc, toInputParts, fromInputParts, fmt } = EV.util;
  const { icon } = EV.icons;
  const C = EV.catalog;
  const STEPS = ['What', 'When & where', 'Details'];
  const TIMES = [['10:00', 'Morning'], ['13:00', 'Lunch'], ['16:00', 'Afternoon'], ['19:00', 'Aperitivo'], ['21:00', 'Evening']];

  function fresh() {
    const start = toInputParts(EV.util.atDay(2, '19:00'));
    return { mode: EV.store.get().mode, category: '', title: '', cover: '', coverIndex: 0, date: start.date, time: start.time, otherDate: false, area: '', venue: '', mood: [], maxParticipants: 3, description: '', audience: 'everyone' };
  }
  let draft = null;
  let step = 0;
  let published = null; // id of the plan just published, for the success view

  const coverOf = (d) => d.cover || (d.category ? C.coverFor(d.category, d.coverIndex) : '');

  function toInvite(d) {
    return { mode: d.mode, category: d.category, title: d.title, description: d.description, cover: coverOf(d), area: d.area, venue: d.venue, startsAt: fromInputParts(d.date, d.time), mood: d.mood, maxParticipants: d.mode === 'dating' ? 1 : d.maxParticipants, audience: d.audience };
  }

  /** Client-side check per step, so problems surface where they can be fixed. */
  function problem(d, s) {
    if (s === 0) {
      if (!d.category) return 'Pick an activity.';
      if (d.title.trim().length < 4) return 'Give your plan a title (at least 4 characters).';
    }
    if (s === 1) {
      const at = fromInputParts(d.date, d.time);
      if (!at) return 'Set a date and a time.';
      if (new Date(at).getTime() < Date.now() + 30 * 6e4) return 'Pick a time at least 30 minutes from now.';
      if (!d.area) return 'Choose the area of Milan.';
    }
    return null;
  }

  function success() {
    const inv = EV.select.invite(published);
    if (!inv) { published = null; return EV.screens.create.render(); }
    return `
      <section class="done">
        <span class="done__badge">${icon('check')}</span>
        <h1 class="page-title">Your plan is live</h1>
        <p class="page-sub">People in ${esc(C.MODES[inv.mode].label)} can see it and ask to join. You choose who comes, and the chat opens once you confirm someone.</p>
        <div class="done__ticket">${EV.ui.ticket(inv)}</div>
        <div class="done__actions">
          <a class="btn btn--primary btn--lg" href="#/plans/hosting">Manage in My Plans</a>
          <button type="button" class="btn btn--quiet btn--lg" data-another>Post another plan</button>
        </div>
      </section>`;
  }

  function days() {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = EV.util.atDay(i, '12:00');
      const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${fmt.weekday(iso)} ${fmt.dayNum(iso)}`;
      return [toInputParts(iso).date, label];
    });
  }

  function stepWhat(d) {
    const ideas = d.category ? C.TITLE_IDEAS[d.category] : [];
    return `
      <fieldset class="block">
        <legend class="block__title">Who is it for?</legend>
        <div class="seg seg--tabs" role="radiogroup">
          ${[['friendship', 'Friendship', 'users'], ['dating', 'Dating', 'heart']].map(([v, l, ic]) => `<button type="button" role="radio" aria-checked="${d.mode === v}" class="seg__btn ${d.mode === v ? 'is-active' : ''}" data-mode-pick="${v}">${icon(ic)}${l}</button>`).join('')}
        </div>
        <p class="hint create__modehint">${d.mode === 'dating' ? 'A one-to-one date. Shown to people whose preferences match yours.' : 'New friends, in a small group or one-to-one.'}</p>
      </fieldset>
      <fieldset class="block">
        <legend class="block__title">Activity</legend>
        <div class="cat-pick">${C.CATEGORIES.map((c) => `
          <label class="cat-pick__opt"><input type="radio" name="category" value="${c.id}" ${d.category === c.id ? 'checked' : ''}>
            <span class="cat-pick__tile media">${EV.ui.img(C.coverFor(c.id), '')}<span>${esc(c.label)}</span></span></label>`).join('')}
        </div>
      </fieldset>
      <div class="block">
        <label class="field"><span class="block__title">Title</span>
          <input id="create-title" class="input input--lg" name="title" maxlength="60" value="${esc(d.title)}" placeholder="What’s the plan?" autocomplete="off" enterkeyhint="next"></label>
        ${ideas.length ? `<div class="chips chips--scroll" aria-label="Title ideas">${ideas.map((t) => `<button type="button" class="chip" data-idea="${esc(t)}">${icon('spark')}${esc(t)}</button>`).join('')}</div>` : ''}
      </div>
      ${d.category ? `
      <fieldset class="block">
        <legend class="block__title">Cover</legend>
        <div class="cover-pick">
          ${C.categoryById(d.category).covers.map((_, i) => `<button type="button" class="cover-pick__opt media ${!d.cover && d.coverIndex === i ? 'is-active' : ''}" data-cover="${i}" aria-label="Cover ${i + 1}" aria-pressed="${!d.cover && d.coverIndex === i}">${EV.ui.img(C.coverFor(d.category, i), '')}</button>`).join('')}
          <label class="cover-pick__opt cover-pick__upload media ${d.cover ? 'is-active' : ''}">${d.cover ? `<img src="${esc(d.cover)}" alt="Your cover">` : `${icon('image')}<span>Upload</span>`}
            <input type="file" accept="image/*" name="coverUpload" class="sr-only"></label>
        </div>
      </fieldset>` : ''}`;
  }

  function stepWhere(d) {
    const list = days();
    const inWeek = list.some(([v]) => v === d.date);
    const min = toInputParts(new Date().toISOString()).date;
    return `
      <fieldset class="block">
        <legend class="block__title">Day</legend>
        <div class="chips chips--scroll">
          ${list.map(([v, l]) => EV.ui.chip(l, { active: !d.otherDate && d.date === v, attrs: `data-day="${v}"` })).join('')}
          ${EV.ui.chip('Another date', { active: d.otherDate || !inWeek, attrs: 'data-day="other"', iconName: 'plans' })}
        </div>
        ${d.otherDate || !inWeek ? `<label class="field create__date"><span class="field__label">Date</span><input class="input" type="date" name="date" min="${min}" value="${esc(d.date)}"></label>` : ''}
      </fieldset>
      <fieldset class="block">
        <legend class="block__title">Time</legend>
        <div class="timepick">
          ${TIMES.map(([v, l]) => `<button type="button" class="timepick__opt ${d.time === v ? 'is-active' : ''}" data-time="${v}" aria-pressed="${d.time === v}"><b class="num">${v}</b><span>${l}</span></button>`).join('')}
          <label class="timepick__opt timepick__custom ${TIMES.some(([v]) => v === d.time) ? '' : 'is-active'}"><span class="sr-only">Custom time</span><input type="time" name="time" value="${esc(d.time)}" step="900"><span>Other</span></label>
        </div>
      </fieldset>
      <fieldset class="block">
        <legend class="block__title">Area</legend>
        <div class="chips chips--wrap">${C.AREAS.map((a) => EV.ui.chip(a, { active: d.area === a, attrs: `data-area="${esc(a)}"` })).join('')}</div>
      </fieldset>
      <div class="block">
        <label class="field"><span class="block__title">Meeting point <span class="field__opt">optional</span></span>
          <input class="input" name="venue" maxlength="80" value="${esc(d.venue)}" placeholder="e.g. Bar Basso, Via Plinio 39" autocomplete="off"></label>
        <p class="hint">${icon('lock')}Only the area is public. The meeting point is shared with the people you confirm. Pick a public place.</p>
      </div>`;
  }

  function stepDetails(d) {
    const dating = d.mode === 'dating';
    return `
      <fieldset class="block">
        <legend class="block__title">${dating ? 'Format' : 'How many people can join?'}</legend>
        ${dating ? `<p class="oneone">${icon('heart')}<span><b>One-to-one.</b> Dating plans are always for two: you and the person you confirm.</span></p>` : `
        <div class="stepper" role="group" aria-label="People who can join">
          <button type="button" class="iconbtn" data-step="-1" aria-label="Fewer" ${d.maxParticipants <= 1 ? 'disabled' : ''}>${icon('minus')}</button>
          <output class="stepper__value num" name="spots">${d.maxParticipants}</output>
          <button type="button" class="iconbtn" data-step="1" aria-label="More" ${d.maxParticipants >= 12 ? 'disabled' : ''}>${icon('plus')}</button>
          <span class="stepper__note">${d.maxParticipants === 1 ? 'Just you and one other person' : `You plus up to ${d.maxParticipants} people`}</span>
        </div>`}
      </fieldset>
      <fieldset class="block">
        <legend class="block__title">Mood <span class="field__opt">up to 3</span></legend>
        <div class="chips chips--wrap">${C.MOODS.filter((m) => dating || m !== 'Romantic').map((m) => EV.ui.chip(m, { active: d.mood.includes(m), attrs: `data-mood="${esc(m)}"` })).join('')}</div>
      </fieldset>
      <div class="block">
        <label class="field"><span class="block__title">Description <span class="field__opt">optional</span></span>
          <textarea class="input" name="description" rows="4" maxlength="280" placeholder="What will you do, what should people know, any costs?">${esc(d.description)}</textarea>
          <span class="field__count"><span data-count>${d.description.length}</span>/280</span></label>
      </div>
      <fieldset class="block">
        <legend class="block__title">Who can ask to join</legend>
        <label class="switch"><span class="switch__text"><b>Verified members only</b><small>Only people with a verified profile can send you a request.</small></span>
          <input type="checkbox" name="audience" ${d.audience === 'verified' ? 'checked' : ''}></label>
        <p class="hint create__privacy">${icon('shield')}You approve every request. The meeting point and the chat stay hidden until you confirm someone.</p>
      </fieldset>`;
  }

  EV.screens.create = {
    render() {
      if (published) return success();
      if (!draft) { draft = fresh(); step = 0; }
      const d = draft;
      const views = [stepWhat, stepWhere, stepDetails];
      return `
      <form class="create" novalidate>
        <section class="page-head">
          <h1 class="page-title">Post a plan</h1>
        </section>
        <ol class="steps" aria-label="Step ${step + 1} of 3">
          ${STEPS.map((l, i) => `<li class="steps__item ${i < step ? 'is-done' : ''} ${i === step ? 'is-current' : ''}" ${i === step ? 'aria-current="step"' : ''}><button type="button" data-goto="${i}" ${i > step ? 'disabled' : ''}><span class="steps__bar"></span><span class="steps__label">${l}</span></button></li>`).join('')}
        </ol>
        <div class="create__step">${views[step](d)}</div>
        <p class="form-error" role="alert" hidden></p>
        <div class="create__bar">
          ${step > 0 ? `<button type="button" class="btn btn--quiet btn--lg" data-back>${icon('back')}Back</button>` : ''}
          ${step < 2 ? '<button type="submit" class="btn btn--dark btn--lg">Continue</button>'
            : '<button type="button" class="btn btn--outline btn--lg" data-preview>Preview</button><button type="submit" class="btn btn--primary btn--lg">Publish plan</button>'}
        </div>
      </form>`;
    },

    mount(el) {
      if (published) {
        published = null; // the success view shows once; coming back to Create starts a new draft
        const again = el.querySelector('[data-another]');
        if (again) again.addEventListener('click', () => { draft = fresh(); step = 0; EV.router.render(); window.scrollTo(0, 0); });
        return;
      }
      const form = el.querySelector('form');
      const d = draft;
      const rerender = () => EV.router.render({ preserve: true });
      const goStep = (n) => { step = n; EV.router.render({ preserve: false }); window.scrollTo(0, 0); };
      const on = (sel, fn) => form.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));

      form.addEventListener('change', async (e) => {
        const t = e.target;
        if (t.name === 'category') { d.category = t.value; d.cover = d.cover && d.cover.startsWith('data:') ? d.cover : ''; d.coverIndex = 0; rerender(); }
        else if (t.name === 'coverUpload') {
          try { d.cover = await EV.util.compressImage(t.files[0], 1100); rerender(); }
          catch (ex) { showError(form, ex.message); }
        } else if (t.name === 'time') { d.time = t.value; rerender(); }
        else if (t.name === 'date') { d.date = t.value; }
        else if (t.name === 'audience') { d.audience = t.checked ? 'verified' : 'everyone'; }
      });
      form.addEventListener('input', (e) => {
        const t = e.target;
        if (['title', 'venue', 'description'].includes(t.name)) d[t.name] = t.value;
        if (t.name === 'description') form.querySelector('[data-count]').textContent = t.value.length;
      });

      on('[data-mode-pick]', (b) => { d.mode = b.dataset.modePick; if (d.mode === 'friendship') d.mood = d.mood.filter((m) => m !== 'Romantic'); rerender(); });
      on('[data-idea]', (b) => { d.title = b.dataset.idea; const t = form.querySelector('#create-title'); t.value = d.title; t.focus({ preventScroll: true }); });
      on('[data-cover]', (b) => { d.cover = ''; d.coverIndex = Number(b.dataset.cover); rerender(); });
      on('[data-day]', (b) => {
        if (b.dataset.day === 'other') d.otherDate = true; else { d.otherDate = false; d.date = b.dataset.day; }
        rerender();
      });
      on('[data-time]', (b) => { d.time = b.dataset.time; rerender(); });
      on('[data-area]', (b) => { d.area = b.dataset.area; rerender(); });
      on('[data-mood]', (b) => {
        const m = b.dataset.mood;
        if (d.mood.includes(m)) d.mood = d.mood.filter((x) => x !== m);
        else if (d.mood.length < 3) d.mood = [...d.mood, m];
        else { showError(form, 'Pick up to 3 moods. Remove one to choose another.'); return; }
        rerender();
      });
      on('[data-step]', (b) => { d.maxParticipants = EV.util.clamp(d.maxParticipants + Number(b.dataset.step), 1, 12); rerender(); });
      on('[data-goto]', (b) => { const n = Number(b.dataset.goto); if (n < step) goStep(n); });
      on('[data-back]', () => goStep(step - 1));
      on('[data-preview]', () => preview());

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const p = problem(d, step);
        if (p) { showError(form, p); return; }
        if (step < 2) { goStep(step + 1); return; }
        const btn = form.querySelector('[type=submit]');
        try { await EV.auth.requireAuth('Sign in to publish your plan'); } catch (ex) { return; }
        EV.ui.busy(btn, 'Publishing…');
        try {
          const inv = await EV.api.invites.create(toInvite(d));
          published = inv.id; draft = null; step = 0;
          EV.router.render();
          window.scrollTo(0, 0);
          EV.ui.toast('Published. We’ll let you know when someone asks to join.');
        } catch (ex) {
          EV.ui.idle(btn, 'Publish plan');
          const f = document.querySelector('.create'); if (f) showError(f, ex.message);
        }
      });
    },
  };

  function showError(form, msg) {
    const err = form.querySelector('.form-error');
    err.hidden = false; err.textContent = msg;
    err.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function preview() {
    const d = draft;
    const me = EV.select.me();
    const inv = { id: 'preview', hostId: me ? me.id : 'preview', participants: [], createdAt: new Date().toISOString(), ...toInvite(d) };
    inv.title = inv.title || 'Your plan title';
    inv.category = inv.category || 'coffee';
    inv.cover = inv.cover || C.coverFor(inv.category);
    inv.area = inv.area || 'Area';
    inv.startsAt = inv.startsAt || new Date(Date.now() + 2 * EV.util.DAY).toISOString();
    const host = me || { name: 'You', age: '', area: 'Milan' };
    EV.ui.sheet.open({
      label: 'Preview',
      html: `<h2 class="sheet__title">How people will see it</h2><p class="sheet__lead">Your plan in the ${esc(C.MODES[inv.mode].label)} feed.</p><div class="preview">${EV.ui.ticket(inv, { host, preview: true })}</div>`,
    });
  }
})(window.EV = window.EV || {});
