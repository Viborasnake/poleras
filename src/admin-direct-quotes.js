import './direct-quote.css';
import {adminActions, adminSearch, prepareAdminTable} from './admin-ui.js';
import {fetchStoreSettings, defaultStoreSettings} from './store-settings.js';
import {
  addQuoteCost, commercialQuote, dateInChile, newQuoteCalculator, newQuoteDesign, newQuoteDraft, newQuoteId,
  newQuoteProduct, quoteCode, quoteCostAmount, quoteDate, quoteDtfTotals, quoteDueDate, quoteEvents, quoteExample, quoteFinancials,
  quoteMoney, quotePhone, quotePublicUrl, quoteStatuses, quoteStorePlacements, quoteStorePrice, validateCommercialQuote
} from './direct-quotes.js';
import {planQuoteDtf} from './quote-dtf.js';
import {
  quoteSteps, quoteButton, quoteOptions, quoteClientPanel, quoteMaterialsPanel, quotePlanMarkup,
  quoteCostsPanel, quoteCommercialPanel, quoteSummaryMarkup, safeQuote as safe
} from './admin-quote-form.js';
import {
  downloadQuoteHtml, emailQuoteMarkup, printQuote, quoteAsText, quoteDocumentMarkup,
  quotePdfFile, saveQuoteFile, whatsappQuoteLink
} from './direct-quote-document.js';

