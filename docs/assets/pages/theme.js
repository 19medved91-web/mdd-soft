(() => {
  const key = "medved-site-theme-preference";
  const root = document.documentElement;
  const toggle = document.querySelector("[data-theme-toggle]");
  const label = toggle.querySelector("[data-theme-label]");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const images = document.querySelectorAll("img[data-dark-src][data-light-src]");

  function apply(theme) {
    const dark = theme !== "light";
    root.dataset.theme = dark ? "dark" : "light";
    label.textContent = dark ? "Светлая тема" : "Тёмная тема";
    toggle.setAttribute("aria-label", label.textContent);
    toggle.setAttribute("aria-pressed", String(dark));
    themeColor.setAttribute("content", dark ? "#191816" : "#eeeae4");

    for (const image of images) {
      const source = dark ? image.dataset.darkSrc : image.dataset.lightSrc;
      if (source !== image.getAttribute("src")) image.src = source;
    }
  }

  let savedTheme;
  try { savedTheme = localStorage.getItem(key); } catch {}
  apply(savedTheme);
  root.dataset.enhanced = "";

  toggle.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    apply(theme);
    try { localStorage.setItem(key, theme); } catch {}
  });

  window.addEventListener("storage", (event) => {
    if (event.key === key) apply(event.newValue);
  });
})();
