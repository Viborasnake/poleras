import {GIFT_CODE} from '../supabase/functions/_shared/gift-card.js';

const paymentLabels={
 pending:'Pendiente',approved:'Aprobado',rejected:'Rechazado',cancelled:'Cancelado',
 refunded:'Reembolsado',partially_refunded:'Reembolso parcial',charged_back:'Contracargo',in_mediation:'En mediación',
};
const cardLabels={unissued:'Por emitir',unavailable:'No disponible',reserved:'Reservada',redeemed:'Canjeada',available:'Disponible'};
export const isGiftCardCode=code=>GIFT_CODE.test(String(code||''));

export function orderGiftKind(order){
 if(order.price_snapshot?.gift_card_redemption||order.price_snapshot?.gift_purchase_id||
  order.payments?.some(payment=>payment.provider==='gift_card'))return 'Canje de gift card';
 if(order.shipping_address?.gift_recipient||order.price_snapshot?.gift_order)return 'Pedido para regalo';
 return '';
}

export function adminGiftSalesMarkup(){
 return `<section class="admin-panel admin-list-panel admin-gift-sales" id="admin-gift-sales" aria-labelledby="admin-gift-sales-title">
  <header class="admin-gift-sales-head">
   <h2 id="admin-gift-sales-title">Ventas de gift cards</h2>
   <p>Consulta el pago, la entrega del código y el pedido de canje.</p>
  </header>
  <form class="admin-gift-sales-filter">
   <label>Buscar compra<input type="search" name="search" maxlength="254" placeholder="Correo del comprador o código completo"></label>
   <label>Estado de pago<select name="paymentState">
    <option value="">Todos</option>${Object.entries(paymentLabels).map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}
   </select></label>
   <button type="submit" class="admin-secondary">Buscar</button>
  </form>
  <p class="admin-gift-sales-status" role="status"></p>
  <div class="admin-gift-sales-results"></div>
  <button type="button" class="admin-secondary" data-more-gift-sales hidden>Ver más compras</button>
 </section>`;
}

function giftSaleCard(purchase,{safe,money,date}){
 const productTotal=purchase.cards.reduce((sum,card)=>sum+Number(card.value||0),0);
 const shipping=purchase.cards.reduce((sum,card)=>sum+Number(card.shipping||0),0);
 return `<article class="admin-gift-sale">
  <div class="admin-gift-sale-top">
   <div><strong>${safe(purchase.buyerEmail)}</strong><small>${date(purchase.createdAt)} · Compra ${safe(purchase.id.slice(0,8))}</small></div>
   <span class="status-pill ${purchase.status==='approved'?'is-active':'is-hidden'}">${safe(paymentLabels[purchase.status]||purchase.status)}</span>
  </div>
  <dl class="admin-gift-sale-totals">
   <div><dt>Gift cards</dt><dd>${money(productTotal)}</dd></div>
   <div><dt>Despacho prepagado al transportista</dt><dd>${money(shipping)}</dd></div>
   <div><dt>Total de la compra</dt><dd>${money(purchase.total)}</dd></div>
  </dl>
  <p class="admin-gift-sale-email">Comprobante al comprador · ${purchase.buyerEmailSent?'Enviado':purchase.status==='approved'?'Pendiente de envío':'Se libera con el pago aprobado'}</p>
  <ul class="admin-gift-sale-cards">${purchase.cards.map(card=>`<li>
   <div><strong>${safe(card.name||'Gift card Droska')} · ${money(card.value)}</strong>
    <small>${card.codeSuffix?`Código terminado en ${safe(card.codeSuffix)} · `:''}${cardLabels[card.state]}</small>
    <small>${card.method==='auto'?(card.sent?'Correo al destinatario enviado':'Correo al destinatario pendiente'):
      card.method==='manual'?'El comprador entrega la gift card':'El comprador guarda la gift card'}</small>
   </div>
   ${card.orderId?`<button type="button" class="admin-secondary" data-gift-order="${safe(card.orderId)}">Ver pedido #${safe(card.orderId)}</button>`:''}
  </li>`).join('')}</ul>
 </article>`;
}

export function mountAdminGiftSales({root,supabase,safe,money,date,openOrder}){
 const panel=root.querySelector('#admin-gift-sales');
 const form=panel.querySelector('form');
 const results=panel.querySelector('.admin-gift-sales-results');
 const status=panel.querySelector('[role="status"]');
 const more=panel.querySelector('[data-more-gift-sales]');
 let nextOffset=null;
 let request=0;
 let filters={search:'',paymentState:''};

 async function load(append=false){
  const current=++request;
  panel.setAttribute('aria-busy','true');
  more.disabled=true;
  status.textContent='Cargando ventas de gift cards…';
  if(!append)results.replaceChildren();
  try{
   const offset=append?nextOffset:0;
   const {data,error}=await supabase.functions.invoke('gift-cards',{body:{action:'admin-ledger',offset,...filters}});
   if(error||!Array.isArray(data?.purchases)){
    const detail=await error?.context?.json?.().catch(()=>null);
    throw new Error(detail?.error||'No pudimos cargar las ventas de gift cards.');
   }
   if(!panel.isConnected||request!==current)return;
   results.insertAdjacentHTML('beforeend',data.purchases.map(purchase=>giftSaleCard(purchase,{safe,money,date})).join(''));
   nextOffset=data.nextOffset;
   more.hidden=nextOffset==null;
   status.textContent=results.childElementCount?'':'No hay compras para estos filtros.';
  }catch(error){
   if(!panel.isConnected||request!==current)return;
   status.textContent=error.message;
   more.hidden=nextOffset==null;
  }finally{
   if(panel.isConnected&&request===current){panel.removeAttribute('aria-busy');more.disabled=false}
  }
 }

 form.onsubmit=event=>{
  event.preventDefault();
  filters={search:form.elements.search.value.trim(),paymentState:form.elements.paymentState.value};
  nextOffset=null;
  more.hidden=true;
  void load();
 };
 more.onclick=()=>load(true);
 results.addEventListener('click',event=>{
  const button=event.target.closest('[data-gift-order]');
  if(button)void openOrder(button.dataset.giftOrder);
 });
 void load();
}
