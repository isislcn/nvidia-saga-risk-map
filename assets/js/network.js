// Reusable SVG network map, used by "Follow the chips" and "Into China" (BUILD_SPEC §4.1).
// Nodes are small rounded cards; links are curved; pointing at a card focuses its links;
// map 1 has lanes and a stepped route (Play / Pause / Previous step / Next step).
import { esc, $, ul, statusTag, sayariUrl, reducedMotion } from "./util.js";

const COLOUR = { chips: "var(--chip)", own: "var(--own)", ppl: "var(--ppl)" };
const DASH = { chips: "", own: "7 5", ppl: "2 5" };
const STRIP = { co: "var(--chip)", own: "var(--own)", ppl: "var(--ppl)", gov: "var(--ink)" };
const FILTERS = [["all", "All links"], ["chips", "Chips and money"], ["own", "Ownership"], ["ppl", "People"]];
const NARROW = 620;      // px: below this the nx/ny layout is used
const LEG_MS = 3000;     // token travel time per leg: slow enough to follow
const DWELL_MS = 6500;   // pause on each card: long enough to read the step's security note
const FONT_NAME = "600 13px Manrope, system-ui, sans-serif";
const FONT_KIND = "500 12px Manrope, system-ui, sans-serif";
const FONT_CTRY = "500 10.5px Manrope, system-ui, sans-serif";
const COMPACT = 1000;    // px: below this the cards use short names
const GAP_X = 12;        // px: minimum space between cards side by side
const GAP_Y = 8;         // px: minimum space between cards stacked

/** Push overlapping cards apart, mostly up and down so lanes keep their columns. */
function separate(geo, W, H, top0 = 0) {
  const list = Object.values(geo);
  const fit = (g) => {
    g.x = clamp(g.x, g.hw + 4, W - g.hw - 4);
    g.y = clamp(g.y, top0 + g.hh + 4, H - g.hh - 4);
  };
  list.forEach(fit);
  for (let pass = 0; pass < 400; pass++) {
    let moved = false;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const ox = a.hw + b.hw + GAP_X - Math.abs(a.x - b.x);
        const oy = a.hh + b.hh + GAP_Y - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        if (oy <= ox * 2) {
          const s = (oy / 2 + 0.5) * (a.y <= b.y ? 1 : -1);
          a.y -= s;
          b.y += s;
        } else {
          const s = (ox / 2 + 0.5) * (a.x <= b.x ? 1 : -1);
          a.x -= s;
          b.x += s;
        }
        fit(a);
        fit(b);
      }
    }
    if (!moved) break;
  }
}

/* ---------- pictures: building and figure icons, cargo ship, chip token ----------
   Drawn in a 22 x 22 box in a simple 2.5D style: a front face in the group colour,
   a darker side face and a lighter top, so each icon reads as a small solid object. */
