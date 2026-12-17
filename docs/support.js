(() => {
  const accountLink = document.querySelector("[data-account-link]");
  const vkLogin = document.querySelector("[data-vk-login]");
  const previewOwnerLogin = document.querySelector("[data-preview-owner]");
  const ownerLogin = document.querySelector("[data-owner-github]");
  const ownerSettings = ownerLogin && window.MedvedOwnerSettings;
  if (!vkLogin && !ownerSettings) return;

  const config = window.MEDVED_SUPPORT_CONFIG ?? {};
  const vendorScript = new URL("assets/vendor/supabase-2.120.0.js", document.currentScript.src).href;
  const { protocol, hostname } = window.location;
  const localHttp = protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  const previewMode = Boolean(vkLogin && previewOwnerLogin && !ownerSettings && (protocol === "file:" || localHttp));
  const previewOwnerId = "local-preview-owner";
  const featuredCampaigns = [
    {
      id: "preview-fund-hs6-pro",
      title: "Dark Project HS6 PRO",
      body: "Гарнитура уже заказана. Сбор покрывает стоимость образца, разработку и тестирование поддержки в Центре управления.",
      device_category: "headphones",
      dns_url: "https://www.dns-shop.ru/product/69acdb918cb9d21a/besprovodnye-nausniki-dark-prodzekt-hs6-pro-cernyj/",
      manual_fund_goal: 60_000,
      raised_amount: 60_000,
    },
    {
      id: "preview-fund-ion-pro",
      title: "Dark Project Ion Pro (DP-ION-2001)",
      body: "Средства пойдут на покупку тестовой мыши, изучение её протокола, разработку и тестирование поддержки.",
      device_category: "mouse",
      dns_url: "https://www.dns-shop.ru/product/f1fe823e76a9d21a/mys-besprovodnaaprovodnaa-dark-prodzekt-ion-pro-dp-ion-2001-cernyj/",
      manual_fund_goal: 80_000,
      fundQrImage: "assets/funds/ion-pro-qr.png",
      fundPaymentUrl: "https://t.tb.ru/pm_short/12UYXSWgh3A",
    },
    {
      id: "preview-fund-type84-magnetic-pro",
      title: "IO by Red Square Type 84 Magnetic Pro",
      body: "Средства пойдут на покупку тестовой клавиатуры, изучение её протокола, разработку и тестирование поддержки.",
      device_category: "keyboard",
      dns_url: "https://www.dns-shop.ru/product/456d43468bebd0a4/klaviatura-provodnaa-besprovodnaa-io-by-red-square-type-84-magnetic-pro-cvet-cernyj/",
      manual_fund_goal: 100_000,
      fundQrImage: "assets/funds/type84-magnetic-pro-qr.png",
      fundPaymentUrl: "https://t.tb.ru/pm_short/477yW09g6Gu",
    },
  ].map(campaign => ({
    raised_amount: 0,
    ...campaign,
    goal: campaign.manual_fund_goal,
    fundDescription: campaign.body,
  }));
  const previewTickets = previewMode ? [{
    id: "preview-example", kind: "question", title: "Пробное обращение",
    body: "Как сохранить профиль подсветки для клавиатуры?",
    created_at: new Date().toISOString(), medved_replies: [],
  }, ...featuredCampaigns.map(campaign => ({
    ...campaign,
    kind: "wish",
    created_at: new Date().toISOString(),
    medved_replies: [],
    previewCampaign: true,
  }))] : null;
  const authStatus = document.querySelector("[data-auth-status]");
  const guest = document.querySelector("[data-auth-guest]");
  const member = document.querySelector("[data-auth-member]");
  const accountName = document.querySelector("[data-account-name]");
  const threadList = document.querySelector("[data-thread-list]");
  const threadStatus = document.querySelector("[data-thread-status]");
  const more = document.querySelector("[data-thread-more]");
  const refresh = document.querySelector("[data-refresh-threads]");
  const newTicket = document.querySelector("[data-new-ticket]");
  const ticketForm = document.querySelector("[data-ticket-kind]");
  const ticketContexts = [...document.querySelectorAll(".ticket-context[data-ticket-route]")];
  const ticketRoutes = new Map([...document.querySelectorAll("[data-ticket-route]")].map((route) => [`#${route.id}`, route.dataset.ticketRoute]));
  const ticketIntro = document.querySelector("[data-ticket-intro]");
  const ticketAlternatives = document.querySelector("[data-ticket-alternatives]");
  const ticketBack = document.querySelector("[data-ticket-back]");
  const deviceList = document.querySelector("[data-device-list]");
  const deviceStatus = document.querySelector("[data-device-status]");
  const deviceMore = document.querySelector("[data-device-more]");
  const deviceTypes = new Map([
    ["keyboard", "Клавиатура"],
    ["headphones", "Наушники"],
    ["mouse", "Мышь"],
    ["other", "Другое устройство"],
  ]);
  const fundNumber = new Intl.NumberFormat("ru-RU");
  const mimeExtensions = new Map([["image/png", "png"], ["image/jpeg", "jpg"], ["image/webp", "webp"]]);
  const ticketLabels = { question: "Вопрос", wish: "Заявка на добавление", bug: "Сообщение о баге" };
  const maxAttachmentSize = 5 * 1024 * 1024;
  const fundQrBucket = "medved-fund-qr";
  const maxFundQrSize = 1024 * 1024;
  const pageSize = 25;
  const threads = new Map();
  const featuredByProduct = new Map(featuredCampaigns.map(campaign => [dnsProductId(campaign.dns_url), campaign]));
  const publicDeviceRequests = new Map();
  const imageUrls = new Set();
  const dateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" });
  const vkAttemptKey = "medved-vk-login";
  const vkAttemptLifetime = 10 * 60 * 1000;
  const authCallback = vkLogin && !previewMode ? readVkCallback() : null;

  let client;
  let vkSettings;
  let viewer = null;
  let isOwner = false;
  let authBusy = false;
  let returnTo = "";
  let nextOffset = 0;
  let nextPreviewTicketId = 1;
  let inboxRequest = 0;
  let deviceRequest = 0;
  let deviceCursor = null;

  const notificationEmail = vkLogin ? window.MedvedNotificationEmail?.({
    preview: previewMode,
    enabled: config.supportEmailNotificationsEnabled === true,
  }) : null;

  const emailAuth = vkLogin ? window.MedvedEmailAuth?.({
    config,
    preview: previewMode,
    loadScript,
    onBusy: updateAuthButtons,
    async onAuthenticated(session) {
      if (!previewMode) {
        const { data, error } = await client.rpc("medved_can_use_support");
        if (error || data !== true) {
          await client.auth.signOut({ scope: "local" });
          throw error ?? new Error("Account is outside site support");
        }
      }
      setViewer(session);
      afterLogin(returnTo);
    },
  }) : null;

  function notice(element, message, error = false) {
    element.textContent = message;
    element.toggleAttribute("data-error", error);
  }

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function dnsProductUrl(value) {
    if (value.length > 2048) return null;
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.port || url.username || url.password ||
          !["dns-shop.ru", "www.dns-shop.ru"].includes(url.hostname) ||
          !/^\/product\/[0-9a-f]{16}(?:\/[a-zA-Z0-9_-]+)?\/?$/.test(url.pathname)) return null;
      return `https://www.dns-shop.ru${url.pathname.replace(/\/$/, "")}/`;
    } catch {
      return null;
    }
  }

  function dnsProductLink(value) {
    const url = dnsProductUrl(value);
    if (!url) return null;
    const link = node("a", "text-link", "Карточка товара в DNS");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function dnsProductId(value) {
    return dnsProductUrl(value ?? "")?.split("/")[4];
  }

  function readDeviceFields(category, dnsUrl) {
    const url = dnsProductUrl(dnsUrl.trim());
    if (!deviceTypes.has(category) || !url) return null;
    return { device_category: category, dns_url: url };
  }

  function showThreadDevice(thread, details) {
    const category = deviceTypes.get(thread.device_category);
    const link = dnsProductLink(thread.dns_url ?? "");
    details.hidden = !category || !link;
    if (!details.hidden) details.replaceChildren(node("p", "support-thread-meta", category), link);
  }

  function fundQrUrl(request) {
    return request.fund_qr_path
      ? client.storage.from(fundQrBucket).getPublicUrl(request.fund_qr_path).data.publicUrl
      : request.fundQrImage;
  }

  function fundQrPicture(url, caption) {
    const picture = node("figure", "device-fund-qr");
    const code = node("img");
    code.alt = caption ?? "QR-код для перевода";
    code.loading = "lazy";
    code.decoding = "async";
    code.src = url;
    const link = node("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(code);
    picture.append(link);
    if (caption) picture.append(node("figcaption", "device-request-meta", caption));
    return picture;
  }

  function fundQrExtension(file) {
    return file?.size > 0 && file.size <= maxFundQrSize ? mimeExtensions.get(file.type) : undefined;
  }

  async function removeFundQr(path) {
    try {
      const { error } = await client.storage.from(fundQrBucket).remove([path]);
      return !error;
    } catch {
      return false;
    }
  }

  function deviceCard(request) {
    const category = deviceTypes.get(request.device_category);
    const link = dnsProductLink(request.dns_url ?? "");
    if (!category || !link) return null;
    const card = node("article", "info-card device-request");
    const details = node("div", "device-request-details");
    const fund = node("div", "device-fund");
    const goal = request.goal;
    details.append(node("p", "device-request-meta", category), node("h3", "", request.title), link, fund);
    card.append(details);
    if (!Number.isInteger(goal) || goal <= 0) {
      fund.append(node("p", "device-request-meta", "Стоимость устройства + стоимость разработки"));
      return card;
    }
    const raised = request.raised_amount ?? 0;
    const goalAmount = `${fundNumber.format(goal)} ₽`;
    const collected = `Собрано ${fundNumber.format(raised)} из ${goalAmount}`;
    const progress = node("progress", "device-fund-progress");
    progress.max = goal;
    progress.value = Math.min(raised, goal);
    progress.setAttribute("aria-label", collected);
    const explanation = request.fundDescription ??
      "В цель сбора входят стоимость тестового образца, изучение протокола, разработка и тестирование поддержки.";
    fund.append(
      node("p", "device-request-meta", "Цель сбора"),
      node("strong", "device-fund-amount", goalAmount),
      progress,
      node("p", "device-request-meta", collected),
      node("p", "device-request-meta", explanation),
    );
    const qrUrl = fundQrUrl(request);
    const paymentUrl = request.fundPaymentUrl;
    if (qrUrl || paymentUrl) {
      const payment = node("div", "device-fund-payment");
      if (qrUrl) payment.append(fundQrPicture(qrUrl));
      if (paymentUrl) {
        const button = node("a", "button button-small button-solid", "Ускорить разработку");
        button.href = paymentUrl;
        button.target = "_blank";
        button.rel = "noopener noreferrer";
        payment.append(button);
      }
      card.append(payment);
    }
    return card;
  }

  function drawPublicDeviceRequests() {
    const featured = new Map(featuredByProduct);
    const otherRequests = [];
    for (const request of publicDeviceRequests.values()) {
      const product = dnsProductId(request.dns_url);
      const campaign = featuredByProduct.get(product);
      if (!campaign) {
        otherRequests.push(request);
        continue;
      }
      if (featured.get(product) !== campaign || !deviceTypes.has(request.device_category) ||
          !Number.isInteger(request.goal) || request.goal <= 0) continue;

      const useBundledPayment = !request.fund_qr_path && (request.raised_amount ?? 0) < request.goal;
      featured.set(product, {
        ...request,
        fundDescription: campaign.fundDescription,
        fundQrImage: useBundledPayment ? campaign.fundQrImage : undefined,
        fundPaymentUrl: useBundledPayment ? campaign.fundPaymentUrl : undefined,
      });
    }
    deviceList.replaceChildren(...[...featured.values(), ...otherRequests].map(deviceCard).filter(Boolean));
  }

  async function loadDeviceRequests(append = false) {
    if (!deviceList || (!previewMode && !client)) return;
    const request = ++deviceRequest;
    deviceMore.disabled = true;
    try {
      const { data, error } = previewMode
        ? { data: previewTickets.filter((ticket) => ticket.device_category).map((ticket) => ({
            ...ticket, goal: ticket.manual_fund_goal,
          })) }
        : await client.rpc("medved_device_requests", {
            p_limit: pageSize,
            p_after: append ? deviceCursor?.id ?? null : null,
            p_before: append ? deviceCursor?.created_at ?? null : null,
          });
      if (request !== deviceRequest) return;
      if (error) throw error;
      if (previewMode) {
        deviceList.replaceChildren(...data.map(deviceCard).filter(Boolean));
      } else {
        if (!append) publicDeviceRequests.clear();
        for (const item of data) publicDeviceRequests.set(item.id, item);
        drawPublicDeviceRequests();
      }
      deviceCursor = data.at(-1) ?? null;
      deviceMore.hidden = previewMode || data.length < pageSize;
      notice(deviceStatus, deviceList.children.length ? "" : "Заявок пока нет.");
    } catch {
      if (request === deviceRequest) notice(deviceStatus, "Не удалось загрузить заявки.", true);
    } finally {
      if (request === deviceRequest) deviceMore.disabled = false;
    }
  }

  deviceMore?.addEventListener("click", () => void loadDeviceRequests(true));
  window.addEventListener("hashchange", () => {
    if (window.location.hash === "#collection") void loadDeviceRequests();
  });

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        reject(new Error("Script did not load"));
      };
      document.head.append(script);
    });
  }

  function updateAuthButtons() {
    if (ownerLogin) ownerLogin.disabled = !client || authBusy;
    if (vkLogin) vkLogin.disabled = authBusy || Boolean(emailAuth?.busy) || (!previewMode && (!client || !vkSettings));
    if (previewOwnerLogin) previewOwnerLogin.disabled = authBusy || Boolean(emailAuth?.busy);
    emailAuth?.setLocked(authBusy || Boolean(viewer));
  }

  function base64Url(bytes) {
    return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  }

  function readVkCallback() {
    const url = new URL(window.location.href);
    const fields = ["code", "device_id", "state", "error", "error_description", "error_reason", "payload", "type", "expires_in"];
    const params = url.searchParams;
    if (!params.has("code") && !params.has("device_id") && !params.has("payload") && !params.has("error")) return null;

    let callback = Object.fromEntries(params);
    if (fields.some((key) => params.getAll(key).length > 1)) callback = {};
    else if (params.has("payload")) {
      try {
        callback = JSON.parse(params.get("payload"));
      } catch {
        callback = {};
      }
    }

    for (const key of fields) params.delete(key);
    url.hash = "#account";
    history.replaceState(null, "", url);
    window.dispatchEvent(new Event("hashchange"));
    return callback && typeof callback === "object" ? callback : {};
  }

  function getVkSettings() {
    if (!/^[1-9][0-9]{0,15}$/.test(config.vkAppId ?? "")) return null;
    try {
      const redirect = new URL(config.siteUrl);
      if (redirect.protocol !== "https:" || redirect.origin !== window.location.origin ||
          redirect.username || redirect.password || redirect.search || redirect.hash) return null;
      if (window.location.pathname !== redirect.pathname &&
          window.location.pathname !== redirect.pathname.replace(/\/$/, "/index.html")) return null;
      const exchange = new URL("/functions/v1/medved-vk", config.projectUrl);
      return { redirectUri: redirect.href, appId: String(config.vkAppId), exchange };
    } catch {
      return null;
    }
  }

  function afterLogin(destination) {
    if (ticketRoutes.has(destination)) window.location.hash = destination;
    returnTo = "";
  }
  accountLink?.addEventListener("click", () => { returnTo = ""; });

  previewOwnerLogin?.addEventListener("click", () => {
    if (!previewMode || viewer || emailAuth?.busy) return;
    returnTo = "";
    setViewer({ user: { id: previewOwnerId, user_metadata: { display_name: "Медведь" } } });
  });

  vkLogin?.addEventListener("click", async () => {
    if (authBusy || viewer || emailAuth?.busy) return;
    if (previewMode) {
      setViewer({ user: { id: "local-preview", app_metadata: { medved_provider: "vk" }, user_metadata: { display_name: "Тестовый пользователь" } } });
      afterLogin(returnTo);
      return;
    }
    if (!client || !vkSettings) return;
    authBusy = true;
    updateAuthButtons();
    notice(authStatus, "Открываем VK ID…");
    try {
      const state = base64Url(crypto.getRandomValues(new Uint8Array(32)));
      const codeVerifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codeVerifier));
      const authorize = new URL("https://id.vk.ru/authorize");
      authorize.search = new URLSearchParams({
        response_type: "code",
        client_id: vkSettings.appId,
        redirect_uri: vkSettings.redirectUri,
        code_challenge_method: "s256",
        code_challenge: base64Url(new Uint8Array(digest)),
        state,
      });
      window.sessionStorage.setItem(vkAttemptKey, JSON.stringify({ state, codeVerifier, returnTo, createdAt: Date.now() }));
      window.location.assign(authorize);
    } catch {
      notice(authStatus, "Не удалось открыть VK ID. Попробуйте ещё раз.", true);
    } finally {
      authBusy = false;
      updateAuthButtons();
    }
  });

  async function completeVkLogin() {
    const stored = window.sessionStorage.getItem(vkAttemptKey);
    window.sessionStorage.removeItem(vkAttemptKey);
    const attempt = JSON.parse(stored);
    const { code, device_id, state, error } = authCallback;
    if (!attempt || !state || state !== attempt.state ||
        !Number.isFinite(attempt.createdAt) || Date.now() - attempt.createdAt > vkAttemptLifetime) {
      notice(authStatus, "Сеанс входа устарел. Откройте VK ID заново.", true);
      return;
    }
    if (error || typeof code !== "string" || !code || typeof device_id !== "string" || !device_id) {
      notice(authStatus, "Вход через VK ID не завершён. Попробуйте ещё раз.", true);
      return;
    }

    notice(authStatus, "Завершаем вход через VK ID…");
    const response = await fetch(vkSettings.exchange, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      headers: { "content-type": "application/json", apikey: config.publishableKey },
      body: JSON.stringify({ code, device_id, state, code_verifier: attempt.codeVerifier }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error("VK sign-in failed");
    const { access_token, refresh_token } = await response.json();
    if (typeof access_token !== "string" || !access_token || typeof refresh_token !== "string" || !refresh_token) {
      throw new Error("Invalid session");
    }
    const { data, error: sessionError } = await client.auth.setSession({ access_token, refresh_token });
    if (sessionError || !data.session) throw new Error("Invalid session");
    setViewer(data.session);
    notice(authStatus, "");
    afterLogin(attempt.returnTo);
  }

  async function beginOwnerSignIn() {
    if (!client || authBusy || viewer) return;
    authBusy = true;
    updateAuthButtons();
    notice(authStatus, "Открываем GitHub…");
    try {
      await ownerSettings.signIn(client);
    } catch {
      notice(authStatus, "Не удалось открыть GitHub. Попробуйте ещё раз.", true);
    } finally {
      authBusy = false;
      updateAuthButtons();
    }
  }
  ownerLogin?.addEventListener("click", beginOwnerSignIn);

  document.querySelector("[data-signout]").addEventListener("click", async (event) => {
    if (previewMode) {
      setViewer(null);
      return;
    }
    if (!client) return;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw error;
      setViewer(null);
    } catch {
      notice(threadStatus, "Не удалось выйти. Попробуйте ещё раз.", true);
    } finally {
      button.disabled = false;
    }
  });

  function clearImages() {
    for (const url of imageUrls) URL.revokeObjectURL(url);
    imageUrls.clear();
  }

  function syncTicketFields(form) {
    const kind = form.elements.kind.value;
    const device = form.querySelector("[data-ticket-device]");
    const attachment = form.querySelector("[data-ticket-attachment]");
    device.hidden = device.disabled = kind !== "wish";
    attachment.hidden = attachment.disabled = kind !== "bug";
    for (const context of ticketContexts) context.hidden = context.dataset.ticketRoute !== kind;
    ticketIntro.hidden = Boolean(kind);
    ticketAlternatives.hidden = kind === "wish";
  }

  function showTicketRoute() {
    const hash = window.location.hash;
    if (!ticketRoutes.has(hash)) return;
    const kind = ticketRoutes.get(hash);
    if (ticketForm.elements.kind.value !== kind && !ticketForm.dataset.busy) {
      notice(ticketForm.querySelector("[data-ticket-status]"), "");
    }
    ticketForm.elements.kind.value = kind;
    const back = hash === "#requests" ? ["#collection", "К заявкам на добавление"]
      : hash === "#new-ticket" ? ["#account", "Мои обращения"] : ["#help", "К разделу «Помощь»"];
    ticketBack.href = back[0];
    ticketBack.textContent = back[1];
    syncTicketFields(ticketForm);
  }

  function resetTicketForm(form) {
    form.reset();
    form.elements.kind.value = ticketRoutes.get(window.location.hash) ?? "";
    syncTicketFields(form);
  }

  function setViewer(session) {
    const user = session?.user ?? null;
    if (viewer?.id === user?.id) return;
    viewer = user;
    isOwner = previewMode && user?.id === previewOwnerId;
    notificationEmail?.setAccount(user, client);
    updateAuthButtons();
    guest.hidden = Boolean(user);
    member.hidden = !user;
    if (newTicket) newTicket.hidden = !user || isOwner;
    if (accountLink) accountLink.textContent = user ? (isOwner ? "Обращения" : "Мои обращения") : "Войти";
    accountName.textContent = user?.user_metadata?.display_name || "Личный кабинет";
    if (ticketForm) {
      const form = ticketForm;
      form.querySelector("[data-ticket-fields]").disabled = !user || isOwner;
      form.querySelector("[data-ticket-auth-prompt]").hidden = Boolean(user);
      notice(form.querySelector("[data-ticket-status]"), "");
      if (!user) resetTicketForm(form);
    }
    inboxRequest++;
    nextOffset = 0;
    threads.clear();
    clearImages();
    threadList.replaceChildren();
    more.hidden = true;
    if (user) void loadThreads();
  }

  if (ticketForm) {
    const form = ticketForm;
    showTicketRoute();
    window.addEventListener("hashchange", showTicketRoute);
    form.elements.kind.addEventListener("change", () => syncTicketFields(form));
    form.querySelector("[data-ticket-auth-prompt]").addEventListener("click", () => {
      const hash = window.location.hash;
      returnTo = ticketRoutes.has(hash) ? hash : "#new-ticket";
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if ((!previewMode && !client) || !viewer || isOwner || form.dataset.busy === "true") return;
      const status = form.querySelector("[data-ticket-status]");
      const title = form.elements.title.value.trim();
      const body = form.elements.body.value.trim();
      const kind = form.elements.kind.value;
      if (!Object.hasOwn(ticketLabels, kind)) {
        notice(status, "Выберите тип обращения.", true);
        return;
      }
      const screenshot = kind === "bug" ? form.elements.screenshot.files[0] : null;
      if (!title || !body) {
        notice(status, "Заполните тему и описание.", true);
        return;
      }
      let device = {};
      if (kind === "wish") {
        device = readDeviceFields(form.elements.device_category.value, form.elements.dns_url.value);
        if (!device) {
          notice(status, "Выберите категорию и вставьте ссылку на карточку товара на dns-shop.ru.", true);
          return;
        }
      }
      const extension = screenshot && mimeExtensions.get(screenshot.type);
      if (screenshot && (!extension || !screenshot.size || screenshot.size > maxAttachmentSize)) {
        notice(status, "Прикрепите PNG, JPG или WebP размером до 5 МБ.", true);
        return;
      }

      if (previewMode) {
        const id = String(nextPreviewTicketId++);
        previewTickets.unshift({
          id, kind, title, body,
          created_at: new Date().toISOString(), previewAttachment: screenshot, medved_replies: [],
          ...device, manual_fund_goal: null, raised_amount: 0,
        });
        resetTicketForm(form);
        if (kind === "wish") {
          notice(status, "Заявка появилась во вкладке «Заявки на добавление».");
          void loadDeviceRequests();
        } else {
          notice(status, "Пробное обращение добавлено в личный кабинет.");
        }
        void loadThreads();
        return;
      }

      const userId = viewer.id;
      const id = crypto.randomUUID();
      const path = screenshot ? `${userId}/${id}.${extension}` : null;
      const fields = form.querySelector("[data-ticket-fields]");
      form.dataset.busy = "true";
      fields.disabled = true;
      notice(status, "Отправляем обращение…");
      let uploaded = false;
      try {
        if (path) {
          const { error } = await client.storage.from("medved-screenshots").upload(path, screenshot, {
            cacheControl: "0", contentType: screenshot.type, upsert: false,
          });
          if (error) throw error;
          uploaded = true;
        }
        if (viewer?.id !== userId) return;
        const { error } = await client.from("medved_threads").insert({ id, kind, title, body, attachment_path: path, ...device });
        if (error) throw error;
        if (viewer?.id !== userId) return;
        resetTicketForm(form);
        if (kind === "wish") {
          void loadDeviceRequests();
          notice(status, "Заявка появилась во вкладке «Заявки на добавление».");
        } else {
          notice(status, "Обращение отправлено. Ответ появится в личном кабинете.");
        }
        void loadThreads();
      } catch {
        if (viewer?.id === userId) {
          if (uploaded) void client.storage.from("medved-screenshots").remove([path]).catch(() => {});
          notice(status, "Не удалось отправить обращение. Попробуйте ещё раз.", true);
        }
      } finally {
        fields.disabled = !viewer || isOwner;
        delete form.dataset.busy;
      }
    });
  }

  function showAttachment(thread, article) {
    const button = node("button", "button button-outline", "Показать скриншот");
    button.type = "button";
    const status = node("p", "support-status");
    status.setAttribute("role", "status");
    button.addEventListener("click", async () => {
      button.disabled = true;
      const userId = viewer?.id;
      try {
        const { data, error } = previewMode
          ? { data: thread.previewAttachment }
          : await client.storage.from("medved-screenshots").download(thread.attachment_path);
        if (error || !data?.size || data.size > maxAttachmentSize || !mimeExtensions.has(data.type)) throw new Error("Unavailable image");
        if (viewer?.id !== userId || !button.isConnected) return;
        const image = node("img", "support-attachment");
        image.alt = `Скриншот к обращению «${thread.title}»`;
        image.src = URL.createObjectURL(data);
        imageUrls.add(image.src);
        button.replaceWith(image);
      } catch {
        if (!button.isConnected) return;
        notice(status, "Не удалось открыть скриншот.", true);
        button.disabled = false;
      }
    });
    article.append(button, status);
  }

  function addEditForm(thread, article, actions, { heading, description, deviceDetails }) {
    const ownerEdit = isOwner && thread.kind === "wish";
    const edit = node("button", "button button-small button-outline", "Редактировать");
    const form = node("form", "support-edit-form");
    const title = node("input");
    const body = node("textarea");
    const titleLabel = node("label", "", ownerEdit ? "Название устройства" : "Тема");
    const bodyLabel = node("label", "", "Описание");
    const formActions = node("div", "support-thread-actions");
    const save = node("button", "button button-small button-solid", "Сохранить");
    const cancel = node("button", "button button-small button-outline", "Отмена");
    const status = node("p", "support-status");
    const controls = [title, body, save, cancel];
    edit.type = cancel.type = "button";
    save.type = "submit";
    title.type = "text";
    title.maxLength = 120;
    body.maxLength = 4000;
    body.rows = 5;
    title.required = body.required = true;
    title.setAttribute("spellcheck", "true");
    body.setAttribute("spellcheck", "true");
    status.setAttribute("role", "status");
    form.hidden = true;
    edit.setAttribute("aria-expanded", "false");
    titleLabel.append(title);
    bodyLabel.append(body);
    form.append(titleLabel, bodyLabel);
    let category, dnsUrl;
    if (ownerEdit) {
      category = node("select");
      category.setAttribute("name", "device_category");
      category.required = true;
      const empty = node("option", "", "Выберите категорию");
      empty.value = "";
      empty.disabled = true;
      category.append(empty);
      for (const [value, label] of deviceTypes) {
        const option = node("option", "", label);
        option.value = value;
        category.append(option);
      }
      dnsUrl = node("input");
      dnsUrl.type = "url";
      dnsUrl.setAttribute("name", "dns_url");
      dnsUrl.setAttribute("spellcheck", "false");
      dnsUrl.maxLength = 2048;
      dnsUrl.required = true;
      const categoryLabel = node("label", "", "Категория устройства");
      const urlLabel = node("label", "", "Ссылка на товар в DNS");
      categoryLabel.append(category);
      urlLabel.append(dnsUrl);
      form.append(categoryLabel, urlLabel);
      controls.push(category, dnsUrl);
    }
    formActions.append(save, cancel);
    form.append(formActions, status);
    actions.append(edit);
    article.append(form);

    edit.addEventListener("click", () => {
      if (!form.hidden) return;
      title.value = thread.title;
      body.value = thread.body;
      if (ownerEdit) {
        category.value = thread.device_category ?? "";
        dnsUrl.value = thread.dns_url ?? "";
      }
      notice(status, "");
      form.hidden = false;
      edit.setAttribute("aria-expanded", "true");
      title.focus();
    });
    function closeEditor() {
      form.hidden = true;
      edit.setAttribute("aria-expanded", "false");
      edit.focus();
    }
    cancel.addEventListener("click", closeEditor);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const userId = viewer?.id;
      if (!userId || isOwner !== ownerEdit || form.hidden || article.dataset.busy) return;
      const updated = { title: title.value.trim(), body: body.value.trim() };
      if (!updated.title || !updated.body || updated.title.length > 120 || updated.body.length > 4000) {
        notice(status, "Проверьте тему и описание.", true);
        return;
      }
      if (ownerEdit) {
        const device = readDeviceFields(category.value, dnsUrl.value);
        if (!device) {
          notice(status, "Выберите категорию и вставьте ссылку на карточку товара на dns-shop.ru.", true);
          return;
        }
        Object.assign(updated, device);
      }
      article.dataset.busy = "true";
      for (const control of controls) control.disabled = true;
      try {
        if (!previewMode) {
          const { error } = ownerEdit
            ? await client.rpc("medved_edit_device_request", {
              p_thread_id: thread.id, p_title: updated.title, p_body: updated.body,
              p_device_category: updated.device_category, p_dns_url: updated.dns_url,
            })
            : await client.from("medved_threads").update(updated).eq("id", thread.id).select("id").single();
          if (error) throw error;
        }
        if (viewer?.id !== userId) return;
        Object.assign(thread, updated);
        if (thread.device_category) void loadDeviceRequests();
        if (article.isConnected) {
          heading.textContent = thread.title;
          description.textContent = thread.body;
          if (ownerEdit) {
            const wasIncomplete = deviceDetails.hidden;
            showThreadDevice(thread, deviceDetails);
            if (wasIncomplete) addDeviceFundForm(thread, article, actions);
          }
          closeEditor();
          notice(threadStatus, "Изменения сохранены.");
        } else {
          void loadThreads();
        }
      } catch {
        notice(status, "Не удалось сохранить изменения.", true);
      } finally {
        delete article.dataset.busy;
        for (const control of controls) control.disabled = false;
      }
    });
  }

  function addDeleteAction(thread, article, actions) {
    const button = node("button", "button button-small button-outline", "Удалить");
    button.type = "button";
    actions.append(button);
    button.addEventListener("click", async () => {
      const userId = viewer?.id;
      if (!userId || (!isOwner && thread.medved_replies.length) || article.dataset.busy) return;
      const question = isOwner ? "Удалить обращение вместе с ответами и вложениями?" : "Удалить это обращение?";
      if (!window.confirm(question)) return;
      article.dataset.busy = "true";
      button.disabled = true;
      let cleanupFailed = false;
      try {
        if (previewMode) {
          const index = previewTickets.indexOf(thread);
          if (index >= 0) previewTickets.splice(index, 1);
          if (thread.fundQrImage) URL.revokeObjectURL(thread.fundQrImage);
        } else {
          const { data, error } = await client.from("medved_threads").delete().eq("id", thread.id)
            .select("id,attachment_path,fund_qr_path").single();
          if (error) throw error;
          if (data.attachment_path) {
            try {
              const { error: storageError } = await client.storage.from("medved-screenshots").remove([data.attachment_path]);
              cleanupFailed = Boolean(storageError);
            } catch {
              cleanupFailed = true;
            }
          }
          if (data.fund_qr_path && !(await removeFundQr(data.fund_qr_path))) cleanupFailed = true;
        }
        if (viewer?.id !== userId) return;
        if (thread.device_category) void loadDeviceRequests();
        const refreshed = await loadThreads();
        if (viewer?.id === userId && (cleanupFailed || (refreshed && threads.size))) {
          notice(threadStatus, cleanupFailed ? "Обращение удалено. Удалить все вложения не удалось." : "Обращение удалено.", cleanupFailed);
        }
      } catch (error) {
        if (viewer?.id !== userId) return;
        if (error?.code === "PGRST116" || error?.code === "42501") await loadThreads();
        if (viewer?.id !== userId) return;
        const answered = !isOwner && threads.get(thread.id)?.medved_replies.length;
        notice(threadStatus, answered ? "Удалить обращение можно только до ответа разработчика." : "Не удалось удалить обращение.", true);
      } finally {
        delete article.dataset.busy;
        button.disabled = false;
      }
    });
  }

  function addReplyForm(thread, article, actions) {
    const form = node("form", "support-reply-form");
    const open = node("button", "button button-small button-solid", "Ответить");
    const label = node("label", "", "Ответ от Медведя");
    const message = node("textarea");
    const submit = node("button", "button button-small button-solid", "Ответить как Медведь");
    const status = node("p", "support-status");
    status.setAttribute("role", "status");
    message.rows = 3;
    message.maxLength = 4000;
    message.required = true;
    message.setAttribute("spellcheck", "true");
    submit.type = "submit";
    open.type = "button";
    open.setAttribute("aria-expanded", "false");
    form.hidden = true;
    label.append(message);
    form.append(label, submit, status);
    actions.append(open);
    open.addEventListener("click", () => {
      form.hidden = !form.hidden;
      open.setAttribute("aria-expanded", String(!form.hidden));
      if (!form.hidden) message.focus();
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const body = message.value.trim();
      if (!isOwner || !body || body.length > 4000 || form.hidden || article.dataset.busy) return;
      article.dataset.busy = "true";
      submit.disabled = true;
      try {
        if (previewMode) {
          thread.medved_replies.push({ body, created_at: new Date().toISOString(), author_name: "Медведь" });
        } else {
          const { error } = await client.rpc("medved_reply", { p_thread_id: thread.id, p_body: body });
          if (error) throw error;
        }
        void loadThreads();
      } catch {
        notice(status, "Не удалось отправить ответ. Попробуйте ещё раз.", true);
      } finally {
        delete article.dataset.busy;
        submit.disabled = false;
      }
    });
    article.append(form);
  }

  function addDeviceFundForm(thread, article, actions) {
    const form = node("form", "support-edit-form device-fund-form");
    const open = node("button", "button button-small button-outline", "Настроить сбор");
    const goal = node("input");
    const raised = node("input");
    const qrInput = node("input");
    const removeQr = node("input");
    const goalLabel = node("label", "", "Цель сбора, ₽");
    const raisedLabel = node("label", "", "Уже собрано, ₽");
    const qrLabel = node("label", "", "QR-код для перевода");
    const qrPreview = node("div");
    const removeLabel = node("label", "device-fund-qr-remove");
    const save = node("button", "button button-small button-solid", "Сохранить сбор");
    const formActions = node("div", "support-thread-actions");
    const status = node("p", "support-status");
    const invalidQr = "Прикрепите QR-код в PNG, JPG или WebP размером до 1 МБ.";
    let pastedQr = null;
    let draftQrUrl = null;
    open.type = "button";
    open.setAttribute("aria-expanded", "false");
    form.hidden = true;
    goal.type = raised.type = "number";
    goal.min = "1";
    raised.min = "0";
    goal.max = raised.max = "1000000000";
    goal.step = raised.step = "1";
    goal.value = thread.manual_fund_goal ?? "";
    raised.value = thread.raised_amount ?? 0;
    raised.required = true;
    qrInput.type = "file";
    qrInput.accept = [...mimeExtensions.keys()].join(",");
    qrInput.setAttribute("name", "fund_qr");
    removeQr.type = "checkbox";
    removeQr.setAttribute("name", "remove_fund_qr");
    save.type = "submit";
    status.setAttribute("role", "status");
    goalLabel.append(goal);
    raisedLabel.append(raised);
    qrLabel.append(qrInput, node("small", "support-muted", "Вставьте изображение через Ctrl+V или выберите файл. PNG, JPG или WebP до 1 МБ."));
    removeLabel.append(removeQr, node("span", "", "Убрать QR-код из сбора"));
    formActions.append(save);
    form.append(goalLabel, raisedLabel, qrLabel, qrPreview, removeLabel, formActions, status);
    actions.append(open);
    article.append(form);

    function showQrPreview(file = null) {
      if (draftQrUrl) {
        URL.revokeObjectURL(draftQrUrl);
        imageUrls.delete(draftQrUrl);
      }
      draftQrUrl = file ? URL.createObjectURL(file) : null;
      if (draftQrUrl) imageUrls.add(draftQrUrl);
      const savedUrl = fundQrUrl(thread);
      removeLabel.hidden = !savedUrl && !draftQrUrl;
      const url = draftQrUrl || (!removeQr.checked && savedUrl);
      const description = draftQrUrl ? "QR-код перед сохранением" : "QR-код для перевода";
      qrPreview.replaceChildren(...(url ? [fundQrPicture(url, description)] : []));
    }
    showQrPreview();
    qrInput.addEventListener("change", () => {
      pastedQr = null;
      const file = qrInput.files[0];
      if (file) removeQr.checked = false;
      const validFile = fundQrExtension(file) ? file : null;
      showQrPreview(validFile);
      notice(status, file && !validFile ? invalidQr : "", Boolean(file && !validFile));
    });
    removeQr.addEventListener("change", () => {
      if (removeQr.checked) {
        qrInput.value = "";
        pastedQr = null;
        if (!fundQrUrl(thread)) removeQr.checked = false;
      }
      showQrPreview();
      notice(status, "");
    });
    form.addEventListener("paste", (event) => {
      if (!isOwner || form.hidden || article.dataset.busy) return;
      const file = event.clipboardData?.files[0];
      if (!file) return;
      event.preventDefault();
      if (!fundQrExtension(file)) {
        notice(status, invalidQr, true);
        return;
      }
      qrInput.value = "";
      pastedQr = file;
      removeQr.checked = false;
      showQrPreview(file);
      notice(status, "QR-код вставлен. Нажмите «Сохранить сбор».");
    });
    open.addEventListener("click", () => {
      form.hidden = !form.hidden;
      open.setAttribute("aria-expanded", String(!form.hidden));
      if (!form.hidden) goal.focus();
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const ownerId = viewer?.id;
      if (!ownerId || !isOwner || form.hidden || article.dataset.busy) return;
      const fundGoal = goal.value === "" ? null : Number(goal.value);
      const collected = Number(raised.value);
      if ((fundGoal !== null && (!Number.isInteger(fundGoal) || fundGoal < 1 || fundGoal > Number(goal.max))) ||
          raised.value === "" || !Number.isInteger(collected) || collected < 0 || collected > Number(raised.max)) {
        notice(status, "Укажите суммы в целых рублях.", true);
        return;
      }
      const qrFile = pastedQr ?? qrInput.files[0];
      const extension = fundQrExtension(qrFile);
      if (qrFile && !extension) {
        notice(status, invalidQr, true);
        return;
      }
      const replaceQr = Boolean(qrFile || removeQr.checked);
      const qrPath = qrFile && !previewMode ? `${thread.id}/${crypto.randomUUID()}.${extension}` : null;
      const controls = [goal, raised, qrInput, removeQr, save];
      let saved = false;
      let cleanupFailed = false;
      article.dataset.busy = "true";
      for (const control of controls) control.disabled = true;
      notice(status, "Сохраняем сбор…");
      try {
        if (!previewMode) {
          if (qrPath) {
            const { error } = await client.storage.from(fundQrBucket).upload(qrPath, qrFile, {
              cacheControl: "0", contentType: qrFile.type, upsert: false,
            });
            if (error) throw error;
          }
          if (viewer?.id !== ownerId) return;
          const { data: previousQrPath, error } = await client.rpc("medved_set_device_fund_details", {
            p_thread_id: thread.id, p_goal: fundGoal, p_raised_amount: collected,
            p_replace_qr: replaceQr, p_qr_path: qrPath,
          });
          if (error) throw error;
          saved = true;
          if (previousQrPath) cleanupFailed = !(await removeFundQr(previousQrPath));
        }
        if (viewer?.id !== ownerId) return;
        if (replaceQr) {
          if (previewMode) {
            const previewUrl = qrFile ? URL.createObjectURL(qrFile) : null;
            if (thread.fundQrImage) URL.revokeObjectURL(thread.fundQrImage);
            thread.fundQrImage = previewUrl;
          } else {
            thread.fund_qr_path = qrPath;
          }
        }
        thread.manual_fund_goal = fundGoal;
        thread.raised_amount = collected;
        if (article.isConnected) {
          qrInput.value = "";
          pastedQr = null;
          removeQr.checked = false;
          showQrPreview();
          notice(status, cleanupFailed ? "Сбор сохранён. Удалить прежний QR-код из хранилища не удалось." : "Сбор сохранён.", cleanupFailed);
        } else {
          void loadThreads();
        }
        void loadDeviceRequests();
      } catch {
        if (viewer?.id === ownerId) notice(status, "Не удалось сохранить сбор.", true);
      } finally {
        if (qrPath && !saved) void removeFundQr(qrPath);
        delete article.dataset.busy;
        for (const control of controls) control.disabled = false;
      }
    });
  }

  function drawThreads() {
    clearImages();
    const cards = [...threads.values()].map((thread) => {
      const article = node("article", "support-thread");
      const heading = node("h3", "", thread.title);
      const description = node("p", "support-thread-body", thread.body);
      article.append(
        node("p", "support-thread-meta", `${ticketLabels[thread.kind]} · ${dateFormat.format(new Date(thread.created_at))}`),
        heading,
        description,
      );
      const deviceDetails = thread.kind === "wish" ? node("div") : null;
      if (deviceDetails) {
        showThreadDevice(thread, deviceDetails);
        article.append(deviceDetails);
      }
      if (thread.attachment_path || thread.previewAttachment) showAttachment(thread, article);
      for (const reply of [...thread.medved_replies].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
        const replyCard = node("div", "support-reply");
        replyCard.append(node("strong", "", reply.author_name), node("p", "support-thread-body", reply.body));
        article.append(replyCard);
      }
      const actions = node("div", "support-thread-actions");
      article.append(actions);
      if (isOwner) addReplyForm(thread, article, actions);
      if (!isOwner || deviceDetails) addEditForm(thread, article, actions, { heading, description, deviceDetails });
      if (isOwner || thread.medved_replies.length === 0) addDeleteAction(thread, article, actions);
      if (isOwner && deviceDetails && !deviceDetails.hidden) addDeviceFundForm(thread, article, actions);
      return article;
    });
    threadList.replaceChildren(...cards);
  }

  async function loadThreads(append = false) {
    if (!viewer) return;
    const request = ++inboxRequest;
    const offset = append ? nextOffset : 0;
    const previewOwner = previewMode && viewer.id === previewOwnerId;
    more.disabled = true;
    notice(threadStatus, "Загружаем обращения…");
    try {
      const [role, result] = await Promise.all([
        ownerSettings ? client.rpc("medved_is_owner") : { data: previewOwner },
        previewMode
          ? { data: previewTickets.filter(ticket => previewOwner || !ticket.previewCampaign).slice(offset, offset + pageSize) }
          : client.from("medved_threads")
            .select("id,kind,title,body,created_at,attachment_path,device_category,dns_url,manual_fund_goal,raised_amount,fund_qr_path,medved_replies(body,created_at,author_name)")
            .order("created_at", { ascending: false }).order("id", { ascending: false })
            .range(offset, offset + pageSize - 1),
      ]);
      if (request !== inboxRequest) return;
      if (role.error || result.error) throw role.error ?? result.error;
      isOwner = role.data === true;
      accountName.textContent = isOwner ? "Медведь" : viewer.user_metadata?.display_name || "Личный кабинет";
      if (accountLink) accountLink.textContent = isOwner ? "Обращения" : "Мои обращения";
      if (!append) threads.clear();
      for (const thread of result.data) threads.set(thread.id, thread);
      nextOffset = offset + result.data.length;
      more.hidden = result.data.length < pageSize;
      drawThreads();
      notice(threadStatus, threads.size ? "" : "Обращений пока нет.");
      return true;
    } catch {
      if (request === inboxRequest) notice(threadStatus, "Не удалось загрузить обращения. Попробуйте обновить список.", true);
    } finally {
      if (request === inboxRequest) more.disabled = false;
    }
  }

  more.addEventListener("click", () => void loadThreads(true));
  refresh?.addEventListener("click", () => void loadThreads());

  async function initialize() {
    if (previewMode) {
      notice(authStatus, "Локальный предпросмотр. Пробные обращения доступны до перезагрузки страницы.");
      vkLogin.textContent = "Войти как пользователь";
      previewOwnerLogin.hidden = false;
      document.querySelector("[data-signout]").textContent = "Сменить роль";
      updateAuthButtons();
      void loadDeviceRequests();
      return;
    }
    if (deviceList) {
      drawPublicDeviceRequests();
      notice(deviceStatus, "");
    }
    const usablePage = ownerSettings ? ownerSettings.isLocalPanel() : protocol === "https:";
    const validConfig = /^https:\/\/[a-z\d-]+\.supabase\.co\/?$/i.test(config.projectUrl ?? "") &&
      /^sb_publishable_[a-z\d_-]+$/i.test(config.publishableKey ?? "");
    if (!usablePage || !validConfig) {
      const locationMessage = ownerSettings
        ? "Откройте настройки через «Настройки владельца.cmd»."
        : "Вход доступен на опубликованной странице сайта.";
      notice(authStatus, !usablePage ? locationMessage : "Вход пока не подключён.");
      return;
    }
    try {
      await loadScript(vendorScript);
      client = window.supabase.createClient(config.projectUrl, config.publishableKey, {
        auth: ownerSettings
          ? ownerSettings.authOptions()
          : { storage: window.sessionStorage, storageKey: "medved-support-session", detectSessionInUrl: false, flowType: "pkce" },
      });
      void loadDeviceRequests();
      if (vkLogin) vkSettings = getVkSettings();
      authBusy = Boolean(authCallback);
      emailAuth?.connect(client.auth);
      client.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_IN" && emailAuth?.busy) return;
        if (!ownerSettings || event === "SIGNED_OUT") setTimeout(() => setViewer(session), 0);
      });
      if (ownerSettings) {
        const result = await ownerSettings.completeSignIn(client);
        if (result.message) notice(authStatus, result.message, true);
        else if (result.session) setViewer(result.session);
        else if (ownerSettings.consumeLaunchRequest()) await beginOwnerSignIn();
        return;
      }
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      setViewer(data.session);
      if (data.session) return;
      if (vkLogin && !vkSettings) notice(authStatus, "Вход через VK ID пока не подключён.");
      else if (authCallback) await completeVkLogin();
    } catch {
      notice(authStatus, authCallback ? "Не удалось войти через VK ID. Попробуйте ещё раз." : "Не удалось открыть аккаунт. Попробуйте ещё раз.", true);
    } finally {
      authBusy = false;
      updateAuthButtons();
    }
  }

  void initialize();
})();
