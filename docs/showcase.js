(() => {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, limit) => Math.min(Math.max(0, value), limit);
  const story = document.querySelector("[data-hero-story]");
  if (!story) return;
  const stage = story.querySelector("[data-hero-stage]");
  const deck = story.querySelector(".hero-deck");
  const track = story.querySelector(".hero-track");
  const slides = [...story.querySelectorAll(".hero-slide")];
  const controls = story.querySelector(".hero-controls");
  const previous = controls?.querySelector("[data-hero-previous]");
  const next = controls?.querySelector("[data-hero-next]");
  const position = controls?.querySelector("[data-hero-position]");
  const header = document.querySelector(".site-header");
  const desktopGallery = window.matchMedia("(min-width: 54rem) and (min-aspect-ratio: 6/5) and (min-height: 31rem)");
  const last = slides.length - 1;
  let travel = 0;
  let deckWidth = 0;
  let frame = 0;
  let active = -1;

  function loadSlide(index) {
    const image = slides[index].querySelector("img");
    if (image.loading === "lazy") {
      image.fetchPriority = "auto";
      image.loading = "eager";
    }
  }

  function draw() {
    frame = 0;
    if (!story.clientWidth) return;
    const pinned = story.hasAttribute("data-scroll-story");
    const progress = pinned
      ? clamp((header.getBoundingClientRect().bottom - story.getBoundingClientRect().top) / travel, 1) * last
      : clamp(deck.scrollLeft / (deck.clientWidth || 1), last);
    track.style.setProperty("--hero-shift", `${pinned ? -progress * 100 : 0}%`);
    loadSlide(Math.floor(progress));
    if (!Number.isInteger(progress)) loadSlide(Math.ceil(progress));

    for (const [index, slide] of slides.entries()) {
      const offset = index - progress;
      // The next screenshot enters from above and moves down as it grows.
      slide.style.setProperty("--slide-y", `${pinned ? Math.min(1, Math.max(-1, -offset)) * 5 : 0}%`);
      slide.style.setProperty("--slide-scale", pinned ? 1 - clamp(Math.abs(offset), 1) * 0.06 : 1);
    }

    const closest = Math.round(progress);
    if (closest === active) return;
    active = closest;
    slides.forEach((slide, index) => slide.setAttribute("aria-hidden", String(index !== active)));
    if (controls) {
      previous.disabled = active === 0;
      next.disabled = active === last;
      position.textContent = `${active + 1} / ${slides.length}`;
    }
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function measure() {
    const top = header.offsetHeight;
    document.documentElement.style.setProperty("--header-h", `${top}px`);
    if (!story.clientWidth) return;
    const room = window.innerHeight - top;
    const pinned = desktopGallery.matches && !motion.matches && room >= 440;
    if (controls) controls.hidden = pinned;
    story.style.setProperty("--hero-pin-top", `${top}px`);
    const travelPerSlide = Math.max(290, Math.min(590, room * .7));
    travel = Math.round(travelPerSlide * Math.max(1, last));
    story.style.setProperty("--hero-scroll-distance", `${travel}px`);
    const width = deck.clientWidth;
    if (story.hasAttribute("data-scroll-story") !== pinned) {
      story.toggleAttribute("data-scroll-story", pinned);
      deck.scrollTo({ left: pinned ? 0 : width * Math.max(0, active), behavior: "instant" });
    } else if (!pinned && width !== deckWidth) {
      deck.scrollTo({ left: width * Math.max(0, active), behavior: "instant" });
    }
    deckWidth = width;
    requestDraw();
  }

  function goToSlide(target) {
    const index = clamp(target, last);
    loadSlide(index);
    const behavior = motion.matches ? "instant" : "smooth";
    if (story.hasAttribute("data-scroll-story")) {
      const start = scrollY + story.getBoundingClientRect().top - header.offsetHeight;
      window.scrollTo({ top: start + (travel * index) / Math.max(1, last), behavior });
    } else {
      deck.scrollTo({ left: deck.clientWidth * index, behavior });
    }
  }

  deck.addEventListener("keydown", (event) => {
    const targets = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: last };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    goToSlide(targets[event.key]);
  });
  previous?.addEventListener("click", () => goToSlide(active - 1));
  next?.addEventListener("click", () => goToSlide(active + 1));

  const size = new ResizeObserver(measure);
  size.observe(stage);
  size.observe(header);
  window.addEventListener("scroll", requestDraw, { passive: true });
  window.addEventListener("resize", measure, { passive: true });
  deck.addEventListener("scroll", requestDraw, { passive: true });
  desktopGallery.addEventListener("change", measure);
  motion.addEventListener("change", measure);
  measure();
})();
