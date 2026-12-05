/* Read-only queries over the store. Screens only read through these, so a backend can replace them one by one. */
(function (EV) {
  'use strict';
  const S = () => EV.store.get();
  const CHAT_OPEN_DAYS = 3;

  const me = () => { const s = S(); return s.meId ? s.users[s.meId] : null; };
  const isAuthed = () => !!S().meId;
  const user = (id) => S().users[id] || null;
  const invite = (id) => S().invites.find((i) => i.id === id) || null;

  const isPast = (inv) => new Date(inv.startsAt).getTime() < Date.now();
  const spotsLeft = (inv) => Math.max(0, inv.maxParticipants - inv.participants.length);
  const isFull = (inv) => spotsLeft(inv) === 0;

  /** Current user's request for an invite (most recent). */
  function myRequest(inviteId) {
    const s = S(); if (!s.meId) return null;
    const list = s.requests.filter((r) => r.inviteId === inviteId && r.userId === s.meId);
    return list[list.length - 1] || null;
  }

  /** host | going | pending | declined | none */
  function relation(inv) {
    const s = S();
    if (!s.meId) return 'none';
    if (inv.hostId === s.meId) return 'host';
    if (inv.participants.includes(s.meId)) return 'going';
    const r = myRequest(inv.id);
    if (r && r.status === 'pending') return 'pending';
    if (r && r.status === 'declined') return 'declined';
    return 'none';
  }

  /** Dating feed respects the viewer's "interested in" preference and the host's. */
  function datingMatch(inv, viewer) {
    if (!viewer || inv.mode !== 'dating') return true;
    const host = user(inv.hostId); if (!host) return true;
    const wants = (who, other) => {
      const p = (who.prefs && who.prefs.interestedIn) || 'everyone';
      return p === 'everyone' || (p === 'women' && other.gender === 'f') || (p === 'men' && other.gender === 'm') || !other.gender;
    };
    return wants(viewer, host) && wants(host, viewer);
  }

  const WHEN = {
    any: () => true,
    today: (d) => EV.util.dayDiff(d) === 0,
    tomorrow: (d) => EV.util.dayDiff(d) === 1,
    weekend: (d) => { const diff = EV.util.dayDiff(d); const wd = new Date(d).getDay(); return diff >= 0 && diff <= 7 && (wd === 0 || wd === 6 || (wd === 5 && new Date(d).getHours() >= 17)); },
    week: (d) => { const diff = EV.util.dayDiff(d); return diff >= 0 && diff <= 7; },
  };

  /**
   * Discoverable invitations for a mode.
   * filters: { when, areas[], categories[], moods[], interests[], size: 'any'|'one'|'group', q }
   */
  function feed(mode, filters = {}) {
    const s = S(); const viewer = me();
    const f = { when: 'any', areas: [], categories: [], moods: [], interests: [], size: 'any', q: '', ...filters };
    const q = f.q.trim().toLowerCase();
    return s.invites
      .filter((i) => i.mode === mode && !isPast(i))
      .filter((i) => !s.blocked.includes(i.hostId))
      .filter((i) => datingMatch(i, viewer))
      .filter((i) => (WHEN[f.when] || WHEN.any)(i.startsAt))
      .filter((i) => !f.areas.length || f.areas.includes(i.area))
      .filter((i) => !f.categories.length || f.categories.includes(i.category))
      .filter((i) => !f.moods.length || i.mood.some((m) => f.moods.includes(m)))
      .filter((i) => f.size === 'any' || (f.size === 'one' ? i.maxParticipants === 1 : i.maxParticipants > 1))
      .filter((i) => {
        if (!f.interests.length) return true;
        const host = user(i.hostId);
        const cat = EV.catalog.categoryById(i.category).label.toLowerCase();
        return f.interests.some((x) => (host && host.interests.includes(x)) || cat.includes(x.toLowerCase()));
      })
      .filter((i) => {
        if (!q) return true;
        const host = user(i.hostId) || {};
        return [i.title, i.description, i.area, i.venue, EV.catalog.categoryById(i.category).label, host.name, ...i.mood]
          .join(' ').toLowerCase().includes(q);
      })
      .sort((a, b) => {
        // Friendship leads with groups: within the same day, group plans come before one-to-one.
        const d = EV.util.dayDiff(a.startsAt) - EV.util.dayDiff(b.startsAt);
        if (d) return d;
        if (mode === 'friendship') { const g = (b.maxParticipants > 1) - (a.maxParticipants > 1); if (g) return g; }
        return new Date(a.startsAt) - new Date(b.startsAt);
      });
  }

  /** Who may ask to join: everyone, or verified members only (a host setting). */
  function canRequest(inv) {
    if (inv.audience !== 'verified') return true;
    const viewer = me();
    return !viewer || !!viewer.verified; // guests see the button; the check happens after sign-in
  }

  /**
   * "Picked for you": scores plans by the viewer's interests, shared interests with the host,
   * plans that are filling up and plans happening soon. Each pick carries the reason it was picked.
   */
  function picks(mode, limit = 6) {
    const viewer = me(); const C = EV.catalog;
    const list = feed(mode).filter((i) => relation(i) === 'none' && !isFull(i));
    const scored = list.map((inv) => {
      let score = 0; let reason = '';
      const host = user(inv.hostId) || { interests: [] };
      if (viewer) {
        const hit = viewer.interests.find((x) => (C.INTEREST_CATS[x] || []).includes(inv.category));
        if (hit) { score += 4; reason = `You like ${hit}`; }
        const shared = host.interests.filter((x) => viewer.interests.includes(x));
        if (shared.length) { score += shared.length; if (!reason) reason = `You and ${host.name} both like ${shared[0]}`; }
      }
      const left = spotsLeft(inv);
      if (inv.maxParticipants > 1 && left === 1) { score += 2; if (!reason) reason = 'Last spot'; }
      const days = EV.util.dayDiff(inv.startsAt);
      if (days <= 2) { score += 1.5; if (!reason) reason = days === 0 ? 'Happening today' : days === 1 ? 'Tomorrow' : 'This week'; }
      if (mode === 'friendship' && inv.maxParticipants > 2) score += .5;
      if (!reason) reason = `New in ${inv.area}`;
      return { invite: inv, reason, score };
    });
    return scored.sort((a, b) => b.score - a.score || new Date(a.invite.startsAt) - new Date(b.invite.startsAt)).slice(0, limit);
  }

  /** People suggestions ranked by shared interests; mode narrows to people active in it. */
  function people(mode, q = '', interest = '') {
    const s = S(); const viewer = me(); const query = q.trim().toLowerCase();
    return Object.values(s.users)
      .filter((u) => u.id !== s.meId && !s.blocked.includes(u.id))
      .filter((u) => !mode || (u.modes || []).includes(mode))
      .filter((u) => !mode || mode !== 'dating' || !viewer || datingMatch({ mode: 'dating', hostId: u.id }, viewer))
      .filter((u) => !interest || u.interests.includes(interest))
      .filter((u) => !query || [u.name, u.area, u.bio, ...u.interests].join(' ').toLowerCase().includes(query))
      .map((u) => ({ user: u, shared: viewer ? u.interests.filter((x) => viewer.interests.includes(x)) : [], next: nextPlanOf(u.id, mode) }))
      .sort((a, b) => b.shared.length - a.shared.length || !!b.next - !!a.next || a.user.name.localeCompare(b.user.name));
  }

  /** Someone's next open plan, so discovery always leads to a plan, never a DM. */
  const nextPlanOf = (userId, mode) => S().invites
    .filter((i) => i.hostId === userId && !isPast(i) && (!mode || i.mode === mode))
    .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt))[0] || null;

  const blockedUsers = () => S().blocked.map((id) => user(id)).filter(Boolean);

  const hostedBy = (userId, { includePast = false } = {}) =>
    S().invites.filter((i) => i.hostId === userId && (includePast || !isPast(i)))
      .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));

  /* ---------- My Plans ---------- */
  function plans() {
    const s = S(); const id = s.meId;
    if (!id) return { upcoming: [], confirmed: [], hosting: [], received: [], sent: [], waiting: [], declined: [], past: [], chats: [] };
    const mine = s.invites.filter((i) => i.hostId === id || i.participants.includes(id));
    const byDate = (a, b) => new Date(a.startsAt) - new Date(b.startsAt);
    const newest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
    // Calendar: everything you're going to or hosting. "confirmed" = plans with someone confirmed (the chat is open).
    const upcoming = mine.filter((i) => !isPast(i)).sort(byDate);
    const confirmed = upcoming.filter((i) => chatUnlocked(i));
    const hosting = s.invites.filter((i) => i.hostId === id && !isPast(i)).sort(byDate);
    const received = s.requests.filter((r) => r.status === 'pending' && (invite(r.inviteId) || {}).hostId === id && !isPast(invite(r.inviteId))).sort(newest);
    const sent = s.requests.filter((r) => r.userId === id && invite(r.inviteId) && !isPast(invite(r.inviteId))).sort(newest);
    const waiting = sent.filter((r) => r.status === 'pending');
    const declined = sent.filter((r) => r.status === 'declined');
    const past = mine.filter((i) => isPast(i)).sort((a, b) => byDate(b, a));
    const chats = mine.filter((i) => chatUnlocked(i)).map((i) => ({ invite: i, last: lastMessage(i.id), unread: unread(i.id) }))
      .sort((a, b) => new Date((b.last || {}).at || b.invite.startsAt) - new Date((a.last || {}).at || a.invite.startsAt));
    return { upcoming, confirmed, hosting, received, sent, waiting, declined, past, chats };
  }

  /* ---------- Chat ---------- */
  function chatUnlocked(inv) {
    const id = S().meId; if (!id) return false;
    return (inv.hostId === id && inv.participants.length > 0) || inv.participants.includes(id);
  }
  const chatClosesAt = (inv) => new Date(new Date(inv.startsAt).getTime() + CHAT_OPEN_DAYS * EV.util.DAY);
  const chatClosed = (inv) => Date.now() > chatClosesAt(inv).getTime();
  const messages = (inviteId) => S().messages.filter((m) => m.inviteId === inviteId).sort((a, b) => new Date(a.at) - new Date(b.at));
  const lastMessage = (inviteId) => { const m = messages(inviteId); return m[m.length - 1] || null; };
  function unread(inviteId) {
    const s = S(); const seen = s.chatRead[inviteId] || 0;
    return messages(inviteId).filter((m) => m.from !== s.meId && m.from !== 'system' && new Date(m.at).getTime() > seen).length;
  }

  function badgeCount() {
    if (!isAuthed()) return 0;
    const p = plans();
    return p.received.length + p.chats.reduce((n, c) => n + (c.invite && !chatClosed(c.invite) ? c.unread : 0), 0);
  }

  const pendingFor = (inviteId) => S().requests.filter((r) => r.inviteId === inviteId && r.status === 'pending');

  EV.select = {
    me, isAuthed, user, invite, isPast, spotsLeft, isFull, relation, myRequest, feed, people, hostedBy, canRequest, picks, nextPlanOf, blockedUsers,
    plans, chatUnlocked, chatClosed, chatClosesAt, messages, lastMessage, unread, badgeCount, pendingFor, CHAT_OPEN_DAYS,
  };
})(window.EV = window.EV || {});
