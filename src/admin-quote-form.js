import {escapeHtml} from './admin-ui.js';
import {quoteMoney, quoteNumber, quoteDate, quoteDueDate, quoteStorePlacements, quoteValidityOptions} from './direct-quotes.js';
import {quoteDtfPreview} from './quote-dtf.js';

export const safeQuote = value => escapeHtml(value ?? '');
const safe = safeQuote;
export const quoteSteps = ['Cliente y productos', 'Materiales y producción', 'Costos y rentabilidad', 'Cotización comercial y envío'];
export const quoteButton = (label, action, {primary = false, key = '', attributes = ''} = {}) =>
  `<button type="button" class="admin-${primary ? 'primary' : 'secondary'}" data-quote-action="${action}" data-key="${key}" ${attributes}>${safe(label)}</button>`;
export const quoteOptions = (items, current) => items.map(([value, label]) =>
  `<option value="${safe(value)}"${String(value) === String(current) ? ' selected' : ''}>${safe(label)}</option>`).join('');
const field = (label, path, value, {type = 'text', step = '1', wide = false, attrs = ''} = {}) =>
  `<label${wide ? ' class="quote-wide"' : ''}>${label}<input class="ds-field" data-quote-field="${path}" type="${type}" value="${safe(value)}" ${type === 'number' ? `min="0" step="${step}"` : ''} ${attrs}></label>`;
const num = (label, path, value, options) => field(label, path, value, {type: 'number', ...options});
const check = (label, path, value) =>
  `<label class="quote-check"><input data-quote-field="${path}" type="checkbox"${value ? ' checked' : ''}> ${label}</label>`;
const area = (label, path, value, rows = 3) =>
  `<label class="quote-wide">${label}<textarea class="ds-field" data-quote-field="${path}" rows="${rows}" maxlength="4000">${safe(value)}</textarea></label>`;
const select = (label, path, items, selection, extra = '') =>
  `<label>${label}<select class="ds-field" data-quote-field="${path}" ${extra}>${quoteOptions(items, selection)}</select></label>`;
const box = (title, content) => `<fieldset class="quote-box"><legend>${title}</legend>${content}</fieldset>`;
const grid = content => `<div class="quote-grid">${content}</div>`;
const actions = content => `<div class="quote-actions">${content}</div>`;

