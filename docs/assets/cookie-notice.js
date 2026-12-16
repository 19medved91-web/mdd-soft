(() => {
  if (window.self !== window.top) return;

  const key = "medved-site-cookie-notice";
  try {
    if (localStorage.getItem(key) === "accepted") return;
  } catch {
    // The notice remains usable if browser storage is blocked.
  }

  const notice = document.createElement("section");
  notice.className = "cookie-notice";
  notice.setAttribute("aria-labelledby", "cookie-notice-title");
  notice.innerHTML = `
    <div>
      <strong id="cookie-notice-title">Файлы cookie</strong>
      <p>Сайт сохраняет настройки в браузере. Сервисы входа могут использовать файлы cookie.</p>
    </div>
    <button type="button" class="cookie-notice-accept">Принять</button>
  `;
  notice.querySelector("button").addEventListener("click", () => {
    try {
      localStorage.setItem(key, "accepted");
    } catch {
      // Dismiss the notice for this page even without storage.
    }
    notice.remove();
  });
  document.body.append(notice);
})();
