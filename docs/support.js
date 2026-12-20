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
  const deviceStatus = document.querySelector("[data-device-status]");
  const deviceHistory = document.querySelector("[data-device-history]");
  const ownerTabList = document.querySelector("[data-owner-tabs]");
  const ownerTabs = [...(ownerTabList?.querySelectorAll('[role="tab"]') ?? [])];
  const ownerPeopleView = document.querySelector("[data-owner-people-view]");
  const ownerPeopleList = document.querySelector("[data-owner-people]");
  const ownerPeopleStatus = document.querySelector("[data-owner-people-status]");
  const ownerPeopleMore = document.querySelector("[data-owner-people-more]");
  const ownerThreadView = document.querySelector("[data-owner-thread-view]");
  const ownerThreadPerson = document.querySelector("[data-owner-thread-person]");
  const ownerUnreadTotal = document.querySelector("[data-owner-unread-total]");
  const ownerFeatured = document.querySelector("[data-owner-featured]");
  const ownerFeaturedList = ownerFeatured?.querySelector("[data-owner-featured-list]");
  const ownerFeaturedStatus = ownerFeatured?.querySelector("[data-owner-featured-status]");
  const activeDevices = {
    completed: false, rows: new Map(), cursor: null,
    list: document.querySelector("[data-device-list]"), more: document.querySelector("[data-device-more]"),
  };
  const completedDevices = {
    completed: true, rows: new Map(), cursor: null,
    list: document.querySelector("[data-completed-device-list]"), more: document.querySelector("[data-completed-device-more]"),
  };
  const deviceTypes = new Map([
    ["keyboard", "Клавиатура"],
    ["headphones", "Наушники"],
    ["mouse", "Мышь"],
    ["other", "Другое устройство"],
  ]);
  const deviceStates = new Map([
    ["approved", "Одобрена"],
    ["in_development", "В разработке"],
    ["testing", "Тестирование"],
    ["added", "Добавлено"],
  ]);
  const fundNumber = new Intl.NumberFormat("ru-RU");
  const mimeExtensions = new Map([["image/png", "png"], ["image/jpeg", "jpg"], ["image/webp", "webp"]]);
  const ticketLabels = { question: "Вопрос", wish: "Заявка на добавление", bug: "Сообщение о баге" };
  const maxAttachmentSize = 5 * 1024 * 1024;
  const fundQrBucket = "medved-fund-qr";
  const maxFundQrSize = 1024 * 1024;
  const pageSize = 25;
  const threads = new Map();
  const ownerPeople = new Map();
  const ownerProfiles = new Map();
  const featuredByProduct = new Map(featuredCampaigns.map(campaign => [dnsProductId(campaign.dns_url), campaign]));
  let completedCampaigns = new Set();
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
  let ownerPeopleRequest = 0;
  let nextOwnerPeopleOffset = 0;
  let ownerDirectoryPageRead = false;
  let ownerDirectoryComplete = false;
  let selectedOwnerPerson = null;
  let openOwnerDirectory;
  let ownerUnread = { total: 0, by_user: {} };
  let ownerUnreadRequest = 0;
  let ownerUnreadTimer;
  let ownerUnreadUnavailable = false;
  let deviceRequest = 0;
  let legacyDeviceRequests = false;
  let featuredLoading = false;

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

  function completionPath(value) {
    try {
      const base = new URL(config.siteUrl);
      const url = new URL(value, base);
      if (url.protocol !== "https:" || url.origin !== base.origin || url.username || url.password) return null;
      return `${url.pathname}${url.search}${url.hash}`;
    } catch {
      return null;
    }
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
    const meta = node("p", "device-request-meta", category);
    const state = deviceStates.get(request.request_status);
    if (state) meta.append(" · ", node("span", "device-request-state", state));
    details.append(meta, node("h3", "", request.title), link, fund);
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

  function completedDeviceCard(request) {
    const category = deviceTypes.get(request.device_category);
    const card = node("article", "info-card device-request");
    card.append(node("p", "device-request-meta", category), node("h4", "", request.title),
      node("p", "device-request-summary", request.completion_summary));
    const url = request.completion_url && completionPath(request.completion_url);
    if (url) {
      const link = node("a", "text-link", "Подробнее о поддержке");
      link.href = `.${url}`;
      card.append(link);
    }
    return card;
  }

  function currentDeviceRequests() {
    if (previewMode) return [...activeDevices.rows.values()];
    const featured = new Map(featuredByProduct);
    const otherRequests = [];
    for (const product of completedCampaigns) featured.delete(product);
    for (const request of activeDevices.rows.values()) {
      const product = dnsProductId(request.dns_url);
      if (completedCampaigns.has(product)) continue;
      const campaign = featuredByProduct.get(product);
      if (!campaign) {
        otherRequests.push(request);
        continue;
      }
      if (featured.get(product) !== campaign || !deviceTypes.has(request.device_category)) continue;
      if (!Number.isInteger(request.goal) || request.goal <= 0) {
        featured.set(product, { ...campaign, request_status: request.request_status });
        continue;
      }

      const useBundledPayment = !request.fund_qr_path && (request.raised_amount ?? 0) < request.goal;
      featured.set(product, {
        ...request,
        fundDescription: campaign.fundDescription,
        fundQrImage: useBundledPayment ? campaign.fundQrImage : undefined,
        fundPaymentUrl: useBundledPayment ? campaign.fundPaymentUrl : undefined,
      });
    }
    return [...featured.values(), ...otherRequests];
  }

  function readDevicePage(completed, cursor = null, products = null) {
    if (legacyDeviceRequests) {
      return completed ? { data: [] } : client.rpc("medved_device_requests", {
        p_limit: pageSize, p_after: cursor?.id ?? null, p_before: cursor?.created_at ?? null,
      });
    }
    return client.rpc("medved_device_requests_by_status", {
      p_completed: completed, p_limit: pageSize,
      p_before_id: cursor?.id ?? null, p_before_at: cursor?.created_at ?? null,
      ...(products ? { p_product_ids: products } : {}),
    });
  }

  async function loadDeviceRequests(appendTo = null) {
    if (!activeDevices.list || (!previewMode && !client)) return;
    const request = ++deviceRequest;
    const pages = appendTo ? [appendTo] : [activeDevices, completedDevices];
    for (const page of [activeDevices, completedDevices]) if (page.more) page.more.disabled = true;
    try {
      const products = [...featuredByProduct.keys()];
      let results;
      if (previewMode) {
        const published = previewTickets.filter((ticket) => ticket.device_category &&
          (ticket.request_status || ticket.manual_fund_goal > 0));
        results = pages.map((page) => ({ data: published.filter((ticket) =>
          (ticket.request_status === "added") === page.completed).map((ticket) => ({ ...ticket, goal: ticket.manual_fund_goal })) }));
      } else {
        const pending = pages.map((page) => readDevicePage(page.completed, appendTo ? page.cursor : null));
        if (!appendTo) pending.push(readDevicePage(true, null, products));
        results = await Promise.all(pending);
        if (request !== deviceRequest) return;
        if (!appendTo && results[0].error?.code === "PGRST202") {
          legacyDeviceRequests = true;
          results = [await readDevicePage(false), { data: [] }, { data: [] }];
        }
      }
      if (request !== deviceRequest) return;
      if (results.some((result) => result.error || !Array.isArray(result.data))) throw new Error("Unavailable device requests");
      if (!appendTo) completedCampaigns = new Set((results[2]?.data ?? []).map((item) => dnsProductId(item.dns_url)));
      pages.forEach((page, index) => {
        const { data } = results[index];
        if (!appendTo) page.rows.clear();
        for (const item of data) page.rows.set(item.id, item);
        page.cursor = data.at(-1) ?? null;
        if (page.more) page.more.hidden = previewMode || data.length < pageSize;
      });
      activeDevices.list.replaceChildren(...currentDeviceRequests().map(deviceCard).filter(Boolean));
      completedDevices.list?.replaceChildren(...[...completedDevices.rows.values()].map(completedDeviceCard));
      if (deviceHistory) deviceHistory.hidden = !completedDevices.rows.size;
      notice(deviceStatus, activeDevices.list.children.length ? "" : "Открытых заявок пока нет.");
    } catch {
      if (request === deviceRequest) notice(deviceStatus, "Не удалось загрузить заявки.", true);
    } finally {
      if (request === deviceRequest) {
        for (const page of [activeDevices, completedDevices]) if (page.more) page.more.disabled = false;
      }
    }
  }

  for (const page of [activeDevices, completedDevices]) page.more?.addEventListener("click", () => void loadDeviceRequests(page));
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

  function selectOwnerTab(activeTab) {
    if (!isOwner || !ownerTabs.includes(activeTab)) return;
    const activePanel = activeTab.getAttribute("aria-controls");
    for (const tab of ownerTabs) {
      const selected = tab === activeTab;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle("button-solid", selected);
      tab.classList.toggle("button-outline", !selected);
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
    }
    if (refresh) refresh.hidden = activePanel !== "owner-threads-panel";
    if (activePanel === ownerFeatured?.id) void loadOwnerFeaturedDevices();
    if (activePanel === "owner-users-panel") openOwnerDirectory?.();
  }

  ownerTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      selectOwnerTab(tab);
      if (tab !== ownerTabs[0] || !isOwner) return;
      if (selectedOwnerPerson) void markVisibleOwnerThreadsRead([...threads.keys()]);
      else void loadOwnerPeople();
    });
    tab.addEventListener("keydown", (event) => {
      const count = ownerTabs.length;
      const target = { ArrowRight: (index + 1) % count, ArrowLeft: (index + count - 1) % count, Home: 0, End: count - 1 }[event.key];
      if (!Number.isInteger(target)) return;
      event.preventDefault();
      ownerTabs[target].focus();
    });
  });

  function renderOwnerUnreadBadges() {
    if (!ownerUnreadTotal) return;
    function render(badge, count) {
      const visible = Number.isSafeInteger(count) && count > 0;
      badge.hidden = !visible;
      badge.textContent = visible ? String(count) : "";
      badge.title = visible ? `Непрочитанных обращений: ${count}` : "";
    }
    render(ownerUnreadTotal, ownerUnread.total);
    const tab = ownerUnreadTotal.closest("[role=tab]");
    if (ownerUnreadTotal.hidden) tab.removeAttribute("aria-description");
    else tab.setAttribute("aria-description", ownerUnreadTotal.title);
    for (const badge of member.querySelectorAll("[data-owner-unread-id]")) {
      render(badge, ownerUnread.by_user?.[badge.dataset.ownerUnreadId]);
      badge.setAttribute("aria-label", badge.title);
    }
  }

  async function refreshOwnerUnread() {
    if (!ownerUnreadTotal || !isOwner || !viewer || document.hidden || ownerUnreadUnavailable) return;
    const request = ++ownerUnreadRequest;
    try {
      const { data, error } = await client.rpc("medved_owner_unread_counts");
      if (request !== ownerUnreadRequest) return;
      if (error?.code === "PGRST202") ownerUnreadUnavailable = true;
      if (error || !data) return;
      ownerUnread = data;
      renderOwnerUnreadBadges();
    } catch {
      // Keep the last count and retry on the next refresh.
    }
  }

  async function markVisibleOwnerThreadsRead(ids) {
    if (!ownerUnreadTotal || !isOwner || !viewer || !selectedOwnerPerson || !ids.length ||
        ownerThreadView.closest("[hidden]") || document.hidden || ownerUnreadUnavailable) return;
    const reader = viewer;
    try {
      for (let offset = 0; offset < ids.length && viewer === reader; offset += pageSize) {
        const { error } = await client.rpc("medved_owner_mark_threads_read", { p_thread_ids: ids.slice(offset, offset + pageSize) });
        if (error) break;
      }
      if (viewer === reader) void refreshOwnerUnread();
    } catch {
      // A network error leaves the messages unread for the next visit.
    }
  }

  if (ownerUnreadTotal) document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    void refreshOwnerUnread();
    void markVisibleOwnerThreadsRead([...threads.keys()]);
  });

  function ownerPersonName(person) {
    return person.display_name || person.email || (person.vk_id ? `VK ID ${person.vk_id}` : `Пользователь …${person.user_id.slice(-8)}`);
  }

  async function lookupOwnerProfiles(ids, request) {
    if (ownerDirectoryComplete) return;
    async function readDirectory(search) {
      try {
        const { data, error } = await client.rpc("medved_owner_user_directory", { p_search: search, p_after: null });
        return !error && Array.isArray(data) ? data : null;
      } catch {
        return null;
      }
    }
    if (!ownerDirectoryPageRead) {
      const accounts = await readDirectory("");
      if (request !== ownerPeopleRequest || !accounts) return;
      for (const account of accounts) ownerProfiles.set(account.user_id, account);
      ownerDirectoryPageRead = true;
      ownerDirectoryComplete = accounts.length < pageSize;
    }
    if (ownerDirectoryComplete) return;
    const missing = ids.filter((id) => !ownerProfiles.has(id));
    for (let offset = 0; offset < missing.length; offset += 5) {
      if (request !== ownerPeopleRequest) return;
      const group = missing.slice(offset, offset + 5);
      const matches = await Promise.all(group.map(readDirectory));
      if (request !== ownerPeopleRequest) return;
      group.forEach((id, index) => {
        const account = matches[index]?.find((row) => row.user_id === id);
        if (account) ownerProfiles.set(id, account);
      });
    }
  }

  async function loadOwnerPeople(append = false) {
    if (!ownerPeopleList || !isOwner) return;
    const request = ++ownerPeopleRequest;
    const offset = append ? nextOwnerPeopleOffset : 0;
    ownerPeopleMore.disabled = true;
    notice(ownerPeopleStatus, "Загружаем авторов обращений…");
    try {
      const { data, error } = await client.from("medved_threads").select("user_id,created_at")
        .order("created_at", { ascending: false }).order("id", { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (request !== ownerPeopleRequest) return;
      if (error || !Array.isArray(data)) throw error ?? new Error("Unavailable thread authors");
      if (!append) ownerPeople.clear();
      for (const thread of data) {
        if (thread.user_id && !ownerPeople.has(thread.user_id)) ownerPeople.set(thread.user_id, thread.created_at);
      }
      if (ownerPeople.size) await lookupOwnerProfiles([...new Set(data.map((thread) => thread.user_id).filter(Boolean))], request);
      if (request !== ownerPeopleRequest) return;
      nextOwnerPeopleOffset = offset + data.length;
      ownerPeopleMore.hidden = data.length < pageSize;
      ownerPeopleList.replaceChildren(...[...ownerPeople].map(([id, lastThread]) => {
        const person = ownerProfiles.get(id) ?? { user_id: id };
        const title = ownerPersonName(person);
        const card = node("article", "support-thread");
        const details = [person.email && person.email !== title ? person.email : null,
          lastThread ? `Последнее обращение ${dateFormat.format(new Date(lastThread))}` : null].filter(Boolean);
        const actions = node("div", "support-thread-actions");
        const button = node("button", "button button-small button-outline", "Открыть обращения");
        button.type = "button";
        button.dataset.ownerPerson = id;
        button.setAttribute("aria-label", `Открыть обращения пользователя ${title}`);
        button.addEventListener("click", () => openOwnerUser(person));
        actions.append(button);
        const heading = node("h4", "", title);
        const unread = node("span", "owner-unread-count");
        unread.dataset.ownerUnreadId = id;
        unread.setAttribute("role", "img");
        unread.hidden = true;
        heading.append(unread);
        card.append(heading, node("p", "support-thread-meta", details.join(" · ")), actions);
        return card;
      }));
      renderOwnerUnreadBadges();
      void refreshOwnerUnread();
      notice(ownerPeopleStatus, ownerPeople.size ? "" : "Обращений пока нет.");
    } catch {
      if (request === ownerPeopleRequest) notice(ownerPeopleStatus, "Не удалось загрузить авторов. Нажмите «Обновить».", true);
    } finally {
      if (request === ownerPeopleRequest) ownerPeopleMore.disabled = false;
    }
  }

  function openOwnerUser(person) {
    if (!isOwner || !ownerThreadView || typeof person?.user_id !== "string" || !person.user_id) return;
    selectedOwnerPerson = person;
    selectOwnerTab(ownerTabs[0]);
    ownerPeopleView.hidden = true;
    ownerThreadView.hidden = false;
    ownerThreadPerson.textContent = ownerPersonName(person);
    ownerThreadPerson.focus();
    threads.clear();
    clearImages();
    threadList.replaceChildren();
    more.hidden = true;
    void loadThreads();
  }

  ownerPeopleMore?.addEventListener("click", () => void loadOwnerPeople(true));
  document.querySelector("[data-owner-thread-back]")?.addEventListener("click", () => {
    const personId = selectedOwnerPerson?.user_id;
    selectedOwnerPerson = null;
    inboxRequest++;
    ownerThreadView.hidden = true;
    ownerPeopleView.hidden = false;
    threads.clear();
    clearImages();
    threadList.replaceChildren();
    const previous = [...ownerPeopleList.querySelectorAll("button")].find((button) => button.dataset.ownerPerson === personId);
    (previous ?? ownerTabs[0])?.focus();
    if (!ownerPeople.size) void loadOwnerPeople();
  });

  function setViewer(session, ownerAuthorized = false) {
    const user = session?.user ?? null;
    if (viewer?.id === user?.id) return;
    viewer = user;
    isOwner = ownerAuthorized || (previewMode && user?.id === previewOwnerId);
    if (ownerUnreadTotal) {
      clearInterval(ownerUnreadTimer);
      ownerUnreadRequest++;
      ownerUnreadUnavailable = false;
      ownerUnread = { total: 0, by_user: {} };
      renderOwnerUnreadBadges();
      if (isOwner) {
        void refreshOwnerUnread();
        ownerUnreadTimer = window.setInterval(refreshOwnerUnread, 20000);
      }
    }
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
    ownerPeopleRequest++;
    nextOffset = 0;
    threads.clear();
    clearImages();
    threadList.replaceChildren();
    more.hidden = true;
    if (ownerPeopleView) {
      selectedOwnerPerson = null;
      ownerPeopleView.hidden = false;
      ownerThreadView.hidden = true;
      ownerPeople.clear();
      ownerProfiles.clear();
      ownerDirectoryPageRead = ownerDirectoryComplete = false;
      nextOwnerPeopleOffset = 0;
      ownerPeopleList.replaceChildren();
      ownerPeopleMore.hidden = true;
      notice(ownerPeopleStatus, "");
    }
    if (!user) openOwnerDirectory = undefined;
    if (ownerFeatured) {
      ownerFeaturedList.replaceChildren();
      notice(ownerFeaturedStatus, "");
      if (ownerTabList) {
        ownerTabList.hidden = !isOwner;
        ownerFeatured.hidden = true;
        if (isOwner) selectOwnerTab(ownerTabs[0]);
      } else {
        ownerFeatured.hidden = !isOwner;
        if (!isOwner) ownerFeatured.open = false;
        else if (ownerFeatured.open) void loadOwnerFeaturedDevices();
      }
    }
    if (user && ownerPeopleView) void loadOwnerPeople();
    else if (user) void loadThreads();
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
          notice(status, "Заявка отправлена. После проверки она появится во вкладке «Заявки на добавление».");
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
          notice(status, "Заявка отправлена. После проверки она появится во вкладке «Заявки на добавление».");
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
            if (wasIncomplete) {
              addDeviceFundForm(thread, article, actions);
              addDeviceStatusForm(thread, article, actions);
            }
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

  function showReplyEditDate(metadata, value) {
    metadata.hidden = !value;
    metadata.textContent = value ? `Изменено ${dateFormat.format(new Date(value))}` : "";
  }

  function addReplyEditor(reply, article, card, text, metadata) {
    const actions = node("div", "support-thread-actions");
    const edit = node("button", "button button-small button-outline", "Редактировать ответ");
    const form = node("form", "support-edit-form");
    const label = node("label", "", "Текст ответа");
    const message = node("textarea");
    const formActions = node("div", "support-thread-actions");
    const save = node("button", "button button-small button-solid", "Сохранить");
    const cancel = node("button", "button button-small button-outline", "Отмена");
    const status = node("p", "support-status");
    edit.type = cancel.type = "button";
    save.type = "submit";
    message.rows = 3;
    message.maxLength = 4000;
    message.required = true;
    edit.setAttribute("aria-expanded", "false");
    status.setAttribute("role", "status");
    form.hidden = true;
    actions.append(edit);
    label.append(message);
    formActions.append(save, cancel);
    form.append(label, formActions);
    card.append(actions, form, status);

    edit.addEventListener("click", () => {
      if (!form.hidden || article.dataset.busy) return;
      message.value = reply.body;
      notice(status, "");
      form.hidden = false;
      edit.setAttribute("aria-expanded", "true");
      message.focus();
    });
    function closeEditor() {
      form.hidden = true;
      edit.setAttribute("aria-expanded", "false");
      edit.focus();
    }
    cancel.addEventListener("click", () => {
      notice(status, "");
      closeEditor();
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const ownerId = viewer?.id;
      if (!ownerId || !isOwner || form.hidden || article.dataset.busy) return;
      const body = message.value.trim();
      if (!body || body.length > 4000) {
        notice(status, "Введите текст ответа до 4000 символов.", true);
        return;
      }
      if (body === reply.body) {
        closeEditor();
        return;
      }
      article.dataset.busy = "true";
      save.disabled = cancel.disabled = message.disabled = true;
      notice(status, "Сохраняем ответ…");
      try {
        let updated = { body, edited_at: new Date().toISOString() };
        if (!previewMode) {
          const { data, error } = await client.rpc("medved_edit_reply", {
            p_reply_id: reply.id, p_body: body, p_expected_edited_at: reply.edited_at ?? null,
          });
          if (error) throw error;
          updated = Array.isArray(data) ? data[0] : data;
          if (updated?.id !== reply.id || typeof updated.body !== "string" || !updated.edited_at) {
            throw new Error("Missing updated reply");
          }
        }
        if (viewer?.id !== ownerId || !isOwner) return;
        reply.body = updated.body;
        reply.edited_at = updated.edited_at;
        text.textContent = reply.body;
        showReplyEditDate(metadata, reply.edited_at);
        closeEditor();
        notice(status, "Ответ изменён.");
      } catch (error) {
        if (viewer?.id !== ownerId || !isOwner) return;
        const conflict = error?.code === "40001" || error?.code === "P0002";
        notice(status, conflict ? "Ответ уже изменён или удалён. Скопируйте свой текст и обновите обращения."
          : "Не удалось сохранить ответ. Попробуйте ещё раз.", true);
      } finally {
        delete article.dataset.busy;
        save.disabled = cancel.disabled = message.disabled = false;
      }
    });
  }

  async function loadOwnerFeaturedDevices() {
    const ownerId = viewer?.id;
    if (!isOwner || !ownerId || featuredLoading || ownerFeaturedList.children.length) return;
    featuredLoading = true;
    notice(ownerFeaturedStatus, "Загружаем целевые сборы…");
    try {
      const { data, error } = await client.rpc("medved_owner_featured_devices");
      if (viewer?.id !== ownerId || !isOwner) return;
      if (error || !Array.isArray(data)) throw error ?? new Error("Unavailable featured devices");
      ownerFeaturedList.replaceChildren(...data.map((campaign) => {
        const card = node("article", "support-thread");
        const state = node("p", "device-request-state", deviceStates.get(campaign.request_status) ?? "Сбор открыт");
        const actions = node("div", "support-thread-actions");
        card.append(node("h4", "", campaign.title), state, actions);
        addDeviceStatusForm(campaign, card, actions, state);
        return card;
      }));
      notice(ownerFeaturedStatus, data.length ? "" : "Целевых сборов пока нет.");
    } catch (error) {
      if (viewer?.id !== ownerId || !isOwner) return;
      notice(ownerFeaturedStatus, error?.code === "PGRST202"
        ? "Для управления целевыми сборами нужна миграция 202612150006 в Supabase."
        : "Не удалось загрузить целевые сборы. Попробуйте открыть раздел ещё раз.", true);
    } finally {
      featuredLoading = false;
    }
  }

  if (!ownerTabList) ownerFeatured?.addEventListener("toggle", () => {
    if (ownerFeatured.open) void loadOwnerFeaturedDevices();
  });

  function addDeviceStatusForm(thread, article, actions, featuredState = null) {
    if (!previewMode && !Object.hasOwn(thread, "request_status")) return;
    const form = node("form", "support-edit-form");
    const open = node("button", "button button-small button-outline", "Статус заявки");
    const state = node("select");
    const stateLabel = node("label", "", "Статус");
    const summary = node("textarea");
    const summaryLabel = node("label", "", "Какая поддержка добавлена");
    const url = node("input");
    const urlLabel = node("label", "", "Ссылка на страницу или инструкцию (необязательно)");
    const save = node("button", "button button-small button-solid", "Сохранить статус");
    const note = node("p", "support-status");
    note.setAttribute("role", "status");
    open.type = "button";
    open.setAttribute("aria-expanded", "false");
    save.type = "submit";
    state.setAttribute("aria-label", "Статус");
    summary.rows = 3;
    summary.maxLength = 600;
    url.maxLength = 500;
    url.placeholder = "/devices/…";
    const defaultLabel = featuredState ? "По умолчанию" : thread.manual_fund_goal > 0 ? "Без статуса" : "На рассмотрении";
    for (const [value, label] of [["", defaultLabel], ...deviceStates]) {
      const option = node("option", "", label);
      option.value = value;
      state.append(option);
    }
    state.value = thread.request_status ?? "";
    summary.value = thread.completion_summary ?? "";
    url.value = thread.completion_url ?? "";
    stateLabel.append(state);
    summaryLabel.append(summary);
    urlLabel.append(url);
    const fields = node("div", "support-edit-form");
    fields.append(summaryLabel, urlLabel);
    const submitRow = node("div", "support-thread-actions");
    submitRow.append(save);
    form.append(stateLabel, fields, submitRow, note);
    form.hidden = true;
    actions.append(open);
    article.append(form);

    function updateCompletionFields() {
      fields.hidden = state.value !== "added";
      summary.required = !fields.hidden;
    }
    updateCompletionFields();
    state.addEventListener("change", updateCompletionFields);
    open.addEventListener("click", () => {
      form.hidden = !form.hidden;
      open.setAttribute("aria-expanded", String(!form.hidden));
      if (!form.hidden) state.focus();
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const ownerId = viewer?.id;
      if (!isOwner || !ownerId || form.hidden || article.dataset.busy) return;
      const nextState = state.value || null;
      const complete = nextState === "added";
      const text = complete ? summary.value.trim() : null;
      const rawUrl = complete ? url.value.trim() : "";
      const path = rawUrl ? completionPath(rawUrl) : null;
      if ((complete && !text) || (rawUrl && !path)) {
        notice(note, "Укажите, какая поддержка добавлена. Для ссылки используйте страницу этого сайта.", true);
        return;
      }
      const controls = [state, summary, url, save];
      article.dataset.busy = "true";
      controls.forEach((control) => { control.disabled = true; });
      notice(note, "Сохраняем статус…");
      try {
        let updated = { request_status: nextState, completion_summary: text, completion_url: path };
        if (!previewMode) {
          const args = { p_status: nextState, p_summary: text, p_url: path };
          const { data, error } = featuredState
            ? await client.rpc("medved_set_featured_device_status", { ...args, p_product_id: thread.product_id })
            : await client.rpc("medved_set_device_request_status", { ...args, p_thread_id: thread.id });
          if (error) throw error;
          if (featuredState && data) updated = data;
        }
        if (viewer?.id !== ownerId || !isOwner) return;
        Object.assign(thread, updated);
        state.value = thread.request_status ?? "";
        summary.value = thread.completion_summary ?? "";
        url.value = thread.completion_url ?? "";
        updateCompletionFields();
        if (featuredState) featuredState.textContent = deviceStates.get(thread.request_status) ?? "Сбор открыт";
        notice(note, "Статус сохранён.");
        void loadDeviceRequests();
      } catch {
        if (viewer?.id === ownerId) notice(note, "Не удалось сохранить статус заявки.", true);
      } finally {
        delete article.dataset.busy;
        controls.forEach((control) => { control.disabled = false; });
      }
    });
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
        const metadata = node("p", "support-thread-meta");
        const text = node("p", "support-thread-body", reply.body);
        showReplyEditDate(metadata, reply.edited_at);
        replyCard.append(node("strong", "", reply.author_name), metadata, text);
        if (isOwner && (previewMode || (reply.id && Object.hasOwn(reply, "edited_at")))) {
          addReplyEditor(reply, article, replyCard, text, metadata);
        }
        article.append(replyCard);
      }
      const actions = node("div", "support-thread-actions");
      article.append(actions);
      if (isOwner) addReplyForm(thread, article, actions);
      if (!isOwner || deviceDetails) addEditForm(thread, article, actions, { heading, description, deviceDetails });
      if (isOwner || thread.medved_replies.length === 0) addDeleteAction(thread, article, actions);
      if (isOwner && deviceDetails && !deviceDetails.hidden) {
        addDeviceFundForm(thread, article, actions);
        addDeviceStatusForm(thread, article, actions);
      }
      return article;
    });
    threadList.replaceChildren(...cards);
  }

  async function readThreads(offset, authorId) {
    const fields = "id,kind,title,body,created_at,attachment_path,device_category,dns_url,manual_fund_goal,raised_amount,fund_qr_path";
    const replyFields = "id,body,created_at,author_name";
    const statusFields = "request_status,completion_summary,completion_url";
    const query = (select) => {
      const rows = client.from("medved_threads").select(select);
      const scopedRows = authorId ? rows.eq("user_id", authorId) : rows;
      return scopedRows.order("created_at", { ascending: false }).order("id", { ascending: false })
        .range(offset, offset + pageSize - 1);
    };
    const hasMissingColumn = ({ error }) => ["42703", "PGRST204"].includes(error?.code);
    const result = await query(`${fields},${statusFields},medved_replies(${replyFields},edited_at)`);
    if (!hasMissingColumn(result)) return result;
    const withoutReplyEdit = await query(`${fields},${statusFields},medved_replies(${replyFields})`);
    return hasMissingColumn(withoutReplyEdit) ? query(`${fields},medved_replies(${replyFields})`) : withoutReplyEdit;
  }

  async function loadThreads(append = false) {
    const authorId = selectedOwnerPerson?.user_id;
    if (!viewer || (ownerPeopleView && !authorId)) return;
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
          : readThreads(offset, authorId),
      ]);
      if (request !== inboxRequest) return;
      if (role.error || result.error) throw role.error ?? result.error;
      if (ownerSettings && role.data !== true) {
        setViewer(null);
        void client.auth.signOut({ scope: "local" }).catch(() => {});
        notice(authStatus, "Вход доступен только владельцу проекта.", true);
        return;
      }
      isOwner = role.data === true;
      accountName.textContent = isOwner ? "Медведь" : viewer.user_metadata?.display_name || "Личный кабинет";
      if (accountLink) accountLink.textContent = isOwner ? "Обращения" : "Мои обращения";
      if (!append) threads.clear();
      for (const thread of result.data) threads.set(thread.id, thread);
      nextOffset = offset + result.data.length;
      more.hidden = result.data.length < pageSize;
      drawThreads();
      notice(threadStatus, threads.size ? "" : "Обращений пока нет.");
      void markVisibleOwnerThreadsRead(result.data.map((thread) => thread.id));
      return true;
    } catch {
      if (request === inboxRequest) notice(threadStatus, "Не удалось загрузить обращения. Попробуйте обновить список.", true);
    } finally {
      if (request === inboxRequest) more.disabled = false;
    }
  }

  more.addEventListener("click", () => void loadThreads(true));
  refresh?.addEventListener("click", () => {
    if (ownerPeopleView && !selectedOwnerPerson) void loadOwnerPeople();
    else void loadThreads();
  });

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
    const usablePage = ownerSettings ? (ownerSettings.isOwnerPanel?.() ?? ownerSettings.isLocalPanel()) : protocol === "https:";
    const validConfig = /^https:\/\/[a-z\d-]+\.supabase\.co\/?$/i.test(config.projectUrl ?? "") &&
      /^sb_publishable_[a-z\d_-]+$/i.test(config.publishableKey ?? "");
    if (!usablePage || !validConfig) {
      const locationMessage = ownerSettings
        ? "Откройте кабинет владельца на сайте или через «Настройки владельца.cmd»."
        : "Вход доступен на опубликованной странице сайта.";
      notice(authStatus, !usablePage ? locationMessage : "Вход пока не подключён.");
      if (deviceStatus) notice(deviceStatus, "Не удалось загрузить заявки.", true);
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
        const result = await ownerSettings.completeSignIn(client, openOwnerUser, renderOwnerUnreadBadges);
        if (result.message) notice(authStatus, result.message, true);
        else if (result.session) {
          openOwnerDirectory = result.loadDirectory;
          setViewer(result.session, true);
        }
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
      if (deviceStatus && !client) notice(deviceStatus, "Не удалось загрузить заявки.", true);
      notice(authStatus, authCallback ? "Не удалось войти через VK ID. Попробуйте ещё раз." : "Не удалось открыть аккаунт. Попробуйте ещё раз.", true);
    } finally {
      authBusy = false;
      updateAuthButtons();
    }
  }

  void initialize();
})();
