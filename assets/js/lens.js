// Risk lens tab: tiles sorted High then Medium, and the detail panel (BUILD_SPEC §4.3).
import { esc, $, ul, reducedMotion } from "./util.js";

const isHigh = (l) => l.level === "high";

export function renderLens({ lenses }) {
  // High first, then Medium; data order kept within each level.
  const sorted = [...lenses.filter(isHigh), ...lenses.filter((l) => !isHigh(l))];
  const tiles = $("tiles");
  const detail = $("lensd");

  tiles.innerHTML = sorted
    .map((l, i) =>
      `<button type="button" class="${isHigh(l) ? "hi" : ""}" data-k="${esc(l.key)}" aria-pressed="${i === 0}">` +
      `<span>${esc(l.title)}</span><span class="lvl ${isHigh(l) ? "h" : "m"}">${isHigh(l) ? "High" : "Medium"}</span></button>`
    )
    .join("");

  function show(key, animate) {
    const l = lenses.find((x) => x.key === key);
    if (!l) return;
    tiles.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === key ? "true" : "false"));

    // The political-intervention lens carries two extra columns.
    const evidence = l.impact?.length
      ? `<div class="two"><div><h4>What happened</h4>${ul(l.evidence)}</div>` +
        `<div><h4>Perceived impact and governance concerns</h4>${ul(l.impact)}` +
        `<h4>The case made for the intervention</h4>${ul(l.caseFor || [])}</div></div>`
      : `<h4>The evidence</h4>${ul(l.evidence)}`;

    detail.innerHTML =
      `<span class="lvl ${isHigh(l) ? "h" : "m"}">${isHigh(l) ? "High risk" : "Medium risk"}</span>` +
      `<h3>${esc(l.title)}</h3><p class="lead">${esc(l.description)}</p>` +
      `<p class="why"><strong>Why it matters:</strong> ${esc(l.why)}</p>` +
      evidence +
      `<div class="two"><div><h4>Signal to watch</h4><p>${esc(l.signal)}</p></div>` +
      `<div><h4>Foresight question</h4><p><strong>${esc(l.question)}</strong></p></div></div>`;

    if (animate) {
      detail.style.animation = "none";
      void detail.offsetWidth; // restart the rise animation
      detail.style.animation = "rise .28s ease both";
    }
  }

  tiles.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    show(b.dataset.k, true);
    detail.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  });

  show(sorted[0].key, false);
}
