const home = document.getElementById("home");
const btnWorks = document.getElementById("btnWorks");
const homeBg = document.getElementById("homeBg");


btnWorks.addEventListener("click", () => {
  home.classList.add("is-exit");

  const imgSrc = homeBg.currentSrc || homeBg.src;

  sessionStorage.setItem("HOME_TO_GRID", JSON.stringify({ imgSrc }));

  setTimeout(() => {
    window.location.href = "grid.html";   // grid mode first; the gallery is one tap away
  }, 220);
});
