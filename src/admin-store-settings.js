import {protectedStoreFields} from '../supabase/functions/_shared/sensitive-admin-settings.js';
import {confirmSensitiveSettings} from './admin-sensitive-confirmation.js';
import {fetchStoreSettings, saveStoreSettings, normalizeStoreSettings, validateStoreSettings} from './store-settings.js';

const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const option = (name, value, label, help) => `
  <label class="admin-config-choice">
    <input type="radio" name="${name}" value="${value}">
    <span><strong>${label}</strong><small>${help}</small></span>
  </label>`;

const row = (id, title, content) => `
  <details class="admin-config-row" data-store-setting="${id}">
    <summary>
      <span class="admin-config-row-label"><strong>${title}</strong><span data-setting-value></span></span>
      <span class="admin-config-draft" data-setting-draft hidden>Pendiente</span>
      <span class="admin-config-chevron" aria-hidden="true"></span>
    </summary>
    <div class="admin-config-fields">${content}</div>
  </details>`;

const footer = ({save, loading}) => `
  <div class="admin-config-footer">
    <div class="admin-config-feedback">
      <p class="admin-config-status" data-settings-status role="status">${loading}</p>
      <button class="admin-secondary" type="button" data-settings-retry hidden>Reintentar</button>
    </div>
    <button class="admin-primary" type="submit" disabled>${save}</button>
  </div>`;

export function storeSettingsFormMarkup(mockups) {
  const mockupOptions = mockups.map(({id, name, collection, photo}) => `
    <label class="admin-hero-mockup-option">
      <input type="checkbox" name="hero_catalog_design_ids" value="${id}">
      <img src="${safe(photo)}" alt="" loading="lazy" width="180" height="240">
      <span><strong>${safe(name)}</strong><small>${safe(collection)}</small></span>
      <b aria-hidden="true">✓</b>
    </label>`).join('');

  return `
    <form id="admin-store-settings" class="admin-settings-form" aria-busy="true">
      <fieldset hidden disabled aria-label="Ajustes de la tienda pública">
        ${row('contact', 'Contacto público', `
          <div class="admin-settings-grid">
            <label for="settings-whatsapp">WhatsApp de contacto
              <input id="settings-whatsapp" name="whatsapp_number" type="tel" autocomplete="tel" aria-describedby="settings-whatsapp-help" required>
              <small id="settings-whatsapp-help">Ingresa 56 seguido de los 9 dígitos del número.</small>
            </label>
            <label for="settings-email">Correo de contacto
              <input id="settings-email" name="support_email" type="email" autocomplete="email" aria-describedby="settings-email-help">
              <small id="settings-email-help">Opcional. Aparece en el pie de página.</small>
            </label>
          </div>`)}
        ${row('purchase', 'Métodos de compra', `
          <p>Elige el canal predeterminado. Puedes definir excepciones en <a href="#productos">Productos</a>.</p>
          <div class="admin-settings-grid">
            <fieldset class="admin-config-choices">
              <legend>Productos del catálogo</legend>
              ${option('catalog_purchase_method', 'cart', 'Carrito', 'El cliente compra y paga en la tienda.')}
              ${option('catalog_purchase_method', 'whatsapp', 'WhatsApp', 'El cliente inicia el pedido por chat.')}
            </fieldset>
            <fieldset class="admin-config-choices">
              <legend>Productos personalizados</legend>
              ${option('personalized_purchase_method', 'cart', 'Carrito', 'El cliente personaliza y paga en la tienda.')}
              ${option('personalized_purchase_method', 'whatsapp', 'WhatsApp', 'El cliente envía su solicitud por chat.')}
            </fieldset>
          </div>`)}
        ${row('layout', 'Diseño de la tienda', `
          <fieldset class="admin-config-choices admin-settings-grid" aria-label="Diseño de la tienda">
            ${option('storefront_layout', 'classic', 'Diseño actual', 'Portada y catálogo clásicos.')}
            ${option('storefront_layout', 'drop-wall', 'Drop Wall', 'Portada de regalos y catálogo con fotos de borde a borde.')}
          </fieldset>`)}
        ${row('hero', 'Mockups de portada', `
          <p>Elige las tres imágenes de la segunda lámina de inicio o deja la selección automática.</p>
          <p data-mockup-count tabindex="-1"></p>
          <div class="admin-hero-mockup-grid" data-mockup-grid>${mockupOptions}</div>
          ${mockupOptions ? '' : '<p>No hay mockups publicados para poleras. Puedes subirlos en <a href="#disenos">Diseños</a>.</p>'}`)}
        ${row('announcement', 'Aviso superior', `
          <label class="admin-settings-check"><input name="announcement_enabled" type="checkbox"> Mostrar aviso superior</label>
          <div class="admin-config-fields" data-announcement-fields>
            <div class="admin-settings-grid">
              <label>Texto principal<input name="announcement_text" type="text" maxlength="100" required></label>
              <label>Texto complementario<input name="announcement_origin_text" type="text" maxlength="100" required></label>
            </div>
            <div class="admin-announcement-preview">
              <span>Vista previa</span>
              <div><span data-announcement-main></span><span data-announcement-extra></span></div>
            </div>
          </div>`)}
      </fieldset>
      ${footer({save: 'Guardar cambios', loading: 'Cargando configuración…'})}
    </form>`;
}

