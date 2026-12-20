/* Diagonal looping gallery (home.html). Content lives in projects.js. */

const data = PROJECTS;
const N = data.length;

const world = document.getElementById("world");
const titleTop = document.getElementById("title-top");
const titleBottom = document.getElementById("title-bottom");
const titleTags = document.getElementById("title-tags");
const meta = document.getElementById("meta");
const areasNav = document.getElementById("areas");
const transition = document.getElementById("transition");
const transitionImg = document.getElementById("transitionImg");

/* ---------- tuning ---------- */

const INPUT_SENS = 0.0012;
const IDLE_SNAP_MS = 80;
const SNAP_LERP = 0.12;
const MOVE_LERP = 0.35;

const TOUCH_SENS_X = 0.0036;
const TOUCH_SENS_Y = 0.0030;
const TAP_MOVE_TOL = 10;
const FLING_FRICTION = 0.94;   // per 16ms after the finger lifts; a quick flick runs past several
const FLING_STOP = 0.0005;     // positions per ms below which the fling ends and it settles

const EASE = "cubic-bezier(0.12,0.9,0.2,1)";
const OPEN_MS = 520;   // card -> full screen
const CLOSE_MS = 420;  // full screen -> card
const CARD_RADIUS = 10;

/*
  Layout per screen size.
  dx/dy: spacing between cards as a fraction of the viewport.
  The rest applies to cards that are not in focus.
*/
const LAYOUTS = {
  phone:  { dx: 0.34, dy: 0.24, focusScale: 0.96, scale: 0.62, opacity: 0.22, blur: 0.4, rotate: 1.2 },
  tablet: { dx: 0.38, dy: 0.28, focusScale: 1.02, scale: 0.68, opacity: 0.34, blur: 0.8, rotate: 2.2 },
  medium: { dx: 0.39, dy: 0.30, focusScale: 0.94, scale: 0.64, opacity: 0.34, blur: 0.8, rotate: 1.6 },
  large:  { dx: 0.44, dy: 0.34, focusScale: 1.16, scale: 0.74, opacity: 0.34, blur: 0.8, rotate: 2.2 }
};

/* ---------- helpers ---------- */

function lerp(a, b, t){ return a + (b - a) * t; }
function mod(n, m){ return ((n % m) + m) % m; }

function restartAnim(el, className){
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function getLayout(){
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w <= 640) return LAYOUTS.phone;
  if (w <= 900) return LAYOUTS.tablet;
  if (w <= 1440 || h <= 900) return LAYOUTS.medium;
  return LAYOUTS.large;
}

function shortestDelta(idx, pw){
  return mod((idx - pw) + N / 2, N) - N / 2;
}

/* Reads a one-shot value written by another page. */
function takeSession(key){
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  sessionStorage.removeItem(key);
  try { return JSON.parse(raw); } catch { return null; }
}

/* ---------- build cards ---------- */

const stamps = data.map((item, idx) => {
  const stamp = document.createElement("article");
  stamp.className = "stamp";
  stamp.dataset.idx = idx;
  stamp.dataset.work = item.work;

  const inner = document.createElement("div");
  inner.className = "stamp__inner";

  const img = document.createElement("img");
  img.className = "stamp__img";
  img.src = item.img;
  img.alt = "";
  // optional framing for wide images, e.g. "82% 50%"; the open/close transition animates to/from it
  if (item.pos) img.style.objectPosition = item.pos;

  inner.appendChild(img);
  stamp.appendChild(inner);
  world.appendChild(stamp);
  return stamp;
});

world.style.transform = "translate(0px,0px)";

/* ---------- direction filter (top bar) ---------- */

/* Each button jumps to the nearest project in that direction. */
const areaButtons = AREAS
  .filter(area => data.some(p => p.area === area))
  .map(area => {
    const btn = document.createElement("button");
    btn.className = "areas__btn";
    btn.type = "button";
    btn.dataset.area = area;
    btn.textContent = area;
    btn.addEventListener("click", () => {
      if (isTransitioning) return;
      const cur = mod(Math.round(pos), N);
      const targets = data.map((p, i) => i).filter(i => data[i].area === area);
      const alreadyIn = data[cur].area === area;
      // clicking the active direction again moves to its next project
      let best = targets[0];
      let bestD = Infinity;
      targets.forEach(i => {
        let d = mod(i - cur, N);
        if (alreadyIn && d === 0) d = N;
        if (!alreadyIn) d = Math.abs(shortestDelta(i, cur));
        if (d < bestD) { bestD = d; best = i; }
      });
      pos = Math.round(pos) + shortestDelta(best, mod(Math.round(pos), N));
      lastInputAt = performance.now();
    });
    areasNav.appendChild(btn);
    return btn;
  });

