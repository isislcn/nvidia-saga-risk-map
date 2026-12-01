# Build specification

This is the technical specification for rebuilding `reference/index.html` as a maintainable, data-driven static site for GitHub Pages. **The reference file is the source of truth for content, wording, layout and behaviour.** This spec describes how to restructure it, not how to redesign it.

---

## 1. Goals and constraints

- **Static only.** Plain HTML, CSS and JavaScript (ES modules). No framework and no build step. The only external resource is Google Fonts (Manrope).
- **Content separated from code.** Every word, number, date and link lives in `data/*.json`. JavaScript only renders it.
- **Feature parity.** Every tab, table, filter, map, animation and quiz behaves as in the reference. (The reference's copy button was removed at the author's request.)
- **Works under a subpath.** All URLs are relative (`./data/...`, `./assets/...`), because GitHub Pages serves the site at `/<repo>/`.
- **Accessible and responsive.** It must work at 360 px, 720 px and 1300 px wide, with no sideways page scroll. It supports light and dark mode, reduced motion and keyboard use.
- **Safe rendering.** All data is inserted as text: use `textContent`, or escape `& < > " '` before building HTML strings. Only `https://` URLs from `sources.json`, or URLs built from Sayari entity IDs, become links.

## 2. Page shell (`index.html`)

- `<title>Nvidia Saga Risk Map</title>`, viewport meta, preconnect plus a Google Fonts link for Manrope 400–800.
- A masthead with the site name and a **"Last updated {date} · developing story"** line, filled from `meta.json`. The title is split at its colon: the name before it is bold, the rest is an emerald subtitle. The last-updated line is quiet 11 px text in the lower-right corner of the band. A light/dark toggle sits in the top-right corner: the page starts in the visitor's system mode, and a click sets `data-theme` on `<html>` and remembers it in `localStorage` (`theme`). A small inline script in `<head>` applies the saved choice before the page paints.
- A sticky tab bar, `<nav role="tablist">`, with links in this order:
  1. `#chips` Follow the chips *(the landing page: default when there is no hash)*
  2. `#brief` One-pager
  3. `#overview` Overview
  4. `#timeline` Timeline
  5. `#china` Into China
  6. `#lens` Risk lens
  7. `#players` Who wants what
  8. `#watch` What to watch
  9. `#method` How to dissect a scandal
  10. `#evidence` Evidence and glossary
- One `<section class="panel" id="p-{id}" role="tabpanel">` per tab, containing static headings and empty containers that the JavaScript fills.
- A footer disclaimer, taken from `meta.json`.
- A `<noscript>` message pointing to `reference/index.html`.

## 3. Routing and transitions (`app.js`)

- Hash routing with plain ASCII ids only (no `#/path` and no query strings). Do not use reserved ids (`settings`, `sidebar`, `customize`, `upgrade`, `downloads`, `comment-*`).
- On load and on `hashchange`, show the matching panel, or the first tab if the hash doesn't match. Set `aria-selected` on the matching tab and scroll it into view horizontally.
- **Transition:** the panel fades and rises over 0.32 s. When switching tabs, if the reader has scrolled past the tab bar, scroll smoothly back to it. Under `prefers-reduced-motion`, turn off all animation and smooth scrolling.
- Each panel ends with **"← Previous tab"** and **"Next: {tab} →"** links, generated from the tab order.
- Overview includes a "How to use this site" grid of tab cards. It lists every tab except Overview itself.
- **Data loading:** fetch all JSON files in parallel with `Promise.all`, then render. If loading fails, show a visible error that links to `reference/index.html`.

## 4. Components

### 4.1 Network map (`network.js`)
A reusable factory: `createNetwork({svgEl, figEl, detailEl, controlsEl, data})`.

- Draw it in an absolutely positioned SVG inside `.fig`, sized from `clientWidth`/`clientHeight`. Redraw it when the size changes (`ResizeObserver`), when its tab opens, and once the web font has loaded.
- **Two layouts per node.** Desktop uses `x,y`; narrow screens (width < 620 px) use `nx,ny`. Both are fractions from 0 to 1. Cards are kept inside the map edges.
- **Nodes are small rounded cards** showing the name (`display` when the map is at least 1000 px wide, otherwise `short`) and, for companies, the place of registration (`country`) in fine print under it:
  - cards are raised (a darker 4 px base under the face, a soft sheen and shadow) and lift 2 px on hover or focus;
  - a small 2.5D icon on the left, in the group colour (`co` emerald, `own` slate, `ppl` claret, `gov` ink): a factory for makers of chips or servers (`"icon": "factory"` in the data), an office block for other companies and owners, a figure for people, a pillared building for government;
  - alleged nodes (`status:"a"`) get a small claret dot in the corner;
  - the role (`kind`) appears as a small line under the card when it is pointed at or focused (desktop only);
  - after placement, overlapping cards are pushed apart (mostly up and down, so lanes keep their columns), leaving at least 12 px side by side and 8 px stacked.
