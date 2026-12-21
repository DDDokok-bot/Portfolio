/*
  Grid mode background: a sparse dot matrix, like a touch / pressure sensor.
  Dots near the cursor (or finger) swell and darken, then settle back.
*/
(() => {
  const canvas = document.getElementById("dots");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const light = canvas.dataset.ink === "light";   // light dots on a coloured page
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const GAP = 22;         // px between dots
  const BASE = 1.05;      // resting radius
  const PEAK = 3.4;       // radius right under the pointer
  const REACH = 150;      // px of influence around the pointer

  // opacity at rest, and how much the pointer adds
  const dim = canvas.dataset.ink === "dim";       // light dots on black, kept well below white text
  const [REST, LIFT] = dim ? [0.13, 0.2] : light ? [0.2, 0.45] : [0.16, 0.34];
  const RGB = light || dim ? "255,255,255" : "20,20,20";

  let w = 0, h = 0, dpr = 1;
  let px = -9999, py = -9999;      // pointer, eased
  let tx = -9999, ty = -9999;      // pointer target
  let strength = 0, target = 0;    // 0..1, fades in when the pointer moves, out when idle
  let idleTimer = 0, running = false;

  function resize(){
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function draw(){
    ctx.clearRect(0, 0, w, h);
    const ox = (w % GAP) / 2, oy = (h % GAP) / 2;
    for (let y = oy; y < h; y += GAP) {
      for (let x = ox; x < w; x += GAP) {
        let k = 0;
        if (strength > 0.001) {
          const d = Math.hypot(x - px, y - py);
          if (d < REACH) { const t = 1 - d / REACH; k = t * t * strength; }
        }
        ctx.fillStyle = `rgba(${RGB},${REST + LIFT * k})`;
        ctx.beginPath();
        ctx.arc(x, y, BASE + (PEAK - BASE) * k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function tick(){
    px += (tx - px) * 0.2;
    py += (ty - py) * 0.2;
    strength += (target - strength) * 0.12;
    draw();
    if (Math.abs(target - strength) > 0.002 || Math.hypot(tx - px, ty - py) > 0.5) {
      requestAnimationFrame(tick);
    } else {
      running = false;
    }
  }

  function poke(x, y){
    if (reduce) return;
    if (px < -999) { px = x; py = y; }
    tx = x; ty = y; target = 1;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { target = 0; start(); }, 900);
    start();
  }

  function start(){ if (!running) { running = true; requestAnimationFrame(tick); } }

  window.addEventListener("pointermove", e => { if (e.pointerType !== "touch") poke(e.clientX, e.clientY); }, { passive: true });
  // phones: react to the touch only, not every scroll frame (keeps scrolling smooth)
  window.addEventListener("touchstart", e => { const t = e.touches[0]; if (t) poke(t.clientX, t.clientY); }, { passive: true });
  window.addEventListener("resize", resize);
  resize();

  // data-clip: only show the dots over that element (e.g. below the photo on a work page)
  const clipTo = canvas.dataset.clip && document.querySelector(canvas.dataset.clip);
  if (clipTo) {
    const clip = () => {
      const top = Math.max(0, Math.min(h, clipTo.getBoundingClientRect().top));
      canvas.style.clipPath = `inset(${top}px 0 0 0)`;
    };
    window.addEventListener("scroll", clip, { passive: true });
    window.addEventListener("resize", clip);
    clip();
  }
})();
