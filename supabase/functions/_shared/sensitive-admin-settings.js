export const protectedStoreFields = [
  'whatsapp_number', 'support_email', 'catalog_purchase_method', 'personalized_purchase_method',
  'announcement_enabled', 'announcement_text', 'announcement_origin_text',
];
export const storeSettingsColumns = 'storefront_layout,whatsapp_number,support_email,catalog_purchase_method,personalized_purchase_method,hero_catalog_design_ids,announcement_enabled,announcement_text,announcement_origin_text,quality_review_fee_clp,front_large_clp,front_pocket_clp,back_large_clp,arm_clp';
const notificationColumns = 'enabled,recipient_email';

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const boolean = value => typeof value === 'boolean';
const string = (max, required = true) => value => typeof value === 'string' && value.length <= max && (!required || value.trim().length > 0);
const email = value => string(254, false)(value) && (!value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
const purchase = value => value === 'cart' || value === 'whatsapp';
const mockups = value => Array.isArray(value) && (value.length === 0 || value.length === 3)
  && new Set(value).size === value.length && value.every(id => Number.isSafeInteger(id) && id > 0);

const storefront = {
  whatsapp_number: value => typeof value === 'string' && /^56\d{9}$/.test(value),
  support_email: email,
  catalog_purchase_method: purchase,
  personalized_purchase_method: purchase,
  announcement_enabled: boolean,
  announcement_text: string(100, false),
  announcement_origin_text: string(100, false),
  storefront_layout: value => value === 'classic' || value === 'drop-wall',
  hero_catalog_design_ids: mockups,
};
const notifications = {enabled: boolean, recipient_email: email};
const account = {
  label: string(80), holder: string(120), bank: string(80), account_type: string(60), account_number: string(60),
  rut: string(24), email, active: boolean,
};

function fields(values, schema, requireAll = false) {
  if (!object(values)) return false;
  const entries = Object.entries(values);
  return entries.length > 0 && (!requireAll || entries.length === Object.keys(schema).length)
    && entries.every(([key, value]) => Object.hasOwn(schema, key) && schema[key](value));
}

function validMutation(body) {
  if (body.action === 'storefront') {
    return fields(body.changes, storefront) && protectedStoreFields.some(key => Object.hasOwn(body.changes, key));
  }
  if (body.action === 'notifications') return fields(body.changes, notifications);
  if (body.action === 'create') return fields(body.changes, account, true);
  if (!uuid(body.accountId) || !uuid(body.revision)) return false;
  if (body.action === 'update') return fields(body.changes, account, true);
  return body.action === 'delete' || body.action === 'set-default';
}

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json',
};
const reply = (body, status = 200) => new Response(JSON.stringify(body), {status, headers});
const fail = (error, status) => reply({error}, status);
const limited = error => error?.status === 429;
const retryLater = () => fail('Demasiados intentos. Espera unos minutos antes de volver a intentarlo.', 429);

async function applyMutation(admin, body) {
  if (body.action === 'storefront' || body.action === 'notifications') {
    const isStore = body.action === 'storefront';
    return await admin.from(isStore ? 'storefront_settings' : 'admin_notification_settings')
      .update({...body.changes, updated_at: new Date().toISOString()})
      .eq('id', true).select(isStore ? storeSettingsColumns : notificationColumns).single();
  }
  return await admin.rpc('mutate_admin_transfer_account', {
    operation: body.action,
    account_id: body.action === 'create' ? null : body.accountId,
    expected_revision: body.action === 'create' ? null : body.revision,
    account_details: body.action === 'create' || body.action === 'update' ? body.changes : null,
  });
}

export function createSensitiveSettingsHandler(clients) {
  return async request => {
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers});
    if (request.method !== 'POST') return fail('Método no permitido.', 405);
    const token = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return fail('Vuelve a iniciar sesión en Administración.', 401);
    const body = await request.json().catch(() => null);
    if (!object(body) || !validMutation(body)) return fail('Revisa los datos que quieres guardar.', 400);
    if (typeof body.password !== 'string' || body.password.length === 0 || body.password.length > 1024
      || typeof body.code !== 'string' || !/^\d{6}$/.test(body.code) || !uuid(body.factorId)
      || (body.captchaToken != null && !string(4096)(body.captchaToken))) {
      return fail('Ingresa tu contraseña y el código de 6 dígitos de tu autenticador.', 400);
    }

    try {
      const {caller, fresh, admin} = clients(token);
      const {data: userData, error: userError} = await caller.auth.getUser(token);
      if (userError || !userData?.user?.email) return fail('Vuelve a iniciar sesión en Administración.', 401);
      const user = userData.user;
      const {data: isAdmin, error: roleError} = await caller.rpc('is_admin');
      if (roleError || isAdmin !== true) return fail('No tienes permisos de administración.', 403);

      // Isolate the credential check from the user's administrative session.
      const {data: signedIn, error: passwordError} = await fresh.auth.signInWithPassword({
        email: user.email, password: body.password, options: {captchaToken: body.captchaToken},
      });
      if (limited(passwordError)) return retryLater();
      if (!signedIn?.session || passwordError) return fail('No pudimos verificar tu contraseña. Revísala e inténtalo nuevamente.', 403);
      try {
        if (signedIn.user?.id !== user.id) return fail('Vuelve a iniciar sesión en Administración.', 401);
        const {data: factors, error: factorError} = await fresh.auth.mfa.listFactors();
        if (limited(factorError)) return retryLater();
        if (factorError) return fail('No pudimos comprobar tu autenticador. Intenta nuevamente.', 503);
        if (!factors?.totp.some(factor => factor.id === body.factorId && factor.status === 'verified')) {
          return fail('Configura o selecciona un autenticador verificado para continuar.', 403);
        }
        const {data: verified, error: codeError} = await fresh.auth.mfa.challengeAndVerify({factorId: body.factorId, code: body.code});
        if (limited(codeError)) return retryLater();
        if (codeError || !verified?.access_token) return fail('El código no es válido o venció. Usa el código actual de tu autenticador.', 403);
        const {data: allowed, error: accessError} = await fresh.rpc('is_admin');
        if (accessError || allowed !== true) return fail('No tienes permisos de administración.', 403);

        const {data, error} = await applyMutation(admin, body);
        if (error?.code === 'PT409') return reply({error: 'La cuenta cambió o ya no admite esta acción. Cierra la ventana para actualizar la lista.', stale: true}, 409);
        if (error?.code === '23514') return fail('Los datos no se pudieron guardar. Revisa los valores ingresados.', 400);
        if (error || data == null) return fail('No pudimos guardar el cambio. Intenta nuevamente.', 500);
        return reply({result: data});
      } finally {
        await fresh.auth.signOut({scope: 'local'}).catch(() => {});
      }
    } catch {
      return fail('No pudimos completar la verificación. Intenta nuevamente.', 503);
    }
  };
}