- **Lanes (optional, desktop only).** `lanes: [{label, from, to}]` in the data draws shaded columns with uppercase headers. Map 1 uses Chipmaker / Server makers / Megaspeed group / Customers and destinations.
- **Edges:** `[from, to, type, suspected(0|1), label]`, plus an optional sixth item `"ship"` for physical shipments of chips or servers. A small cargo ship sails along each shipment link (SVG `animateMotion`); under reduced motion it sits still mid-way. Loans, rentals, payments and airfreight get no ship.
- **Picture key** above each map explains the icons and the ship; it lists only what that map uses.
  - Drawn as gentle curves that bow to the left of their direction, so links in opposite directions separate. Links of different types between the same two nodes are fanned apart.
  - Types and line styles: `chips` (emerald, solid), `own` (slate, dashed), `ppl` (claret, dotted). Suspected edges are drawn at reduced opacity.
  - Arrowheads use `markerUnits="userSpaceOnUse"`. Links start and end at the card edges.
  - A link's label appears only when that link is pointed at, or for the current route step.
- **Opening view:** `defaultFilter` in the data (map 1: `chips`). Besides the filtered links, the selected card's own links are always drawn.
- **Focus:** pointing at a card (or tabbing to it) highlights its links and neighbours and dims the rest. Clicking a card, or pressing Enter or Space on it, selects it (gold fill), highlights its links and fills the detail panel. The panel shows a status tag, name, "Registered in: {country}" (companies only), role, bullet points, "Why it matters" and an optional Sayari link (`https://graph.sayari.com/resource/entity/{sy}`).
- **Filters:** All links / Chips and money / Ownership / People, as toggle buttons with `aria-pressed`.
- **Route playback** (map 1 only):
  - The route lists node ids, e.g. `nvidia → mega → speed → alibaba → zlab` then `speed → china`.
  - While it plays, everything off the route fades; the route links are numbered on the map, and the current step's link is bold and labelled.
  - A gold chip token travels each leg along its curve in 3 s, then pauses 6.5 s on the card, slow enough to follow and to read the step's security note.
  - **Landing autoplay:** when the page opens on map 1 (no hash or `#chips`), the route plays once by itself after the font loads. It does not autoplay under reduced motion. Leaving the tab stops it and returns the map to its opening view.
  - **Security story box** (`#story1`): on desktop it sits above the detail panel; on phones, above the map. It shows `routeTitle` and `routeIntro` when idle, "Step n of N", the two short names, step dots and `routeWhy[n]` while playing, and `routeEnd` when the route finishes. All states are stacked in one grid cell so the box never changes height.
  - Map 1's layout puts the map high on the page: heading, controls, line legend and picture key, then the map; the reading guide, route note and lane legend follow the map.
  - The detail panel shows a caption, `Step n of N: A → B (edge label)`, and the list of all steps with the current one in bold.
  - **Pause/Resume** toggles without losing position; it is disabled when nothing is playing.
  - **← Previous step / Next step →** jump to the end of a step and hold there; Resume continues from that point.
  - Clicking a card stops playback. Under reduced motion the token jumps between cards, but the pauses stay.
  - Below the map, a note explains that most servers went from Aivres straight to Speedmatrix.

### 4.2 Timeline (`timeline.js`)
- Two filter rows:
  - **Period:** Whole story / Build-up / Crisis weeks / Coming up. These match each event's `period` value of 0, 1 or 2.
  - **Lens:** All lenses plus the 10 short lens names.
- Each event shows the date, a status tag (`c` confirmed is green, `r` reported is amber, `a` alleged is claret, `s` scheduled is blue), the title, a detail line and its lens names. Crisis-week dots are gold; upcoming dots are emerald.
- **Stock-move table:**
  - Columns: Day and trigger | diverging bar | price change % | **company value change (±$, labelled "reported" or "est.")**.
  - Bars are scaled to the largest move. Rises are green and to the right; falls are red and to the left. Context rows (`ctx:true`) are grey.
  - Above the table, a "How to read this" paragraph; below it, a numbered "Three things it tells us" list (from data).

### 4.3 Risk lens (`lens.js`)
- A tile grid sorted **High first, then Medium**, keeping the data order within each level.
- **High tiles** are fully gold (`#f2c14e`) with a 2 px dark outline and a black-outlined "High" badge. **Medium tiles** are white with a grey outline.
- **Selected tile:** a High tile gets a double ring (`box-shadow: 0 0 0 3px bg, 0 0 0 6px #101418`); a Medium tile is inverted to ink.
- **Detail panel**, in this order:
  - risk badge
  - title
  - short description (lead)
  - **"Why it matters"**, with a gold left border
  - **Evidence**
  - **Signal to watch** and **Foresight question**, side by side
