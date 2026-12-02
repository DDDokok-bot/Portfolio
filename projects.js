/*
  Gallery content for home.html.
  Each entry becomes one card in the diagonal gallery, in this order.

  top    – large title shown at the top of the screen
  bottom – subtitle shown at the bottom of the screen
  meta   – small caption at the very bottom
  bg     – page background color while this card is in focus
  img    – card image (also used for the full-screen transition)
  work   – page opened when the card is clicked

  To add a project: create its work-N.html page, then add an entry here.
*/
const PROJECTS = [
  {
    top: " ",
    bottom: "HOME PAGE",
    meta: "0 - Home",
    bg: "#4ba372",
    img: "reference/main.webp",
    work: "index.html"
  },
  {
    top: "The Captain's Table",
    bottom: "EMG Wristband - Gesture Training - Unreal Engine",
    meta: "1 - Wearable & EMG Input",
    bg: "#3f5560",
    img: "reference/captain-cover.webp",
    work: "work-12.html"
  },
  {
    top: "Adaptive Focus Window",
    bottom: "Passthrough VR · Attention Guidance · Unity",
    meta: "2 - Spatial & XR",
    bg: "#7f9f92",
    img: "reference/AR4.webp",
    work: "work-11.html"
  },
  {
    top: "Personal Sound Map",
    bottom: "Spatial Navigation - Unity - Gaussian Splatting",
    meta: "3 - Spatial & XR",
    bg: "#d6b187",
    img: "reference/map.webp",
    work: "work-8.html"
  },
  {
    top: "Mechanical Flower",
    bottom: "Light-Responsive - Arduino + Python - 3D Printing",
    meta: "4 - Physical Computing",
    bg: "#706e75",
    img: "reference/flower.webp",
    work: "work-4.html"
  },
  {
    top: "Duck Puzzle Adventure",
    bottom: "Puzzle Logic - Unity - Level Design",
    meta: "5 - Interactive Systems",
    bg: "#8fa66d",
    img: "reference/duck.webp",
    work: "work-10.html"
  },
  {
    top: "Split-Screen Racing",
    bottom: "Gaming Logic - Unity - Level Design",
    meta: "6 - Interactive Systems",
    bg: "#eea771",
    img: "reference/Car.webp",
    work: "work-9.html"
  },
  {
    top: "Arcade Air Battle",
    bottom: "State-Based Gameplay - p5.js - Boss Phase Logic",
    meta: "7 - Interactive Systems",
    bg: "#6394d4",
    img: "reference/air.png",
    work: "work-3.html"
  },
  {
    top: "Interactive Fish Pond",
    bottom: "Behavior Simulation - p5.js - Responsive Interaction",
    meta: "8 - Interactive Systems",
    bg: "#62b5ce",
    img: "reference/fish.png",
    work: "work-1.html"
  },
  {
    top: "Interactive Sky",
    bottom: "Time Shift - p5.js - Responsive Interaction",
    meta: "9 - Interactive Systems",
    bg: "#e0a969",
    img: "reference/Edge of Light.png",
    work: "work-2.html"
  },
  {
    top: "Fridge Voice Assistant",
    bottom: "Voice Interaction - ProtoPie - UI Design",
    meta: "10 - UI/UX Design",
    bg: "#7dad71",
    img: "reference/voice1.webp",
    work: "work-7.html"
  },
  {
    top: "TIMORA",
    bottom: "Academic Planning App - Figma - UI Design",
    meta: "11 - UI/UX Design",
    bg: "#fad9b9",
    img: "reference/Timora-00.webp",
    work: "work-6.html"
  },
  {
    top: "Forkcast",
    bottom: "Dish-Focused Discovery - HTML - CSS - JavaScript",
    meta: "12 - UI/UX Design",
    bg: "#b8736a",
    img: "reference/Kitchen1.webp",
    work: "work-5.html"
  }
];