const ICON_FOR_GROUP = { co: "office", own: "office", ppl: "person", gov: "gov" };
const dark = (d) => `<path d="${d}" fill="currentColor"/><path d="${d}" class="shade"/>`;
const light = (d) => `<path d="${d}" fill="currentColor"/><path d="${d}" class="lite"/>`;
const ICONS = {
  // Factory: saw-tooth roof, side wall, chimney with a puff of smoke, lit windows.
  factory:
    dark("M16 20V12l4-2.5v8z") +
    `<path d="M2 20v-9l4.5 3v-3l4.5 3v-3l5 3v6z" fill="currentColor"/>` +
    dark("M12.5 13.5V4h2.6v8.2z") + light("M12.5 4l1-1h2.6l-1 1z") +
    `<circle cx="16.2" cy="1.8" r="1.3" class="smoke"/>` +
    `<rect x="4" y="15.5" width="2.2" height="2.2" class="win"/><rect x="8" y="15.5" width="2.2" height="2.2" class="win"/><rect x="12" y="15.5" width="2.2" height="2.2" class="win"/>`,
  // Office block: front face with a grid of windows, side face and roof.
  office:
    light("M3 7l5-3.5h11L14 7z") + dark("M14 7l5-3.5v14L14 21z") +
    `<path d="M3 7h11v14H3z" fill="currentColor"/>` +
    [9, 12.5, 16].map((y) => [5, 8.5, 11].map((x) => `<rect x="${x - 0.6}" y="${y - 1}" width="2" height="2" class="win"/>`).join("")).join(""),
  // Person: head and shoulders, with a soft shadow side.
  person:
    `<circle cx="11" cy="6.5" r="4" fill="currentColor"/><path d="M11 2.5a4 4 0 0 1 0 8z" class="shade"/>` +
    `<path d="M3.5 21c0-5.5 3.3-8.6 7.5-8.6s7.5 3.1 7.5 8.6z" fill="currentColor"/><path d="M11 12.4c4.2 0 7.5 3.1 7.5 8.6H11z" class="shade"/>`,
  // Government building: pediment, columns and steps.
  gov:
    light("M2 8L11 2.5 20 8z") +
    [4, 8, 12, 16].map((x) => `<rect x="${x}" y="9" width="2.2" height="9" fill="currentColor"/>`).join("") +
    dark("M2 18h18v3H2z"),
};
/** An icon placed with its top-left corner at (x, y), drawn at `size` px. */
function iconAt(type, x, y, size, colour) {
  return `<g class="ic" style="color:${colour}" transform="translate(${x},${y}) scale(${size / 22})">${ICONS[type] || ICONS.office}</g>`;
}
/** Cargo ship centred on (0, 0), bow to the right: hull, stacked containers, bridge, shadow. */
const SHIP =
  `<ellipse cx="0" cy="8" rx="12" ry="2" class="shadow"/>` +
  `<path d="M-13 1h26l-4.5 6h-17z" class="hull"/><path d="M-13 1h26l-.8 1.2h-24.4z" class="deck"/>` +
  `<rect x="-10" y="-4" width="5" height="5" fill="#0b7d61"/><rect x="-5" y="-4" width="5" height="5" fill="#f2c14e"/><rect x="0" y="-4" width="5" height="5" fill="#a3214a"/>` +
  `<rect x="-7.5" y="-8.5" width="5" height="4.5" fill="#5b6f68"/><rect x="-2.5" y="-8.5" width="5" height="4.5" fill="#0b7d61"/>` +
  `<rect x="6" y="-7" width="4.5" height="8" class="bridge"/><rect x="7" y="-5.5" width="2.5" height="1.6" class="win"/>`;
/** Route token: a small gold chip with pins, centred on (0, 0). */
const CHIP =
  `<rect x="-7.5" y="-7.5" width="15" height="15" rx="2.5" class="body"/>` +
  [-4, 0, 4].map((v) => `<path d="M${v} -10.5v3M${v} 7.5v3M-10.5 ${v}h3M7.5 ${v}h3" class="pin"/>`).join("") +
  `<rect x="-3.5" y="-3.5" width="7" height="7" rx="1" class="die"/>`;

