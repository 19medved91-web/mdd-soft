(() => {
  const root = document.querySelector("[data-email-auth]");
  if (!root) return;

  window.MedvedEmailAuth = function ({ config, preview, loadScript, onAuthenticated, onBusy }) {
    function isPublishedSite() {
      try {
        const site = new URL(config.siteUrl);
        return site.protocol === "https:" && !site.username && !site.password &&
          site.origin === location.origin &&
          [site.pathname, site.pathname.replace(/\/$/, "/index.html")].includes(location.pathname);
      } catch {
        return false;
      }
    }

    const passwordEnabled = preview || (config.emailPasswordEnabled === true && isPublishedSite());

    const forms = new Map([...root.querySelectorAll("[data-email-form]")].map((form) => [form.dataset.emailForm, form]));
    const modeButtons = [...root.querySelectorAll("[data-email-mode]")];
    const status = root.querySelector("[data-email-status]");
    const captchaBox = root.querySelector("[data-email-captcha]");
    const captchaStatus = root.querySelector("[data-email-captcha-status]");
    const verifyTitle = root.querySelector("[data-email-verify-title]");
    const verifyNote = root.querySelector("[data-email-verify-note]");
    const verifyEmail = forms.get("verify").elements.email;
    const resend = root.querySelector("[data-email-resend]");
    const captchaKey = config.smartCaptchaSiteKey?.trim();
    const signupEnabled = passwordEnabled && (preview || Boolean(captchaKey));
    const previewCode = "123456";
    const reservedEmail = /@vk\.medved\.invalid$/i;
    const genericError = "Действие не выполнено. Попробуйте ещё раз.";
    const previewNote = "Предпросмотр. Используйте тестовые данные.";
    let auth;
    let temporaryClient;
    let mode = "";
    let verification = "";
    let recoveryEmail = "";
    let busy = false;
    let locked = true;
    let captchaWidget;
    let captchaLoading = false;
    let previewName = "Тестовый пользователь";

    verifyEmail.readOnly = true;

    function notify(message, error = false) {
      status.textContent = message;
      status.toggleAttribute("data-error", error);
    }

    function render() {
      const disabled = !passwordEnabled || locked || busy || (!preview && !auth);
      for (const [id, form] of forms) {
        form.hidden = id !== mode;
        form.querySelector("[data-email-fields]").disabled = disabled || form.hidden || (id === "signup" && !signupEnabled);
      }
      for (const button of modeButtons) {
        const next = button.dataset.emailMode;
        button.hidden = next === mode || (!mode && next === "reset") || (mode === "recovery" && next !== "signin");
        button.disabled = disabled || (next === "signup" && !signupEnabled);
      }
    }

    function show(next, email = "") {
      if (mode !== next) forms.get(mode)?.reset();
      mode = next;
      const form = forms.get(next);
      if (form.elements.email) form.elements.email.value = email;
      render();
    }

    function loadCaptchaApi() {
      if (window.smartCaptcha) return Promise.resolve(window.smartCaptcha);
      const callback = "medvedSmartCaptchaReady";
      let timeout;
      return new Promise((resolve, reject) => {
        window[callback] = () => resolve(window.smartCaptcha);
        timeout = setTimeout(() => reject(new Error("SmartCaptcha did not initialize")), 15_000);
        loadScript(`https://smartcaptcha.cloud.yandex.ru/captcha.js?render=onload&onload=${callback}`).catch(reject);
      }).finally(() => {
        clearTimeout(timeout);
        delete window[callback];
      });
    }

    async function prepareCaptcha() {
      if (preview || !signupEnabled || captchaWidget !== undefined || captchaLoading) return;
      captchaStatus.hidden = false;
      captchaLoading = true;
      captchaBox.hidden = false;
      captchaStatus.textContent = "Загружаем проверку Яндекс SmartCaptcha…";
      try {
        const api = await loadCaptchaApi();
        if (mode !== "signup") return;
        captchaWidget = api.render(captchaBox, { sitekey: captchaKey, hl: "ru" });
        captchaStatus.hidden = true;
      } catch {
        captchaStatus.textContent = "Не удалось загрузить проверку. Откройте регистрацию ещё раз.";
      } finally {
        captchaLoading = false;
      }
    }

    function isolatedAuth() {
      temporaryClient ??= window.supabase.createClient(config.projectUrl, config.publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "medved-email-temporary" },
      });
      return temporaryClient.auth;
    }

    async function endTemporarySession() {
      const previous = temporaryClient;
      temporaryClient = undefined;
      recoveryEmail = "";
      if (previous) await previous.auth.signOut({ scope: "local" }).catch(() => {});
    }

    function previewSession() {
      return { user: { id: "local-preview", user_metadata: { display_name: previewName } } };
    }

    function showVerification(email, type) {
      verification = type;
      const recovery = type === "recovery";
      verifyTitle.textContent = recovery ? "Код для восстановления" : "Подтверждение почты";
      verifyNote.textContent = recovery ? "Введите код из письма, чтобы задать новый пароль." : "Введите код из письма, чтобы подтвердить адрес.";
      show("verify", email);
      forms.get("verify").elements.code.value = "";
      notify(preview ? `Код для предпросмотра — ${previewCode}.` : recovery
        ? "Если по этому адресу есть аккаунт, код отправлен. Проверьте почту."
        : "Проверьте почту. Код для подтверждения указан в письме.");
    }

    async function requestCode(email, type) {
      if (!preview) {
        const result = type === "recovery" ? await isolatedAuth().resetPasswordForEmail(email)
          : await isolatedAuth().resend({ type: "signup", email });
        if (result.error) throw result.error;
      }
      showVerification(email, type);
    }

    async function run(work, fallback = genericError) {
      if (!passwordEnabled || locked || busy || (!preview && !auth)) return;
      busy = true;
      render();
      onBusy();
      notify("");
      try {
        await work();
      } catch (error) {
        const limited = ["over_email_send_rate_limit", "over_request_rate_limit"].includes(error?.code);
        notify(limited ? "Слишком много попыток. Подождите и попробуйте снова." : fallback, true);
      } finally {
        busy = false;
        render();
        onBusy();
      }
    }

    for (const button of modeButtons) {
      button.addEventListener("click", () => {
        const email = forms.get(mode)?.elements.email?.value.trim() || verifyEmail.value;
        const next = button.dataset.emailMode;
        if (mode === "recovery") void endTemporarySession();
        show(next, email);
        notify(preview ? previewNote : "");
        if (next === "signup") void prepareCaptcha();
        const input = forms.get(next).elements.email;
        if (next === "reset" && email && input.validity.valid) forms.get(next).requestSubmit();
        else input.focus();
      });
    }

    forms.get("signin").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = event.target;
      const email = form.elements.email.value.trim();
      const password = form.elements.password.value;
      void run(async () => {
        if (reservedEmail.test(email)) throw new Error("Reserved address");
        const result = preview ? { data: { session: previewSession() } } : await auth.signInWithPassword({ email, password });
        form.elements.password.value = "";
        if (result.error?.code === "email_not_confirmed") {
          showVerification(email, "email");
          return;
        }
        if (!result.data?.session || result.error) throw result.error ?? new Error("Missing session");
        await onAuthenticated(result.data.session);
      }, "Не удалось войти. Проверьте почту и пароль.");
    });

    forms.get("signup").addEventListener("submit", (event) => {
      event.preventDefault();
      if (!signupEnabled) return;
      const form = event.target;
      const email = form.elements.email.value.trim();
      const password = form.elements.password.value;
      const displayName = form.elements.name.value.trim().normalize("NFKC");
      void run(async () => {
        if (displayName.length < 2 || displayName.length > 50 || reservedEmail.test(email)) {
          notify("Введите имя от 2 до 50 символов и обычный адрес электронной почты.", true);
          return;
        }
        if (preview) previewName = displayName;
        else {
          const token = captchaWidget === undefined ? "" : window.smartCaptcha.getResponse(captchaWidget);
          if (!token) {
            notify("Пройдите проверку Яндекс SmartCaptcha.", true);
            return;
          }
          let result;
          try {
            result = await isolatedAuth().signUp({ email, password, options: { data: { display_name: displayName, smartcaptcha_token: token } } });
          } finally {
            window.smartCaptcha.reset(captchaWidget);
          }
          if (result.error) throw result.error;
          if (result.data?.session) {
            await endTemporarySession();
            notify("Подтверждение почты пока недоступно. Регистрация не завершена.", true);
            return;
          }
        }
        showVerification(email, "email");
      }, "Не удалось зарегистрироваться. Проверьте данные и повторите проверку.");
    });

    forms.get("reset").addEventListener("submit", (event) => {
      event.preventDefault();
      const email = event.target.elements.email.value.trim();
      if (reservedEmail.test(email)) {
        notify("Для этого аккаунта используйте вход через VK ID.", true);
        return;
      }
      void run(() => requestCode(email, "recovery"), "Не удалось отправить код. Попробуйте ещё раз.");
    });

    resend.addEventListener("click", () => {
      if (verification) void run(() => requestCode(verifyEmail.value, verification), "Не удалось отправить код. Попробуйте ещё раз.");
    });

    forms.get("verify").addEventListener("submit", (event) => {
      event.preventDefault();
      const token = event.target.elements.code.value;
      const email = verifyEmail.value;
      void run(async () => {
        if (!verification || (preview && token !== previewCode)) throw new Error("Invalid code");
        const recovery = verification === "recovery";
        const result = preview ? { data: { session: previewSession() } }
          : await (recovery ? isolatedAuth() : auth).verifyOtp({ email, token, type: verification });
        if (result.error || !result.data?.session) throw result.error ?? new Error("Missing session");
        if (recovery) {
          if (!preview) {
            const allowed = await temporaryClient.rpc("medved_can_use_support");
            if (allowed.error || allowed.data !== true) {
              await endTemporarySession();
              show("signin", email);
              notify("Восстановление пароля доступно для аккаунтов, созданных на сайте по почте.", true);
              return;
            }
          }
          recoveryEmail = email;
          show("recovery");
          notify("Код подтверждён. Задайте новый пароль.");
        } else {
          await onAuthenticated(result.data.session);
          show("signin", email);
        }
      }, "Код неверный или устарел. Проверьте его или запросите новый.");
    });

    forms.get("recovery").addEventListener("submit", (event) => {
      event.preventDefault();
      const { password, password_confirmation: confirmation } = event.target.elements;
      void run(async () => {
        if (!recoveryEmail) throw new Error("Recovery must be verified");
        if (password.value.length < 8 || password.value !== confirmation.value) {
          notify("Пароли должны совпадать и содержать не менее 8 символов.", true);
          return;
        }
        if (!preview) {
          const { error } = await isolatedAuth().updateUser({ password: password.value });
          if (error) {
            if (error.code === "same_password") {
              notify("Введите пароль, который отличается от текущего.", true);
              return;
            }
            throw error;
          }
        }
        const email = recoveryEmail;
        await endTemporarySession();
        show("signin", email);
        notify("Пароль обновлён. Войдите с новым паролем.");
      }, "Не удалось обновить пароль. Запросите новый код восстановления.");
    });

    if (preview) notify(previewNote);
    else if (!passwordEnabled) notify("Вход и регистрация по почте пока недоступны.");
    else if (!signupEnabled) notify("Регистрация по почте пока недоступна.");
    render();
    root.hidden = false;
    return {
      get busy() { return busy; },
      connect(value) { auth = value; render(); },
      setLocked(value) { locked = value; render(); },
    };
  };
})();