export function notificationSettingsFormMarkup() {
  return `
    <form id="admin-notification-settings" class="admin-settings-form" aria-busy="true">
      <fieldset class="admin-config-fields" hidden disabled aria-label="Avisos internos">
        <label class="admin-settings-check"><input name="enabled" type="checkbox"> Enviar avisos internos</label>
        <label data-notification-recipient>Correo destinatario
          <input name="recipient_email" type="email" autocomplete="email" aria-describedby="notification-email-help">
          <small id="notification-email-help">Si lo dejas vacío, se usa el correo configurado en el servidor.</small>
        </label>
      </fieldset>
      ${footer({save: 'Guardar avisos', loading: 'Cargando avisos…'})}
    </form>`;
}

function bindSettingsForm(form, {load, save, fill, read, refresh, validate = () => '', messages}) {
  const fields = form.querySelector(':scope > fieldset');
  const status = form.querySelector('[data-settings-status]');
  const retry = form.querySelector('[data-settings-retry]');
  const submit = form.querySelector('[type="submit"]');
  const saveLabel = submit.textContent;
  let saved;
  let busy = false;

  function setStatus(message, state = '') {
    status.dataset.state = state;
    if (status.textContent !== message) status.textContent = message;
  }

  function setBusy(value) {
    busy = value;
    form.setAttribute('aria-busy', String(value));
    fields.disabled = value || !saved;
  }

  function update() {
    if (busy || !saved) return;
    const draft = read(saved);
    refresh(draft, saved);
    const hasChanges = !sameValue(draft, saved);
    submit.disabled = !hasChanges;
    setStatus(hasChanges ? 'Tienes cambios sin guardar.' : 'Sin cambios pendientes.');
  }

  async function loadSettings() {
    retry.hidden = true;
    setBusy(true);
    setStatus(messages.loading);
    try {
      saved = await load();
      fill(saved);
      fields.hidden = false;
    } catch {
      setStatus(messages.loadError, 'error');
      retry.hidden = false;
    } finally {
      setBusy(false);
    }
    update();
  }

  retry.onclick = loadSettings;
  form.addEventListener('input', update);
  form.addEventListener('invalid', event => {
    const section = event.target.closest('details');
    if (section) section.open = true;
  }, true);
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy || !saved) return;
    const draft = read(saved);
    if (sameValue(draft, saved)) return;
    const validation = validate(draft);
    if (validation) {
      setStatus(validation, 'error');
      return;
    }
    setBusy(true);
    submit.disabled = true;
    submit.textContent = 'Guardando…';
    setStatus('Guardando cambios…');
    try {
      const next = await save(draft, saved);
      if (!next) {
        setStatus('Tienes cambios sin guardar.');
        return;
      }
      saved = next;
      fill(saved);
      refresh(saved, saved);
      setStatus(messages.saved, 'success');
    } catch {
      submit.disabled = false;
      setStatus(messages.saveError, 'error');
    } finally {
      setBusy(false);
      submit.textContent = saveLabel;
      submit.disabled = sameValue(read(saved), saved);
      if (!submit.disabled && document.activeElement === document.body) submit.focus();
    }
  };
  void loadSettings();
}

