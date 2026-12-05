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
    bg: "#4ba372",
    img: "reference/main.webp",
    work: "index.html"
  },
  {
    title: "The Captain's Table",
    hook: "I opened up a closed EMG wristband to test one rule for tiny‑gesture control: pointing is free, anything final is protected.",
    tags: "Wearable & EMG · Gesture training · Unreal Engine",
    area: "Wearable & EMG",
    bg: "#3f5560",
    img: "reference/captain-cover.webp",
    work: "work-12.html"
  },
  {
    title: "Adaptive Focus Window",
    hook: "Instead of asking people with ADHD to ignore a busy room, the headset fades it, and they choose what stays sharp.",
    tags: "Spatial & XR · Passthrough · Hand tracking · Unity",
    area: "Spatial & XR",
    bg: "#7f9f92",
    img: "reference/AR4.webp",
    work: "work-11.html"
  },
  {
    title: "Personal Sound Map",
    hook: "Setting sight aside: a map of my own places where you only see as far as you can hear.",
    tags: "Spatial & XR · Spatial audio · Gaussian Splatting · Unity",
    area: "Spatial & XR",
    bg: "#d6b187",
    img: "reference/map.webp",
    work: "work-8.html"
  },
  {
    title: "Mechanical Flower",
    hook: "Can a machine respond like a plant? A flower that follows your finger, until the light in the room takes over.",
    tags: "Physical Computing · ESP32 · Computer vision · 3D printing",
    area: "Physical Computing",
    bg: "#706e75",
    img: "reference/flower.webp",
    work: "work-4.html"
  },
  {
    title: "Fridge Voice Assistant",
    hook: "When is talking to a machine easier than tapping a screen? In a kitchen, where your hands and eyes are already busy.",
    tags: "UI/UX · Voice interaction · ProtoPie",
    area: "UI/UX",
    bg: "#7dad71",
    img: "reference/voice1.webp",
    work: "work-7.html"
  },
  {
    title: "TIMORA",
    hook: "A study planner that shows how your hours turn into grades, not just another to-do list.",
    tags: "UI/UX · Mobile app · Figma",
    area: "UI/UX",
    bg: "#fad9b9",
    img: "reference/Timora-00.webp",
    work: "work-6.html"
  },
  {
    title: "Forkcast",
    hook: "When you are hungry you look for a dish, not a restaurant, so discovery starts from the dish.",
    tags: "UI/UX · Web · HTML / CSS / JavaScript",
    area: "UI/UX",
    bg: "#b8736a",
    img: "reference/Kitchen1.webp",
    work: "work-5.html"
  },
  {
    title: "Duck Puzzle Adventure",
    hook: "A puzzle game with no instructions: the world only reacts when you get it right, so you learn the rules by trying.",
    tags: "Game Design · Level design · Unity",
    area: "Game Design",
    bg: "#8fa66d",
    img: "reference/duck.webp",
    work: "work-10.html"
  },
  {
    title: "Split-Screen Racing",
    hook: "Two players race apart in parallel lanes, then the tracks merge for a head‑to‑head finish.",
    tags: "Game Design · Level design · Unity",
    area: "Game Design",
    bg: "#eea771",
    img: "reference/Car.webp",
    work: "work-9.html"
  },
  {
    title: "Creative Coding",
    hook: "Three p5.js sketches where one click, drag or hover changes how the whole system behaves.",
    tags: "Creative Coding · p5.js",
    area: "Creative Coding",
    bg: "#6394d4",
    img: "reference/air.png",
    work: "work-13.html"
  }
];
