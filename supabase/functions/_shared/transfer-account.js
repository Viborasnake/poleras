const fields = ['holder', 'bank', 'account_type', 'account_number', 'rut', 'email'];

export async function loadTransferAccount(admin, getEnv = name => Deno.env.get(name)) {
  const {data, error} = await admin.from('admin_transfer_accounts')
    .select(fields.join(','))
    .eq('is_default', true)
    .eq('active', true)
    .maybeSingle();

  if (error) {
    console.error('Could not load the default transfer account', error.code);
    return null;
  }

  const account = data ?? Object.fromEntries(fields.map(field => [
    field, String(getEnv('BANK_TRANSFER_' + field.toUpperCase()) || '').trim(),
  ]));
  return account.holder && account.bank && account.account_number && account.rut ? account : null;
}
