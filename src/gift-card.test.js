import test from 'node:test';
import assert from 'node:assert/strict';
import {communes,provinces} from '@clregions/data/array';
import {giftProducts,quoteGiftCards,giftCheckoutProblem,giftAmountConfig,giftAmountExample,priceGiftRedemption} from '../supabase/functions/_shared/gift-card.js';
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
  const higherSubtotal=card.value+1010;
  assert.equal(giftCheckoutProblem(card,{...checkout,subtotal:higherSubtotal}),'');
  assert.deepEqual(priceGiftRedemption(card,higherSubtotal,'delivery',destination.region,1),{shipping:3990,discount:card.value+3990,total:1010});
});

test('los seis montos sugeridos se calculan con las variantes activas del catálogo',()=>{
  const amounts = giftAmountConfig([variant('basic',16990,16990),variant('tote',10990,10990),variant('over',21990,21990),
    variant('kid',12990,12990,'S'),variant('kid',14990,14990,'L'),{...variant('kid',19990,19990,'XL'),active:false}]);
  assert.equal(amounts.minimum,10990);
  assert.deepEqual(amounts.options.map(option=>option.value),[10990,14990,16990,21990,33980,43980]);
  assert.deepEqual(amounts.options.slice(0,3).map(({id,label})=>[id,label]),[
    ['tote','Regala una tote'],['kid','Regala una polera de niño'],['catalog','Regala una polera de adulto'],
  ]);
  assert.equal(amounts.options.find(option=>option.id==='kid').from,false);
  assert.deepEqual(giftAmountExample(10990,amounts),{model:'tote',text:'una totebag'});
  assert.deepEqual(giftAmountExample(16990,amounts),{model:'basic',text:'una polera clásica'});
  assert.deepEqual(giftAmountExample(50000,amounts),{model:'over',text:'2 poleras oversize'});
  assert.equal(quoteGiftCards([{amountOption:'kid',method:'save'}],[],communes,provinces,amounts).total,14990);
  const purchase = amount => quoteGiftCards([{amountOption:'custom',amount,method:'save'}],[],communes,provinces,amounts);
  assert.equal(purchase(10989),null);
  const [card]=purchase(10990).lines;
  assert.equal(card.shipping,0);
  assert.equal(card.destination,undefined);
  assert.equal(giftCheckoutProblem(card,{subtotal:19980,fulfillment:'pickup',items:[{modelCode:'over',quantity:2}]}),'');
  assert.deepEqual(priceGiftRedemption(card,16990,'delivery',destination.region,1),{shipping:3990,discount:10990,total:9990});
  assert.deepEqual(priceGiftRedemption({...card,value:25000},10990,'delivery',destination.region,1),{shipping:3990,discount:10990,total:3990});
  assert.deepEqual(priceGiftRedemption(card,10990,'pickup','',1),{shipping:0,discount:10990,total:0});
  const email=giftRecipientEmail({...card,code:'REGALO-1234567890ABCDEF12345678'},'https://example.test');
  assert.match(email.text,/costo del transportista se calcula y paga/i);
});

test('los cambios de precio actualizan las opciones y el mínimo sin alterar su identidad',()=>{
  const amounts=giftAmountConfig([
    variant('tote',12990,12990),variant('basic',18990,18990),variant('basic',20990,18990,'L'),
    variant('over',25990,25990),variant('kid',14990,14990,'S'),variant('kid',16990,16990,'L'),
  ]);
  assert.equal(amounts.minimum,12990);
  assert.deepEqual(Object.fromEntries(amounts.options.map(({id,value})=>[id,value])),{
    tote:12990,kid:16990,catalog:18990,oversize:25990,'basic-pair':37980,'oversize-pair':51980,
  });
  assert.equal(amounts.options.find(option=>option.id==='basic-pair').from,true);
  const lessExpensiveChild=giftAmountConfig([variant('kid',7990,7990),variant('kid',14990,14990,'L')]);
  assert.equal(lessExpensiveChild.minimum,7990);
  assert.deepEqual(lessExpensiveChild.options.map(({id,value})=>[id,value]),[['minimum',7990],['kid',14990]]);
});

test('requiere volver a revisar si cambia el monto de una tarjeta aunque el total coincida',()=>{
  const updated=giftAmountConfig([variant('basic',17000,17000),variant('tote',12000,12000)]);
  const stale=[{amountOption:'catalog',expectedAmount:18000,method:'save'}, {amountOption:'tote',expectedAmount:11000,method:'save'}];
  const current=[{...stale[0],expectedAmount:17000}, {...stale[1],expectedAmount:12000}];
  assert.equal(quoteGiftCards(stale,[],communes,provinces,updated),null);
  assert.equal(quoteGiftCards(current,[],communes,provinces,updated).total,29000);
});

test('el envío opcional se cobra por separado y se descuenta solo del envío final',()=>{
  const amounts=giftAmountConfig([variant('basic',16990,16990),variant('tote',10990,10990)]);
  const gift={amountOption:'minimum',includeDelivery:true,method:'save'};
  const quote=destination=>quoteGiftCards([{...gift,destination}],[],communes,provinces,amounts);
  assert.equal(quote({region:'Metropolitana de Santiago',commune:'Santiago'}),null);
  const purchase=quote(destination);
  assert.equal(purchase.subtotal,10990);
  assert.equal(purchase.shipping,3990);
  assert.equal(purchase.total,14980);
  const [card]=purchase.lines;
  assert.deepEqual(priceGiftRedemption(card,10990,'delivery','Valparaíso',1),{shipping:4990,discount:14980,total:1000});
  assert.deepEqual(priceGiftRedemption(card,16990,'pickup','',1),{shipping:0,discount:10990,total:6000});
  const receipt=giftBuyerEmail({total_clp:14980},[{...card,code:'REGALO-1234567890ABCDEF12345678'}]);
  assert.match(receipt.text,/Gift card Droska · \$10\.990/);
  assert.match(receipt.text,/Despacho prepagado \$3\.990/);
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
