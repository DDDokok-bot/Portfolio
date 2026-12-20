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

/* ---------- phones: the project in the middle of the screen is highlighted ----------
   No hover on a phone, so as you scroll, the project nearest the middle of the screen
   shows its title and tags and the page takes its colour. Nothing changes size: the
   page scrolls natively and only an opacity and a colour change, so it keeps up with
   the finger at any speed. Two columns by default; grid.html?cols=1 shows one. */

const isTouch = !canHover;
const oneCol = new URLSearchParams(location.search).get("cols") === "1";
let live = null;
let centers = [];

function measureCenters(){
  centers = tiles.map(t => {
    const r = t.el.getBoundingClientRect();
    return r.top + window.scrollY + r.height / 2;
  });
}

function updateLive(){
  const mid = window.scrollY + window.innerHeight * 0.5;
  let best = null, bestD = Infinity;
  // only once the feed is reached; above it the page stays plain
  if (centers.length && mid > centers[0] - window.innerHeight * 0.25) {
    centers.forEach((c, i) => { const d = Math.abs(c - mid); if (d < bestD) { bestD = d; best = tiles[i]; } });
  }
  if (best === live) return;
  if (live) live.el.classList.remove("is-live");
  live = best;
  if (live) live.el.classList.add("is-live");
  setBg(live ? live.bg : START_BG);
}

if (isTouch) {
  document.documentElement.classList.add("is-touch");
  if (oneCol) document.documentElement.classList.add("one-col");
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; updateLive(); });
  }, { passive: true });
}

/* ---------- masonry: each tile goes into the shortest column, keeping order ---------- */

function columnCount(){
  const w = window.innerWidth;
  if (w <= 640) return isTouch && oneCol ? 1 : 2;
  if (w <= 1500) return 3;
  return 4;
}

let lastCols = 0;

function layout(force = false){
  const n = columnCount();
  if (!force && n === lastCols) { if (isTouch) { measureCenters(); updateLive(); } return; }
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
  if (isTouch) { measureCenters(); updateLive(); }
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
  if (y) requestAnimationFrame(() => { window.scrollTo(0, y); if (isTouch) updateLive(); });
});

layout(true);
window.addEventListener("resize", () => layout());
window.addEventListener("load", () => { if (isTouch) { measureCenters(); updateLive(); } });
