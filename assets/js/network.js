// Reusable SVG network map, used by "Follow the chips" and "Into China" (BUILD_SPEC §4.1).
import { esc, $, ul, statusTag, sayariUrl, reducedMotion } from "./util.js";

const COLOUR = { chips: "var(--chip)", own: "var(--own)", ppl: "var(--ppl)" };
const DASH = { chips: "", own: "7 5", ppl: "2 5" };
const RING = { co: "var(--chip)", own: "var(--own)", ppl: "var(--ppl)", gov: "var(--ink)" };
const FILTERS = [["all", "All links"], ["chips", "Chips and money"], ["own", "Ownership"], ["ppl", "People"]];
const NARROW = 620;      // px: below this the nx/ny layout is used
const LEG_MS = 1600;     // token travel time per leg
const DWELL_MS = 3200;   // pause on each node

/**
 * createNetwork({ svgEl, figEl, detailEl, controlsEl, data })
 * data: { start, route, nodes, edges } as in network-*.json
 */
export function createNetwork({ svgEl, figEl, detailEl, controlsEl, data }) {
  const nodes = data.nodes;
  const edges = data.edges; // [from, to, type, suspected, label]
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const mid = svgEl.id || "net";
  let filter = "all";
  let selected = data.start;
  let pos = {};
  let frame = null;
  let play = null; // playback state: { legs, li, p, dwell, last, paused }

  const edgeFor = (a, b) => edges.find((e) => e[0] === a && e[1] === b);
  const legCaption = (prefix, a, b) => {
    const e = edgeFor(a, b);
    return `${prefix}: ${byId[a].label} → ${byId[b].label}${e ? " (" + e[4] + ")" : ""}`;
  };

  /* ---------- drawing ---------- */

  function draw() {
    const W = svgEl.clientWidth;
    const H = svgEl.clientHeight;
    if (!W || !H) return; // hidden tab: the ResizeObserver redraws when it is shown
    const narrow = W < NARROW;
    const m = narrow ? 46 : 76;
    const R = narrow ? 13 : 16;
    pos = {};
    nodes.forEach((n) => {
      const x = narrow ? n.nx : n.x;
      const y = narrow ? n.ny : n.y;
      pos[n.id] = [m + x * (W - 2 * m), (narrow ? 36 : 34) + y * (H - (narrow ? 92 : 96))];
    });

    let h = "<defs>";
    for (const k of ["chips", "own", "ppl"]) {
      h += `<marker id="${mid}-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="${COLOUR[k]}"/></marker>`;
    }
    h += "</defs>";

    edges.forEach((e) => {
      if (filter !== "all" && filter !== e[2]) return;
      const a = pos[e[0]];
      const b = pos[e[1]];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const L = Math.hypot(dx, dy) || 1;
      // Offset reverse edges, and ownership edges that overlap another edge type, by 14 px.
      const reverse = edges.some((f) => f[0] === e[1] && f[1] === e[0]);
      const overlap = e[2] === "own" && edges.some((f) => f !== e && f[0] === e[0] && f[1] === e[1] && f[2] !== e[2]);
      const off = reverse || overlap ? 14 : 0;
      const ox = (-dy / L) * off;
      const oy = (dx / L) * off;
      const on = selected && (e[0] === selected || e[1] === selected);
      const opacity = e[3] ? 0.38 : selected && !on ? 0.32 : 0.95;
      h +=
        `<line x1="${a[0] + (dx / L) * R + ox}" y1="${a[1] + (dy / L) * R + oy}" x2="${b[0] - (dx / L) * (R + 4) + ox}" y2="${b[1] - (dy / L) * (R + 4) + oy}" ` +
        `stroke="${COLOUR[e[2]]}" stroke-width="${on ? 3 : 1.7}" stroke-dasharray="${DASH[e[2]]}" opacity="${opacity}" marker-end="url(#${mid}-${e[2]})">` +
        `<title>${esc(byId[e[0]].label + " → " + byId[e[1]].label + ": " + e[4])}</title></line>`;
    });

    nodes.forEach((n) => {
      const [x, y] = pos[n.id];
      const isSel = n.id === selected;
      const two = !narrow && n.kind;
      const below = y + R + (two ? 36 : 20) < H; // flip labels above the node near the bottom edge
      const ty = below ? y + R + 17 : y - R - (two ? 26 : 8);
      h +=
        `<g class="node" tabindex="0" role="button" aria-label="${esc(n.label + (n.kind ? ", " + n.kind : ""))}" data-id="${esc(n.id)}">` +
        `<circle cx="${x}" cy="${y}" r="${isSel ? R + 4 : R}" fill="${isSel ? "var(--y)" : "var(--bg)"}" stroke="${RING[n.group]}" stroke-width="${isSel ? 4 : 3}"/>` +
        (n.status === "a" ? `<circle cx="${x}" cy="${y}" r="4" fill="var(--ppl)"/>` : "") +
        `<text x="${x}" y="${ty}" text-anchor="middle">${esc(narrow ? n.short : n.display || n.label)}</text>` +
        (two ? `<text class="k" x="${x}" y="${ty + 16}" text-anchor="middle">${esc(n.kind)}</text>` : "") +
        `</g>`;
    });

    h += `<circle class="tok" r="8" fill="var(--y)" stroke="var(--ink)" stroke-width="2" cx="-20" cy="-20"/>`;
    svgEl.innerHTML = h;
    placeToken();
  }

  /** Put the route token where the playback state says it is. */
  function placeToken() {
    const tok = svgEl.querySelector(".tok");
    if (!tok || !play || play.li >= play.legs.length) return;
    const [a, b] = play.legs[play.li];
    const A = pos[a];
    const B = pos[b];
    if (!A || !B) return;
    tok.setAttribute("cx", A[0] + (B[0] - A[0]) * play.p);
    tok.setAttribute("cy", A[1] + (B[1] - A[1]) * play.p);
  }

  /* ---------- selection and detail panel ---------- */

  function info(id, caption) {
    const n = byId[id];
    detailEl.innerHTML =
      (caption ? `<p class="cap">${esc(caption)}</p>` : "") +
      statusTag(n.status, "long") +
      `<h3>${esc(n.label)}</h3><p class="mute">${esc(n.role)}</p>${ul(n.facts)}` +
      `<p><strong>Why it matters:</strong> ${esc(n.why)}</p>` +
      (n.sayari ? `<p class="small" style="margin-top:10px"><a href="${esc(sayariUrl(n.sayari))}">See the Sayari record</a></p>` : "");
  }

  function pick(id) {
    if (play) stop();
    selected = id;
    draw();
    info(id);
    // Keep keyboard focus on the node that was chosen after the redraw.
    svgEl.querySelector(`.node[data-id="${CSS.escape(id)}"]`)?.focus();
  }

  svgEl.addEventListener("click", (ev) => {
    const g = ev.target.closest(".node");
    if (g) pick(g.dataset.id);
  });
  svgEl.addEventListener("keydown", (ev) => {
    const g = ev.target.closest(".node");
    if (g && (ev.key === "Enter" || ev.key === " ")) {
      ev.preventDefault();
      pick(g.dataset.id);
    }
  });

  /* ---------- controls ---------- */

  controlsEl.innerHTML =
    FILTERS.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${k === "all"}">${esc(t)}</button>`).join("") +
    (data.route
      ? `<button type="button" data-play="1">Play the route</button><button type="button" data-pause="1" disabled aria-pressed="false">Pause</button>`
      : "");

  const setFilter = (k) => {
    filter = k;
    controlsEl.querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.f === k ? "true" : "false"));
  };

  controlsEl.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.play) return start();
    if (b.dataset.pause) return pauseToggle();
    setFilter(b.dataset.f);
    draw();
  });

  /* ---------- route playback ---------- */

  function setPauseButton() {
    const pb = controlsEl.querySelector("[data-pause]");
    if (!pb) return;
    pb.disabled = !play;
    pb.textContent = play && play.paused ? "Resume" : "Pause";
    pb.setAttribute("aria-pressed", play && play.paused ? "true" : "false");
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = null;
    play = null;
    setPauseButton();
  }

  function start() {
    stop();
    setFilter("all");
    selected = null;
    const legs = [];
    data.route.forEach((r) => r.slice(0, -1).forEach((a, i) => legs.push([a, r[i + 1]])));
    play = { legs, li: 0, p: 0, dwell: 0, last: null, paused: false };
    draw();
    setPauseButton();
    info(legs[0][0], legCaption(`Step 1 of ${legs.length}`, legs[0][0], legs[0][1]));
    frame = requestAnimationFrame(step);
  }

  function step(ts) {
    if (!play || play.paused) return;
    const dt = play.last === null ? 0 : ts - play.last;
    play.last = ts;
    const n = play.legs.length;
    const [a, b] = play.legs[play.li];

    if (play.dwell > 0) {
      play.dwell -= dt;
      if (play.dwell <= 0) {
        play.li++;
        play.p = 0;
        if (play.li >= n) {
          stop();
          selected = b;
          draw();
          info(b, "Route finished. Press Play the route to watch again.");
          return;
        }
        const [na, nb] = play.legs[play.li];
        info(na, legCaption(`Step ${play.li + 1} of ${n}`, na, nb));
      }
    } else {
      // Under reduced motion the token jumps to the next node; the pauses stay.
      const dur = reducedMotion() ? 1 : LEG_MS;
      play.p = Math.min(1, play.p + dt / dur);
      if (play.p >= 1) {
        play.dwell = DWELL_MS;
        const e = edgeFor(a, b);
        info(b, `Arrived at step ${play.li + 1} of ${n}: ${byId[b].label}${e ? " (" + e[4] + ")" : ""}`);
      }
    }
    placeToken();
    frame = requestAnimationFrame(step);
  }

  function pauseToggle() {
    if (!play) return;
    play.paused = !play.paused;
    setPauseButton();
    if (play.paused) {
      if (frame) cancelAnimationFrame(frame);
      frame = null;
    } else {
      play.last = null;
      frame = requestAnimationFrame(step);
    }
  }

  /* ---------- sizing ---------- */

  new ResizeObserver(() => draw()).observe(figEl);
  // Draw as soon as this map's tab opens, without waiting for the next resize notice.
  document.addEventListener("tabchange", () => { if (figEl.offsetParent) draw(); });
  info(selected);
  draw();
}

/** Both maps, plus the "who's who" legend boxes and the route note. */
export function renderMaps(data) {
  const sea = data["network-sea"];
  const cn = data["network-china"];
  const legend = (items) => items.map((x) => `<div><b>${esc(x.title)}</b>${esc(x.text)}</div>`).join("");

  $("whos1").innerHTML = legend(sea.legend || []);
  $("route-note1").textContent = sea.routeNote || "";
  $("whos2").innerHTML = legend(cn.legend || []);

  createNetwork({ svgEl: $("net1"), figEl: $("fig1"), detailEl: $("det1"), controlsEl: $("ctl1"), data: sea });
  createNetwork({ svgEl: $("net2"), figEl: $("fig2"), detailEl: $("det2"), controlsEl: $("ctl2"), data: cn });
}
