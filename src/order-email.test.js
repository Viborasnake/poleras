import test from 'node:test';
import assert from 'node:assert/strict';
import {buildOrderEmail} from '../supabase/functions/_shared/order-email.ts';

const deliveryDetails={
  items:[{name_snapshot:'Polera Básica · Navidad El Grinch',quantity:1,line_total_clp:15990,print_sides:'front'}],
  subtotal_clp:15990,
  shipping_clp:3990,
  discount_clp:0,
  total_clp:19980,
  shipping_address:{fulfillment:'delivery',region:'Metropolitana de Santiago',commune:'Santiago',address:'Av. Siempre Viva 123',address_extra:'Depto. 4',delivery_notes:'Tocar el timbre rojo'},
};

test('el email desglosa productos, despacho, total y dirección',()=>{
  const email=buildOrderEmail('Cristian','22','submitted','https://droska.frontbook.cl',false,deliveryDetails);
  for(const expected of ['Subtotal de productos','$15.990','Despacho','$3.990','Total','$19.980','Despacho a domicilio','Av. Siempre Viva 123','Depto. 4','Santiago','Tocar el timbre rojo']){
    assert.match(email.html,new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
    assert.match(email.text,new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  }
  assert.match(email.html,/Polera Básica · Navidad El Grinch · Frente/);
});

test('retiro y descuentos tienen un desglose inequívoco',()=>{
  const email=buildOrderEmail('Claudia','23','paid','https://droska.frontbook.cl',true,{
    ...deliveryDetails,
    shipping_clp:0,
    discount_clp:2000,
    coupon_code:'DROSKA10',
    total_clp:13990,
    shipping_address:{fulfillment:'pickup'},
  });
  assert.match(email.html,/Retiro coordinado/);
  assert.match(email.html,/Gratis/);
  assert.match(email.html,/Descuento · DROSKA10/);
  assert.match(email.html,/−\$2\.000/);
  assert.match(email.html,/>\$13\.990</);
  assert.match(email.text,/Retiro coordinado: Gratis/);
});

test('todos los estados de despacho y retiro conservan el resumen de entrega',()=>{
  for(const status of ['submitted','paid','in_production','ready','shipped','delivered']){
    const email=buildOrderEmail('Ana','30',status,'https://droska.frontbook.cl',false,deliveryDetails);
    assert.match(email.html,/Subtotal de productos/);
    assert.match(email.html,/Despacho a domicilio/);
  }
  for(const status of ['submitted','paid','in_production','ready_for_pickup','delivered']){
    const email=buildOrderEmail('Ana','31',status,'https://droska.frontbook.cl',true,{...deliveryDetails,shipping_clp:0,total_clp:15990,shipping_address:{fulfillment:'pickup'}});
    assert.match(email.html,/Retiro coordinado/);
    assert.match(email.html,/Gratis/);
  }
});

test('pago, edición y cotización creativa usan el mismo detalle completo',()=>{
  const payment=buildOrderEmail('Ana','40','submitted','https://droska.frontbook.cl',false,{...deliveryDetails,payment_instructions:{transfer:{holder:'Droska SpA',bank:'Banco Uno',account_number:'123'}}});
  assert.match(payment.html,/Datos para pagar/);
  assert.match(payment.html,/Despacho/);
  assert.match(payment.html,/Av\. Siempre Viva 123/);
  const edited=buildOrderEmail('Ana','41','paid','https://droska.frontbook.cl',false,{...deliveryDetails,orderEdited:true});
  assert.match(edited.subject,/pedido fue actualizado/i);
  assert.match(edited.html,/Subtotal de productos/);
  const quote=buildOrderEmail('Ana','42','quoted','https://droska.frontbook.cl',false,{...deliveryDetails,creative:true,quote_message:'Incluye dos rondas de cambios.'});
  assert.match(quote.html,/Incluye dos rondas de cambios/);
  assert.match(quote.html,/Despacho a domicilio/);
  assert.match(quote.html,/>\$19\.980</);
});

test('las notas internas no se filtran al correo del cliente',()=>{
  const email=buildOrderEmail('Ana','50','submitted','https://droska.frontbook.cl',false,{...deliveryDetails,shipping_address:{...deliveryDetails.shipping_address,notes:'NOTA INTERNA SECRETA'}});
  assert.doesNotMatch(email.html,/NOTA INTERNA SECRETA/);
  assert.doesNotMatch(email.text,/NOTA INTERNA SECRETA/);
  assert.match(email.html,/Tocar el timbre rojo/);
});

test('el correo de cobro avisa el plazo y deja de dar datos de una transferencia vencida', () => {
  const transfer = { account_number: '12345678', bank: 'Banco Uno' };
  const render = (deadline, creative = false) => buildOrderEmail('Ana', '62', creative ? 'awaiting_deposit' : 'submitted', 'https://droska.frontbook.cl', true, {
    ...deliveryDetails, creative,
    payment_instructions: { transfer, transfer_due_at: deadline },
  });
  const deadline = new Date(Date.now() + 3_600_000).toISOString();
  const order = render(deadline);
  assert.match(order.html, /Cómo pagar tu pedido/);
  assert.match(order.html, /¡Hola, Ana!<br><br>Gracias por tu pedido/);
  assert.match(order.text, /^¡Hola, Ana!\n\nGracias por tu pedido/);
  for (const message of [order, render(deadline, true)]) {
    for (const content of [message.html, message.text]) {
      assert.match(content, /Tienes 60 minutos para transferir, hasta el .*hora de Chile continental/);
      assert.match(content, /comprobante por WhatsApp o responder a este correo/);
      assert.match(content, /En cuanto confirmemos el pago, empezaremos a preparar tu pedido/);
      assert.match(content, /12345678/);
    }
  }
  assert.match(render(undefined).text, /60 minutos para transferir desde que recibes los datos/);
  const expired = render(new Date(Date.now() - 60_000).toISOString());
  for (const content of [expired.html, expired.text]) {
    assert.match(content, /El plazo para transferir terminó/);
    assert.match(content, /escríbenos antes de transferir/);
    assert.doesNotMatch(content, /12345678/);
  }
});

test('el correo de cobro enlaza Mercado Pago en HTML y conserva la URL en texto plano', () => {
  const url = 'https://mpago.la/ejemplo?orden=62&referencia=pedido';
  const render = mercado_pago_url => buildOrderEmail('Ana', '62', 'submitted', 'https://droska.frontbook.cl', true, {
    ...deliveryDetails, payment_instructions: {mercado_pago_url},
  });
  const email = render(url);
  assert.match(email.html, /<a href="https:\/\/mpago\.la\/ejemplo\?orden=62&amp;referencia=pedido"[^>]*>Pagar con Mercado Pago<\/a>/);
  assert.ok(email.text.includes(`Pagar con Mercado Pago: ${url}`));
  const invalid = render('ftp://mpago.la/ejemplo');
  assert.doesNotMatch(invalid.html, /Pagar con Mercado Pago|ftp:/);
  assert.doesNotMatch(invalid.text, /Pagar con Mercado Pago|ftp:/);
});

test('el correo de cierre enlaza la invitación individual en HTML y texto', () => {
  const surveyToken = '48ac78c1-001d-498c-8e83-5461503569ee';
  const url = 'https://droska.frontbook.cl/encuesta.html#' + surveyToken;
  for (const pickup of [false, true]) {
    const email = buildOrderEmail('Ana', '51', 'delivered', 'https://droska.frontbook.cl', pickup, { ...deliveryDetails, creative: true, surveyToken });
    assert.ok(email.html.includes(`href="${url}"`));
    assert.ok(email.html.includes('Responder encuesta'));
    assert.ok(email.text.includes(url));
    assert.doesNotMatch(email.html, /\?encuesta=51/);
  }
});

test('los correos sin invitación válida mantienen un acceso a la cuenta', () => {
  const email = buildOrderEmail('Ana', '51', 'delivered', 'https://droska.frontbook.cl', false, { surveyToken: '51' });
  assert.match(email.html, /\?panel=account/);
  assert.doesNotMatch(email.html, /encuesta\.html|Responder encuesta/);
  assert.doesNotMatch(email.text, /encuesta/);
});

test('el comprobante de un regalo identifica al destinatario y conserva el detalle de despacho',()=>{
  const shipping_address={...deliveryDetails.shipping_address,gift_recipient:{name:'Martina Ruiz',phone:'+56 9 1234 5678',message:'¡Feliz cumpleaños!\nDe parte de <Ana>.'}};
  const email=buildOrderEmail('Ana','52','gift_payment_approved','https://droska.frontbook.cl',false,{...deliveryDetails,shipping_address});
  assert.match(email.subject,/Recibimos el pago de tu regalo/);
  assert.match(email.text,/Recibe el regalo: Martina Ruiz/);
  assert.match(email.text,/Av\. Siempre Viva 123/);
  assert.match(email.html,/Celular de entrega: \+56 9 1234 5678/);
  assert.match(email.text,/Mensaje para quien recibe: ¡Feliz cumpleaños!\nDe parte de <Ana>\./);
  assert.match(email.html,/Mensaje para quien recibe: ¡Feliz cumpleaños!<br>De parte de &lt;Ana&gt;\./);
  assert.match(email.html,/\$3\.990/);
});
