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
  a.addEventListener("mouseenter", () => { if (PICK !== "c") focusTile(a, p.bg); });
  a.addEventListener("mouseleave", () => { if (PICK !== "c") focusTile(null); });
  a.addEventListener("mousemove", e => lean(a, e));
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
  if (PICK === "b") pickUp(el);
  if (PICK === "c" && el) makeWay(el);
}

/* ---------- desktop: how the project under the mouse shows it is picked (grid.css) ---------- */

const PICK = document.documentElement.dataset.pick = new URLSearchParams(location.search).get("pick") || "a";

/* c: the others slide a few pixels away from the picked one, which stays where it is */
const ASIDE = 9;
function makeWay(el){
  const x = el.offsetLeft, y = el.offsetTop;
  tiles.forEach(t => {
    const dx = Math.sign(Math.round(t.el.offsetLeft - x));
    const dy = dx ? 0 : Math.sign(t.el.offsetTop - y);
    t.el.style.setProperty("--mx", `${dx * ASIDE}px`);
    t.el.style.setProperty("--my", `${dy * ASIDE}px`);
  });
}

// the tiles move aside, so the mouse is matched to where each one normally sits, not where it is drawn
let mouse = null, over = null;
function findOver(){
  if (PICK !== "c" || !canHover) return;
  let hit = null;
  if (mouse) hit = tiles.find(({ el }) => {
    const col = el.offsetParent.getBoundingClientRect();
    const x = mouse.x - col.left - el.offsetLeft, y = mouse.y - col.top - el.offsetTop;
    return x >= 0 && y >= 0 && x <= el.offsetWidth && y <= el.offsetHeight;
  }) || null;
  if (hit === over) return;
  over = hit;
  focusTile(hit && hit.el, hit && hit.bg);
}
document.addEventListener("mousemove", e => {
  mouse = feed.contains(e.target) ? { x: e.clientX, y: e.clientY } : null;
  findOver();
});
document.documentElement.addEventListener("mouseleave", () => { mouse = null; findOver(); });
window.addEventListener("scroll", findOver, { passive: true });

/* b: it rises on a spring like a card off a table, leans with the mouse and drops back on leave */
const LEAN = 10;                                 // most a card leans, in degrees
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cards = new Map();                         // tile element -> its springs while off the table
let cardFrame = 0, cardTime = 0;

const spring = () => ({ x: 0, v: 0, to: 0 });
function stepSpring(s, stiff, damp, dt){
  s.v += ((s.to - s.x) * stiff - s.v * damp) * dt;
  s.x += s.v * dt;
}
const settled = s => Math.abs(s.to - s.x) < 0.004 && Math.abs(s.v) < 0.02;

function pickUp(el){
  cards.forEach((c, e) => { if (e !== el) c.lift.to = c.rx.to = c.ry.to = 0; });
  if (el) {
    let c = cards.get(el);
    if (!c) {
      c = { lift: spring(), rx: spring(), ry: spring() };
      cards.set(el, c);
      el.classList.add("is-lifted");
    }
    c.lift.to = 1;
  }
  if (calm) {
    cards.forEach((c, e) => { c.lift.x = c.lift.to; e.style.setProperty("--lift", c.lift.x); if (!c.lift.to) putDown(e); });
    return;
  }
  if (!cardFrame) { cardTime = performance.now(); cardFrame = requestAnimationFrame(moveCards); }
}

function putDown(el){
  cards.delete(el);
  el.classList.remove("is-lifted");
  ["--lift", "--rx", "--ry", "--gx", "--gy"].forEach(k => el.style.removeProperty(k));
}

function lean(el, e){
  const c = cards.get(el);
  if (!c || !c.lift.to || calm) return;
  // offsets inside the flat tile: the leaning box itself would feed back into the lean
  const col = el.offsetParent.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (e.clientX - col.left - el.offsetLeft) / el.offsetWidth));
  const y = Math.min(1, Math.max(0, (e.clientY - col.top - el.offsetTop) / el.offsetHeight));
  c.ry.to = (x - 0.5) * 2 * LEAN;
  c.rx.to = (0.5 - y) * 2 * LEAN;
  el.style.setProperty("--gx", `${x * 100}%`);
  el.style.setProperty("--gy", `${y * 100}%`);
  if (!cardFrame) { cardTime = performance.now(); cardFrame = requestAnimationFrame(moveCards); }
}