export function quoteClientPanel(draft, variants) {
  const {client, products} = draft;
  const productMarkup = (product, index) => {
    const path = `products.${index}.`;
    const store = product.storePicker;
    return box(`Producto ${index + 1}`,
      (variants.length ? `<div class="quote-actions">${quoteButton(store ? 'Cerrar selector de tienda' : 'Traer precio de la tienda', 'store-picker', {key: index})}
      ${product.storePrice ? `<span>Precio de tienda guardado <strong>${quoteMoney(product.storePrice.gross)}</strong></span>${quoteButton('Usar precio especial', 'store-clear', {key:index})}` : ''}</div>` : '') +
      (store ? `<div class="quote-store-picker">${grid(
        select('Modelo, talla y color', path + 'storePicker.variant', [['', 'Seleccionar variante'], ...variants.map(variant =>
          [variant.id, [variant.product_models.name, variant.size, variant.color_name || variant.color_hex].filter(Boolean).join(' · ')])], store.variant) +
        select('Tipo de precio', path + 'storePicker.mode', [['catalog','Catálogo · estampado incluido'],['personalized','Personalización · según ubicación']], store.mode)
      )}
      ${store.mode === 'personalized' && variants.find(variant => String(variant.id) === String(store.variant))?.product_models.code !== 'tote' ?
        `<div class="quote-placement-options">${Object.entries(quoteStorePlacements).map(([key, item]) => check(item.label, path + 'storePicker.prints.' + key, store.prints[key])).join('')}</div>` : ''}
      ${actions(quoteButton('Aplicar precio de la tienda', 'store-apply', {key: index, primary: true}))}</div>` : '') +
      grid(
        field('Nombre o descripción', path + 'name', product.name, {wide:true,attrs:'maxlength="180" list="quote-product-options"'}) +
        num('Cantidad', path + 'quantity', product.quantity) +
        num('Costo interno unitario de prenda o receta (CLP)', path + 'unitCost', product.supplied ? 0 : product.unitCost, {attrs:product.supplied ? 'disabled' : ''}) +
        field('Talla', path + 'size', product.size, {attrs:'maxlength="80"'}) +
        field('Color', path + 'color', product.color, {attrs:'maxlength="80"'}) +
        check('Prendas aportadas por el cliente', path + 'supplied', product.supplied) +
        num('Cantidad de estampados por prenda', path + 'locationCount', product.locations.length, {attrs:'max="24"'}) +
        product.locations.map((location, placement) => field(`Estampado ${placement + 1} · ubicación`, path + `locations.${placement}`, location, {attrs:'maxlength="80" list="quote-location-options"'})).join('')
      ) +
      actions(quoteButton('Quitar producto', 'product-remove', {key: index})));
  };
  const dueDate = quoteDueDate(draft.issueDate, draft.validityDays);
  return `<h2 tabindex="-1">${quoteSteps[0]}</h2>${box('Cliente', grid(
    field('Nombre o razón social', 'client.name', client.name, {attrs:'maxlength="180" autocomplete="organization"'}) +
    field('RUT (opcional)', 'client.rut', client.rut, {attrs:'maxlength="24"'}) +
    field('Correo electrónico (opcional)', 'client.email', client.email, {type:'email',attrs:'maxlength="250" autocomplete="email"'}) +
    field('Teléfono o WhatsApp (opcional)', 'client.phone', client.phone, {type:'tel',attrs:'maxlength="30" autocomplete="tel"'}) +
    field('Fecha de emisión', 'issueDate', draft.issueDate, {type:'date'}) +
    select('Vigencia del enlace', 'validityDays', quoteValidityOptions.map(days => [days, `${days} días`]), draft.validityDays) +
    `<p class="quote-wide">Vencimiento <strong data-quote-due>${quoteDate(dueDate)}</strong></p>` +
    area('Descripción del trabajo', 'description', draft.description)
  ))}
  <datalist id="quote-product-options"><option>Poleras</option><option>Polerones</option><option>Tote bags</option><option>Ropa infantil</option></datalist>
  <datalist id="quote-location-options"><option>Frente</option><option>Espalda</option><option>Bolsillo</option><option>Manga izquierda</option><option>Manga derecha</option></datalist>
  ${products.map(productMarkup).join('')}${actions(quoteButton('Agregar producto', 'product-add'))}`;
}

export function quoteMaterialsPanel(draft, presets) {
  const {calculator, dtfBatches} = draft;
  const {sheet, designs, name, index} = calculator;
  return `<h2 tabindex="-1">${quoteSteps[1]}</h2>
  ${box(index === null ? 'Calculadora DTF' : 'Editar cálculo DTF', grid(
    field('Nombre del cálculo', 'calculator.name', name, {wide:true,attrs:'maxlength="150"'}) +
    `<label class="quote-wide">Formato guardado<select class="ds-field" data-quote-preset>${quoteOptions([['','Medidas y precio personalizados'], ...presets.map(preset => [preset.id,preset.name])], '')}</select></label>` +
    num('Ancho de plancha (cm)', 'calculator.sheet.width', sheet.width, {step:'any'}) +
    num('Alto de plancha (cm)', 'calculator.sheet.height', sheet.height, {step:'any'}) +
    num('Precio de la plancha (CLP)', 'calculator.sheet.price', sheet.price, {wide:true}) +
    num('Separación entre diseños (cm)', 'calculator.sheet.gap', sheet.gap, {step:'any'}) +
    num('Margen de seguridad por lado (cm)', 'calculator.sheet.margin', sheet.margin, {step:'any'})
  ) + actions(quoteButton('Guardar como formato', 'preset-save') + (presets.length ? quoteButton('Gestionar formatos', 'preset-manage') : '')) +
  designs.map((design, row) => box(`Diseño ${row + 1}`, grid(
    field('Nombre del diseño', `calculator.designs.${row}.name`, design.name, {wide:true,attrs:'maxlength="150"'}) +
    num('Ancho del diseño (cm)', `calculator.designs.${row}.width`, design.width, {step:'any'}) +
    num('Alto del diseño (cm)', `calculator.designs.${row}.height`, design.height, {step:'any'}) +
    num('Cantidad de impresiones', `calculator.designs.${row}.quantity`, design.quantity)
  ) + actions(quoteButton('Quitar diseño', 'design-remove', {key: row})))).join('') +
  actions(quoteButton('Agregar diseño a la plancha', 'design-add')) +
  '<div data-quote-plan></div>' +
  actions(quoteButton(index === null ? 'Añadir cálculo a la cotización' : 'Actualizar cálculo de la cotización', 'batch-save', {primary:true}) +
    quoteButton(index === null ? 'Limpiar calculadora' : 'Cancelar edición del cálculo', 'batch-reset')))}
  ${box('Cálculos incluidos en la cotización', dtfBatches.length ? dtfBatches.map((batch, row) =>
    `<div class="quote-batch"><div><strong>${safe(batch.name)}</strong><span>${quoteNumber(batch.sheet.width)} × ${quoteNumber(batch.sheet.height)} cm · ${batch.designs.length} ${batch.designs.length === 1 ? 'diseño' : 'diseños'} · <span data-quote-batch-cost="${row}"></span></span></div>${actions(
      quoteButton('Editar cálculo', 'batch-edit', {key:row}) + quoteButton('Quitar cálculo', 'batch-remove', {key:row})
    )}</div>`).join('') : '<p>Todavía no hay cálculos incluidos.</p>')}
  `;
}

