import test from 'node:test';
import assert from 'node:assert/strict';
import {communes,provinces} from '@clregions/data/array';
import {giftProducts,quoteGiftCards,giftCheckoutProblem} from '../supabase/functions/_shared/gift-card.js';
import {giftBuyerEmail,giftRecipientEmail} from '../supabase/functions/_shared/gift-email.js';
import {GIFT_MESSAGE_LIMIT,normalizeGiftMessage} from '../supabase/functions/_shared/delivery-address.js';

const variant=(code,price,base,size='M')=>({
  size,color_hex:'#ffffff',price_clp:price,personalization_base_price_clp:base,
  active:true,product_models:{code,active:true},
});
const products=giftProducts([
  variant('basic',16000,11000),variant('basic',18000,13000,'XL'),
  variant('tote',12000,10000),variant('body',14000,13000),
],{front_large_clp:5990});
const destination={
  recipientName:'Ana <Ruiz>',recipientPhone:'+56 9 1234 5678',
  address:'Calle Siempre Viva 123',commune:'Santiago',region:'Metropolitana de Santiago',
};
const quote=lines=>quoteGiftCards(lines,products,communes,provinces);
const item={model:'basic',method:'manual',email:'persona@example.test',destination};

test('cotiza de uno a cuatro regalos y cobra un despacho por su respectiva dirección',()=>{
  assert.deepEqual(products.map(({model,value})=>[model,value]),[['basic',23990],['tote',12000]]);
  const options=[item,{model:'tote',method:'save',destination:{...destination,region:'O’Higgins',commune:'Rancagua'}}];
  const pricing=quote(options);
  assert.equal(pricing.subtotal,35990);
  assert.equal(pricing.shipping,8980);
  assert.equal(pricing.total,44970);
  assert.equal(pricing.lines[1].email,'');
  assert.ok(quote([item,item,item,item]));
  assert.equal(quote([item,item,item,item,item]),null);
});

test('exige una dirección completa y un correo cuando la gift card se enviará',()=>{
  assert.equal(quote([{...item,destination:{...destination,commune:'Rancagua'}}]),null);
  assert.equal(quote([{...item,destination:{...destination,address:''}}]),null);
  assert.equal(quote([{...item,method:'auto',email:''}]),null);
  assert.ok(quote([{...item,method:'save',email:''}]));
});

test('el canje solo cubre una unidad del modelo y la dirección comprada',()=>{
  const [card]=quote([item]).lines;
  const checkout={items:[{modelCode:'basic',quantity:1}],subtotal:18000,fulfillment:'delivery',shippingAddress:destination};
  assert.equal(giftCheckoutProblem(card,checkout),'');
  assert.match(giftCheckoutProblem(card,{...checkout,items:[{modelCode:'basic',quantity:2}]}),/una unidad/);
  assert.match(giftCheckoutProblem(card,{...checkout,fulfillment:'pickup'}),/elige despacho/i);
  assert.match(giftCheckoutProblem(card,{...checkout,shippingAddress:{...destination,address:'Otra calle 456'}}),/dirección/);
  assert.match(giftCheckoutProblem(card,{...checkout,subtotal:24000}),/supera/);
});

test('el correo del comprador incluye código, modalidad, domicilio y despacho pagado',()=>{
  const pricing=quote([item]);
  const code='REGALO-1234567890ABCDEF12345678';
  const line={...pricing.lines[0],code};
  const buyer=giftBuyerEmail({total_clp:pricing.total},[line]);
  assert.match(buyer.text,/Lo envías tú/);
  assert.match(buyer.text,/Calle Siempre Viva 123/);
  assert.match(buyer.text,/56 9 1234 5678/);
  assert.match(buyer.text,/Despacho \$3\.990/);
  assert.match(buyer.html,/Ana &lt;Ruiz&gt;/);
  assert.match(buyer.html,new RegExp(code));
  const recipient=giftRecipientEmail(line,'https://example.test');
  assert.match(recipient.html,new RegExp(`/#regalo=${code}`));
  assert.match(recipient.text,/con despacho incluido/);
});

test('la dedicatoria del regalo directo admite saltos de línea y valida su límite',()=>{
  assert.equal(normalizeGiftMessage(undefined),'');
  assert.equal(normalizeGiftMessage(' \r\n '),'');
  assert.equal(normalizeGiftMessage(' Feliz cumpleaños\r\n¡Un abrazo! '),'Feliz cumpleaños\n¡Un abrazo!');
  assert.equal(normalizeGiftMessage('✳'.repeat(GIFT_MESSAGE_LIMIT)).length,GIFT_MESSAGE_LIMIT);
  assert.equal(normalizeGiftMessage('a'.repeat(GIFT_MESSAGE_LIMIT+1)),null);
  assert.equal(normalizeGiftMessage('hola\0'),null);
  assert.equal(normalizeGiftMessage({message:'hola'}),null);
});
