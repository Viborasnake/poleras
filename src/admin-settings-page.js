import {transferAccountSettingsMarkup} from './admin-transfer-accounts.js';
import {storeSettingsFormMarkup, notificationSettingsFormMarkup} from './admin-store-settings.js';

const sections = [
  {id: 'config-store', label: 'Tienda pública', icon: 'box'},
  {id: 'config-transfer-accounts', label: 'Transferencias', icon: 'receipt'},
  {id: 'config-appearance', label: 'Apariencia', icon: 'image'},
  {id: 'config-team', label: 'Equipo', icon: 'users'},
  {id: 'config-system', label: 'Sistema', icon: 'settings'},
];

export function isSettingsSection(id) {
  return sections.some(section => section.id === id);
}

const themeRow = ({label, description, id, status, theme}) => `
  <div class="admin-theme-preference">
    <div><strong>${label}</strong><p>${description}</p></div>
    <label class="admin-theme-setting">
      <input id="${id}" type="checkbox" ${theme === 'dark' ? 'checked' : ''} aria-label="Modo oscuro de ${label}">
      <span aria-hidden="true" data-theme-state>${theme === 'dark' ? 'Oscuro' : 'Claro'}</span>
    </label>
    <p id="${status}" class="admin-config-status" role="status"></p>
  </div>`;

export function settingsPageMarkup({icon, theme, adminTheme, mockups}) {
  return `
    <header class="admin-page-heading">
      <h1>Configuración</h1>
      <div class="admin-page-heading-actions"><a class="admin-secondary" href="/" target="_blank" rel="noreferrer" aria-label="Ver tienda, abre en una pestaña nueva">Ver tienda <span aria-hidden="true">↗</span></a></div>
    </header>
    <div class="admin-config-layout">
      <nav class="admin-config-nav" aria-label="Secciones de configuración">
        ${sections.map(({id, label, icon: name}) => `
          <a href="#${id}" data-settings-link="${id}" aria-controls="settings-${id}">${icon(name)}<span>${label}</span></a>`).join('')}
      </nav>
      <div class="admin-config-content">
        <section id="settings-config-store" data-settings-section="config-store" aria-labelledby="settings-store-title" hidden>
          <div class="admin-panel admin-config-panel">
            <header class="admin-config-heading">
              <h2 id="settings-store-title" tabindex="-1">Tienda pública</h2>
              <p>Los cambios se aplican al recargar la tienda.</p>
            </header>
            ${storeSettingsFormMarkup(mockups)}
          </div>
          <nav class="admin-config-related" aria-label="Gestión de ventas">
            <a href="#precios">Precios</a><a href="#cupones">Cupones</a><a href="#pedidos">Pedidos y pagos</a>
          </nav>
        </section>
        <section id="settings-config-transfer-accounts" data-settings-section="config-transfer-accounts" aria-labelledby="transfer-accounts-title" hidden>
          ${transferAccountSettingsMarkup()}
        </section>
        <section id="settings-config-appearance" data-settings-section="config-appearance" aria-labelledby="settings-appearance-title" hidden>
          <div class="admin-panel admin-config-panel">
            <header class="admin-config-heading">
              <h2 id="settings-appearance-title" tabindex="-1">Apariencia</h2>
              <p>Los cambios de modo claro u oscuro se guardan en este navegador.</p>
            </header>
            <div class="admin-theme-options">
              ${themeRow({label: 'Administración', description: 'Se aplica de inmediato en este panel.', id: 'admin-panel-theme-dark', status: 'admin-panel-theme-status', theme: adminTheme})}
              ${themeRow({label: 'Tienda pública', description: 'Se aplica al abrir o recargar la tienda.', id: 'admin-storefront-theme-dark', status: 'admin-storefront-theme-status', theme})}
            </div>
          </div>
        </section>
        <section id="settings-config-team" data-settings-section="config-team" aria-labelledby="settings-team-title" hidden>
          <div class="admin-panel admin-config-panel">
            <header class="admin-config-heading">
              <h2 id="settings-team-title" tabindex="-1">Equipo</h2>
            </header>
            <div class="admin-config-body">
              <h3>Avisos de pedidos</h3>
              <p>Envía un correo al equipo cuando entra un pedido. El envío requiere que Resend esté configurado.</p>
              ${notificationSettingsFormMarkup()}
            </div>
          </div>
          <div class="admin-panel admin-email-preview-panel">
            <header class="admin-config-heading admin-config-heading--action">
              <div><h3>Correos a clientes</h3><p>Revisa las plantillas de los correos automáticos.</p></div>
              <a class="admin-secondary" href="/email-preview.html" target="_blank" rel="noreferrer" aria-label="Abrir plantillas en una pestaña nueva">Abrir aparte <span aria-hidden="true">↗</span></a>
            </header>
            <details class="admin-config-row" id="admin-email-preview">
              <summary><strong>Ver plantillas</strong><span class="admin-config-chevron" aria-hidden="true"></span></summary>
              <div class="admin-email-preview-slot"></div>
            </details>
          </div>
        </section>
        <section id="settings-config-system" data-settings-section="config-system" aria-labelledby="settings-system-title" hidden>
          <div class="admin-panel admin-config-panel">
            <header class="admin-config-heading">
              <h2 id="settings-system-title" tabindex="-1">Sistema</h2>
            </header>
            <div class="admin-config-body">
              <h3>Catálogo SEO</h3>
              <p>Las fichas públicas y el sitemap se regeneran con los cambios del catálogo. Puedes solicitar una regeneración manual si necesitas volver a publicarlos.</p>
              <button id="admin-rebuild-catalog" class="admin-secondary" type="button">Regenerar páginas SEO</button>
              <p id="admin-rebuild-catalog-status" class="admin-config-status" role="status"></p>
            </div>
          </div>
        </section>
      </div>
    </div>`;
}

export function showSettingsSection(root, id, {focus = false} = {}) {
  const layout = root.querySelector('.admin-config-layout');
  if (!layout) return false;

  const activeId = isSettingsSection(id) ? id : sections[0].id;
  let activeSection;
  for (const section of layout.querySelectorAll('[data-settings-section]')) {
    section.hidden = section.dataset.settingsSection !== activeId;
    if (!section.hidden) activeSection = section;
  }
  for (const link of layout.querySelectorAll('[data-settings-link]')) {
    if (link.dataset.settingsLink === activeId) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (focus) {
    const heading = activeSection.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
    window.scrollTo(0, 0);
  }
  return true;
}