/* ---------- project backdrop ----------
   Variants for testing, picked with ?bg= in the address:
   solid (default) · lines (line art over the colour) · wash (lighter colour + line art)
   · photo (soft blurred cover photo under the colour) */

const BG_VARIANTS = ["solid", "lines", "wash", "photo"];
const bgVariant = BG_VARIANTS.find(v => new URLSearchParams(location.search).get("bg") === v) || "solid";
document.body.classList.add(`bg-${bgVariant}`);

const backdropLayers = [...document.querySelectorAll(".backdrop__layer")];
let backdropFront = 0;

function lineArtOf(src){
  return src.replace(/^reference\//, "reference/lineart/").replace(/\.[a-z0-9]+$/i, ".webp");
}

function setBackdrop(i){
  if (bgVariant === "solid" || !backdropLayers.length) return;
  const src = bgVariant === "photo" ? data[i].img : lineArtOf(data[i].img);
  const next = backdropLayers[1 - backdropFront];
  next.style.backgroundImage = `url("${src}")`;
  next.classList.add("is-on");
  backdropLayers[backdropFront].classList.remove("is-on");
  backdropFront = 1 - backdropFront;
}

/* ---------- rendering ---------- */

function updateUI(i){
  const d = data[i];
  titleTop.textContent = d.title;
  titleBottom.textContent = d.hook;
  titleTags.textContent = d.tags;
  meta.textContent = i === 0 ? "" : `${String(i).padStart(2, "0")} / ${String(N - 1).padStart(2, "0")}`;

  restartAnim(titleTop, "title-in-top");
  restartAnim(titleBottom, "title-in-bottom");
  restartAnim(titleTags, "title-in-bottom");

  areaButtons.forEach(b => b.classList.toggle("is-on", b.dataset.area === d.area));

  document.documentElement.style.setProperty("--bg", d.bg);
  setBackdrop(i);
}

let lastLayoutKey = "";

function applyLayout(pValue, force = false){
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const key = `${pValue}|${vw}|${vh}`;
  if (!force && key === lastLayoutKey) return;
  lastLayoutKey = key;

  const L = getLayout();
  const dx = vw * L.dx;
  const dy = vh * L.dy;
  const pw = mod(pValue, N);

  stamps.forEach((el, idx) => {
    const d = shortestDelta(idx, pw);
    const dist = Math.abs(d);
    const s = el.style;

    if (dist > 1.05) {
      s.transform = "translate(0px, 0px) translate(-50%, -50%) scale(0.6)";
      s.opacity = 0;
      s.pointerEvents = "none";
      s.zIndex = 0;
      s.filter = "blur(0px)";
      el.classList.remove("is-focus");
      return;
    }

    const focus = dist < 0.28;
    const scale = focus ? L.focusScale : L.scale;
    const rotate = focus ? 0 : d * L.rotate;

    s.transform =
      `translate(${d * dx}px, ${d * dy}px) translate(-50%, -50%) scale(${scale}) rotate(${rotate}deg)`;
    s.opacity = focus ? 1 : L.opacity;
    s.pointerEvents = "auto";
    s.zIndex = focus ? 30 : 10;
    s.filter = `blur(${focus ? 0 : L.blur}px)`;
    el.classList.toggle("is-focus", focus);
  });
}

/* ---------- keep titles close to the focused card ---------- */

/* Writes the focused card's top/bottom edge (px) to CSS vars used by gallery.css. */
function placeTitles(){
  const L = getLayout();
  // keep the focused card short enough that title, hook, tags and counter all fit on wide-but-short windows
  const reserve = L === LAYOUTS.large ? 560 : L === LAYOUTS.medium ? 430 : 330;
  const root0 = document.documentElement.style;
  root0.setProperty("--card-max-w", `${Math.max(200, Math.round((window.innerHeight - reserve) * 0.75 / L.focusScale))}px`);
  const card = stamps[0];
  if (!card) return;
  const h = card.offsetHeight * L.focusScale;
  const cy = world.getBoundingClientRect().top;
  const root = document.documentElement.style;
  root.setProperty("--card-top", `${Math.round(cy - h / 2)}px`);
  root.setProperty("--card-bottom", `${Math.round(cy + h / 2)}px`);
}

/* ---------- state ---------- */

let isTransitioning = false;
let pos = 0;
let posRender = 0;
let lastInputAt = 0;
let lastShownIndex = -1;

function jumpTo(idx){
  pos = idx;
  posRender = idx;
  lastInputAt = performance.now();
}

function showIndex(idx){
  lastShownIndex = mod(idx, N);
  updateUI(lastShownIndex);
}

/* ---------- input: wheel ---------- */

window.addEventListener("wheel", (e) => {
  if (isTransitioning) return;
  e.preventDefault();
  pos += e.deltaY * INPUT_SENS;
  lastInputAt = performance.now();
}, { passive: false });

/* ---------- input: touch ---------- */

let touchActive = false;
let touchStartX = 0;
let touchStartY = 0;
let touchLastX = 0;
let touchLastY = 0;
let touchMoved = false;
let touchVel = 0;      // positions per ms, smoothed, while the finger moves
let touchLastT = 0;
let flingVel = 0;      // keeps moving after the finger lifts

function canSwipeGallery(){
  return (
    window.innerWidth <= 900 ||
    window.matchMedia?.("(pointer: coarse)").matches ||
    navigator.maxTouchPoints > 0 ||
    "ontouchstart" in window
  );
}

function onTouchStart(e){
  if (isTransitioning || !canSwipeGallery()) return;
  if (!e.touches || e.touches.length !== 1) return;

  const t = e.touches[0];
  touchActive = true;
  touchMoved = false;
  touchStartX = touchLastX = t.clientX;
  touchStartY = touchLastY = t.clientY;
  touchLastT = performance.now();
  touchVel = 0;
  flingVel = 0;
}

function onTouchMove(e){
  if (!touchActive || isTransitioning || !canSwipeGallery()) return;
  if (!e.touches || e.touches.length !== 1) return;

  const t = e.touches[0];
  const totalDx = t.clientX - touchStartX;
  const totalDy = t.clientY - touchStartY;

  if (Math.abs(totalDx) > TAP_MOVE_TOL || Math.abs(totalDy) > TAP_MOVE_TOL) {
    touchMoved = true;
  }

  e.preventDefault();

  // like pushing a physical strip: drag left (or up) and the next project comes in from the right
  const d = Math.abs(totalDx) >= Math.abs(totalDy)
    ? -(t.clientX - touchLastX) * TOUCH_SENS_X
    : -(t.clientY - touchLastY) * TOUCH_SENS_Y;
  pos += d;
  posRender = pos;   // follow the finger exactly

  const now = performance.now();
  const dt = Math.max(1, now - touchLastT);
  touchVel = touchVel * 0.6 + (d / dt) * 0.4;
  touchLastT = now;

  touchLastX = t.clientX;
  touchLastY = t.clientY;
  lastInputAt = performance.now();
}

function onTouchEnd(){
  if (touchActive && touchMoved && performance.now() - touchLastT < 80) flingVel = touchVel;
  touchActive = false;
}

window.addEventListener("touchstart", onTouchStart, { passive: true });
window.addEventListener("touchmove", onTouchMove, { passive: false });
window.addEventListener("touchend", onTouchEnd, { passive: true });
window.addEventListener("touchcancel", onTouchEnd, { passive: true });

/* ---------- image fly transition ---------- */

function fullscreenBox(){
  return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight, radius: 0 };
}

