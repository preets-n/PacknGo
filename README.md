# PacknGo 🎒

Pack without forgetting. A packing checklist + 30-minute departure reminder for road trippers and car campers. Pick a trip type, set when you're leaving, check items off as you pack — and half an hour before departure, PacknGo nags you about everything still unchecked. One tap adds a 30-min alert to your phone calendar, so the reminder still works with the app closed.

Multiple trips can be packed in parallel and resumed anytime. Everything is saved on your device — no account, no signup, no data collected. It works fully offline, in the browser or as an Android app with its own icon.

**Try it in the browser:** <https://preets-n.github.io/PacknGo/>
**Install on Android:** [download the APK (v0.2, 1.5 MB)](https://github.com/preets-n/PacknGo/releases/latest/download/app-release-signed.apk)

Built by Preethi — [The Nomad Studio](https://thenomadstudio.com). These checklists began as free printable PDFs on the blog, downloaded by many travelers. PacknGo is the upgrade: the same lists, now interactive, with a reminder that actually speaks up 30 minutes before you leave — and it's free.

## Screenshots

<table>
  <tr>
    <td width="25%"><img src="screenshot-1-choose-trip.jpg" height="420" alt="Landing screen: PacknGo mark and the two trip choices"></td>
    <td width="25%"><img src="screenshot-2-departure-time.jpg" height="420" alt="Departure screen: date, time, Save to calendar and Let's pack"></td>
    <td width="25%"><img src="screenshot-3-checklist-progress.jpg" height="420" alt="Checklist mid-pack: 3 of 28 packed, Safety Kit expanded, add-your-own field"></td>
    <td width="25%"><img src="screenshot-4-reminder-sheet.jpg" height="420" alt="30-minute reminder sheet listing the items still unchecked"></td>
  </tr>
</table>

## Get the app

**Android (recommended).** [Download the APK](https://github.com/preets-n/PacknGo/releases/latest/download/app-release-signed.apk) and open the file. Android will say it's from an "unknown developer" — that's normal for *any* app installed outside the Play Store, not a warning about this one. Once installed it opens as its own app, with no browser bar, and works offline.

**iPhone, iPad, desktop.** Open the link above and use **Add to Home Screen** (Safari: Share → Add to Home Screen · Chrome: menu → Add to Home screen). Same app, no download file.

**Want updates automatically?** Install [Obtainium](https://github.com/ImranR98/Obtainium) and point it at this repo — new releases appear on your phone by themselves.

## What it does

- 🚐 **Trip checklists** built from 15 years of real trips, in collapsible categories
- ⏱️ **Departure time** you set once — a live countdown keeps it honest
- 🔔 **30-minute reminder** listing everything still unchecked; per item: *Packed it* / *Not bringing it* / *Remind me in 10 min*
- 📅 **Save to calendar** — one tap drops a 30-min-alert event into your phone calendar, so the nudge survives the app being closed
- 🧳 **Several trips at once** — pack two trips side by side, resume either one, mark one *Done packing* and it moves to Past
- 💾 **Auto-saved on your device** — close the app mid-list, pick up exactly where you stopped
- 📴 **Offline** — plane, basement parking, remote trailhead: it works

## Current version — v0.2

The Android app. Signed, standalone (no browser bar), installable from GitHub Releases, and it keeps the hardware Back button inside the app instead of dropping you out of the site.

## Known limitations (on purpose, for now)

- Reminders fire while the app is open; the calendar event is what covers you when it isn't. True background push is on the roadmap.
- Android install only — iOS/desktop use Add to Home Screen.
- Up to 5 active trips. Nothing is ever deleted silently: you delete, you confirm.
- English only. No accounts, no analytics, nothing leaves your phone.

## How it was built 

I'm an Architect and interior designer by training — fifteen years of drawing reviews, site visits and furniture builds 
— so I ran this the way I'd run a project: spec first, then the AI did the drawing.

- `REQUIREMENTS.md` and `DESIGN.md` came before any code. They decide what the app
  does, and just as importantly what it refuses to do.
- Each feature went in as one short brief with a clear definition of "done" — not a wish.
- Each file came with a rule before it was accepted: explain in three lines what it
  does and why it's there. Anything I couldn't explain went back out.
- The phone is the test. The Back-button bug, the calendar handoff and the reminder
  sheet were all found or confirmed on a real Android phone in my hand, not a
  desktop preview.

Written in plain HTML/CSS/JS with GitHub Copilot in Agent mode. No framework, no
backend, no build step — and I read every line that got committed.

## Under the hood

- Per-trip state in `localStorage`; one departure timer watches all trips and names the trip in the reminder
- Service worker (stale-while-revalidate) for full offline use + PWA manifest
- Hardware Back wired to screen navigation with `pushState` / `popstate`
- Calendar handoff via a generated `.ics` file with a 30-minute `VALARM`
- The Android APK is a **Trusted Web Activity** built with Bubblewrap — it points at the deployed site, so the app and the web version can never drift apart
- App↔site verification is a `/.well-known/assetlinks.json` file served from GitHub Pages, which requires a `.nojekyll` file so Pages doesn't skip dot-folders
- Design system ("Linen & Lanterns", Jost + Figtree) documented in `DESIGN.md`

## The checklists

- 🚐 **Road Trip Packing** — 5 categories, from 15 years of real trips
- 🏕️ **Car Camping Essentials** — the full camp kit
- more checklists still cooking…

## Roadmap

Real background push notifications · more checklist types (work, international, winter) · "pack like last trip" duplication · dark mode & themes · iOS install polish.

## Run it locally

No install, no build step — clone and serve the folder:

```bash
python3 -m http.server 8000
```

(Serving it beats opening `index.html` directly: service workers don't run on `file://`.)

## In the repo

- `index.html` — the app shell
- `trips.js`, `checklists.js`, `checklist-screen.js`, `departure.js`, `reminder.js` — one file per screen/behaviour
- `sw.js`, `manifest.webmanifest` — offline caching and installability
- `style.css` + `DESIGN.md` — "Linen & Lanterns", the design system
- `REQUIREMENTS.md` — what it does, and what it deliberately doesn't
- `assets/` — icons · `LICENSE` — MIT

The Android wrapper (a Bubblewrap Trusted Web Activity project) is not in this repo on purpose: its manifest holds the keystore password, and this repo is public. The built APK itself ships in GitHub Releases.

MIT licensed.
