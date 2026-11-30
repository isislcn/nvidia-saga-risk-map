// "Spot the red flag" practice game on the method tab (BUILD_SPEC §4.4).
import { esc, $ } from "./util.js";

export function renderQuiz({ quiz: facts, lenses }) {
  const box = $("quiz");
  const title = Object.fromEntries(lenses.map((l) => [l.key, l.title]));
  let qi = 0;
  let score = 0;
  let answered = false;

  function draw() {
    if (qi >= facts.length) {
      box.innerHTML =
        `<p><strong>You finished: ${score} of ${facts.length} right on the first try.</strong></p>` +
        `<p>Notice how often one fact touched two or three lenses. That overlap is the point: real risks travel together.</p>` +
        `<button type="button" data-act="restart">Start again</button>`;
      return;
    }
    answered = false;
    const q = facts[qi];
    box.innerHTML =
      `<p class="small mute">Fact ${qi + 1} of ${facts.length} · score ${score}</p>` +
      `<p class="fact">${esc(q.fact)}</p>` +
      `<div class="opts">${lenses.map((l) => `<button type="button" data-k="${esc(l.key)}">${esc(l.short)}</button>`).join("")}</div>` +
      `<div class="fb" aria-live="polite"></div>`;
  }

  function answer(btn) {
    if (answered) return;
    answered = true;
    const q = facts[qi];
    const ok = btn.dataset.k === q.answer;
    if (ok) score++;
    box.querySelectorAll(".opts button").forEach((b) => {
      if (b.dataset.k === q.answer) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
    });
    box.querySelector(".fb").innerHTML =
      `<p><strong>${ok ? "Right." : "Close, but the main lens is " + esc(title[q.answer]) + "."}</strong> ` +
      `It also touches ${q.also.map((a) => esc(title[a])).join(" and ")}.</p>` +
      `<p>${esc(q.ask)}</p><button type="button" data-act="next">Next fact</button>`;
    box.querySelector("[data-act=next]").focus();
  }

  // One delegated listener survives every redraw.
  box.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.act === "next") { qi++; draw(); box.querySelector(".opts button")?.focus(); }
    else if (b.dataset.act === "restart") { qi = 0; score = 0; draw(); box.querySelector(".opts button")?.focus(); }
    else if (b.dataset.k) answer(b);
  });

  draw();
}
