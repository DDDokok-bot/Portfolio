/*
  Gallery content for home.html.
  Each entry becomes one card in the diagonal gallery, in this order.

  title – project name, shown large at the top of the screen
  hook  – one plain sentence: what the project is / what problem it solves
  tags  – direction and tools, shown small under the hook
  area  – research direction; used by the filter buttons in the top bar
  bg    – page background color while this card is in focus
  img   – card image (also used for the full-screen transition)
  work  – page opened when the card is clicked
  grid  – optional image for grid mode (grid.html), e.g. a portrait shot
          for a different shape in the feed; falls back to img
  gridBg – optional page colour for grid mode. It is mixed lightly into the paper there, so
          dark or similar bg colours end up looking alike; falls back to bg

  To add a project: create its work-N.html page, then add an entry here.
*/
const AREAS = [
  "Wearable & EMG",
  "Spatial & XR",
  "Physical Computing",
  "UI/UX",
  "Game Design",
  "Creative Coding"
];

const PROJECTS = [
  {
    title: "",
    hook: "Interaction design portfolio",
    tags: "Scroll or swipe to browse · Click a card to open",
    area: "",
    bg: "#3dbd7d",
    img: "reference/main.webp",
    work: "index.html"
  },
  {
    title: "The Captain's Table",
    hook: "Imagining single‑pilot flight in 2040, and what muscle‑signal (EMG) input could let one person control there.",
    tags: "Wearable & EMG · Gesture training · Unreal Engine",
    area: "Wearable & EMG",
    bg: "#3f5560",
    gridBg: "#3f62c9",
    img: "reference/captain-cover.webp",
    work: "work-12.html"
  },
  {
    title: "Adaptive Focus Window",
    hook: "Mixed reality as an attention aid: reshaping what people with ADHD see, so a busy room stops competing.",
    tags: "Spatial & XR · Passthrough · Hand tracking · Unity",
    area: "Spatial & XR",
    bg: "#26242a",
    gridBg: "#9150b8",
    img: "reference/AR4.webp",
    pos: "54% 50%",
    work: "work-11.html"
  },
  {
    title: "Personal Sound Map",
    hook: "Rebuilding how we know a place: a space you understand through sound instead of sight.",
    tags: "Spatial & XR · Spatial audio · Gaussian Splatting · Unity",
    area: "Spatial & XR",
    bg: "#d6b187",
    gridBg: "#d8b035",
    img: "reference/map.webp",
    work: "work-8.html"
  },
  {
    title: "Mechanical Flower",
    hook: "Machines that respond like living things, to the person in front of them and to their surroundings.",
    tags: "Physical Computing · ESP32 · Computer vision · 3D printing",
    area: "Physical Computing",
    bg: "#706e75",
    img: "reference/flower.webp",
    work: "work-4.html"
  },
  {
    title: "Fridge Voice Assistant",
    hook: "When does voice beat touch? A kitchen assistant for moments when your hands and eyes are busy.",
    tags: "UI/UX · Voice interaction · ProtoPie",
    area: "UI/UX",
    bg: "#7ccf9e",
    img: "reference/voice1.webp",
    work: "work-7.html"
  },
  {
    title: "Built",
    hook: "Putting furniture together alone: 3D and AR guidance that checks the part in your hand against the step.",
    tags: "UI/UX · Mobile app · 3D & AR · Figma",
    area: "UI/UX",
    bg: "#3e4f6b",
    img: "reference/built-cover.webp",
    work: "work-14.html"
  },
  {
    title: "TIMORA",
    hook: "Making effort visible: a planner that connects study time to academic progress.",
    tags: "UI/UX · Mobile app · Figma",
    area: "UI/UX",
    bg: "#fad9b9",
    img: "reference/Timora-00.webp",
    work: "work-6.html"
  },
  {
    title: "Forkcast",
    hook: "Rethinking food discovery around the dish, not the restaurant.",
    tags: "UI/UX · Web · HTML / CSS / JavaScript",
    area: "UI/UX",
    bg: "#b8736a",
    gridBg: "#c2524c",
    img: "reference/forkcast-hero.webp",
    grid: "reference/Kitchen.webp",
    work: "work-5.html"
  },
  {
    title: "WindowBreeze",
    hook: "Interacting with a 2D image as if it were a space: a painting whose wind-blown curtains you can pull aside.",
    tags: "Game Design · 2D × 3D interaction · Cloth simulation · Unity",
    area: "Game Design",
    bg: "#4e7193",
    gridBg: "#4f9fe3",
    img: "reference/windowbreeze-cover.webp",
    work: "work-15.html"
  },
  {
    title: "Duck Puzzle Adventure",
    hook: "Learning game development: triggers and condition‑based input that carry a player from one level to the next.",
    tags: "Game Design · Level design · Unity",
    area: "Game Design",
    bg: "#8fa66d",
    img: "reference/duck.webp",
    work: "work-10.html"
  },
  {
    title: "Split-Screen Racing",
    hook: "Learning game development: level continuity and competition, as two parallel tracks merge into one race.",
    tags: "Game Design · Level design · Unity",
    area: "Game Design",
    bg: "#eea771",
    gridBg: "#f08038",
    img: "reference/Car.webp",
    work: "work-9.html"
  },
  {
    title: "Creative Coding",
    hook: "Learning to think like a developer: structuring code logic so a small sketch does more, more cleanly.",
    tags: "Creative Coding · p5.js",
    area: "Creative Coding",
    bg: "#6394d4",
    gridBg: "#2fb4c0",
    img: "reference/air.png",
    work: "work-13.html"
  }
];
