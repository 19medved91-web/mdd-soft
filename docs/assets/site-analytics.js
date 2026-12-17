(() => {
  if (window.self !== window.top || location.origin !== "https://mdd-soft.ru") return;
  // Avoid loading on login callbacks and direct visits to the account and its forms.
  function isPublicView() {
    return !location.search && /^(?:#[\w-]+)?$/.test(location.hash) &&
      !/^#(?:account|new-ticket|question|bug|requests)$/.test(location.hash);
  }
  if (!isPublicView()) return;

  const config = window.MEDVED_ANALYTICS_CONFIG ?? {};
  const rawMetricaId = String(config.yandexMetricaId ?? "").trim();
  const rawGoogleId = String(config.googleMeasurementId ?? "").trim();
  const metricaId = /^[1-9]\d{0,14}$/.test(rawMetricaId) ? Number(rawMetricaId) : null;
  const googleId = /^G-[A-Z0-9]+$/.test(rawGoogleId) ? rawGoogleId : null;
  if (!metricaId && !googleId) return;

  const canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical || new URL(canonical.href).origin !== location.origin) return;
  const pageUrl = new URL(canonical.href);
  pageUrl.search = "";
  pageUrl.hash = "";
  const referrer = document.referrer ? new URL(document.referrer).origin : "";
  let started = false;

  function loadTag(url) {
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "origin";
    script.src = url;
    document.head.append(script);
  }

  window.MedvedAnalytics = {
    consentKey: `medved-site-analytics-consent-v1:${metricaId ?? ""}:${googleId ?? ""}`,
    services: [metricaId && "Яндекс Метрика", googleId && "Google Analytics"].filter(Boolean).join(" и "),
    start() {
      if (started || !isPublicView()) return;
      started = true;

      if (metricaId) {
        window.ym ??= function () { (window.ym.a ??= []).push(arguments); };
        window.ym.l = Date.now();
        window.ym(metricaId, "init", {
          defer: true,
          clickmap: false,
          trackLinks: false,
          trackHash: false,
          webvisor: false,
        });
        window.ym(metricaId, "hit", pageUrl.href, { referer: referrer });
        loadTag("https://mc.yandex.ru/metrika/tag.js");
      }

      if (googleId) {
        window.dataLayer ??= [];
        window.gtag ??= function () { window.dataLayer.push(arguments); };
        window.gtag("js", new Date());
        window.gtag("config", googleId, {
          page_location: pageUrl.href,
          page_referrer: referrer,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
        });
        loadTag(`https://www.googletagmanager.com/gtag/js?id=${googleId}`);
      }
    },
  };
})();
