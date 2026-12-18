(() => {
  const root = document.documentElement;
  const themeToggle = document.querySelector("[data-theme-toggle]");
  const themeLabel = themeToggle?.querySelector("[data-theme-label]");
  const themeImages = document.querySelectorAll("img[data-light-src][data-dark-src]");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const storageKey = "medved-site-theme-preference";
  const clockFrames = [...document.querySelectorAll("iframe.clock-preview")];
  const liveDemo = document.querySelector("[data-live-demo]");
  const demoTitle = document.querySelector("#live-demo-title");
  const demoRestart = document.querySelector("[data-demo-restart]");
  const demoDevices = ["keyboard", "mouse", "headphones", "trofeo"];
  const installerUrl = liveDemo?.getAttribute("src");
  let demoStage = "install";
  let demoTheme;

  function updateDemoTheme() {
    liveDemo?.contentWindow?.postMessage({
      type: "medved-demo-theme", theme: root.dataset.theme, demoTheme,
    }, "*");
  }

  function updateClockTheme(frame) {
    frame.contentWindow?.postMessage({ type: "medved-site-theme", theme: root.dataset.theme }, "*");
  }

  function applyTheme(theme) {
    const dark = theme === "dark";
    root.dataset.theme = theme;
    themeColor?.setAttribute("content", dark ? "#191816" : "#eeeae4");
    themeToggle?.setAttribute("aria-pressed", String(dark));
    if (themeLabel) themeLabel.textContent = dark ? "Светлая тема" : "Тёмная тема";

    for (const image of themeImages) {
      const source = dark ? image.dataset.darkSrc : image.dataset.lightSrc;
      if (source && image.getAttribute("src") !== source) {
        image.setAttribute("src", source);
      }
    }
    clockFrames.forEach(updateClockTheme);
    updateDemoTheme();
  }

  let savedTheme;
  try {
    savedTheme = window.localStorage.getItem(storageKey);
  } catch {
    // Theme controls also work when storage is unavailable.
  }
  applyTheme(savedTheme === "light" ? "light" : "dark");

  themeToggle?.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    try {
      window.localStorage.setItem(storageKey, theme);
    } catch {
      // The selected theme remains active for the current page.
    }
  });

  for (const frame of clockFrames) {
    frame.addEventListener("load", () => updateClockTheme(frame));
  }
  liveDemo?.addEventListener("load", updateDemoTheme);
  demoRestart?.addEventListener("click", () => {
    demoStage = "install";
    liveDemo.loading = "eager";
    liveDemo.src = installerUrl;
    liveDemo.title = "Демо модульной установки МЕДВЕДЬ";
    demoTitle.textContent = "Установка Центра управления";
    demoRestart.hidden = true;
    demoTitle.scrollIntoView({ block: "nearest" });
    demoTitle.focus({ preventScroll: true });
  });
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey) applyTheme(event.newValue === "light" ? "light" : "dark");
  });
  window.addEventListener("message", (event) => {
    const { type, height, distance } = event.data ?? {};
    if (liveDemo && event.source === liveDemo.contentWindow) {
      if (type === "medved-demo-theme-change" && ["light", "dark"].includes(event.data.theme)) {
        demoTheme = event.data.theme;
      }
      if (type === "medved-demo-height" && Number.isInteger(height) && height >= 120 && height <= 6400) {
        liveDemo.style.height = `${height}px`;
      }
      if (type === "medved-demo-wheel" && demoStage === "app" && Number.isFinite(distance) && Math.abs(distance) <= 1500) {
        window.scrollBy({ top: distance, behavior: "instant" });
      }
      if (type === "medved-install-complete" && demoStage === "install" && Array.isArray(event.data.devices)) {
        demoStage = "app";
        const devices = demoDevices.filter(device => event.data.devices.includes(device));
        const parameters = new URLSearchParams({ embedded: "1", devices: devices.join(","), v: "selected-modules" });
        liveDemo.loading = "eager";
        liveDemo.src = `demo/index.html?${parameters}`;
        liveDemo.title = "Интерактивный Центр управления МЕДВЕДЬ";
        demoTitle.textContent = "Центр управления МЕДВЕДЬ";
        demoRestart.hidden = false;
        demoTitle.scrollIntoView({ block: "nearest" });
        demoTitle.focus({ preventScroll: true });
      }
    }
  });

  const pages = [...document.querySelectorAll("[data-site-page]")];
  const pageLinks = document.querySelectorAll(".main-nav a, [data-account-link]");
  function showPage() {
    const target = document.getElementById(location.hash.slice(1));
    const page = target?.closest("[data-site-page]") ?? pages[0];
    const changed = page.hidden;
    const activeLink = `#${target?.dataset.navParent ?? page.dataset.navParent ?? page.id}`;
    for (const entry of pages) entry.hidden = entry !== page;
    for (const link of pageLinks) {
      if (link.hash === activeLink) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (changed) {
      const scrollTarget = target?.hasAttribute("data-ticket-route") ? page : target ?? page;
      scrollTarget.scrollIntoView({ behavior: "instant" });
    }
  }
  showPage();
  window.addEventListener("hashchange", showPage);
  document.querySelector(".skip-link")?.addEventListener("click", (event) => {
    event.preventDefault();
    document.getElementById("main").focus();
  });

  for (const group of document.querySelectorAll("[data-tabs]")) {
    const list = group.querySelector("[role=tablist]");
    if (!list) continue;

    const entries = [];
    for (const tab of list.querySelectorAll("[role=tab]")) {
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      if (panel?.getAttribute("role") === "tabpanel" && panel.closest("[data-tabs]") === group) {
        entries.push({ tab, panel });
      }
    }
    if (!entries.length) continue;

    function select(index) {
      entries.forEach(({ tab, panel }, current) => {
        const selected = current === index;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panel.hidden = !selected;
      });
    }

    const vertical = list.getAttribute("aria-orientation") === "vertical";
    const previousKey = vertical ? "ArrowUp" : "ArrowLeft";
    const nextKey = vertical ? "ArrowDown" : "ArrowRight";

    entries.forEach(({ tab }, index) => {
      tab.addEventListener("click", () => select(index));
      tab.addEventListener("focus", () => select(index));
      tab.addEventListener("keydown", (event) => {
        let next;
        switch (event.key) {
          case "Home":
            next = 0;
            break;
          case "End":
            next = entries.length - 1;
            break;
          case previousKey:
            next = (index + entries.length - 1) % entries.length;
            break;
          case nextKey:
            next = (index + 1) % entries.length;
            break;
          default:
            return;
        }
        event.preventDefault();
        entries[next].tab.focus();
      });
    });

    const initial = entries.findIndex(({ tab }) => tab.getAttribute("aria-selected") === "true");
    select(Math.max(0, initial));
  }

  root.dataset.enhanced = "true";
})();