export function quotePlanMarkup(plan, calculator, layoutIndex) {
  if (!calculator.designs.length) return '<p>Agrega un diseño para calcular cuántas planchas necesitas.</p>';
  if (plan.error) return `<p class="quote-warning" role="status">${safe(plan.error)}</p>`;
  const layout = plan.layouts[layoutIndex] || plan.layouts[0];
  if (!layout) return '';
  const {width, height, margin} = plan;
  const selected = quoteDtfPreview(layout, margin);
  const scale = 680 / Math.max(width, height);
  const sw = width * scale;
  const sh = height * scale;
  const blocks = selected.map((print, index) => {
    const [x,y,w,h] = [print.x, print.y, print.w, print.h].map(dimension => Math.round(dimension * scale * 10000) / 10000);
    const number = Math.min(20, w / 3, h / 2);
    return `<g><title>${safe(calculator.designs[print.index].name || `Diseño ${print.index + 1}`)} · impresión ${index + 1}</title><rect class="quote-print-piece" x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(3,w/10,h/10)}"></rect>${number > 5 ? `<text x="${x + w / 2}" y="${y + h / 2}" font-size="${number}">${index + 1}</text>` : ''}</g>`;
  }).join('');
  const sheetLabel = layout.repeat > 1 ? `Planchas ${layout.first} a ${layout.first + layout.repeat - 1}` : `Plancha ${layout.first}`;
  return `<figure class="quote-plan"><svg viewBox="-4 -4 ${sw + 8} ${sh + 8}" role="img" aria-label="${sheetLabel}, ${layout.count} impresiones distribuidas">
    <rect class="quote-sheet" x="0" y="0" width="${sw}" height="${sh}"></rect>
    ${margin > 0 ? `<rect class="quote-sheet-margin" x="${margin * scale}" y="${margin * scale}" width="${(width - 2 * margin) * scale}" height="${(height - 2 * margin) * scale}"></rect>` : ''}
    ${blocks}</svg><figcaption>${quoteNumber(width)} × ${quoteNumber(height)} cm · ${sheetLabel}${layout.count > selected.length ? ` · Se dibujan ${selected.length} de ${layout.count} impresiones` : ''}</figcaption></figure>
    ${plan.layouts.length > 1 ? `<label class="quote-layout-picker">Vista de plancha<select class="ds-field" data-quote-layout>${quoteOptions(plan.layouts.map((item, index) =>
      [index, item.repeat > 1 ? `Planchas ${item.first} a ${item.first + item.repeat - 1}` : `Plancha ${item.first}`]), layoutIndex)}</select></label>` : ''}
    <dl class="quote-dtf-metrics">${[
      ['Superficie por plancha', `${quoteNumber(plan.area)} cm²`],
      [plan.uniform ? 'Capacidad por plancha' : 'Impresiones en la plancha mostrada', quoteNumber(plan.uniform ? plan.capacity : layout.count)],
      ['Planchas necesarias', quoteNumber(plan.sheets)], ['Costo DTF', quoteMoney(plan.cost)], ['Costo por impresión', quoteMoney(plan.perPrint)],
      ['Aprovechamiento', `${quoteNumber(plan.use)}%`], ['Superficie sobrante', `${quoteNumber(plan.leftovers)} cm²`]
    ].map(([label,value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

export function quoteCostsPanel(draft) {
  const {costs, pricing, products} = draft;
  return `<h2 tabindex="-1">${quoteSteps[2]}</h2>
  ${box('Precio y mano de obra', grid(
    num('Horas estimadas de trabajo', 'pricing.hours', pricing.hours, {step:'any'}) +
    num('Remuneración por hora (CLP)', 'pricing.hourly', pricing.hourly) +
    `<div class="quote-wide" data-quote-extra-hours hidden>${num('Horas adicionales por valorizar', 'pricing.extraHours', pricing.extraHours, {step:'any'})}<small>Ingresa solo horas que no estén cobradas en los conceptos de mano de obra.</small></div>` +
    num('Margen deseado (%)', 'pricing.margin', pricing.margin, {step:'any',attrs:'max="99.99"'}) +
    `<div class="quote-wide quote-actions" aria-label="Márgenes frecuentes">${[15,20,25,50].map(margin => quoteButton(`${margin}%`, 'margin', {key:margin, attributes:`aria-pressed="${Number(pricing.margin) === margin}"`})).join('')}</div>` +
    (products.some(product => product.storePrice) ? select('Margen de los precios de tienda', 'pricing.marginMode',
      [['preserve','Conservar la ganancia de tienda'], ['recalculate','Recalcular desde los costos internos']], pricing.marginMode) +
      '<p class="quote-wide">Al conservar los precios de tienda, el margen se aplica solo a los costos restantes.</p>' : '') +
    num('Precio de venta manual antes de IVA (CLP)', 'pricing.manual', pricing.manual, {attrs:'placeholder="Usar precio recomendado"'}) +
    select('Tipo de descuento', 'pricing.discountMode', [['amount','Monto en CLP'],['percent','Porcentaje']], pricing.discountMode) +
    num('Descuento comercial', 'pricing.discount', pricing.discount, {step:pricing.discountMode === 'percent' ? 'any' : '1'}) +
    check('Aplicar IVA (19%)', 'pricing.tax', pricing.tax)
  ))}
  ${box('Conceptos de producción', costs.map((cost, index) => `<div class="quote-cost">
    ${grid(
      field('Concepto', `costs.${index}.name`, cost.name, {attrs:'maxlength="160"'}) +
      select('Tipo de costo', `costs.${index}.category`, [['operating','Operativo'],['labor','Mano de obra'],['materials','Materiales']], cost.category) +
      select('Forma de cobro', `costs.${index}.mode`, [['fixed','Precio fijo'],['unit','Por unidad'],['hour','Por hora']], cost.mode) +
      num('Monto en CLP', `costs.${index}.rate`, cost.rate) +
      (cost.mode !== 'fixed' ? num(cost.mode === 'unit' ? 'Unidades' : 'Horas', `costs.${index}.units`, cost.units, {step:cost.mode === 'unit' ? '1' : 'any'}) : '')
    )}
    ${quoteButton('Quitar concepto', 'cost-remove', {key:index})}</div>`).join('') + actions(quoteButton('Agregar concepto', 'cost-add')))}
  `;
}

export function quoteCommercialPanel(draft, active, record) {
  const {seller, terms, products, costs, images} = draft;
  return `<h2 tabindex="-1">${quoteSteps[3]}</h2>
  ${box('Datos comerciales de Droska', grid(
    field('Nombre comercial o razón social', 'seller.name', seller.name, {attrs:'maxlength="180"'}) +
    field('RUT comercial (opcional)', 'seller.rut', seller.rut, {attrs:'maxlength="24"'}) +
    field('Dirección comercial (opcional)', 'seller.address', seller.address, {attrs:'maxlength="250"'}) +
    field('Correo de contacto (opcional)', 'seller.email', seller.email, {type:'email', attrs:'maxlength="250"'}) +
    field('WhatsApp de contacto (opcional)', 'seller.phone', seller.phone, {type:'tel',attrs:'maxlength="30"'}) +
    area('Condiciones de pago', 'terms.payment', terms.payment, 2) +
    area('Plazo de entrega', 'terms.delivery', terms.delivery, 2) +
    area('Observaciones', 'terms.notes', terms.notes, 2)
  ))}
  ${box('Lo que verá el cliente',
    '<p>Los importes visibles son precios de venta. Los conceptos que queden sin mostrar se incluyen en el subtotal.</p>' +
    products.map((product, index) => `<div class="quote-cost">${grid(
      check(`Mostrar ${safe(product.name || `producto ${index + 1}`)}`, `products.${index}.visible`, product.visible) +
      (product.visible ? num('Precio de venta unitario (opcional, antes de IVA)', `products.${index}.commercialPrice`, product.commercialPrice,
        {attrs:`placeholder="${product.storePrice && draft.pricing.marginMode !== 'recalculate' ? 'Precio de tienda' : 'Asignación automática'}"`}) : '')
    )}</div>`).join('') +
    costs.filter(cost => cost.name && (cost.rate !== '' || cost.visible)).map(cost => {
      const index = costs.indexOf(cost);
      return `<div class="quote-cost">${grid(check(`Mostrar ${safe(cost.name)}`, `costs.${index}.visible`, cost.visible) +
        (cost.visible ? field('Nombre comercial', `costs.${index}.publicName`, cost.publicName, {attrs:'maxlength="180"'}) +
          num('Precio de venta unitario (opcional, antes de IVA)', `costs.${index}.commercialPrice`, cost.commercialPrice, {attrs:'placeholder="Asignación automática"'}) : '')
      )}</div>`;
    }).join('')
  )}
  ${box('Referencias y mockups',
    images.map((image, index) => `<div class="quote-image-editor"><img src="${safe(image.src)}" alt="${safe(image.caption || 'Imagen de referencia')}">${field('Descripción de la imagen', `images.${index}.caption`, image.caption, {attrs:'maxlength="180"'})}${quoteButton('Quitar imagen', 'image-remove', {key:index})}</div>`).join('') +
    (images.length < 4 ? '<label>Agregar imagen <small>Hasta 4 imágenes JPG, PNG o WebP.</small><input class="ds-field" type="file" accept="image/jpeg,image/png,image/webp" data-quote-image></label>' : '')
  )}
  ${box('Previsualización y enlace', actions(quoteButton('Previsualizar borrador', 'preview') +
    quoteButton(active ? 'Publicar versión actual' : 'Generar enlace público', 'publish', {primary:true})) +
    (active ? `<p>La versión compartida vence el <strong>${quoteDate(active.due_date)}</strong>. Publicar cambios reemplaza el enlace anterior.</p>${actions(
      quoteButton('Ver versión compartida', 'shared-preview') + quoteButton('Copiar enlace público', 'link-copy') +
      quoteButton('Abrir WhatsApp', 'whatsapp') + quoteButton('Preparar correo', 'email') + quoteButton('Revocar enlace', 'revoke')
    )}` : (record.status !== 'draft' ? '<p>No hay un enlace activo.</p>' : '')))}
  `;
}

export function quoteSummaryMarkup(totals, projection) {
  const money = quoteMoney;
  const rows = [
    ['Materiales', money(totals.materials)], ['Costos operativos adicionales', money(totals.expenses)], ['Mano de obra', money(totals.labor)],
    ['Costo total de producción', money(totals.totalCost)], ['Precio mínimo neto', money(totals.totalCost)],
    ...(totals.presetSale ? [['Venta de líneas a precio de tienda (neto)', money(totals.presetSale)], ['Costo de esas líneas', money(totals.presetCost)]] : []),
    ['Precio recomendado neto', totals.recommended === null ? '—' : money(totals.recommended)],
    ['Descuento', money(totals.discount)], ...(totals.taxApplied ? [['IVA', money(totals.tax)]] : []),
    ['Venta por prenda', totals.unitPrice === null ? '—' : money(totals.unitPrice)],
    ['Remuneración efectiva por hora', totals.effectiveHourly === null ? '—' : money(totals.effectiveHourly)],
    ['Utilidad antes de impuesto a la renta', money(totals.profit)],
    ['Margen efectivo', totals.margin === null ? '—' : `${quoteNumber(totals.margin)}%`]
  ];
  return `<div class="quote-summary-total"><span>Precio de venta total</span><strong>${money(totals.total)}</strong></div>
    ${totals.profit < 0 ? '<p class="quote-warning">El precio de venta está bajo el costo de producción.</p>' : ''}
    ${projection ? `<div class="quote-projection"><strong>${projection.editing ? 'Al actualizar este cálculo' : 'Al añadir este cálculo'}</strong><span>Costo ${money(projection.totalCost)} · Utilidad ${money(projection.profit)}</span><span>Venta ${money(projection.total)} · Margen ${projection.margin === null ? '—' : `${quoteNumber(projection.margin)}%`}</span></div>` : ''}
    <dl>${rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}
