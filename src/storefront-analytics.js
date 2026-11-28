import './storefront-analytics.css';

const consentKey = 'droska-analytics-consent';
const cookiePrefix = 'droska_analytics';

export function mountStorefrontAnalytics(footer) {
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim();
  if (!footer || !/^G-[A-Z0-9]+$/.test(measurementId || '')) return;

  let preference;
  try { preference = localStorage.getItem(consentKey); } catch {}

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'analytics-preferences';
  trigger.textContent = 'Preferencias de cookies';
  trigger.setAttribute('aria-controls', 'storefront-analytics');
  footer.append(trigger);

  const panel = document.createElement('section');
  panel.id = 'storefront-analytics';
  panel.className = 'analytics-panel';
  panel.setAttribute('aria-labelledby', 'analytics-heading');
  panel.innerHTML = `
    <h2 id="analytics-heading" tabindex="-1">Cookies de estadísticas</h2>
    <p>Si aceptas, Google Analytics usa cookies para medir visitas y saber qué páginas se consultan. Puedes cambiar tu elección en cualquier momento.</p>
    <a href="https://policies.google.com/technologies/partner-sites?hl=es" target="_blank" rel="noopener noreferrer">Cómo usa Google estos datos</a>
    <div class="analytics-panel-actions">
      <button type="button" class="ds-secondary-button" data-analytics-choice="denied">Rechazar</button>
      <button type="button" class="ds-secondary-button" data-analytics-choice="granted">Aceptar</button>
    </div>`;
  document.body.append(panel);

  const disabledKey = `ga-disable-${measurementId}`;
  let tagStarted = false;

  function startTag() {
    window[disabledKey] = false;
    if (tagStarted) return;
    tagStarted = true;
    window.dataLayer ||= [];
    function gtag() { window.dataLayer.push(arguments); }
    const denied = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    gtag('consent', 'default', { ...denied, analytics_storage: 'denied' });
    gtag('consent', 'update', { analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: location.hostname,
      cookie_prefix: cookiePrefix,
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : '',
    });

    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'origin';
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(tag);
  }

  function setPanelVisible(visible) {
    panel.hidden = !visible;
    trigger.setAttribute('aria-expanded', String(visible));
  }

  function applyPreference(choice) {
    preference = choice;
    setPanelVisible(choice !== 'granted' && choice !== 'denied');
    if (choice === 'granted') {
      startTag();
      return;
    }

    window[disabledKey] = true;
    if (!tagStarted && choice !== 'denied') return;
    for (const name of [`${cookiePrefix}_ga`, `${cookiePrefix}_ga_${measurementId.slice(2)}`]) {
      const expiration = `${name}=; Max-Age=0; Path=/`;
      document.cookie = expiration;
      document.cookie = `${expiration}; Domain=${location.hostname}`;
    }
  }

  trigger.addEventListener('click', () => {
    setPanelVisible(panel.hidden);
    if (!panel.hidden) panel.querySelector('h2').focus();
  });
  panel.addEventListener('click', event => {
    const choice = event.target.closest('[data-analytics-choice]')?.dataset.analyticsChoice;
    if (!choice) return;
    try { localStorage.setItem(consentKey, choice); } catch {}
    const returnFocus = trigger.getBoundingClientRect().top < window.innerHeight;
    applyPreference(choice);
    if (returnFocus) trigger.focus({ preventScroll: true });
  });
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !preference) return;
    event.stopPropagation();
    setPanelVisible(false);
    trigger.focus({ preventScroll: true });
  });
  window.addEventListener('storage', event => {
    if (event.key === consentKey) applyPreference(event.newValue);
  });
  applyPreference(preference);
}
