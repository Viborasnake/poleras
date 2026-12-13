import assert from 'node:assert/strict';
import test from 'node:test';
import {createSensitiveSettingsHandler} from '../supabase/functions/_shared/sensitive-admin-settings.js';

const accountId = '00000000-0000-4000-8000-000000000001';
const revision = '00000000-0000-4000-8000-000000000002';
const factorId = '00000000-0000-4000-8000-000000000003';
const user = {id: 'test-admin', email: 'admin@example.test'};
const proof = {password: 'fixture password', code: '123456', factorId};
const changeDefault = {action: 'set-default', accountId, revision};

function request(mutation, credentials = proof, session = true) {
  return new Request('https://example.test/admin-sensitive-settings', {
    method: 'POST', headers: session ? {Authorization: 'Bearer fixture-session'} : {},
    body: JSON.stringify({...mutation, ...credentials}),
  });
}

function fixture({adminRole = true, passwordAccepted = true, codeAccepted = true, roleRetained = true, conflict = false} = {}) {
  const calls = [];
  const handler = createSensitiveSettingsHandler(() => ({
    caller: {auth: {getUser: async () => ({data: {user}})}, rpc: async () => ({data: adminRole})},
    fresh: {
      auth: {
        signInWithPassword: async ({email, password}) => {
          assert.equal(email, user.email);
          assert.equal(password, proof.password);
          calls.push('password');
          return passwordAccepted ? {data: {user, session: {}}} : {error: {status: 400}};
        },
        signOut: async ({scope}) => { assert.equal(scope, 'local'); calls.push('logout'); },
        mfa: {
          listFactors: async () => ({data: {totp: [{id: factorId, status: 'verified'}]}}),
          challengeAndVerify: async options => {
            assert.deepEqual(options, {factorId, code: proof.code});
            calls.push('totp');
            return codeAccepted ? {data: {access_token: 'verified-session'}} : {error: {status: 422}};
          },
        },
      },
      rpc: async () => ({data: roleRetained}),
    },
    admin: {
      rpc: async (name, values) => {
        calls.push({name, values});
        return conflict ? {error: {code: 'PT409'}} : {data: values.account_id || accountId};
      },
      from: table => ({update(values) { calls.push({table, values}); return this; },
        eq() { return this; }, select() { return this; }, async single() { return {data: {ok: true}}; }}),
    },
  }));
  return {handler, calls};
}

test('impide cambios si no hay sesión administrativa, contraseña vigente o un código verificado', async () => {
  const base = fixture();
  assert.equal((await base.handler(request(changeDefault, {}, false))).status, 401);
  assert.equal((await base.handler(request(changeDefault, {password: proof.password}))).status, 400);
  assert.equal((await base.handler(request(changeDefault, {...proof, factorId: accountId}))).status, 403);
  assert.deepEqual(base.calls, ['password', 'logout']);
  for (const options of [{adminRole: false}, {passwordAccepted: false}, {codeAccepted: false}, {roleRetained: false}]) {
    const {handler, calls} = fixture(options);
    assert.equal((await handler(request(changeDefault))).status, 403);
    assert.equal(calls.some(call => typeof call === 'object'), false);
  }
});

test('cambia o elimina una cuenta solo después de ambos factores y comunica conflictos', async () => {
  for (const action of ['set-default', 'delete']) {
    const {handler, calls} = fixture();
    assert.equal((await handler(request({action, accountId, revision}))).status, 200);
    assert.deepEqual(calls, ['password', 'totp', {name: 'mutate_admin_transfer_account', values: {
      operation: action, account_id: accountId, expected_revision: revision, account_details: null,
    }}, 'logout']);
  }
  const response = await fixture({conflict: true}).handler(request(changeDefault));
  assert.equal(response.status, 409);
  assert.equal((await response.json()).stale, true);
});

test('el contacto público y los avisos solo aceptan los campos protegidos autorizados', async () => {
  const {handler, calls} = fixture();
  const changes = {whatsapp_number: '56912345678', support_email: 'nuevo@example.test', storefront_layout: 'drop-wall'};
  assert.equal((await handler(request({action: 'storefront', changes}))).status, 200);
  assert.equal(calls[2].table, 'storefront_settings');
  for (const [key, value] of Object.entries(changes)) assert.equal(calls[2].values[key], value);
  assert.equal((await handler(request({action: 'notifications', changes: {recipient_email: 'equipo@example.test'}}))).status, 200);
  assert.equal(calls[6].table, 'admin_notification_settings');
  assert.equal((await handler(request({action: 'storefront', changes: {...changes, quality_review_fee_clp: 5}}))).status, 400);
  assert.equal((await handler(request({action: 'notifications', changes: {recipient_email: 'invalido'}}))).status, 400);
});
