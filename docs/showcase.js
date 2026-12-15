(() => {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, limit) => Math.min(Math.max(0, value), limit);
  const galleries = {
    keyboard: [
      ["device", "Устройство"], ["lighting", "Подсветка"], ["music", "Музыкальные эффекты"],
      ["fn", "Клавиши Fn"],
      ["remap", "Переназначение клавиш"], ["macros", "Макросы"], ["display", "Экран"],
      ["game", "Игра"], ["firmware", "Прошивка"], ["shop", "Магазин"],
    ],
    mouse: [
      ["device", "Устройство и прошивка"], ["bindings", "Назначения и макросы"], ["sensitivity", "Чувствительность"],
      ["lighting", "Подсветка"], ["music", "Музыкальные эффекты"],
      ["profiles", "Профили"],
    ],
    headset: [
      ["device", "Устройство"], ["sound", "Звук"], ["microphone", "Микрофон"],
      ["spatial", "3D-звук"],
    ],
    panel: [
      ["device", "Устройство"], ["display", "Экран"], ["designer", "Конструктор"],
      ["music", "Музыкальные эффекты"], ["shop", "Магазин"],
    ],
  };

  const story = document.querySelector("[data-hero-story]");
  if (!story) return;
  const stage = story.querySelector("[data-hero-stage]");
  const deck = story.querySelector(".hero-deck");
  const track = story.querySelector(".hero-track");
  const slides = [...story.querySelectorAll(".hero-slide")];
  const buttons = [...story.querySelectorAll("[data-hero-device]")];
  const notes = [...story.querySelectorAll("[data-hero-note]")];
  const pageTitle = story.querySelector("[data-hero-page-title]");
  const pageCount = story.querySelector("[data-hero-page-count]");
  const previous = story.querySelector("[data-hero-previous]");
  const next = story.querySelector("[data-hero-next]");
  const header = document.querySelector(".site-header");
  const desktopGallery = window.matchMedia("(min-width: 54rem) and (min-aspect-ratio: 6/5) and (min-height: 31rem)");
  const last = slides.length - 1;
  let travel = 0;
  let deckWidth = 0;
  let frame = 0;
  let active = -1;
  const pageByDevice = buttons.map(() => 0);

  function updatePager() {
    const device = buttons[active].dataset.heroDevice;
    const pages = galleries[device];
    const index = pageByDevice[active];
    pageTitle.textContent = pages[index][1];
    pageCount.textContent = `${index + 1} / ${pages.length}`;
    previous.disabled = index === 0;
    next.disabled = index === pages.length - 1;
  }

  function showScreen(index) {
    if (active < 0) return;
    const button = buttons[active];
    const device = button.dataset.heroDevice;
    const pages = galleries[device];
    const target = clamp(index, pages.length - 1);
    if (target === pageByDevice[active]) return;
    const [key, title] = pages[target];
    const image = slides[active].querySelector("img");
    image.dataset.darkSrc = `assets/screens/${device}/${key}.png`;
    image.dataset.lightSrc = `assets/screens/${device}/${key}-light.png`;
    image.src = document.documentElement.dataset.theme === "light" ? image.dataset.lightSrc : image.dataset.darkSrc;
    image.alt = `${button.title} — ${title}`;
    pageByDevice[active] = target;
    updatePager();
  }

  function draw() {
    frame = 0;
    if (!story.clientWidth) return;
    const pinned = story.hasAttribute("data-scroll-story");
    const progress = pinned
      ? clamp((header.getBoundingClientRect().bottom - story.getBoundingClientRect().top) / travel, 1) * last
      : clamp(deck.scrollLeft / (deck.clientWidth || 1), last);
    track.style.setProperty("--hero-shift", `${pinned ? -progress * 100 : 0}%`);

    for (const [index, slide] of slides.entries()) {
      const offset = index - progress;
      // The next screenshot enters from above and moves down as it grows.
      slide.style.setProperty("--slide-y", `${pinned ? Math.min(1, Math.max(-1, -offset)) * 5 : 0}%`);
      slide.style.setProperty("--slide-scale", pinned ? 1 - clamp(Math.abs(offset), 1) * 0.06 : 1);
    }

    const closest = Math.round(progress);
    if (closest === active) return;
    active = closest;
    for (const [index, button] of buttons.entries()) {
      button.setAttribute("aria-pressed", String(index === active));
      slides[index].setAttribute("aria-hidden", String(index !== active));
    }
    const device = buttons[active].dataset.heroDevice;
    for (const note of notes) note.hidden = note.dataset.heroNote !== device;
    updatePager();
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

  for (const [index, button] of buttons.entries()) {
    button.addEventListener("click", () => {
      const behavior = motion.matches ? "instant" : "smooth";
      if (story.hasAttribute("data-scroll-story")) {
        const start = scrollY + story.getBoundingClientRect().top - header.offsetHeight;
        window.scrollTo({ top: start + (travel * index) / last, behavior });
      } else {
        deck.scrollTo({ left: deck.clientWidth * index, behavior });
      }
    });
  }

  previous.addEventListener("click", () => showScreen(pageByDevice[active] - 1));
  next.addEventListener("click", () => showScreen(pageByDevice[active] + 1));
  deck.addEventListener("keydown", (event) => {
    if (active < 0) return;
    const pages = galleries[buttons[active].dataset.heroDevice];
    const index = pageByDevice[active];
    const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: pages.length - 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    showScreen(targets[event.key]);
  });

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
