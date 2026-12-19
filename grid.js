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

/* ---------- phones: one project open at a time, the rest make room ----------
   Phones have no hover, so the feed moves one project at a time. The open project
   takes the full width in its place in the grid and the others are pushed aside and
   re-flow around it (like icons making room on a phone home screen). Each swipe opens
   the next or previous project; the page then settles with it in the middle. */

const isTouch = !canHover;
let openIdx = -1;          // -1: intro in view, nothing open
let settling = false;      // true while we scroll the page ourselves

function touchMetrics(){
  const w = feed.clientWidth;
  const gap = parseFloat(getComputedStyle(feed).columnGap || getComputedStyle(feed).gap) || 10;
  return { w, gap, colW: (w - gap) / 2 };
}

/* positions for every tile when project `f` is open (two columns, open one spans both) */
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

function touchApply(f, animate){
  const { pos, height } = touchLayout(f);
  feed.classList.toggle("is-animating", !!animate);
  feed.style.height = `${height}px`;
  tiles.forEach((t, i) => {
    const p = pos[i], s = t.el.style;
    s.width = `${p.w}px`;
    s.height = `${p.h}px`;
    s.transform = `translate(${p.x}px, ${p.y}px)`;
    t.pos = p;
  });
  if (f >= 0) applyFocus(tiles[f].el, tiles[f].bg); else applyFocus(null);
  return pos;
}

function feedTop(){ return feed.getBoundingClientRect().top + window.scrollY; }

function centreOn(f, smooth){
  settling = true;
  const top = f < 0 ? 0 : feedTop() + tiles[f].pos.y + tiles[f].pos.h / 2 - window.innerHeight / 2;
  window.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "auto" });
  clearTimeout(centreOn.t);
  centreOn.t = setTimeout(() => { settling = false; }, smooth ? 650 : 60);
}

function openAt(f){
  f = Math.max(-1, Math.min(tiles.length - 1, f));
  const changed = f !== openIdx;
  openIdx = f;
  if (changed) touchApply(f, true);
  centreOn(f, true);
}

/* after each swipe: step to the next / previous project, or settle back */
function onSwipeEnd(){
  if (settling) return;
  const mid = window.scrollY + window.innerHeight / 2;
  if (openIdx < 0) {
    if (window.scrollY > 60) openAt(0);
    return;
  }
  const p = tiles[openIdx].pos;
  const delta = mid - (feedTop() + p.y + p.h / 2);
  const step = Math.max(40, p.h * 0.12);
  if (delta > step) {
    // a long fling can pass several projects
    openAt(openIdx + Math.max(1, Math.round(delta / (p.h * 0.9))));
  } else if (delta < -step) {
    const back = Math.max(1, Math.round(-delta / (p.h * 0.9)));
    openAt(openIdx === 0 && window.scrollY < feedTop() - window.innerHeight * 0.3 ? -1 : openIdx - back);
  } else {
    centreOn(openIdx, true);
  }
}

if (isTouch) {
  document.documentElement.classList.add("is-touch");
  let fingerDown = false, endTimer = 0;
  const schedule = () => { clearTimeout(endTimer); endTimer = setTimeout(() => { if (!fingerDown) onSwipeEnd(); }, 140); };
  window.addEventListener("touchstart", () => { fingerDown = true; clearTimeout(endTimer); }, { passive: true });
  window.addEventListener("touchend", () => { fingerDown = false; schedule(); }, { passive: true });
  window.addEventListener("scroll", () => { if (!settling) schedule(); }, { passive: true });
  window.addEventListener("resize", () => { touchApply(openIdx, false); });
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
    touchApply(openIdx, false);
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
