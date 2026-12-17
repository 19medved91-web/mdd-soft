(() => {
  if (window.self !== window.top) return;

  const key = "medved-site-cookie-notice";
  const analytics = window.MedvedAnalytics;
  try {
    if (analytics) {
      const choice = localStorage.getItem(analytics.consentKey);
      if (choice === "accepted") {
        analytics.start();
        return;
      }
      if (choice === "rejected") return;
    } else if (localStorage.getItem(key) === "accepted") {
      return;
    }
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
  const accept = notice.querySelector("button");
  function rememberChoice(accepted) {
    try {
      localStorage.setItem(key, "accepted");
      if (analytics) localStorage.setItem(analytics.consentKey, accepted ? "accepted" : "rejected");
    } catch {
      // Dismiss the notice for this page even without storage.
    }
    notice.remove();
    if (accepted) analytics?.start();
  }
  accept.addEventListener("click", () => rememberChoice(true));
  if (analytics) {
    const details = document.createElement("p");
    details.textContent = `С вашего согласия статистику посещений собирают ${analytics.services}.`;
    notice.firstElementChild.append(details);
    const actions = document.createElement("div");
    actions.className = "cookie-notice-actions";
    const reject = document.createElement("button");
    reject.type = "button";
    reject.className = "cookie-notice-reject";
    reject.textContent = "Отклонить";
    reject.addEventListener("click", () => rememberChoice(false));
    actions.append(accept, reject);
    notice.append(actions);
  }
  document.body.append(notice);
})();
