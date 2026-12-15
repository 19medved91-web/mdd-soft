(() => {
  const panel = document.querySelector("[data-notification-email]");
  if (!panel) return;

  window.MedvedNotificationEmail = function ({ preview, enabled }) {
    if (!preview && !enabled) return null;

    const address = panel.querySelector("[data-notification-address]");
    const addressForm = panel.querySelector("[data-notification-address-form]");
    const codeForm = panel.querySelector("[data-notification-code-form]");
    const disableButton = panel.querySelector("[data-notification-disable]");
    const status = panel.querySelector("[data-notification-status]");
    const controls = panel.querySelectorAll("input, button");
    const defaultAddress = address.textContent;
    const previewCode = "123456";
    const previewContact = { email: null, pendingEmail: null };
    const errors = {
      invalid_email: "Проверьте адрес электронной почты.",
      invalid_code: "Код неверный или устарел. Проверьте его или запросите новый.",
      rate_limited: "Слишком много попыток. Подождите и попробуйте снова.",
      forbidden: "Войдите через VK ID, чтобы настроить отправку ответов на почту.",
    };
    let activeClient;
    let version = 0;
    let busy = false;
    let loaded = false;

    function notice(message, error = false) {
      status.textContent = message;
      status.toggleAttribute("data-error", error);
    }

    function previewAction(action, data) {
      if (action === "request") previewContact.pendingEmail = data.email;
      if (action === "verify") {
        if (data.code !== previewCode || !previewContact.pendingEmail) return { ok: false, code: "invalid_code" };
        previewContact.email = previewContact.pendingEmail;
        previewContact.pendingEmail = null;
      }
      if (action === "disable") previewContact.email = previewContact.pendingEmail = null;
      return { ok: true, ...previewContact };
    }

    async function request(client, action, data) {
      if (preview) return previewAction(action, data);
      const { data: result, error } = await client.functions.invoke("medved-email-contact", { body: { action, ...data } });
      if (!error) return result;
      if (typeof error.context?.json === "function") return error.context.json();
      return null;
    }

    function showContact(result) {
      const { email, pendingEmail } = result;
      address.textContent = email ? `Ответы приходят на ${email}.` : defaultAddress;
      if (pendingEmail) address.textContent += ` Код для подтверждения отправлен на ${pendingEmail}.`;
      addressForm.hidden = false;
      addressForm.elements.email.value = pendingEmail || email || "";
      codeForm.hidden = !pendingEmail;
      codeForm.reset();
      disableButton.hidden = !email && !pendingEmail;
      loaded = true;
    }

    async function act(action, data = {}) {
      if (panel.hidden || busy) return;
      const selectedVersion = version;
      busy = true;
      for (const control of controls) control.disabled = true;
      notice(action === "status" ? "Проверяем настройки…" : "Подождите…");
      try {
        const result = await request(activeClient, action, data);
        if (selectedVersion !== version) return;
        if (result?.ok !== true) {
          notice(errors[result?.code] || "Не удалось выполнить действие. Попробуйте ещё раз.", true);
          return;
        }
        showContact(result);
        if (action === "request") notice(preview ? `Код для предпросмотра — ${previewCode}.` : "Проверьте почту и введите код.");
        else if (action === "verify") notice("Адрес подтверждён.");
        else if (action === "disable") notice("Письма отключены.");
        else notice("");
      } catch {
        if (selectedVersion === version) notice("Не удалось связаться с сервером. Попробуйте ещё раз.", true);
      } finally {
        if (selectedVersion === version) {
          busy = false;
          for (const control of controls) control.disabled = false;
          if (action === "request" && !codeForm.hidden) codeForm.elements.code.focus({ preventScroll: true });
        }
      }
    }

    panel.addEventListener("toggle", () => {
      if (panel.open && !loaded) void act("status");
    });
    addressForm.addEventListener("submit", (event) => {
      event.preventDefault();
      void act("request", { email: addressForm.elements.email.value.trim() });
    });
    codeForm.addEventListener("submit", (event) => {
      event.preventDefault();
      void act("verify", { code: codeForm.elements.code.value });
    });
    disableButton.addEventListener("click", () => void act("disable"));

    return {
      setAccount(user, client) {
        version++;
        busy = loaded = false;
        activeClient = client;
        panel.hidden = user?.app_metadata?.medved_provider !== "vk" || (!preview && !client);
        panel.open = false;
        address.textContent = defaultAddress;
        addressForm.reset();
        codeForm.reset();
        addressForm.hidden = codeForm.hidden = disableButton.hidden = true;
        for (const control of controls) control.disabled = false;
        notice("");
      },
    };
  };
})();
