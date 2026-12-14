import {GIFT_CODE} from '../supabase/functions/_shared/gift-card.js';

const paths = {
 orders:'<path d="M4 7h16v13H4zM4 7l3-4h10l3 4M9 11h6"/>',
 coupons:'<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Zm11-2v2m0 3v2m0 3v2"/>',
 data:'<circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
 logout:'<path d="M10 5H5v14h5m4-11 4 4-4 4m-5-4h9"/>',
 chevron:'<path d="m9 18 6-6-6-6"/>',
 search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
 refresh:'<path d="M20 7v5h-5M4 17v-5h5m-4-2a7 7 0 0 1 12-4l3 6m-16 0 3 6a7 7 0 0 0 12-4"/>',
 help:'<path d="M21 11.5a7.5 7.5 0 0 1-8 7.5 9.5 9.5 0 0 1-3-.5L5 21l1.5-4a7.1 7.1 0 0 1-2.5-5.5 8.5 8.5 0 0 1 17 0Z"/><path d="M8 12h8"/>',
 gift:'<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13m0-13C4 7 7 1 10 4l2 3Zm0 0c8 0 5-6 2-3l-2 3Z"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 5V4H4v12h1"/>',
 cart:'<path d="M4 7h16l-1 13H5L4 7Zm4 0a4 4 0 0 1 8 0"/>',
};

export const accountIcon = name => `<svg class="account-icon-art" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name]}</svg>`;

export const accountSections = {
 orders:{label:'Mis pedidos',description:'Sigue la preparación, revisa tus pagos y encuentra ayuda para cada pedido.'},
 coupons:{label:'Cupones y gift cards',description:'Consulta un código recibido o recupera las gift cards que compraste.'},
 data:{label:'Mis datos',description:'Actualiza tu contacto y tu dirección para próximas compras.'},
};

export function accountDashboardShell(account, escape) {
 return `<div class="account-workspace">
  <aside class="account-sidebar">
   <div class="account-sidebar-head">
   <div class="account-identity">
    <span aria-hidden="true">${escape([...account.name][0]?.toLocaleUpperCase('es-CL'))}</span>
    <div><strong>${escape(account.name)}</strong><small>${escape(account.email)}</small></div>
   </div>
   <nav class="account-sections" aria-label="Secciones de mi cuenta">
    ${Object.entries(accountSections).map(([id,section])=>`<button type="button" data-account-section="${id}">${accountIcon(id)}<span>${section.label}</span>${accountIcon('chevron')}</button>`).join('')}
   </nav>
   </div>
   <button type="button" class="account-logout" id="logout-account">${accountIcon('logout')}<span>Cerrar sesión</span></button>
  </aside>
  <section class="account-workspace-main" aria-labelledby="account-section-heading"></section>
 </div>`;
}

export function accountSectionMarkup(section) {
 const {label,description}=accountSections[section];
 return `<div class="account-section-head">
  <span class="account-heading-icon">${accountIcon(section)}</span>
  <div><h3 id="account-section-heading">${label}</h3><p>${description}</p></div>
 </div><p class="account-announcement" role="status"></p><div class="account-panel" id="account-panel"></div>`;
}

const orderInHistory = order => Boolean(order.archived_at) || ['delivered','cancelled'].includes(order.status);
const normalize = text => String(text??'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();

export function filterAccountOrders(orders,filter,term='') {
 const query=normalize(term).replace(/^#/,'');
 return orders.filter(order=>{
  if(filter==='current'&&orderInHistory(order)||filter==='history'&&!orderInHistory(order))return false;
  return !query||String(order.id).includes(query)||(order.order_items||[]).some(item=>normalize(item.name_snapshot).includes(query));
 });
}

export function accountEmpty(icon,title,description,action='') {
 return `<section class="account-empty"><span class="account-empty-icon">${accountIcon(icon)}</span>
  <strong>${title}</strong><p>${description}</p>${action}
 </section>`;
}

export function accountGiftMarkup(gift,money,escape) {
 const available=gift.status==='available'&&GIFT_CODE.test(gift.code);
 const statusLabel=available?'Disponible':gift.status==='used'?'Canjeada':'No disponible';
 return `<article class="account-gift-card">
  <span class="account-heading-icon">${accountIcon('gift')}</span>
  <div class="account-gift-info">
   <strong>${escape(gift.name||'Gift card Droska')}</strong>
   <span>${money(gift.value)}${gift.shippingCredit>0?` · Despacho prepagado ${money(gift.shippingCredit)}`:''}</span>
   ${available?`<code>${escape(gift.code)}</code>`:''}
  </div>
  <span class="account-gift-state is-${available?'available':'inactive'}">${statusLabel}</span>
  ${available?`<div class="account-actions">
   <button type="button" class="account-action" data-copy-gift="${escape(gift.code)}">${accountIcon('copy')}Copiar código</button>
   <button type="button" class="account-action" data-use-gift="${escape(gift.code)}">${accountIcon('cart')}Usar en el carro</button>
  </div>`:''}
 </article>`;
}
