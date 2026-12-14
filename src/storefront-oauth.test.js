import assert from 'node:assert/strict';
import test from 'node:test';
import {cleanStorefrontOAuthUrl,pendingStorefrontOAuthKey,readStorefrontOAuthReturn} from './storefront-oauth.js';

const now=1_800_000_000_000;
const pending=overrides=>({getItem:key=>key===pendingStorefrontOAuthKey?JSON.stringify({provider:'google',intent:'checkout',startedAt:now-30_000,...overrides}):null});
const address=(search,hash='')=>new URL(`https://droska.frontbook.cl/${search}${hash}`);

test('restores the checkout only with an unexpired OAuth attempt in this tab',()=>{
  const callback=address('?panel=account&code=proof');
  assert.deepEqual(readStorefrontOAuthReturn(callback,pending(),now),{code:'proof',intent:'checkout',cancelled:false});
  assert.deepEqual(readStorefrontOAuthReturn(callback,pending({startedAt:now-60*60*1000}),now),{code:null,intent:'account',cancelled:false});
  assert.deepEqual(readStorefrontOAuthReturn(callback,undefined,now),{code:null,intent:'account',cancelled:false});
  assert.equal(readStorefrontOAuthReturn(address('?panel=cart&code=proof'),pending(),now),null);
});

test('distinguishes provider cancellation from email confirmation and password recovery',()=>{
  assert.deepEqual(readStorefrontOAuthReturn(address('?panel=account','#error=access_denied'),pending(),now),
    {code:null,intent:'checkout',cancelled:true});
  for(const type of ['signup','recovery']){
    assert.equal(readStorefrontOAuthReturn(address('?panel=account',`#type=${type}&access_token=mock`),pending(),now),null);
  }
  assert.equal(readStorefrontOAuthReturn(address('?panel=account','#error=access_denied'),undefined,now),null);
});

test('cleans only OAuth callback parameters and an error fragment',()=>{
  assert.equal(cleanStorefrontOAuthUrl(address('?code=private&error_code=unknown&view=account','#error=access_denied&error_description=result')).href,
    'https://droska.frontbook.cl/?view=account');
});
