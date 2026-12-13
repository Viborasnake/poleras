import {confirmSensitiveSettings} from './admin-sensitive-confirmation.js';
import {showOrderDialog} from './admin-order-dialog.js';
import {escapeHtml} from './admin-ui.js';

const table = 'admin_transfer_accounts';
const fields = [
  ['holder', 'Titular', 120], ['bank', 'Banco o institución', 80],
  ['account_type', 'Tipo de cuenta', 60], ['account_number', 'Número de cuenta', 60],
  ['rut', 'RUT', 24], ['email', 'Correo para comprobantes (opcional)', 254],
];
const columns = ['id', 'label', 'active', 'is_default', 'revision', ...fields.map(([name]) => name)].join(',');
const manualSource = 'manual';
const pickerAccounts = new WeakMap();

const readTransferFields = form => Object.fromEntries(fields.map(([name]) => [name, form.elements.namedItem(`transfer_${name}`).value.trim()]));
const accountLabel = account => `${account.label} · termina en ${account.account_number.slice(-4)}`;

export function transferAccountPickerMarkup({existingTransfer = false, statusId = 'manual-transfer-account-status'} = {}) {
  return `<div class="admin-transfer-picker" data-transfer-picker>
    <label>Cuenta de transferencia<select name="transfer_account_id" aria-describedby="${statusId}">
      <option value="">Selecciona una cuenta</option><option value="manual" ${existingTransfer ? 'selected' : ''}>Ingresar otra cuenta</option>
    </select></label>
    <p id="${statusId}" class="admin-form-hint" role="status"></p>
    <button type="button" class="admin-secondary" data-retry-transfer-accounts hidden>Reintentar</button>
  </div>`;
}

export function transferForManualOrder(form) {
  if (!form.elements.payment_transfer_enabled.checked) return null;
  const source = form.elements.transfer_account_id.value;
  if (source === manualSource) {
    const transfer = readTransferFields(form);
    return Object.values(transfer).some(Boolean) ? transfer : null;
  }
  const account = pickerAccounts.get(form)?.get(source);
  return account ? Object.fromEntries(fields.map(([name]) => [name, account[name]])) : null;
}

export function wireManualTransferAccounts(form, supabase) {
  const picker = form.querySelector('[data-transfer-picker]');
  const status = picker.querySelector('[role="status"]');
  const retry = picker.querySelector('[data-retry-transfer-accounts]');
  const select = form.elements.transfer_account_id;
  async function load() {
    if (picker.getAttribute('aria-busy') === 'true') return;
    picker.setAttribute('aria-busy', 'true');
    status.textContent = 'Cargando cuentas guardadas…';
    retry.hidden = true;
    const {data, error} = await supabase.from(table).select(columns).eq('active', true).order('label');
    if (!form.isConnected) return;
    picker.removeAttribute('aria-busy');
    const accounts = data ?? [];
    pickerAccounts.set(form, new Map(accounts.map(account => [account.id, account])));
    const previous = select.value;
    const preferred = accounts.find(account => account.is_default) ?? (accounts.length === 1 ? accounts[0] : null);
    const options = accounts.map(account => new Option(accountLabel(account) + (account.is_default ? ' · Predeterminada' : ''), account.id));
    select.replaceChildren(new Option('Selecciona una cuenta', ''), ...options, new Option('Ingresar otra cuenta', manualSource));
    select.value = previous === manualSource || accounts.some(account => account.id === previous)
      ? previous : preferred?.id ?? (accounts.length ? '' : manualSource);
    status.textContent = error ? 'No pudimos cargar las cuentas guardadas. Puedes reintentar o ingresar los datos del pedido.'
      : accounts.length ? '' : 'Puedes guardar cuentas en Configuración → Cuentas de transferencia.';
    retry.hidden = !error;
    select.dispatchEvent(new Event('change', {bubbles: true}));
  }
  retry.onclick = load;
  return load;
}

