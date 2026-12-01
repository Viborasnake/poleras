import {planQuoteDtf} from './quote-dtf.js';
import {defaultStoreSettings} from './store-settings.js';
import {variantPriceForPurchase} from '../supabase/functions/_shared/variant-selection.js';
import {printPrice} from '../supabase/functions/_shared/print-pricing.js';

export const quoteStatuses = {
  draft: 'Borrador', sent: 'Enviada', viewed: 'Visualizada', accepted: 'Aceptada',
  rejected: 'Rechazada', expired: 'Vencida', production: 'En producción',
  delivered: 'Entregada', paid: 'Pagada'
};
export const quoteEvents = {
  created: 'Borrador creado', duplicated: 'Cotización duplicada', edited: 'Cambios guardados',
  published: 'Versión compartida', revoked: 'Enlace revocado', viewed: 'Vista por el cliente',
  status: 'Estado actualizado', email: 'Correo enviado', order_created: 'Pedido ingresado',
  archived: 'Cotización archivada', restored: 'Cotización restaurada'
};
const currency = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP', maximumFractionDigits: 0});
const numeric = new Intl.NumberFormat('es-CL', {maximumFractionDigits: 2});
export const quoteMoney = value => currency.format(value).replace(/−/g, '-');
export const quoteNumber = value => numeric.format(value);
export const quoteDate = value => value ? value.split('-').reverse().join('/') : '—';
export const quoteCode = number => number ? `COT-${String(number).padStart(5, '0')}` : 'Borrador';
export const newQuoteId = () => crypto.randomUUID();
export const dateInChile = (date = new Date()) => new Intl.DateTimeFormat('sv-SE', {timeZone: 'America/Santiago'}).format(date);
export const quoteValidityOptions = [3, 5, 10, 15, 30, 60];
export function quoteDueDate(issueDate, days) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issueDate) || !quoteValidityOptions.includes(Number(days))) return '';
  const date = new Date(`${issueDate}T00:00:00Z`);
  if (Number.isNaN(+date)) return '';
  date.setUTCDate(date.getUTCDate() + Number(days));
  return date.toISOString().slice(0, 10);
}
export const quoteStorePlacements = {
  front: {label: 'Frente', side: 'front'},
  back: {label: 'Espalda', side: 'back'},
  pocket: {label: 'Bolsillo', side: 'front', size: 'pocket'},
  left: {label: 'Manga izquierda', side: 'front', placement: 'sleeve_left'},
  right: {label: 'Manga derecha', side: 'front', placement: 'sleeve_right'},
  both: {label: 'Ambas mangas', side: 'front', placement: 'sleeve_both'}
};
export function quoteStorePrice(variant, mode, placements, settings) {
  const base = variantPriceForPurchase({priceClp: variant.price_clp, personalizationBasePriceClp: variant.personalization_base_price_clp}, mode === 'personalized');
  if (base === null || mode !== 'personalized' || variant.product_models.code === 'tote') return base;
  return base + printPrice({prints: placements.map(key => quoteStorePlacements[key]).filter(Boolean)}, 'front', settings);
}
export const quotePublicUrl = token => token ? new URL(`/cotizacion.html#${token}`, location.origin).href : '';
export const quoteTokenPattern = /^[a-f0-9]{64}$/;
export const quoteImagePattern = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
export const quotePhone = value => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length === 9 ? `56${digits}` : digits;
};

export const newQuoteProduct = () => ({
  name: '', quantity: 1, unitCost: '', size: '', color: '', supplied: false,
  locations: [], visible: true, commercialPrice: '', storePrice: null
});
export const newQuoteCalculator = () => ({name: '', sheet: {width: '', height: '', price: '', gap: 0.5, margin: 0}, designs: [], index: null});
export const newQuoteDesign = () => ({name: '', width: '', height: '', quantity: 1});
export const newQuoteCost = (name = '', category = 'operating') => ({
  name, category, rate: '', mode: 'fixed', units: 1, visible: false, publicName: '', commercialPrice: ''
});

export const quoteCostPresets = [
  ['Diseño gráfico', 'labor'], ['Preparación de archivos', 'labor'],
  ['Traslado y retiro de materiales', 'operating'], ['Corte de DTF', 'labor'],
  ['Estampado y planchado', 'labor'], ['Electricidad', 'operating'],
  ['Desgaste de maquinaria', 'operating'], ['Embalaje', 'operating'],
  ['Despacho', 'operating'], ['Otros costos', 'operating']
];
export const quoteCostIsAdded = cost => Boolean(cost.added || cost.visible || cost.rate !== '');
export function addQuoteCost(costs, preset) {
  const [name, category] = preset === '' ? [] : (quoteCostPresets[Number(preset)] || []);
  const stored = name ? costs.findIndex(cost => cost.name === name && !quoteCostIsAdded(cost)) : -1;
  if (stored >= 0) {
    costs[stored].added = true;
    return stored;
  }
  return costs.push({...newQuoteCost(name, category), added:true}) - 1;
}

