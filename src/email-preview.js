import './design-system.css';
import './email-preview.css';
import {buildAdminOrderNotice, buildOrderEmail} from '../supabase/functions/_shared/order-email.ts';
import {emailQuoteMarkup} from '../supabase/functions/_shared/direct-quote-email.js';
import {giftBuyerEmail,giftRecipientEmail} from '../supabase/functions/_shared/gift-email.js';
import confirmationHtml from '../supabase/email-templates/confirm-signup.html?raw';
import recoveryHtml from '../supabase/email-templates/reset-password.html?raw';

const site = window.location.origin;
const customer = 'Claudia';
const orderId = '1041';
const sample = {
  items: [{name_snapshot: 'Polera básica · Diseño elegido', quantity: 1, line_total_clp: 15990, print_sides: 'front'}],
  subtotal_clp: 15990,
};
const delivery = {shipping_address: {fulfillment: 'delivery', address: 'Pasaje Ejemplo 123', commune: 'Santiago', region: 'Región Metropolitana'}, shipping_clp: 3990, total_clp: 19980};
const pickup = {shipping_address: {fulfillment: 'pickup'}, shipping_clp: 0, total_clp: 15990};
const transfer = {holder: 'Titular de ejemplo', bank: 'Banco de ejemplo', account_type: 'Cuenta corriente', account_number: '00001234', rut: '00.000.000-0', email: 'pagos@example.test'};
const instruction = offset => ({payment_instructions: {transfer, transfer_due_at: new Date(Date.now() + offset * 60_000).toISOString()}});
const survey = {surveyToken: 'vista-previa'};
const design = {creative: true, request_details: 'Una ilustración con mi mascota.', total_clp: 22000};
const offer = {quote_message: 'Incluye una ilustración personalizada y una polera estampada.'};
const order = (status, fulfillment = delivery, details = {}) => () => buildOrderEmail(customer, orderId, status, site, fulfillment === pickup, {...sample, ...fulfillment, ...details});
const notice = kind => () => buildAdminOrderNotice(orderId, kind, 'claudia@example.test', site, {...sample, ...delivery});

const quote = {
  code: 'COT-1041', issueDate: '2026-12-01', dueDate: '2026-12-31', terms: {},
  seller: {name: 'Droska', email: 'taller@example.test'},
};
const authTemplate = (subject, html) => () => ({subject, html, source: 'Plantilla de Supabase Auth guardada en el repositorio. El envío depende de la plantilla configurada en ese servicio.'});
const presentDelivery = {
  ...delivery,
  shipping_address: {...delivery.shipping_address, gift_recipient: {
    name: 'Sofía', phone: '+56912345678', message: 'Que disfrutes tu regalo. ¡Feliz cumpleaños!',
  }},
};
const giftCard = {
  kind: 'amount', name: 'Gift card Droska', value: 16990, shipping: 3990, method: 'auto',
  email: 'sofia@example.test', code: 'REGALO-000000000000000000000000', message: '¡Feliz cumpleaños!',
};
const groups = [
  ['Pedidos con despacho', [
    ['Pedido ingresado', order('submitted')],
    ['Confirmación de pago', order('paid')],
    ['Preparando pedido', order('in_production')],
    ['Pedido preparado', order('ready')],
    ['En despacho', order('shipped')],
    ['Entregado', order('delivered')],
  ]],
  ['Regalos y gift cards', [
    ['Pago de un pedido para regalo', order('gift_payment_approved', presentDelivery)],
    ['Comprobante de gift card para el comprador', () => giftBuyerEmail({total_clp: 20980}, [giftCard])],
    ['Gift card para quien recibe', () => giftRecipientEmail(giftCard, site)],
  ]],
  ['Pedidos con retiro', [
    ['Pedido ingresado', order('submitted', pickup)],
    ['Confirmación de pago', order('paid', pickup)],
    ['Preparando pedido', order('in_production', pickup)],
    ['Listo para retirar', order('ready_for_pickup', pickup)],
    ['Retirado', order('delivered', pickup)],
  ]],
  ['Pagos y cambios de pedido', [
    ['Datos para transferir', order('submitted', delivery, instruction(60))],
    ['Transferencia con plazo vencido', order('submitted', delivery, instruction(-15))],
    ['Enlace de pago por Mercado Pago', order('submitted', delivery, {payment_instructions: {mercado_pago_url: 'https://example.test/pago'}})],
    ['Pedido actualizado', order('submitted', delivery, {orderEdited: true})],
  ]],
  ['Encuestas', [
    ['Encuesta después de la entrega', order('delivered', delivery, survey)],
    ['Encuesta después del retiro', order('delivered', pickup, survey)],
  ]],
  ['Solicitudes y cotizaciones', [
    ['Recibimos tu idea', order('submitted', delivery, design)],
    ['Cotización de una solicitud creativa', order('quoted', delivery, {...design, ...offer})],
    ['Datos para transferir por una solicitud', order('awaiting_deposit', delivery, {...design, ...instruction(60)})],
    ['Pago confirmado de una solicitud', order('paid', delivery, design)],
    ['Cotización directa', () => ({subject: 'Tu cotización COT-1041 · Droska', html: emailQuoteMarkup(quote, '/droska-print-logo.png', `${site}/cotizacion.html`, {message: 'Hola Claudia, te enviamos la cotización de tus poleras personalizadas. Puedes revisar el detalle en el enlace.'})})],
  ]],
  ['Cuentas', [
    ['Confirmación de correo', authTemplate('Confirma tu correo', confirmationHtml)],
    ['Recuperación de contraseña', authTemplate('Restablece tu contraseña', recoveryHtml)],
  ]],
  ['Avisos internos', [
    ['Pedido por transferencia', notice('Pedido por transferencia')],
    ['Nuevo pedido en Mercado Pago', notice('Nuevo pedido en Mercado Pago')],
    ['Intento de pago no completado', notice('Intento de pago no completado')],
    ['Nueva idea recibida', order('submitted', delivery, {...design, adminNotice: true, referenceCount: 1})],
  ]],
];

const select = document.querySelector('#email-template');
const frame = document.querySelector('#email-preview');
const subject = document.querySelector('#email-subject');
const source = document.querySelector('#email-source');
const templates = [];
for (const [label, entries] of groups) {
  const section = document.createElement('optgroup');
  section.label = label;
  for (const [name, render] of entries) {
    section.append(new Option(name, templates.length));
    templates.push(render);
  }
  select.append(section);
}

let resize;
frame.onload = () => {
  resize?.disconnect();
  const body = frame.contentDocument?.body;
  if (!body) return;
  const fit = () => { frame.style.height = `${Math.ceil(body.getBoundingClientRect().height) + 2}px`; };
  resize = new ResizeObserver(fit);
  resize.observe(body);
  fit();
};
function render() {
  const email = templates[Number(select.value)]();
  subject.textContent = email.subject;
  source.textContent = email.source || '';
  source.hidden = !email.source;
  const preview = new DOMParser().parseFromString(email.html, 'text/html');
  preview.querySelectorAll('a[href]').forEach(link => link.removeAttribute('href'));
  frame.srcdoc = `<!doctype html>${preview.documentElement.outerHTML}`;
}
select.onchange = render;
select.selectedIndex = 0;
render();
