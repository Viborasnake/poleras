import {adminFilters,adminSearch,updateAdminFilterCount} from './admin-ui.js';
function priceOverviewMarkup({total,review,published,missingBase}){
 return `<div class="price-overview" role="group" aria-label="Filtrar productos por estado">${[
  ['all','Todos los productos',total,'con receta configurada'],
  ['review','Por revisar',review,'precios que necesitan atención'],
  ['published','Publicados',published,'precios confirmados'],
  ['missing-base','Sin base personalizada',missingBase,'prendas con precio de respaldo'],
 ].map(([value,label,count,detail])=>`<button type="button" data-price-filter="${value}" aria-pressed="${value==='all'}" aria-controls="price-products"><span>${label}</span><strong>${count}</strong><small>${detail}</small><i aria-hidden="true">↗</i></button>`).join('')}</div>`;
}

export function priceGuideMarkup(){
 return `<details class="price-help"><summary>Cómo leer estos precios <span aria-hidden="true">+</span></summary><div><p><strong>Mínimo con IVA</strong>Cubre el costo de la receta y el impuesto, sin margen.</p><p><strong>Catálogo</strong>Precio final para comprar diseños listos.</p><p><strong>Base personalizada</strong>Base opcional para pedidos personalizados. Se usa el precio de catálogo si la base está vacía o es menor. La revisión y los estampados aplicables se suman aparte.</p><p><strong>IVA incluido</strong>La columna IVA desglosa el impuesto del catálogo o, si no está publicado, del sugerido. No se cobra otra vez.</p></div></details>`;
}

const printFields=[['front_large_clp','Frente','Grande centrado arriba'],['front_pocket_clp','Bolsillo','Izquierdo o derecho'],['back_large_clp','Espalda','Grande centrado'],['arm_clp','Brazo','Valor por brazo']];
export function priceServicesMarkup(){
 return `<details class="price-services"><summary><span class="price-services-icon" aria-hidden="true">+</span><span><strong>Servicios y estampados</strong><small>Configura tarifas de estampados y servicios.</small></span><span class="price-services-toggle"><span class="price-services-closed">Editar valores</span><span class="price-services-open">Cerrar ajustes</span><i aria-hidden="true">⌄</i></span></summary><div class="price-services-content"><p class="price-services-note">Valores en pesos chilenos, con IVA incluido. Usa $0 para ofrecer un servicio sin costo.</p><div class="price-services-grid"><section class="price-service-card" aria-labelledby="review-price-title"><header><span class="admin-eyebrow">SERVICIO ADICIONAL</span><h2 id="review-price-title">Revisión técnica</h2><p>Se cobra por producto solo si el archivo necesita corrección antes de imprimir.</p></header><form id="admin-review-price-form" aria-busy="true"><label for="admin-review-price">Valor por producto</label><div class="admin-currency-field"><span aria-hidden="true">$</span><input id="admin-review-price" name="quality_review_fee_clp" type="number" min="0" max="1000000" step="1" inputmode="numeric" required disabled></div><footer><p class="admin-form-status" role="status" aria-live="polite">Cargando valor…</p><button class="admin-primary" type="submit" disabled>Guardar revisión</button></footer></form></section><section class="price-service-card" aria-labelledby="print-prices-title"><header><span class="admin-eyebrow">ESTAMPADOS</span><h2 id="print-prices-title">Precios por ubicación</h2><p>El catálogo incluye una aplicación. Las adicionales y los estampados de diseño propio usan estas tarifas por ubicación. Cada brazo se cobra por separado.</p></header><label for="admin-print-price-product">Producto</label><select id="admin-print-price-product"><option value="poleras">Poleras</option></select><p data-unconfigured-print-product role="status" hidden></p><form id="admin-print-prices-form" aria-busy="true"><div class="price-print-fields">${printFields.map(([key,label,detail])=>`<label for="price-${key}"><strong>${label}</strong><small id="price-${key}-help">${detail}</small><span class="admin-currency-field"><span aria-hidden="true">$</span><input id="price-${key}" aria-describedby="price-${key}-help" name="${key}" type="number" min="0" max="1000000" step="1" inputmode="numeric" required disabled></span></label>`).join('')}</div><footer><p class="admin-form-status" role="status" aria-live="polite">Cargando valores…</p><button class="admin-primary" type="submit" disabled>Guardar estampados</button></footer></form></section></div></div></details>`;
}