export function newQuoteDraft(settings = defaultStoreSettings) {
  const now = new Date();
  return {
    client: {name: '', rut: '', email: '', phone: ''},
    issueDate: dateInChile(now), validityDays: 15, description: '',
    products: [newQuoteProduct()],
    calculator: newQuoteCalculator(),
    dtfBatches: [],
    costs: [],
    pricing: {hours: '', hourly: '', extraHours: '', margin: 25, marginMode: 'preserve', manual: '', discount: '', discountMode: 'amount', tax: false},
    seller: {name: 'Droska', rut: '', address: '', email: settings.support_email, phone: settings.whatsapp_number},
    terms: {payment: '', delivery: '', notes: ''},
    images: []
  };
}

export function quoteExample(settings) {
  const draft = newQuoteDraft(settings);
  draft.client.name = 'Cliente de ejemplo';
  draft.description = 'Personalización de 10 poleras infantiles';
  draft.products = [{...newQuoteProduct(), name: 'Poleras infantiles', quantity: 10, supplied: true, locations: ['Frente']}];
  draft.dtfBatches = [{name: 'Estampado infantil', sheet: {width: 58, height: 50, price: 8000, gap: 0.5, margin: 0},
    designs: [{name: 'Estampado infantil', width: 10, height: 10, quantity: 10}]}];
  for (const [preset, rate] of [[0,15000], [2,5000], [4,10000]]) {
    draft.costs[addQuoteCost(draft.costs, preset)].rate = rate;
  }
  draft.costs.push({...newQuoteCost('Insumos', 'materials'), rate: 2000});
  draft.pricing.manual = 45000;
  return draft;
}

const number = value => Math.max(0, Number(value) || 0);
const whole = value => Math.round(number(value));
export const quoteCostAmount = cost => whole(number(cost.rate) * (cost.mode === 'fixed' ? 1 : number(cost.units)));
const text = value => String(value ?? '').trim();
const protectedAmount = (product, pricing) => product.storePrice && !product.supplied && product.commercialPrice === '' && pricing.marginMode !== 'recalculate'
  ? Math.round(product.storePrice.gross * whole(product.quantity) / (pricing.tax ? 1.19 : 1)) : null;
export function quoteDtfTotals(batches) {
  const totals = {cost: 0, sheets: 0};
  for (const batch of batches) {
    const plan = planQuoteDtf(batch.sheet, batch.designs);
    totals.cost += plan.cost;
    totals.sheets += plan.sheets;
    if (plan.error) totals.error = plan.error;
  }
  return totals;
}

export function quoteFinancials(draft, dtf = quoteDtfTotals(draft.dtfBatches)) {
  const {products, costs, pricing} = draft;
  const units = products.reduce((total, product) => total + whole(product.quantity), 0);
  const garments = products.reduce((total, product) => total + (product.supplied ? 0 : whole(product.quantity) * whole(product.unitCost)), 0);
  const categorized = {materials: garments + dtf.cost, operating: 0, labor: 0};
  for (const concept of costs) {
    if (Object.hasOwn(categorized, concept.category)) categorized[concept.category] += quoteCostAmount(concept);
  }
  const hours = number(pricing.hours);
  const hourly = number(pricing.hourly);
  const extraHours = categorized.labor ? number(pricing.extraHours) : hours;
  const operating = categorized.materials + categorized.operating;
  const labor = categorized.labor + whole(extraHours * hourly);
  const totalCost = operating + labor;
  const protectedProducts = products.filter(product => product.visible && protectedAmount(product, pricing) !== null);
  const presetSale = protectedProducts.reduce((total, product) => total + protectedAmount(product, pricing), 0);
  const presetCost = protectedProducts.reduce((total, product) => total + whole(product.quantity) * whole(product.unitCost), 0);
  const desiredMargin = Number(pricing.margin || 0);
  const recommended = desiredMargin >= 0 && desiredMargin < 100
    ? presetSale + Math.ceil((totalCost - presetCost) / (1 - desiredMargin / 100) - 1e-8) : null;
  const subtotal = pricing.manual !== '' ? whole(pricing.manual) : (recommended ?? totalCost);
  const discount = Math.min(subtotal, whole(pricing.discountMode === 'percent' ? subtotal * number(pricing.discount) / 100 : pricing.discount));
  const net = subtotal - discount;
  const tax = pricing.tax ? whole(net * 0.19) : 0;
  const total = net + tax;
  const profit = net - totalCost;
  return {
    dtf, units, garments, materials: categorized.materials, expenses: categorized.operating, operating,
    presetCost, presetSale, pricedLabor: categorized.labor, extraHours, labor, totalCost, recommended, subtotal, discount, net,
    tax, taxApplied: Boolean(pricing.tax), total, unitPrice: units ? total / units : null, profit,
    margin: net ? 100 * profit / net : null, effectiveHourly: hours ? (net - operating) / hours : null
  };
}

