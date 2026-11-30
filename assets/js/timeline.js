// Timeline tab: period and lens filters, the event list, and the stock-move table (BUILD_SPEC §4.2).
import { esc, $, statusTag } from "./util.js";

// Filter labels are interface text; the events themselves come from timeline.json.
const PERIODS = [["all", "Whole story"], ["0", "Build-up (2020–Oct 2026)"], ["1", "Crisis weeks"], ["2", "Coming up"]];

/** Toggle-button row: one pressed at a time; calls onPick(key). */
function buttonRow(el, attr, items, onPick) {
  el.innerHTML = items
    .map(([k, t]) => `<button type="button" data-${attr}="${esc(k)}" aria-pressed="${k === "all"}">${esc(t)}</button>`)
    .join("");
  el.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    el.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    onPick(b.dataset[attr]);
  });
}

export function renderTimeline(data) {
  const events = data.timeline;
  const short = Object.fromEntries(data.lenses.map((l) => [l.key, l.short]));
  let period = "all";
  let lens = "all";

  const list = $("tl");
  list.innerHTML = events
    .map((e) => {
      const cls = e.period === 1 ? "hot" : e.period === 2 ? "next" : "";
      return (
        `<li class="${cls}" data-period="${e.period}" data-lenses="${esc(e.lenses.join(" "))}">` +
        `<span class="d">${esc(e.date)}</span> ${statusTag(e.status)}<br><strong>${esc(e.title)}</strong>` +
        `${e.detail ? `<br><span>${esc(e.detail)}</span>` : ""}` +
        `<div class="who">${e.lenses.map((k) => esc(short[k] || k)).join(" · ")}</div></li>`
      );
    })
    .join("");

  const apply = () => {
    [...list.children].forEach((li) => {
      const okL = lens === "all" || li.dataset.lenses.split(" ").includes(lens);
      const okP = period === "all" || li.dataset.period === period;
      li.hidden = !(okL && okP);
    });
  };

  buttonRow($("tlw"), "w", PERIODS, (k) => { period = k; apply(); });
  buttonRow($("tll"), "l", [["all", "All lenses"], ...data.lenses.map((l) => [l.key, l.short])], (k) => { lens = k; apply(); });

  renderMoves(data["stock-moves"]);
}

function renderMoves(sm) {
  $("mv-howto").textContent = sm.howToRead;
  $("mv-note").textContent = sm.note;
  $("mv-takeaways").innerHTML = sm.takeaways.map((t) => `<li><strong>${esc(t.lead)}</strong> ${esc(t.text)}</li>`).join("");

  // Bars are scaled to the largest move in either direction.
  const max = Math.max(...sm.rows.map((r) => Math.abs(r.pct))) || 1;
  $("moves").innerHTML = sm.rows
    .map((r) => {
      const v = r.pct;
      const c = r.ctx;
      const w = (Math.abs(v) / max) * 50;
      const bar = v < 0
        ? `right:50%;width:${w}%;background:${c ? "var(--mute)" : "var(--bad)"}`
        : `left:50%;width:${w}%;background:var(--ok)`;
      const dir = v > 0 ? "up" : "dn";
      const colour = c ? "var(--mute)" : v > 0 ? "var(--ok)" : "var(--bad)";
      return (
        `<div class="mv${c ? " ctx" : ""}">` +
        `<span><strong>${esc(r.date)}</strong><br><span class="small${c ? "" : " mute"}">${esc(r.trigger)}</span></span>` +
        `<span class="bar" aria-hidden="true"><i style="${bar}"></i></span>` +
        `<b class="${c ? "" : dir}">${v > 0 ? "+" : "−"}${Math.abs(v)}%</b>` +
        `<span class="val ${dir}" style="color:${colour}">≈ ${esc(r.value)}<small>${esc(r.basis)}</small></span>` +
        `</div>`
      );
    })
    .join("");
}
