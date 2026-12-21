(() => {
  "use strict";

  const STYLE_ID = "alulu-style";
  const NOTICE_ID = "alulu-notice";

  const BASE_CSS = `
    ytd-watch-flexy #related,
    ytd-watch-next-secondary-results-renderer,
    #secondary,
    ytd-compact-autoplay-renderer,
    .ytp-endscreen-content, .ytp-ce-element,
    .ytp-cards-teaser, .ytp-cards-button {
      display: none !important;
      visibility: hidden !important;
    }
  `;

  const HOME_CSS = `
    ytd-browse[page-subtype="home"] #contents,
    ytd-browse[page-subtype="subscriptions"] #contents,
    ytd-search #contents {
      display: none !important;
      visibility: hidden !important;
    }
  `;

  const SHORTS_CSS = `
    ytd-reel-shelf-renderer,
    ytd-rich-shelf-renderer[is-shorts],
    ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]) {
      display: none !important;
      visibility: hidden !important;
    }
  `;

  const NOTICE_CSS = `
    #alulu-notice {
      box-sizing: border-box;
      max-width: 900px;
      margin: 34px auto;
      padding: 26px;
      border: 1px solid #333;
      border-radius: 16px;
      background: #1a1a1a;
      color: #f1f1f1;
      font: 14px/1.55 system-ui, -apple-system, sans-serif;
    }
    #alulu-notice h2 { margin: 0 0 8px; font-size: 22px; }
    #alulu-notice p { margin: 6px 0; color: #aaa; }
  `;

  let settings = { hideHome: true, hideShorts: true };

  function loadSettings() {
    return new Promise(resolve => {
      try {
        chrome.storage.local.get("aluluSettings", r => {
          if (r.aluluSettings) {
            settings.hideHome = r.aluluSettings.hideHome !== false;
            settings.hideShorts = r.aluluSettings.hideShorts !== false;
          }
          resolve();
        });
      } catch { resolve(); }
    });
  }

  function addStyle() {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(style);
    }
    let css = BASE_CSS + NOTICE_CSS;
    if (settings.hideHome) css += HOME_CSS;
    if (settings.hideShorts) css += SHORTS_CSS;
    if (style.textContent !== css) style.textContent = css;
  }

  function notice() {
    const path = location.pathname;
    if (!["/", "/feed/subscriptions", "/results"].includes(path)) return;
    if (document.getElementById(NOTICE_ID) || !settings.hideHome) return;

    const host = document.querySelector("#primary") ||
                 document.querySelector("ytd-browse") ||
                 document.querySelector("ytd-search");
    if (!host) return;

    const n = document.createElement("section");
    n.id = NOTICE_ID;
    n.innerHTML = `
      <h2>Unloop está activo</h2>
      <p>Las recomendaciones personalizadas y las suscripciones están ocultas aquí.</p>
      <p>Abre Unloop desde la barra para explorar por categorías, descubrir canales y buscar sin usar tu perfil de Google.</p>
    `;
    host.prepend(n);
  }

  function apply() {
    addStyle();
    notice();
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.aluluSettings) {
        const s = changes.aluluSettings.newValue || {};
        settings.hideHome = s.hideHome !== false;
        settings.hideShorts = s.hideShorts !== false;
        apply();
      }
    });
  } catch {}

  loadSettings().then(() => {
    apply();
    new MutationObserver(apply).observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  });
})();