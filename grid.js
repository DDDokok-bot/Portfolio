/* Grid mode (grid.html): masonry feed of project images. Content lives in projects.js. */

const feed = document.getElementById("feed");
const items = PROJECTS
  .map((p, idx) => ({ ...p, idx }))
  .filter(p => p.title && p.work && p.work !== "index.html");

/* ---------- build tiles ---------- */

const tiles = items.map(p => {
  const a = document.createElement("a");
  a.className = "tile";
  a.href = p.work;

  const img = document.createElement("img");
  img.className = "tile__img";
  img.src = p.grid || p.img;
  img.alt = p.title;
  img.decoding = "async";

  const info = document.createElement("div");
  info.className = "tile__info";
  info.innerHTML = `<div class="tile__title"></div><div class="tile__tags"></div>`;
  info.querySelector(".tile__title").textContent = p.title;
  info.querySelector(".tile__tags").textContent = p.tags;

  a.append(img, info);

  // the work page reads TRANSITION_TO for its hero and WORK_FROM for its BACK button
  a.addEventListener("click", () => {
    sessionStorage.setItem("TRANSITION_TO", JSON.stringify({ idx: p.idx, imgSrc: p.img }));
    sessionStorage.setItem("WORK_FROM", "grid");
    sessionStorage.setItem("GRID_SCROLL", String(window.scrollY));
  });

  // hover: this tile comes forward and the page takes its colour (as in the gallery)
  a.addEventListener("mouseenter", () => focusTile(a, p.bg));
  a.addEventListener("mouseleave", () => focusTile(null));
  a.addEventListener("focus", () => focusTile(a, p.bg));
  a.addEventListener("blur", () => focusTile(null));

  return { el: a, img, ratio: 0.66, bg: p.bg };
});

/* ---------- page colour follows the project in focus ---------- */

const START_BG = "var(--paper)";   // plain paper until a project is in focus
const canHover = window.matchMedia("(hover: hover)").matches;

function setBg(c){ document.documentElement.style.setProperty("--bg", c || START_BG); }

let leaveTimer = 0;

function focusTile(el, bg){
  if (!canHover) return;
  clearTimeout(leaveTimer);
  // small wait on leave so crossing the gap between tiles doesn't flash the colour back
  if (!el) { leaveTimer = setTimeout(() => applyFocus(null), 120); return; }
  applyFocus(el, bg);
}

function applyFocus(el, bg){
  tiles.forEach(t => t.el.classList.toggle("is-focus", t.el === el));
  feed.classList.toggle("has-focus", !!el);
  setBg(el ? bg : START_BG);
}

/* ---------- phones: projects open and close as you scroll ----------
   Phones have no hover. The feed is laid out in reading order, two per row. While you
   scroll, the project in the middle of the screen grows to the full width (showing its
   whole picture) and pushes everything after it along by one place: the project to its
   right slides out past the right edge and comes back in at the left of the next row,
   which pushes that row along, and so on, like words wrapping in a line of text.
   Scrolling on, it shrinks back and everything flows back. It all follows the finger,
   holds briefly when fully open, and stops wherever you stop.

   The page keeps its normal scroll; the content is drawn in a fixed layer moved by
   grid.js so the opening project stays in the middle of the screen. */

const isTouch = !canHover;
const gwrap = document.querySelector(".gwrap");
let T = null;

function touchMetrics(){
  const w = feed.clientWidth;
  const gap = parseFloat(getComputedStyle(feed).columnGap || getComputedStyle(feed).gap) || 10;
  const colW = (w - gap) / 2;
  return { w, gap, colW, rowH: colW * 0.75, step: colW + gap };
}

/* A "state" is the layout with project o fully open (o = -1: nothing open).
   The open project takes a whole row. If it sits in the left place it pushes everything
   after it along one place; if it sits in the right place it moves down to its own row,
   leaving that place empty, so everything after it moves along two. */
const openRow = o => (o % 2 === 0 ? o / 2 : (o + 1) / 2);
const shiftOf = o => (o < 0 ? 0 : o % 2 === 0 ? 1 : 2);
const slotOf = (j, o) => (o < 0 || j < o ? j : j + shiftOf(o));

