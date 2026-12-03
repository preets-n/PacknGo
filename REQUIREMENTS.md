# PacknGo — Requirements Sheet v0.1
*Packing reminder + checklist app by The Nomad Studio. Drafted 2026-12-02 by Dean w/ Preethi. Name approved 2026-12-02.*

## 1. One-line vision
A simple web app that helps road-trippers pack without forgetting anything: pick your trip type, check items off as you pack, and get a reminder popup 30 minutes before you leave showing whatever is still unchecked.

## 2. Target user
- Road trippers and car campers (The Nomad Studio audience).
- Packing at home over hours/days, phone in hand, hands full.
- Non-technical. Zero patience for signups and slow apps.

## 3. MVP scope (v0)
**In:**
1. Two built-in checklists: **Road Trip Packing** and **Car Camping Essentials** (data in Appendix A).
2. Trip setup: choose trip type + set departure date & time.
3. Checklist screen: items grouped by category, tap to check/uncheck, progress bar. Each category ends with an **add-your-own-item field** (light placeholder text). User-added items are saved to their profile and **appear by default in every future trip of that checklist**.
4. Reminder: 30 min before departure time, a popup lists all still-unchecked items with three actions per item: **"Packed it"** (checks it off), **"Not bringing it"** (removes from list), or **"Remind me again in 10 min"** (snoozes that item — popup reappears for it after 10 minutes).
5. **Calendar handoff:** one-tap "Save to calendar" downloads a calendar event (.ics) for the departure time with an alert 30 min before — the phone's own OS delivers the reminder even when the app/tab is closed.
6. Progress is saved automatically (device storage) — closing and reopening the app keeps everything.
7. Each trip stores its own checklist progress and removed items; user-added items remain shared by checklist.
8. "My trips" lists, resumes, and deletes active trips; "Start new trip" returns to selection without resetting the current trip.
9. Trips can be marked done without losing their data. My trips separates active and past trips, limits active trips to five, and reminders run independently for every active trip.

**Out of scope for v0 (explicitly — keeps Copilot honest):**
- User accounts / login
- Server / database
- More trip types (work, international) — architecture must allow adding them later
- Sending real push notifications when the app is closed (see §7 known limitation)

## 4. Functional requirements (testable)
| # | Requirement |
|---|---|
| F1 | User can select a trip type from a list of exactly 2 options on first screen. |
| F2 | User can pick departure date and time (native date/time picker). |
| F3 | App shows the checklist grouped by category, collapsible per category. |
| F4 | Checking an item is one tap and persists across page reloads. |
| F5 | Progress bar shows "X of Y packed" and updates live. |
| F6 | Search/filter box filters items within the checklist. |
| F7 | Each category shows an empty add-item field with placeholder text in very light color (visible, not dominating), e.g. *"Add anything else you think you'll need…"*. Typing + Enter adds it as a normal item in that category. |
| F7b | User-added items persist in localStorage **as part of the template** — a new trip of the same checklist starts with them already included, in their category. User can delete one later (long-press or ✕) to remove it permanently. |
| F8 | At (departure − 30 min), while the app tab is open, a popup appears listing unchecked items. |
| F9 | Popup offers "Packed it" / "Not bringing it" / "Remind me again in 10 min" per item; all three update the list immediately. Snoozed items drop out of the popup and re-trigger it for that item after 10 minutes. |
| F10 | A countdown ("departing in 2d 4h" / "30 min!") is visible at the top once a trip is set. |
| F11 | "Start new trip" leaves the current trip saved and returns to trip selection; selecting a checklist and departure creates a new trip. |
| F12 | All state stored in browser localStorage; nothing leaves the device. |
| F13 | "Save to calendar" button generates and downloads an .ics event (departure time, 30-min alert) that imports cleanly into Google/Apple Calendar. Trip title = checklist name. |
| F14 | Trips are stored in localStorage under `packngo.trips`; each trip has its own checklist, departure, checked IDs, removed IDs, and active/done status. |
| F15 | "Done packing" confirms, marks the current trip done, preserves its data, and returns to trip selection. |
| F16 | My trips lists active and past trips newest first; past includes done trips and trips with a passed departure. Both groups can be resumed or deleted. No more than five trips with active status may be created; reaching the cap prompts the user to manage trips without deleting any automatically. |
| F17 | While the app is open, reminders are checked for every active trip with a departure. Each trip fires once per departure schedule, snoozes its own items for ten minutes, and reminder sheets queue when multiple trips are due. |

## 5. Non-functional requirements
- **Mobile-first**: 90% of users will be on a phone in a driveway. Big tap targets, thumb-reachable buttons.
- **Fast & light**: loads in <2s on mobile data; works offline after first load.
- **No login, no cookies-wall**: opens straight into trip selection.
- **Design**: "Linen & Lanterns" — minimalist linen canvas + vibrant signal colors (apricot=act, eucalyptus=done, honey=time, blueberry=info), Jost titles / Figtree body. See `design/DESIGN.md` v2.0 (authoritative).
- **Accessible**: works with screen readers; check state announced; contrast AA.

