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
   Phones have no hover. While you scroll, the project in the middle of the screen
   grows to the full width and the others are pushed aside and re-flow around it;
   scrolling on, it shrinks back as the next one grows. Everything follows the finger
   and stops wherever you stop: no snapping.

   How: the page keeps its normal (native) scroll, but the content is drawn in a fixed
   layer. Each project gets an equal stretch of scroll. Within a stretch the layout is
   blended between "this one open" -> "none open" -> "next one open", and the layer is
   moved so the opening project stays in the middle of the screen. */

const isTouch = !canHover;
const gwrap = document.querySelector(".gwrap");
let T = null;              // cached layouts and scroll anchors

function touchMetrics(){
  const w = feed.clientWidth;
  const gap = parseFloat(getComputedStyle(feed).columnGap || getComputedStyle(feed).gap) || 10;
  return { w, gap, colW: (w - gap) / 2 };
}

/* positions for every tile when project `f` is open (-1: none). Two columns; the open one spans both. */
function touchLayout(f){
  const { w, gap, colW } = touchMetrics();
  const h = [0, 0];
  const pos = tiles.map((t, i) => {
    if (i === f) {
      const y = Math.max(h[0], h[1]);
      const ht = w * t.ratio;
      h[0] = h[1] = y + ht + gap;
      return { x: 0, y, w, h: ht };
    }
    const k = h[1] < h[0] - 0.5 ? 1 : 0;
    const ht = colW * t.ratio;
    const p = { x: k * (colW + gap), y: h[k], w: colW, h: ht };
    h[k] += ht + gap;
    return p;
  });
  return { pos, height: Math.max(h[0], h[1]) };
}

function touchMeasure(){
  const none = touchLayout(-1);
  const open = tiles.map((_, i) => touchLayout(i));
  const feedH = Math.max(none.height, ...open.map(L => L.height));
  feed.style.height = `${feedH}px`;

  const vh = window.innerHeight;
  const ft = feed.offsetTop;                         // feed top inside the fixed layer
  const O = open.map((L, i) => ft + L.pos[i].y + L.pos[i].h / 2 - vh / 2);   // layer offset with i centred
  const SEG = Math.max(300, vh * 0.6);              // scroll distance per project
  const V0 = Math.max(SEG / 2, O[0]);
  const V = tiles.map((_, i) => V0 + i * SEG);
  const last = tiles.length - 1;
  const bottom = Math.max(O[last], ft + feedH + 40 - vh * 0.55);
  const total = V[last] + (bottom - O[last]) + SEG / 2;

  document.body.style.height = `${total + vh}px`;
  const full = touchMetrics().w;
  tiles.forEach(t => { t.el.style.width = `${full}px`; t.el.style.height = `${full * t.ratio}px`; });
  T = { none, open, O, V, SEG, V0, last, bottom, total };
  springs = null;
}

const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function blend(A, B, t){
  return A.pos.map((p, i) => {
    const q = B.pos[i];
    return { x: mix(p.x, q.x, t), y: mix(p.y, q.y, t), w: mix(p.w, q.w, t) };
  });
}

/* how open project i is, from its distance to its anchor (in stretches):
   fully open for a short hold around the anchor, then it closes by the half-way point */
const HOLD = 0.2;
function openAmount(d){ return 1 - ease((Math.abs(d) - HOLD) / (0.5 - HOLD)); }

/* Where everything should be for the current scroll: tile targets + layer offset. */
function touchTargets(){
  const y = window.scrollY;
  const { none, open, O, V, SEG, V0, last, bottom } = T;
  const amt = new Array(tiles.length).fill(0);
  let target, offset;

  if (y <= V0) {
    const k = openAmount(Math.min(0, (y - V0) / SEG));
    target = blend(none, open[0], k); amt[0] = k;
    offset = y - V0 + O[0];
  } else if (y >= V[last]) {
    const q = y - V[last];
    const k = openAmount(q / SEG);
    target = blend(none, open[last], k); amt[last] = k;
    offset = Math.min(O[last] + q, bottom);
  } else {
    const i = Math.floor((y - V0) / SEG);
    const p = (y - V[i]) / SEG;
    offset = mix(O[i], O[i + 1], p);
    const j = p < 0.5 ? i : i + 1;
    const k = openAmount(p < 0.5 ? p : p - 1);
    target = blend(none, open[j], k); amt[j] = k;
  }
  return { target, offset, amt };
}

/* Tiles chase their targets with a spring, like icons making room on a phone home
   screen: they glide and settle instead of sliding in lock-step with the finger.
   Tiles further from the opening one react a touch later, so the re-flow ripples out. */
const SPRING = { stiffness: 260, damping: 26 };
let springs = null, lastTime = 0, running = false, lastBg = null;

function touchRender(){
  if (!T) return;
  const { target, offset, amt } = touchTargets();
  gwrap.style.transform = `translate3d(0, ${-Math.max(0, offset)}px, 0)`;

  const active = amt.indexOf(Math.max(...amt));
  if (!springs) springs = target.map(p => ({ x: p.x, y: p.y, w: p.w, vx: 0, vy: 0, vw: 0 }));
  tiles.forEach((t, i) => {
    springs[i].tx = target[i].x; springs[i].ty = target[i].y; springs[i].tw = target[i].w;
    // ripple: neighbours of the opening tile in the order follow fastest
    springs[i].k = SPRING.stiffness * Math.max(0.45, 1 - 0.09 * Math.abs(i - active));
    t.el.style.setProperty("--open", amt[i].toFixed(3));
    t.el.style.zIndex = amt[i] > 0.01 ? "2" : "";
  });

  const strongest = Math.max(...amt);
  const best = strongest > 0.5 ? tiles[active] : null;
  if (best !== lastBg) { lastBg = best; setBg(best ? best.bg : START_BG); }

  if (!running) { running = true; lastTime = performance.now(); requestAnimationFrame(step); }
}

function step(now){
  const dt = Math.min(0.032, (now - lastTime) / 1000);
  lastTime = now;
  const full = touchMetrics().w;
  let moving = false;
  springs.forEach((s, i) => {
    for (const [p, v, tgt] of [["x", "vx", "tx"], ["y", "vy", "ty"], ["w", "vw", "tw"]]) {
      const a = s.k * (s[tgt] - s[p]) - SPRING.damping * s[v];
      s[v] += a * dt;
      s[p] += s[v] * dt;
      if (Math.abs(s[tgt] - s[p]) > 0.3 || Math.abs(s[v]) > 0.3) moving = true;
      else { s[p] = s[tgt]; s[v] = 0; }
    }
    // only transforms change per frame (no re-layout): each tile is full width, scaled down
    tiles[i].el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) scale(${s.w / full})`;
  });
  if (moving) requestAnimationFrame(step); else running = false;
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
