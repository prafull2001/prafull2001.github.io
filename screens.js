// Every thumbnail also works as a standalone link without JavaScript.
const viewer = document.querySelector(".screen-viewer");
const shots = Array.from(document.querySelectorAll(".spool-gallery a"));
if (viewer?.showModal && shots.length) {
  let current = 0;
  const enlarged = viewer.querySelector(".enlarged");
  const [previous, next] = viewer.querySelectorAll(".image-nav button");
  function show(index) {
    current = (index + shots.length) % shots.length;
    const image = shots[current].querySelector("img").cloneNode();
    enlarged.replaceChildren(image);
    viewer.querySelector(".image-count").textContent = current + 1 + " / " + shots.length;
  }
  shots.forEach((link, index) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      show(index);
      viewer.showModal();
    });
  });
  previous.addEventListener("click", () => show(current - 1));
  next.addEventListener("click", () => show(current + 1));
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") show(current + 1);
    if (event.key === "ArrowLeft") show(current - 1);
  });
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
}