const PAGE_SIZE = 25;
const nextStepLabels = ['Ir a materiales', 'Ir a costos y precio', 'Revisar cotización'];
const nextStatuses = {
  sent: ['accepted','rejected'], viewed: ['accepted','rejected'],
  accepted: ['production','paid'], production: ['delivered','paid'], delivered: ['paid']
};
const eventDate = new Intl.DateTimeFormat('es-CL', {dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Santiago'});
const displayStatus = record => ['sent', 'viewed'].includes(record.status) && record.published_due < dateInChile() ? 'expired' : record.status;
const listFields = 'id,number,client_name,description,status,published_due,updated_at';
const logoUrl = () => new URL('/droska-print-logo.png', import.meta.env.VITE_SITE_URL || location.origin).href;

const take = async request => {
  const {data, error} = await request;
  if (error) throw error;
  return data;
};
const updateField = (source, path, value) => {
  const keys = path.split('.');
  const key = keys.pop();
  let node = source;
  for (const parent of keys) node = node[parent];
  if (node[key] === value) return false;
  node[key] = value;
  return true;
};

async function optimizeReference(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error('Usa una imagen JPG, PNG o WebP de hasta 15 MB.');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const max = Math.max(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d', {alpha: false});
    for (const dimension of [1200, 900, 650, 450]) {
      const scale = Math.min(1, dimension / max);
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.fillStyle = 'white';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const src = canvas.toDataURL('image/jpeg', 0.84);
      if (src.length <= 360000) return src;
    }
    throw new Error('No pudimos reducir esta imagen. Prueba con una versión más liviana.');
  } finally {
    bitmap.close();
  }
}

function dialogMarkup(title, content, className = '') {
  return `<dialog class="admin-dialog quote-dialog ${className}"><div class="dialog-title"><h2>${safe(title)}</h2>
    <button type="button" class="dialog-close" data-quote-close aria-label="Cerrar">×</button></div>${content}</dialog>`;
}

export function renderDirectQuotes({root, shell, supabase, variants, costForVariant, initialQuoteId, openOrder}) {
  const products = variants.filter(variant => variant.active && variant.product_models?.active !== false);
  shell(`<section class="quote-admin" aria-label="Cotizaciones"><div data-quote-content></div><div class="quote-status" role="status"></div><div data-quote-dialogs></div></section>`, 'cotizaciones');
  const scope = root.querySelector('.quote-admin');
  const content = scope.querySelector('[data-quote-content]');
  const notice = scope.querySelector('.quote-status');
  const dialogs = scope.querySelector('[data-quote-dialogs]');
  const settingsRequest = fetchStoreSettings(supabase).catch(() => defaultStoreSettings);
  let settings = defaultStoreSettings;
  let record;
  let draft;
  let original;
  let active;
  let revisionToAccept;
  let presets = [];
  let step = 0;
  const disclosures = new Map();
  let layout = 0;
  let lastPlan;
  let busy = false;
  let preview;
  let emailRequest;
  let search = '';
  let filter = '';
  let showArchived = false;
  let page = 0;
  let queryNumber = 0;
  let searchTimer;
  const selected = values => scope.querySelector(values);
  const info = (message, danger = false) => {
    notice.textContent = message;
    notice.classList.toggle('is-error', danger);
  };
  const trackDirty = () => JSON.stringify(draft) !== original;
  const confirmLeave = () => !draft || !trackDirty() || window.confirm('Hay cambios sin guardar. ¿Quieres salir del editor?');
  const command = (action, id, values = {}) => take(supabase.rpc('manage_direct_quote', {
    p_action: action, p_id: id, ...values
  }));
  const fetchPresets = () => take(supabase.from('direct_quote_dtf_presets').select('*').order('name'));

  function showDialog(title, markup, className) {
    dialogs.innerHTML = dialogMarkup(title, markup, className);
    const dialog = dialogs.firstElementChild;
    dialog.setAttribute('aria-label', title);
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    dialog.showModal();
    return dialog;
  }

  async function loadList() {
    const serial = ++queryNumber;
    const list = selected('[data-quote-list]');
    if (!list) return;
    list.innerHTML = '<p role="status">Cargando cotizaciones…</p>';
    const today = dateInChile();
    let query = supabase.from('direct_quotes').select(listFields, {count:'exact'}).order('number', {ascending:false})
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
    query = showArchived ? query.not('archived_at', 'is', null) : query.is('archived_at', null);
    const term = search.trim().replace(/["\\%_*(),.]/g, ' ').replace(/\s+/g, ' ').trim();
    if (term) {
      const code = search.trim().match(/^(?:COT-)?0*(\d+)$/i)?.[1];
      query = query.or(`client_name.ilike."%${term}%",description.ilike."%${term}%"${code && Number.isSafeInteger(Number(code)) ? `,number.eq.${Number(code)}` : ''}`);
    }
    if (filter === 'expired') query = query.or(`status.eq.expired,and(status.in.(sent,viewed),published_due.lt.${today})`);
    else if (filter) {
      query = query.eq('status', filter);
      if (['sent', 'viewed'].includes(filter)) query = query.gte('published_due', today);
    }
    const {data, count, error} = await query;
    if (serial !== queryNumber || !list.isConnected) return;
    if (error) {
      list.innerHTML = `<p>${safe(error.message)}</p>${quoteButton('Reintentar', 'list-retry')}`;
      return;
    }
    const archiveLabel = showArchived ? 'Restaurar' : 'Archivar';
    const archiveAction = showArchived ? 'restore' : 'archive';
    const countLabel = showArchived ? (count === 1 ? 'cotización archivada' : 'cotizaciones archivadas') :
      (count === 1 ? 'cotización' : 'cotizaciones');
    list.innerHTML = `<p class="quote-list-count" role="status">${count} ${countLabel}</p>` +
      (data.length ? `<div class="admin-table-wrap" aria-label="Listado de cotizaciones"><table class="admin-table"><thead><tr><th>Número</th><th>Cliente y trabajo</th><th>Estado</th><th>Actualizada</th><th>Acciones</th></tr></thead><tbody>
        ${data.map(row => {
          const code = quoteCode(row.number);
          const actions = adminActions({id:`quote-actions-${row.id}`, name:`Más acciones para ${code}`, items:
            quoteButton('Duplicar', 'duplicate', {key:row.id}) + quoteButton(archiveLabel, archiveAction, {key:row.id})});
          return `<tr><th scope="row">${code}</th><td><strong>${safe(row.client_name || 'Cliente pendiente')}</strong><small>${safe(row.description?.slice(0, 180) || '')}</small></td><td><span class="quote-state">${quoteStatuses[displayStatus(row)]}</span></td><td>${eventDate.format(new Date(row.updated_at))}</td><td><div class="quote-actions">${quoteButton('Abrir', 'open', {key:row.id,attributes:`aria-label="Abrir ${code}"`})}${actions}</div></td></tr>`;
        }).join('')}</tbody></table></div>` : '<p>No hay cotizaciones para mostrar.</p>') +
      `<div class="quote-actions">${page ? quoteButton('Página anterior','prev-page') : ''}${(page + 1) * PAGE_SIZE < count ? quoteButton('Página siguiente','next-page') : ''}</div>`;
    if (list.querySelector('table')) prepareAdminTable(list.querySelector('table'));
  }

  function showList(focus = false) {
    record = draft = active = null;
    content.innerHTML = `<div class="admin-page-heading"><div><h1 tabindex="-1">${showArchived ? 'Cotizaciones archivadas' : 'Cotizaciones'}</h1>${showArchived ? '' : '<p>Crea propuestas directas, consulta su historial y comparte el enlace con tus clientes.</p>'}</div>
      <div class="admin-page-heading-actions">${quoteButton(showArchived ? 'Volver al listado' : 'Archivadas','toggle-archive')}${quoteButton('Cargar ejemplo DTF','example')}${quoteButton('Nueva cotización','new',{primary:true})}</div></div>
      <section class="admin-panel quote-list">${adminSearch({label:'Buscar cotización',placeholder:'Número, cliente o trabajo',input:`data-quote-search value="${safe(search)}"`})}
      <label>Estado<select class="ds-field" data-quote-filter>${quoteOptions([['','Todos los estados'], ...Object.entries(quoteStatuses)], filter)}</select></label>
      <div data-quote-list></div></section>`;
    if (focus) content.querySelector('h1').focus();
    loadList();
  }

  async function loadRecord(id) {
    return take(supabase.from('direct_quotes').select('id,number,version,working,status,published_due,updated_at,order_id,archived_at').eq('id', id).single());
  }
  async function loadActive(id) {
    return take(supabase.from('direct_quote_revisions').select('id,due_date,token').eq('quote_id', id).is('revoked_at', null).maybeSingle());
  }

  function openEditor(row, revision, data, selectedStep = 0) {
    record = row;
    draft = data;
    active = revision;
    step = selectedStep;
    layout = 0;
    original = JSON.stringify(draft);
    disclosures.clear();
    content.innerHTML = `<div class="admin-page-heading quote-editor-heading"><div><div class="quote-actions">${quoteButton('Volver a cotizaciones','back')}</div><h1 tabindex="-1" data-quote-title></h1>
      <p><span class="quote-state" data-quote-state></span> <span data-quote-dirty></span></p></div><div class="admin-page-heading-actions" data-quote-header-actions></div></div>
      <nav class="quote-steps" aria-label="Secciones de la cotización">${quoteSteps.map((name, index) => quoteButton(name,'step',{key:index,attributes:`aria-controls="quote-editor-panel"`})).join('')}</nav>
      <div class="quote-editor"><div class="admin-panel quote-section" id="quote-editor-panel" data-quote-editor></div>
      <aside class="admin-panel quote-summary"><h2>Resumen financiero</h2><div data-quote-summary></div></aside></div>`;
    header();
    renderPanel();
    content.querySelector('h1').focus();
  }

  function header() {
    const status = displayStatus(record);
    selected('[data-quote-title]').textContent = record.number ? `Cotización ${quoteCode(record.number)}` : 'Nueva cotización';
    selected('[data-quote-state]').textContent = [quoteStatuses[status], record.archived_at && 'Archivada'].filter(Boolean).join(' · ');
    selected('[data-quote-header-actions]').innerHTML = (record.number ?
      (record.order_id ? quoteButton(`Ver pedido #${record.order_id}`,'open-order',{key:record.order_id}) : '') +
      quoteButton('Estado e historial','history') + quoteButton('Duplicar','duplicate',{key:record.id}) + quoteButton('Eliminar','delete') : '') +
      quoteButton(record.number && status !== 'draft' ? 'Guardar cambios' : 'Guardar borrador','save',{primary:true});
    updateDirty();
  }

  function updateDirty() {
    const marker = selected('[data-quote-dirty]');
    if (marker) marker.textContent = trackDirty() ? 'Cambios sin guardar' : '';
  }

  function renderPanel(focusPath = '') {
    const panels = [
      () => quoteClientPanel(draft, products), () => quoteMaterialsPanel(draft, presets),
      () => quoteCostsPanel(draft), () => quoteCommercialPanel(draft, active, record)
    ];
    const editor = selected('[data-quote-editor]');
    for (const detail of editor.querySelectorAll('[data-quote-details]')) {
      disclosures.set(detail.dataset.quoteDetails, detail.open);
    }
    editor.innerHTML = panels[step]() + `<div class="quote-step-actions">${step ?
      quoteButton('Paso anterior','step',{key:step - 1}) : ''}${nextStepLabels[step] ?
      quoteButton(nextStepLabels[step],'step',{key:step + 1,primary:true}) : ''}</div>`;
    for (const detail of editor.querySelectorAll('[data-quote-details]')) {
      detail.open = disclosures.get(detail.dataset.quoteDetails) ?? detail.open;
    }
    scope.querySelectorAll('.quote-steps button').forEach((button, index) => {
      if (index === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    refreshTotals();
    const target = focusPath && editor.querySelector(focusPath);
    if (target) {
      const detail = target.closest('details');
      if (detail && target.tagName !== 'SUMMARY') detail.open = true;
      target.focus();
    }
  }

  function refreshTotals() {
    const totals = quoteFinancials(draft);
    const calc = draft.calculator;
    let projection;
    const planHost = selected('[data-quote-plan]');
    if (planHost) {
      const plan = planQuoteDtf(calc.sheet, calc.designs);
      lastPlan = plan;
      layout = Math.min(layout, Math.max(0, plan.layouts.length - 1));
      planHost.innerHTML = quotePlanMarkup(plan, calc, layout);
      selected('[data-quote-action="batch-save"]').disabled = !plan.sheets || Boolean(plan.error);
      for (const [index,batch] of draft.dtfBatches.entries()) {
        selected(`[data-quote-batch-cost="${index}"]`).textContent = quoteMoney(quoteDtfTotals([batch]).cost);
      }
      if (plan.sheets && !plan.error) {
        const prior = calc.index === null ? 0 : quoteDtfTotals([draft.dtfBatches[calc.index]]).cost;
        projection = {...quoteFinancials(draft, {...totals.dtf, cost: totals.dtf.cost - prior + plan.cost}), editing: calc.index !== null};
      }
    }
    const due = selected('[data-quote-due]');
    if (due) due.textContent = quoteDate(quoteDueDate(draft.issueDate, draft.validityDays));
    const additional = selected('[data-quote-extra-hours]');
    if (additional) additional.hidden = !totals.pricedLabor;
    scope.querySelectorAll('[data-quote-action="margin"]').forEach(button =>
      button.setAttribute('aria-pressed', String(Number(button.dataset.key) === Number(draft.pricing.margin))));
    for (const name of scope.querySelectorAll('[data-quote-cost-name]')) {
      const index = name.dataset.quoteCostName;
      const cost = draft.costs[index];
      name.textContent = cost.name || 'Costo personalizado';
      selected(`[data-quote-cost-amount="${index}"]`).textContent = cost.rate === '' ? 'Sin monto' : quoteMoney(quoteCostAmount(cost));
    }
    const summary = selected('[data-quote-summary]');
    summary.innerHTML = quoteSummaryMarkup(totals, projection, summary.querySelector('details')?.open);
    updateDirty();
  }

  function updateDraft(path, target) {
    const value = target.type === 'checkbox' ? target.checked : target.value;
    if (!updateField(draft, path, value)) return;
    if (notice.textContent) info('');
    refreshTotals();
  }

  async function saveDraft({publish = false, document = null} = {}) {
    const working = structuredClone(draft);
    const {id, version} = record;
    if (!record.number) {
      const saved = await command('create', id, {p_working: working});
      Object.assign(record, saved);
      original = JSON.stringify(working);
      header();
    }
    if (record.number && (publish || original !== JSON.stringify(working))) {
      const saved = await command(publish ? 'publish' : 'save', id, {
        p_version: record.version ?? version, p_working: working, p_document: document
      });
      Object.assign(record, saved);
      original = JSON.stringify(working);
    }
    if (publish) {
      active = await loadActive(id);
      record.published_due = active?.due_date;
      renderPanel();
    }
    header();
    return record;
  }

  function buildDocument(forPublishing = false) {
    const totals = quoteFinancials(draft);
    if (forPublishing) {
      const missingClientField = !draft.client.name.trim() ? 'client.name' : !draft.description.trim() ? 'description' : '';
      if (missingClientField) {
        step = 0;
        renderPanel(`[data-quote-field="${missingClientField}"]`);
        throw new Error('Completa el nombre del cliente y la descripción del trabajo.');
      }
      if (draft.calculator.index !== null || draft.calculator.designs.length) {
        step = 1;
        renderPanel('h2');
        throw new Error('Añade el cálculo DTF en curso o limpia la calculadora antes de publicar.');
      }
      const error = validateCommercialQuote(draft, totals);
      if (error) throw new Error(error);
    }
    return commercialQuote(draft, record.number, totals);
  }

  async function sharedDocument(revision = active) {
    const {document} = await take(supabase.from('direct_quote_revisions').select('document').eq('id', revision.id).single());
    return document;
  }

  function showPreview(document, title, url = '') {
    preview = {document, url};
    showDialog(title, `<div class="quote-preview-actions">${[
      ['Descargar PDF','pdf'], ['Descargar HTML','html'], ['Copiar código HTML para correo','email-html'],
      ['Copiar como texto','copy-text'], ['Imprimir','print']
    ].map(([label, action]) => quoteButton(label, action)).join('')}</div><p class="quote-dialog-status" role="status"></p><div class="quote-paper">${quoteDocumentMarkup(document)}</div>`, 'quote-preview');
  }

  async function showHistory() {
    const [events, revisions, latest] = await Promise.all([
      take(supabase.from('direct_quote_events').select('id,event,note,created_at').eq('quote_id',record.id).order('id',{ascending:false})),
      take(supabase.from('direct_quote_revisions').select('id,due_date,created_at,revoked_at').eq('quote_id',record.id).order('created_at',{ascending:false})),
      loadRecord(record.id)
    ]);
    record.status = latest.status;
    record.published_due = latest.published_due;
    record.order_id = latest.order_id;
    record.archived_at = latest.archived_at;
    revisionToAccept = revisions.find(revision => !revision.revoked_at)?.id;
    header();
    const next = record.order_id ? [] : (nextStatuses[displayStatus(record)] || [])
      .filter(status => status !== 'accepted' || revisionToAccept);
    const recoverOrder = record.status === 'accepted' && !record.order_id && revisions.length;
    showDialog('Estado e historial', `<div class="quote-dialog-content"><p>Estado actual <strong>${quoteStatuses[displayStatus(record)]}</strong></p>
      ${record.order_id ? `<div class="quote-actions">${quoteButton(`Abrir pedido #${record.order_id}`,'open-order',{key:record.order_id,primary:true})}</div>` : ''}
      ${next.includes('accepted') ? '<p>Al aceptar, se creará un pedido con la versión compartida.</p>' : ''}
      ${recoverOrder ? `<div class="quote-actions">${quoteButton('Crear pedido', 'status', {key:'accepted',primary:true})}</div>` : ''}
      ${next.length ? `<div class="quote-actions">${next.map(status => quoteButton(`Marcar como ${quoteStatuses[status].toLowerCase()}`, 'status', {key:status})).join('')}</div>` : ''}
      <h3>Versiones compartidas</h3>
      ${revisions.length ? `<ul class="quote-events">${revisions.map(revision => `<li><span>${eventDate.format(new Date(revision.created_at))} · ${revision.revoked_at ? 'Revocada' : revision.due_date < dateInChile() ? 'Vencida' : 'Activa'}</span>${quoteButton('Ver versión','history-preview',{key:revision.id})}</li>`).join('')}</ul>` : '<p>Todavía no hay versiones compartidas.</p>'}
      <h3>Actividad</h3><ol class="quote-events">${events.map(event => `<li><div><strong>${quoteEvents[event.event] || safe(event.event)}</strong>${event.note ? `<p>${safe(event.event === 'status' ? quoteStatuses[event.note] : event.note)}</p>` : ''}</div><time datetime="${event.created_at}">${eventDate.format(new Date(event.created_at))}</time></li>`).join('')}</ol><p class="quote-dialog-status" role="status"></p></div>`);
  }

  function showEmail(document) {
    const url = quotePublicUrl(active.token);
    emailRequest = {revision:active.id, document, url, id:newQuoteId()};
    const recipient = document.client.email;
    const recipientNote = recipient ? `Para <strong>${safe(recipient)}</strong>.` : 'Elige el destinatario en tu aplicación de correo.';
    showDialog('Preparar correo', `<div class="quote-dialog-content"><p>${recipientNote} El enlace público se agregará al final del mensaje.</p>
      <label>Asunto<input class="ds-field" data-email-subject maxlength="180" value="Cotización ${safe(document.code)} · Droska"></label>
      <label>Mensaje<textarea class="ds-field" data-email-body rows="6" maxlength="4000">Hola, ${safe(document.client.name)}.\n\nTe envío la cotización de ${safe(document.description.slice(0, 400))}.\n\nTotal ${quoteMoney(document.total)} · Vigente hasta el ${quoteDate(document.dueDate)}.</textarea></label>
      <div class="quote-actions">${recipient ? quoteButton('Enviar por correo','send-email',{primary:true}) : ''}${quoteButton('Abrir aplicación de correo','mailto',{primary:!recipient})}</div><p class="quote-dialog-status" role="status"></p></div>`);
  }

  function showPresetForm() {
    showDialog('Guardar formato DTF', `<div class="quote-dialog-content"><label>Proveedor y formato<input class="ds-field" data-preset-name maxlength="100" placeholder="Ej. Proveedor · 58 × 25 cm"></label>
      ${quoteButton('Guardar formato','preset-commit',{primary:true})}<p class="quote-dialog-status" role="status"></p></div>`);
  }

  function managePresets() {
    showDialog('Formatos guardados', `<div class="quote-dialog-content"><ul class="quote-events">${presets.map(preset =>
      `<li><strong>${safe(preset.name)}</strong>${quoteButton('Eliminar formato','preset-delete',{key:preset.id})}</li>`).join('')}</ul><p class="quote-dialog-status" role="status"></p></div>`);
  }

  function appliesStorePrice(index) {
    const product = draft.products[index];
    const picker = product.storePicker;
    const variant = products.find(item => String(item.id) === String(picker.variant));
    if (!variant) throw new Error('Selecciona una variante publicada.');
    const prints = Object.keys(picker.prints).filter(key => picker.prints[key]);
    if (prints.includes('both') && prints.some(key => ['left','right'].includes(key))) throw new Error('Selecciona Ambas mangas o cada manga por separado.');
    if (picker.mode === 'personalized' && variant.product_models.code !== 'tote' && !prints.length) throw new Error('Selecciona al menos una ubicación de estampado.');
    const gross = quoteStorePrice(variant, picker.mode, prints, settings);
    if (gross === null) throw new Error('La variante no tiene precio de venta.');
    const currentCost = costForVariant(variant.id);
    Object.assign(product, {
      name: variant.product_models.name, size: variant.size || '', color: variant.color_name || variant.color_hex || '',
      supplied: false, unitCost: product.unitCost === '' && currentCost !== null ? currentCost : product.unitCost,
      locations: picker.mode === 'catalog' ? ['Según diseño de catálogo'] : variant.product_models.code === 'tote' ? ['Frente'] :
        prints.flatMap(key => key === 'both' ? ['Manga izquierda','Manga derecha'] : [quoteStorePlacements[key].label]),
      storePrice: {variantId:variant.id, mode:picker.mode, gross}, commercialPrice: ''
    });
    delete product.storePicker;
    renderPanel(`[data-quote-field="products.${index}.unitCost"]`);
    info(currentCost === null ? 'Precio de tienda aplicado. Ingresa el costo interno unitario de la prenda o receta.' :
      'Precio de tienda aplicado. Revisa el costo de receta antes de sumar procesos que ya estén incluidos.');
  }

  function editBatch(index) {
    draft.calculator = {...structuredClone(draft.dtfBatches[index]), index};
    layout = 0;
    renderPanel('[data-quote-field="calculator.name"]');
  }

  async function doExport(action) {
    const {document, url} = preview;
    if (action === 'pdf') {
      const file = await quotePdfFile(document);
      saveQuoteFile(file, file.name);
    } else if (action === 'html') await downloadQuoteHtml(document);
    else if (action === 'print') printQuote(document);
    else {
      const text = action === 'email-html' ? emailQuoteMarkup(document, logoUrl(), url) : quoteAsText(document, url);
      await navigator.clipboard.writeText(text);
      dialogs.querySelector('.quote-dialog-status').textContent = action === 'email-html' ? 'Código HTML copiado.' : 'Cotización copiada.';
    }
  }

  async function moveQuote(id, archive) {
    await take(supabase.rpc('set_direct_quote_archive', {p_id:id, p_archive:archive}));
    if (selected('[data-quote-list]')?.contains(document.activeElement)) {
      selected('[data-quote-action="toggle-archive"]').focus();
    }
    clearTimeout(searchTimer);
    page = 0;
    await loadList();
    info(archive ? 'Cotización archivada.' : 'Cotización restaurada.');
  }

  const localActions = {
    back: () => {
      if (!confirmLeave()) return;
      if (initialQuoteId) history.replaceState(null, '', '#cotizaciones');
      showList(true);
    },
    'toggle-archive': () => {
      showArchived = !showArchived;
      clearTimeout(searchTimer);
      page = 0;
      showList();
      selected('[data-quote-action="toggle-archive"]').focus();
    },
    'list-retry': loadList,
    'prev-page': () => { page--; loadList(); },
    'next-page': () => { page++; loadList(); },
    step: key => { step = Number(key); renderPanel('h2'); },
    margin: key => {
      draft.pricing.margin = Number(key);
      selected('[data-quote-field="pricing.margin"]').value = key;
      refreshTotals();
    },
    'product-add': () => {
      draft.products.push(newQuoteProduct());
      renderPanel(`[data-quote-field="products.${draft.products.length - 1}.name"]`);
    },
    'product-remove': key => { draft.products.splice(key, 1); renderPanel('[data-quote-action="product-add"]'); },
    'store-picker': key => {
      const product = draft.products[key];
      if (product.storePicker) delete product.storePicker;
      else product.storePicker = {variant:'', mode:'catalog', prints:{front:true}};
      renderPanel(product.storePicker ? `[data-quote-field="products.${key}.storePicker.variant"]` : `[data-quote-action="store-picker"][data-key="${key}"]`);
    },
    'store-clear': key => {
      draft.products[key].storePrice = null;
      draft.products[key].commercialPrice = '';
      renderPanel(`[data-quote-field="products.${key}.name"]`);
      info('Producto en modalidad especial. Puedes editar sus datos y precios.');
    },
    'store-apply': key => appliesStorePrice(Number(key)),
    'design-add': () => {
      draft.calculator.designs.push(newQuoteDesign());
      renderPanel(`[data-quote-field="calculator.designs.${draft.calculator.designs.length - 1}.name"]`);
    },
    'design-remove': key => { draft.calculator.designs.splice(key,1); renderPanel('[data-quote-action="design-add"]'); },
    'batch-edit': key => {
      if ((draft.calculator.designs.length || draft.calculator.index !== null) &&
          !window.confirm('¿Quieres reemplazar el cálculo abierto en la calculadora?')) return;
      editBatch(Number(key));
    },
    'batch-remove': key => {
      draft.dtfBatches.splice(key, 1);
      if (draft.calculator.index === Number(key)) draft.calculator = newQuoteCalculator();
      else if (draft.calculator.index > Number(key)) draft.calculator.index--;
      renderPanel('[data-quote-field="calculator.name"]');
    },
    'batch-save': () => {
      if (!lastPlan?.sheets || lastPlan.error) return;
      const {index, name, sheet, designs} = draft.calculator;
      const entry = {name:name.trim() || designs[0]?.name.trim() || `Cálculo DTF ${(index ?? draft.dtfBatches.length) + 1}`, sheet, designs};
      if (index === null) draft.dtfBatches.push(entry);
      else draft.dtfBatches[index] = entry;
      draft.calculator = newQuoteCalculator();
      layout = 0;
      renderPanel('[data-quote-field="calculator.name"]');
      info(index === null ? 'Cálculo añadido a la cotización. Puedes empezar otro.' : 'Cálculo actualizado.');
    },
    'batch-reset': () => { draft.calculator = newQuoteCalculator(); layout = 0; renderPanel('[data-quote-field="calculator.name"]'); },
    'cost-add': () => {
      const choice = selected('[data-quote-cost-picker]').value;
      if (!choice) return;
      const custom = choice === 'custom';
      const index = addQuoteCost(draft.costs, custom ? '' : choice);
      renderPanel(`[data-quote-field="costs.${index}.${custom ? 'name' : 'rate'}"]`);
    },
    'cost-remove': key => {
      draft.costs.splice(key, 1);
      renderPanel('[data-quote-cost-picker]');
    },
    'image-remove': key => { draft.images.splice(key,1); renderPanel('[data-quote-image]'); },
    'preset-save': showPresetForm,
    'preset-manage': managePresets,
    preview: () => showPreview(buildDocument(), 'Vista previa del borrador'),
    'link-copy': async () => { await navigator.clipboard.writeText(usableLink()); info('Enlace público copiado.'); },
    whatsapp: async () => {
      const url = usableLink();
      const tab = window.open('', '_blank');
      if (!tab) throw new Error('Permite abrir una pestaña para continuar a WhatsApp.');
      tab.opener = null;
      try {
        const document = await sharedDocument();
        tab.location.replace(whatsappQuoteLink(document, url));
      } catch (error) {
        tab.close();
        throw error;
      }
    },
    mailto: () => {
      const {document, url} = emailRequest;
      const subject = dialogs.querySelector('[data-email-subject]').value;
      const body = dialogs.querySelector('[data-email-body]').value;
      location.href = `mailto:${encodeURIComponent(document.client.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${body}\n\n${url}`)}`;
    }
  };
  const usableLink = () => {
    if (!active || active.due_date < dateInChile()) throw new Error('El enlace ya venció. Publica una versión con vigencia nueva.');
    return quotePublicUrl(active.token);
  };
  const remoteActions = {
    archive: id => moveQuote(id, true),
    restore: id => moveQuote(id, false),
    new: async () => {
      settings = await settingsRequest;
      openEditor({id:newQuoteId(),status:'draft'}, null, newQuoteDraft(settings));
    },
    example: async () => {
      settings = await settingsRequest;
      const example = quoteExample(settings);
      openEditor({id:newQuoteId(),status:'draft'}, null, example, 1);
      editBatch(0);
      info('Puedes cambiar el alto a 25 cm y el precio a $4.000 para comparar los resultados.');
    },
    open: async id => {
      const [row, revision, store] = await Promise.all([loadRecord(id), loadActive(id), settingsRequest]);
      if (!scope.isConnected) return;
      settings = store;
      openEditor(row, revision, row.working);
    },
    save: async () => {
      await saveDraft();
      info('Cotización guardada.');
      selected('[data-quote-action="save"]')?.focus();
    },
    publish: async () => {
      const document = buildDocument(true);
      await saveDraft({publish:true,document});
      info(`Enlace público activo hasta el ${quoteDate(active.due_date)}.`);
      selected('[data-quote-action="link-copy"]')?.focus();
    },
    duplicate: async id => {
      const source = record?.id === id ? {...record,working:draft} : await loadRecord(id);
      const working = structuredClone(source.working);
      working.issueDate = dateInChile();
      const copy = await command('duplicate', newQuoteId(), {p_working:working,p_value:quoteCode(source.number)});
      settings = await settingsRequest;
      openEditor(copy, null, working);
      info(`Duplicada desde ${quoteCode(source.number)}.`);
    },
    delete: async () => {
      if (!window.confirm(`¿Eliminar ${quoteCode(record.number)}? Su enlace público quedará desactivado.`)) return;
      await command('delete', record.id);
      if (page) page--;
      showList(true);
      info('Cotización eliminada.');
    },
    revoke: async () => {
      if (!window.confirm('¿Revocar el enlace? El cliente dejará de poder abrirlo.')) return;
      await command('revoke', record.id);
      active = null;
      renderPanel('[data-quote-action="publish"]');
      info('Enlace público revocado.');
    },
    history: showHistory,
    status: async key => {
      const result = await command('status', record.id, {
        p_value:key,
        ...(key === 'accepted' && record.status !== 'accepted' ? {p_document:{revisionId:revisionToAccept}} : {})
      });
      await showHistory();
      if (result.order_id) {
        dialogs.querySelector('.quote-dialog-status').textContent = `Pedido #${result.order_id} ingresado.`;
        dialogs.querySelector('[data-quote-action="open-order"]').focus();
      }
    },
    'open-order': async id => { if (confirmLeave()) await openOrder(id); },
    'history-preview': async id => showPreview(await sharedDocument({id}), 'Versión del historial'),
    'shared-preview': async () => showPreview(await sharedDocument(), 'Versión compartida', active.due_date >= dateInChile() ? quotePublicUrl(active.token) : ''),
    email: async () => { usableLink(); showEmail(await sharedDocument()); },
    'send-email': async () => {
      const subject = dialogs.querySelector('[data-email-subject]').value.trim();
      const message = dialogs.querySelector('[data-email-body]').value.trim();
      if (!subject || !message) throw new Error('Completa el asunto y el mensaje.');
      const {data, error} = await supabase.functions.invoke('send-direct-quote-email', {body:{
        revisionId:emailRequest.revision, subject, message, requestId:emailRequest.id
      }});
      if (error || !data?.sent) {
        const payload = await error?.context?.json?.().catch(() => null);
        throw new Error(payload?.error || 'El correo no salió. Puedes reintentar o abrir tu aplicación de correo.');
      }
      dialogs.querySelector('dialog').close();
      info(data.historyRecorded === false ? 'Correo enviado. No pudimos registrar el evento en el historial.' : 'Correo enviado con el enlace de la cotización.');
    },
    'preset-commit': async () => {
      const name = dialogs.querySelector('[data-preset-name]').value.trim();
      const {width,height,price,gap,margin} = draft.calculator.sheet;
      if (!name || price === '' || ![width,height,price,gap,margin].every(value => Number.isFinite(Number(value))) ||
          !Number.isSafeInteger(Number(price)) || +price < 0 || +gap < 0 || +margin < 0 || Math.min(width,height) <= 2 * margin) {
        throw new Error('Completa un nombre y revisa las medidas, el margen y el precio.');
      }
      await take(supabase.from('direct_quote_dtf_presets').upsert({name,width,height,price,gap,margin},{onConflict:'name'}));
      presets = await fetchPresets();
      dialogs.querySelector('dialog').close();
      renderPanel();
      info('Formato de plancha guardado.');
    },
    'preset-delete': async key => {
      if (!window.confirm('¿Eliminar el formato DTF guardado?')) return;
      await take(supabase.from('direct_quote_dtf_presets').delete().eq('id', key));
      presets = await fetchPresets();
      dialogs.querySelector('dialog').close();
      renderPanel();
      info('Formato eliminado.');
    }
  };

  scope.addEventListener('click', async event => {
    const close = event.target.closest('[data-quote-close]');
    if (close) { close.closest('dialog').close(); return; }
    const button = event.target.closest('[data-quote-action]');
    if (!button || busy) return;
    const action = button.dataset.quoteAction;
    const handler = localActions[action] || remoteActions[action] || (() => doExport(action));
    const status = button.closest('dialog')?.querySelector('.quote-dialog-status');
    if (status) status.textContent = '';
    else info('');
    busy = true;
    if (remoteActions[action] || !localActions[action]) button.disabled = true;
    try {
      await handler(button.dataset.key);
    } catch (error) {
      if (status?.isConnected) status.textContent = error.message;
      else info(error.message || 'No pudimos completar la acción. Intenta nuevamente.', true);
    } finally {
      busy = false;
      if (button.isConnected && action !== 'batch-save') button.disabled = false;
    }
  });

  scope.addEventListener('input', event => {
    const target = event.target;
    if (target.matches('[data-quote-search]')) {
      search = target.value;
      page = 0;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(loadList, 240);
      return;
    }
    const path = target.dataset.quoteField;
    if (draft && path && target.type !== 'checkbox' && !target.matches('select') && !path.endsWith('.locationCount')) {
      updateDraft(path, target);
    }
  });

  scope.addEventListener('change', async event => {
    const target = event.target;
    if (target.matches('[data-quote-filter]')) {
      filter = target.value;
      page = 0;
      clearTimeout(searchTimer);
      loadList();
      return;
    }
    if (!draft) return;
    if (target.matches('[data-quote-cost-picker]')) {
      selected('[data-quote-action="cost-add"]').disabled = !target.value;
      return;
    }
    if (target.matches('[data-quote-preset]')) {
      const preset = presets.find(item => item.id === target.value);
      if (preset) {
        draft.calculator.sheet = Object.fromEntries(['width','height','price','gap','margin'].map(key => [key, preset[key]]));
        renderPanel('[data-quote-field="calculator.sheet.width"]');
      }
      return;
    }
    if (target.matches('[data-quote-layout]')) {
      layout = Number(target.value);
      refreshTotals();
      selected('[data-quote-layout]')?.focus();
      return;
    }
    if (target.matches('[data-quote-image]')) {
      const file = target.files[0];
      if (!file || busy) return;
      busy = true;
      target.disabled = true;
      try {
        const src = await optimizeReference(file);
        draft.images.push({src,caption:''});
        renderPanel(`[data-quote-field="images.${draft.images.length - 1}.caption"]`);
      } catch (error) {
        info(error.message || 'No pudimos abrir la imagen.', true);
      } finally {
        target.value = '';
        target.disabled = false;
        busy = false;
      }
      return;
    }
    const path = target.dataset.quoteField;
    if (!path) return;
    if (path.endsWith('.locationCount')) {
      const product = draft.products[Number(path.split('.')[1])];
      const total = Math.min(24, Math.max(0, Math.round(Number(target.value))));
      product.locations = Array.from({length:total}, (_, i) => product.locations[i] ?? '');
    } else updateDraft(path, target);
    if (/\.(locationCount|supplied|visible|mode)$/.test(path) || path === 'pricing.discountMode' || path.endsWith('storePicker.variant')) {
      renderPanel(`[data-quote-field="${path}"]`);
    }
  });
  // Register on the sidebar element belonging to this render. The listener
  // disappears with that shell when another admin destination opens.
  root.querySelector('#admin-sidebar-nav')?.addEventListener('click', event => {
    const destination = event.target.closest('a[href^="#"]')?.getAttribute('href');
    if (destination && destination !== location.hash && !confirmLeave()) event.preventDefault();
  }, true);

  showList();
  if (initialQuoteId) {
    busy = true;
    remoteActions.open(initialQuoteId).catch(error => info(error.message || 'No pudimos abrir la cotización.', true))
      .finally(() => { busy = false; });
  }
  fetchPresets().then(items => { presets = items; }).catch(error => {
    if (scope.isConnected) info(`No pudimos cargar los formatos DTF. ${error.message}`, true);
  });
}
