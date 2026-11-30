# Prompts for building the dashboard in VS Code

These prompts work with an AI coding agent inside VS Code, such as **GitHub Copilot Chat in Agent mode** or **Claude Code**. They rebuild `reference/index.html` as a data-driven static site and publish it on GitHub Pages.

## Before you start

1. Create an empty GitHub repo (for example `nvidia-saga-risk-map`), clone it, and copy this kit into it. The kit is `README.md`, `PROMPT_VSCODE.md`, `docs/`, `reference/` and `.github/`.
2. Open the folder in VS Code.
3. Make sure the agent can read the project rules:
   - **Copilot** reads `.github/copilot-instructions.md` automatically.
   - **Claude Code:** copy that file to `CLAUDE.md` in the repo root (`cp .github/copilot-instructions.md CLAUDE.md`).
4. Install Node 20+ and Python 3. They are used only for the local server and the data check.
5. Run the prompts **one phase at a time**. Review the changes, test locally, and commit before moving on.

---

## Master prompt (paste this first)

```text
You are rebuilding a finished single-file research dashboard as a maintainable static website for GitHub Pages.

Read these files fully before writing any code:
1. reference/index.html  – the finished dashboard. It is the source of truth for all content, wording, layout and behaviour.
2. docs/BUILD_SPEC.md     – target architecture, data schemas, design tokens, component behaviour, acceptance checklist.
3. docs/EDITORIAL_GUIDE.md – writing and evidence-labelling rules.
4. .github/copilot-instructions.md – hard rules for this repo.

Goal: produce index.html + assets/css/styles.css + assets/js/*.js (ES modules) + data/*.json + scripts/validate-data.mjs, exactly as laid out in README.md "Project structure", so that the rebuilt site looks and behaves the same as reference/index.html, with every word, number, date and link moved into JSON.

Constraints:
- Vanilla HTML/CSS/JS only, no frameworks, no build step, no runtime dependencies. Only external resource: Google Fonts (Manrope).
- Relative paths only, so the site works under /<repo>/ on GitHub Pages.
- Render all data as text (textContent or escaped strings). Never invent or reword content.
- Keep the tab order: One-pager (default), Overview, Timeline, Follow the chips, Into China, Risk lens, Who wants what, What to watch, How to dissect a scandal, Evidence and glossary.

Work in the phases I will give you. For now, do not write code. Reply with:
(a) a short summary of the dashboard's tabs and interactive features as you understand them from the reference,
(b) the list of data files you will create, with item counts you found in the reference (compare them with BUILD_SPEC §5 and report any mismatch),
(c) any part of the reference that is ambiguous.
```

---

## Phase 1: extract the content into JSON

```text
Phase 1. Extract every piece of content from reference/index.html into data/*.json, following the schemas in docs/BUILD_SPEC.md §5.

- Copy text exactly, keeping its punctuation, curly quotes and Chinese company names. Do not paraphrase.
- Use the lens keys ns, ci, sh, gv, pol, km, ai, hr, et, fi everywhere.
- meta.json must hold lastUpdated ("29 November 2026"), the headline, lead, key figures, story in brief and disclaimer.
- precedents.json must include a sortDate (YYYY-MM) for each case and be stored oldest first.
- stock-moves.json rows need pct (number), value (signed string, e.g. "+$940bn"), basis ("reported" or "est.") and ctx (true for the 5 Nov context row).
- network-sea.json and network-china.json must keep every node's x, y, nx, ny coordinates, group, status, kind, facts, why and sayari id, plus all edges and (for map 1) the route ["nvidia","mega","speed","alibaba","zlab"],["speed","china"] and the route note.

Then write scripts/validate-data.mjs (Node, no dependencies) that:
- loads every data file and fails with a clear message on invalid JSON;
- checks required fields per schema and allowed values (status c/r/a/s, level high/medium, group co/own/ppl/gov, edge types chips/own/ppl);
- checks every edge and route id exists among that map's nodes, and every lens key used in timeline/quiz exists in lenses.json;
- checks every source URL starts with https://;
- checks precedents are in ascending sortDate order;
- checks the item counts in BUILD_SPEC §5;
- prints a summary and exits non-zero on any error.

Run it and show me the output. Do not build the UI yet.
```

## Phase 2: page shell, styles and routing

```text
Phase 2. Build index.html, assets/css/styles.css, assets/js/util.js and assets/js/app.js.

- Port the CSS from reference/index.html into styles.css, organised as: tokens, base, layout, masthead and tabs, panels and transitions, components, tables, responsive, reduced motion. Keep all values identical (BUILD_SPEC §6).
- index.html: masthead with the site name and the last-updated badge (filled from meta.json), sticky tab bar in the required order, one empty panel per tab with its static heading and container ids, footer disclaimer, and a <noscript> link to reference/index.html.
- app.js: load all JSON files in parallel; on failure show a visible error with a link to reference/index.html. Hash routing as in BUILD_SPEC §3: default tab is #brief; fade/rise transition; smooth scroll back to the tab bar when needed; aria-selected; previous/next links generated at the bottom of each panel; the Overview "How to use this site" grid (all tabs except Overview).
- util.js: an esc() helper, a stack-table helper that adds data-l labels from the header row, and a status-tag helper.

Serve with python3 -m http.server 8000 and confirm every tab opens, deep links work and back/forward work.
```

