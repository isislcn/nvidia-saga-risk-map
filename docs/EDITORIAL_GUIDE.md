# Editorial guide

Rules for writing and updating the content. They apply to people and AI agents alike.

## 1. Audience and voice

- **Readers:** professionals, researchers and students who know their own field but may not know corporate-governance, financial or Washington jargon.
- **Voice:** plain English, professional and calm. No slang, no jokes, and no talking down ("explain it to your mum" style framing is not used on the site).
- **Sentences:** short. One idea per sentence where possible. Use the active voice.
- **Explain, don't assume.** The first time a concept appears on a tab, explain it briefly in passing, for example "server makers (companies that build chips into complete computers)". Longer explanations go in the glossary.

## 2. Abbreviations

Write every abbreviation out in full the first time it appears in running text **on each tab**, with the short form in brackets if it's used again: "Securities and Exchange Commission (SEC)", "Federal Bureau of Investigation (FBI)", "graphics processing units (GPUs)".
- **Exceptions:** "AI", "US" and "CEO" are familiar enough to use as they are; do not write them out.
- **Headings are never expanded.** The same goes for other labels: buttons, map node names and table headers.
- Company, outlet and person names that happen to be initials (AMD, CNBC, BBC, JD Vance) are names, not abbreviations.

Avoid short forms the reader doesn't need. Product names (H100, H200, Blackwell) are explained once and listed in the glossary.

Do not use: NYT, FT, WSJ, DOJ, BIS, MSS, BVI, KYC, GC, AG, VP, DC (for data centre), SOE, UBO. Write them out instead.

## 3. Evidence labels: the most important rule

Every factual claim must sit in one of four piles, and the wording must match its pile.

| Status | Code | Use for | Wording |
|---|---|---|---|
| Confirmed | `c` | Company filings, official statements, court papers, registry records | State plainly |
| Reported | `r` | Named outlets citing sources | "reported", "according to Reuters" |
| Alleged / disputed | `a` | Anonymous intelligence claims, unproven accusations, denied claims | "allegedly", "US officials believe", followed by the denial |
| Scheduled | `s` | Future events | "scheduled", "expected", "about" for estimated dates |

- Never let a reported or alleged claim do the work of a confirmed one.
- When an allegation is made, give the denial or the "not charged" status next to it.
- Mark **estimates** as estimates ("est.", "about", "roughly") and say how they were worked out.
- Registry and customs records from Sayari count as records, but Sayari **risk flags** are signals, not findings. Say "Sayari flags…", never "X is a sanctioned company" unless it is listed.
- **Name matches** between a registry record and a news report are flagged as unconfirmed unless an identifier links them.

## 4. Fairness and legal care

- People named (Alice Huang, Jensen Huang, Kimberly Powell, Huang Yu, Kang Wei, Kang Kai, Tan Yong Pong and others) are described by what records and reporting show. Do not attach labels such as "spy", "shell", "fraud" or "front" to a person or company. Use "shows warning signs of", "US officials believe" or "reported as" instead.
- Nationality or ethnicity is never treated as evidence.
- **Political content:** present what each side has said and done, with the strongest case on each side (as in the political-intervention lens). Add no verdict of our own on contested questions.
- Keep the footer disclaimer on every page.

## 5. Quoting and copyright

- Quotes must be short (under 15 words), with at most one per source. Otherwise paraphrase in our own words.
- Never copy paragraphs or reproduce an article's structure. Summarise and link.
- Every source used goes in `data/sources.json` with a working `https://` link.

## 6. Numbers and dates

- **Money:** `$4.6bn`, `$270m`, `≈ +$940bn`. Always give the sign on changes. Use "about" for rounded figures.
- **Dates:** "23 November 2026" in prose, "23 Nov" in tables and the timeline, "About 4 Dec" for estimates.
- **Percentages** carry a sign when they show change (`−14%`, `+31%`).

## 7. Updating a developing story

1. Make the change in `data/` only.
2. Update `lastUpdated` in `meta.json`.
3. Set the status on new items and add sources.
4. Once a scheduled event happens: change its status to `c` or `r`, update the detail, move its `period` to the crisis or build-up period as appropriate, and add the next dates.
5. Check the knock-on places: the one-pager ("What to watch" and "What we still don't know"), the ledger, the related lens evidence and the key figures.
6. Run `node scripts/validate-data.mjs`, review the site locally in light and dark mode at phone width, then commit with a message like `content: update to 4 Dec 2026 (10-Q filed)`.

## 8. Style checklist before publishing

- [ ] No unexplained abbreviations on any tab
- [ ] Every claim has a status and a source
- [ ] Allegations carry the denial or the not-charged status
- [ ] Estimates are labelled
- [ ] The last-updated date is changed
- [ ] No quote of 15 words or more; one quote per source at most