function setTransitionBox(box, opacity = 1){
  const s = transitionImg.style;
  s.left = `${box.left}px`;
  s.top = `${box.top}px`;
  s.width = `${box.width}px`;
  s.height = `${box.height}px`;
  s.borderRadius = `${box.radius}px`;
  s.opacity = `${opacity}`;
}

/* Shows the overlay image at `from` with no animation. */
function coverWith(imgSrc, from, objPos = "50% 50%"){
  isTransitioning = true;
  transition.classList.add("is-on");
  transitionImg.src = imgSrc;
  transitionImg.style.objectPosition = objPos;
  transitionImg.style.transition = "none";
  setTransitionBox(from);
}

/* Animates the overlay image from `from` to `to`, then calls done. */
function flyImage(imgSrc, from, to, dur, done, posFrom = "50% 50%", posTo = "50% 50%"){
  coverWith(imgSrc, from, posFrom);

  requestAnimationFrame(() => {
    transitionImg.style.transition = ["left", "top", "width", "height", "border-radius", "object-position"]
      .map(p => `${p} ${dur}ms ${EASE}`)
      .concat(`opacity ${dur}ms ease`)
      .join(", ");
    setTransitionBox(to);
    transitionImg.style.objectPosition = posTo;

    setTimeout(() => done?.(), dur + 40);
  });
}

function endTransition(){
  transition.classList.remove("is-on");
  transitionImg.style.transition = "none";
  isTransitioning = false;
}

function getStampBox(idx){
  const el = stamps[idx];
  if (!el) return null;
  const r = (el.querySelector(".stamp__inner") || el).getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, radius: CARD_RADIUS };
}

