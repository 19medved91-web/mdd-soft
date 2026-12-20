(() => {
  const panelUrl = window.location.origin + window.location.pathname;
  const localPanel = panelUrl === "http://127.0.0.1:8765/owner.html";
  let webPanelUrl;
  try {
    webPanelUrl = new URL("owner.html", window.MEDVED_SUPPORT_CONFIG?.siteUrl).href;
  } catch {
    // The local launcher is also usable without a public site URL.
  }
  const redirectTo = localPanel || (window.location.protocol === "https:" && panelUrl === webPanelUrl) ? panelUrl : null;
  const storageKey = "medved-owner-session";
  const verifierKey = storageKey + "-code-verifier";
  const memory = new Map();
  const retryInSameTab = "Сеанс входа не найден в этой вкладке. Нажмите «Войти через GitHub» и завершите вход в той же вкладке.";
  const serverError = "Supabase вернул ошибку при завершении входа. Посмотрите свежую запись /callback в журнале Auth.";
  const signInErrors = new Map([
    ["access_denied", "Вход через GitHub отклонён. Если вы отменили вход, начните его заново."],
    ["bad_code_verifier", retryInSameTab],
    ["bad_oauth_callback", "Supabase получил неполный ответ GitHub. Начните вход заново."],
    ["bad_oauth_state", retryInSameTab],
    ["bad_verification_code", "Код подтверждения GitHub устарел. Нажмите «Войти через GitHub» заново."],
    ["flow_state_expired", "Попытка входа устарела. Нажмите «Войти через GitHub» заново."],
    ["flow_state_not_found", retryInSameTab],
    ["incorrect_client_credentials", "GitHub отклонил данные OAuth-приложения. Проверьте Client ID и Client Secret в настройках GitHub в Supabase."],
    ["redirect_uri_mismatch", "GitHub отклонил адрес возврата. Сверьте Callback URL в Supabase и настройках GitHub OAuth App."],
    ["server_error", serverError],
    ["signup_disabled", "В Supabase выключено создание новых аккаунтов. Проверьте настройки первого входа владельца."],
    ["unexpected_failure", serverError],
    ["unverified_user_email", "GitHub требует подтверждённый основной адрес почты для этого аккаунта."],
  ]);
  const unknownSignInError = "Не удалось завершить вход через GitHub. Посмотрите свежую ошибку в журнале Auth.";

  function signInError(code, description = "") {
    if (description.includes("Registration from this sign-in is unavailable.")) {
      return "Supabase отклонил первый вход. Сверьте числовой ID выбранного GitHub-аккаунта с настройкой владельца.";
    }
    if (description.includes("incorrect_client_credentials")) code = "incorrect_client_credentials";
    if (description.includes("redirect_uri_mismatch")) code = "redirect_uri_mismatch";
    if (description.includes("unverified_user_email")) code = "unverified_user_email";
    if (description.startsWith("Unable to exchange external code") && (code === "server_error" || code === "unexpected_failure")) {
      return `Supabase не смог обменять код GitHub на токен. Проверьте Client Secret приложения GitHub и запись /callback в журнале Auth. Код ошибки — ${code}.`;
    }
    const message = signInErrors.get(code);
    return message ? `${message} Код ошибки — ${code}.` : unknownSignInError;
  }

  function showUserDirectory(client, openOwnerUser, onDirectoryChanged) {
    const panel = document.querySelector("[data-owner-user-directory]");
    if (!panel) return;
    const directoryTitle = panel.querySelector("summary");
    const search = panel.querySelector("[data-owner-directory-search]");
    const searchLabel = search.querySelector("span");
    const list = panel.querySelector("[data-owner-directory-list]");
    const status = panel.querySelector("[data-owner-directory-status]");
    const more = panel.querySelector("[data-owner-directory-more]");
    const periods = [...panel.querySelectorAll("[data-owner-directory-period]")];
    const buckets = ["medved-screenshots", "medved-fund-qr"];
    const providerNames = new Map([
      ["email", "Электронная почта"],
      ["vk", "VK ID"],
      ["github", "GitHub"],
    ]);
    const dateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" });
    const pageSize = 25;
    let active = true;
    let busy = false;
    let loaded = false;
    let legacy = false;
    let recent = false;
    let cursor = null;
    let filter = "";

    async function rpc(name, params) {
      const { data, error } = await client.rpc(name, params);
      if (error) throw error;
      return data;
    }

    function notice(message, error = false) {
      status.textContent = message;
      status.toggleAttribute("data-error", error);
    }

    function setBusy(value) {
      busy = more.disabled = value;
      periods.forEach((button) => { button.disabled = value; });
    }

    async function readAccounts() {
      const params = { p_search: filter, p_after: cursor?.user_id ?? null };
      if (recent) return rpc("medved_owner_recent_users", { ...params, p_after_created_at: cursor?.created_at ?? null });
      if (!legacy) {
        try {
          return await rpc("medved_owner_user_directory", params);
        } catch (error) {
          if (error?.code !== "PGRST202") throw error;
          if (!active) return [];
          legacy = true;
          directoryTitle.textContent = "Аккаунты, зарегистрированные по почте";
          searchLabel.textContent = "Поиск по почте";
        }
      }
      const accounts = await rpc("medved_owner_site_email_accounts", params);
      return accounts.map((account) => ({ ...account, provider: "email", can_remove: true }));
    }

    async function load(append = false) {
      if (!active || busy) return;
      setBusy(true);
      if (!append) {
        cursor = null;
        filter = search.elements.query.value.trim();
        list.replaceChildren();
        more.hidden = true;
      }
      notice("Загружаем аккаунты…");
      try {
        const accounts = await readAccounts();
        if (!active) return;
        const blocks = new Map();
        let blockError = "";
        if (accounts.length) {
          try {
            const rows = await rpc("medved_owner_user_blocks", { p_user_ids: accounts.map((account) => account.user_id) });
            for (const row of rows) blocks.set(row.user_id, row);
          } catch (error) {
            blockError = error?.code === "PGRST202"
              ? "Блокировки недоступны. Примените «Обновление кабинета.sql» в Supabase, затем снова нажмите «Найти»."
              : "Не удалось проверить блокировки. Попробуйте обновить список.";
          }
        }
        if (!active) return;
        for (const account of accounts) list.append(accountCard(account, blocks.get(account.user_id)));
        cursor = accounts.at(-1) ?? cursor;
        more.hidden = accounts.length < pageSize;
        loaded = true;
        onDirectoryChanged?.();
        const directoryNotice = !recent && legacy
          ? "Сейчас показаны только аккаунты, зарегистрированные на сайте по почте."
          : "";
        const emptyNotice = list.children.length ? "" : recent && !filter
          ? "За последний час регистраций не было." : "Аккаунты не найдены.";
        notice([directoryNotice, blockError, emptyNotice].filter(Boolean).join(" "), Boolean(blockError));
      } catch (error) {
        if (active) notice(recent && error?.code === "PGRST202"
          ? "Для фильтра по последнему часу примените миграцию 202612150008."
          : "Не удалось загрузить список аккаунтов. Попробуйте ещё раз.", true);
      } finally {
        setBusy(false);
      }
    }

    function accountCard(account, block) {
      const article = document.createElement("article");
      article.className = "support-thread";
      const heading = document.createElement("h4");
      const accountName = account.email || account.display_name || account.user_id;
      heading.textContent = accountName;
      const unread = document.createElement("span");
      unread.className = "owner-unread-count";
      unread.dataset.ownerUnreadId = account.user_id;
      unread.setAttribute("role", "img");
      unread.hidden = true;
      heading.append(unread);
      article.append(heading);
      if (account.display_name && account.display_name !== accountName) {
        const name = document.createElement("p");
        name.textContent = account.display_name;
        article.append(name);
      }
      const provider = providerNames.get(account.provider) ?? "Другой способ входа";
      const details = [account.vk_id ? `${provider} ${account.vk_id}` : provider];
      if (account.email && typeof account.email_confirmed === "boolean")
        details.push(account.email_confirmed ? "Почта подтверждена" : "Ожидает подтверждения почты");
      const created = account.created_at && new Date(account.created_at);
      if (created && Number.isFinite(created.getTime())) details.push(`Регистрация ${dateFormat.format(created)}`);
      const metadata = document.createElement("p");
      metadata.className = "support-thread-meta";
      metadata.textContent = details.join(" · ");
      article.append(metadata);
      const isVk = account.provider === "vk" && /^[1-9]\d{0,19}$/.test(account.vk_id ?? "");
      const isEmail = account.provider === "email" && Boolean(account.email);
      const canRemove = account.can_remove === true && (isEmail || isVk);
      const canBlock = block?.can_block === true && !account.removal_pending;
      const protectedAccount = block?.can_block === false;
      const protectedReason = "Аккаунт владельца защищён.";
      const blockReason = canBlock ? "" : account.removal_pending ? "Блокировка недоступна во время удаления."
        : protectedAccount ? protectedReason : "Статус блокировки недоступен. Обновите список кнопкой «Найти».";
      const removeReason = canRemove ? "" : protectedAccount ? protectedReason
        : isVk ? "Удаление этого аккаунта VK недоступно."
        : "Удаление доступно для аккаунтов, созданных на сайте по почте или через VK.";
      const reasonId = `owner-account-actions-${account.user_id}`;

      const blockState = document.createElement("p");
      blockState.className = "support-thread-meta";
      blockState.textContent = "Аккаунт заблокирован";
      blockState.hidden = block?.blocked !== true;
      article.append(blockState);

      const actions = document.createElement("div");
      actions.className = "support-thread-actions";
      actions.setAttribute("role", "group");
      actions.setAttribute("aria-label", `Управление аккаунтом ${accountName}`);
      article.append(actions);
      if (openOwnerUser) {
        const history = document.createElement("button");
        history.type = "button";
        history.className = "button button-small button-outline";
        history.textContent = "Обращения";
        history.addEventListener("click", () => { if (active && !busy) openOwnerUser(account); });
        actions.append(history);
      }
      actions.append(blockAction(account, block?.blocked === true, blockState, blockReason && reasonId));
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-small button-outline";
      button.textContent = account.removal_pending ? "Завершить удаление" : "Удалить аккаунт";
      actions.append(button);
      if (blockReason || removeReason) {
        const explanation = document.createElement("p");
        explanation.id = reasonId;
        explanation.className = "support-thread-meta";
        explanation.textContent = [...new Set([blockReason, removeReason].filter(Boolean))].join(" ");
        article.append(explanation);
      }
      if (!canRemove) {
        button.disabled = true;
        button.setAttribute("aria-describedby", reasonId);
        return article;
      }
      button.addEventListener("click", async () => {
        if (!active || busy) return;
        const accountLabel = isVk ? `VK ID ${account.vk_id}` : account.email;
        const removalMessage = `Удалить аккаунт ${accountLabel}? Будут удалены его обращения, ответы, скриншоты и заявки со сборами. Восстановить их будет нельзя.`;
        const reRegistration = isVk ? " При следующем входе через VK будет создан новый аккаунт." : "";
        if (!window.confirm(removalMessage + reRegistration)) return;
        setBusy(true);
        button.disabled = true;
        notice("Удаляем аккаунт…");
        try {
          const args = { p_user_id: account.user_id };
          const prepareRemoval = isVk ? "medved_prepare_site_vk_removal" : "medved_prepare_site_email_removal";
          const finishRemoval = isVk ? "medved_finish_site_vk_removal" : "medved_finish_site_email_removal";
          let previous = "";
          while (active) {
            const assets = await rpc(prepareRemoval, args);
            if (!active) return;
            if (!assets.length) break;
            const batch = JSON.stringify(assets);
            if (previous === batch || assets.some((asset) => !buckets.includes(asset.bucket_id))) {
              throw new Error("Account attachment cleanup made no progress");
            }
            previous = batch;
            for (const bucket of buckets) {
              const paths = assets.filter((asset) => asset.bucket_id === bucket).map((asset) => asset.object_path);
              if (!paths.length) continue;
              const { error } = await client.storage.from(bucket).remove(paths);
              if (!active) return;
              if (error) throw error;
            }
          }
          await rpc(finishRemoval, args);
          if (!active) return;
          article.remove();
          onDirectoryChanged?.();
          notice("Аккаунт удалён.");
          document.querySelector("[data-refresh-threads]")?.click();
        } catch {
          if (active) notice("Удаление не завершилось. Повторите попытку для этого аккаунта.", true);
        } finally {
          setBusy(false);
          button.disabled = false;
        }
      });
      return article;
    }

    function blockAction(account, blocked, state, disabledReasonId) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-small button-outline";
      function render() {
        state.hidden = !blocked;
        button.textContent = blocked ? "Разблокировать" : "Заблокировать";
      }
      render();
      if (disabledReasonId) {
        button.disabled = true;
        button.setAttribute("aria-describedby", disabledReasonId);
        return button;
      }
      button.addEventListener("click", async () => {
        if (!active || busy) return;
        setBusy(true);
        button.disabled = true;
        try {
          const result = await rpc("medved_owner_set_user_block", { p_user_id: account.user_id, p_blocked: !blocked });
          if (!active) return;
          if (typeof result !== "boolean") throw new Error("Missing account block state");
          blocked = result;
          render();
          notice(blocked ? "Аккаунт заблокирован." : "Аккаунт разблокирован.");
        } catch {
          if (active) notice("Не удалось изменить блокировку. Попробуйте ещё раз.", true);
        } finally {
          setBusy(false);
          button.disabled = false;
        }
      });
      return button;
    }

    function loadDirectory() {
      if (panel.open && (!loaded || recent) && !panel.closest("[hidden]")) return load();
    }
    panel.addEventListener("toggle", () => { void loadDirectory(); });
    periods.forEach((button) => button.addEventListener("click", () => {
      if (!active || busy) return;
      recent = button.dataset.ownerDirectoryPeriod === "hour";
      for (const period of periods) {
        const selected = period === button;
        period.setAttribute("aria-pressed", String(selected));
        period.classList.toggle("button-solid", selected);
        period.classList.toggle("button-outline", !selected);
      }
      void load();
    }));
    search.addEventListener("submit", (event) => { event.preventDefault(); void load(); });
    more.addEventListener("click", () => void load(true));
    client.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_OUT") return;
      active = false;
      search.reset();
      list.replaceChildren();
      panel.open = false;
      directoryTitle.textContent = "Зарегистрированные пользователи";
      searchLabel.textContent = "Имя, почта, VK ID или ID аккаунта";
      more.hidden = true;
      notice("");
    });
    return loadDirectory;
  }

  window.MedvedOwnerSettings = {
    isLocalPanel() {
      return localPanel;
    },

    isOwnerPanel() {
      return redirectTo !== null;
    },

    consumeLaunchRequest() {
      if (!localPanel || window.location.search !== "?login=github") return false;
      history.replaceState(null, "", redirectTo);
      return true;
    },

    authOptions() {
      return {
        storageKey,
        flowType: "pkce",
        detectSessionInUrl: false,
        storage: {
          getItem(key) {
            return key === verifierKey ? window.sessionStorage.getItem(key) : memory.get(key) ?? null;
          },
          setItem(key, value) {
            if (key === verifierKey) window.sessionStorage.setItem(key, value);
            else memory.set(key, value);
          },
          removeItem(key) {
            if (key === verifierKey) window.sessionStorage.removeItem(key);
            else memory.delete(key);
          },
        },
      };
    },

    async signIn(client) {
      if (!redirectTo) throw new Error("Owner panel URL is not allowed");
      const { error } = await client.auth.signInWithOAuth({ provider: "github", options: { redirectTo } });
      if (error) throw error;
    },

    async completeSignIn(client, openOwnerUser, onDirectoryChanged) {
      if (!redirectTo) return {};
      const url = new URL(window.location.href);
      const params = url.searchParams;
      const errorKeys = ["error", "error_code"];
      const fragment = new URLSearchParams(url.hash.slice(1));
      const errorParams = [params, fragment].find((part) => errorKeys.some((key) => part.has(key)));
      if (!params.has("code") && !errorParams) return {};

      history.replaceState(null, "", redirectTo);
      if (errorParams) {
        window.sessionStorage.removeItem(verifierKey);
        const code = errorParams.get("error_code") || errorParams.get("error");
        return { message: signInError(code, errorParams.get("error_description") ?? "") };
      }

      const codes = params.getAll("code");
      if (codes.length !== 1 || !codes[0]) {
        window.sessionStorage.removeItem(verifierKey);
        return { message: "Не получен однозначный код входа GitHub. Нажмите «Войти через GitHub» заново." };
      }
      if (!window.sessionStorage.getItem(verifierKey)) return { message: retryInSameTab };

      const { data, error } = await client.auth.exchangeCodeForSession(codes[0]);
      if (error || !data.session) return { message: signInError(error?.code) };

      const role = await client.rpc("medved_is_owner");
      if (role.error || role.data !== true) {
        await client.auth.signOut({ scope: "local" }).catch(() => {});
        return { message: role.error ? "Не удалось проверить доступ. Попробуйте ещё раз." : "Вход доступен только владельцу проекта." };
      }
      const loadDirectory = showUserDirectory(client, openOwnerUser, onDirectoryChanged);
      return { session: data.session, loadDirectory };
    },
  };
})();
