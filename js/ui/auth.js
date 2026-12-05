/* Lazy authentication: visitors browse freely; signing in is asked for only when they act.
   Google and email are simulated in the prototype (see EV.api.auth). */
(function (EV) {
  'use strict';
  const { esc } = EV.util;
  const { icon, logoMark, google } = EV.icons;

  /** Resolves once the visitor is signed in (and onboarded); rejects if they close the sheet. */
  function requireAuth(reason) {
    if (EV.select.isAuthed()) return Promise.resolve(EV.select.me());
    return new Promise((resolve, reject) => {
      let settled = false;
      const sheet = EV.ui.sheet.open({
        label: 'Sign in to Eventure',
        html: welcome(reason),
        onMount: (api) => wireWelcome(api, finish),
        onClose: () => { if (!settled) { settled = true; reject(new Error('cancelled')); } },
      });
      function finish(user) {
        settled = true;
        sheet.close();
        resolve(user);
      }
    });
  }

  function welcome(reason) {
    return `
      <div class="auth">
        <div class="auth__mark">${logoMark(52)}</div>
        <h2 class="sheet__title">${esc(reason || 'Join Eventure')}</h2>
        <p class="sheet__lead">Post plans, join other people’s and chat once you’re confirmed. It takes a minute.</p>
        <div class="auth__buttons">
          <button type="button" class="btn btn--outline btn--block btn--lg" data-auth="google">${google}Continue with Google</button>
          <button type="button" class="btn btn--dark btn--block btn--lg" data-auth="email">${icon('mail')}Continue with email</button>
        </div>
        <p class="auth__fine">Eventure is for people 18 and over. By continuing you agree to meet in public places and to our community guidelines.</p>
        <p class="auth__fine auth__demo">Prototype: sign-in is simulated, nothing is sent anywhere.</p>
      </div>`;
  }

  function wireWelcome(api, finish) {
    api.content.querySelector('[data-auth=google]').addEventListener('click', async (e) => {
      busy(e.currentTarget, 'Connecting to Google…');
      const res = await EV.api.auth.signInWithGoogle();
      handle(api, res, finish);
    });
    api.content.querySelector('[data-auth=email]').addEventListener('click', () => {
      api.set(`
        <form class="auth" novalidate>
          <button type="button" class="linkbtn auth__back" data-auth="back">${icon('back')}Back</button>
          <h2 class="sheet__title">Continue with email</h2>
          <p class="sheet__lead">We’ll send you a sign-in link. No password to remember.</p>
          <label class="field"><span class="field__label">Email</span>
            <input class="input" type="email" name="email" autocomplete="email" placeholder="name@example.com" required autofocus></label>
          <p class="form-error" role="alert" hidden></p>
          <button class="btn btn--primary btn--block btn--lg" type="submit">Send sign-in link</button>
        </form>`);
      const form = api.content.querySelector('form');
      api.content.querySelector('[data-auth=back]').addEventListener('click', () => { api.set(welcome()); wireWelcome(api, finish); });
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const btn = form.querySelector('[type=submit]'); const err = form.querySelector('.form-error');
        busy(btn, 'Sending…');
        try {
          const res = await EV.api.auth.signInWithEmail(form.email.value);
          api.set(`<div class="auth"><div class="auth__sent">${icon('mail')}</div><h2 class="sheet__title">Check your inbox</h2>
            <p class="sheet__lead">We sent a link to ${esc(form.email.value.trim())}. In this prototype, you can continue straight away.</p>
            <button type="button" class="btn btn--primary btn--block btn--lg" data-auth="continue">Continue</button></div>`);
          api.content.querySelector('[data-auth=continue]').addEventListener('click', () => handle(api, res, finish));
        } catch (e) { err.hidden = false; err.textContent = e.message; idle(btn, 'Send sign-in link'); }
      });
    });
  }

  function handle(api, res, finish) {
    if (res.status === 'signed-in') { EV.ui.toast(`Welcome back, ${res.user.name}.`); finish(res.user); return; }
    onboarding(api, res.account, finish);
  }

  /* ---------- Onboarding: four short steps ---------- */
  function onboarding(api, account, finish) {
    const firstName = (account.name || '').split(' ')[0];
    const draft = { name: firstName, age: '', gender: '', area: 'Isola', photo: '', interests: [], modes: ['friendship', 'dating'], interestedIn: 'everyone', bio: '' };
    let step = 0;
    const steps = [stepBasics, stepPhoto, stepInterests, stepModes];

    function render() {
      api.set(`
        <form class="onb" novalidate>
          <div class="onb__progress" aria-label="Step ${step + 1} of ${steps.length}">${steps.map((_, i) => `<span class="${i <= step ? 'is-done' : ''}"></span>`).join('')}</div>
          ${steps[step].html()}
          <p class="form-error" role="alert" hidden></p>
          <div class="onb__actions">
            ${step > 0 ? '<button type="button" class="btn btn--quiet" data-onb="prev">Back</button>' : '<span></span>'}
            <button type="submit" class="btn btn--primary btn--lg">${step === steps.length - 1 ? 'Start exploring' : 'Continue'}</button>
          </div>
        </form>`);
      const form = api.content.querySelector('form');
      steps[step].wire && steps[step].wire(form);
      const prev = form.querySelector('[data-onb=prev]');
      if (prev) prev.addEventListener('click', () => { step -= 1; render(); });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const err = form.querySelector('.form-error');
        const problem = steps[step].read(form);
        if (problem) { err.hidden = false; err.textContent = problem; return; }
        if (step < steps.length - 1) { step += 1; render(); return; }
        const btn = form.querySelector('[type=submit]'); busy(btn, 'Creating your profile…');
        try {
          const user = await EV.api.auth.completeOnboarding(account, { ...draft, age: Number(draft.age) });
          EV.ui.toast(`You’re in, ${user.name}. We added a few sample plans so you can try everything.`);
          finish(user);
        } catch (ex) { err.hidden = false; err.textContent = ex.message; idle(btn, 'Start exploring'); }
      });
    }

    function stepBasics() {}
    stepBasics.html = () => `
      <h2 class="sheet__title">Let’s set up your profile</h2>
      <p class="sheet__lead">This is what people see when you ask to join their plan.</p>
      <label class="field"><span class="field__label">First name</span><input class="input" name="name" value="${esc(draft.name)}" maxlength="24" autocomplete="given-name" autofocus></label>
      <div class="field-row">
        <label class="field"><span class="field__label">Age</span><input class="input" name="age" type="number" inputmode="numeric" min="18" max="99" value="${esc(draft.age)}" placeholder="18+"></label>
        <label class="field"><span class="field__label">Area of Milan</span><select class="input" name="area">${EV.catalog.AREAS.filter((a) => a !== 'Lake Como').map((a) => `<option ${a === draft.area ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>
      </div>
      <fieldset class="field"><legend class="field__label">I am</legend>
        <div class="seg seg--wrap">${[['f', 'A woman'], ['m', 'A man'], ['x', 'Non-binary']].map(([v, l]) => `<label class="seg__opt"><input type="radio" name="gender" value="${v}" ${draft.gender === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      </fieldset>`;
    stepBasics.read = (f) => {
      draft.name = f.name.value.trim(); draft.age = f.age.value; draft.area = f.area.value;
      draft.gender = (f.querySelector('[name=gender]:checked') || {}).value || '';
      if (!draft.name) return 'Add your first name.';
      if (!(Number(draft.age) >= 18)) return 'You need to be 18 or older to use Eventure.';
      if (Number(draft.age) > 99) return 'Check your age.';
      if (!draft.gender) return 'Choose how you identify. It’s used for Dating matches only.';
      return null;
    };

    function stepPhoto() {}
    stepPhoto.html = () => {
      const g = draft.gender === 'm' ? 'men' : 'women';
      const samples = [15, 36, 52, 71].map((n) => `https://randomuser.me/api/portraits/${g}/${n}.jpg`);
      return `
      <h2 class="sheet__title">Add a profile photo</h2>
      <p class="sheet__lead">A clear photo of your face makes hosts far more likely to say yes.</p>
      <div class="photo-pick">
        <label class="photo-pick__main media">${draft.photo ? `<img src="${esc(draft.photo)}" alt="Your photo">` : `${icon('camera')}<span>Upload photo</span>`}
          <input type="file" accept="image/*" name="upload" class="sr-only"></label>
        <div class="photo-pick__samples"><span class="field__label">Or use a sample photo for the demo</span>
          <div class="photo-pick__grid">${samples.map((s) => `<button type="button" class="photo-pick__sample ${draft.photo === s ? 'is-active' : ''}" data-photo="${s}"><img src="${s}" alt="Sample photo"></button>`).join('')}</div></div>
      </div>`;
    };
    stepPhoto.wire = (f) => {
      f.querySelectorAll('[data-photo]').forEach((b) => b.addEventListener('click', () => { draft.photo = b.dataset.photo; render(); }));
      f.upload.addEventListener('change', async () => {
        try { draft.photo = await EV.util.compressImage(f.upload.files[0], 600); render(); }
        catch (e) { const err = f.querySelector('.form-error'); err.hidden = false; err.textContent = e.message; }
      });
    };
    stepPhoto.read = () => (draft.photo ? null : 'Add a photo or pick a sample one to continue.');

    function stepInterests() {}
    stepInterests.html = () => `
      <h2 class="sheet__title">What are you into?</h2>
      <p class="sheet__lead">Pick at least three. We use them to suggest plans and people.</p>
      <div class="chips chips--wrap">${EV.catalog.INTERESTS.map((x) => EV.ui.chip(x, { active: draft.interests.includes(x), attrs: `data-interest="${esc(x)}"` })).join('')}</div>`;
    stepInterests.wire = (f) => f.querySelectorAll('[data-interest]').forEach((b) => b.addEventListener('click', () => {
      const v = b.dataset.interest; const on = !draft.interests.includes(v);
      draft.interests = on ? [...draft.interests, v] : draft.interests.filter((x) => x !== v);
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on);
    }));
    stepInterests.read = () => (draft.interests.length >= 3 ? null : `Pick ${3 - draft.interests.length} more.`);

    function stepModes() {}
    stepModes.html = () => `
      <h2 class="sheet__title">What are you looking for?</h2>
      <p class="sheet__lead">You can change this any time in your profile.</p>
      <div class="mode-pick">
        ${[['friendship', 'Friendship', 'New friends and people to share activities with.'], ['dating', 'Dating', 'One-to-one dates with romantic intentions.']].map(([v, l, d]) => `
          <label class="mode-pick__opt"><input type="checkbox" name="modes" value="${v}" ${draft.modes.includes(v) ? 'checked' : ''}>
            <span class="mode-pick__box"><span class="mode-pick__label">${l}</span><span class="mode-pick__desc">${d}</span><span class="mode-pick__tick">${icon('check')}</span></span></label>`).join('')}
      </div>
      <fieldset class="field" data-dating-only ${draft.modes.includes('dating') ? '' : 'hidden'}><legend class="field__label">In Dating, show me</legend>
        <div class="seg">${[['women', 'Women'], ['men', 'Men'], ['everyone', 'Everyone']].map(([v, l]) => `<label class="seg__opt"><input type="radio" name="interestedIn" value="${v}" ${draft.interestedIn === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      </fieldset>`;
    stepModes.wire = (f) => f.querySelectorAll('[name=modes]').forEach((c) => c.addEventListener('change', () => {
      f.querySelector('[data-dating-only]').hidden = !f.querySelector('[name=modes][value=dating]').checked;
    }));
    stepModes.read = (f) => {
      draft.modes = [...f.querySelectorAll('[name=modes]:checked')].map((c) => c.value);
      draft.interestedIn = (f.querySelector('[name=interestedIn]:checked') || {}).value || 'everyone';
      return draft.modes.length ? null : 'Choose at least one mode.';
    };

    render();
  }

  function busy(btn, label) { btn.disabled = true; btn.dataset.label = btn.innerHTML; btn.innerHTML = `<span class="spinner"></span>${esc(label)}`; }
  function idle(btn, label) { btn.disabled = false; btn.innerHTML = btn.dataset.label || esc(label); }

  EV.auth = { requireAuth };
  EV.ui = Object.assign(EV.ui || {}, { busy, idle });
})(window.EV = window.EV || {});
