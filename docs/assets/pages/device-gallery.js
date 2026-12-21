(() => {
  const viewer = document.querySelector("[data-gallery-viewer]");
  if (typeof viewer?.showModal !== "function") return;

  const shots = [...document.querySelectorAll("[data-gallery-shot]")];
  const preview = viewer.querySelector("[data-gallery-image]");
  const caption = viewer.querySelector("[data-gallery-caption]");
  const position = viewer.querySelector("[data-gallery-position]");
  const original = viewer.querySelector("[data-gallery-original]");
  const close = viewer.querySelector("[data-gallery-close]");
  let active = 0;
  let opener;

  function showShot(index) {
    active = (index + shots.length) % shots.length;
    const shot = shots[active];
    const image = shot.querySelector("img");
    preview.src = image.src;
    preview.alt = image.alt;
    original.href = image.src;
    caption.textContent = shot.dataset.galleryShot;
    position.textContent = `${active + 1} / ${shots.length}`;
  }

  shots.forEach((shot, index) => {
    shot.setAttribute("aria-haspopup", "dialog");
    shot.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = shot;
      showShot(index);
      viewer.showModal();
    });
  });

  viewer.querySelector("[data-gallery-previous]").addEventListener("click", () => showShot(active - 1));
  viewer.querySelector("[data-gallery-next]").addEventListener("click", () => showShot(active + 1));
  close.addEventListener("click", () => viewer.close());
  viewer.addEventListener("close", () => opener?.focus({ preventScroll: true }));
  viewer.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    showShot(active + (event.key === "ArrowLeft" ? -1 : 1));
  });
})();