export function wirePrintPriceProduct(root,products){
 const select=root.querySelector('#admin-print-price-product');
 const form=root.querySelector('#admin-print-prices-form');
 const status=root.querySelector('[data-unconfigured-print-product]');
 select.replaceChildren(...products.map(product=>new Option(product.name,product.slug)));
 if(products.some(product=>product.slug==='poleras'))select.value='poleras';
 function sync(){
  form.hidden=select.value!=='poleras';
  status.hidden=!form.hidden;
  status.textContent=form.hidden?'Este producto aún no tiene tarifas por ubicación de estampado.':'';
 }
 select.onchange=sync;
 sync();
}

export function priceTableToolsMarkup(counts){
 const {total}=counts;
 return `<div class="admin-panel-head price-table-heading"><div><h2 id="price-products-title">Precios de productos</h2><p>Define cuánto cobrar en cada tipo de pedido.</p><span class="price-tax-label">IVA incluido · CLP</span></div></div><div class="admin-list-toolbar price-table-tools">${adminSearch({label:'Buscar producto',placeholder:'Nombre, categoría o precio',input:'data-price-search',output:`<output data-price-results aria-live="polite">${total} productos</output>`})}${adminFilters('price-filter-options',`${priceOverviewMarkup(counts)}<button type="button" data-price-reset hidden>Limpiar filtros</button>`)}</div>`;
}

export function matchesPriceFilter(row,query,filter='all'){
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es-CL');
 return (!query.trim()||normalize(row.searchable).includes(normalize(query).trim()))&&
  (filter==='all'||(filter==='missing-base'?row.missingBase:row.state===filter));
}