## 6. Technical constraints (agreed for v0)
- Plain **HTML + CSS + JavaScript** (single-page app, no framework) — she must be able to read every line Copilot writes.
- Checklist data as a single JSON/JS file (`checklists.js`) — adding a third trip type = adding one data entry (name, icon, categories, items, **lantern color** per design spec), zero code changes.
- Static hosting on **GitHub Pages** (free, lives in the same repo, no backend to babysit).
- "Backend" for v0 = localStorage. This is the *best working* backend for an offline packing app — an honest choice, not a shortcut.

## 7. Known limitation (document it, don't hide it)
A plain web page can only fire the 30-min popup **while the tab is open**. v0 mitigations: countdown always visible + **calendar handoff (F13)** — the .ics alert is delivered by the phone OS itself, app open or not. Optional browser notification (Notification API) for the tab-in-background case. True web push (app fully closed) needs a PWA + push service → v1, parked in §9.

## 8. Success criteria for v0
- Preethi can pack for a real trip using only the app, on her phone.
- The 30-min popup fires and correctly lists unchecked items.
- Repo is clean enough to show an employer: README, small commits, no dead code.
- Preethi can explain what every file does (anti-vibecoding rule).

## 9. Future versions (parking lot — do NOT build now)
- **v1**: PWA (install to home screen + real web push notifications, replacing the calendar workaround), trip history, share list as text/image. **Light/dark theme toggle** (all colors are CSS variables, so dark mode = one extra variable set + saved preference).
- **v2**: More templates (work trip, international by country, winter, family/kids), duplicate-and-edit past trips.
- **v3**: User-selectable color themes (e.g. Forest / Daybreak / dark variants of each), theme stored per user device.
- **v4**: "Load zones" (suitcase / carry-on / glovebox / camp kit), pack-with-partner shared lists, weather-aware item suggestions, one-tap link from Nomad Studio blog posts → app.
- **v5 (AI flavor, later)**: "describe your trip in a sentence → app suggests a custom checklist" — great Code Compass-adjacent portfolio story.

## 10. Name
**PacknGo** — approved 2026-12-02.

---

# Appendix A — Seed checklist data (extracted from the two blog giveaways)

## A1. Road Trip Packing Checklist (5 categories)
**1. Trip Needs** — Personal ID + vehicle documents (passport if applicable) · Clothing (packing cubes) · Food & snacks (healthy) · Cash & coins (tolls, unmanned park gates) · Drinking water (bottles + 5-gal reserve, plan refill stops) · Cooler · Photography/video gear (+ batteries, tripod, SD cards, cables) · Offline maps downloaded + apps (Gasbuddy, FreeRoam, Waze, Rest Stop)

**2. Personal Comfort Kit** — Pillows & blankets · Versatile clothing for all weathers · Flip flops, sunglasses, hat, umbrella · Glovebox kit (lip balm, sanitizer, sunscreen, moisturizer, comb, tissues, pen, gum/candy) · Toiletry kit (face wash, wet wipes, toothbrushes, travel-size bathing) · Seat-belt sponge

**3. Safety Kit** — Medicines + first-aid kit · Flashlight, headlamp, whistle · Mosquito repellent (cream/spray/bands) · Bear spray (backcountry)

**4. Entertainment & Electronics** — 12V inverter (charge only while engine runs) · Phone holder + charging cables · Playlists, audiobooks, games/cards

**5. Car Care** — Tire maintenance kit (pressure gauge, tire-change kit, jumper cables, air compressor, basic tools, gloves) · Extra gas plan + full spare tire · Trash bin + garbage bags · Duct tape + multi-tool/Swiss knife · Foil sunshade/window insulation · Disinfecting wipes & paper towels

## A2. Car Camping Essentials Checklist (10 categories)
**1. Sleeping kit** — Mattress/foam pad · Blankets/comforters · Sleeping bag · Pillows
**2. Shower & toilet kit** — Face wash, wet wipes, water bottle · Hangable toiletry kit · Bucket potty + garbage bags (remote sites)
**3. Cooking kit** — Portable stove + gas refills · 5-gal + 1-gal water cans · Mini spice box · Cutting board, knife, pan, pot, spatula, serving spoon · Plates, bowls, garbage bags · Dish soap + scrub + tissues · Foldable table (boondocking)
**4. Cooler** — Drinks, snacks, cooking ingredients
**5. Inverter & chargers** — 12V inverter · Phone chargers · (Charge only while vehicle running)
**6. Medicine kit** — Cold/fever/nausea/digestion meds, cough drops · Basic first-aid kit
**7. Lighting** — Chargeable/solar lantern · Flashlight · Headlamp · (Optional LED string light)
**8. Window shades** — Reflectix/insulation shades (privacy + warmth)
**9. Camping chairs**
**10. Other essentials** — Campfire starter + wood (per local rules) · Food & snacks · Garbage bags · Footwear bag · Bug spray/mosquito repellent · Comfort extras (fan, eye mask, ear plugs, hand warmers) · Day/night entertainment
*App should also surface the 3 safety tips as a toast card: crack a window for air; keep phone within reach; lantern within arm's reach.*
