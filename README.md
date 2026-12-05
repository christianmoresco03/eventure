# Eventure — MVP prototype

**Meet through experiences.** People post invitations to real activities, others ask to join, the host confirms, and a private chat unlocks.

This is a fully navigable, mobile-first web prototype with two modes (Friendship and Dating), simulated sign-in, and a fictional Milan community that reacts to what you do.

## Run it locally

No installs needed: the app is plain HTML, CSS and JavaScript with no build step.

**Option A: local server** (recommended, behaves like a real deployment). From this folder, in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Then open http://localhost:5173. Stop it with `Ctrl+C`. Use `-Port 8080` to pick another port.

**Option B: double-click** `index.html`. The app uses no modules or network calls of its own, so it should run straight from the file in Chrome or Edge. If anything looks off, use Option A.

An internet connection is needed for the fonts (Google Fonts) and photos (Unsplash, randomuser.me). Without it the app still works, with fallback placeholders.

## Try the core journey (about 2 minutes)

1. **Browse as a guest.** Scroll the Home feed and flip between **Friendship** and **Dating** at the top.
2. **Request to join** any plan. You're asked to sign in only now: choose *Continue with Google* (simulated) and complete the 4-step profile.
3. Tap a quick-note idea (or write your own) and **send the request**. A few seconds later the host confirms you: a **"You're in"** sheet shows the exact place, now unlocked, and the **chat opens**.
4. Open **My Plans → Requests**: two people are asking to join *your* sample plan. **Confirm** one; the group chat opens.
5. Go to **Create**: three short steps (What · When & where · Details). Publish, and within a few seconds someone from the community asks to join.
6. Try a **verified-only** plan (e.g. *Cocktails at a bar with no sign* in Dating): you're asked to verify first. The verification is a clearly labelled **demo** and gives a dashed "demo" badge, never the solid "verified" one.
7. Check **My Plans → Past** for the "Did this plan happen?" check-in, and **Profile → Edit profile** to change photos, bio, prompts, interests, modes and dating preferences.

Use the avatar menu (top right) → **Reset demo data** to start over.

## What's in the prototype

| Area | What works |
|---|---|
| Home | "Picked for you" rail with a reason on every pick (shared interests, last spot, happening today, new in your area), then the full feed with date filters. Friendship puts group plans first |
| Mode switch | Friendship (daylight theme) and Dating (charcoal evening theme, condensed headlines) re-filter the whole app with a blur crossfade; dating plans are one-to-one and respect "show me" preferences |
| Explore | Search plans and people, browse by activity, filters (when, activity, area, mood, group size, host interests); discover people by interest and see their next plan. No swiping, no DMs |
| Create | 3 validated steps: mode + activity tiles + title ideas + cover; day chips + time tiles + area + private meeting point; group size or one-to-one, mood, description, "Verified members only" |
| Invitation page | Card-to-page photo morph, share, who's going, exact place hidden until confirmed, who can join, host request management, cancel plan, safety tips and reporting |
| My Plans | Upcoming with a 14-day calendar strip and chat previews, Requests (waiting for you / waiting on hosts / declined), Hosting, Past with check-in |
| Chat | Unlocks only on confirmation, closes 3 days after the plan |
| Profile | Photos, bio, two prompts, interests (shared ones highlighted), stats, modes, verification card, safety settings and blocked people with unblock |
| Trust & safety | Verified vs **demo** badges kept visually distinct, verified-only plans, report and block everywhere, private meeting point until confirmed |
| Auth | Lazy: browse freely, sign in (Google or email, simulated) only to request, publish or chat |
| Mobile feel | Drag-to-dismiss sheets (velocity-aware), press feedback, no tap flash, safe areas, 16px inputs, hover only on real pointers, per-mode status-bar colour |

### Dev tools (localhost only)

Add `?data=worst` to the URL to load a worst-case dataset (very long names and titles, a missing photo and cover, a 12-person plan with one spot left, a full plan). It is never saved. A small **Demo data / Worst case** toggle appears at the bottom while the parameter is present; `?data=demo` switches back.

## Project structure

```
eventure-app/
├── index.html              App entry; loads styles and scripts in order
├── serve.ps1               Zero-dependency local server
├── manifest.webmanifest    Installable as a home-screen app (PWA manifest)
├── assets/                 Logo: mark, app icon, full lockup (SVG)
├── css/
│   ├── tokens.css          Colours, type, radii, motion
│   ├── base.css            Reset + app shell (top bar, mode switch, nav, desktop columns)
│   ├── components.css      Buttons, chips, avatars, ticket card, rows, forms, sheets, toasts
│   └── screens.css         Per-screen layout
└── js/
    ├── core/util.js        Helpers (escaping, dates, image compression)
    ├── data/catalog.js     Categories, moods, areas, interests, stock covers
    ├── data/seed.js        Fictional users and invitations (replace with API data)
    ├── services/store.js   State + localStorage persistence
    ├── services/select.js  Read queries used by screens
    ├── services/api.js     Write operations: the backend seam
    ├── services/sim.js     DEMO ONLY: makes the fictional community respond
    ├── ui/                 Icons, components, sheets/toasts, sign-in & onboarding
    ├── screens/            home, explore, create, plans, profile, invite, user, chat
    ├── router.js           Hash routes (#/home, #/invite/:id, #/chat/:id, …)
    └── app.js              Shell, global actions, boot
```

## Connecting a real backend later

- **`js/services/api.js`** is the only place that writes data. Every function already returns a Promise. Replace the bodies with `fetch()` calls (or Supabase/Firebase SDK calls) and write the responses into `EV.store`; screens don't need to change.
- **`js/services/select.js`** holds the read queries. Move filtering (feed, people, plans) server-side as data grows.
- **Auth:** swap `EV.api.auth.signInWithGoogle` for a real Google OAuth flow (e.g. Google Identity Services, Firebase Auth or Supabase Auth). Email sign-in is already shaped as a magic link.
- **Chat:** replace `EV.api.chat.send` with a realtime channel (WebSocket, Supabase Realtime, Firebase).
- **Delete `js/services/sim.js`** and its calls in `api.js` once real users exist.
- **Images:** uploads are compressed client-side to data URLs for the demo. Send them to object storage instead.

When the prototype grows into a production app, moving to a framework (React/Next.js or SvelteKit) is straightforward: the data shapes, API seam and component breakdown map one-to-one.

## Brand

- Palette: orange `#FF6B35`, soft orange `#FFB38A`, charcoal `#181818`, warm off-white `#FFF8F2`, white `#FFFFFF`.
- Type: Bricolage Grotesque (display) and Hanken Grotesk (text).
- Logo: a location pin holding two overlapping circles (two people meeting at one place), with the shared space in charcoal. See `assets/`.
- Signature element: every invitation is a **ticket**, with a date stub and seats (dashed orange seats are the open spots). Dating plans get an orange date stub.
- Two moods, one brand: Friendship is daylight (off-white, charcoal text, orange actions); Dating is evening (charcoal surfaces, off-white text, orange accents, narrower headlines).
