// Content tabs that are mostly text and tables: One-pager, Overview, Who wants what,
// What to watch, How to dissect a scandal (except the quiz), Evidence and glossary,
// plus the who's-who and shell-company tables on Follow the chips.
import { esc, $, fillTable, labelTag, levelTag, safeUrl } from "./util.js";

const strong = (s) => `<strong>${esc(s)}</strong>`;

/** Bold a short lead-in label such as "What this does:" at the start of a paragraph. */
function boldLead(text) {
  const m = /^([^:.]{1,40}:)\s([\s\S]*)$/.exec(text);
  return m ? `${strong(m[1])} ${esc(m[2])}` : esc(text);
}

/* ---------- One-pager (BUILD_SPEC §4.6) ---------- */

export function renderBrief({ meta, brief }) {
  $("brief-date").textContent = `Executive summary · last updated ${meta.lastUpdated} · developing story`;
  $("brief-bl").innerHTML = `${strong("Bottom line.")} ${esc(brief.bottomLine)}`;
  $("brief-what").innerHTML = brief.whatHappened.map((x) => `<li>${strong(x.date + ":")} ${esc(x.text)}</li>`).join("");
  $("brief-why").innerHTML = brief.whyMatters.map((x) => `<li>${strong(x.title)} ${esc(x.text)}</li>`).join("");

  fillTable(
    $("brief-risks"),
    brief.topRisks.map((r) => [
      strong(r.risk),
      `<span class="lvl ${r.rating === "High" ? "h" : "m"}">${esc(r.rating)}</span>`,
      esc(r.line),
    ])
  );

  $("brief-watch").tBodies[0].innerHTML = brief.whatToWatch
    .map((w) => `<tr><td class="dt">${esc(w.date)}</td><td>${esc(w.event)}</td></tr>`)
    .join("");

  $("brief-unknowns").innerHTML = brief.unknowns.map((u) => `<li>${esc(u)}</li>`).join("");

  // Discussion questions: grouped, numbered continuously across groups.
  let n = 1;
  $("brief-dq").innerHTML = Object.entries(brief.discussion)
    .map(([group, qs]) => {
      const html = `<div><h4>${esc(group)}</h4><ol${n > 1 ? ` start="${n}"` : ""}>${qs.map((q) => `<li>${esc(q)}</li>`).join("")}</ol></div>`;
      n += qs.length;
      return html;
    })
    .join("");

  const msg = $("copym");
  const blocked = "Copy was blocked here; select the text and copy it instead.";
  $("copyb").addEventListener("click", async () => {
    msg.textContent = "";
    // Some browsers never answer a clipboard request they won't allow; show the fallback after 2 s.
    const slow = setTimeout(() => { if (!msg.textContent) msg.textContent = blocked; }, 2000);
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText($("briefdoc").innerText);
      msg.textContent = "Copied.";
    } catch (e) {
      msg.textContent = blocked;
    } finally {
      clearTimeout(slow);
    }
  });
}

/* ---------- Overview ---------- */

export function renderOverview({ meta }) {
  $("ov-headline").textContent = meta.headline;
  $("ov-lead").textContent = meta.lead;
  $("ov-method").textContent = meta.method;
  $("ov-story").textContent = meta.storyInBrief;
  $("ov-figs").innerHTML = meta.figures
    .map((f) => `<div class="fg${f.key ? " key" : ""}"><b>${esc(f.value)}</b><span>${esc(f.label)}</span></div>`)
    .join("");
}

/* ---------- Who wants what ---------- */

export function renderPlayers({ incentives }) {
  fillTable($("inc"), incentives.map((r) => [strong(r.player), esc(r.want), esc(r.whyReturn), esc(r.cost)]));
}

/* ---------- What to watch ---------- */

export function renderWatch({ watch, meta }) {
  fillTable($("watch"), watch.map((r) => [strong(r.when), esc(r.event), esc(r.question)]), {
    cellAttrs: ['style="white-space:nowrap"'],
  });
  $("scenarios").innerHTML = (meta.scenarios || [])
    .map((s) => `<div class="box" style="margin:0"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`)
    .join("");
}

/* ---------- How to dissect a scandal (steps, quiz intro, past cases, why care) ---------- */

export function renderMethod({ method, precedents }) {
  $("steps").innerHTML = method.steps
    .map((s) => `<div class="step"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`)
    .join("");
  $("quiz-intro").innerHTML = boldLead(method.quizIntro);

  // Past cases always run oldest to newest, whatever order the file is in.
  const cases = [...precedents].sort((a, b) => a.sortDate.localeCompare(b.sortDate));
  fillTable($("prec"), cases.map((r) => [strong(r.case), esc(r.what), esc(r.pressure), esc(r.lesson)]));
  $("prec-note").textContent = method.precedentsNote;

  $("why-care").innerHTML = method.whyCare.map((p) => `<p>${esc(p)}</p>`).join("");
}

/* ---------- Evidence and glossary ---------- */

export function renderEvidence({ ledger, glossary, sources }) {
  fillTable($("led"), ledger.map((r) => [esc(r.claim), labelTag(r.status), esc(r.basis)]), {
    cellAttrs: [null, null, 'class="small"'],
  });
  $("gloss").innerHTML = glossary.map((g) => `<div><dt>${esc(g.term)}</dt><dd>${esc(g.definition)}</dd></div>`).join("");
  $("srcs").innerHTML = sources
    .map((s) => {
      const url = safeUrl(s.url);
      return `<li>${url ? `<a href="${esc(url)}">${esc(s.title)}</a>` : esc(s.title)}</li>`;
    })
    .join("");
}

/* ---------- Into China: what the records add, and the responses ---------- */

export function renderChinaText({ "china-response": cr }) {
  $("cn-records").innerHTML = cr.records.map((r) => `<li>${strong(r.lead)} ${esc(r.text)}</li>`).join("");
  $("cn-records-note").textContent = cr.recordsNote;
  $("cn-china").innerHTML = cr.china.map((s) => `<li>${esc(s)}</li>`).join("");
  $("cn-region").innerHTML = cr.region.map((r) => `<li>${strong(r.place)} ${esc(r.text)}</li>`).join("");
}

/* ---------- Follow the chips: who's who and shell-company signs ---------- */

export function renderChipsTables({ people, shells }) {
  // The reference uses short phone labels for these two tables.
  fillTable($("people"), people.map((p) => [strong(p.person), esc(p.who), esc(p.flags), esc(p.status)]), {
    labels: ["Person", "Who", "Flags", "Status"],
  });
  fillTable($("shells"), shells.map((s) => [strong(s.company), esc(s.signs), levelTag(s.level, s.assessment)]), {
    labels: ["Company", "Signs", "Assessment"],
  });
}