## Phase 3: render the content tabs

```text
Phase 3. Implement assets/js/tables.js plus the rendering for these tabs, using the data files only:
- One-pager (BUILD_SPEC §4.6), including the copy button and its fallback message.
- Overview (key figures with the yellow key figure, story in brief, tab guide).
- Who wants what, What to watch (table and three scenarios), Evidence and glossary (ledger with status tags, glossary list, sources list).
- How to dissect a scandal: six steps, "why researchers should care", and the precedents table rendered oldest to newest.

Match the reference at 1300 px and 390 px wide. All tables use the .stack pattern on phones.
```

## Phase 4: interactive components

```text
Phase 4. Implement the interactive components exactly as specified in BUILD_SPEC §4:

1. assets/js/timeline.js – period and lens filters, status tags, coloured dots, and the stock-move table with a diverging bar, price %, and a signed company-value column labelled "reported" or "est.", plus "How to read this" and the three takeaways.
2. assets/js/lens.js – tiles sorted High then Medium; High tiles fully yellow with a 2px black outline; selection states; the detail panel order (description, Why it matters, evidence, signal to watch, foresight question; extra columns for the political-intervention lens).
3. assets/js/quiz.js – the "Spot the red flag" game with its intro text, feedback, score and restart.
4. assets/js/network.js – the reusable SVG network factory used by both maps: desktop/narrow layouts, two-line labels on desktop, filters, selection and detail panel, Sayari links, ResizeObserver redraw, and route playback with Play, Pause/Resume, step captions, 1.6 s per leg and a 3.2 s stop at each node, stopping when a node is clicked, and respecting reduced motion.
   Also render the who's-who table, the shell-company warning-signs table, the "What the China records add" box and the China and regional responses on the Into China tab.

After each component, test it in the browser at desktop and phone widths, in light and dark mode, and with keyboard only.
```

## Phase 5: quality check

```text
Phase 5. Go through docs/BUILD_SPEC.md §8 line by line and verify each item. For each one, state pass or fail with evidence, such as the element or behaviour you checked.

Also:
- Compare each tab side by side with reference/index.html and list any differences in wording, order, counts or behaviour, then fix them.
- Check there is no horizontal page scroll at 360 px.
- Check there are no console errors.
- Check every abbreviation is written out in full at first use on each tab (EDITORIAL_GUIDE §2).
- Run node scripts/validate-data.mjs.

Report the final checklist. Do not mark anything as passing that you did not actually check.
```

## Phase 6: publish

```text
Phase 6. Prepare for GitHub Pages:
- Confirm .github/workflows/deploy-pages.yml runs the data validation and deploys the repo root.
- Add a .nojekyll file at the root so files and folders are served exactly as committed.
- Make sure all asset and data paths are relative, and that nothing points to localhost or absolute file paths.
- Update README.md "Project structure" if anything changed.
Then give me the exact git commands to commit and push, and the GitHub settings step (Settings → Pages → Source: GitHub Actions).
```

---

## Maintenance prompts (after launch)

**Add a new development** (for example, after a hearing):
```text
Update the content for a new development, following docs/EDITORIAL_GUIDE.md §7. The development: <describe it, with the source URL(s)>.
Update timeline.json (status, period, lenses), and update any affected one-pager items, watch.json, ledger.json, lens evidence and key figures. Add the sources to sources.json and set meta.json lastUpdated to <date>.
Change no code. Run node scripts/validate-data.mjs and list every file you changed and why.
```

**Mark a scheduled event as done:**
```text
The event "<title>" scheduled for <date> has happened: <what happened, with source>. Change its status from "s" to "c" or "r", rewrite its detail line, move it to the right period, remove it from the one-pager "What to watch" list if it no longer applies, and add any newly announced dates. Update lastUpdated.
```

**Add a node to a map:**
```text
Add a node to <network-sea.json | network-china.json>: <name, role, facts with sources, status, group, Sayari id if any>, linked by <edges>. Choose x/y and nx/ny positions that do not overlap existing labels at 1300 px or 390 px, check both layouts in the browser, and run the validator.
```

**Add a risk lens:**
```text
Add a risk lens "<title>" (key "<xx>", level high|medium) with a description, why it matters, three evidence points with sources, a signal to watch and a foresight question. Add its short name to the timeline filter and quiz options, tag the relevant timeline events and add one quiz fact. Keep the tiles sorted High then Medium. Update the count in BUILD_SPEC §5 and the validator.
```
