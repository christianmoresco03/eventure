/* DEMO ONLY: makes the fictional community react so the full journey can be tried alone.
   Remove this file (and the EV.sim calls in api.js) once real users and a backend exist. */
(function (EV) {
  'use strict';
  const T = { hostReply: 4200, firstMessage: 1800, incomingRequest: 7000, chatReply: 2600 };
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const sel = () => EV.select;
  const api = () => EV.api;

  const GREETINGS = [
    (me, inv) => `Ciao ${me.name}! Really glad you’re coming. ${inv.venue ? `See you at ${inv.venue.split(',')[0]}.` : 'I’ll share the exact spot here.'}`,
    (me) => `Hey ${me.name}, loved your note. See you there!`,
    (me) => `Perfect, ${me.name}. I’ll be the one in the orange jacket 😄`,
  ];
  const REQUEST_NOTES = [
    'This is exactly my kind of plan. I’m in if you’ll have me!',
    'I’ve wanted to do this for ages and none of my friends ever want to. Can I join?',
    'Free that day and nearby. I promise to be on time.',
    'Sounds great. I’m new-ish in Milan and trying to say yes to more things.',
  ];
  const REPLIES = [
    'Sounds good 👍', 'Perfect, see you then!', 'Ha, deal.', 'I’ll message here if I’m running late.',
    'Can’t wait. Weather looks good too.', 'Great, I’ll be there 5 minutes early.',
  ];

  function onRequestSent(req) {
    const inv = sel().invite(req.inviteId); if (!inv) return;
    const host = sel().user(inv.hostId); if (!host || !host.seed) return; // only fictional hosts auto-answer
    later(() => {
      const current = EV.store.get().requests.find((r) => r.id === req.id);
      if (!current || current.status !== 'pending') return;
      if (!api().internal.approve(req.id)) return;
      api().internal.notify(`${host.name} confirmed you for “${inv.title}”. Your chat is open.`, `#/chat/${inv.id}`, { celebrate: inv.id });
      later(() => {
        const me = sel().me(); if (!me) return;
        api().internal.addMessage(inv.id, host.id, EV.util.pick(GREETINGS)(me, inv));
      }, T.firstMessage);
    }, T.hostReply);
  }

  /** Someone from the community asks to join the plan you just published. */
  function onInviteCreated(inv) {
    later(() => {
      const s = EV.store.get(); const current = sel().invite(inv.id); if (!current || !s.meId) return;
      const me = sel().me();
      const asked = new Set(s.requests.filter((r) => r.inviteId === inv.id).map((r) => r.userId));
      const candidates = Object.values(s.users).filter((u) => u.seed && u.modes.includes(inv.mode) && !asked.has(u.id) && !s.blocked.includes(u.id))
        .filter((u) => current.audience !== 'verified' || u.verified)
        .filter((u) => inv.mode !== 'dating' || !me.gender || (me.prefs.interestedIn === 'everyone' || (me.prefs.interestedIn === 'women') === (u.gender === 'f')));
      const guest = candidates[Math.floor(Math.random() * candidates.length)];
      if (!guest) return;
      EV.store.update((st) => {
        st.requests.push({ id: EV.util.uid('r'), inviteId: inv.id, userId: guest.id, note: EV.util.pick(REQUEST_NOTES), status: 'pending', createdAt: new Date().toISOString() });
      });
      api().internal.notify(`${guest.name} asked to join “${inv.title}”.`, '#/plans/requests');
    }, T.incomingRequest);
  }

  function onApproved(req) {
    const guest = sel().user(req.userId); if (!guest || !guest.seed) return;
    later(() => {
      const inv = sel().invite(req.inviteId); const me = sel().me(); if (!inv || !me) return;
      api().internal.addMessage(inv.id, guest.id, `Thanks ${me.name}! Looking forward to it. Anything I should bring?`);
    }, T.firstMessage);
  }

  /** One fictional participant answers each message you send. */
  function onMessage(inviteId) {
    later(() => {
      const inv = sel().invite(inviteId); const s = EV.store.get(); if (!inv || !s.meId) return;
      const others = [inv.hostId, ...inv.participants].filter((id) => id !== s.meId && s.users[id] && s.users[id].seed);
      if (!others.length) return;
      api().internal.addMessage(inviteId, EV.util.pick(others), EV.util.pick(REPLIES));
    }, T.chatReply + Math.random() * 1500);
  }

  /** After a reload, finish any approvals that were in flight. */
  function resume() {
    const s = EV.store.get(); if (!s.meId) return;
    s.requests.filter((r) => r.userId === s.meId && r.status === 'pending').forEach(onRequestSent);
  }

  function stopAll() { timers.forEach(clearTimeout); timers.clear(); }

  EV.sim = { onRequestSent, onInviteCreated, onApproved, onMessage, resume, stopAll };
})(window.EV = window.EV || {});