- The political-intervention lens also has the columns "Perceived impact and governance concerns" and "The case made for the intervention".

### 4.4 Quiz, "Spot the red flag" (`quiz.js`)
- Shows one fact at a time, with all 10 lens buttons (short names).
- **On answer:** the correct button turns green and a wrong pick is outlined in red. The feedback says "Right." or "Close, but the main lens is X.", followed by "It also touches Y and Z.", the analyst's follow-up question, and a "Next fact" button.
- At the end it shows the score and a "Start again" button.
- Introductory text explains what the game does.

### 4.5 Tables (`tables.js`)
- These tables use the `.stack` pattern: below 600 px each row becomes a card, with labels from `data-l` attributes generated by script:
  - incentives
  - watch list
  - **precedents (sorted by date ascending)**
  - evidence ledger
  - who's who
  - shell-company signs
  - one-pager risks
- Ledger statuses map to tags: Confirmed or Records = green; Reported = amber; Alleged, Disputed, Not supported or Claimed by critics = claret.

### 4.6 One-pager
- **Header line:** "Executive summary · last updated {date} · developing story".
- **Bottom line:** a gold box with a dark 2 px outline.
- Two columns: *What happened* and *Why it matters*.
- A top-risks table (Risk | Rating badge | In one line).
- Two columns: *What to watch* (a date table with dates that don't wrap) and *What we still don't know*.
- Discussion questions grouped into *Policy and security*, *Governance* and *Research method*, numbered continuously.

## 5. Data schemas

All files are UTF-8 JSON. Dates are display strings, kept exactly as in the reference ("23 Nov", "About 4 Dec").

```jsonc
// meta.json
{ "title": "...", "lastUpdated": "29 November 2026", "headline": "...", "lead": "...",
  "method": "...", "figures": [{ "value": "11 days", "label": "...", "key": true }],
  "storyInBrief": "...", "disclaimer": "...",
  "tabs": [{ "id": "brief", "label": "One-pager", "blurb": "..." }],      // "How to use this site" cards
  "scenarios": [{ "title": "Patch and move on", "text": "..." }] }        // "Three futures to think with"

// timeline.json
[{ "date": "23 Nov", "title": "...", "detail": "...", "lenses": ["gv","km"], "status": "c|r|a|s", "period": 0 }]

// stock-moves.json
{ "howToRead": "...", "rows": [{ "date": "23 Nov", "trigger": "...", "pct": 31, "value": "+$940bn", "basis": "est.|reported", "ctx": false }],
  "takeaways": [{ "lead": "...", "text": "..." }], "note": "..." }

// network-*.json
{ "start": "mega", "route": [["nvidia","mega","speed","alibaba","zlab"],["speed","china"]] /* or null */,
  "routeNote": "...", "legend": [{ "title": "...", "text": "..." }],
  "routeTitle": "...", "routeIntro": "...", "routeWhy": ["one security note per route leg"], "routeEnd": "...",   // map 1 only
  "nodes": [{ "id": "mega", "label": "Megaspeed International", "short": "Megaspeed", "display": "Megaspeed International",
              "kind": "cloud firm (Singapore)", "country": "Singapore", "x": 0.48, "y": 0.4, "nx": 0.42, "ny": 0.34,
              "group": "co|own|ppl|gov", "status": "c|r|a", "role": "...", "facts": ["..."], "why": "...", "sayari": "FN6-5HO_izVKgXRmQfy1jg" }],
  // "country" (optional, companies only): place of registration. Where that differs from the real base, add it, e.g. "Cayman Islands (China-based)".
  "edges": [["nvidia","mega","chips",0,"sold direct; Cloud Partner"]] }

// lenses.json  (key = short id used everywhere: ns, ci, sh, gv, pol, km, ai, hr, et, fi)
[{ "key": "ns", "title": "...", "short": "National security", "level": "high|medium",
   "description": "...", "why": "...", "evidence": ["..."], "impact": ["..."], "caseFor": ["..."],
   "signal": "...", "question": "..." }]

// quiz.json
[{ "fact": "...", "answer": "sh", "also": ["gv","ns"], "ask": "..." }]

// precedents.json
[{ "case": "OpenAI, November 2023", "sortDate": "2023-11", "what": "...", "pressure": "...", "lesson": "..." }]

// people.json / shells.json / incentives.json / watch.json / ledger.json / glossary.json
// arrays of objects with one key per table column; shells.json adds "level": "strong|mixed|some|operating|not"

// china-response.json  (bold lead-ins are separate fields)
{ "records": [{ "lead": "A family relay of ownership.", "text": "..." }], "recordsNote": "...",
  "china": ["..."], "region": [{ "place": "Singapore", "text": "says it never..." }] }

// sources.json
[{ "title": "...", "url": "https://...", "type": "news|records|analysis" }]
```

**Expected item counts** (they must match the reference): timeline 42, stock rows 7, network-sea 20 nodes, network-china 18 nodes, lenses 10, incentives 8, watch 7, quiz 11, precedents 6, ledger 17, glossary 19, sources 52.

## 6. Design system

Design: **"Lab report"**, inspired by a circuit-board image. It is a pale mint page with forest-green ink, emerald for chips and money, gold for highlights, and a dark circuit-board band across the masthead. It takes the image's mood only, never Nvidia's logo or brand green.

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#f7fbf9` | `#0b1714` |
| `--ink` | `#0d2a22` | `#e8f4ef` |
| `--mute` | `#4d685f` | `#9db7ad` |
| `--line` | `#d2e3dc` | `#24392f` |
| `--panel` | `#eaf4f0` | `#12221d` |
| `--y` (key gold) | `#f2c14e` | `#f2c14e` |
| `--chip` (emerald) | `#0b7d61` | `#4fe0b8` |
| `--own` (slate) | `#5b6f68` | `#a3b8b0` |
| `--ppl` (claret) | `#a3214a` | `#ff8fb0` |
| `--ok` | `#2f6f1f` | `#8fdc7c` |
| `--warn` | `#9a5b00` | `#ffc35a` |
| masthead band | `#0b2620` | `#0b2620` |
| `--head` (headings) | `#0a6650` | `#e8f4ef` |

- **Implementation:** use `color-scheme: light dark` with `light-dark()`. `:root[data-theme=light|dark]` must override, because some hosts set this attribute.
- **Type:** Manrope. Titles are 800 weight with tracking −0.02em and line-height 1.08. Body text is 16–17 px; nothing is smaller than 13 px, except two pieces of fine print: the masthead's last-updated line (11 px) and the country under each map card (10.5 px).
- **Gold** (`--y`) is used only for: the key figure, the bottom-line box, High risk tiles and badges, selected map nodes and the route token.
- **Headings** (h1–h3) use `--head`: deep emerald in light mode, pale ink in dark mode.
- **Circuit motif:** the masthead's circuit traces recur as a trace after each section label, a trace divider above the Previous/Next links, and a thin strip on the top edge of the One-pager card and the footer. None of them run behind text, and none print.
- **Shape:** tabs and buttons are rounded rectangles (8 px corners); risk badges and status tags use 6 px corners.
- **Controls** are at least 44 px tall with a visible focus ring (`outline: 3px solid var(--chip)`). Pressed state uses `aria-pressed`.
- **Layout:** content max-width 1240 px, gutter `max(5vw,16px)`. Every grid uses `minmax(0,1fr)` tracks. Wide tables sit in `overflow-x:auto` wrappers.

## 7. Accessibility

- The tab bar uses `role="tablist"` and each panel uses `role="tabpanel"` with an `aria-label`.
- Map nodes have `role="button"`, `tabindex="0"` and an `aria-label` combining the name and role. The detail panel is `aria-live="polite"`.
- Colour is never the only signal: status tags carry words, and suspected edges are explained in the legend.
- Every animation is off under `prefers-reduced-motion`.

## 8. Acceptance checklist

- [ ] With no hash, the site opens on **Follow the chips** and the route plays with its security story (not under reduced motion); each tab's hash deep-links and the browser back button works.
- [ ] The prev/next links on every tab follow the tab order.
- [ ] Map 1 route passes through Megaspeed; Pause/Resume holds position; Previous/Next step work; the step caption and step list update.
- [ ] Both maps redraw on resize and use the narrow layout below 620 px with no overlapping cards at any width; company cards show their country.
- [ ] Risk tiles are sorted High first, High tiles are fully gold with a dark outline, and the detail panel shows "Why it matters".
- [ ] The stock table shows a signed company-value column with "reported"/"est." labels.
- [ ] The past-cases table runs from oldest to newest.
- [ ] The last-updated date appears in the masthead and the one-pager, both from `meta.json`.
- [ ] The light/dark toggle switches the whole page, including the maps, and the choice survives a reload.
- [ ] Item counts match section 5, and `node scripts/validate-data.mjs` passes.
- [ ] No horizontal page scroll at 360 px. Light and dark mode both read well. There are no console errors.
- [ ] Every abbreviation is written out in full at first use on each tab (see the editorial guide).