let measureCtx;
function textWidth(text, font) {
  measureCtx ??= document.createElement("canvas").getContext("2d");
  measureCtx.font = font;
  return measureCtx.measureText(text).width;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * createNetwork({ svgEl, figEl, detailEl, controlsEl, data })
 * data: { start, defaultFilter?, lanes?, route, nodes, edges } as in network-*.json
 */
export function createNetwork({ svgEl, figEl, detailEl, controlsEl, storyEl, data }) {
  const nodes = data.nodes;
  const edges = data.edges; // [from, to, type, suspected, label]
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const mid = svgEl.id || "net";
  const baseFilter = data.defaultFilter || "all";
  let filter = baseFilter;
  let selected = data.start;
  let hover = null;      // card under the pointer or keyboard focus
  let hoverEdge = null;  // link under the pointer
  let geo = {};      // node id -> { x, y, hw, hh }
  let ctrl = {};     // edge index -> curve control point { x, y }
  let frame = null;
  let play = null;   // route state: { legs, li, p, dwell, last, paused }

  svgEl.classList.add("net");

  // Route legs and the edge each leg follows.
  const legs = [];
  (data.route || []).forEach((r) => r.slice(0, -1).forEach((a, i) => legs.push([a, r[i + 1]])));
  const legEdge = legs.map(([a, b]) => edges.findIndex((e) => e[0] === a && e[1] === b));
  const routeEdges = new Set(legEdge);

  // Edges that share the same direction between the same two nodes are fanned apart.
  const fan = edges.map((e, i) => edges.filter((f, j) => j < i && f[0] === e[0] && f[1] === e[1]).length);

  const edgeFor = (a, b) => edges.find((e) => e[0] === a && e[1] === b);
  const legCaption = (prefix, a, b) => {
    const e = edgeFor(a, b);
    return `${prefix}: ${byId[a].label} → ${byId[b].label}${e ? " (" + e[4] + ")" : ""}`;
  };

  /** Which links are drawn: the active filter, plus the selected card's links, plus the route while it plays. */
  function visible(e, i) {
    if (filter === "all" || filter === e[2]) return true;
    if (play) return routeEdges.has(i);
    return !!selected && (e[0] === selected || e[1] === selected);
  }

  /** Point where the line from a card's centre towards (px, py) leaves the card, plus a small gap. */
  function exitPoint(g, px, py, gap) {
    const dx = px - g.x;
    const dy = py - g.y;
    const t = Math.min(dx ? g.hw / Math.abs(dx) : Infinity, dy ? g.hh / Math.abs(dy) : Infinity);
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, t + gap / len);
    return [g.x + dx * k, g.y + dy * k];
  }

  /** A cargo ship sailing along a shipment link; under reduced motion it sits still mid-way. */
  function ship(i, sx, sy, C, tx, ty, L) {
    const flip = tx < sx ? ` transform="scale(-1,1)"` : "";
    const body = `<g class="shipg"${flip}>${SHIP}</g>`;
    if (reducedMotion()) {
      const mx = 0.25 * sx + 0.5 * C.x + 0.25 * tx;
      const my = 0.25 * sy + 0.5 * C.y + 0.25 * ty;
      return `<g class="ship" transform="translate(${mx},${my - 2})">${body}</g>`;
    }
    const dur = Math.max(6, L / 28).toFixed(1); // about 28 px per second
    const begin = (-((i * 2.3) % Number(dur))).toFixed(1); // ships start at different points
    return (
      `<g class="ship">${body}` +
      `<animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" keyPoints="0.12;0.88" keyTimes="0;1" calcMode="linear"><mpath href="#${mid}-p${i}"/></animateMotion>` +
      `<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.12;.88;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>` +
      `</g>`
    );
  }

  /* ---------- drawing ---------- */

  function draw() {
    const W = svgEl.clientWidth;
    const H = svgEl.clientHeight;
    if (!W || !H) return; // hidden tab: redrawn when the tab opens or the size changes
    const narrow = W < NARROW;
    const m = narrow ? 40 : 90;
    const top = narrow ? 30 : 50;
    const span = H - (narrow ? 70 : 100);

    // Card sizes from the label text (name, plus the country in fine print), then centres clamped
    // inside the map and pushed apart wherever two cards would touch.
    geo = {};
    nodes.forEach((n) => {
      const name = W < COMPACT ? n.short : n.display || n.label;
      const kind = narrow ? "" : n.kind || ""; // shown under the card on hover or keyboard focus
      const ctry = n.country || "";
      const ic = narrow ? 16 : 22; // icon size
      const w = Math.max(textWidth(name, FONT_NAME), ctry ? textWidth(ctry, FONT_CTRY) : 0) + ic + (narrow ? 24 : 30);
      const h = ctry ? 40 : 30;
      const x = m + (narrow ? n.nx : n.x) * (W - 2 * m);
      const y = top + (narrow ? n.ny : n.y) * span;
      geo[n.id] = { x: clamp(x, w / 2 + 4, W - w / 2 - 4), y: clamp(y, h / 2 + 4, H - h / 2 - 4), hw: w / 2, hh: h / 2 + 2, name, kind, ctry, ic }; // hh includes the 4 px raised base
    });
    separate(geo, W, H, !narrow && data.lanes ? 30 : 0); // keep cards below the lane headers

    let h = "<defs>";
    for (const k of ["chips", "own", "ppl"]) {
      h += `<marker id="${mid}-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="${COLOUR[k]}"/></marker>`;
    }
    h += `<linearGradient id="${mid}-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
    h += "</defs>";

    // Lanes (desktop only): shaded columns with a header.
    if (!narrow && data.lanes) {
      data.lanes.forEach((lane, i) => {
        const x0 = i === 0 ? 0 : m + lane.from * (W - 2 * m);
        const x1 = i === data.lanes.length - 1 ? W : m + lane.to * (W - 2 * m);
        if (i % 2 === 1) h += `<rect class="lane-bg" x="${x0}" y="0" width="${x1 - x0}" height="${H}"/>`;
        h += `<text class="lane" x="${x0 + 12}" y="22">${esc(lane.label)}</text>`;
      });
    }

    // Links: quadratic curves bowing to the left of their direction, so reverse links separate.
    ctrl = {};
    let labels = "";
    edges.forEach((e, i) => {
      if (!visible(e, i)) return;
      const A = geo[e[0]];
      const B = geo[e[1]];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const L = Math.hypot(dx, dy) || 1;
      const off = clamp(L * 0.12, 12, 44) + fan[i] * 18;
      const C = { x: (A.x + B.x) / 2 - (dy / L) * off, y: (A.y + B.y) / 2 + (dx / L) * off };
      ctrl[i] = C;
      const [sx, sy] = exitPoint(A, C.x, C.y, 3);
      const [tx, ty] = exitPoint(B, C.x, C.y, 2);
      const lx = 0.25 * sx + 0.5 * C.x + 0.25 * tx;
      const ly = 0.25 * sy + 0.5 * C.y + 0.25 * ty;
      const cls = `ew e-${e[2]}${e[3] ? " sus" : ""}${routeEdges.has(i) ? " rt" : ""}`;
      h +=
        `<g class="${cls}" data-i="${i}" data-a="${esc(e[0])}" data-b="${esc(e[1])}">` +
        `<path d="M${sx},${sy} Q${C.x},${C.y} ${tx},${ty}" fill="none" stroke="${COLOUR[e[2]]}" stroke-dasharray="${DASH[e[2]]}" marker-end="url(#${mid}-${e[2]})">` +
        `<title>${esc(byId[e[0]].label + " → " + byId[e[1]].label + ": " + e[4])}</title></path>` +
        `<path class="hit" id="${mid}-p${i}" d="M${sx},${sy} Q${C.x},${C.y} ${tx},${ty}" fill="none"/>` +
        (e[5] === "ship" ? ship(i, sx, sy, C, tx, ty, L) : "") +
        `</g>`;
      labels += `<text class="elab" data-i="${i}" data-a="${esc(e[0])}" data-b="${esc(e[1])}" x="${lx}" y="${ly - 15}" text-anchor="middle">${esc(e[4])}</text>`; // sits just above the curve and its step badge
      if (play) {
        const k = legEdge.indexOf(i);
        if (k >= 0) labels += `<g class="rbadge" data-k="${k}"><circle cx="${lx}" cy="${ly}" r="10"/><text x="${lx}" y="${ly + 4}" text-anchor="middle">${k + 1}</text></g>`;
      }
    });

    // The route token travels under the cards, so it disappears into each card it reaches.
    h += `<g class="tok" transform="translate(-40,-40)">${CHIP}</g>`;

    nodes.forEach((n) => {
      const g = geo[n.id];
      const x = g.x - g.hw;
      const y = g.y - g.hh;       // top of the card face
      const ch = g.hh * 2 - 4;    // face height; the raised base shows 4 px below it
      const tx = x + 8 + g.ic + 7;
      const icon = n.icon || ICON_FOR_GROUP[n.group];
      h +=
        `<g class="node${n.id === selected ? " sel" : ""}" tabindex="0" role="button" aria-label="${esc(n.label + (n.kind ? ", " + n.kind : "") + (n.country ? ", registered in " + n.country : ""))}" data-id="${esc(n.id)}">` +
        `<rect class="base" x="${x}" y="${y + 4}" width="${g.hw * 2}" height="${ch}" rx="8"/>` +
        `<g class="lift">` +
        `<rect class="card" x="${x}" y="${y}" width="${g.hw * 2}" height="${ch}" rx="8"/>` +
        `<rect class="gloss" x="${x + 1}" y="${y + 1}" width="${g.hw * 2 - 2}" height="${ch - 2}" rx="7" fill="url(#${mid}-gloss)"/>` +
        iconAt(icon, x + 8, y + (ch - g.ic) / 2, g.ic, STRIP[n.group]) +
        (n.status === "a" ? `<circle class="alleged" cx="${x + g.hw * 2 - 7}" cy="${y + 7}" r="3.5"/>` : "") +
        `<text class="n" x="${tx}" y="${y + (g.ctry ? 18 : 19.5)}">${esc(g.name)}</text>` +
        (g.ctry ? `<text class="c" x="${tx}" y="${y + 32}">${esc(g.ctry)}</text>` : "") +
        `</g>` +
        (g.kind ? `<text class="k" x="${g.x}" y="${y + g.hh * 2 + 13}" text-anchor="middle">${esc(g.kind)}</text>` : "") +
        `</g>`;
    });

    svgEl.innerHTML = h + labels;
    applyState();
    placeToken();
  }

  /** Focus (hover or selection) and route highlighting, applied as classes without redrawing. */
  function applyState() {
    const routing = !!play;
    svgEl.classList.toggle("routing", routing);
    const cur = routing ? legEdge[play.li] : -1;
    // Pointing at a card dims everything else; a selection only highlights its own links.
    const f = routing ? null : hover ?? selected;
    svgEl.classList.toggle("focus", !routing && !!hover);
    const near = new Set(f ? [f] : []);

    svgEl.querySelectorAll(".ew").forEach((g) => {
      const i = Number(g.dataset.i);
      const on = (!!f && (g.dataset.a === f || g.dataset.b === f)) || i === hoverEdge;
      g.classList.toggle("hl", on);
      if (on) { near.add(g.dataset.a); near.add(g.dataset.b); }
      g.classList.toggle("route", routing && routeEdges.has(i));
      g.classList.toggle("cur", i === cur);
      g.classList.toggle("done", routing && legEdge.indexOf(i) >= 0 && legEdge.indexOf(i) < play.li);
    });
    svgEl.querySelectorAll(".elab").forEach((t) => {
      const i = Number(t.dataset.i);
      t.classList.toggle("show", routing ? i === cur : i === hoverEdge);
    });
    svgEl.querySelectorAll(".rbadge").forEach((b) => b.classList.toggle("cur", Number(b.dataset.k) === (play ? play.li : -1)));
    if (routing) legs.forEach(([a, b]) => { near.add(a); near.add(b); });
    svgEl.querySelectorAll(".node").forEach((g) => {
      g.classList.toggle("nb", near.has(g.dataset.id));
      g.classList.toggle("hov", g.dataset.id === hover);
      g.classList.toggle("sel", g.dataset.id === selected);
    });
  }

  /** Put the route token on its curve, part-way along the current leg. */
  function placeToken() {
    const tok = svgEl.querySelector(".tok");
    if (!tok) return;
    const put = (x, y) => { tok.setAttribute("transform", `translate(${x},${y})`); tok.dataset.x = x; tok.dataset.y = y; };
    if (!play) { put(-40, -40); return; }
    const [a, b] = play.legs[play.li];
    const A = geo[a];
    const B = geo[b];
    const C = ctrl[legEdge[play.li]] || { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
    const t = play.p;
    const u = 1 - t;
    put(u * u * A.x + 2 * u * t * C.x + t * t * B.x, u * u * A.y + 2 * u * t * C.y + t * t * B.y);
  }

  /* ---------- security story above the map ---------- */

  /** Story text for one state. i = leg index while the route plays; "end" after it; null when idle. */
  function storyHtml(i) {
    const why = data.routeWhy || [];
    if (i === null) return `<b class="st">${esc(data.routeTitle || "")}</b><p>${esc(data.routeIntro || "")} Press <strong>Play the route</strong> to watch.</p>`;
    if (i === "end") return `<b class="st">${esc(data.routeTitle || "")}</b><p>${esc(data.routeEnd || "")} Press <strong>Play the route</strong> to watch again.</p>`;
    const [a, b] = legs[i];
    return `<span class="sn">Step ${i + 1} of ${legs.length}</span><b class="st">${esc(byId[a].short)} → ${esc(byId[b].short)}</b>` +
      `<span class="dots" aria-hidden="true">${legs.map((_, k) => `<i class="${k < i ? "done" : k === i ? "cur" : ""}"></i>`).join("")}</span>` +
      `<p>${esc(why[i] || "")}</p>`;
  }

  /** Every state is stacked in one grid cell and only the current one is shown,
      so the box keeps the height of its longest text and the map never jumps. */
  function story(i) {
    if (!storyEl || !legs.length) return;
    const states = [null, "end", ...legs.map((_, k) => k)];
    storyEl.innerHTML = states.map((x) => `<div class="lay${x === i ? " on" : ""}">${storyHtml(x)}</div>`).join("");
    storyEl.classList.toggle("playing", typeof i === "number");
  }

  /* ---------- detail panel ---------- */

  function info(id, caption) {
    const n = byId[id];
    const steps = play
      ? `<ol class="steps-list">${play.legs.map(([a, b], i) =>
          `<li class="${i === play.li ? "cur" : i < play.li ? "done" : ""}">${esc(byId[a].label)} → ${esc(byId[b].label)}</li>`).join("")}</ol>`
      : "";
    detailEl.innerHTML =
      (caption ? `<p class="cap">${esc(caption)}</p>` : "") + steps +
      statusTag(n.status, "long") +
      `<h3>${esc(n.label)}</h3>` +
      (n.country ? `<p class="small ctry">Registered in: <strong>${esc(n.country)}</strong></p>` : "") +
      `<p class="mute">${esc(n.role)}</p>${ul(n.facts)}` +
      `<p><strong>Why it matters:</strong> ${esc(n.why)}</p>` +
      (n.sayari ? `<p class="small" style="margin-top:10px"><a href="${esc(sayariUrl(n.sayari))}">See the Sayari record</a></p>` : "");
  }

  function pick(id) {
    if (play) stop();
    selected = id;
    hover = null;
    draw();
    info(id);
    // Keep keyboard focus on the chosen card after the redraw.
    svgEl.querySelector(`.node[data-id="${CSS.escape(id)}"]`)?.focus();
  }

  /* ---------- pointer and keyboard ---------- */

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
  const setHover = (id, edge = null) => {
    if (play || (hover === id && hoverEdge === edge)) return;
    hover = id;
    hoverEdge = edge;
    applyState();
  };
  svgEl.addEventListener("pointerover", (ev) => {
    const ew = ev.target.closest(".ew");
    setHover(ev.target.closest(".node")?.dataset.id ?? null, ew ? Number(ew.dataset.i) : null);
  });
  svgEl.addEventListener("pointerleave", () => setHover(null));
  svgEl.addEventListener("focusin", (ev) => setHover(ev.target.closest(".node")?.dataset.id ?? null));
  svgEl.addEventListener("focusout", () => setHover(null));

  /* ---------- controls ---------- */

  controlsEl.innerHTML =
    FILTERS.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${k === filter}">${esc(t)}</button>`).join("") +
    (legs.length
      ? `<button type="button" data-play="1">Play the route</button>` +
        `<button type="button" data-pause="1" disabled aria-pressed="false">Pause</button>` +
        `<button type="button" data-step="-1" disabled>← Previous step</button>` +
        `<button type="button" data-step="1">Next step →</button>`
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
    if (b.dataset.step) return stepBy(Number(b.dataset.step));
    setFilter(b.dataset.f);
    draw();
  });

  /* ---------- route playback ---------- */

  function setButtons() {
    const pb = controlsEl.querySelector("[data-pause]");
    if (!pb) return;
    pb.disabled = !play;
    pb.textContent = play && play.paused ? "Resume" : "Pause";
    pb.setAttribute("aria-pressed", play && play.paused ? "true" : "false");
    controlsEl.querySelector('[data-step="-1"]').disabled = !play || play.li === 0;
    controlsEl.querySelector('[data-step="1"]').disabled = !!play && play.li >= legs.length - 1 && play.p >= 1;
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = null;
    play = null;
    setButtons();
    story(null);
  }

  function newPlay(paused) {
    play = { legs, li: 0, p: 0, dwell: 0, last: null, paused };
  }

  function start() {
    stop();
    hover = null;
    newPlay(false);
    selected = legs[0][0];
    draw();
    setButtons();
    info(legs[0][0], legCaption(`Step 1 of ${legs.length}`, legs[0][0], legs[0][1]));
    story(0);
    frame = requestAnimationFrame(step);
  }

  /** Previous / Next: jump to the end of a step and hold there. */
  function stepBy(d) {
    if (!play) { newPlay(true); hover = null; d = 0; }
    const i = clamp(play.li + (play.p >= 1 || d < 0 ? d : 0), 0, legs.length - 1);
    if (frame) cancelAnimationFrame(frame);
    frame = null;
    Object.assign(play, { li: i, p: 1, dwell: DWELL_MS, last: null, paused: true });
    const [a, b] = legs[i];
    selected = b;
    draw();
    setButtons();
    info(b, legCaption(`Step ${i + 1} of ${legs.length}`, a, b));
    story(i);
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
          story("end");
          return;
        }
        const [na, nb] = play.legs[play.li];
        selected = na;
        applyState();
        setButtons();
        info(na, legCaption(`Step ${play.li + 1} of ${n}`, na, nb));
        story(play.li);
      }
    } else {
      // Under reduced motion the token jumps to the next card; the pauses stay.
      const dur = reducedMotion() ? 1 : LEG_MS;
      play.p = Math.min(1, play.p + dt / dur);
      if (play.p >= 1) {
        play.dwell = DWELL_MS;
        selected = b;
        applyState();
        setButtons();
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
    setButtons();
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
  // Draw as soon as this map's tab opens, and again once the web font has loaded (card widths depend on it).
  document.addEventListener("tabchange", () => { if (figEl.offsetParent) draw(); });
  document.fonts?.ready.then(draw);
  info(selected);
  story(null);
  draw();
  // stop() returns the map to its opening view (used when the landing autoplay is cut short).
  return { start, stop: () => { if (play) { stop(); selected = data.start; draw(); info(selected); } } };
}

/** Both maps, plus the "who's who" legend boxes and the route note. */
export function renderMaps(data) {
  const sea = data["network-sea"];
  const cn = data["network-china"];
  const legend = (items) => items.map((x) => `<div><b>${esc(x.title)}</b>${esc(x.text)}</div>`).join("");
  // Picture key above each map.
  const pic = (inner, w = 22) => `<svg viewBox="0 0 ${w} 22" width="${w}" height="22" aria-hidden="true">${inner}</svg>`;
  const key = (d) => {
    const has = (f) => d.nodes.some(f);
    return [
      has((n) => n.icon === "factory") && `<span>${pic(iconAt("factory", 0, 0, 22, "var(--chip)"))}Makes chips or servers</span>`,
      `<span>${pic(iconAt("office", 0, 0, 22, "var(--chip)"))}Company</span>`,
      has((n) => n.group === "own") && `<span>${pic(iconAt("office", 0, 0, 22, "var(--own)"))}Owner or holding firm</span>`,
      has((n) => n.group === "ppl") && `<span>${pic(iconAt("person", 0, 0, 22, "var(--ppl)"))}Person</span>`,
      has((n) => n.group === "gov") && `<span>${pic(iconAt("gov", 0, 0, 22, "var(--ink)"))}Government</span>`,
      d.edges.some((e) => e[5] === "ship") && `<span>${pic(`<g transform="translate(15,12)">${SHIP}</g>`, 30)}Shipment of chips or servers</span>`,
    ].filter(Boolean).join("");
  };
  for (const [fig, d] of [[$("fig1"), sea], [$("fig2"), cn]]) {
    let box = fig.closest(".netbox") || fig; // the key sits above the map (and its security story)
    if (box.previousElementSibling?.classList.contains("story")) box = box.previousElementSibling;
    if (!box.previousElementSibling?.classList.contains("mapkey")) box.insertAdjacentHTML("beforebegin", `<p class="mapkey" aria-label="Map key">${key(d)}</p>`);
  }

  $("whos1").innerHTML = legend(sea.legend || []);
  $("route-note1").textContent = sea.routeNote || "";
  $("whos2").innerHTML = legend(cn.legend || []);

  const map1 = createNetwork({ svgEl: $("net1"), figEl: $("fig1"), detailEl: $("det1"), controlsEl: $("ctl1"), storyEl: $("story1"), data: sea });
  // Landing page: the route plays by itself once, so the first thing visitors see is the chips moving.
  // Not under reduced motion; there the story box invites them to press Play.
  const landing = !location.hash || location.hash === "#chips";
  let auto = false;
  if (landing && !reducedMotion()) (document.fonts?.ready || Promise.resolve()).then(() => setTimeout(() => {
    if ($("p-chips").classList.contains("on") && !$("ctl1").querySelector('[data-pause]:not([disabled])')) { auto = true; map1.start(); }
  }, 600));
  // The autoplay stops if the visitor moves to another tab, so they never come back to a route half-way through.
  document.addEventListener("tabchange", (ev) => { if (auto && ev.detail.id !== "chips") { auto = false; map1.stop(); } });
  createNetwork({ svgEl: $("net2"), figEl: $("fig2"), detailEl: $("det2"), controlsEl: $("ctl2"), data: cn });
}
