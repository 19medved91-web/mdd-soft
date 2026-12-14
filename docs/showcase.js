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
      ["device", "Устройство и прошивка"], ["lighting", "Подсветка"], ["music", "Музыкальные эффекты"],
      ["sensitivity", "Чувствительность"], ["bindings", "Назначения и макросы"],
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

  function makeArrow(symbol, label) {
    const button = document.createElement("button");
    button.className = "screen-arrow";
    button.type = "button";
    button.textContent = symbol;
    button.setAttribute("aria-label", label);
    return button;
  }

  for (const gallery of document.querySelectorAll("[data-gallery]")) {
    const device = gallery.dataset.gallery;
    const pages = galleries[device];
    const viewport = document.createElement("div");
    viewport.className = "screen-gallery";
    viewport.tabIndex = 0;
    viewport.setAttribute("aria-label", "Скриншоты. Используйте стрелки влево и вправо");

    for (const [key, title] of pages) {
      const card = document.createElement("figure");
      const image = document.createElement("img");
      card.className = "interface-frame screen-slide";
      image.dataset.darkSrc = `assets/screens/${device}/${key}.png`;
      image.dataset.lightSrc = `assets/screens/${device}/${key}-light.png`;
      image.src = image.dataset.darkSrc;
      image.width = 1600;
      image.height = 900;
      image.loading = "lazy";
      image.decoding = "async";
      image.alt = `${gallery.getAttribute("aria-label")} — ${title}`;
      card.append(image);
      viewport.append(card);
    }

    const controls = document.createElement("div");
    const title = document.createElement("span");
    const count = document.createElement("span");
    const previous = makeArrow("←", "Предыдущий скриншот");
    const next = makeArrow("→", "Следующий скриншот");
    controls.className = "screen-gallery-controls";
    title.className = "screen-page";
    title.setAttribute("aria-live", "polite");
    count.className = "screen-count";
    controls.append(title, count, previous, next);
    gallery.append(viewport, controls);

    let active = 0;
    let pending;
    let width = 0;
    let settle;
    const last = pages.length - 1;

    function showIndex(index) {
      active = index;
      title.textContent = pages[index][1];
      count.textContent = `${index + 1} / ${pages.length}`;
      previous.disabled = index === 0;
      next.disabled = index === last;
    }

    function goTo(index) {
      pending = clamp(index, last);
      viewport.scrollTo({ left: pending * viewport.clientWidth, behavior: motion.matches ? "instant" : "smooth" });
    }

    previous.addEventListener("click", () => goTo((pending ?? active) - 1));
    next.addEventListener("click", () => goTo((pending ?? active) + 1));
    viewport.addEventListener("scroll", () => {
      if (!viewport.clientWidth) return;
      const index = clamp(Math.round(viewport.scrollLeft / viewport.clientWidth), last);
      if (index !== active) showIndex(index);
      clearTimeout(settle);
      settle = setTimeout(() => { pending = undefined; }, 180);
    }, { passive: true });
    viewport.addEventListener("keydown", (event) => {
      const targets = { ArrowLeft: (pending ?? active) - 1, ArrowRight: (pending ?? active) + 1, Home: 0, End: last };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      goTo(targets[event.key]);
    });
    new ResizeObserver(() => {
      if (!viewport.clientWidth || viewport.clientWidth === width) return;
      width = viewport.clientWidth;
      viewport.scrollTo({ left: width * active, behavior: "instant" });
    }).observe(viewport);
    showIndex(0);
  }

  const story = document.querySelector("[data-hero-story]");
  if (!story) return;
  const stage = story.querySelector("[data-hero-stage]");
  const deck = story.querySelector(".hero-deck");
  const track = story.querySelector(".hero-track");
  const slides = [...story.querySelectorAll(".hero-slide")];
  const buttons = [...story.querySelectorAll(".hero-devices button")];
  const header = document.querySelector(".site-header");
  const last = slides.length - 1;
  let travel = 0;
  let frame = 0;
  let active = -1;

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
      slide.style.setProperty("--slide-y", `${pinned ? Math.min(1, Math.max(-1, -offset)) * 11 : 0}%`);
      slide.style.setProperty("--slide-scale", pinned ? 1 - clamp(Math.abs(offset), 1) * 0.13 : 1);
    }

    const closest = Math.round(progress);
    if (closest === active) return;
    active = closest;
    for (const [index, button] of buttons.entries()) {
      button.setAttribute("aria-pressed", String(index === active));
      slides[index].setAttribute("aria-hidden", String(index !== active));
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
    const pinned = !motion.matches && room >= 440;
    story.style.setProperty("--hero-pin-top", `${top}px`);
    const travelPerSlide = Math.max(290, Math.min(590, room * .7));
    travel = Math.round(travelPerSlide * Math.max(1, last));
    story.style.setProperty("--hero-scroll-distance", `${travel}px`);
    if (story.hasAttribute("data-scroll-story") !== pinned) {
      story.toggleAttribute("data-scroll-story", pinned);
      deck.scrollTo({ left: pinned ? 0 : deck.clientWidth * Math.max(0, active), behavior: "instant" });
    }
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

  const size = new ResizeObserver(measure);
  size.observe(stage);
  size.observe(header);
  window.addEventListener("scroll", requestDraw, { passive: true });
  window.addEventListener("resize", measure, { passive: true });
  deck.addEventListener("scroll", requestDraw, { passive: true });
  motion.addEventListener("change", measure);
  measure();
})();
