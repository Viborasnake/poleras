import assert from 'node:assert/strict';
import test from 'node:test';
import {loadTransferAccount} from '../supabase/functions/_shared/transfer-account.js';

const account = {
  holder: 'Taller de ejemplo',
  bank: 'Banco A',
  account_type: 'Vista',
  account_number: '001234',
  rut: '1-9',
  email: '',
};

function adminWithResult(result) {
  const filters = [];
  const query = {
    select(columns) {
      assert.deepEqual(columns.split(','), Object.keys(account));
      return query;
    },
    eq(field, value) {
      filters.push([field, value]);
      return query;
    },
    async maybeSingle() {
      assert.deepEqual(filters, [['is_default', true], ['active', true]]);
      return result;
    },
  };
  return {
    from(table) {
      assert.equal(table, 'admin_transfer_accounts');
      return query;
    },
  };
}

test('uses the active default transfer account before checking the legacy configuration', async () => {
  const result = await loadTransferAccount(adminWithResult({data: account}), () => assert.fail('Unexpected fallback'));
  assert.deepEqual(result, account);
});

test('reads the legacy transfer configuration when no default has been picked', async () => {
  const admin = adminWithResult({data: null});
  const settings = Object.fromEntries(Object.entries(account).map(([key, value]) => [
    'BANK_TRANSFER_' + key.toUpperCase(), ' ' + value + ' ',
  ]));
  assert.deepEqual(await loadTransferAccount(admin, name => settings[name]), account);
  assert.equal(await loadTransferAccount(adminWithResult({data: null}), () => undefined), null);
});

test('does not send customers to the legacy account if the configured default could not be read', async context => {
  context.mock.method(console, 'error', () => {});
  const admin = adminWithResult({data: null, error: {code: 'DB_ERROR'}});
  assert.equal(await loadTransferAccount(admin, () => assert.fail('Unexpected fallback')), null);
});
