import assert from 'node:assert/strict';
import test from 'node:test';
import {isGiftCardCode,orderGiftKind} from './admin-gift-sales.js';

test('reserves generated gift card codes and allows ordinary promotions about gifts',()=>{
 assert.equal(isGiftCardCode('REGALO-0123456789ABCDEF01234567'),true);
 assert.equal(isGiftCardCode('REGALO-NAVIDAD'),false);
 assert.equal(isGiftCardCode(null),false);
});

test('distinguishes direct gifts, historical gift cards and split-payment redemptions',()=>{
 assert.equal(orderGiftKind({shipping_address:{gift_recipient:{name:'Ejemplo'}}}),'Pedido para regalo');
 assert.equal(orderGiftKind({price_snapshot:{gift_purchase_id:'compra'}}),'Canje de gift card');
 assert.equal(orderGiftKind({price_snapshot:{gift_order:true,gift_card_redemption:true},payments:[{provider:'mercado_pago'}]}),'Canje de gift card');
 assert.equal(orderGiftKind({payments:[{provider:'gift_card'}]}),'Canje de gift card');
 assert.equal(orderGiftKind({coupon_code:'NAVIDAD'}),'');
});
