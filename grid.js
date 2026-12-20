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
  return { w, gap, colW, rowH: colW * 0.75 };
}

/* slot index -> row of the open tile when project i is fully open */
const openRow = i => (i % 2 === 0 ? i / 2 : (i + 1) / 2);

function touchMeasure(){
  const M = touchMetrics();
  const vh = window.innerHeight;
  const ft = feed.offsetTop;
  const n = tiles.length;
  const openH = tiles.map(t => M.w * t.ratio);
  const O = tiles.map((_, i) => ft + openRow(i) * (M.rowH + M.gap) + openH[i] / 2 - vh / 2);
  const SEG = Math.max(300, vh * 0.6);
  const V0 = Math.max(SEG / 2, O[0]);
  const V = tiles.map((_, i) => V0 + i * SEG);
  const last = n - 1;
  const rows = Math.ceil((n + 2) / 2);
  const feedH = rows * (M.rowH + M.gap) + Math.max(...openH);
  feed.style.height = `${feedH}px`;
  const bottom = Math.max(O[last], ft + feedH + 40 - vh * 0.55);
  const total = V[last] + (bottom - O[last]) + SEG / 2;
  document.body.style.height = `${total + vh}px`;
  T = { M, O, V, SEG, V0, last, bottom, openH };
}

const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* fully open for a short hold around its anchor, closed by the half-way point */
const HOLD = 0.2;
function openAmount(d){ return 1 - ease((Math.abs(d) - HOLD) / (0.5 - HOLD)); }

/* which project is opening, how far, and where the layer sits for this scroll */
function touchState(){
  const y = window.scrollY;
  const { O, V, SEG, V0, last, bottom } = T;
  if (y <= V0) return { i: 0, k: openAmount(Math.min(0, (y - V0) / SEG)), offset: y - V0 + O[0] };
  if (y >= V[last]) { const q = y - V[last]; return { i: last, k: openAmount(q / SEG), offset: Math.min(O[last] + q, bottom) }; }
  const i = Math.floor((y - V0) / SEG);
  const p = (y - V[i]) / SEG;
  const j = p < 0.5 ? i : i + 1;
  return { i: j, k: openAmount(p < 0.5 ? p : p - 1), offset: mix(O[i], O[i + 1], p) };
}

/* x, y of a (fractional) slot. Between the right place of one row and the left place of
   the next, a tile slides out past the right edge and back in from the left. */
function slotXY(s, rowY, M){
  const r = Math.floor(s / 2);
  const c = s - r * 2;                       // 0 left, 1 right, (1,2) wrapping
  const step = M.colW + M.gap;
  if (c <= 1) return { x: c * step, y: rowY(r) };
  const f = c - 1;
  if (f < 0.5) return { x: step + (f / 0.5) * (M.w + M.gap - step + 24), y: rowY(r) };
  return { x: -step - 24 + ((f - 0.5) / 0.5) * (step + 24), y: rowY(r + 1) };
}

let lastBg = null;

function touchRender(){
  if (!T) return;
  const { M, openH } = T;
  const { i, k, offset } = touchState();
  gwrap.style.transform = `translate3d(0, ${-Math.max(0, offset)}px, 0)`;

  const odd = i % 2 === 1;
  // an open project in the right place first wraps to the next row, then grows
  const move = odd ? ease(k * 2) : 0;
  const grow = odd ? ease(k * 2 - 1) : k;
  const R = odd ? (i + 1) / 2 : i / 2;       // row the open project ends up on
  const extra = (mix(M.rowH, openH[i], grow) - M.rowH);
  const rowY = r => r * (M.rowH + M.gap) + (r > R ? extra : 0);

  tiles.forEach((t, j) => {
    const st = t.el.style;
    let slot = j;
    if (j > i) {
      // pushed along by one (or two) places; rows further down follow a little later,
      // so the push travels down the page like a chain instead of everything at once
      const ra = Math.min(4, Math.floor((j - i) / 2));
      const lag = t => Math.min(1, Math.max(0, t * (1 + 0.22 * 4) - 0.22 * ra));
      slot += odd ? lag(move) + lag(grow) : lag(grow);
    }
    if (j === i) {
      const base = slotXY(j + move, rowY, M);
      const w = mix(M.colW, M.w, grow);
      const h = mix(M.rowH, openH[i], grow);
      st.width = `${w}px`; st.height = `${h}px`;
      st.transform = `translate3d(${mix(base.x, 0, grow)}px, ${base.y}px, 0)`;
      st.zIndex = "2";
      st.setProperty("--open", grow.toFixed(3));
      return;
    }
    const p = slotXY(slot, rowY, M);
    st.width = `${M.colW}px`; st.height = `${M.rowH}px`;
    st.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    st.zIndex = "";
    st.setProperty("--open", "0");
  });

  const best = grow > 0.5 ? tiles[i] : null;
  if (best !== lastBg) { lastBg = best; setBg(best ? best.bg : START_BG); }
}

if (isTouch) {
  document.documentElement.classList.add("is-touch");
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
      feed.replaceChildren(...tiles.map(t => t.el));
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
