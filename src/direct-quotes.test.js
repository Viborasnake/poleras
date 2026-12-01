import assert from 'node:assert/strict';
import test from 'node:test';
import {addQuoteCost, commercialQuote, newQuoteCost, newQuoteDraft, newQuoteProduct, quoteCostIsAdded, quoteDueDate, quoteExample, quoteFinancials, quoteStorePrice, validateCommercialQuote} from './direct-quotes.js';
import {planQuoteDtf, quoteDtfPreview} from './quote-dtf.js';
import {quoteDocumentMarkup, whatsappQuoteLink} from './direct-quote-document.js';

test('recalcula el caso de Droska y conserva una venta manual de $45.000', () => {
  const draft = quoteExample();
  let quote = quoteFinancials(draft);
  assert.deepEqual([quote.totalCost, quote.profit, quote.unitPrice, quote.margin.toFixed(2)], [40000, 5000, 4500, '11.11']);
  Object.assign(draft.dtfBatches[0].sheet, {height:25,price:4000});
  quote = quoteFinancials(draft);
  assert.deepEqual([quote.totalCost, quote.profit, quote.unitPrice, quote.margin], [36000, 9000, 4500, 20]);
  const plan = planQuoteDtf(draft.dtfBatches[0].sheet, draft.dtfBatches[0].designs);
  assert.deepEqual([plan.capacity, plan.sheets, plan.use.toFixed(1), plan.leftovers], [10, 1, '69.0', 450]);
});

test('suma compras DTF independientes sin incluir el cálculo en curso', () => {
  const draft = quoteExample();
  draft.dtfBatches.push({name:'Otro cálculo',sheet:{width:58,height:25,price:4000,gap:0.5,margin:0},designs:[{width:10,height:10,quantity:11}]});
  draft.calculator = {sheet:{width:58,height:25,price:7000,gap:0.5,margin:0},designs:[{width:10,height:10,quantity:10}]};
  const result = quoteFinancials(draft);
  assert.equal(result.dtf.cost, 16000);
  assert.equal(result.dtf.sheets, 3);
  assert.equal(result.total, 45000);
});

test('distribuye diseños distintos con rotación, separación y margen', () => {
  const sheet = {width:20,height:12,price:2500,gap:0.5,margin:1};
  const plan = planQuoteDtf(sheet, [{width:8,height:12,quantity:1},{width:4,height:4,quantity:2}]);
  assert.equal(plan.sheets, 1);
  const pieces = quoteDtfPreview(plan.layouts[0], sheet.margin);
  const rotated = pieces.find(piece => piece.index === 0);
  assert.deepEqual([rotated.w,rotated.h], [12,8]);
  for (const [i,a] of pieces.entries()) {
    assert.ok(a.x >= 1 && a.y >= 1 && a.x + a.w <= 19 && a.y + a.h <= 11);
    for (const b of pieces.slice(i+1)) {
      assert.ok(a.x+a.w+0.5 <= b.x || b.x+b.w+0.5 <= a.x || a.y+a.h+0.5 <= b.y || b.y+b.h+0.5 <= a.y);
    }
  }
});

test('la mano de obra valorizada usa solo horas adicionales en el costo', () => {
  const draft = newQuoteDraft();
  draft.costs = [{...newQuoteCost('Diseño','labor'),rate:15000}];
  Object.assign(draft.pricing,{hours:4,hourly:5000,extraHours:1,manual:30000});
  const quote = quoteFinancials(draft);
  assert.deepEqual([quote.labor,quote.profit,quote.effectiveHourly],[20000,10000,7500]);
});

test('el margen de la tienda se conserva o se recalcula desde el costo', () => {
  const draft = newQuoteDraft();
  draft.products = [{...newQuoteProduct(), name:'Polera', quantity:2, unitCost:4000, storePrice:{gross:11900}}];
  draft.costs = [{...newQuoteCost('Traslado'),rate:2000}];
  draft.pricing.tax = true;
  let totals = quoteFinancials(draft);
  assert.deepEqual([totals.presetSale, totals.presetCost, totals.recommended], [20000,8000,22667]);
  assert.equal(commercialQuote(draft,1,totals).lines[0].unitPrice,10000);
  draft.pricing.marginMode = 'recalculate';
  totals = quoteFinancials(draft);
  assert.deepEqual([totals.presetSale, totals.recommended], [0,13334]);
  assert.equal(commercialQuote(draft,1,totals).lines[0].unitPrice,6667);
});

