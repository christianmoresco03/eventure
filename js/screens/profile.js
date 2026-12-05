/* Profile: your own profile (view + edit). Other people's profiles live in user.js. */
(function (EV) {
  'use strict';
  const { esc } = EV.util;
  const { icon } = EV.icons;
  const C = EV.catalog;
  const sel = EV.select;

  /** Shared profile layout, used for you and for other people. */
  function profileView(u, { own = false } = {}) {
    const hosted = sel.hostedBy(u.id);
    const me = sel.me();
    const photos = [u.photo, ...(u.photos || [])].filter(Boolean);
    const modes = (u.modes || []).map((m) => C.MODES[m].label);
    return `
      <section class="profile">
        <div class="profile__cover media">${EV.ui.img((u.photos || [])[0], '')}</div>
        <div class="profile__head">
          ${EV.ui.avatar(u, 'xl', { ring: true })}
          <div class="profile__id">
            <h1 class="profile__name">${esc(u.name)}${u.age ? `, ${u.age}` : ''}${EV.ui.verified(u)}</h1>
            <p class="profile__area">${icon('pin')}${esc(u.area || 'Milan')}</p>
          </div>
          ${own ? `<a class="btn btn--outline btn--sm profile__edit" href="#/profile/edit">${icon('edit')}Edit profile</a>` : ''}
        </div>
        ${u.bio ? `<p class="profile__bio">${esc(u.bio)}</p>` : own ? `<p class="profile__bio profile__bio--empty"><a href="#/profile/edit">Add a short bio</a> so hosts know who’s asking.</p>` : ''}
        <dl class="profile__stats">
          <div><dt>Hosted</dt><dd>${u.stats ? u.stats.hosted : 0}</dd></div>
          <div><dt>Joined</dt><dd>${u.stats ? u.stats.joined : 0}</dd></div>
          <div><dt>Open to</dt><dd class="profile__modes">${modes.map((m) => `<span>${esc(m)}</span>`).join('')}</dd></div>
        </dl>
        ${own ? verifyCard(u) : ''}
        ${(u.prompts || []).filter((p) => p.a).length ? `<div class="prompts">${u.prompts.filter((p) => p.a).map((p) => `<figure class="prompt"><figcaption>${esc(p.q)}</figcaption><blockquote>${esc(p.a)}</blockquote></figure>`).join('')}</div>`
          : own ? `<a class="prompt prompt--empty" href="#/profile/edit">${icon('spark')}<span><b>Add a prompt</b>Two short answers give hosts a feel for who you are.</span></a>` : ''}
        ${u.interests && u.interests.length ? `<h2 class="section-title">Into</h2><div class="chips chips--wrap chips--static">${u.interests.map((x) => `<span class="chip ${me && !own && me.interests.includes(x) ? 'chip--match' : ''}">${esc(x)}</span>`).join('')}</div>` : ''}
        ${photos.length > 1 ? `<h2 class="section-title">Photos</h2><div class="gallery">${photos.map((p) => `<span class="gallery__item media">${EV.ui.img(p, '')}</span>`).join('')}</div>` : ''}
        <h2 class="section-title">${own ? 'Your plans' : `${esc(u.name)}’s plans`}</h2>
        ${hosted.length ? `<div class="rows">${hosted.map((i) => EV.ui.row(i, { extra: `<span class="row__tags">${EV.ui.tag(C.MODES[i.mode].label, 'tag--soft')}</span>` })).join('')}</div>`
          : `<p class="section-note">${own ? 'Plans you post show up here.' : `${esc(u.name)} has no upcoming plans right now.`}</p>`}
        ${own ? safety() : ''}
      </section>`;
  }

  function verifyCard(u) {
    if (u.verified === true) return '';
    if (u.verified === 'demo') return `<p class="verify-card verify-card--done">${icon('shield')}<span><b>Demo verification</b>Simulated in this prototype. A real check would review your selfie before showing a solid tick.</span></p>`;
    return `<div class="verify-card">${icon('shield')}<span><b>Verify your profile</b>A selfie check adds a tick and lets you join verified-only plans.</span><button type="button" class="btn btn--dark btn--sm" data-act="verify">Verify</button></div>`;
  }

  function safety() {
    const blocked = sel.blockedUsers();
    return `
      <h2 class="section-title" id="safety">Privacy and safety</h2>
      <ul class="settings">
        <li>${icon('lock')}<span><b>Meeting points</b>Only people you confirm see the exact place of your plans.</span></li>
        <li>${icon('chat')}<span><b>Chats</b>Open only between confirmed people, and close 3 days after the plan.</span></li>
        <li>${icon('shield')}<span><b>Who can ask to join</b>Choose “Verified members only” when you post a plan.</span></li>
      </ul>
      <h3 class="subhead">Blocked people</h3>
      ${blocked.length ? `<div class="blocked">${blocked.map((b) => `<div class="blocked__row">${EV.ui.avatar(b, 'sm')}<span>${esc(b.name)}</span><button type="button" class="btn btn--quiet btn--sm" data-unblock="${b.id}">Unblock</button></div>`).join('')}</div>`
        : '<p class="section-note">No one. If you block someone, you stop seeing each other’s plans.</p>'}`;
  }

  function editView(u) {
    const photos = (u.photos || []);
    return `
      ${EV.ui.backBar('Edit profile')}
      <form class="edit" novalidate>
        <fieldset class="block">
          <legend class="block__title">Photos</legend>
          <div class="edit-photos">
            <label class="edit-photos__main media" title="Change profile photo">${EV.ui.img(u.photo, 'Profile photo')}<span class="edit-photos__badge">${icon('camera')}</span>
              <input type="file" accept="image/*" name="mainPhoto" class="sr-only"></label>
            ${photos.map((p, i) => `<span class="edit-photos__item media">${EV.ui.img(p, '')}<button type="button" class="edit-photos__rm" data-rm="${i}" aria-label="Remove photo">${icon('close')}</button></span>`).join('')}
            ${photos.length < 5 ? `<label class="edit-photos__add">${icon('plus')}<span>Add</span><input type="file" accept="image/*" name="addPhoto" class="sr-only"></label>` : ''}
          </div>
        </fieldset>
        <fieldset class="block">
          <legend class="block__title">About you</legend>
          <div class="field-row">
            <label class="field"><span class="field__label">First name</span><input class="input" name="name" maxlength="24" value="${esc(u.name)}"></label>
            <label class="field field--narrow"><span class="field__label">Age</span><input class="input" name="age" type="number" min="18" max="99" value="${esc(u.age)}"></label>
          </div>
          <label class="field"><span class="field__label">Area of Milan</span>
            <select class="input" name="area">${C.AREAS.filter((a) => a !== 'Lake Como').map((a) => `<option ${a === u.area ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>
          <label class="field"><span class="field__label">Bio</span>
            <textarea class="input" name="bio" rows="3" maxlength="160" placeholder="What do you do, what are you into, what makes a good plan for you?">${esc(u.bio)}</textarea>
            <span class="field__count"><span data-count>${(u.bio || '').length}</span>/160</span></label>
        </fieldset>
        <fieldset class="block">
          <legend class="block__title">Prompts <span class="field__opt">optional</span></legend>
          ${[0, 1].map((n) => {
            const p = (u.prompts || [])[n] || { q: C.PROMPTS[n], a: '' };
            return `<div class="prompt-edit">
              <select class="input prompt-edit__q" name="pq${n}" aria-label="Prompt ${n + 1}">${C.PROMPTS.map((q) => `<option ${q === p.q ? 'selected' : ''}>${esc(q)}</option>`).join('')}</select>
              <input class="input" name="pa${n}" maxlength="90" value="${esc(p.a)}" placeholder="Your answer" aria-label="Answer ${n + 1}"></div>`;
          }).join('')}
        </fieldset>
        <fieldset class="block">
          <legend class="block__title">Interests</legend>
          <div class="chips chips--wrap">${C.INTERESTS.map((x) => EV.ui.chip(x, { active: u.interests.includes(x), attrs: `data-interest="${esc(x)}"` })).join('')}</div>
        </fieldset>
        <fieldset class="block">
          <legend class="block__title">Modes</legend>
          <div class="mode-pick mode-pick--row">
            ${[['friendship', 'Friendship', 'Show me in Friendship'], ['dating', 'Dating', 'Show me in Dating']].map(([v, l, d]) => `
            <label class="mode-pick__opt"><input type="checkbox" name="modes" value="${v}" ${u.modes.includes(v) ? 'checked' : ''}>
              <span class="mode-pick__box"><span class="mode-pick__label">${l}</span><span class="mode-pick__desc">${d}</span><span class="mode-pick__tick">${icon('check')}</span></span></label>`).join('')}
          </div>
        </fieldset>
        <fieldset class="block" data-dating-only ${u.modes.includes('dating') ? '' : 'hidden'}>
          <legend class="block__title">Dating preferences</legend>
          <span class="field__label">Show me</span>
          <div class="seg">${[['women', 'Women'], ['men', 'Men'], ['everyone', 'Everyone']].map(([v, l]) => `<label class="seg__opt"><input type="radio" name="interestedIn" value="${v}" ${u.prefs.interestedIn === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
          <div class="field-row">
            <label class="field"><span class="field__label">Age from</span><input class="input" type="number" name="ageMin" min="18" max="99" value="${u.prefs.ageMin || 20}"></label>
            <label class="field"><span class="field__label">to</span><input class="input" type="number" name="ageMax" min="18" max="99" value="${u.prefs.ageMax || 35}"></label>
          </div>
        </fieldset>
        <p class="form-error" role="alert" hidden></p>
        <div class="create__bar">
          <a class="btn btn--quiet btn--lg" href="#/profile">Cancel</a>
          <button type="submit" class="btn btn--primary btn--lg">Save changes</button>
        </div>
      </form>`;
  }

  let editDraft = null;

  EV.screens.profile = {
    live: true,
    render([sub]) {
      const me = sel.me();
      if (!me) {
        return `<section class="page-head"><h1 class="page-title">Profile</h1></section>
          ${EV.ui.empty({ title: 'Show people who you are', body: 'Your profile is what hosts see when you ask to join: photos, a short bio and what you’re into.', action: '<button type="button" class="btn btn--primary" data-act="signin">Create your profile</button>', art: 'user' })}`;
      }
      if (sub === 'edit') {
        if (!editDraft || editDraft.id !== me.id) editDraft = JSON.parse(JSON.stringify(me));
        return editView(editDraft);
      }
      editDraft = null;
      return profileView(me, { own: true });
    },
    mount(el, [sub]) {
      el.querySelectorAll('[data-unblock]').forEach((b) => b.addEventListener('click', async () => {
        const u = sel.user(b.dataset.unblock);
        await EV.api.profile.unblock(b.dataset.unblock);
        EV.ui.toast(`${u.name} is unblocked. You’ll see each other’s plans again.`);
      }));
      if (sub !== 'edit' || !editDraft) return;
      const form = el.querySelector('form'); const d = editDraft;
      const sync = () => {
        d.name = form.name.value; d.age = Number(form.age.value); d.area = form.area.value; d.bio = form.bio.value;
        d.modes = [...form.querySelectorAll('[name=modes]:checked')].map((c) => c.value);
        d.prefs = { interestedIn: (form.querySelector('[name=interestedIn]:checked') || {}).value || d.prefs.interestedIn, ageMin: Number(form.ageMin.value), ageMax: Number(form.ageMax.value) };
        d.prompts = [0, 1].map((n) => ({ q: form[`pq${n}`].value, a: form[`pa${n}`].value }));
      };
      // Keep the draft in sync so a live re-render (e.g. an incoming notification) never loses typing.
      form.addEventListener('input', sync);
      form.addEventListener('change', sync);
      form.bio.addEventListener('input', () => { form.querySelector('[data-count]').textContent = form.bio.value.length; });
      form.querySelectorAll('[name=modes]').forEach((c) => c.addEventListener('change', () => { form.querySelector('[data-dating-only]').hidden = !form.querySelector('[name=modes][value=dating]').checked; }));
      form.querySelectorAll('[data-interest]').forEach((b) => b.addEventListener('click', () => {
        const v = b.dataset.interest; const on = !d.interests.includes(v);
        d.interests = on ? [...d.interests, v] : d.interests.filter((x) => x !== v);
        b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on);
      }));
      const upload = async (input, apply) => {
        try { sync(); apply(await EV.util.compressImage(input.files[0], 800)); EV.router.render({ preserve: true }); }
        catch (ex) { const err = form.querySelector('.form-error'); err.hidden = false; err.textContent = ex.message; }
      };
      if (form.mainPhoto) form.mainPhoto.addEventListener('change', () => upload(form.mainPhoto, (src) => { d.photo = src; }));
      if (form.addPhoto) form.addPhoto.addEventListener('change', () => upload(form.addPhoto, (src) => { d.photos = [...(d.photos || []), src]; }));
      form.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { sync(); d.photos.splice(Number(b.dataset.rm), 1); EV.router.render({ preserve: true }); }));

      form.addEventListener('submit', async (e) => {
        e.preventDefault(); sync();
        const err = form.querySelector('.form-error'); const btn = form.querySelector('[type=submit]');
        if (d.prefs.ageMin > d.prefs.ageMax) { err.hidden = false; err.textContent = 'The minimum age must be lower than the maximum.'; return; }
        EV.ui.busy(btn, 'Saving…');
        try {
          await EV.api.profile.update({ name: d.name.trim(), age: d.age, area: d.area, bio: d.bio.trim(), interests: d.interests, modes: d.modes, prefs: d.prefs, photo: d.photo, photos: d.photos, prompts: (d.prompts || []).map((p) => ({ q: p.q, a: p.a.trim() })) });
          editDraft = null;
          EV.ui.toast('Profile saved.');
          EV.router.go('#/profile');
        } catch (ex) { err.hidden = false; err.textContent = ex.message; EV.ui.idle(btn, 'Save changes'); }
      });
    },
  };

  EV.ui = Object.assign(EV.ui || {}, { profileView });
})(window.EV = window.EV || {});
