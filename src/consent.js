/* Cookie settings: Google Analytics, Google Ads, Meta pixel and LinkedIn Insight Tag are on by default; visitors can turn them off. */
const KEY = 'lsc-consent';
const META_PIXEL_ID = '1815322946247108';
const LINKEDIN_PARTNER_ID = '10188978';
const GA4_ID = 'G-W1TPWGP6KH';
const GOOGLE_ADS_ID = 'AW-18571228648';
const MAX_AGE_MONTHS = 6;

let tagsLoaded = false;

function readChoice() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (!v || (v.choice !== 'accepted' && v.choice !== 'rejected')) return null;
    const at = new Date(v.at);
    if (isNaN(at)) return null;
    const expiry = new Date(at);
    expiry.setMonth(expiry.getMonth() + MAX_AGE_MONTHS);
    return expiry > new Date() ? v.choice : null;
  } catch (e) {
    return 'rejected'; // storage blocked: a choice could not be remembered, so keep the tags off
  }
}

function writeChoice(choice) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ choice, at: new Date().toISOString() }));
  } catch (e) { /* storage unavailable: choice lasts for this page view only */ }
}

function loadGoogle() {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  const granted = { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' };
  window.gtag('consent', 'default', granted); // this only runs while cookies are on
  window.gtag('js', new Date());
  window.gtag('config', GA4_ID);
  window.gtag('config', GOOGLE_ADS_ID);
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
  document.head.appendChild(s);
}

function loadMeta() {
  if (window.fbq) return;
  const n = (window.fbq = function () {
    n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
  });
  if (!window._fbq) window._fbq = n;
  n.push = n;
  n.loaded = true;
  n.version = '2.0';
  n.queue = [];
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);
  window.fbq('init', META_PIXEL_ID);
  window.fbq('track', 'PageView');
}

function loadLinkedIn() {
  window._linkedin_partner_id = LINKEDIN_PARTNER_ID;
  window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
  window._linkedin_data_partner_ids.push(LINKEDIN_PARTNER_ID);
  if (!window.lintrk) {
    window.lintrk = function (a, b) { window.lintrk.q.push([a, b]); };
    window.lintrk.q = [];
  }
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js';
  document.head.appendChild(s);
}

function loadTags() {
  if (tagsLoaded) return;
  tagsLoaded = true;
  loadGoogle();
  loadMeta();
  loadLinkedIn();
}

/* Contact event: only while cookies are on, for links to the enquiry form. */
document.addEventListener('click', (e) => {
  if (!tagsLoaded) return;
  const a = e.target.closest && e.target.closest('a[href*="archieapp.co"]');
  if (!a) return;
  window.fbq('track', 'Contact');
  window.gtag('event', 'contact_click');
});

function clearCookies() {
  const host = location.hostname.split('.');
  const domains = ['', location.hostname];
  if (host.length > 2) domains.push('.' + host.slice(-2).join('.'));
  else domains.push('.' + location.hostname);
  const google = document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^(_ga|_gcl)/.test(n));
  ['_fbp', '_fbc', ...google].forEach((name) => {
    domains.forEach((d) => {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? '; domain=' + d : ''}`;
    });
  });
}

/* ---------------- Banner ---------------- */
let banner = null;

function buildBanner() {
  banner = document.createElement('div');
  banner.className = 'consent';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Cookie settings');
  banner.setAttribute('data-lenis-prevent', '');
  banner.hidden = true;
  banner.innerHTML =
    '<p class="consent__text">We use cookies from Google, Meta and LinkedIn for analytics and advertising. You can turn them off at any time. ' +
    '<button type="button" class="consent__link" data-consent="notice">Cookie notice</button></p>' +
    '<div class="consent__actions">' +
    '<button type="button" class="consent__btn" data-consent="reject">Turn off</button>' +
    '<button type="button" class="consent__btn" data-consent="accept">OK</button>' +
    '</div>';
  document.body.appendChild(banner);

  banner.addEventListener('click', (e) => {
    const b = e.target.closest('[data-consent]');
    if (!b) return;
    const act = b.getAttribute('data-consent');
    if (act === 'notice') return openNotice();
    decide(act === 'accept' ? 'accepted' : 'rejected');
  });
  banner.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideBanner(); // closes without choosing
  });
}

function showBanner(focus) {
  if (!banner) buildBanner();
  banner.hidden = false;
  requestAnimationFrame(() => {
    banner.classList.add('is-in');
    document.body.style.setProperty('--consent-h', banner.offsetHeight + 'px');
    document.body.classList.add('has-consent-banner');
  });
  if (focus) banner.querySelector('[data-consent="accept"]').focus();
}

function hideBanner() {
  if (!banner) return;
  banner.classList.remove('is-in');
  banner.hidden = true;
  document.body.classList.remove('has-consent-banner');
}

function decide(choice) {
  const before = readChoice();
  writeChoice(choice);
  hideBanner();
  if (choice === 'accepted') {
    loadTags();
  } else if (before === 'accepted' || tagsLoaded) {
    clearCookies();
    location.reload(); // tags cannot be unloaded, so start clean
  }
}

function openNotice() {
  const d = document.getElementById('cookie-notice');
  if (d && typeof d.showModal === 'function') d.showModal();
  else if (d) d.setAttribute('open', '');
}

function init() {
  const choice = readChoice();
  if (choice !== 'rejected') loadTags();
  if (choice === null) showBanner(false);

  document.querySelectorAll('[data-cookie-settings]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showBanner(true);
    })
  );
  const d = document.getElementById('cookie-notice');
  if (d) {
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.closest('[data-notice-close]')) d.close();
    });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
