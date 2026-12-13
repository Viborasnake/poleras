import {requestCaptchaToken} from './auth-captcha.js';
import {showOrderDialog} from './admin-order-dialog.js';
import {escapeHtml} from './admin-ui.js';

export function confirmSensitiveSettings(supabase, mutation, {title, description, action, danger = false}) {
  const opener = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'admin-dialog admin-payment-dialog admin-sensitive-dialog';
  dialog.innerHTML = `
    <form>
      <header class="dialog-title"><h2>${escapeHtml(title)}</h2><button type="button" class="dialog-close" aria-label="Cerrar"></button></header>
      <p class="admin-order-confirm-message">${escapeHtml(description)}</p>
      <div class="admin-sensitive-setup" hidden>
        <p>Configura una app de autenticación en tu teléfono para autorizar cambios.</p>
        <button type="button" class="admin-secondary" data-enroll>Configurar autenticador</button>
        <div class="admin-sensitive-qr" hidden>
          <p>Escanea el código QR en la app y escribe el código de 6 dígitos que aparezca.</p>
          <img alt="Código QR para configurar tu autenticador" width="176" height="176">
          <details><summary>Ver clave de configuración manual</summary><code></code></details>
        </div>
      </div>
      <fieldset class="admin-form-section" hidden disabled>
        <legend>Verificación en dos pasos</legend>
        <div class="admin-form-grid">
          <label class="admin-form-wide" hidden>Autenticador<select name="factorId"></select></label>
          <label>Contraseña actual<input name="password" type="password" autocomplete="current-password" required></label>
          <label>Código del autenticador<input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label>
        </div>
      </fieldset>
      <p class="admin-form-status" role="status">Buscando tu autenticador…</p>
      <div class="dialog-actions">
        <button type="button" class="admin-secondary dialog-cancel">Cancelar</button>
        <button type="submit" class="${danger ? 'admin-danger' : 'admin-primary'}" disabled>${escapeHtml(action)}</button>
      </div>
    </form>`;
  const form = dialog.querySelector('form');
  const fields = form.querySelector('fieldset');
  const status = form.querySelector('[role="status"]');
  const submit = form.querySelector('[type="submit"]');
  const closer = [...form.querySelectorAll('.dialog-close, .dialog-cancel')];
  const {factorId, password, code} = form.elements;
  const setup = form.querySelector('.admin-sensitive-setup');
  const enroll = setup.querySelector('[data-enroll]');
  const qr = setup.querySelector('.admin-sensitive-qr');
  let pendingFactor = null;
  let result = null;

  function setBusy(busy) {
    dialog.setAttribute('aria-busy', String(busy));
    closer.forEach(button => { button.disabled = busy; });
    fields.disabled = busy || (!pendingFactor && !factorId.value) || result?.stale === true;
    submit.disabled = fields.disabled;
    enroll.disabled = busy;
  }

  async function loadFactors() {
    const {data, error} = await supabase.auth.mfa.listFactors().catch(() => ({error: true}));
    if (!dialog.open) return false;
    if (error || !data) {
      fields.hidden = true;
      status.textContent = 'No pudimos cargar tu autenticador. Cierra la ventana e intenta nuevamente.';
      return false;
    }
    const ready = data.totp.length > 0;
    factorId.replaceChildren(...data.totp.map((factor, index) => new Option(factor.friendly_name || `Autenticador ${index + 1}`, factor.id)));
    factorId.closest('label').hidden = data.totp.length <= 1;
    password.closest('label').hidden = !ready;
    password.disabled = !ready;
    setup.hidden = ready;
    fields.hidden = !ready;
    setBusy(false);
    status.textContent = '';
    return ready;
  }

  enroll.onclick = async () => {
    setBusy(true);
    status.textContent = 'Preparando autenticador…';
    try {
      const {data, error} = await supabase.auth.mfa.enroll({factorType: 'totp', issuer: 'Droska'});
      if (error || !data) throw new Error('No pudimos configurar el autenticador. Intenta nuevamente.');
      pendingFactor = data.id;
      qr.querySelector('img').src = data.totp.qr_code;
      qr.querySelector('code').textContent = data.totp.secret;
      qr.hidden = false;
      enroll.hidden = true;
      fields.hidden = false;
      submit.textContent = 'Activar autenticador';
      status.textContent = '';
    } catch {
      status.textContent = 'No pudimos configurar el autenticador. Intenta nuevamente.';
    } finally {
      setBusy(false);
    }
    if (pendingFactor) code.focus();
  };

  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    setBusy(true);
    status.textContent = 'Verificando…';
    try {
      if (pendingFactor) {
        const {error} = await supabase.auth.mfa.challengeAndVerify({factorId: pendingFactor, code: code.value});
        if (error) throw new Error('No pudimos activar el autenticador. Revisa el código e intenta nuevamente.');
        pendingFactor = null;
        qr.querySelector('img').removeAttribute('src');
        qr.querySelector('code').textContent = '';
        setup.hidden = true;
        submit.textContent = action;
        if (await loadFactors()) status.textContent = 'Autenticador activado. Ingresa tu contraseña y un código para autorizar este cambio.';
        return;
      }

      // Auth may invalidate lower-assurance sessions when it verifies TOTP.
      // Upgrade the panel session before verifying independently at the server.
      const {data: assurance, error: sessionError} = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (sessionError || !assurance?.currentLevel) throw new Error('Vuelve a iniciar sesión en Administración.');
      if (assurance.currentLevel !== 'aal2') {
        const {error} = await supabase.auth.mfa.challengeAndVerify({factorId: factorId.value, code: code.value});
        if (error) throw new Error('El código no es válido o venció. Usa el código actual de tu autenticador.');
      }
      const captchaToken = await requestCaptchaToken();
      const {data, error} = await supabase.functions.invoke('admin-sensitive-settings', {
        body: {...mutation, password: password.value, code: code.value, factorId: factorId.value, captchaToken},
      });
      if (error) {
        const response = await error.context?.json?.().catch(() => null);
        if (response?.stale === true) result = {stale: true};
        throw new Error(response?.error || 'No pudimos guardar el cambio. Intenta nuevamente.');
      }
      if (data?.result == null) throw new Error('No pudimos confirmar el guardado. Revisa el estado antes de volver a intentar.');
      result = {value: data.result};
      dialog.close();
    } catch (error) {
      status.textContent = error.message || 'No pudimos verificar el cambio.';
    } finally {
      password.value = '';
      code.value = '';
      setBusy(false);
      if (dialog.open && !submit.disabled) (pendingFactor ? code : password).focus();
    }
  };

  closer.forEach(button => { button.onclick = () => dialog.close(); });
  document.body.append(dialog);
  showOrderDialog(dialog);
  void loadFactors();
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      if (pendingFactor) void supabase.auth.mfa.unenroll({factorId: pendingFactor}).catch(() => {});
      dialog.remove();
      if (opener?.isConnected && !opener.disabled) opener.focus();
      resolve(result);
    }, {once: true});
  });
}