export function transferAccountSettingsMarkup() {
  return `<section id="config-transfer-accounts" class="admin-panel admin-settings-panel admin-transfer-settings" aria-labelledby="transfer-accounts-title">
    <div class="admin-panel-head"><div><h2 id="transfer-accounts-title">Cuentas de transferencia</h2><p>Elige la cuenta predeterminada para nuevas transferencias. Agregar, editar, eliminar o cambiar la predeterminada requiere verificación en dos pasos.</p></div>
      <button type="button" class="admin-primary" data-add-transfer-account disabled>Agregar cuenta</button></div>
    <p class="admin-form-status" role="status"></p>
    <button class="admin-secondary" type="button" data-retry-transfer-accounts hidden>Reintentar</button>
    <ul class="admin-transfer-account-list" aria-label="Cuentas guardadas"></ul>
  </section>`;
}

export function wireTransferAccountSettings(root, supabase) {
  const panel = root.querySelector('#config-transfer-accounts');
  const list = panel.querySelector('ul');
  const status = panel.querySelector('[role="status"]');
  const add = panel.querySelector('[data-add-transfer-account]');
  const retry = panel.querySelector('[data-retry-transfer-accounts]');

  async function load(message = '', focusId = '') {
    add.disabled = true;
    retry.hidden = true;
    status.textContent = 'Cargando cuentas…';
    const {data, error} = await supabase.from(table).select(columns).order('active', {ascending: false}).order('label');
    if (!panel.isConnected) return;
    if (error) {
      list.replaceChildren();
      status.textContent = message ? `${message} No pudimos actualizar la lista.` : 'No pudimos cargar las cuentas de transferencia.';
      retry.hidden = false;
      if (focusId) retry.focus();
      return;
    }
    list.innerHTML = data.map(account => `<li><div><strong>${escapeHtml(accountLabel(account))}</strong><small>${escapeHtml(account.bank)}${account.is_default ? ' · Predeterminada' : account.active ? '' : ' · Pausada'}</small>
      ${account.is_default ? '<small>Para eliminarla, elige otra cuenta predeterminada.</small>' : ''}</div>
      <span class="admin-transfer-account-actions">${account.active && !account.is_default ? `<button class="admin-secondary" type="button" data-set-default aria-label="Usar ${escapeHtml(account.label)} como predeterminada">Usar como predeterminada</button>` : ''}
      <button class="admin-secondary" type="button" data-edit-account aria-label="Editar cuenta ${escapeHtml(account.label)}">Editar</button>
      <button class="admin-secondary" type="button" data-transfer-delete aria-label="Eliminar cuenta ${escapeHtml(account.label)}" ${account.is_default ? 'disabled' : ''}>Eliminar</button></span></li>`).join('');
    const buttons = [...list.querySelectorAll('[data-edit-account]')];
    [...list.children].forEach((row, index) => {
      const account = data[index];
      buttons[index].onclick = () => edit(account);
      row.querySelector('[data-transfer-delete]').onclick = () => confirmAccountAction(account, 'delete');
      const selectDefault = row.querySelector('[data-set-default]');
      if (selectDefault) selectDefault.onclick = () => confirmAccountAction(account, 'set-default');
    });
    status.textContent = message || (data.length
      ? data.some(account => account.is_default) ? '' : 'Selecciona una cuenta predeterminada.'
      : 'Aún no tienes cuentas guardadas.');
    add.disabled = false;
    if (focusId) (buttons[data.findIndex(account => account.id === focusId)] ?? add).focus();
  }

  async function confirmAccountAction(account, action) {
    const removing = action === 'delete';
    const confirmation = await confirmSensitiveSettings(supabase, {action, accountId: account.id, revision: account.revision}, {
      title: removing ? 'Eliminar cuenta de transferencia' : 'Cambiar cuenta predeterminada',
      description: removing
        ? `Se eliminará ${accountLabel(account)}. Los pedidos con instrucciones emitidas conservan sus datos de pago.`
        : `${accountLabel(account)} se usará para nuevas transferencias de la tienda, las cotizaciones y los pedidos manuales.`,
      action: removing ? 'Eliminar cuenta' : 'Cambiar predeterminada',
      danger: removing,
    });
    if (!confirmation || !panel.isConnected) return;
    const message = confirmation.stale ? 'Lista actualizada.' : removing ? 'Cuenta eliminada.' : 'Cuenta predeterminada guardada.';
    await load(message, account.id);
  }

  function edit(account) {
    const dialog = document.createElement('dialog');
    dialog.className = 'admin-dialog admin-payment-dialog';
    dialog.innerHTML = `<form><div class="dialog-title"><h2>${account ? 'Editar cuenta de transferencia' : 'Agregar cuenta de transferencia'}</h2><button type="button" class="dialog-close" aria-label="Cerrar"></button></div>
      <fieldset class="admin-form-section"><legend>Datos de la cuenta</legend><div class="admin-form-grid">
        <label class="admin-form-wide">Nombre para identificarla<input name="label" required maxlength="80" value="${escapeHtml(account?.label ?? '')}" placeholder="Ej. Scotiabank"></label>
        ${fields.map(([name, label, max]) => `<label>${label}<input name="transfer_${name}" maxlength="${max}" ${name === 'email' ? 'type="email"' : 'required'} value="${escapeHtml(account?.[name] ?? '')}"></label>`).join('')}
      </div><label class="admin-check"><input name="active" type="checkbox" ${account?.active !== false ? 'checked' : ''} ${account?.is_default ? 'disabled' : ''}> Disponible para nuevos pedidos</label>
      ${account?.is_default ? '<p class="admin-form-hint">Para pausar esta cuenta, elige primero otra como predeterminada.</p>' : ''}</fieldset>
      <div class="dialog-actions"><button type="button" class="admin-secondary dialog-cancel">Cancelar</button><button type="submit" class="admin-primary">Guardar cuenta</button></div>
      <p class="admin-form-status" role="alert"></p></form>`;
    panel.append(dialog);
    const form = dialog.querySelector('form');
    const submit = form.querySelector('[type="submit"]');
    const close = [...form.querySelectorAll('.dialog-close, .dialog-cancel')];
    close.forEach(button => { button.onclick = () => dialog.close(); });
    dialog.addEventListener('close', () => dialog.remove(), {once: true});
    showOrderDialog(dialog);

    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const result = form.querySelector('[role="alert"]');
      const empty = [...form.querySelectorAll('input[required]')].find(field => !field.value.trim());
      if (empty) {
        result.textContent = 'Completa los datos de la cuenta para guardarla.';
        empty.focus();
        return;
      }
      const changes = {
        ...readTransferFields(form), label: form.elements.label.value.trim(),
        active: form.elements.active.checked,
      };
      dialog.setAttribute('aria-busy', 'true');
      [submit, ...close].forEach(button => { button.disabled = true; });
      result.textContent = '';
      try {
        const mutation = account ? {action: 'update', accountId: account.id, revision: account.revision, changes} : {action: 'create', changes};
        const confirmation = await confirmSensitiveSettings(supabase, mutation, {
          title: account ? 'Autorizar edición de cuenta' : 'Autorizar nueva cuenta',
          description: `Confirma tu identidad para guardar ${changes.label} · termina en ${changes.account_number.slice(-4)}.`,
          action: 'Guardar cuenta',
        });
        if (!confirmation || !panel.isConnected) return;
        dialog.close();
        await load(confirmation.stale ? 'Lista actualizada.' : 'Cuenta guardada.', confirmation.value ?? account?.id);
      } finally {
        dialog.removeAttribute('aria-busy');
        [submit, ...close].forEach(button => { button.disabled = false; });
        if (dialog.open) submit.focus();
      }
    };
  }

  add.onclick = () => edit();
  retry.onclick = () => load();
  void load();
}
