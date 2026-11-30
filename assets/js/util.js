// Small shared helpers. All data is treated as text: anything inserted into an
// HTML string must pass through esc().

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escape & < > " ' so a value can be placed safely in an HTML string or attribute. */
export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

/** Shorthand for getElementById. */
export const $ = (id) => document.getElementById(id);

/** A <ul class="flags"> list of escaped strings. */
export const ul = (items, cls = "flags") =>
  `<ul class="${cls}">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`;

/** True when the reader has asked the system to reduce motion. */
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Only https:// URLs may become links (BUILD_SPEC §1). Returns "" for anything else. */
export const safeUrl = (url) => (/^https:\/\//i.test(String(url)) ? String(url) : "");

/** Link to a Sayari Graph entity from its id. */
export const sayariUrl = (id) => "https://graph.sayari.com/resource/entity/" + encodeURIComponent(id);

/* ---------- status tags ---------- */

// Evidence codes used in timeline.json and the network maps.
export const STATUS = {
  c: { cls: "t-c", short: "confirmed", long: "Records or official statements" },
  r: { cls: "t-r", short: "reported", long: "Reported by major outlets" },
  a: { cls: "t-a", short: "alleged", long: "Alleged or disputed" },
  s: { cls: "t-s", short: "scheduled", long: "Scheduled" },
};

/**
 * HTML for a status tag.
 * form "short" gives the timeline wording (confirmed, reported…);
 * form "long" gives the map detail-panel wording (Records or official statements…).
 */
export function statusTag(code, form = "short") {
  const s = STATUS[code];
  if (!s) return "";
  return `<span class="tag ${s.cls}">${esc(s[form])}</span>`;
}

// Word statuses used in ledger.json, people.json and shells.json (BUILD_SPEC §4.5).
const LABEL_CLASS = {
  "Confirmed": "t-c",
  "Records": "t-c",
  "Reported": "t-r",
  "Alleged": "t-a",
  "Disputed": "t-a",
  "Not supported": "t-a",
  "Claimed by critics": "t-a",
};

// shells.json "level" values.
const LEVEL_CLASS = { strong: "t-a", mixed: "t-r", some: "t-r", operating: "t-c", not: "t-c" };

/** HTML for a tag from a ledger word status, e.g. "Reported". */
export const labelTag = (label) => `<span class="tag ${LABEL_CLASS[label] || ""}">${esc(label)}</span>`;

/** HTML for a shell-company assessment tag, coloured by its level. */
export const levelTag = (level, text) => `<span class="tag ${LEVEL_CLASS[level] || ""}">${esc(text)}</span>`;

/* ---------- tables ---------- */

/**
 * Fill a table's <tbody> with rows of cell HTML, then add data-l labels to every cell
 * from the header row so the .stack pattern can show labels on phones.
 * rows: array of arrays of cell HTML strings (already escaped).
 * opts.labels overrides the header text used for data-l (the reference uses short labels).
 * opts.cellAttrs: optional array of extra attribute strings per column.
 */
export function fillTable(table, rows, opts = {}) {
  const tbody = table.tBodies[0] || table.createTBody();
  const attrs = opts.cellAttrs || [];
  tbody.innerHTML = rows
    .map((cells) => `<tr>${cells.map((c, i) => `<td${attrs[i] ? " " + attrs[i] : ""}>${c}</td>`).join("")}</tr>`)
    .join("");
  stackLabels(table, opts.labels);
}

/** Add data-l labels to each cell, from opts labels or the <thead> text. */
export function stackLabels(table, labels) {
  const heads = labels || [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
  table.querySelectorAll("tbody tr").forEach((tr) => {
    [...tr.cells].forEach((td, i) => {
      if (heads[i] != null) td.setAttribute("data-l", heads[i]);
    });
  });
}