export function wireStoreSettings(root, supabase) {
  const form = root.querySelector('#admin-store-settings');
  const fields = form.elements;
  const mockupInputs = () => [...form.querySelectorAll('[name="hero_catalog_design_ids"]')];
  const mockupCount = form.querySelector('[data-mockup-count]');
  const announcementFields = form.querySelector('[data-announcement-fields]');
  const announcementMain = form.querySelector('[data-announcement-main]');
  const announcementExtra = form.querySelector('[data-announcement-extra]');
  const rows = Object.fromEntries([...form.querySelectorAll('[data-store-setting]')].map(section => [section.dataset.storeSetting, section]));
  const activeMockupIds = new Set(mockupInputs().map(input => Number(input.value)));
  const purchaseLabel = method => method === 'whatsapp' ? 'WhatsApp' : 'Carrito';
  const summaries = [
    ['contact', ['whatsapp_number', 'support_email'], settings => [`+${settings.whatsapp_number}`, settings.support_email].filter(Boolean).join(' · ')],
    ['purchase', ['catalog_purchase_method', 'personalized_purchase_method'], settings => `Catálogo: ${purchaseLabel(settings.catalog_purchase_method)} · Personalizados: ${purchaseLabel(settings.personalized_purchase_method)}`],
    ['layout', ['storefront_layout'], settings => settings.storefront_layout === 'drop-wall' ? 'Drop Wall' : 'Diseño actual'],
    ['hero', ['hero_catalog_design_ids'], settings => settings.hero_catalog_design_ids.length ? `${settings.hero_catalog_design_ids.length} de 3 seleccionados` : 'Selección automática'],
    ['announcement', ['announcement_enabled', 'announcement_text', 'announcement_origin_text'], settings => settings.announcement_enabled ? `Visible · ${settings.announcement_text}` : 'Oculto'],
  ];

  function read(saved) {
    const checked = mockupInputs().filter(input => input.checked).map(input => Number(input.value));
    const retained = saved.hero_catalog_design_ids.filter(id => checked.includes(id));
    const appended = checked.filter(id => !retained.includes(id));
    return normalizeStoreSettings({
      ...saved,
      whatsapp_number: fields.whatsapp_number.value,
      support_email: fields.support_email.value,
      catalog_purchase_method: fields.catalog_purchase_method.value,
      personalized_purchase_method: fields.personalized_purchase_method.value,
      storefront_layout: fields.storefront_layout.value,
      hero_catalog_design_ids: [...retained, ...appended],
      announcement_enabled: fields.announcement_enabled.checked,
      announcement_text: fields.announcement_text.value,
      announcement_origin_text: fields.announcement_origin_text.value,
    });
  }

  function fill(settings) {
    for (const [, names] of summaries) {
      for (const name of names) {
        if (name === 'hero_catalog_design_ids') continue;
        if (name === 'announcement_enabled') fields[name].checked = settings[name];
        else fields[name].value = settings[name];
      }
    }
    form.querySelectorAll('[data-unavailable-mockup]').forEach(node => node.remove());
    const grid = form.querySelector('[data-mockup-grid]');
    for (const id of settings.hero_catalog_design_ids.filter(id => !activeMockupIds.has(id))) {
      grid.insertAdjacentHTML('beforeend', `<label class="admin-settings-check" data-unavailable-mockup><input type="checkbox" name="hero_catalog_design_ids" value="${id}"> Mockup no disponible (${id})</label>`);
    }
    mockupInputs().forEach(input => { input.checked = settings.hero_catalog_design_ids.includes(Number(input.value)); });
  }

  function refresh(draft, saved) {
    for (const [id, names, summary] of summaries) {
      rows[id].querySelector('[data-setting-value]').textContent = summary(draft);
      rows[id].querySelector('[data-setting-draft]').hidden = names.every(name => sameValue(draft[name], saved[name]));
    }
    const selected = draft.hero_catalog_design_ids.length;
    mockupInputs().forEach(input => { input.disabled = !input.checked && selected === 3; });
    mockupCount.textContent = selected ? `${selected} de 3 seleccionados` : 'Selección automática';
    announcementFields.hidden = !draft.announcement_enabled;
    for (const control of [fields.announcement_text, fields.announcement_origin_text]) control.disabled = !draft.announcement_enabled;
    announcementMain.textContent = draft.announcement_text;
    announcementExtra.textContent = draft.announcement_origin_text;
  }

  function validate(draft) {
    const message = validateStoreSettings(draft);
    if (!message) return '';
    let target;
    if (!/^56\d{9}$/.test(draft.whatsapp_number)) target = fields.whatsapp_number;
    else if (draft.support_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.support_email)) target = fields.support_email;
    else if (draft.hero_catalog_design_ids.length % 3) target = mockupCount;
    else if (draft.announcement_enabled && !draft.announcement_text) target = fields.announcement_text;
    if (target) {
      target.closest('details').open = true;
      target.focus();
    }
    return message;
  }

  bindSettingsForm(form, {
    load: () => fetchStoreSettings(supabase),
    async save(draft, saved) {
      const changedFields = Object.keys(draft).filter(name => !sameValue(draft[name], saved[name]));
      if (!changedFields.some(name => protectedStoreFields.includes(name))) {
        return saveStoreSettings(supabase, draft, {fields: changedFields});
      }
      const changes = Object.fromEntries(changedFields.map(name => [name, draft[name]]));
      const confirmation = await confirmSensitiveSettings(supabase, {action: 'storefront', changes}, {
        title: 'Autorizar cambios en la tienda',
        description: 'Confirma tu identidad para cambiar el contacto público, los métodos de compra o el aviso superior.',
        action: 'Guardar cambios',
      });
      return confirmation ? normalizeStoreSettings(confirmation.value) : null;
    },
    read, fill, refresh, validate,
    messages: {
      loading: 'Cargando configuración…',
      loadError: 'No pudimos cargar la configuración de la tienda.',
      saved: 'Cambios guardados. Recarga la tienda para verlos.',
      saveError: 'No pudimos guardar los cambios. Puedes volver a intentarlo.',
    },
  });
}

