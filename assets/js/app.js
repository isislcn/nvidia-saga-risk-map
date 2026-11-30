// Boot: load all data, render the page, run hash routing and tab transitions.
import { esc, $, reducedMotion } from "./util.js";
import {
  renderBrief, renderOverview, renderPlayers, renderWatch,
  renderMethod, renderEvidence, renderChipsTables, renderChinaText,
} from "./tables.js";
import { renderTimeline } from "./timeline.js";
import { renderLens } from "./lens.js";
import { renderQuiz } from "./quiz.js";
import { renderMaps } from "./network.js";

const DATA_FILES = [
  "meta", "brief", "timeline", "stock-moves", "network-sea", "network-china",
  "people", "shells", "china-response", "lenses", "incentives", "watch",
  "method", "quiz", "precedents", "ledger", "glossary", "sources",
];

// Component renderers, each called as render(data).
const RENDERERS = [
  renderBrief, renderOverview, renderPlayers, renderWatch,
  renderMethod, renderEvidence, renderChipsTables, renderChinaText,
  renderTimeline, renderLens, renderQuiz, renderMaps,
];

/* ---------- data loading ---------- */

async function loadData() {
  const entries = await Promise.all(
    DATA_FILES.map(async (name) => {
      const res = await fetch(`./data/${name}.json`);
      if (!res.ok) throw new Error(`data/${name}.json could not be loaded (HTTP ${res.status}).`);
      try {
        return [name, await res.json()];
      } catch (e) {
        throw new Error(`data/${name}.json is not valid JSON.`);
      }
    })
  );
  return Object.fromEntries(entries);
}

function showLoadError(err) {
  const box = $("load-error");
  const local = location.protocol === "file:";
  box.innerHTML =
    `<p><strong>The content could not be loaded.</strong> ${esc(err.message)}</p>` +
    (local
      ? `<p>This page reads its data with fetch, so it has to be served over HTTP (for example <code>python3 -m http.server 8000</code>), not opened as a file.</p>`
      : "") +
    `<p>You can read the complete single-file version instead: <a href="./reference/index.html">open the reference dashboard</a>.</p>`;
  box.hidden = false;
}

/* ---------- tabs and routing ---------- */

const tabBar = $("tabs");
const tabLinks = [...tabBar.querySelectorAll("a[role=tab]")];
const TAB_IDS = tabLinks.map((a) => a.getAttribute("href").slice(1));
const TAB_LABELS = Object.fromEntries(tabLinks.map((a) => [a.getAttribute("href").slice(1), a.textContent.trim()]));

/** Previous / next links at the foot of every panel, from the tab order. */
function addPrevNext() {
  TAB_IDS.forEach((id, i) => {
    const panel = $("p-" + id);
    if (!panel || panel.querySelector(":scope > .pn")) return;
    const prev = TAB_IDS[i - 1];
    const next = TAB_IDS[i + 1];
    panel.insertAdjacentHTML(
      "beforeend",
      `<div class="pn">${prev ? `<a href="#${prev}" class="small">← ${esc(TAB_LABELS[prev])}</a>` : "<span></span>"}` +
        `${next ? `<a href="#${next}"><strong>Next: ${esc(TAB_LABELS[next])} →</strong></a>` : ""}</div>`
    );
  });
}

/** Small numbered label above each tab's first heading, e.g. "04 · Follow the chips". */
function addSectionLabels() {
  TAB_IDS.forEach((id, i) => {
    const h = document.querySelector(`#p-${id} > h2, #p-${id} .top h1`);
    if (h) h.dataset.eyebrow = `${String(i + 1).padStart(2, "0")} · ${TAB_LABELS[id]}`;
  });
}

/** Where the tab bar sits before it sticks: directly under the masthead. */
function tabBarTop() {
  const mast = document.querySelector(".mast");
  return mast ? mast.getBoundingClientRect().bottom + window.scrollY : 0;
}

function show(first) {
  const hash = location.hash.slice(1);
  const id = TAB_IDS.includes(hash) ? hash : TAB_IDS[0];
  TAB_IDS.forEach((x) => $("p-" + x)?.classList.toggle("on", x === id));
  tabLinks.forEach((a) => {
    const on = a.getAttribute("href") === "#" + id;
    a.setAttribute("aria-selected", on ? "true" : "false");
    if (on) {
      // Bring the active tab into view inside the sideways-scrolling bar without moving the page.
      const left = a.offsetLeft - (tabBar.clientWidth - a.offsetWidth) / 2;
      tabBar.scrollTo({ left, behavior: first || reducedMotion() ? "auto" : "smooth" });
    }
  });
  if (!first) {
    const top = tabBarTop();
    if (window.scrollY > top) window.scrollTo({ top, behavior: reducedMotion() ? "auto" : "smooth" });
  }
  document.dispatchEvent(new CustomEvent("tabchange", { detail: { id } }));
}

/* ---------- shell content from meta.json ---------- */

function renderShell(data) {
  const meta = data.meta;
  // Title in two parts: the name before the colon is bold, the rest is a lighter subtitle.
  const [name, ...rest] = meta.title.split(":");
  $("site-title").innerHTML = rest.length
    ? `<span class="t1">${esc(name)}</span><span class="t2">${esc(rest.join(":").trim())}</span>`
    : `<span class="t1">${esc(meta.title)}</span>`;
  const upd = $("upd");
  upd.textContent = `Last updated ${meta.lastUpdated} · developing story`;
  upd.hidden = false;
  $("disclaimer").textContent = meta.disclaimer;
  $("foot-name").textContent = name.trim();
  $("foot-about").textContent = meta.about || "";
  $("foot-updated").textContent = `Last updated ${meta.lastUpdated} · developing story`;
  $("foot-method").textContent = meta.method;

  // "How to use this site": every tab except Overview, in tab order.
  const blurbs = Object.fromEntries((meta.tabs || []).map((t) => [t.id, t]));
  $("guide").innerHTML = TAB_IDS.filter((id) => id !== "overview")
    .map((id) => `<a href="#${id}"><b>${esc(blurbs[id]?.label || TAB_LABELS[id])}</b><span>${esc(blurbs[id]?.blurb || "")}</span></a>`)
    .join("");
}

/* ---------- light / dark toggle ---------- */

/** Starts in the visitor's own mode; a click switches and is remembered on later visits. */
function setupThemeToggle() {
  const btn = $("themebtn");
  if (!btn) return;
  const root = document.documentElement;
  const sys = matchMedia("(prefers-color-scheme: dark)");
  const current = () => root.dataset.theme || (sys.matches ? "dark" : "light");
  const sync = () => {
    const mode = current();
    const label = `Switch to ${mode === "dark" ? "light" : "dark"} mode`;
    btn.dataset.mode = mode;
    btn.setAttribute("aria-label", label);
    btn.title = label;
  };
  btn.addEventListener("click", () => {
    const next = current() === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { /* storage blocked: still switches for this visit */ }
    sync();
  });
  sys.addEventListener("change", sync);
  sync();
}

/* ---------- boot ---------- */

async function boot() {
  addPrevNext();
  addSectionLabels();
  setupThemeToggle();
  window.addEventListener("hashchange", () => show(false));
  show(true);

  let data;
  try {
    data = await loadData();
  } catch (err) {
    console.error(err);
    showLoadError(err);
    return;
  }

  renderShell(data);
  for (const render of RENDERERS) {
    try {
      render(data);
    } catch (err) {
      console.error(err);
      showLoadError(new Error(`Part of the page failed to render: ${err.message}`));
    }
  }
}

boot();