/* ---------- open a work ---------- */

function onStampClick(e){
  if (isTransitioning || touchMoved) return;

  const stamp = e.currentTarget;
  const workUrl = stamp.dataset.work;
  if (!workUrl) return;

  const idx = Number(stamp.dataset.idx || "0");
  const img = stamp.querySelector("img");
  if (!img) return;

  jumpTo(idx);
  applyLayout(posRender);
  showIndex(idx);

  const from = getStampBox(idx);
  const imgSrc = img.currentSrc || img.src;

  sessionStorage.setItem("TRANSITION_TO", JSON.stringify({ idx, imgSrc }));
  sessionStorage.removeItem("WORK_FROM");

  flyImage(imgSrc, from, fullscreenBox(), OPEN_MS, () => {
    window.location.href = workUrl;
  }, data[idx].pos, "50% 50%");
}
stamps.forEach(st => st.addEventListener("click", onStampClick));

/* ---------- arriving from another page ---------- */

/*
  TRANSITION_HOME: coming from index.html. The full-screen image is shown at once.
  TRANSITION_BACK: coming back from a work page.
  Both then shrink the full-screen image into the card.
*/
function tryPlayEntry(key, coverImmediately){
  const payload = takeSession(key);
  if (!payload || !payload.imgSrc) return false;

  const idx = Number(payload.idx || 0);
  const imgSrc = payload.imgSrc;

  jumpTo(idx);
  showIndex(idx);
  applyLayout(posRender);

  if (coverImmediately) coverWith(imgSrc, fullscreenBox());

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const to = getStampBox(idx);
      if (!to) {
        endTransition();
        return;
      }
      flyImage(imgSrc, fullscreenBox(), to, CLOSE_MS, endTransition, "50% 50%", data[idx].pos);
    });
  });

  return true;
}

/* GRID_TO_GALLERY: coming from grid mode. The project that was in focus there flies from
   its place in the grid to its card here. */
function tryPlayFromGrid(){
  const p = takeSession("GRID_TO_GALLERY");
  if (!p || !p.imgSrc || !p.rect) return false;
  const idx = Number(p.idx || 0);
  jumpTo(idx);
  showIndex(idx);
  applyLayout(posRender);
  coverWith(p.imgSrc, { ...p.rect, radius: CARD_RADIUS });
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const to = getStampBox(idx);
      if (!to) { endTransition(); return; }
      // its own card stays hidden until the flying copy lands on it
      const card = stamps[idx];
      card.style.visibility = "hidden";
      flyImage(p.imgSrc, { ...p.rect, radius: CARD_RADIUS }, to, OPEN_MS, () => {
        card.style.visibility = "";
        endTransition();
      }, "50% 50%", data[idx].pos);
    });
  });
  return true;
}

/* to grid mode: the card in front flies to its place in the grid */
document.querySelector('.modes__btn[href="grid.html"]')?.addEventListener("click", e => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  e.preventDefault();
  const idx = mod(Math.round(pos), N);
  const box = getStampBox(idx);
  if (box) {
    sessionStorage.setItem("GALLERY_TO_GRID", JSON.stringify({
      idx, imgSrc: data[idx].img, pos: data[idx].pos,
      rect: { left: box.left, top: box.top, width: box.width, height: box.height },
    }));
  }
  window.location.href = "grid.html";
});

/* ---------- main loop ---------- */

let lastTick = performance.now();

function tick(){
  const now = performance.now();
  const dt = Math.min(50, now - lastTick);
  lastTick = now;

  if (flingVel && !isTransitioning) {
    pos += flingVel * dt;
    flingVel *= Math.pow(FLING_FRICTION, dt / 16);
    lastInputAt = now;
    if (Math.abs(flingVel) < FLING_STOP) flingVel = 0;
  }

  const idle = (now - lastInputAt) > IDLE_SNAP_MS;

  if (!isTransitioning) {
    if (idle) pos = lerp(pos, Math.round(pos), SNAP_LERP);
    posRender = lerp(posRender, pos, MOVE_LERP);
  }

  applyLayout(posRender);

  const idx = mod(Math.round(pos), N);
  if (idx !== lastShownIndex) showIndex(idx);

  requestAnimationFrame(tick);
}

requestAnimationFrame(() => {
  jumpTo(0);
  showIndex(0);
  applyLayout(posRender);

  if (!tryPlayFromGrid() && !tryPlayEntry("TRANSITION_HOME", true)) {
    tryPlayEntry("TRANSITION_BACK", false);
  }

  requestAnimationFrame(tick);
});

placeTitles();

window.addEventListener("resize", () => {
  placeTitles();
  applyLayout(posRender, true);
});