const HOLD = 0.2;   // share of each step at either end where the open project just stays open
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const blend = p => ease((p - HOLD) / (1 - 2 * HOLD));

function touchMeasure(){
  const M = touchMetrics();
  const vh = window.innerHeight;
  const ft = feed.offsetTop;
  const n = tiles.length;
  const openH = tiles.map(t => M.w * t.ratio);
  const rowStep = M.rowH + M.gap;
  // scroll position at which project o is open and centred on screen
  const O = tiles.map((_, o) => ft + openRow(o) * rowStep + openH[o] / 2 - vh / 2);
  const SEG = Math.max(640, vh * 1.25);            // scrolling it takes to move on one project
  const V0 = (1 - HOLD) * SEG;
  const V = tiles.map((_, o) => V0 + o * SEG);
  const last = n - 1;
  const rows = Math.ceil((n + 2) / 2);
  feed.style.height = `${rows * rowStep + Math.max(...openH)}px`;
  const bottom = Math.max(O[last], ft + Math.ceil(n / 2) * rowStep + 40 - vh);
  const maxY = V[last] + Math.max(SEG, bottom - O[last]);
  document.body.style.height = `${maxY + vh}px`;
  T = { M, O, V, SEG, V0, last, bottom, openH, rowStep };
  wrote.clear();
}

/* for this scroll: blending from state a to state b by t, and where the layer sits */
function touchState(){
  const y = Math.max(0, window.scrollY);
  const { O, V, SEG, V0, last, bottom } = T;
  if (y < V0) return { a: -1, b: 0, t: blend(1 - (V0 - y) / SEG), offset: mix(0, O[0], y / V0) };
  if (y >= V[last]) {
    const q = y - V[last];
    return { a: last, b: -1, t: blend(q / SEG), offset: Math.min(O[last] + q, bottom) };
  }
  const i = Math.min(last - 1, Math.floor((y - V0) / SEG));
  const p = (y - V[i]) / SEG;
  return { a: i, b: i + 1, t: blend(p), offset: mix(O[i], O[i + 1], p) };
}

/* only touch the styles that actually changed since the last frame */
const wrote = new Map();
function put(el, prop, val){
  let m = wrote.get(el);
  if (!m) { m = {}; wrote.set(el, m); }
  if (m[prop] === val) return;
  m[prop] = val;
  if (prop[0] === "-") el.style.setProperty(prop, val); else el.style[prop] = val;
}

let lastBg = null;

