# The Nvidia saga: a supply-chain risk map

An interactive research dashboard that uses the November 2026 Nvidia leadership crisis as a case study. The CEO resigned and was reinstated 11 days later. The dashboard uses that crisis to examine AI supply-chain risk: export controls, shell companies, national security, governance, political intervention, key-person risk and dependence on a few suppliers.

It is written for professionals and students who may not be familiar with governance, financial or political terms. The language is plain and every term is explained.

> **Developing story.** The content reflects reporting and records up to the date shown in `data/meta.json` (`lastUpdated`). Many claims are allegations, and each one is labelled as confirmed, reported, alleged or scheduled.

---

## What's inside

| Tab | What it shows |
|---|---|
| Follow the chips (landing page) | Map 1, playing by itself on arrival with a step-by-step note on why each hop is a security issue: Nvidia → server makers → Megaspeed group → customers in labelled lanes, with a step-by-step route (play, pause, previous/next step), a who's-who table and shell-company warning signs |
| One-pager | Executive summary, top risks, dates to watch, open questions, discussion questions |
| Overview | Key figures, the story in brief, a guide to the tabs |
| Timeline | Events from 2020 to upcoming hearings, filterable by period and risk lens; stock-market reaction table |
| Into China | Map 2: Alice Huang's family network of companies in China; responses from Beijing and the region |
| Risk lens | Ten risk lenses, sorted by risk level, each with why it matters, the evidence, the signal to watch and a foresight question |
| Who wants what | An incentive map of each player |
| What to watch | Upcoming dates and three scenarios |
| How to dissect a scandal | A six-step method, the "spot the red flag" practice game and past cases in date order |
| Evidence and glossary | An evidence table (confirmed vs alleged), plain-English glossary, sources |

## Project structure

```
.
├── index.html                 # page shell: masthead, tab bar, empty panels
├── assets/
│   ├── css/styles.css         # design tokens, layout, components, light/dark, print
│   ├── img/                   # site icon and link-preview image
│   └── js/
│       ├── app.js             # boot, data loading, hash routing, tab transitions
│       ├── network.js         # reusable SVG network map (filters, play/pause route)
│       ├── timeline.js        # timeline filters + stock-move table
│       ├── lens.js            # risk-lens tiles and detail panel
│       ├── quiz.js            # "spot the red flag"
│       ├── tables.js          # one-pager, overview, text tabs and all plain tables
│       └── util.js            # escaping, small helpers
├── data/                      # ALL content lives here, edited without touching code
│   ├── meta.json              # title, lastUpdated, key figures, story in brief, tab guide, scenarios, footer text
│   ├── brief.json             # one-pager
│   ├── timeline.json
│   ├── stock-moves.json
│   ├── network-sea.json       # map 1 nodes + edges + route + lanes
│   ├── network-china.json     # map 2 nodes + edges
│   ├── people.json            # who's who
│   ├── shells.json            # shell-company warning signs
│   ├── china-response.json    # "What the China records add" + responses
│   ├── lenses.json
│   ├── incentives.json
│   ├── watch.json
│   ├── method.json            # six steps + "why researchers should care"
│   ├── quiz.json
│   ├── precedents.json        # past cases, chronological
│   ├── ledger.json
│   ├── glossary.json
│   └── sources.json
├── scripts/
│   └── validate-data.mjs      # no-dependency checks run locally and in CI
├── reference/index.html       # the original single-file build (source of truth for content)
├── docs/
│   ├── BUILD_SPEC.md          # architecture, schemas, design system, acceptance criteria
│   └── EDITORIAL_GUIDE.md     # writing rules, evidence labels, update procedure
├── .github/
│   ├── copilot-instructions.md   # project rules for AI agents (add your copy)
│   └── workflows/deploy-pages.yml # validates the data, then publishes the site
├── .nojekyll                  # tells GitHub Pages to serve files exactly as committed
├── .gitignore
└── PROMPT_VSCODE.md           # prompts to build the site with an AI agent in VS Code
```

`reference/index.html` works on its own as a single file. Open it in a browser to see the finished dashboard the new build must match.

## Run locally

The site loads JSON with `fetch`, so it must be served over HTTP. Opening `index.html` directly as a file will not load the data.

```bash
# from the repo root, any one of these:
python3 -m http.server 8000
npx serve .
```

Then open http://localhost:8000.

Validate the data before committing:

```bash
node scripts/validate-data.mjs
```

## Publish on GitHub Pages

1. Push the repo to GitHub (the default branch should be `main`).
2. In the repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy-pages.yml`, which validates the data and publishes the site.
4. The site appears at `https://<your-user>.github.io/<repo-name>/`.

All paths in the site are relative, so it works under the `/<repo-name>/` subpath without changes.

## Updating the content (developing story)

1. Edit the relevant file in `data/`. Do not put content in JavaScript.
2. Give every new fact a status (`c` confirmed, `r` reported, `a` alleged, `s` scheduled) and a source in `sources.json`.
3. Update `lastUpdated` in `data/meta.json`. It drives the "Last updated" line in the masthead and the one-pager header.
4. Move events from "scheduled" to "confirmed" once they happen. Add new upcoming dates to `watch.json` and `timeline.json`.
5. Run `node scripts/validate-data.mjs`, check the site locally, then commit.

See `docs/EDITORIAL_GUIDE.md` for the writing rules.

## Data sources

- **News reporting**, gathered with the Tavily search API: The New York Times, Reuters, Bloomberg, Financial Times, Wall Street Journal, CNBC, BBC and others. Each item is listed in `data/sources.json`.
- **Company and customs records** from Sayari's knowledge graph: registries in Singapore, Malaysia, Australia, Hong Kong and China, and trade data. Links to Sayari Graph need a Sayari account. Sayari risk flags are signals worth checking, not findings of wrongdoing.

## Disclaimer

Prepared for academic study. Nothing here alleges wrongdoing beyond what the cited sources state. The people and companies named have not been found liable for the matters described. Several deny the allegations, and China's foreign ministry has called the spying claims groundless.

## License

Choose a licence before publishing. A common pairing is MIT for the code and CC BY 4.0 for the written content. Quoted material remains under its original copyright.