const clean = (entry, keys) => Object.fromEntries(keys.map(key => [key, text(entry[key])]));
export function commercialQuote(draft, number, totals) {
  const {subtotal, discount, tax, total, taxApplied} = totals;
  const products = draft.products.filter(product => product.visible && text(product.name) && whole(product.quantity)).map(product => ({
    name: text(product.name), quantity: whole(product.quantity),
    detail: [text(product.size) && `Talla ${text(product.size)}`, text(product.color), product.supplied && 'Prenda aportada por el cliente',
      product.locations.some(location => text(location)) && `Estampados: ${product.locations.map(text).filter(Boolean).join(', ')}`].filter(Boolean).join(' · '),
    price: product.commercialPrice === '' ? null : whole(product.commercialPrice),
    fixedTotal: protectedAmount(product, draft.pricing)
  }));
  const services = draft.costs.filter(cost => cost.visible && text(cost.publicName)).map(cost => ({
    name: text(cost.publicName), detail: cost.mode === 'hour' ? 'Horas' : '',
    quantity: cost.mode === 'unit' ? Math.max(1, whole(cost.units)) : 1,
    price: cost.commercialPrice === '' ? null : whole(cost.commercialPrice)
  }));
  const items = [...products, ...services];
  const fixed = item => item.fixedTotal ?? (item.price === null ? null : item.price * item.quantity);
  const explicit = items.reduce((sum, item) => sum + (fixed(item) ?? 0), 0);
  if (explicit > subtotal) throw new Error('Las líneas comerciales superan el subtotal de venta. Revisa los precios unitarios o aplica el descuento al subtotal.');
  let remaining = subtotal - explicit;
  let automatic = items.reduce((sum, item) => sum + (fixed(item) === null ? item.quantity : 0), 0);
  if (!items.length || (!automatic && remaining)) {
    items.push({name: 'Servicio de personalización', detail: '', quantity: 1, price: null});
    automatic = 1;
  }
  const lines = [];
  const add = (item, quantity, unitPrice) => {
    if (quantity) lines.push({name: item.name, detail: item.detail, quantity, unitPrice, total: quantity * unitPrice});
  };
  for (const item of items) {
    let allocation = fixed(item);
    if (allocation === null) {
      allocation = Math.round(remaining * (item.quantity / automatic));
      remaining -= allocation;
      automatic -= item.quantity;
    }
    const base = Math.floor(allocation / item.quantity);
    const remainder = allocation % item.quantity;
    add(item, item.quantity - remainder, base);
    add(item, remainder, base + 1);
  }
  return {
    code: quoteCode(number), issueDate: draft.issueDate, dueDate: quoteDueDate(draft.issueDate, draft.validityDays), description: text(draft.description),
    client: clean(draft.client, ['name', 'rut', 'email', 'phone']),
    seller: clean(draft.seller, ['name', 'rut', 'address', 'email', 'phone']),
    terms: clean(draft.terms, ['payment', 'delivery', 'notes']),
    lines, subtotal, discount, tax, total, taxApplied,
    images: draft.images.filter(image => quoteImagePattern.test(image.src)).map(image => clean(image, ['src', 'caption']))
  };
}

export function validateCommercialQuote(draft, totals, date = dateInChile()) {
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!draft.client.name.trim() || !draft.description.trim()) return 'Completa el nombre del cliente y la descripción del trabajo.';
  const dueDate = quoteDueDate(draft.issueDate, draft.validityDays);
  if (!dueDate || dueDate < date) return 'Revisa las fechas de emisión y vigencia.';
  if (!draft.seller.name.trim()) return 'Completa el nombre comercial de Droska.';
  for (const [label, contact] of [['del cliente', draft.client], ['de Droska', draft.seller]]) {
    if (text(contact.email) && !email.test(text(contact.email))) return `Revisa el correo ${label}.`;
    if (text(contact.phone) && !/^\d{8,15}$/.test(quotePhone(contact.phone))) return `Revisa el teléfono ${label}.`;
  }
  if (totals.dtf.error) return totals.dtf.error;
  if (totals.recommended === null || !Number.isSafeInteger(totals.total) || !Number.isSafeInteger(totals.totalCost)) return 'Revisa los montos y el margen deseado.';
  if (totals.extraHours > number(draft.pricing.hours)) return 'Las horas adicionales no pueden superar las horas totales.';
  if (draft.pricing.discountMode === 'percent' && number(draft.pricing.discount) > 100) return 'El descuento porcentual debe estar entre 0 y 100.';
  if (draft.products.some(product => (product.name || product.unitCost || product.locations.length) &&
    (!text(product.name) || !Number.isSafeInteger(Number(product.quantity)) || Number(product.quantity) < 1 ||
      (!product.supplied && (product.unitCost === '' || !Number.isSafeInteger(Number(product.unitCost)) || Number(product.unitCost) < 0)) || product.locations.some(location => !text(location))))) {
    return 'Completa el nombre, la cantidad, el costo y las ubicaciones agregadas de cada producto.';
  }
  if (draft.costs.some(cost => cost.visible && !text(cost.publicName))) return 'Escribe un nombre comercial para cada concepto visible.';
  return '';
}
