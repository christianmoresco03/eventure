/* Single source of truth for the prototype, persisted to localStorage.
   With a backend, this becomes a client-side cache filled by EV.api. */
(function (EV) {
  'use strict';
  const KEY = 'eventure.state';
  const subs = new Set();
  let state;

  /* Keep the demo evergreen: shift seeded dates forward by the whole days elapsed since seeding. */
  function rebase(s) {
    const days = Math.floor((Date.now() - s.seededAt) / EV.util.DAY);
    if (days < 1) return s;
    const shift = (iso) => new Date(new Date(iso).getTime() + days * EV.util.DAY).toISOString();
    s.invites.forEach((i) => { if (i.seed) { i.startsAt = shift(i.startsAt); i.createdAt = shift(i.createdAt); } });
    s.requests.forEach((r) => { if (r.seed) r.createdAt = shift(r.createdAt); });
    s.messages.forEach((m) => { if (m.seed) m.at = shift(m.at); });
    s.seededAt += days * EV.util.DAY;
    return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === EV.seed.SEED_VERSION) return rebase(parsed);
      }
    } catch (e) { /* corrupted or unavailable storage: start fresh */ }
    return EV.seed.initialState();
  }

  /* DEV ONLY: ?data=worst loads the worst-case fixture on localhost. It is never saved. */
  const WORST = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && new URLSearchParams(location.search).get('data') === 'worst';

  function save() {
    if (WORST) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn('[eventure] Could not persist state (storage full?)', e); }
  }

  function emit(meta) { subs.forEach((fn) => fn(state, meta || {})); }

  state = WORST ? EV.seed.worstState() : load();
  save();

  EV.store = {
    get: () => state,
    worst: WORST,
    /** Mutate state in place, persist, then notify subscribers. */
    update(mutator, meta) { mutator(state); save(); emit(meta); },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
    reset() { if (!WORST) localStorage.removeItem(KEY); state = WORST ? EV.seed.worstState() : EV.seed.initialState(); save(); emit({ reset: true }); },
  };
})(window.EV = window.EV || {});