function moveCards(now){
  let left = Math.min(0.05, Math.max(0.001, (now - cardTime) / 1000));
  cardTime = now;
  while (left > 0) {                             // small fixed steps keep the springs steady
    const dt = Math.min(0.008, left);
    left -= dt;
    cards.forEach(c => {
      stepSpring(c.lift, 320, 24, dt);
      stepSpring(c.rx, 180, 20, dt);
      stepSpring(c.ry, 180, 20, dt);
    });
  }
  let busy = false;
  cards.forEach((c, el) => {
    const still = settled(c.lift) && settled(c.rx) && settled(c.ry);
    if (still && !c.lift.to) { putDown(el); return; }
    ["lift", "rx", "ry"].forEach(k => el.style.setProperty(`--${k}`, (still ? c[k].to : c[k].x).toFixed(3)));
    if (!still) busy = true;
  });
  cardFrame = busy ? requestAnimationFrame(moveCards) : 0;
}

/* ---------- phones: projects are highlighted in turn as you scroll ----------
   No hover on a phone, so the projects light up one after another: the lit one
   shows its title and tags and the page takes its colour. Nothing changes size: the
   page scrolls natively and only an opacity and a colour change, so it keeps up with
   the finger at any speed. Two columns on phones. */

const isTouch = !canHover;
let live = null;
let order = [];       // tiles as they read on screen: by row, left before right

const TOP_REST = 24;  // px of scrolling before the first project lights up
const STEP_MS = 110;  // shortest time each project stays lit when a quick scroll runs past it
const MAX_LAG = 3;    // but never trail the finger by more than this many projects
let pinned = false;   // after arriving from the gallery, keep its project lit until you scroll
let lastStep = 0, stepTimer = 0;

function measureOrder(){
  // offsets, not on-screen boxes: tiles may still be rising in when this runs
  order = tiles
    .map(t => ({ t, top: t.el.offsetTop, left: t.el.offsetLeft }))
    .sort((a, b) => Math.abs(a.top - b.top) > 4 ? a.top - b.top : a.left - b.left)
    .map(o => o.t);
}

/* The scroll is shared out equally: every project gets the same stretch, in reading order,
   so the light moves down the page with the finger and none is easier to miss. */
function slice(){
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  return Math.max(1, maxY - TOP_REST) / order.length;
}

function setLive(tile){
  if (tile === live) return;
  if (live) live.el.classList.remove("is-live");
  live = tile;
  if (live) live.el.classList.add("is-live");
  setBg(live ? live.bg : START_BG);
}

function updateLive(){
  if (pinned || !order.length) return;
  clearTimeout(stepTimer);
  const y = window.scrollY;
  if (y <= TOP_REST) { setLive(null); return; }   // nothing is lit at the top of the page

  const want = Math.min(order.length - 1, Math.floor((y - TOP_REST) / slice()));
  const cur = live ? order.indexOf(live) : -1;
  if (want === cur) return;

  // pass through the projects in between one by one instead of jumping over them
  const wait = lastStep + STEP_MS - performance.now();
  if (wait > 0) { stepTimer = setTimeout(updateLive, wait); return; }
  const dir = Math.sign(want - cur);
  const next = Math.abs(want - cur) > MAX_LAG ? want - dir * MAX_LAG : cur + dir;
  lastStep = performance.now();
  setLive(order[next]);
  if (next !== want) stepTimer = setTimeout(updateLive, STEP_MS);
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
  if (!force && n === lastCols) { if (isTouch) { measureOrder(); updateLive(); } return; }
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
  if (isTouch) { measureOrder(); updateLive(); }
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
    if (isTouch) {
      // land in the middle of its own stretch of the scroll, so it is still the lit one
      // when you start scrolling from here
      window.scrollTo(0, TOP_REST + (order.indexOf(tile) + 0.5) * slice());
      r = tile.el.getBoundingClientRect();
    } else if (r.bottom > window.innerHeight - 20) {
      window.scrollTo(0, window.scrollY + r.top + r.height / 2 - window.innerHeight / 2);
      r = tile.el.getBoundingClientRect();
    }
    if (isTouch) {
      // the project you were looking at in the gallery stays the lit one
      setLive(tile);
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
window.addEventListener("load", () => { if (isTouch) { measureOrder(); updateLive(); } });
