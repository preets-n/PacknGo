# PacknGo — Design Spec v2.0 (FINAL — paste into every Copilot prompt)
*Locked 2026-12-02: "Linen & Lanterns" palette + Jost titles / Figtree body. All fonts SIL OFL (Google Fonts) — free, commercial use included. Previous "Pine & Linen" (v1.0) archived in mockups-optionC.html as future theme #2.*

## Vibe
Minimalist calm canvas + vibrant color used only as a signal. ~80% of pixels stay neutral (linen, white, ink, mist); lantern colors appear as dots, thin stripes, one button, the progress fill. Loud meaning, quiet surface. Mobile-first: design at 390px; desktop = centered 480px column.

## Colors (CSS variables)
```css
:root{
  --linen:#FCFAF3;     /* app background */
  --surface:#FFFFFF;   /* cards, item rows, fields */
  --ink:#26221C;       /* ALL text, warm near-black */
  --muted:#8A857C;     /* hints, captions */
  --faint:#C2BCAF;     /* placeholder, struck-through done items */
  --line:#EAE5D9;      /* borders, tracks, dashed fields */
  --apricot:#EE7752;   /* DO: primary buttons, road-trip identity */
  --euc:#5FAF8D;       /* DONE: checked boxes, progress fill, camping identity */
  --honey:#F2B134;     /* TIME: countdown dot, snooze button */
  --blueberry:#4E79C7; /* INFO: calendar note, safety category */
  --plum:#8D5B9E;      /* extra categories 4+ */
}
```
**Color language (non-negotiable):** apricot = act · eucalyptus = completed · honey = time · blueberry = information · plum = spare category. Brights never fill large areas.

**Trip identity lanterns (data, not code):** every trip type owns one lantern color — stored as a `color` field on the checklist entry in `checklists.js`, never hardcoded in CSS. It paints: the trip card's 5px stripe, the checklist header dot, and the trip's dot in the brand dot-row on Screen 1.
- Road Trip → apricot `#EE7752`
- Car Camping → eucalyptus `#5FAF8D`
- *(reserved for future checklists, in order — or Preethi assigns):* Work Trip → blueberry · International Trip → plum · Winter/Cold-Weather → honey
New trip type = one new data entry with a color picked from the lantern shelf. Zero CSS changes.

**Category lanterns (data, not code):** each checklist category carries a color token so palettes extend without redesign —
Trip Needs → apricot · Personal Comfort Kit → honey · Safety Kit → blueberry · Entertainment & Electronics → plum · Car Care → eucalyptus. Camping categories cycle the same shelf.

## Fonts (Google Fonts, one link)
```html
<link href="https://fonts.googleapis.com/css2?family=Jost:wght@400;500;600;700&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet">
```
- **Jost** — titles only: screen titles (26–30px/600, letter-spacing .2px), category headers (16px/600), primary button labels (16px/600, letter-spacing 1px), popup title.
- **Figtree** — everything that reads: items (15px/400), hints, placeholder, progress text, pills. Base 16px.
- Copilot rule: *"Title or button label → Jost 600. Reading text → Figtree."* Jost is titles-only (small x-height hurts long reads).

## Layout & navigation
- Single-path wizard, no menus/tabs: Trip Select → Departure → Checklist. Back arrow top-left, ink, Figtree 700.
- Trip cards: white, 1.5px --line border, radius 16px, **5px left stripe in the trip's lantern** (road=apricot, camping=eucalyptus), 52px linen icon tile, › chevron in ink; title Jost 18px/600, subtitle Figtree 13px muted.
- Countdown pill: white bg, 1.5px --line border, ink text, honey dot, radius 999px, fixed at top of checklist.
- Progress: "X of Y packed" + bar (9px, --line track, solid --euc fill, rounded).
- Categories: Jost 600 header + 10px lantern dot + +/− chevron; collapsible; item rows ≥44px.
- Checkbox 21px, radius 6px, 2px #CFC9BA border → checked: --euc fill + white ✓, label --faint + line-through.
- Add-item field, end of each category: dashed 1.5px --line, radius 10px, ＋ in --apricot, placeholder *"Add anything else you think you'll need…"* in --faint (visible, not dominating). User items show small ✕ in --faint.
- Reminder popup = bottom sheet (top radius 24px, linen bg, sheet title Jost): one white card per unchecked item; buttons — **"Packed it"** (--euc bg, white) · **"Not bringing it"** (white, --line border, muted) · **"Remind in 10 min"** (white, --honey border, text #9A6A00).
- Primary button: full-width, bottom (thumb zone), --apricot bg, white Jost 16px/600 ls-1px, radius 14px, padding 16px. ONE per screen.
- Checklist completion: full-width --euc button "Done packing ✓" above a quiet muted "Start new trip" text button.
- My trips sheet: "Active" and "Past" sections separated by a --line divider; past rows use --muted text and a trip-color stripe at 40% opacity. The five-active-trip limit notice uses the same linen bottom-sheet surface and a "Manage trips" button.
- Reminder title identifies the trip by nickname, or by checklist name when no nickname exists.

## Accessibility
Contrast AA everywhere; `role="checkbox"` + `aria-checked`; taps ≥44px; native date/time pickers. Category dots are decoration — category names carry meaning in text too.

## Theming (build with variables only)
No hardcoded hex in components — every color from the variable set. v1 dark mode = one `:root[data-theme=dark]` override set; v3 selectable themes (Pine & Linen = theme #2). Reference: `mockups-optionD.html` is the pixel-perfect target.