test('conserva el precio publicado con IVA para varias prendas al redondear por línea', () => {
  const draft = newQuoteDraft();
  draft.products = [{...newQuoteProduct(),name:'Polera de tienda',quantity:10,unitCost:4000,storePrice:{gross:13000}}];
  draft.pricing.tax = true;
  const totals = quoteFinancials(draft);
  const document = commercialQuote(draft,8,totals);
  assert.equal(document.total,130000);
  assert.equal(document.lines.reduce((sum,line) => sum + line.total,0),109244);
});

test('usa precios de personalización y reglas de estampado vigentes de la tienda', () => {
  const variant = {price_clp:12000,personalization_base_price_clp:9000,product_models:{code:'unisex'}};
  const prices = {front_large_clp:4000,front_pocket_clp:2000,arm_clp:3000};
  assert.equal(quoteStorePrice(variant,'catalog',['front'],prices),12000);
  assert.equal(quoteStorePrice(variant,'personalized',['pocket','both'],prices),20000);
  assert.equal(quoteStorePrice({...variant,product_models:{code:'tote'}},'personalized',['front'],prices),12000);
});

test('consolida precios de venta al peso exacto sin copiar los costos internos', () => {
  const draft = quoteExample();
  draft.pricing.manual = 45003;
  draft.pricing.discount = 1000;
  draft.pricing.tax = true;
  const document = commercialQuote(draft,7,quoteFinancials(draft));
  assert.equal(document.code,'COT-00007');
  assert.equal(document.lines.reduce((sum,line) => sum + line.quantity * line.unitPrice, 0),45003);
  assert.equal(document.total,52364);
  assert.doesNotMatch(JSON.stringify(document), /labor|unitCost|profit|sheet|15000|Estampado y planchado/);
});

test('la vigencia se suma en días de calendario y solo admite las opciones del panel', () => {
  assert.equal(quoteDueDate('2026-12-30',5),'2027-01-04');
  assert.equal(quoteDueDate('2026-11-29',60),'2027-01-28');
  assert.equal(quoteDueDate('2026-11-29',7),'');
});

test('puede publicar y compartir sin datos opcionales de contacto', () => {
  const draft = quoteExample();
  draft.seller.phone = '';
  draft.issueDate = '2026-11-29';
  const totals = quoteFinancials(draft);
  assert.equal(validateCommercialQuote(draft, totals, draft.issueDate), '');
  const quote = commercialQuote(draft, 1, totals);
  const markup = quoteDocumentMarkup(quote);
  assert.doesNotMatch(markup, /<strong>(?:Droska|Cliente de ejemplo)<\/strong><br>/);
  const url = 'https://droska.frontbook.cl/cotizacion.html#ejemplo';
  const whatsapp = new URL(whatsappQuoteLink(quote, url));
  assert.equal(whatsapp.pathname, '/');
  assert.match(whatsapp.searchParams.get('text'), /cotizacion\.html#ejemplo/);
  draft.client.email = 'correo inválido';
  assert.equal(validateCommercialQuote(draft, totals, draft.issueDate), 'Revisa el correo del cliente.');
  draft.client.email = '';
  draft.seller.phone = '123';
  assert.equal(validateCommercialQuote(draft, totals, draft.issueDate), 'Revisa el teléfono de Droska.');
});

test('los costos sugeridos se agregan por elección y los borradores existentes conservan lo valorizado', () => {
  const draft = newQuoteDraft();
  assert.equal(draft.costs.length, 0);
  const olderCosts = [newQuoteCost('Diseño gráfico', 'labor'), {...newQuoteCost('Despacho'), rate: 2000}];
  assert.deepEqual(olderCosts.filter(quoteCostIsAdded).map(cost => cost.name), ['Despacho']);
  assert.equal(addQuoteCost(olderCosts, 0), 0);
  assert.equal(olderCosts.length, 2);
  assert.ok(quoteCostIsAdded(olderCosts[0]));
  olderCosts[0].rate = 15000;
  olderCosts[addQuoteCost(olderCosts, '')].rate = 1000;
  draft.costs = olderCosts;
  assert.equal(quoteFinancials(draft).totalCost, 18000);
});
