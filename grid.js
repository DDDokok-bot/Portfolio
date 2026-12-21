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

  return { el: a, img, ratio: 0.66, bg: p.bg, idx: p.idx };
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
   the finger at any speed. Two columns on phones. */

const isTouch = !canHover;
let live = null;
let centers = [];

function measureCenters(){
  centers = tiles.map(t => {
    const r = t.el.getBoundingClientRect();
    return r.top + window.scrollY + r.height / 2;
  });
}

const TOP_REST = 24;  // px of scrolling before the first project lights up
let pinned = false;   // after arriving from the gallery, keep its project lit until you scroll

function updateLive(){
  if (pinned) return;
  // the focus line sits in the middle of the screen, but over the last stretch of the page
  // it slides down to the lowest project, so the last ones also get their turn
  const vh = window.innerHeight;
  const maxY = document.documentElement.scrollHeight - vh;
  const remaining = Math.max(0, maxY - window.scrollY);
  const lowest = centers.length ? Math.max(...centers) : 0;
  const shift = Math.max(0, lowest - (maxY + vh * 0.5));
  const t = Math.min(1, Math.max(0, 1 - remaining / (vh * 0.6)));
  // likewise at the top: it starts on the highest project and slides down to the middle
  const y = window.scrollY;
  const highest = centers.length ? Math.min(...centers) : 0;
  const lift = Math.max(0, vh * 0.5 - highest) * (1 - Math.min(1, Math.max(0, y - TOP_REST) / (vh * 0.6)));
  const mid = y + vh * 0.5 + shift * t - lift;
  let best = null, bestD = Infinity;
  // at the top of the page nothing is lit; the first project lights once you scroll
  if (centers.length && y > TOP_REST && mid > highest - vh * 0.25) {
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
  if (w <= 640) return 2;
  return 3;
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
  arrive();
});

/* ---------- arriving from the home page or the gallery, and leaving for the gallery ----------
   From home: the full-screen home photo breaks up into the page's dot matrix, its dots
   shrinking back to the small grey dots, while the projects rise in one after another.
   From the gallery: the project that was in front flies from its card to its place in the
   grid and the rest rise in around it. Going to the gallery does the reverse. */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const RISE = "cubic-bezier(.2,.8,.2,1)";
const FLY = "cubic-bezier(0.12,0.9,0.2,1)";

function takeSession(key){
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  sessionStorage.removeItem(key);
  try { return JSON.parse(raw); } catch { return null; }
}

const fromHome = takeSession("HOME_TO_GRID");
const fromGallery = fromHome ? null : takeSession("GALLERY_TO_GRID");
if (fromHome || fromGallery) sessionStorage.removeItem("GRID_SCROLL");

/* the projects (and intro) rise in, in the order they sit on screen */
function riseIn(start, skip){
  document.documentElement.classList.remove("is-arriving");
  if (reduceMotion) return;
  const vh = window.innerHeight;
  const intro = document.querySelector(".intro");
  intro.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
    { duration: 600, delay: start, easing: RISE, fill: "backwards" });
  tiles
    .map(t => ({ t, r: t.el.getBoundingClientRect() }))
    .filter(o => o.t !== skip && o.r.bottom > 0 && o.r.top < vh)
    .sort((a, b) => (a.r.top - b.r.top) || (a.r.left - b.r.left))
    .forEach((o, k) => {
      o.t.el.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }],
        { duration: 650, delay: start + 120 + k * 55, easing: RISE, fill: "backwards" });
    });
}

