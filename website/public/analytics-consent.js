(function () {
  var currentScript = document.currentScript;
  var measurementId =
    currentScript && currentScript.getAttribute("data-ga-measurement-id");

  if (!measurementId) {
    return;
  }

  var consentKey = "silvia.analyticsConsent";
  var accepted = "accepted";
  var rejected = "rejected";
  var currentConsent = getStoredConsent(consentKey);
  var panel = document.querySelector("[data-analytics-consent]");
  var settingsButton = document.querySelector("[data-analytics-settings]");
  var acceptButton = document.querySelector("[data-analytics-accept]");
  var rejectButton = document.querySelector("[data-analytics-reject]");
  var returnFocusTarget = null;

  // Meta Pixel has its own consent and runs only on ad landing pages. Visits
  // that arrive from another page of this site are skipped, because the pixel
  // would also send that page's address as the referrer.
  var pixelId = currentScript.getAttribute("data-meta-pixel-id");
  var marketingKey = "silvia.marketingConsent";
  var currentMarketing = pixelId ? getStoredConsent(marketingKey) : null;
  var isPixelPage = Boolean(
    pixelId &&
    currentScript.hasAttribute("data-campaign-page") &&
    document.referrer.indexOf(window.location.origin + "/") !== 0,
  );
  var saveButton = document.querySelector("[data-consent-save]");
  var analyticsChoice = document.querySelector("[data-choice-analytics]");
  var marketingChoice = document.querySelector("[data-choice-marketing]");

  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function gtag() {
      window.dataLayer.push(arguments);
    };

  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  window.gtag("set", "ads_data_redaction", true);
  window.gtag("set", "allow_google_signals", false);
  window.gtag("set", "allow_ad_personalization_signals", false);

  function getStoredConsent(key) {
    try {
      var value = window.localStorage.getItem(key);
      return value === accepted || value === rejected ? value : null;
    } catch (error) {
      return null;
    }
  }

  function storeConsent(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      // If storage is blocked, honor the choice for this page load.
    }
  }

  function asksAboutMarketing() {
    return isPixelPage || currentMarketing !== null;
  }

  function applyChoice(analytics, marketing) {
    currentConsent = analytics;
    storeConsent(consentKey, analytics);

    if (asksAboutMarketing()) {
      currentMarketing = marketing;
      storeConsent(marketingKey, marketing);
    }

    syncConsentState();
  }

  function sanitizeUrl(value) {
    if (!value) {
      return undefined;
    }

    try {
      var url = new URL(value, window.location.origin);
      return url.origin + url.pathname;
    } catch (error) {
      return undefined;
    }
  }

  function updateConsent(value) {
    window.gtag("consent", "update", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: value === accepted ? "granted" : "denied",
    });
  }

  function loadGoogleAnalytics() {
    window["ga-disable-" + measurementId] = false;
    updateConsent(accepted);

    if (window.__silviaGoogleAnalyticsLoaded) {
      return;
    }

    window.__silviaGoogleAnalyticsLoaded = true;
    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 15552000,
      cookie_flags: "SameSite=Lax;Secure",
      cookie_update: false,
      page_location: sanitizeUrl(window.location.href),
      page_referrer: sanitizeUrl(document.referrer),
      page_title: document.title,
    });

    var tag = document.createElement("script");
    tag.async = true;
    tag.src =
      "https://www.googletagmanager.com/gtag/js?id=" +
      encodeURIComponent(measurementId);
    document.head.appendChild(tag);
  }

  function disableGoogleAnalytics() {
    window["ga-disable-" + measurementId] = true;
    updateConsent(rejected);
  }

  function loadMetaPixel() {
    if (window.fbq) {
      window.fbq("consent", "grant");
      return;
    }

    var fbq = (window.fbq = function () {
      if (fbq.callMethod) {
        fbq.callMethod.apply(fbq, arguments);
      } else {
        fbq.queue.push(arguments);
      }
    });
    window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    fbq.disablePushState = true;

    // Without this, the pixel also sends button labels and page metadata.
    fbq("set", "autoConfig", false, pixelId);
    fbq("init", pixelId);
    fbq("track", "PageView");

    var tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(tag);
  }

  function disableMetaPixel() {
    if (window.fbq) {
      window.fbq("consent", "revoke");
    }

    ["_fbp", "_fbc"].forEach(function (name) {
      var expired = name + "=; Max-Age=0; path=/";
      document.cookie = expired;
      document.cookie = expired + "; domain=." + window.location.hostname;
    });
  }

  function syncMarketingState() {
    if (!pixelId) {
      return;
    }

    if (currentMarketing === accepted) {
      if (isPixelPage) {
        loadMetaPixel();
      }
    } else {
      disableMetaPixel();
    }
  }

  function showPanel() {
    var activeElement = document.activeElement;
    if (
      panel &&
      activeElement instanceof HTMLElement &&
      activeElement !== document.body &&
      !panel.contains(activeElement)
    ) {
      returnFocusTarget = activeElement;
    }

    if (panel) {
      panel
        .querySelectorAll("[data-marketing-consent]")
        .forEach(function (element) {
          element.hidden = !asksAboutMarketing();
        });
      if (analyticsChoice) {
        analyticsChoice.checked = currentConsent === accepted;
      }
      if (marketingChoice) {
        marketingChoice.checked = currentMarketing === accepted;
      }
      panel.hidden = false;
    }

    if (settingsButton) {
      settingsButton.hidden = true;
    }

    window.requestAnimationFrame(function () {
      if (panel && !panel.hidden) {
        panel.focus({ preventScroll: true });
      }
    });
  }

  function hidePanel() {
    var shouldRestoreFocus = Boolean(
      panel &&
      (document.activeElement === panel ||
        panel.contains(document.activeElement)) &&
      returnFocusTarget,
    );

    if (panel) {
      panel.hidden = true;
    }

    if (settingsButton) {
      settingsButton.hidden = false;
    }

    if (shouldRestoreFocus) {
      var focusTarget = returnFocusTarget;
      window.requestAnimationFrame(function () {
        focusTarget.focus({ preventScroll: true });
      });
    }

    returnFocusTarget = null;
  }

  function syncConsentState() {
    if (currentConsent === accepted) {
      loadGoogleAnalytics();
    } else {
      disableGoogleAnalytics();
    }
    syncMarketingState();

    if (currentConsent === null || (isPixelPage && currentMarketing === null)) {
      showPanel();
    } else {
      hidePanel();
    }
  }

  function trackContactEmailClick(event) {
    if (currentConsent !== accepted || typeof window.gtag !== "function") {
      return;
    }

    var target = event.target;
    if (!(target instanceof Element)) {
      return;
    }

    var link = target.closest('a[href^="mailto:silvia.drn@gmail.com"]');
    if (!link) {
      return;
    }

    window.gtag("event", "contact_email_clicked", {
      contact_method: "email",
      link_context: link.getAttribute("data-analytics-context") || "email_link",
    });
  }

  if (acceptButton) {
    acceptButton.addEventListener("click", function () {
      applyChoice(accepted, accepted);
    });
  }

  if (rejectButton) {
    rejectButton.addEventListener("click", function () {
      applyChoice(rejected, rejected);
    });
  }

  if (saveButton) {
    saveButton.addEventListener("click", function () {
      applyChoice(
        analyticsChoice.checked ? accepted : rejected,
        marketingChoice.checked ? accepted : rejected,
      );
    });
  }

  if (settingsButton) {
    settingsButton.addEventListener("click", showPanel);
  }

  document.addEventListener("click", trackContactEmailClick);
  syncConsentState();
})();
