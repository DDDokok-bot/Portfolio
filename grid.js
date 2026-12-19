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

/* phones have no hover: the feed snaps one project at a time (scroll snap, see grid.css).
   As you scroll, the project nearest the middle of the screen grows towards the full screen
   width, right where it sits in the grid, and shrinks again as the next one takes its place.
   The growth follows the finger, so it feels continuous; at rest one project is fully open
   with the hover look: info, page colour, the others step back. */
if (!canHover) {
  document.documentElement.classList.add("is-touch");

  /* the tile's box in the page, ignoring its current zoom */
  function layoutBox(el){
    let top = 0, left = 0, node = el;
    while (node) { top += node.offsetTop; left += node.offsetLeft; node = node.offsetParent; }
    return { top, left, width: el.offsetWidth, height: el.offsetHeight };
  }

  let boxes = [];
  function measure(){ boxes = tiles.map(t => layoutBox(t.el)); }

  let ticking = false;
  let lastFocus = null;

  function render(){
    ticking = false;
    measure();   // cheap for a dozen tiles, and stays right when fonts or images shift the layout

    const vw = document.documentElement.clientWidth;
    const side = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--side")) || 16;
    const mid = window.scrollY + window.innerHeight / 2;
    const intro = window.scrollY < 80;

    // Snap points are the tile centres, in scroll order. Between two neighbours the
    // current one closes over the first half of the way and the next opens over the second,
    // so only one project is ever open: grow, shrink, next grows.
    const amt = new Array(boxes.length).fill(0);
    if (!intro) {
      const order = boxes.map((r, i) => ({ i, c: r.top + r.height / 2 })).sort((a, b) => a.c - b.c);
      const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
      let j = order.findIndex(o => o.c > mid);
      if (j === -1) j = order.length;           // past the last centre
      const prev = order[j - 1], next = order[j];
      if (prev && next) {
        const p = (mid - prev.c) / (next.c - prev.c);
        amt[prev.i] = ease(1 - 2 * p);
        amt[next.i] = ease(2 * p - 1);
      } else if (next) {                         // above the first centre
        amt[next.i] = ease(1 - (next.c - mid) / (boxes[next.i].height * 0.8));
      } else if (prev) {                         // below the last centre
        amt[prev.i] = ease(1 - (mid - prev.c) / (boxes[prev.i].height * 0.8));
      }
    }
    const strongest = Math.max(0, ...amt);

    tiles.forEach((t, i) => {
      const r = boxes[i], k = amt[i];
      const full = (vw - side * 2) / r.width;
      const scale = 1 + (full - 1) * k;
      const dx = (vw / 2 - (r.left + r.width / 2)) * k;
      const s = t.el.style;
      s.transform = k > 0.001 ? `translateX(${dx}px) scale(${scale})` : "";
      s.zIndex = k > 0.001 ? String(1 + Math.round(k * 10)) : "";
      s.opacity = String(1 - 0.6 * strongest * (1 - k));
      s.setProperty("--open", k.toFixed(3));
      s.setProperty("--unzoom", (1 / scale).toFixed(4));
    });

    const best = strongest > 0.5 ? tiles[amt.indexOf(strongest)] : null;
    if (best !== lastFocus) {
      lastFocus = best;
      setBg(best ? best.bg : START_BG);
    }
  }

  function request(){ if (!ticking) { ticking = true; requestAnimationFrame(render); } }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", () => { measure(); request(); });
  window.addEventListener("grid:layout", () => { measure(); request(); });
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
  window.dispatchEvent(new Event("grid:layout"));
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