/* a loose image used for the flights between the two modes */
function flyer(src, box, pos){
  const img = document.createElement("img");
  img.className = "gfly";
  img.src = src;
  if (pos) img.style.objectPosition = pos;
  Object.assign(img.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  document.body.appendChild(img);
  return img;
}

/* from the gallery: show its card at once, where it was, until the grid is laid out */
const galleryFlyer = fromGallery && !reduceMotion ? flyer(fromGallery.imgSrc, fromGallery.rect, fromGallery.pos) : null;
if (fromGallery) {
  const p = PROJECTS[fromGallery.idx];
  if (p) setBg(p.bg);
}

/* home photo -> dot matrix */
function dissolveHome(src){
  const GAP = 22, BASE = 1.05;            // same grid as dots.js, so it ends exactly on its dots
  const cv = document.createElement("canvas");
  cv.className = "gdissolve";
  document.body.insertBefore(cv, document.querySelector(".gwrap"));
  const ctx = cv.getContext("2d");
  const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = w * dpr; cv.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const img = new Image();
  img.src = src;
  const go = () => {
    // cover-fit the photo, then read one colour per dot
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s, dx = (w - dw) / 2, dy = (h - dh) / 2;
    const ox = (w % GAP) / 2, oy = (h % GAP) / 2;
    const cols = Math.ceil((w - ox) / GAP), rows = Math.ceil((h - oy) / GAP);
    const tmp = document.createElement("canvas");
    tmp.width = w; tmp.height = h;
    const tctx = tmp.getContext("2d", { willReadFrequently: true });
    tctx.drawImage(img, dx, dy, dw, dh);
    const px = tctx.getImageData(0, 0, w, h).data;
    const dots = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = ox + c * GAP, y = oy + r * GAP;
      const i = (Math.min(h - 1, Math.round(y)) * w + Math.min(w - 1, Math.round(x))) * 4;
      dots.push([x, y, px[i], px[i + 1], px[i + 2], Math.random()]);
    }

    const t0 = performance.now();
    const PHOTO = 160, SHRINK = 900;
    const frame = now => {
      const t = now - t0;
      ctx.clearRect(0, 0, w, h);
      if (t < PHOTO) {
        // the photo, fading into big dots that touch each other
        const k = t / PHOTO;
        ctx.globalAlpha = 1 - k;
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.globalAlpha = 1;
      }
      dots.forEach(d => {
        // dots shrink with a little random lag each, so it reads as a texture, not a fade
        let k = Math.min(1, Math.max(0, (t - PHOTO * 0.4 - d[5] * 180) / SHRINK));
        k = 1 - Math.pow(1 - k, 3);
        const rad = GAP * 0.72 * (1 - k) + BASE * k;
        const a = t < PHOTO ? t / PHOTO : 1;
        ctx.fillStyle = `rgba(${d[2] + (20 - d[2]) * k | 0},${d[3] + (20 - d[3]) * k | 0},${d[4] + (20 - d[4]) * k | 0},${a * (1 - k * 0.84)})`;
        ctx.beginPath();
        ctx.arc(d[0], d[1], rad, 0, Math.PI * 2);
        ctx.fill();
      });
      if (t < PHOTO * 0.4 + 180 + SHRINK) requestAnimationFrame(frame);
      else cv.remove();
    };
    frame(t0);
    laidOut.then(() => riseIn(Math.max(0, 380 - (performance.now() - t0)), null));
  };
  if (img.complete && img.naturalWidth) go();
  else { img.onload = go; img.onerror = () => { cv.remove(); laidOut.then(() => riseIn(0, null)); }; }
}

/* the photo takes over the screen straight away, before the grid has finished laying out */
let markLaidOut;
const laidOut = new Promise(res => { markLaidOut = res; });
if (fromHome && !reduceMotion) dissolveHome(fromHome.imgSrc);

function arrive(){
  markLaidOut();
  if (fromHome) {
    if (reduceMotion) riseIn(0, null);
    return;
  }
  if (fromGallery) {
    const tile = tiles.find(t => t.idx === fromGallery.idx);
    if (!tile || !galleryFlyer) { galleryFlyer?.remove(); riseIn(0, null); return; }
    // bring its place into view, then fly the card there
    let r = tile.el.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 20) {
      window.scrollTo(0, window.scrollY + r.top + r.height / 2 - window.innerHeight / 2);
      r = tile.el.getBoundingClientRect();
    }
    if (isTouch) {
      // the project you were looking at in the gallery stays the lit one
      if (live) live.el.classList.remove("is-live");
      live = tile;
      tile.el.classList.add("is-live");
      setBg(tile.bg);
      pinned = true;
      const unpin = () => { pinned = false; };
      window.addEventListener("touchstart", unpin, { once: true, passive: true });
      window.addEventListener("wheel", unpin, { once: true, passive: true });
    }
    const g = fromGallery.rect;
    tile.el.style.opacity = "0";
    galleryFlyer.animate([
      { left: `${g.left}px`, top: `${g.top}px`, width: `${g.width}px`, height: `${g.height}px`, objectPosition: fromGallery.pos || "50% 50%" },
      { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, objectPosition: "50% 50%" },
    ], { duration: 560, easing: FLY, fill: "forwards" }).finished.then(() => {
      tile.el.style.opacity = "";
      galleryFlyer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" })
        .finished.then(() => galleryFlyer.remove());
    });
    riseIn(140, tile);
  }
}

/* to the gallery: the project in focus flies to its card there */
document.querySelector('.modes__btn[href="home.html"]')?.addEventListener("click", e => {
  if (reduceMotion) return;
  e.preventDefault();
  const mid = window.innerHeight / 2;
  let best = isTouch ? live : null, bestD = Infinity;
  if (!best) tiles.forEach(t => {
    const r = t.el.getBoundingClientRect();
    if (r.bottom < 60 || r.top > window.innerHeight) return;
    const d = Math.abs(r.top + r.height / 2 - mid);
    if (d < bestD) { bestD = d; best = t; }
  });
  if (!best) { window.location.href = "home.html"; return; }
  const r = best.el.getBoundingClientRect();
  sessionStorage.setItem("GRID_TO_GALLERY", JSON.stringify({
    idx: best.idx, imgSrc: best.img.currentSrc || best.img.src,
    rect: { left: r.left, top: r.top, width: r.width, height: r.height },
  }));
  setBg(best.bg);
  // everything else steps back first
  const others = [document.querySelector(".intro"), ...tiles.filter(t => t !== best).map(t => t.el)];
  others.forEach(el => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease", fill: "forwards" }));
  setTimeout(() => { window.location.href = "home.html"; }, 240);
});

layout(true);
window.addEventListener("resize", () => layout());
window.addEventListener("load", () => { if (isTouch) { measureCenters(); updateLive(); } });