function touchRender(){
  if (!T) return;
  const { M, openH, rowStep } = T;
  const { a, b, t, offset } = touchState();
  put(gwrap, "transform", `translate3d(0, ${(-Math.max(0, offset)).toFixed(1)}px, 0)`);

  const Ra = a < 0 ? Infinity : openRow(a), Ea = a < 0 ? 0 : openH[a] - M.rowH;
  const Rb = b < 0 ? Infinity : openRow(b), Eb = b < 0 ? 0 : openH[b] - M.rowH;
  // the closing project gets out of the way a little ahead of the opening one, so the two
  // don't land on top of each other while they share a row
  const tA = ease(t * 1.5), tB = ease(t * 1.5 - 0.5);
  const rowY = r => r * rowStep + (r > Ra ? Ea : 0) * (1 - tA) + (r > Rb ? Eb : 0) * tB;

  // where a (fractional) place is. Past the right place of a row a project slides out
  // of the right edge, and exactly as much of it comes back in at the left of the next row.
  const slotRect = s => {
    const r = Math.floor(s / 2), c = s - r * 2;
    return { x: c * M.step, y: rowY(r), wrap: c > 1 ? { x: (c - 2) * M.step, y: rowY(r + 1) } : null };
  };
  const fullRect = o => ({ x: 0, y: rowY(openRow(o)), w: M.w, h: openH[o] });

  tiles.forEach((tile, j) => {
    const el = tile.el;
    let x, y, w = M.colW, h = M.rowH, wrap = null, open = 0;
    if (j === a || j === b) {
      // the project closing (a) or opening (b) changes size between its place and a full row
      const A = j === a ? fullRect(j) : { ...slotRect(slotOf(j, a)), w: M.colW, h: M.rowH };
      const B = j === b ? fullRect(j) : { ...slotRect(slotOf(j, b)), w: M.colW, h: M.rowH };
      const k = j === a ? tA : tB;
      x = mix(A.x, B.x, k); y = mix(A.y, B.y, k);
      w = mix(A.w, B.w, k); h = mix(A.h, B.h, k);
      open = j === a ? 1 - tA : tB;
    } else {
      const p = slotRect(mix(slotOf(j, a), slotOf(j, b), t));
      x = p.x; y = p.y; wrap = p.wrap;
    }
    put(el, "width", `${w.toFixed(1)}px`);
    put(el, "height", `${h.toFixed(1)}px`);
    put(el, "transform", `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`);
    put(el, "zIndex", open > 0 ? "2" : "");
    put(el, "--open", open.toFixed(2));
    const c = tile.clone;
    put(c, "visibility", wrap ? "visible" : "hidden");
    if (wrap) {
      put(c, "width", `${M.colW.toFixed(1)}px`); put(c, "height", `${M.rowH.toFixed(1)}px`);
      put(c, "transform", `translate3d(${wrap.x.toFixed(1)}px, ${wrap.y.toFixed(1)}px, 0)`);
    }
  });

  const lead = t < 0.5 ? a : b;
  const best = lead >= 0 ? tiles[lead] : null;
  if (best !== lastBg) { lastBg = best; setBg(best ? best.bg : START_BG); }
}

if (isTouch) {
  document.documentElement.classList.add("is-touch");
  // the copy that shows the part of a project wrapping into the next row
  tiles.forEach(tile => {
    const c = tile.el.cloneNode(true);
    c.classList.add("tile--wrap");
    c.setAttribute("aria-hidden", "true");
    c.tabIndex = -1;
    c.addEventListener("click", e => { e.preventDefault(); tile.el.click(); });
    tile.clone = c;
  });
  let ticking = false;
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; touchRender(); }); } };
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", () => { touchMeasure(); touchRender(); });
}

/* ---------- masonry: each tile goes into the shortest column, keeping order ---------- */

function columnCount(){
  const w = window.innerWidth;
  if (w <= 640) return 2;
  if (w <= 1500) return 3;
  return 4;
}

let lastCols = 0;

function layout(force = false){
  if (isTouch) {
    if (feed.firstElementChild?.classList.contains("feed__col") || !feed.firstElementChild)
      feed.replaceChildren(...tiles.map(t => t.el), ...tiles.map(t => t.clone));
    touchMeasure();
    touchRender();
    return;
  }
  const n = columnCount();
  if (!force && n === lastCols) return;
  lastCols = n;

  const cols = Array.from({ length: n }, () => {
    const c = document.createElement("div");
    c.className = "feed__col";
    return c;
  });
  const heights = new Array(n).fill(0);

  tiles.forEach(t => {
    let k = 0;
    for (let i = 1; i < n; i++) if (heights[i] < heights[k] - 0.01) k = i;
    cols[k].appendChild(t.el);
    heights[k] += t.ratio + 0.04;
  });

  feed.replaceChildren(...cols);
}

/* read each image's real shape, then lay out once they are all known */
Promise.all(tiles.map(t => new Promise(res => {
  const done = () => {
    if (t.img.naturalWidth) t.ratio = t.img.naturalHeight / t.img.naturalWidth;
    res();
  };
  const probe = new Image();
  probe.onload = () => { t.ratio = probe.naturalHeight / probe.naturalWidth; res(); };
  probe.onerror = done;
  probe.src = t.img.src;
}))).then(() => {
  layout(true);
  const y = Number(sessionStorage.getItem("GRID_SCROLL") || 0);
  sessionStorage.removeItem("GRID_SCROLL");
  if (y) requestAnimationFrame(() => window.scrollTo(0, y));
});

layout(true);
window.addEventListener("resize", () => layout());