export function wirePriceFilters(root,prepared,children){
 const search=root.querySelector('[data-price-search]'),empty=root.querySelector('[data-price-search-empty]'),tbody=root.querySelector('.price-publication-table tbody'),output=root.querySelector('[data-price-results]'),reset=root.querySelector('[data-price-reset]');
 let selected='all';
 const filter=()=>{
  if(!tbody)return;
  const visibleIds=new Set();
  tbody.querySelectorAll('[data-price-row]').forEach(row=>{
   const matches=matchesPriceFilter({searchable:row.dataset.priceSearchable,state:row.dataset.priceState,missingBase:row.dataset.priceMissingBase==='true'},search?.value||'',selected);
   row.hidden=!matches;if(matches)visibleIds.add(row.dataset.priceRow);
  });
  const categoryVisible=id=>prepared.some(entry=>String(entry.product.category_id)===String(id)&&visibleIds.has(String(entry.product.id)));
  tbody.querySelectorAll('[data-price-subcategory]').forEach(row=>{row.hidden=!categoryVisible(row.dataset.priceSubcategory)});
  tbody.querySelectorAll('[data-price-theme]').forEach(row=>{row.hidden=!children.some(child=>String(child.parent_category_id)===row.dataset.priceTheme&&categoryVisible(child.id))});
  if(empty)empty.hidden=visibleIds.size>0;
  if(output)output.textContent=`${visibleIds.size} de ${prepared.length} productos`;
  if(reset)reset.hidden=selected==='all'&&!search?.value;
  updateAdminFilterCount(root,'price-filter-options',Number(selected!=='all'));
  root.querySelectorAll('[data-price-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.priceFilter===selected)));
 };
 root.querySelectorAll('[data-price-filter]').forEach(button=>button.addEventListener('click',()=>{selected=button.dataset.priceFilter;filter()}));
 search?.addEventListener('input',filter);
 reset?.addEventListener('click',()=>{selected='all';search.value='';filter();search.focus()});
 root.querySelector('[data-price-empty-reset]')?.addEventListener('click',()=>reset.click());
 filter();
}

// Keep the saved values separate from the draft; a failed request must not
// turn an unsaved amount into a published one or discard the user's edits.
export function wirePriceSettingForm(form,{keys,read,write,publishedLabel}){
 if(!form)return;
 const button=form.querySelector('[type="submit"]'),status=form.querySelector('.admin-form-status'),inputs=keys.map(key=>form.elements[key]),label=button.textContent;
 let saved=null,busy=false;
 const retry=document.createElement('button');retry.type='button';retry.className='admin-secondary';retry.textContent='Reintentar carga';retry.hidden=true;status.after(retry);
 const values=()=>Object.fromEntries(inputs.map(input=>[input.name,Number(input.value)]));
 const valid=()=>inputs.every(input=>input.value!==''&&input.validity.valid&&Number.isSafeInteger(Number(input.value)));
 const changed=()=>saved&&keys.some(key=>values()[key]!==saved[key]);
 const setBusy=value=>{busy=value;form.setAttribute('aria-busy',String(value));inputs.forEach(input=>{input.disabled=value||!saved});button.disabled=value||!saved||!valid()||!changed()};
 const sync=()=>{
  if(busy||!saved)return;
  button.disabled=!valid()||!changed();
  status.textContent=!valid()?'Ingresa montos enteros entre $0 y $1.000.000.':changed()?'Hay cambios sin guardar.':publishedLabel(saved);
 };
 const load=async()=>{
  if(busy)return;setBusy(true);retry.hidden=true;status.textContent='Cargando valores…';
  try{
   const {data,error}=await read();if(!form.isConnected)return;if(error)throw error;
   if(!data||keys.some(key=>data[key]===null||data[key]===undefined||!Number.isSafeInteger(Number(data[key]))||Number(data[key])<0||Number(data[key])>1000000))throw new Error('No se recibió un precio válido.');
   saved=Object.fromEntries(keys.map(key=>[key,Number(data[key])]));inputs.forEach(input=>{input.value=saved[input.name]});status.textContent=publishedLabel(saved);
  }catch{status.textContent='No pudimos cargar los precios. Vuelve a intentarlo.';retry.hidden=false}
  finally{setBusy(false)}
 };
 form.addEventListener('input',sync);retry.addEventListener('click',load);
 form.onsubmit=async event=>{
  event.preventDefault();if(busy||!saved)return;
  if(!valid()){sync();inputs.find(input=>!input.validity.valid||input.value==='')?.focus();return}
  if(!changed())return;
  const current=values();setBusy(true);button.textContent='Guardando…';status.textContent='Publicando precios…';
  try{
   const {data,error}=await write(current);if(!form.isConnected)return;if(error)throw error;
   if(!data||keys.some(key=>data[key]===null||data[key]===undefined||!Number.isSafeInteger(Number(data[key]))||Number(data[key])<0||Number(data[key])>1000000))throw new Error('No se recibió confirmación del precio.');
   saved=Object.fromEntries(keys.map(key=>[key,Number(data[key])]));inputs.forEach(input=>{input.value=saved[input.name]});status.textContent=publishedLabel(saved);
  }catch{status.textContent='No pudimos guardar. Tus cambios siguen aquí; vuelve a intentarlo.'}
  finally{button.textContent=label;setBusy(false)}
 };
 void load();
}

export function designReviewPriceMarkup(){
 const fields=[['quality_review_fee_clp','Revisión técnica'],...printFields];
 return `<form id="design-review-price-form" aria-hidden="true" hidden><details class="price-services"><summary><span class="price-services-icon" aria-hidden="true">+</span><span><strong>Sobrecargos por diseño</strong><small>Edita los cargos aplicables a un diseño de este producto.</small></span><span class="price-services-toggle" aria-hidden="true">⌄</span></summary><div class="price-services-content"><label class="admin-filter-field"><span>Diseño de catálogo</span><select name="design"></select></label><div class="price-print-fields">${fields.map(([key,label])=>`<label hidden for="design-rate-${key}"><strong>${label}</strong><small id="design-rate-${key}-help"></small><span class="admin-currency-field"><span aria-hidden="true">$</span><input id="design-rate-${key}" aria-describedby="design-rate-${key}-help" name="${key}" type="number" min="0" max="1000000" step="1" inputmode="numeric" disabled></span></label>`).join('')}</div><p class="price-services-note">Para volver a la tarifa general, borra el monto y guarda. Usa $0 para ofrecer el servicio sin costo.</p><div class="dialog-actions"><button class="admin-primary" type="submit" disabled>Guardar sobrecargos</button></div><p class="admin-form-status" role="status" aria-live="polite"></p></div></details></form>`;
}

export function wireDesignReviewPricing(form,{designs,productArtworks,collectionName,asCurrency,readGeneral,write}){
 const panel=form.querySelector('details'),select=form.elements.design;
 const submit=form.querySelector('[type="submit"]'),status=form.querySelector('[role="status"]');
 const fields=[...form.querySelectorAll('input[type="number"]')];
 let byId=new Map(),productSlug='',general=null,busy=false,request=0;
 const current=()=>byId.get(select.value);
 const changes=()=>Object.fromEntries(fields.filter(field=>!field.disabled).flatMap(field=>{
  const saved=current()[field.name]??null;
  const amount=field.value===''?null:field.valueAsNumber;
  const value=saved===null&&amount===general[field.name]?null:amount;
  return value===saved?[]:[[field.name,value]];
 }));
 function sync(){
  submit.disabled=busy||!current()||!general||fields.some(field=>!field.disabled&&!field.validity.valid)||!Object.keys(changes()).length;
 }
 function showRates(){
  const design=current();
  for(const field of fields){
   const visible=Boolean(design)&&(field.name==='quality_review_fee_clp'?design.accepts_customer_image:productSlug==='poleras');
   field.labels[0].hidden=!visible;
   field.disabled=!visible||!general||busy;
   field.value=visible&&general?design[field.name]??general[field.name]:'';
   field.labels[0].querySelector('small').textContent=visible&&general?`General ${asCurrency(general[field.name])}`:'';
  }
  select.disabled=busy;
  sync();
 }
 async function load(){
  const attempt=++request;
  general=null;
  status.textContent='Cargando tarifas generales…';
  showRates();
  try{
   const {data,error}=await readGeneral();
   if(attempt!==request)return;
   if(error||!data||fields.some(field=>!Number.isInteger(data[field.name])))throw new Error('Tarifas no disponibles');
   general=data;
   status.textContent='';
  }catch{
   if(attempt===request)status.textContent='No pudimos cargar las tarifas. Cierra y vuelve a abrir Sobrecargos por diseño.';
  }
  if(attempt===request)showRates();
 }
 panel.ontoggle=()=>{if(panel.open&&!form.hidden&&!general)void load()};
 select.onchange=()=>{status.textContent='';showRates()};
 form.oninput=sync;
 form.onsubmit=async event=>{
  event.preventDefault();
  sync();
  if(submit.disabled)return;
  const design=current(),payload=changes();
  busy=true;
  select.disabled=true;
  fields.forEach(field=>{field.readOnly=true});
  submit.disabled=true;
  status.textContent='Guardando…';
  try{
   const {data,error}=await write(design.id,payload);
   if(error||!data)throw new Error('Guardado sin confirmación');
   Object.assign(design,data);
   status.textContent='Sobrecargos guardados.';
   showRates();
  }catch{
   status.textContent='No pudimos guardar los sobrecargos. Revisa los valores y reintenta.';
  }finally{
   busy=false;
   select.disabled=false;
   for(const field of fields){
    field.disabled=field.labels[0].hidden||!general;
    field.readOnly=false;
   }
   sync();
  }
 };
 return slug=>{
  request++;
  productSlug=slug;
  general=null;
  panel.open=false;
  byId=new Map(designs.filter(design=>slug&&productArtworks(design)[slug]&&(slug==='poleras'||design.accepts_customer_image))
   .sort((a,b)=>a.name.localeCompare(b.name,'es-CL')).map(design=>[String(design.id),design]));
  select.replaceChildren(new Option('Selecciona un diseño',''),...Array.from(byId,([id,design])=>new Option([design.name,collectionName(design.collection_id)].filter(Boolean).join(' · '),id)));
  form.hidden=!byId.size;
  form.setAttribute('aria-hidden',String(form.hidden));
  status.textContent='';
  showRates();
 };
}
