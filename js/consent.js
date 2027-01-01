// Loads Google Analytics only after the visitor accepts. Shared by every page.
const GA_ID = "G-4BGFNHTLQH";
const CONSENT_KEY = "tdx_consent";
const CONSENT_DAYS = 182;     // ask again after about six months
const GA_COOKIE_DAYS = 390;   // about 13 months, not renewed on later visits

window.dataLayer = window.dataLayer || [];
let analyticsAllowed = false;
let analyticsLoaded = false;

// Other scripts call gtag() freely: without consent nothing is queued or sent.
function gtag() {
  if (analyticsAllowed) window.dataLayer.push(arguments);
}

function readConsent() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONSENT_KEY));
    const fresh = saved && Date.now() - saved.savedAt < CONSENT_DAYS * 86400000;
    return fresh ? saved.choice : null;
  } catch {
    return null;
  }
}

function enableAnalytics() {
  analyticsAllowed = true;
  window[`ga-disable-${GA_ID}`] = false;
  if (analyticsLoaded) return;
  analyticsLoaded = true;
  gtag("js", new Date());
  gtag("config", GA_ID, {
    cookie_expires: GA_COOKIE_DAYS * 86400,
    cookie_update: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

function disableAnalytics() {
  analyticsAllowed = false;
  window[`ga-disable-${GA_ID}`] = true;
  const host = location.hostname.replace(/^www\./, "");
  document.cookie.split("; ").forEach((cookie) => {
    const name = cookie.split("=")[0];
    if (!/^_ga(_|$)/.test(name)) return;
    ["", `; domain=${host}`, `; domain=.${host}`].forEach((domain) => {
      document.cookie = `${name}=; max-age=0; path=/${domain}`;
    });
  });
}

function applyChoice(choice) {
  if (choice === "accepted") enableAnalytics();
  else disableAnalytics();
}

function showBanner() {
  if (document.querySelector(".consent")) return;
  const banner = document.createElement("section");
  banner.className = "consent";
  banner.setAttribute("aria-label", "Cookie choice");
  banner.innerHTML = `
    <p>
      We'd like to use Google Analytics cookies to see which pages are useful.
      They stay off unless you accept. <a href="./legal.html#cookies">Learn more</a>
    </p>
    <div class="consent-actions">
      <button type="button" data-choice="refused">Refuse</button>
      <button type="button" data-choice="accepted">Accept</button>
    </div>
  `;
  banner.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      const { choice } = button.dataset;
      try {
        localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, savedAt: Date.now() }));
      } catch {
        // Storage is blocked: the choice still applies to this page.
      }
      applyChoice(choice);
      banner.remove();
    });
  });
  document.body.appendChild(banner);
}

const savedChoice = readConsent();
applyChoice(savedChoice); // no choice yet counts as refused, and clears older cookies
if (!savedChoice) showBanner();

document.querySelectorAll("[data-cookie-settings]").forEach((button) => {
  button.addEventListener("click", () => {
    showBanner();
    document.querySelector(".consent button").focus();
  });
});