export function wireAdminNotifications(root, supabase) {
  const form = root.querySelector('#admin-notification-settings');
  const {enabled, recipient_email: recipient} = form.elements;
  const settings = () => supabase.from('admin_notification_settings');
  const normalize = data => ({enabled: data.enabled, recipient_email: data.recipient_email || ''});
  bindSettingsForm(form, {
    async load() {
      const {data, error} = await settings().select('enabled,recipient_email').eq('id', true).single();
      if (error) throw error;
      return normalize(data);
    },
    async save(draft, saved) {
      const changes = Object.fromEntries(Object.entries(draft).filter(([name, value]) => value !== saved[name]));
      const confirmation = await confirmSensitiveSettings(supabase, {action: 'notifications', changes}, {
        title: 'Autorizar cambios en avisos',
        description: 'Confirma tu identidad para cambiar quién recibe los avisos de pedidos o si se envían.',
        action: 'Guardar avisos',
      });
      return confirmation ? normalize(confirmation.value) : null;
    },
    fill(data) {
      enabled.checked = data.enabled;
      recipient.value = data.recipient_email;
    },
    read(saved) {
      return {enabled: enabled.checked, recipient_email: enabled.checked ? recipient.value.trim().toLowerCase() : saved.recipient_email};
    },
    refresh(draft) {
      recipient.closest('label').hidden = !draft.enabled;
      recipient.disabled = !draft.enabled;
    },
    messages: {
      loading: 'Cargando avisos…',
      loadError: 'No pudimos cargar los avisos de pedidos.',
      saved: 'Avisos guardados.',
      saveError: 'No pudimos guardar los avisos. Puedes volver a intentarlo.',
    },
  });
}
