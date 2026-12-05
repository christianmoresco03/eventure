/* API facade. Every write goes through here and returns a Promise, like a network call would.
   To connect a backend: keep these signatures, replace the bodies with fetch() calls,
   and write the responses into EV.store so screens keep working unchanged. */
(function (EV) {
  'use strict';
  const { uid, delay } = EV.util;
  const store = EV.store;
  const sel = () => EV.select;

  const net = (value) => delay(160 + Math.random() * 180).then(() => value);
  const fail = (msg) => Promise.reject(new Error(msg));
  const now = () => new Date().toISOString();

  /* ---------- internal writers (also used by the demo simulation) ---------- */
  const internal = {
    notify(text, link, extra = {}) {
      store.update((s) => { s.notifications.unshift({ id: uid('n'), text, link, at: now(), read: false }); s.notifications = s.notifications.slice(0, 40); }, { notify: { text, link }, ...extra });
    },
    addMessage(inviteId, from, text) {
      store.update((s) => { s.messages.push({ id: uid('m'), inviteId, from, text, at: now() }); }, { message: inviteId });
    },
    approve(requestId) {
      let ok = false;
      store.update((s) => {
        const r = s.requests.find((x) => x.id === requestId); if (!r || r.status !== 'pending') return;
        const inv = s.invites.find((i) => i.id === r.inviteId); if (!inv) return;
        if (inv.participants.length >= inv.maxParticipants) return;
        r.status = 'approved';
        if (!inv.participants.includes(r.userId)) inv.participants.push(r.userId);
        const host = s.users[inv.hostId]; const guest = s.users[r.userId];
        s.messages.push({ id: uid('m'), inviteId: inv.id, from: 'system', text: `${host.name} confirmed ${guest.name}. The chat is open until 3 days after the plan.`, at: now() });
        // A full one-to-one or group plan auto-declines whoever is still waiting.
        if (inv.participants.length >= inv.maxParticipants) {
          s.requests.forEach((x) => { if (x.inviteId === inv.id && x.status === 'pending') x.status = 'declined'; });
        }
        ok = true;
      });
      return ok;
    },
  };

  /* ---------- auth ---------- */
  const auth = {
    /** Simulated Google sign-in. Returns an existing user or a pending account to onboard. */
    signInWithGoogle() {
      return net({ provider: 'google', email: 'alex.rinaldi@example.com', name: 'Alex Rinaldi' }).then(resolveAccount);
    },
    signInWithEmail(email) {
      const clean = String(email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return fail('Enter a valid email address, like name@example.com.');
      return net({ provider: 'email', email: clean, name: '' }).then(resolveAccount);
    },
    /** Creates the profile after onboarding and signs in. */
    completeOnboarding(account, profile) {
      if (!profile.name || !profile.name.trim()) return fail('Add your first name.');
      if (!(profile.age >= 18)) return fail('You need to be 18 or older to use Eventure.');
      if (profile.age > 99) return fail('Check your age.');
      if (!profile.modes || !profile.modes.length) return fail('Choose at least one mode.');
      return net().then(() => {
        const id = uid('me');
        store.update((s) => {
          s.users[id] = {
            id, name: profile.name.trim(), age: Number(profile.age), gender: profile.gender || '', area: profile.area || 'Isola',
            bio: profile.bio || '', interests: profile.interests || [], modes: profile.modes, verified: false,
            photo: profile.photo || '', photos: [], prefs: { interestedIn: profile.interestedIn || 'everyone', ageMin: 20, ageMax: 32 },
            stats: { hosted: 0, joined: 1 }, email: account.email, provider: account.provider,
          };
          s.accounts = s.accounts || {};
          s.accounts[account.email] = id;
          s.meId = id;
          if (profile.modes.length === 1) s.mode = profile.modes[0];
          EV.seed.demoPlansFor(s, id, auth.intent);
        }, { auth: 'signed-in' });
        return sel().me();
      });
    },
    signOut() { return net().then(() => store.update((s) => { s.meId = null; }, { auth: 'signed-out' })); },
  };

  function resolveAccount(account) {
    const s = store.get();
    const existing = s.accounts && s.accounts[account.email];
    if (existing && s.users[existing]) {
      store.update((st) => { st.meId = existing; }, { auth: 'signed-in' });
      return { status: 'signed-in', user: s.users[existing] };
    }
    return { status: 'needs-onboarding', account };
  }

  /* ---------- invitations ---------- */
  function validateInvite(d) {
    if (!d.mode) return 'Choose Friendship or Dating.';
    if (!d.category) return 'Pick an activity.';
    if (!d.title || d.title.trim().length < 4) return 'Give your plan a title (at least 4 characters).';
    if (!d.area) return 'Choose the area of Milan.';
    if (!d.startsAt) return 'Set a date and a time.';
    if (new Date(d.startsAt).getTime() < Date.now() + 30 * 6e4) return 'Pick a time at least 30 minutes from now.';
    if (d.mode === 'friendship' && !(d.maxParticipants >= 1 && d.maxParticipants <= 12)) return 'Choose between 1 and 12 people.';
    return null;
  }

  const invites = {
    create(data) {
      const me = sel().me(); if (!me) return fail('Sign in to publish a plan.');
      const d = { ...data, maxParticipants: data.mode === 'dating' ? 1 : Number(data.maxParticipants) };
      const err = validateInvite(d); if (err) return fail(err);
      const inv = {
        id: uid('i'), mode: d.mode, category: d.category, hostId: me.id, title: d.title.trim(),
        description: (d.description || '').trim(), cover: d.cover || EV.catalog.coverFor(d.category),
        area: d.area, venue: (d.venue || '').trim(), startsAt: d.startsAt, mood: d.mood || [],
        maxParticipants: d.maxParticipants, participants: [], createdAt: now(),
        audience: d.audience === 'verified' ? 'verified' : 'everyone',
      };
      return net().then(() => {
        store.update((s) => { s.invites.push(inv); s.users[me.id].stats.hosted += 1; }, { invite: inv.id });
        EV.sim.onInviteCreated(inv);
        return inv;
      });
    },
    cancel(inviteId) {
      const inv = sel().invite(inviteId); const me = sel().me();
      if (!inv || !me || inv.hostId !== me.id) return fail('Only the host can cancel this plan.');
      return net().then(() => store.update((s) => {
        s.invites = s.invites.filter((i) => i.id !== inviteId);
        s.requests = s.requests.filter((r) => r.inviteId !== inviteId);
        s.messages = s.messages.filter((m) => m.inviteId !== inviteId);
      }));
    },
    requestJoin(inviteId, note) {
      const me = sel().me(); const inv = sel().invite(inviteId);
      if (!me) return fail('Sign in to request a spot.');
      if (!inv) return fail('This plan no longer exists.');
      if (inv.hostId === me.id) return fail('This is your own plan.');
      if (sel().isPast(inv)) return fail('This plan has already happened.');
      if (sel().isFull(inv)) return fail('This plan is full.');
      const rel = sel().relation(inv);
      if (rel === 'pending' || rel === 'going') return fail('You’ve already asked to join.');
      if (!sel().canRequest(inv)) return fail('This host only accepts verified members. Verify your profile first.');
      const req = { id: uid('r'), inviteId, userId: me.id, note: String(note || '').trim().slice(0, 160), status: 'pending', createdAt: now() };
      return net().then(() => {
        store.update((s) => { s.requests.push(req); }, { request: req.id });
        EV.sim.onRequestSent(req);
        return req;
      });
    },
    cancelRequest(requestId) {
      return net().then(() => store.update((s) => { s.requests = s.requests.filter((r) => r.id !== requestId); }));
    },
    respond(requestId, approve) {
      const s = store.get(); const r = s.requests.find((x) => x.id === requestId);
      if (!r) return fail('This request is no longer available.');
      const inv = sel().invite(r.inviteId);
      if (!inv || inv.hostId !== s.meId) return fail('Only the host can answer requests.');
      if (approve && sel().isFull(inv)) return fail('Your plan is already full.');
      return net().then(() => {
        if (approve) { internal.approve(requestId); EV.sim.onApproved(r); }
        else store.update((st) => { const x = st.requests.find((y) => y.id === requestId); if (x) x.status = 'declined'; });
        return r;
      });
    },
  };

  /* ---------- chat ---------- */
  const chat = {
    send(inviteId, text) {
      const me = sel().me(); const inv = sel().invite(inviteId); const body = String(text || '').trim();
      if (!me || !inv || !sel().chatUnlocked(inv)) return fail('This chat isn’t open for you.');
      if (sel().chatClosed(inv)) return fail('This chat has closed.');
      if (!body) return fail('Write a message first.');
      internal.addMessage(inviteId, me.id, body.slice(0, 1000));
      EV.sim.onMessage(inviteId, body);
      return net();
    },
    markRead(inviteId) {
      const last = sel().lastMessage(inviteId);
      const at = last ? new Date(last.at).getTime() : Date.now();
      if ((store.get().chatRead[inviteId] || 0) >= at) return Promise.resolve();
      store.update((s) => { s.chatRead[inviteId] = at; }, { quiet: true });
      return Promise.resolve();
    },
  };

  /* ---------- profile & safety ---------- */
  const profile = {
    update(patch) {
      const me = sel().me(); if (!me) return fail('Sign in to edit your profile.');
      if (patch.name !== undefined && !patch.name.trim()) return fail('Your name can’t be empty.');
      if (patch.age !== undefined && !(Number(patch.age) >= 18)) return fail('You need to be 18 or older.');
      if (patch.modes !== undefined && !patch.modes.length) return fail('Keep at least one mode on.');
      return net().then(() => store.update((s) => { Object.assign(s.users[me.id], patch); }));
    },
    checkIn(inviteId, happened) {
      return net().then(() => store.update((s) => { s.checkins[inviteId] = happened ? 'yes' : 'no'; }));
    },
    block(userId) { return net().then(() => store.update((s) => { if (!s.blocked.includes(userId)) s.blocked.push(userId); })); },
    unblock(userId) { return net().then(() => store.update((s) => { s.blocked = s.blocked.filter((x) => x !== userId); })); },
    report() { return net(true); },
    /** DEMO: simulates a selfie check. A real build sends the selfie to a verification provider
        and stores `verified: true` only once it passes; the prototype stores 'demo' so the UI can tell them apart. */
    verifyDemo() {
      const me = sel().me(); if (!me) return fail('Sign in first.');
      return delay(1600).then(() => store.update((s) => { s.users[me.id].verified = 'demo'; }));
    },
  };

  const ui = {
    setMode(mode) { store.update((s) => { s.mode = mode; }, { mode }); },
    resetDemo() { store.reset(); },
  };

  EV.api = { auth, invites, chat, profile, ui, internal };
})(window.EV = window.EV || {});
