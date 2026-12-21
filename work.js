const detail = document.getElementById("detail");
const detailBg = document.getElementById("detailBg");
const detailHero = document.getElementById("detailHero");
const btnBack = document.getElementById("btnBack");

let idx = 0;
let imgSrc = "";
let ticking = false;
let isLeaving = false;

try {
  const raw = sessionStorage.getItem("TRANSITION_TO");
  if (raw) {
    const p = JSON.parse(raw);
    idx = Number(p.idx || 0);
    imgSrc = p.imgSrc || "";
  }
} catch {}

if (imgSrc) {
  detailBg.src = imgSrc;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function updateDetailScrollState() {
  const scrollTop = window.scrollY || window.pageYOffset || 0;
  const heroHeight = detailHero ? detailHero.offsetHeight : window.innerHeight;
  const progress = clamp(scrollTop / (heroHeight * 0.95), 0, 1);
  detail.style.setProperty("--detail-progress", progress.toFixed(4));
}

function requestScrollUpdate() {
  if (ticking) return;

  ticking = true;
  requestAnimationFrame(() => {
    updateDetailScrollState();
    ticking = false;
  });
}

/* how far the write-up slides over the pinned hero text: up to just under the description,
   so the tags and the scroll cue end up fully covered */
const heroInner = detailHero.querySelector(".detail__heroInner");
const heroLead = detailHero.querySelector(".detail__lead");
const LEAD_GAP = 14;   // px left between the description and the write-up

function measureHero() {
  const inner = heroInner.getBoundingClientRect();
  const lead = heroLead.getBoundingClientRect();
  detail.style.setProperty("--hero-cover", `${Math.max(0, Math.round(inner.bottom - lead.bottom - LEAD_GAP))}px`);
  // text taller than the screen: let it scroll to its end before it pins
  const spare = document.documentElement.clientHeight - heroInner.offsetHeight;
  detail.style.setProperty("--hero-top", `${Math.min(0, spare)}px`);
}

measureHero();
new ResizeObserver(measureHero).observe(heroInner);
document.fonts?.ready.then(measureHero);

window.addEventListener("scroll", requestScrollUpdate, { passive: true });
window.addEventListener("resize", () => { measureHero(); requestScrollUpdate(); });

updateDetailScrollState();

btnBack.addEventListener("click", () => {
  if (isLeaving) return;
  isLeaving = true;

  detail.classList.add("is-exit");

  const realSrc = detailBg.currentSrc || detailBg.src;

  sessionStorage.setItem("TRANSITION_BACK", JSON.stringify({
    idx,
    imgSrc: realSrc
  }));

  // came from grid mode: go back there, at the same scroll position
  const backTo = sessionStorage.getItem("WORK_FROM") === "grid" ? "grid.html" : "home.html";

  setTimeout(() => {
    window.location.href = backTo;
  }, 220);
});
