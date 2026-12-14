import {catalogPrintLabel,catalogPrintPriceRows,catalogPrintViews} from './catalog-print-presentation.js';
import {catalogPoleraComposition,catalogChargeablePrints,normalizePoleraPrints,POLERA_PRINT_LOCATIONS} from '../supabase/functions/_shared/catalog-polera-prints.js';
import {printPrice} from '../supabase/functions/_shared/print-pricing.js';
import {studioPreviewState} from './studio-preview.js';
import {catalogPrintLayoutFor} from './catalog-print-layout.js';
import {mountHomeSnow} from './home-snow.js';
import {mountStorefrontAnalytics} from './storefront-analytics.js';
import {mountDropHeroSearch} from './drop-hero-search.js';
import {planDropWall} from './drop-wall-layout.js';
import {createFeaturedDesignVideo,catalogDesignVideoUrl} from './featured-design-video.js';
import {catalogFiltersMarkup,catalogProductToggleMarkup} from './catalog-filters.js';
import {catalogProductDesigns,catalogProductOptions,designWithProductMockup,designAppliesToProduct} from './catalog-product-mockups.js';
import {studioGalleryItems} from './studio-gallery.js';
import {mountAccountDataDisclosure} from './account-data-disclosure.js';
import {designForProduct,designProductArtworks,modelProductSlug} from './catalog-product-artworks.js';
import {normalizeVariantRows,allowedVariantRows,resolveExactVariant,normalizeVariantColor,bodyCommerceReady,variantPriceForPurchase} from '../supabase/functions/_shared/variant-selection.js';
import {minimumEligibleVariantPrice} from './variant-pricing.js';
import {createProductSizeCatalog,productSizeLabel,sortProductSizes} from './product-size-labels.js';
import {sizeGuideReferences} from './size-guide-reference.js';
import './design-system.css';
import './style.css';
import './account-dashboard.css';
import './storefront-oauth.css';
import {cleanStorefrontOAuthUrl,storefrontOAuthProviders} from './storefront-oauth.js';
import {accountDashboardShell,accountEmpty,accountGiftMarkup,accountIcon,accountSectionMarkup,accountSections,filterAccountOrders} from './account-dashboard.js';
import './accessibility.css';
import './drop-wall.css';
import './pet-collection.css';
import './dialog-motion.js';
import './gift-card-entry.js';
import {cartGiftCredit,setCartGiftCredit} from './gift-cart-credit.js';
import {supabase,SUPABASE_URL,initialStoreSettings,localSignOutOptions,accountAuthCallback,loadStorefrontOAuthProviders,startStorefrontOAuth,useDropWall} from './storefront-runtime.js';
import { applyStoreSettings, defaultStoreSettings } from './store-settings.js';
import { authErrorMessage } from './auth-messages.js';
import {authWithCaptcha,requestCaptchaToken,signInAnonymouslyWithCaptcha} from './auth-captcha.js';
import {checkoutIdentity} from './checkout-auth.js';
import { PRINT_POLICY, PRINT_EXTRAS_CLP, QUALITY_ADJUSTMENT_CLP as DEFAULT_QUALITY_ADJUSTMENT_CLP, checkResolution, orderTotal } from './print-check.js';
import { quoteShipping } from './shipping.js';
import {GIFT_MESSAGE_LIMIT,chileRegions,localCommunes,samePlace} from '../supabase/functions/_shared/delivery-address.js';
import {GIFT_CODE,GIFT_LIMIT} from '../supabase/functions/_shared/gift-card.js';
import { collections as fallbackCollections, categories as fallbackCategories, catalogDesigns as fallbackCatalogDesigns, filterCatalog, artworkUrl, catalogAssetUrl, designCountLabel, loadCatalog, normalizeSampleColor, compareCatalogPriority, collectionsWithDesigns, storefrontPetCollection } from './catalog.js';
import { catalogCollectionDialogPath, catalogCollectionPath, catalogDesignPath, catalogProductPath } from './catalog-routes.js';
import { shareLink } from './share.js';
import { createIntroTurn } from './intro-turn.js';
import { DETAIL_BLOCK_ORDER, preserveStudioView, replaceStudioControl, studioDetailIncludesPrintPlacement } from './studio-sequence.js';
import { createDisclosureState, reconcileDisclosure, confirmDisclosure, mountDisclosure, focusDisclosure } from './progressive-disclosure.js';
import {mountIdeaFlow,mountPetFlow,mountWhatsAppFlow,mountCheckoutFlow} from './public-form-flows.js';
import { previewKey, needsGeneratedPreview } from './catalog-preview-cache.js';
import {catalogPrintRates,catalogReviewFee,catalogDesignAllowsBasePurchase,catalogDesignForVariantSelection,isCatalogPrintIncluded,isCatalogPhotoPurchase,normalizeCatalogDesignPurchaseMode} from '../supabase/functions/_shared/catalog-personalization.js';
import {stableRequestId} from './request-attempt.js';
import {accountOrderFollowUp,hasPendingMercadoPagoCharge,mercadoPagoFeedback,paymentConfirmationFollowUp,quoteEmailFollowUp,receiptEmailFeedback,unconfirmedRequestFeedback,whatsappFeedback} from './commerce-feedback.js';
import {effectiveQualityReview} from './quality-review.js';
import {cartPriceBreakdown,cartVariantBasePrice} from './cart-pricing.js';
import {accountFromUser,accountNavigationState} from './account-navigation.js';
import {CATALOG_PRINT_MAX_LAYERS,PRINT_MAX_LAYERS,PRINT_PLACEMENT_LABEL,PRINT_SIZE_LABEL,PRINT_SIZE_SCALE,defaultPrintSideConfiguration,normalizePrintConfiguration,normalizePrintSideConfiguration,printConfigurationCount,printConfigurationLabel,printSideConfigurationLabel} from '../supabase/functions/_shared/print-configuration.js';

const shareIcon=`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.5m-7.6 4.9 7.6 4.5"/></svg>`;
const dropArrowIcon=`<svg class="drop-arrow-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg>`;
const dropArrowMarkup=label=>`<span class="drop-arrow" aria-hidden="true">${label?`<span class="drop-arrow-label">${label}</span>`:''}${dropArrowIcon}</span>`;
import {fallbackCatalogProducts} from './product-navigation.js';
import { orderSteps, orderProgressIndex, orderStatusLabel } from './order-status.js';
import { orderPaymentState, paymentStateLabels } from './payment-state.js';
import { orderTypeLabel } from './order-type.js';
import { communes, provinces } from '@clregions/data/array';
import { uploadPrivateDesign, sharePrivateDesign } from './design-storage.js';
import {buildWhatsAppPurchaseMessage,effectivePurchaseMethod,hasCartPurchase,purchaseMethodLabel,purchaseTypeFor,whatsappPurchaseUrl} from './purchase-methods.js';
import { BANK_TRANSFER_POLICY, bankTransferWindowNotice, isBankTransferExpired } from '../supabase/functions/_shared/bank-transfer.js';
import { petFiles, petPhotoError, petStepHtml, bindPetStep } from './pet-personalization.js';
import { CUSTOMER_IMAGE_POLICY, imageFileError, optimizeImage } from './image-optimization.js';
import { productFamilyIcon } from './product-family-icons.js';
const icons={arrow:'↗',spark:'✳',close:'×'};
const CUSTOMER_DETAILS_KEY='droska-customer-details';
const DRAFT_KEY='droska-shirt-draft';
const CATALOG_DRAFT_KEY='droska-catalog-context';
const SAVED_DETAILS_TTL=15*24*60*60*1000;
const DESIGN_DATABASE='droska-designs';
const DESIGN_STORE='uploads';
const CART_DESIGN_STORE='cart-uploads';
// El lienzo inicial no representa un diseño real: solo deja claro dónde
// aparecerá el archivo del cliente. Se mantiene local e independiente de
// `state.images`, para que nunca se trate como un archivo cargado.
const DEFAULT_PLACEHOLDER_IMAGE=`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200"><text x="600" y="600" text-anchor="middle" dominant-baseline="middle" fill="#ffffff" stroke="#171717" stroke-width="26" paint-order="stroke" font-family="Arial, sans-serif" font-size="142" font-weight="700" letter-spacing="-5">Tu diseño</text></svg>')}`;
const USER_ARTWORK_SCALE=1.6;
const USER_ARTWORK_MAX_SCALE=1.7;
const CATALOG_ARTWORK_SCALE=1.7;
function loadSavedData(key){try{const value=JSON.parse(localStorage.getItem(key)||'{}');if(!value||typeof value!=='object'||typeof value.expiresAt!=='number'||value.expiresAt<=Date.now()){localStorage.removeItem(key);return {}}return value}catch{return {}}}
function saveForFifteenDays(key,value){try{localStorage.setItem(key,JSON.stringify({...value,expiresAt:Date.now()+SAVED_DETAILS_TTL}))}catch{}}
function openDesignDatabase(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window))return reject(new Error('Almacenamiento de archivos no disponible'));const request=indexedDB.open(DESIGN_DATABASE,2);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(DESIGN_STORE))request.result.createObjectStore(DESIGN_STORE,{keyPath:'side'});if(!request.result.objectStoreNames.contains(CART_DESIGN_STORE))request.result.createObjectStore(CART_DESIGN_STORE,{keyPath:'id'})};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
async function saveDesignFile(side,file){const database=await openDesignDatabase();await new Promise((resolve,reject)=>{const transaction=database.transaction(DESIGN_STORE,'readwrite');transaction.objectStore(DESIGN_STORE).put({side,file,expiresAt:Date.now()+SAVED_DETAILS_TTL});transaction.oncomplete=resolve;transaction.onerror=()=>reject(transaction.error)});database.close()}
async function removeSavedDesignFile(side){const database=await openDesignDatabase();await new Promise((resolve,reject)=>{const transaction=database.transaction(DESIGN_STORE,'readwrite');transaction.objectStore(DESIGN_STORE).delete(side);transaction.oncomplete=resolve;transaction.onerror=()=>reject(transaction.error)});database.close()}
async function savedDesignFiles(){const database=await openDesignDatabase();const files=await new Promise((resolve,reject)=>{const request=database.transaction(DESIGN_STORE).objectStore(DESIGN_STORE).getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});database.close();return files}
async function saveCartDesignFiles(id,front,back,prints={},petPersonalization){const database=await openDesignDatabase();try{await new Promise((resolve,reject)=>{const transaction=database.transaction(CART_DESIGN_STORE,'readwrite');transaction.objectStore(CART_DESIGN_STORE).put({id,front,back,prints,petPersonalization});transaction.oncomplete=resolve;transaction.onerror=()=>reject(transaction.error)})}finally{database.close()}}
async function cartDesignFiles(id){
 if(cartDesignMemory.has(id))return cartDesignMemory.get(id);
 try{const database=await openDesignDatabase();try{return await new Promise((resolve,reject)=>{const request=database.transaction(CART_DESIGN_STORE).objectStore(CART_DESIGN_STORE).get(id);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}finally{database.close()}}
 catch{return cartDesignMemory.get(id)||null}
}
async function removeCartDesignFiles(id){
 cartDesignMemory.delete(id);
 try{const database=await openDesignDatabase();try{await new Promise((resolve,reject)=>{const transaction=database.transaction(CART_DESIGN_STORE,'readwrite');transaction.objectStore(CART_DESIGN_STORE).delete(id);transaction.oncomplete=resolve;transaction.onerror=()=>reject(transaction.error)})}finally{database.close()}}
 catch{}
}
const savedCustomerDetails=loadSavedData(CUSTOMER_DETAILS_KEY);
const savedDraftDetails=loadSavedData(DRAFT_KEY);
const savedCatalogContext=loadSavedData(CATALOG_DRAFT_KEY);
const savedFullName=savedCustomerDetails.name||'';
const savedNameParts=savedFullName.trim().split(/\s+/).filter(Boolean);
const state={mode:'choose',kind:['basic','woman','over','kids','body','tote'].includes(savedDraftDetails.kind)?savedDraftDetails.kind:'basic',size:savedDraftDetails.size||'M',color:savedDraftDetails.color||'#ffffff',image:'',images:{front:'',back:''},files:{front:'',back:''},uploadFiles:{front:null,back:null},cloudSaved:{front:false,back:false},additionalPrints:[],activePrintId:null,references:[],uploaded:false,isDefault:true,file:'',catalogDesign:null,catalogDesignSlug:null,step:1,assessment:null,assessments:{front:null,back:null},printSide:'front',printSides:[],printScale:1,printConfigurations:{front:defaultPrintSideConfiguration('front'),back:defaultPrintSideConfiguration('back')},printAdjustmentsOpen:false,checking:false,checkingSide:'',artworkTone:'',qualityAccepted:false,qualityReview:false,customIdea:'',customName:'',customEmail:'',customPhone:'',customSubmitted:false,customChannel:null,creativeRequestId:crypto.randomUUID(),creativeOrderId:null,email:savedCustomerDetails.email||savedDraftDetails.email||'',firstName:savedCustomerDetails.firstName||savedDraftDetails.firstName||savedNameParts[0]||'',lastName:savedCustomerDetails.lastName||savedDraftDetails.lastName||savedNameParts.slice(1).join(' '),name:savedFullName,phone:savedCustomerDetails.phone||savedDraftDetails.phone||'',region:savedCustomerDetails.region||savedDraftDetails.region||'',address:savedCustomerDetails.address||savedDraftDetails.address||'',addressExtra:savedCustomerDetails.addressExtra||savedDraftDetails.addressExtra||'',commune:savedCustomerDetails.commune||savedDraftDetails.commune||'',deliveryNotes:savedCustomerDetails.deliveryNotes||savedDraftDetails.deliveryNotes||'',fulfillment:'delivery',shippingQuote:null,couponCode:'',couponDiscount:0,couponLabel:'',editingContact:false,checkoutReady:false,checkoutAsGuest:false,checkoutDraftId:Number.isSafeInteger(Number(savedDraftDetails.checkoutDraftId))?Number(savedDraftDetails.checkoutDraftId):null,cartItemId:null};
state.checkoutDraftUserId=savedDraftDetails.checkoutDraftUserId||null;
state.catalogDesignCustomerImage=Boolean(savedCatalogContext.catalogDesignCustomerImage);
state.catalogDesignPurchaseMode=savedCatalogContext.catalogDesignPurchaseMode||(state.catalogDesignCustomerImage?'personalized':'base');
state.catalogDesignName=savedCatalogContext.catalogDesignName||null;
state.catalogDesignSlug=savedCatalogContext.catalogDesignSlug||null;
state.variantId=savedDraftDetails.variantId||null;
if(Array.isArray(savedDraftDetails.printSides)){const sides=[...new Set(savedDraftDetails.printSides.filter(side=>['front','back'].includes(side)))];if(sides.length){state.printSides=sides;state.printSide=sides[0]}}
state.printConfigurations={front:normalizePrintSideConfiguration(savedDraftDetails.printConfigurations?.front,'front'),back:normalizePrintSideConfiguration(savedDraftDetails.printConfigurations?.back,'back')};
state.additionalPrints=(Array.isArray(savedDraftDetails.additionalPrints)?savedDraftDetails.additionalPrints:[]).slice(0,PRINT_MAX_LAYERS-1).map((item,index)=>{const side=item?.side==='back'?'back':'front';return {id:/^[a-z0-9-]{1,64}$/i.test(String(item?.id||''))?String(item.id):`extra-${index+1}`,side,configuration:normalizePrintSideConfiguration(item?.configuration,side),image:'',fileName:String(item?.fileName||''),file:null,assessment:null,checking:false}});
state.printScale=Number(state.printConfigurations[state.printSide].scale)||PRINT_SIZE_SCALE[state.printConfigurations[state.printSide].size];
let checkoutScrollSnapshot=null;
let giftSelection=false,giftCoupon=false;
let giftRecipientName='',giftRecipientPhone='',giftMessage='',giftCheckoutAddress=null;
let giftCodeFromLink=cartGiftCredit()?.code||'',giftCouponIncludesDelivery=false,giftShippingDiscount=0,giftAutoAttempt='';
const giftNeedsDelivery=()=>giftCouponIncludesDelivery||Boolean(cartGiftCredit()?.deliveryIncluded);
document.addEventListener('cart-gift-change',()=>{
 giftCodeFromLink=cartGiftCredit()?.code||'';
 clearCheckoutCoupon();
 updateCommerceNav();
 if(cartModal.open)renderCart();
});
document.addEventListener('open-gift-cart',()=>cartButton.click());
const isGiftCheckout=()=>cart.some(item=>item.isGift===true);
const addressKeys=['region','commune','address','addressExtra','deliveryNotes'];
function checkoutAddress(){
 if(state.fulfillment!=='delivery')return null;
 return {region:state.region,commune:state.commune,address:state.address,addressExtra:state.addressExtra,notes:state.deliveryNotes,
  ...(isGiftCheckout()?{recipientName:giftRecipientName,recipientPhone:giftRecipientPhone,giftMessage}:{})};
}
function clearCheckoutCoupon(){
 state.couponCode='';state.couponDiscount=0;state.couponLabel='';giftCoupon=false;giftCouponIncludesDelivery=false;giftShippingDiscount=0;giftAutoAttempt='';
}

function syncFullName(){state.name=[state.firstName,state.lastName].filter(Boolean).join(' ')}
function storeCustomerDetails(){
 syncFullName();
 const personalAddress=isGiftCheckout()||giftNeedsDelivery()?loadSavedData(CUSTOMER_DETAILS_KEY)||{}:state;
 saveForFifteenDays(CUSTOMER_DETAILS_KEY,{email:state.email,firstName:state.firstName,lastName:state.lastName,name:state.name,phone:state.phone,
  ...Object.fromEntries(addressKeys.map(key=>[key,personalAddress[key]||'']))});
}
const garmentSizes=['S','M','L'];
const adultShirtKinds=new Set(['basic','over','woman']);
let productSizeCatalog=createProductSizeCatalog();
const sizeLabel=(kind,size)=>productSizeLabel(productSizeCatalog,kind,size);
const sortAvailableSizes=(kind,available)=>sortProductSizes(productSizeCatalog,kind,available);
function renderSizeGuide(guide,kind){
 const reference=sizeGuideReferences[kind];
 const isTote=kind==='tote',isBody=kind==='body';
 const lengthLabel=isTote?'Alto':'Largo';
 const rows=isTote?reference.rows.filter(([size])=>eligibleVariants(kind,size).length):reference.rows;
 guide.querySelector('#size-guide-product').value=kind;
 guide.querySelector('.measure-visual').hidden=isTote||isBody;
 guide.querySelector('.measure-tip').textContent=isTote
  ?'Pon una bolsa similar sobre una mesa y compárala con la tabla.'
  :`Busca ${isBody?'un body':'una polera'} que ya ${kind==='kids'||isBody?'le':'te'} quede bien. Extiéndel${isBody?'o':'a'} sobre una mesa, sin estirar la tela, y compara las medidas con la tabla.`;
 guide.querySelector('.measure-width').textContent=isTote?'De un costado al otro de la bolsa.':'De axila a axila, en línea recta.';
 guide.querySelector('.measure-length-label').textContent=lengthLabel;
 guide.querySelector('.measure-length').textContent=isTote?'Desde la abertura hasta la base, sin contar las asas.':isBody?'Desde el hombro hasta el broche, con el body cerrado.':'Desde la parte alta del hombro hasta el borde inferior.';
 guide.querySelector('.visual-size-table').innerHTML=`<table>
  <caption class="sr-only">Medidas de referencia para ${reference.name}</caption>
  <thead><tr><th scope="col">Talla</th><th scope="col">Ancho (cm)</th><th scope="col">${lengthLabel} (cm)</th></tr></thead>
  <tbody>${rows.map(([size,width,length])=>`<tr><th scope="row">${isTote?escapeText(sizeLabel(kind,size)):size}</th><td>${width}</td><td>${length}</td></tr>`).join('')}</tbody>
 </table>`;
 guide.querySelector('.measure-note').innerHTML=reference.source
  ?`Medidas de referencia. Pueden variar según la prenda.${reference.inferred?' Los rangos de meses son aproximados.':''} <a href="${reference.url}" target="_blank" rel="noopener noreferrer">Ficha de ${reference.source}</a>.`
  :isTote?'':'La talla L de la tienda corresponde a G en esta guía.';
}
const products={basic:{name:'Básica',family:'men',price:14990,sizes:[...garmentSizes]},over:{name:'Oversize',family:'men',price:21990,sizes:[...garmentSizes]},woman:{name:'Básica mujer',family:'women',price:14990,sizes:[...garmentSizes]},kids:{name:'Niños',family:'kids',price:8990,sizes:[]},body:{name:'Body bebé',family:'body',price:null,sizes:[]},tote:{name:'Tote bag',family:'tote',price:8990,prices:{M:8990,L:9900},sizes:['M','L']}};
const productFamilies=[
 {id:'men',name:'Polera unisex',kicker:'Adultos',description:'Básica u oversize'},
 {id:'women',name:'Polera mujer',kicker:'Adultos',description:'Calce femenino'},
 {id:'kids',name:'Polera niños',kicker:'Infantil',description:'Tallas por edad'},
 {id:'body',name:'Body bebé',kicker:'Bebé',description:'Tallas por meses'},
 {id:'tote',name:'Tote bag',kicker:'Accesorio',description:'Bolso de tela'},
];
const productFamilyForKind=kind=>products[kind]?.family||'men';
const productsForFamily=family=>Object.entries(products).filter(([,product])=>product.family===family);
const designSupportsProduct=(design,kind)=>!design||Boolean(designForProduct(design,modelProductSlug(kind)));
const familyPrice=(family,personalized=false)=>{
 const eligible=productsForFamily(family).flatMap(([kind])=>eligibleVariants(kind,null,selectedCatalogDesign()));
 const prices=eligible.map(variant=>variantPriceForPurchase(variant,personalized)).filter(Number.isInteger);
 return prices.length?catalogPriceWithPrints(Math.min(...prices),selectedCatalogDesign(),productsForFamily(family)[0]?.[0])+(isCatalogPhotoCheckout()?qualityReviewFee():0):null;
};
let variantRows=[];
let variantLoadStatus='loading';
const selectedCatalogDesign=()=>catalogDesigns.find(item=>item.id===state.catalogDesignSlug)||null;
function catalogPrintExtra(design,kind){
 const composition=catalogPoleraComposition(design,kind);
 return composition?printPrice(catalogChargeablePrints(composition.configuration),composition.printSides,catalogPrintRates(design,PRINT_PRICES,kind)):0;
}
function catalogPriceWithPrints(price,design,kind){
 return Number.isInteger(price)?price+catalogPrintExtra(design,kind):price;
}
const variantSelectionDesign=design=>design?.id===state.catalogDesignSlug?catalogDesignForVariantSelection(design,state.catalogDesignCustomerImage):design;
function applyCatalogDesignPurchaseMode(design,requestedMode){
 const mode=normalizeCatalogDesignPurchaseMode(design,requestedMode);
 state.catalogDesignPurchaseMode=mode;
 state.catalogDesignCustomerImage=mode==='personalized';
 return mode;
}
function chooseCatalogDesignPurchaseMode(requestedMode){
 const design=selectedCatalogDesign(),previous=state.catalogDesignPurchaseMode,mode=applyCatalogDesignPurchaseMode(design,requestedMode),changed=mode!==previous;
 if(changed){state.step=1;state.checkoutDraftId=null;state.checkoutReady=false;state.cartItemId=null;detailsDisclosure=createDisclosureState();detailsDisclosureScope='';reconcileVariant(design?.sampleColor)}
 confirmDetail('purchaseMode');
 persistDraft();renderStep();syncPreview();
}
const COLOR_DISPLAY_ORDER=['blanco','natural','gris','negro','celeste','azul rey','azul marino','azul oscuro','verde menta','verde','verde botella','verde olivo','verde militar','verde oscuro','lavanda','morado','morado oscuro','rosado','rojo','rojo oscuro','amarillo','mostaza','naranjo','beige','cafe','cafe oscuro'];
const colorDisplayRank=color=>{const normalized=String(color||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();return COLOR_DISPLAY_ORDER.indexOf(normalized)===-1?COLOR_DISPLAY_ORDER.length:COLOR_DISPLAY_ORDER.indexOf(normalized)};
const eligibleVariants=(kind,size,design=selectedCatalogDesign())=>{
 if(kind==='body'&&!bodyCommerceReady)return [];
 const rows=allowedVariantRows(variantRows,kind,size,variantSelectionDesign(design));
 const counts=new Map();
 for(const row of rows){const key=`${row.size}:${row.color}`;counts.set(key,(counts.get(key)||0)+1)}
 return rows.filter(row=>counts.get(`${row.size}:${row.color}`)===1);
};
const resolveAvailableVariant=(kind,size,color,design=selectedCatalogDesign())=>kind==='body'&&!bodyCommerceReady?{error:'unavailable'}:resolveExactVariant(variantRows,kind,size,color,variantSelectionDesign(design));
const productPrice=(kind,size,color=null,design=selectedCatalogDesign(),personalized=false)=>{const rows=eligibleVariants(kind,size,design);if(color){const selected=resolveAvailableVariant(kind,size,color,design);return variantPriceForPurchase(selected.variant,personalized)}const prices=rows.map(row=>variantPriceForPurchase(row,personalized)).filter(Number.isInteger);return prices.length?Math.min(...prices):null};
function reconcileVariant(preferredColor=null,announce=false){
 const options=eligibleVariants(state.kind,state.size);
 const previous=state.color?.toLowerCase();
 const preferred=String(preferredColor||'').toLowerCase();
 const chosen=options.find(row=>row.color===previous)||options.find(row=>row.color===preferred)||options[0];
 state.color=chosen?.color||normalizeVariantColor(previous)||'#ffffff';state.variantId=chosen?.id||null;
 if(announce&&previous&&previous!==state.color&&!chosen)toast('No hay colores disponibles para esta combinación.','error');
}
function communesForRegion(region){return region?localCommunes(region,communes,provinces):communes.map(commune=>commune.name)}
const money=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n);
const priceLabel=value=>value==null?'Precio por confirmar':`Desde ${money(value)}`;
function studioOptionPrice(price,design,kind){
 return isCatalogPhotoCheckout()&&Number.isInteger(price)?catalogPriceWithPrints(price,design,kind)+qualityReviewFee():price;
}
function sizePriceLabel(kind,size,design,personalized=false){
 const prices=[...new Set(eligibleVariants(kind,size,design).map(row=>studioOptionPrice(variantPriceForPurchase(row,personalized),design,kind)).filter(Number.isInteger))];
 return prices.length?prices.length===1?money(prices[0]):priceLabel(Math.min(...prices)):'Sin precio';
}
const fixedChileHolidays=new Set(['01-01','05-01','05-21','06-21','06-29','07-16','08-15','09-18','09-19','10-12','10-31','11-01','12-08','12-25']);
function easterSunday(year){const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;return new Date(year,month-1,day)}
function isChileHoliday(date){const key=`${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;if(fixedChileHolidays.has(key))return true;const easter=easterSunday(date.getFullYear()),difference=Math.round((new Date(date.getFullYear(),date.getMonth(),date.getDate())-easter)/86400000);return difference===-2||difference===-1}
function addBusinessDays(start,days){const date=new Date(start.getFullYear(),start.getMonth(),start.getDate());let remaining=days;while(remaining>0){date.setDate(date.getDate()+1);const weekday=date.getDay();if(weekday!==0&&weekday!==6&&!isChileHoliday(date))remaining--}return date}
const estimatedDate=()=>addBusinessDays(new Date(),state.fulfillment==='delivery'?7:5);
function canQuoteCurrentShipping(){if(state.fulfillment==='pickup')return true;const region=chileRegions.find(item=>samePlace(item,state.region.trim())),commune=region&&communesForRegion(region).find(item=>samePlace(item,state.commune.trim()));return Boolean(region&&commune&&state.address.trim())}
function recalculateShippingQuote(){if(!canQuoteCurrentShipping()){state.shippingQuote=null;return false}state.shippingQuote=quoteShipping(state.fulfillment,state.region,cart.reduce((sum,item)=>sum+item.quantity,0));return true}
function invalidateShippingQuote(){if(giftCoupon)clearCheckoutCoupon();state.shippingQuote=null;const next=document.querySelector('#next');if(state.step===3&&next)next.textContent='Recalcular despacho'}
const estimatedDateLabel=()=>new Intl.DateTimeFormat('es-CL',{weekday:'long',day:'numeric',month:'long'}).format(estimatedDate());
// Safari/iOS puede presentar ciertos símbolos Unicode como emoji. Usamos
// equivalentes ASCII para los iconos decorativos y de acción.
function normalizeTextSymbols(root=document){
 const replacements={'↗':'>','↙':'<','↔':'<>','→':'>','←':'<','↑':'^','↓':'v','✳':'*','✷':'*','✧':'*','✕':'x','×':'x','＋':'+','⤵':'v'};
 const pattern=/↗|↙|↔|→|←|↑|↓|✳|✷|✧|✕|×|＋|⤵/g;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 nodes.forEach(node=>{node.nodeValue=node.nodeValue.replace(pattern,symbol=>replacements[symbol])});
}
document.querySelector('#app').innerHTML=`
<div class="announcement" data-store-announcement><span class="announcement-message"><span data-store-announcement-text>🛍️ ¡Compra por WhatsApp disponible!</span><svg class="announcement-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 14.3 9.7 22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3L12 2Z"/></svg></span><span class="announcement-origin" data-store-announcement-origin>Hecho a tu pinta, en 🇨🇱 Chile.</span></div>
<header><a class="logo" href="#" aria-label="Polerama inicio">polerama<span>✳</span></a><nav><button type="button" class="product-nav-direct" data-bring-design>Trae tu diseño</button><a class="product-nav-direct" href="#gift-card">Gift cards</a></nav><a class="gift-mobile-access" href="#gift-card">Gift cards</a><button class="nav-cta ds-cta ds-cta--sm" data-start="ready">Crear mi polera ↗</button></header>
<main>${useDropWall?`<section class="drop-intro" aria-labelledby="drop-title"><div class="drop-intro-decor" aria-hidden="true"><div class="hero-editorial-rail drop-head-rail--right"><span>✦</span><b>HECHA A TU PINTA</b><i></i></div></div><div><span class="eyebrow"><i></i> REGALOS CON PERSONALIDAD</span><h1 id="drop-title">Regalos que dicen:<br><span>pensé en ti.</span><b aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M50 4v92M4 50h92M17 17l66 66M83 17 17 83"/></svg></b></h1><p class="drop-intro-subtitle">Para cumpleaños, fechas especiales o un regalo porque sí.</p></div><span class="drop-style-note" aria-hidden="true">CERO<br>DISEÑOS<br>ABURRIDOS.</span><div class="drop-intro-aside"><button type="button" class="drop-create-card" data-start="ready"><span class="drop-create-eyebrow">¿TIENES UNA IDEA?</span><span class="drop-create-title">Trae tu<br> diseño</span><span class="drop-create-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 18 18 6M6 6h12v12"/></svg></span><svg class="drop-create-rays" viewBox="0 0 44 44" aria-hidden="true"><path d="m12 15 3-11m8 16 9-9M27 30l12-1"/></svg></button></div></section><div class="ticker"><span>TU FOTO</span> ✳ <span>TU IDEA</span> ✳ <span>TU DISEÑO DE IA</span> ✳ <span>TU POLERA</span> ✳ <span>TU FOTO</span> ✳ <span>TU IDEA</span> ✳ <span>TU DISEÑO DE IA</span> ✳</div>
`:`<section class="hero"><div class="hero-copy"><span class="eyebrow"><i></i> PARA IDEAS QUE NO CABEN EN UN CATÁLOGO</span><h1>Tu idea<br>favorita,<br><span>puesta.</span><svg class="hero-star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0l9 33 27-20-19 28 33 9-33 9 19 28-27-20-9 33-9-33-28 20 20-28L0 50l33-9-20-28 28 20Z" fill="#dfff6b" stroke="#242720" stroke-width="2"/></svg></h1><p>Tu mascota, ese recuerdo, una idea muy tuya.<br>Lo convertimos en la polera que solo tú tienes.</p><button class="button dark" data-start="ready">Dale forma a tu idea <span>↗</span></button><div class="hero-note"><span class="mini-faces">☺ ☻ ☺</span><span>Diseñada por ti. Creada contigo.</span></div></div>
<div class="hero-art"><div class="art-grid"></div><span class="art-label">EL LIENZO ERES TÚ</span><div class="bubble">Esta puede ser tu mascota <span aria-hidden="true"><svg viewBox="0 0 70 90" role="img"><path d="M8 8 C50 12, 65 32, 57 55 C52 69, 43 76, 31 78" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M19 64 L30 79 L43 66" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div><img class="hero-static-image" src="/hero-customization-v2.png" width="1254" height="1254" alt="Foto de un perro convertida en un diseño sobre una polera personalizada" fetchpriority="high" decoding="async"><button class="hero-personalize" data-start="ready">＋ Agrega tu diseño</button><div class="floating-chip pink">ÚNICA.<br>COMO TÚ. <span>✷</span></div><div class="floating-chip cream"><span>✧</span> Cero poleras aburridas.</div><div class="art-bottom"><span>FOTO A POLERA · HECHA A TU PINTA</span><span>↙ HECHA A TU PINTA</span></div></div></section>
<div class="ticker"><span>TU FOTO</span> ✳ <span>TU IDEA</span> ✳ <span>TU DISEÑO DE IA</span> ✳ <span>TU POLERA</span> ✳ <span>TU FOTO</span> ✳ <span>TU IDEA</span> ✳ <span>TU DISEÑO DE IA</span> ✳</div>
`}
<section id="caminos" class="section"><div class="section-heading"><div><span class="eyebrow">PRIMER PASO · ELIGE TU CAMINO</span><h2>¿Qué tienes en mente?</h2></div><p>Tres caminos para llegar<br>a tu polera favorita.</p></div><div class="paths"><button class="path lilac" data-start="ready"><span class="path-top">01 / TENGO DISEÑO <span>↗</span></span><div class="path-art upload-art"><div>↑<small>SUBE TU DISEÑO</small></div><svg class="brand-mark mark-lilac" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0 60 33 88 12 70 42 100 50 69 58 86 88 57 67 49 100 40 66 12 86 30 57 0 49 33 40 15 12 43 33Z"/></svg></div><h3>Lo veo en 3D.</h3><p>Sube tu archivo. Si cumple el control técnico, lo visualizas sobre la polera.</p><span class="text-link">Tengo diseño <span>↗</span></span></button><button class="path lime" data-start="improve"><span class="path-top">02 / TE LO REVISO <span>↗</span></span><div class="path-art improve-art"><span>✳</span><b>✳</b><small>PREVIO ABONO</small></div><h3>Te lo reviso.</h3><p>Si necesita trabajo para imprimir, lo revisamos previo abono. Ese pago se descuenta de tu polera.</p><span class="text-link">Te lo reviso ↗</span></button><button class="path pink" data-start="custom"><span class="path-top">03 / MI IDEA <span>↗</span></span><div class="path-art custom-art"><span>¿y si…?</span><svg class="brand-mark mark-four" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 61 39 96 50 61 61 50 96 39 61 4 50 39 39Z"/></svg></div><h3>Mi idea, desde cero.</h3><p>Cuéntanos qué imaginas. Creamos una propuesta contigo, con cuota previa acreditable.</p><span class="text-link">Mi idea <span>↗</span></span></button></div></section>
<section class="how section" id="como"><div><span class="eyebrow">DEL “¿Y SI…?” AL “¡ES MÍA!”</span><h2>Así nace tu<br>próxima favorita.</h2><p>Un proceso simple.<br>Un resultado muy tuyo.</p><a class="text-link" href="#caminos">Vamos a crear ↗</a></div><ol><li><span>01</span><div><h3>Tú pones la idea.</h3><p>Sube tu archivo o cuéntanos qué imaginas. Elige tu polera, talla y color.</p></div></li><li><span>02</span><div><h3>La hacemos realidad.</h3><p>Si tu archivo necesita mejoras, pagas una cuota de revisión que se descuenta de tu polera. Los diseños desde cero se cotizan.</p></div></li><li><span>03</span><div><h3>La ves. Te enamoras. La apruebas.</h3><p>“Tengo diseño” permite ver en 3D los archivos que cumplen el control técnico. En trabajos creativos revisas la propuesta del taller antes de aprobar.</p></div></li><li><span>04</span><div><h3>De nuestra mesa a tu clóset.</h3><p>Con tu aprobación y pago completo, pasa a impresión. Coordinamos la entrega contigo.</p></div></li></ol></section>
<section class="closing"><svg class="brand-mark mark-asterisk" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 5v90M5 50h90M18 18l64 64M82 18 18 82"/></svg><h2>Si lo imaginas,<br>te queda bien.</h2><button class="button dark" data-start="custom">Hagamos esa polera ↗</button><p>Sin catálogo. Sin límites a tu idea. Con mucha personalidad.</p></section>
<section class="faq section"><div class="faq-intro"><span class="eyebrow">ANTES DE EMPEZAR</span><h2>Antes de darle al botón.</h2><p>Todo lo necesario para pasar de tu idea a una polera lista para usar.</p><div class="faq-facts"><span>Archivos hasta 12 MB</span><span>Frente o espalda</span><span>Despachos en Chile</span></div><a class="faq-contact" data-store-whatsapp href="https://wa.me/56965217926" target="_blank" rel="noopener">¿Te quedó una duda?<strong>Hablemos por WhatsApp →</strong></a></div><div class="faq-list">${[['¿Puedo subir mi propio diseño o uno hecho con IA?','Sí. Aceptamos JPG, PNG y WEBP de hasta 12 MB. Antes de enviarlo lo convertimos a WebP optimizado; comprobamos formato, peso y resolución para un estampado de hasta 28 × 40 cm, en frente o espalda. Si la resolución no alcanza, te avisaremos antes de avanzar.'],['¿Y si todavía no tengo un diseño?','Elige “Mi idea”, cuéntanos qué imaginas y adjunta una referencia si quieres. El taller prepara una propuesta contigo.'],['¿Puedo revisar mi polera antes de imprimir?','Sí. Verás tu diseño sobre la polera antes de confirmar. El estampado ocupa una sola cara: frente o espalda.'],['¿Cuánto demora mi pedido?','El plazo depende de la revisión, aprobación, producción y despacho. Te confirmaremos una fecha estimada antes de pagar.']].map(([q,a])=>`<details><summary>${q}<span>+</span></summary><p>${a}</p></details>`).join('')}</div></section></main>
<footer>
  <div class="footer-brand"><a class="logo" href="#">polerama<span>✳</span></a><p>Ideas que se llevan puestas.<br>Diseñadas contigo, hechas en Chile.</p></div>
  <nav class="footer-catalog" aria-label="Catálogo indexable"></nav>
  <div class="footer-contact"><span>¿TIENES UNA IDEA?</span><strong>Hagámosla polera.</strong><a class="whatsapp-link" data-store-whatsapp href="https://wa.me/56965217926" target="_blank" rel="noreferrer">Escríbeme por WhatsApp <span aria-hidden="true">↗</span></a><a data-store-support-email class="store-support-email" hidden></a></div>
  <div class="footer-bottom"><a href="/models/oversized-tshirt/ATTRIBUTION.txt" target="_blank" rel="noopener">Modelo oversize: kylelhb · CC BY 4.0</a><span>Hecho con personalidad en Chile. © ${new Date().getFullYear()}</span><a href="#gift-card">Crear gift card</a><a href="/privacidad/">Política de privacidad</a><a href="/terminos/">Términos de servicio</a><a class="footer-how-link" href="#caminos">Cómo funciona <span aria-hidden="true">↗</span></a></div>
</footer>
<dialog id="studio"><div class="dialog-header"><a class="logo" href="#">polerama<span>✳</span></a><span>TU ESTUDIO CREATIVO</span><button class="icon-btn close-button" data-close aria-label="Cerrar estudio"><span aria-hidden="true"></span></button></div><div class="studio-body"><div class="preview"><div id="reference-panel"></div><div id="live-preview" hidden><span class="eyebrow">UNA VISTA A TU PRÓXIMA FAVORITA</span><div id="viewer"><div class="shirt preview-fallback"><div class="shirt-neck"></div><img alt="Tu diseño sobre la polera" hidden/></div></div><button type="button" class="viewer-fullscreen-trigger" id="open-fullscreen-viewer" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg><span>Ver diseño en grande</span></button></div><section id="checkout-cart-preview" class="checkout-cart-preview" hidden></section></div><div class="studio-controls"><div class="steps" aria-label="Progreso del diseño"></div><form id="design-form"><div id="step-content"></div><div class="form-navigation"><button type="button" id="back" class="small-button">Volver</button><button type="submit" class="button dark" id="next">Siguiente</button></div><p class="checkout-progress" id="checkout-progress" role="status" aria-live="polite" hidden></p></form></div></div></dialog>
<dialog id="fullscreen-viewer" class="fullscreen-viewer-dialog" aria-labelledby="fullscreen-viewer-title"><header class="fullscreen-viewer-header"><div><span class="eyebrow">VISTA DE DISEÑO</span><h2 id="fullscreen-viewer-title">Tu diseño en detalle</h2></div><button type="button" class="fullscreen-viewer-close" id="close-fullscreen-viewer" aria-label="Cerrar vista ampliada"></button></header><div id="fullscreen-viewer-canvas" class="fullscreen-viewer-canvas"><span>Preparando vista…</span></div><div class="fullscreen-viewer-toolbar" aria-label="Controles de vista"><div class="fullscreen-zoom-controls"><button type="button" id="fullscreen-zoom-out" aria-label="Alejar el diseño">−</button><output id="fullscreen-zoom-status" aria-live="polite">0%</output><button type="button" id="fullscreen-zoom-in" aria-label="Acercar el diseño">+</button></div><button type="button" id="fullscreen-reset-view" class="fullscreen-reset-view">Restablecer</button></div><p class="fullscreen-viewer-hint">Arrastra para girar la prenda. Usa los controles para acercar el diseño.</p></dialog>
<dialog id="size-guide-modal" aria-labelledby="size-guide-title">
 <header class="size-guide-header">
  <h2 id="size-guide-title">Guía de tallas</h2>
  <button type="button" class="icon-btn close-button" data-size-close aria-label="Cerrar guía de tallas"><span aria-hidden="true"></span></button>
 </header>
 <div class="size-guide-body">
  <div class="size-guide-product">
   <label for="size-guide-product">Producto</label>
   <select id="size-guide-product" class="ds-field">${Object.entries(sizeGuideReferences).map(([kind,reference])=>`<option value="${kind}">${reference.name}</option>`).join('')}</select>
  </div>
  <details class="size-guide-help">
   <summary>¿Cómo tomo las medidas?</summary>
   <div class="size-guide-help-content">
    <p class="measure-tip"></p>
    <div class="measure-visual">
     <svg viewBox="0 0 385 300" aria-hidden="true">
      <path class="measure-shirt" d="M112 47 144 27c11 21 53 21 64 0l32 20 63 51-34 48-29-21v148H112V125l-29 21-34-48 63-51Z"/>
      <path class="measure-neck" d="M144 27c5 31 59 31 64 0"/>
      <path class="measure-line" d="M112 130h128m-128 0 10-7m-10 7 10 7m118-7-10-7m10 7-10 7M314 27v246m0-246-7 10m7-10 7 10m-7 236-7-10m7 10 7-10"/>
      <path class="measure-guide-line" d="M212 27h92m-59 246h59"/>
      <text x="176" y="118" text-anchor="middle">Ancho</text>
      <text x="325" y="150" dominant-baseline="middle">Largo</text>
     </svg>
    </div>
    <dl class="measure-directions">
     <div><dt>Ancho</dt><dd class="measure-width"></dd></div>
     <div><dt class="measure-length-label"></dt><dd class="measure-length"></dd></div>
    </dl>
   </div>
  </details>
  <div class="visual-size-table"></div>
  <p class="measure-note"></p>
 </div>
</dialog>
<dialog id="space"><div class="dialog-header"><h2>Tu espacio creativo</h2><button data-close class="icon-btn close-button" aria-label="Cerrar"><span aria-hidden="true"></span></button></div><div class="space-content"><span class="eyebrow">TUS IDEAS VIVEN AQUÍ</span><p>Desde aquí puedes seguir tus pedidos, revisar propuestas y volver a tu estudio creativo.</p><div id="saved-request"></div><button class="button dark" id="space-create">Abrir el estudio ↗</button></div></dialog>
<dialog id="payment-modal" class="mp-payment-modal" aria-labelledby="payment-title"><div id="payment-content"></div></dialog><div id="toast" role="status"></div>`;
function openDialog(dialog){
 if(!dialog||dialog.open)return;
 dialog.tabIndex=-1;
 dialog.showModal();
 dialog.focus({preventScroll:true});
 document.body.classList.add('locked');
}
const dialogFocusObserver=new MutationObserver(records=>{
 records.forEach(({target})=>{
  if(target instanceof HTMLDialogElement&&target.open){
   target.tabIndex=-1;
   target.focus({preventScroll:true});
  }
 });
});
dialogFocusObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});

document.title='droska — SHIRT';document.querySelectorAll('.logo').forEach(el=>{el.innerHTML='droska<span>SHIRT</span>';el.setAttribute('aria-label','droska SHIRT inicio')});const favicon=document.querySelector('link[rel="icon"]');if(favicon)favicon.href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='18' fill='%23f955a5'/%3E%3Ctext x='10' y='47' font-size='42' font-family='Arial' font-weight='bold'%3Ed%3C/text%3E%3C/svg%3E";
function applyDesignSystemClasses(root=document){
 root.querySelectorAll('.button.dark').forEach(control=>control.classList.add('ds-cta'));
 root.querySelectorAll('.small-button').forEach(control=>control.classList.add('ds-secondary-button','ds-cta--sm'));
 root.querySelectorAll('.icon-btn.close-button').forEach(control=>control.classList.add('ds-icon-button'));
 root.querySelectorAll('.size-guide-trigger').forEach(control=>control.classList.add('ds-guide-button'));
 root.querySelectorAll('.product-options button,.sizes button,.fulfillment-choice').forEach(control=>control.classList.add('ds-choice-button'));
 root.querySelectorAll('.colors button').forEach(control=>control.classList.add('ds-swatch-button'));
 root.querySelectorAll('.quantity').forEach(control=>control.classList.add('ds-quantity'));
 root.querySelectorAll('.field input,.field textarea,.checkout-email-confirm input,.fulfillment-contact input').forEach(control=>control.classList.add('ds-field'));
}
applyDesignSystemClasses();
// Cuenta y carro de demostración: se guardan solo en este navegador hasta conectar el backend.
const CART_KEY='droska-cart-demo';
const LOCAL_DEMO_ORDERS_KEY='droska-local-demo-orders';
const AUTH_REDIRECT_URL=(import.meta.env.VITE_SITE_URL||window.location.origin).replace(/\/$/,'');
const AUTH_ACCOUNT_REDIRECT=`${AUTH_REDIRECT_URL}/?panel=account`;
// El catálogo publicado sustituye estos datos al iniciar. El respaldo local
// evita que el home muestre una grilla vacía mientras llega Supabase.
let collections=[...fallbackCollections];
let catalogProducts=[...fallbackCatalogProducts];
let storefrontSettings={...initialStoreSettings};
let QUALITY_ADJUSTMENT_CLP=DEFAULT_QUALITY_ADJUSTMENT_CLP;
let PRINT_PRICES=defaultStoreSettings;
const qualityReviewFee=(design=selectedCatalogDesign())=>catalogReviewFee(design,QUALITY_ADJUSTMENT_CLP);
let catalogCategories=[...fallbackCategories];
let selectedCatalogCategory='all';
let selectedCatalogProduct='all';
let catalogView='collections';
let catalogFilterMode='collections';
const catalogCardProducts=new Map();
let catalogGridColumns=4;
let catalogDesigns=[...fallbackCatalogDesigns];
let publishedProductSlugs=new Set(['poleras']);
let homeCatalogProducts=[];
let publishedCollections=[];
let publishedDesigns=[];
let productPricesRequest=null;
async function loadProductPrices(){
 if(productPricesRequest)return productPricesRequest;
 productPricesRequest=loadProductPricesOnce();
 try{return await productPricesRequest}finally{productPricesRequest=null}
}
async function loadProductPricesOnce(){
 try{
  const [variantsResult,sizesResult]=await Promise.all([
   supabase.from('product_variants').select('id,sku,size,color_name,color_hex,price_clp,personalization_base_price_clp,active,product_models!inner(code,name,active)').eq('active',true).eq('product_models.active',true),
   supabase.from('catalog_product_sizes').select('model_code,size_code,label,sort_order')
  ]);
  if(variantsResult.error)throw variantsResult.error;
  if(sizesResult.error)console.warn('No pudimos cargar los nombres de talla configurados:',sizesResult.error);
  else productSizeCatalog=createProductSizeCatalog(sizesResult.data||[]);
  const data=normalizeVariantRows(variantsResult.data||[]);
  if(!data.length)throw new Error('No hay variantes publicadas.');
  variantRows=data;variantLoadStatus='ready';
  const prices=new Map();
  const sizes=new Map();
  for(const product of Object.values(products)){product.sizes=[];product.price=null}
  for(const variant of data){const code=variant.modelCode==='kid'?'kids':variant.modelCode;if(!products[code])continue;prices.set(code,Math.min(prices.get(code)??Infinity,variant.priceClp));if(!sizes.has(code))sizes.set(code,new Set());sizes.get(code).add(variant.size)}
  for(const [code,price] of prices)products[code].price=price;
  for(const [code,available] of sizes)products[code].sizes=sortAvailableSizes(code,available);
  if(!products[state.kind].sizes.includes(state.size))state.size=products[state.kind].sizes[0]||'';
  reconcileVariant(selectedCatalogDesign()?.sampleColor,true);
  renderCatalog();refreshCatalogDialogPrices();if(studio.open)renderStep();return true;
 }catch(error){variantRows=[];variantLoadStatus='error';console.warn('No pudimos cargar las variantes disponibles desde Insumos:',error);if(studio.open)renderStep();return false}
}
const readLocal=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let account=null,cart=readLocal(CART_KEY,[]),cartExpanded=false,resumeIdeaAfterAuth=false,resumeCheckoutAfterAuth=false;
const saveLocal=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const header=document.querySelector('header');
const accountButton=document.createElement('button');accountButton.type='button';accountButton.className='account-trigger';accountButton.setAttribute('aria-label','Abrir acceso de cuenta');
const headerLogoutButton=document.createElement('button');headerLogoutButton.type='button';headerLogoutButton.className='header-logout';headerLogoutButton.hidden=true;headerLogoutButton.textContent='Cerrar sesión';
const cartButton=document.createElement('button');cartButton.type='button';cartButton.className='cart-trigger ds-cart-button';cartButton.setAttribute('aria-label','Abrir carro de compras');
header?.insertBefore(accountButton,header.querySelector('.nav-cta'));header?.insertBefore(headerLogoutButton,header.querySelector('.nav-cta'));header?.insertBefore(cartButton,header.querySelector('.nav-cta'));
header?.querySelector('.nav-cta')?.remove();
let dropHeroSearch=null;
if(useDropWall){
const menuDivider=document.createElement('span');menuDivider.className='drop-menu-divider';menuDivider.setAttribute('aria-hidden','true');
const searchButton=document.createElement('button');searchButton.type='button';searchButton.className='drop-search-trigger';searchButton.setAttribute('aria-label','Buscar diseños');searchButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';
header.insertBefore(menuDivider,accountButton);header.insertBefore(searchButton,accountButton);
function searchEntries(){return catalogDesigns.filter(design=>design.active!==false&&catalogProductOptions(catalogProducts,[design]).length).map(design=>({design,collection:collections.find(item=>item.id===design.collection),products:catalogProductOptions(catalogProducts,[design]).map(product=>product.name),productSlugs:catalogProductOptions(catalogProducts,[design]).map(product=>product.slug)})).filter(entry=>entry.collection).map(entry=>({...entry,category:catalogCategories.find(category=>category.id===entry.collection.category)?.label||''}))}
dropHeroSearch=mountDropHeroSearch(document.querySelector('.drop-intro-aside'),{getEntries:searchEntries,getTopics:()=>catalogCategories.filter(category=>searchEntries().some(entry=>entry.collection.category===category.id)),getProducts:()=>catalogProductOptions(catalogProducts,catalogDesigns),isAvailable:()=>catalogAvailable,getPreview:(design,collection,product)=>catalogPreviewDesign(design,collection.productSlug,product||'all').featuredPhoto,onChoose:(design,collection,product)=>{const trigger=document.createElement('button');trigger.dataset.design=design.id;trigger.dataset.product=catalogPreviewDesign(design,collection.productSlug,product||'all').previewProductSlug;void chooseCatalogDesign(trigger)},onCollection:openCatalogCollection,onCreate:()=>beginIdea(),onRetry:()=>refreshCatalog()});
searchButton.addEventListener('click',()=>dropHeroSearch.open());

}
document.body.insertAdjacentHTML('beforeend',`<dialog id="account-modal" class="commerce-modal" aria-labelledby="account-title"><div class="commerce-head"><div><span class="eyebrow">TU ESPACIO</span><h2 id="account-title" tabindex="-1">Bienvenida a droska.</h2></div><button type="button" class="commerce-close close-button ds-icon-button" data-commerce-close aria-label="Cerrar"><span aria-hidden="true"></span></button></div><div id="account-content"></div></dialog><dialog id="cart-modal" class="commerce-modal cart-drawer"><div class="commerce-head"><div><span class="eyebrow">TU PEDIDO</span><h2>Carro de compras</h2></div><button type="button" class="commerce-close close-button ds-icon-button" data-commerce-close aria-label="Cerrar"><span aria-hidden="true"></span></button></div><div id="cart-content"></div></dialog>`);
const accountModal=document.querySelector('#account-modal'),cartModal=document.querySelector('#cart-modal'),paymentModal=document.querySelector('#payment-modal');
let checkoutOpening=false,paymentSubmitting=false,preparedCheckoutUrl='',preparedCheckoutTotal=0;
paymentModal.addEventListener('cancel',event=>{if(paymentSubmitting)event.preventDefault()});
document.querySelector('#studio').addEventListener('cancel',event=>{if(checkoutOpening)event.preventDefault()});
let accountOrdersChannel=null;
const safe=value=>String(value||'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function expiredConfirmationLink(){
 const params=new URLSearchParams(location.search);
 const hash=location.hash.startsWith('#')?location.hash.slice(1):'';
 const hashParams=new URLSearchParams(hash);
 const errorCode=params.get('error_code')||hashParams.get('error_code');
 const description=`${params.get('error_description')||''} ${hashParams.get('error_description')||''}`.toLowerCase();
 return errorCode==='otp_expired'||description.includes('otp_expired')||description.includes('email link is invalid or has expired');
}
function clearExpiredConfirmationLink(){
 const cleanUrl=new URL(location.href);
 ['error','error_code','error_description','error_reason'].forEach(key=>{cleanUrl.searchParams.delete(key)});
 const hashParams=new URLSearchParams(cleanUrl.hash.startsWith('#')?cleanUrl.hash.slice(1):'');
 ['error','error_code','error_description','error_reason'].forEach(key=>hashParams.delete(key));
 cleanUrl.hash=hashParams.toString()?`#${hashParams}`:'';
 history.replaceState(null,'',`${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
}
const currentProductConfig=()=>catalogProducts.find(product=>product.slug===modelProductSlug(state.kind))||{slug:modelProductSlug(state.kind),purchase_method:'inherit',active:true};
const currentPurchaseType=()=>purchaseTypeFor(state);
const isCatalogPhotoCheckout=()=>isCatalogPhotoPurchase(selectedCatalogDesign(),state.catalogDesignCustomerImage);
const currentPurchaseMethod=()=>(isCatalogPhotoCheckout()||(state.kind!=='body'&&giftSelection)||giftCodeFromLink)?'cart':effectivePurchaseMethod({product:currentProductConfig(),settings:storefrontSettings,purchaseType:currentPurchaseType()});
const ideaRequestMethod=()=>state.customChannel||currentPurchaseMethod();
async function createWhatsAppOrder({requestType='purchase',customer,idea='',product=null,details=''}){
 let {data:{session}}=await supabase.auth.getSession();
 if(!session){const result=await signInAnonymouslyWithCaptcha(supabase);if(result.error)throw result.error;session=result.data.session}
 if(!session)throw new Error('No pudimos iniciar una sesión segura para registrar tu solicitud.');
 const signature=JSON.stringify({requestType,customer,idea,product,details});
 const requestId=stableRequestId(localStorage,'droska-whatsapp-attempt',signature);
 const captchaToken=await requestCaptchaToken();
 const {data,error}=await supabase.functions.invoke('create-whatsapp-order',{body:{requestId,requestType,customer,idea,product,details,captchaToken}});
 if(error||!data?.orderId){const detail=error?.context?.json?await error.context.json().catch(()=>null):null;throw new Error(data?.error||detail?.error||error?.message||'No pudimos registrar la solicitud de WhatsApp.');}
 return data;
}
function showCommerceReceipt({label,title,message,nextStep,tone='success',reference,contents=[],contentsLabel='Qué recibimos',details='',link}){
 const target=document.querySelector('#payment-content');
 const summary=contents.length?`<div class="mp-success-details"><strong>${safe(contentsLabel)}</strong><ul>${contents.map(item=>`<li>${safe(item)}</li>`).join('')}</ul></div>`:'';
 target.innerHTML=`<section class="mp-success commerce-receipt" data-tone="${tone}"><div class="mp-success-icon" aria-hidden="true">${{success:'✓',info:'↗',warning:'!',error:'!'}[tone]}</div>${label?`<span class="eyebrow">${safe(label)}</span>`:''}<h2 id="payment-title" tabindex="-1">${safe(title)}</h2>${reference?`<p><strong>${safe(reference)}</strong></p>`:''}<p>${safe(message)}</p>${nextStep?`<p>${safe(nextStep)}</p>`:''}${summary}${details}${link?`<a class="button dark ds-cta" href="${safe(link.url)}" target="_blank" rel="noopener noreferrer">${safe(link.label)}</a>`:''}<button type="button" class="button dark ds-cta" data-receipt-close>Entendido</button></section>`;
 target.querySelector('[data-receipt-close]').onclick=()=>paymentModal.close();
 openDialog(paymentModal);
 target.querySelector('#payment-title').focus();
}
function newPetRequest(designId){
 return {designId,firstName:state.name||[state.firstName,state.lastName].filter(Boolean).join(' '),email:state.email,phone:state.phone};
}
function showWhatsAppReceipt({url,popup,orderId,contents,pendingAttachments,preliminaryPrice,isPurchase}){
 try{if(popup&&!popup.closed)popup.location.replace(url)}catch{}
 showCommerceReceipt({
  ...whatsappFeedback({orderId,contents,pendingAttachments,preliminaryPrice,isPurchase}),
  link:{url,label:'Abrir WhatsApp'}
 });
}
function whatsappSelectionContents(variant,{name,email,phone}){
 const product=cartProductLabel({modelCode:state.kind,kind:products[state.kind].name});
 return [[product,state.catalogDesignName,sizeLabel(state.kind,state.size),variant.colorName||state.color].filter(Boolean).join(' · '),name&&`A nombre de ${name}`,email&&`Correo · ${email}`,phone&&`Teléfono · ${phone}`].filter(Boolean);
}
function preliminarySelectionPrice(variant,{personalized=currentPurchaseType()==='personalized',review=0}={}){
 const price=variantPriceForPurchase(variant,personalized);
 return Number.isInteger(price)?money(currentPrintPricing(price,review).total):'';
}
function updateCommerceNav(){const itemCount=cart.reduce((sum,item)=>sum+item.quantity,0),cartAvailable=Boolean(cart.length||giftCodeFromLink)||hasCartPurchase(catalogProducts,storefrontSettings),navigation=accountNavigationState(account);accountButton.innerHTML=navigation.authenticated?`<span class="account-initial" aria-hidden="true">${safe(navigation.label).slice(0,1).toUpperCase()}</span><span class="account-label">${safe(navigation.label)}</span>`:`<span class="account-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg></span><span class="account-label">${safe(navigation.label)}</span>`;accountButton.setAttribute('aria-label',navigation.ariaLabel);headerLogoutButton.hidden=!navigation.authenticated;headerLogoutButton.setAttribute('aria-label',navigation.authenticated?`Cerrar sesión de ${navigation.label}`:'Cerrar sesión');cartButton.innerHTML=`<svg class="cart-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-1 14H5L4 5Zm4 0a4 4 0 0 1 8 0"/></svg><b>${itemCount}</b>`;cartButton.hidden=!cartAvailable;cartButton.classList.toggle('has-items',itemCount>0)}
document.addEventListener('click',event=>{
 const button=event.target.closest('#custom-submit');
 if(!button||ideaRequestMethod()!=='whatsapp')return;
 if(publicRequestBusy){event.preventDefault();event.stopImmediatePropagation();return;}
 if(activePublicFlow&&!activePublicFlow.guardFinal(event))return;
 event.preventDefault();event.stopImmediatePropagation();
 const fields=['custom-idea','custom-name','custom-email','custom-phone'].map(id=>document.querySelector(`#${id}`));
 for(const field of fields)if(!field?.checkValidity()){field?.reportValidity();return}
 const popup=window.open('about:blank','droska-whatsapp'),release=lockStudioRequest();button.disabled=true;button.textContent='Abriendo WhatsApp…';
 (async()=>{try{state.customIdea=fields[0].value.trim();state.customName=fields[1].value.trim();state.customEmail=fields[2].value.trim();state.customPhone=fields[3].value.trim();const order=await createWhatsAppOrder({requestType:'creative',idea:state.customIdea,details:'El cliente adjuntará sus referencias directamente en WhatsApp.',customer:{name:state.customName,email:state.customEmail,phone:state.customPhone}});const message=buildWhatsAppPurchaseMessage({purchaseType:'personalized',productName:'Diseño personalizado',designName:state.catalogDesignName,personalization:[state.customIdea,'Adjuntaré mis imágenes de referencia en este chat.',`Solicitud #${order.orderId}`].filter(Boolean).join(' · '),customer:{name:state.customName,email:state.customEmail,phone:state.customPhone}}),url=whatsappPurchaseUrl(storefrontSettings.whatsapp_number,message);showWhatsAppReceipt({url,popup,orderId:order.orderId,contents:['Tu idea de diseño',`A nombre de ${state.customName}`,'Tus datos de contacto'],pendingAttachments:'tus imágenes de referencia si tienes'});}catch(error){popup?.close();showCommerceReceipt(unconfirmedRequestFeedback(error.message))}finally{button.innerHTML='Solicitar por WhatsApp <span aria-hidden="true">→</span>';release()}})()
},true);
const accountDate=value=>new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'short',year:'numeric'}).format(new Date(value));
async function signOutAccount(button){button.disabled=true;const {error}=await supabase.auth.signOut(localSignOutOptions);button.disabled=false;if(error)return toast(error.message,'error');account=null;updateCommerceNav();if(accountModal.open)renderAccount('register');toast('Sesión cerrada.')}
async function accountOrders(){
 const {id,email}=account;
 let {data,error}=await supabase.from('orders').select('id,source,price_snapshot,request_type,request_details,quote_message,quoted_total_clp,status,total_clp,shipping_clp,created_at,shipping_address,payment_confirmed_at,payment_confirmed_by,payment_instructions,payment_transfer_notice_at,archived_at,payments(provider,status,provider_payment_id),order_items(id,name_snapshot,print_sides,print_configuration,quantity,line_total_clp),order_status_history(id,status,note,created_at)').eq('user_id',id).order('created_at',{ascending:false});
 if(error){const fallback=await supabase.from('orders').select('id,source,price_snapshot,request_type,request_details,quote_message,quoted_total_clp,status,total_clp,shipping_clp,created_at,shipping_address,payment_confirmed_at,payment_confirmed_by,payment_instructions,payments(provider,status,provider_payment_id),order_items(id,name_snapshot,print_sides,print_configuration,quantity,line_total_clp),order_status_history(id,status,note,created_at)').eq('user_id',id).order('created_at',{ascending:false});data=fallback.data;error=fallback.error;(data||[]).forEach(order=>{order.payment_transfer_notice_supported=false})}else{(data||[]).forEach(order=>{order.payment_transfer_notice_supported=true})}
 const local=readLocal(LOCAL_DEMO_ORDERS_KEY,[]).filter(order=>String(order.shipping_address?.customer?.email||'').toLowerCase()===email.toLowerCase());
 if(error&&local.length===0)throw error;
 const visibleOrders=[...(data||[])].map(order=>{const paid=orderPaymentState(order)==='paid';const blockedUntilPayment=!paid&&['in_production','ready','ready_for_pickup','shipped','delivered'].includes(order.status);return blockedUntilPayment?{...order,status:'paid',payment_pending_confirmation:true,order_status_history:(order.order_status_history||[]).filter(item=>['draft','submitted','quoted','awaiting_deposit','deposit_paid','paid'].includes(item.status))}:order});
 return [...local,...visibleOrders].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
}
async function claimOrdersToAccount(){if(!account)return;try{const {data,error}=await supabase.functions.invoke('claim-orders');if(error||data?.error)throw error||new Error(data.error)}catch(error){console.error('No pudimos asociar los pedidos existentes',error);toast('No pudimos asociar tus solicitudes anteriores. Reintenta al abrir tu cuenta.','error')}}
function orderDestination(order){const address=order.shipping_address||{};if(address.fulfillment==='pickup')return 'Retiro coordinado';return [address.address,address.commune,address.region].filter(Boolean).join(', ')||'Dirección por confirmar'}
function accountOrderPaymentMarkup(order){
 if(order.archived_at)return '';
 const instructions=order.payment_instructions||{},transfer=instructions.transfer||{};
 const hasTransfer=Object.values(transfer).some(Boolean),paymentLink=instructions.mercado_pago_url;
 if(!hasTransfer&&!paymentLink)return '';
 const paymentState=orderPaymentState(order);
 const transferNotice=hasTransfer&&paymentState==='unpaid'?bankTransferWindowNotice(instructions.transfer_due_at):'';
 const showBankDetails=hasTransfer&&(!isBankTransferExpired(instructions.transfer_due_at)||paymentState!=='unpaid');
 const statusMessage={
  paid:'Tu pago fue confirmado. Ya podemos preparar tu pedido.',
  issue:'El pago presenta una reversa o mediación. Te contactaremos para resolverla antes de continuar.',
  review:'Recibimos información de tu pago. Administración lo está revisando.',
 }[paymentState]||'Debes pagar este monto para que podamos preparar tu pedido.';
 const bankFields=[
  ['Titular',transfer.holder],['Banco',transfer.bank],
  ['Cuenta',[transfer.account_type,transfer.account_number].filter(Boolean).join(' ')],
  ['RUT',transfer.rut],['Email',transfer.email],
 ];
 const details=showBankDetails?`<dl>${bankFields.filter(([,value])=>value).map(([label,value])=>`<div><dt>${label}</dt><dd>${safe(value)}</dd></div>`).join('')}</dl>`:'';
 let action='';
 if(hasTransfer&&order.payment_transfer_notice_supported===true){
  if(order.payment_transfer_notice_at&&paymentState==='review')action='<p class="account-order-payment-notice">Recibimos tu aviso de transferencia. Estamos verificando el abono.</p>';
  else if(paymentState==='unpaid')action=`<div class="account-order-payment-action"><button type="button" class="account-order-payment-link" data-notify-payment-transfer="${safe(order.id)}">Avisar que ya pagué</button></div>`;
 }
 return `<section class="account-order-payment" data-account-order-payment="${safe(order.id)}" aria-label="Datos de pago">
  <div class="account-order-payment-head"><span>Datos de pago</span><strong>${money(order.total_clp)}</strong></div>
  <p>${statusMessage}</p>
  ${transferNotice?`<p><strong>${safe(transferNotice)}</strong></p>`:''}
  ${details}${action}
  ${paymentLink&&paymentState==='unpaid'?`<a class="account-order-payment-link" href="${safe(paymentLink)}" target="_blank" rel="noreferrer">Pagar online</a>`:''}
 </section>`;
}
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-notify-payment-transfer]');
 if(!button||button.disabled)return;
 event.preventDefault();
 const orderId=button.dataset.notifyPaymentTransfer;
 button.disabled=true;button.textContent='Enviando aviso…';
 try{
  const {data,error}=await supabase.functions.invoke('notify-payment-transfer',{body:{orderId}});
  if(error||!data?.noticedAt)throw new Error(data?.error||await paymentFunctionError(error,'No pudimos enviar el aviso de transferencia.'));
  showCommerceReceipt({
   label:'Comprobante de aviso',title:'Aviso de transferencia recibido',reference:`Pedido #${orderId}`,
   message:'Recibimos tu aviso de transferencia. Droska revisará el pago.',
   nextStep:paymentConfirmationFollowUp()
  });
  void renderAccountOrders();
 }catch(error){button.disabled=false;button.textContent='Avisar que ya pagué';showCommerceReceipt({title:'No pudimos confirmar el aviso',reference:`Pedido #${orderId}`,message:error.message,nextStep:'Vuelve a «Mis pedidos» y reintenta el aviso de la transferencia que ya hiciste.',tone:'error'})}
});
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-pay-creative]');
 if(!button||button.disabled)return;
 const method=button.dataset.paymentMethod||'mercado_pago';
 button.disabled=true;
 button.textContent=method==='transfer'?'Preparando transferencia…':'Preparando pago…';
 try{
  const {data,error}=await supabase.functions.invoke('create-creative-payment',{body:{orderId:Number(button.dataset.payCreative),paymentMethod:method}});
  if(error||!data?.orderId)throw new Error(data?.error||await paymentFunctionError(error,'No pudimos iniciar el pago de la cotización. Intenta nuevamente.'));
  if(method==='transfer'){
   showTransferReceipt(data,{creative:true,contents:['Tu elección de pagar la cotización por transferencia bancaria']});
   await renderAccountOrders();
   return;
  }
  if(!data.initPoint)throw new Error('No recibimos el enlace de Mercado Pago. Intenta nuevamente.');
  window.location.assign(data.initPoint);
 }catch(error){button.disabled=false;button.textContent=method==='transfer'?'Transferencia bancaria':'Mercado Pago';showCommerceReceipt({title:'No pudimos iniciar el pago de la cotización',reference:`Solicitud #${button.dataset.payCreative}`,message:error.message,nextStep:'Actualiza «Mis pedidos» para revisar el estado de la cotización y las opciones de pago disponibles.',tone:'error'})}
});
function orderStepper(order){
 if(order.archived_at)return '<div class="account-order-archived-note">Pedido archivado · solo lectura</div>';
 const steps=orderSteps(order);
 const current=orderProgressIndex(order.status,order);
 return `<ol class="order-progress" style="--order-step-count:${steps.length}" aria-label="Avance del pedido">
  ${steps.map((step,index)=>`<li class="${index<current?'complete':index===current?'current':''}" ${index===current?'aria-current="step"':''}>
   <span aria-hidden="true">${index<current?'✓':index+1}</span>
   <strong>${safe(step.label)}</strong>
  </li>`).join('')}
 </ol>${accountOrderPaymentMarkup(order)}`;
}

function stopAccountOrdersWatch(){
 if(accountOrdersChannel){supabase.removeChannel(accountOrdersChannel);accountOrdersChannel=null}
}

function watchAccountOrders(){
 if(!account||accountOrdersChannel)return;
 accountOrdersChannel=supabase.channel(`account-orders-${account.id}`)
  .on('postgres_changes',{event:'UPDATE',schema:'public',table:'orders',filter:`user_id=eq.${account.id}`},()=>{
   if(accountModal.open)void renderAccountOrders();
  }).subscribe();
}

function accountOrderQuote(order,paymentState,creativeTransferAvailable){
 const hasQuote=order.status!=='submitted';
 const canPay=hasQuote&&!order.archived_at&&paymentState==='unpaid'&&!hasPendingMercadoPagoCharge(order)&&!order.payment_instructions?.transfer;
 const canTransfer=creativeTransferAvailable&&!order.payments?.some(payment=>payment.provider==='mercado_pago'&&payment.status==='pending');
 const heading=order.status==='quoted'?'Tu propuesta está lista':
  order.status==='awaiting_deposit'?(paymentState==='review'?'Pago en revisión':'Pago pendiente'):'Estamos revisando tu idea';
 const message=hasQuote?order.quote_message||'Revisa la cotización.':order.request_details||'Te contactaremos con una propuesta.';
 return `<section class="account-creative-quote">
  <strong>${heading}</strong><p>${safe(message)}</p>
  ${canPay?`<div class="account-creative-methods" role="group" aria-label="Elige cómo pagar la cotización">
   <button type="button" class="button dark" data-pay-creative="${safe(order.id)}" data-payment-method="mercado_pago">Mercado Pago · ${money(order.quoted_total_clp)}</button>
   ${canTransfer?`<button type="button" class="button dark" data-pay-creative="${safe(order.id)}" data-payment-method="transfer">Transferencia bancaria</button>`:''}
  </div><small>Confirma que el detalle incluya la entrega acordada antes de pagar.</small>`:''}
  ${accountOrderPaymentMarkup(order)}
 </section>`;
}

function accountOrderCard(order,creativeTransferAvailable,expanded){
 const followUp=accountOrderFollowUp(order);
 const paymentState=orderPaymentState(order);
 const creative=order.request_type==='creative';
 const showQuote=creative&&['submitted','quoted','awaiting_deposit'].includes(order.status);
 const title=creative?'Solicitud':'Pedido';
 const status=order.archived_at?'Archivado':orderStatusLabel(order.status,order);
 const history=[...order.order_status_history||[]].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));

 return `<article data-account-order="${safe(order.id)}" class="account-order${order.archived_at?' is-archived':''}">
  <div><span>${accountIcon('orders')}${title} #${safe(order.id)}${order.price_snapshot?.flow_type==='mixed'?' · Pedido combinado':''}</span>
   <strong>${creative&&order.status==='submitted'?'Por cotizar':money(order.total_clp)}</strong>
  </div>
  <div>
   <div class="account-order-states">
    <span class="account-order-status">${safe(status)}</span>
    <span class="account-payment-badge is-${paymentState}">${paymentStateLabels[paymentState]}</span>
   </div>
   <time datetime="${safe(order.created_at)}">${safe(accountDate(order.created_at))}</time>
  </div>
  ${showQuote?accountOrderQuote(order,paymentState,creativeTransferAvailable):orderStepper(order)}
  ${followUp?`<p>${safe(followUp)}</p>`:''}
  <p>${creative?'Solicitud de diseño personalizado':safe(orderDestination(order))} · ${safe(orderTypeLabel(order))}</p>
  <details ${expanded?'open':''}>
   <summary>Ver detalle e historial <b aria-hidden="true">+</b></summary>
   <div>${(order.order_items||[]).map(item=>`<span>
    <span><strong>${safe(item.name_snapshot)}</strong><small>${safe(printConfigurationLabel(item.print_configuration,item.print_sides))} · ${item.quantity} ${item.quantity===1?'unidad':'unidades'}</small></span>
    <b>${money(item.line_total_clp)}</b>
   </span>`).join('')||'<small>Sin productos asociados.</small>'}</div>
   ${history.length?`<ul class="account-order-history">${history.map(item=>`<li>
    <strong>${safe(orderStatusLabel(item.status,order))}</strong>
    <time datetime="${safe(item.created_at)}">${safe(accountDate(item.created_at))}</time>
   </li>`).join('')}</ul>`:''}
  </details>
  ${accountOrderHelp(order)}
 </article>`;
}
let accountOrderView=null;

function mountAccountOrders(panel){
 panel.innerHTML=`<div class="account-toolbar">
  <div class="account-toolbar-top">
   <label class="account-search"><span>${accountIcon('search')}Buscar pedidos</span><input type="search" placeholder="Número o nombre del producto"></label>
   <button type="button" class="account-action" id="account-refresh-orders">${accountIcon('refresh')}Actualizar</button>
  </div>
  <div class="account-filter" role="group" aria-label="Filtrar pedidos">
   <button type="button" data-orders-filter="all" aria-pressed="true">Todos</button>
   <button type="button" data-orders-filter="current" aria-pressed="false">En curso</button>
   <button type="button" data-orders-filter="history" aria-pressed="false">Historial</button>
  </div>
 </div><div class="account-order-results"><div class="account-loading"><span></span>Cargando pedidos…</div></div>`;
 const view={
  panel,results:panel.querySelector('.account-order-results'),search:panel.querySelector('input'),
  refresh:panel.querySelector('#account-refresh-orders'),filter:'all',orders:null,request:0,expanded:new Set(),
 };
 accountOrderView=view;
 view.search.oninput=()=>{if(view.orders)renderAccountOrderResults(view)};
 view.refresh.onclick=()=>renderAccountOrders();
 panel.querySelectorAll('[data-orders-filter]').forEach(button=>button.onclick=()=>{
  view.filter=button.dataset.ordersFilter;
  for(const option of panel.querySelectorAll('[data-orders-filter]'))option.setAttribute('aria-pressed',String(option===button));
  if(view.orders)renderAccountOrderResults(view);
 });
 void renderAccountOrders();
}

function announceAccount(message){
 const status=document.querySelector('#account-content .account-announcement');
 if(status)status.textContent=message;
}

function accountOrderHelp(order){
 const reference=`${order.request_type==='creative'?'solicitud':'pedido'} #${order.id}`;
 const message=`Hola, necesito ayuda con mi ${reference} de Droska.`;
 const whatsapp=storefrontSettings.whatsapp_number;
 const email=storefrontSettings.support_email;
 const href=whatsapp?whatsappPurchaseUrl(whatsapp,message):email?`mailto:${email}?subject=${encodeURIComponent(message)}`:'';
 if(!href)return '';
 return `<div class="account-actions"><a class="account-action" href="${safe(href)}" ${whatsapp?'target="_blank" rel="noopener"':''}>
  ${accountIcon('help')}Pedir ayuda<span class="account-announcement"> con ${safe(reference)}</span>
 </a></div>`;
}

function renderAccountOrderResults(view){
 const focused=document.activeElement;
 const focusedOrder=focused?.closest('[data-account-order]');
 const ref=view.results.contains(focusedOrder)?focusedOrder.dataset.accountOrder:'';
 const focusedLink=focused?.getAttribute('href');
 for(const element of view.results.querySelectorAll('[data-account-order]')){
  if(element.querySelector('details').open)view.expanded.add(element.dataset.accountOrder);
  else view.expanded.delete(element.dataset.accountOrder);
 }
 const orders=filterAccountOrders(view.orders,view.filter,view.search.value);
 if(!view.orders.length){
  view.results.innerHTML=accountEmpty('orders','Aún no tienes pedidos.','Cuando hagas una compra, podrás seguirla desde aquí.',
    '<button type="button" class="account-action" id="account-start-order">Explorar diseños</button>');
  view.results.querySelector('#account-start-order').onclick=()=>{accountModal.close();location.hash='catalogo'};
 }else if(!orders.length){
  view.results.innerHTML=accountEmpty('search','No encontramos pedidos.','Prueba con otro número o nombre de producto, o cambia el filtro.');
 }else{
  view.results.innerHTML=`<div class="account-orders">${orders.map(order=>accountOrderCard(order,view.creativeTransferAvailable,view.expanded.has(String(order.id)))).join('')}</div>`;
 }
 announceAccount(`${orders.length} ${orders.length===1?'pedido encontrado':'pedidos encontrados'}`);
 if(ref){
  const updated=[...view.results.querySelectorAll('[data-account-order]')].find(element=>element.dataset.accountOrder===ref);
  const link=focusedLink&&[...updated?.querySelectorAll('a')||[]].find(element=>element.getAttribute('href')===focusedLink);
  (link||updated?.querySelector('summary')||view.refresh).focus({preventScroll:true});
 }
}

async function renderAccountOrders(){
 const view=accountOrderView;
 if(!view?.panel.isConnected||!account)return;
 const {panel,refresh}=view,request=++view.request;
 const current=()=>accountOrderView===view&&panel.isConnected&&request===view.request;
 refresh.disabled=true;
 panel.setAttribute('aria-busy','true');
 try{
  const orders=await accountOrders();
  let creativeTransferAvailable=false;
  if(orders.some(order=>order.request_type==='creative'&&['quoted','awaiting_deposit'].includes(order.status))){
   try{const {data,error}=await supabase.functions.invoke('create-payment-preference',{method:'GET'});creativeTransferAvailable=!error&&data?.bankTransferAvailable===true}catch{}
  }
  if(!current())return;
  view.orders=orders;
  view.creativeTransferAvailable=creativeTransferAvailable;
  renderAccountOrderResults(view);
  if(accountModal.open&&!accountOrdersChannel)watchAccountOrders();
 }catch(error){
  if(!current())return;
  console.error(error);
  if(view.orders)announceAccount('No pudimos actualizar tus pedidos. Intenta nuevamente.');
  else{
   view.results.innerHTML=accountEmpty('orders','No pudimos cargar tus pedidos.','Revisa tu conexión y vuelve a intentarlo.',
    '<button type="button" class="account-action" id="retry-account-orders">Reintentar</button>');
   view.results.querySelector('#retry-account-orders').onclick=()=>renderAccountOrders();
  }
 }finally{
  if(current()){refresh.disabled=false;panel.removeAttribute('aria-busy')}
 }
}
async function accountProfile(){
 const fields='id,full_name,phone,region,commune,address,address_extra,delivery_notes';
 let {data,error}=await supabase.from('profiles').select(fields).eq('id',account.id).maybeSingle();
 if(error){const fallback=await supabase.from('profiles').select('id,full_name,phone').eq('id',account.id).maybeSingle();data=fallback.data;error=fallback.error}
 if(error)throw error;
 const {data:{user}}=await supabase.auth.getUser();const saved=user?.user_metadata?.customer_profile||{};
 return {full_name:data?.full_name||account.name,phone:data?.phone||saved.phone||state.phone,region:data?.region||saved.region||state.region,commune:data?.commune||saved.commune||state.commune,address:data?.address||saved.address||state.address,address_extra:data?.address_extra||saved.address_extra||state.addressExtra,delivery_notes:data?.delivery_notes||saved.delivery_notes||state.deliveryNotes};
}
let accountDataDisclosure=null;
async function renderAccountData(){
 accountDataDisclosure?.destroy();accountDataDisclosure=null;
 const panel=document.querySelector('#account-panel');
 try{const profile=await accountProfile();if(!panel?.isConnected)return;panel.innerHTML=`<form class="account-data-form" id="account-data-form"><fieldset><legend>Información</legend><label>Nombre completo<input class="ds-field" name="full_name" autocomplete="name" required value="${safe(profile.full_name)}"></label><div class="account-email-field"><span class="account-field-label">Email de acceso</span><div class="account-readonly-value" aria-label="Email de acceso: ${safe(account.email)}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><span>${safe(account.email)}</span></div><small>Este correo identifica tu cuenta y no se puede cambiar aquí.</small></div><label>Teléfono${phoneFieldHtml('account-phone',profile.phone,'phone')}</label></fieldset><fieldset><legend>Dirección de despacho</legend><label>Región${regionFilterHtml(profile.region,'account-region')}</label><label>Comuna<input class="ds-field" name="commune" autocomplete="address-level2" value="${safe(profile.commune)}"></label><label>Dirección<input class="ds-field" name="address" autocomplete="street-address" value="${safe(profile.address)}"></label><label>Depto., casa u oficina <span>Opcional</span><input class="ds-field" name="address_extra" autocomplete="address-line2" value="${safe(profile.address_extra)}"></label><label>Indicaciones <span>Opcional</span><textarea class="ds-field" name="delivery_notes">${safe(profile.delivery_notes)}</textarea></label></fieldset><button class="button dark commerce-wide" type="submit">Guardar mis datos</button></form>`;
 const phone=panel.querySelector('#account-phone');if(phone)phone.oninput=()=>{phone.value=formatChilePhoneLocal(phone.value)};const form=panel.querySelector('#account-data-form');accountDataDisclosure=mountAccountDataDisclosure({form,regions:chileRegions,communesForRegion,samePlace});setupRegionFilter(panel.querySelector('#account-region'),(value,committed)=>{if(committed)form.elements.region.dispatchEvent(new Event('change',{bubbles:true}))});form.onsubmit=async event=>{if(!accountDataDisclosure.guardSubmit(event))return;try{await saveAccountData(event)}catch(error){console.error(error);toast('No pudimos guardar tus datos. Intenta nuevamente.','error')}finally{const button=form.querySelector('[type="submit"]');button.textContent='Guardar mis datos';accountDataDisclosure?.setBusy(false)}}}
 catch(error){console.error(error);if(panel?.isConnected)panel.innerHTML='<section class="account-empty error"><strong>No pudimos cargar tus datos.</strong><p>Intenta nuevamente en unos minutos.</p></section>'}
}
async function saveAccountData(event){
 event.preventDefault();const form=event.currentTarget,button=form.querySelector('[type="submit"]'),values=accountDataDisclosure.serialize(),payload={full_name:String(values.get('full_name')).trim(),phone:fullChilePhone(values.get('phone')),region:String(values.get('region')).trim(),commune:String(values.get('commune')).trim(),address:String(values.get('address')).trim(),address_extra:String(values.get('address_extra')).trim(),delivery_notes:String(values.get('delivery_notes')).trim(),updated_at:new Date().toISOString()};accountDataDisclosure.setBusy(true);button.disabled=true;button.textContent='Guardando…';
 let {error}=await supabase.from('profiles').update(payload).eq('id',account.id).select('id').maybeSingle();
 if(error)({error}=await supabase.from('profiles').update({full_name:payload.full_name,phone:payload.phone,updated_at:payload.updated_at}).eq('id',account.id).select('id').maybeSingle());
 const {error:metadataError}=await supabase.auth.updateUser({data:{full_name:payload.full_name,customer_profile:{phone:payload.phone,region:payload.region,commune:payload.commune,address:payload.address,address_extra:payload.address_extra,delivery_notes:payload.delivery_notes}}});button.disabled=false;button.textContent='Guardar mis datos';if(error||metadataError)return toast('No pudimos guardar tus datos. Intenta nuevamente.','error');
 account.name=payload.full_name||account.name;const parts=payload.full_name.split(/\s+/).filter(Boolean);account.givenName=parts[0]||account.givenName;Object.assign(state,{firstName:parts[0]||'',lastName:parts.slice(1).join(' '),name:payload.full_name,phone:payload.phone,region:payload.region,commune:payload.commune,address:payload.address,addressExtra:payload.address_extra,deliveryNotes:payload.delivery_notes});storeCustomerDetails();updateCommerceNav();toast('Tus datos quedaron guardados.');renderAccountDashboard('data')
}
function mountAccountCoupons(panel){
 const credit=cartGiftCredit();
 const userId=account.id;
 panel.innerHTML=`<div class="account-coupon-panel">
  <section class="account-coupon-tools">
   <h4>¿Recibiste un código?</h4>
   <p class="account-compact-copy">${credit?'Tienes una gift card de '+money(credit.value)+' precargada en el carro.':'Consulta el monto de una gift card y agrégala al carro. Los cupones de descuento se ingresan al pagar.'}</p>
   <div class="account-actions">
    <a class="account-action" href="#gift-card" data-gift-path="activate">${accountIcon('coupons')}Consultar gift card</a>
    <a class="account-action" href="#gift-card" data-gift-path="create">${accountIcon('gift')}Crear gift card</a>
    ${credit||cart.length?`<button type="button" class="account-action" data-account-open-cart>${accountIcon('cart')}Ver carro</button>`:''}
   </div>
  </section>
  <h4>Gift cards que compraste</h4>
  <div class="account-gift-list" aria-busy="true"><div class="account-loading"><span></span>Cargando gift cards…</div></div>
  <p id="account-gift-feedback" class="account-compact-copy" role="status" hidden></p>
  <button type="button" class="account-action" id="account-more-gifts" hidden>Ver más</button>
  <section id="account-coupon-history" hidden></section>
 </div>`;
 const list=panel.querySelector('.account-gift-list');
 const feedback=panel.querySelector('#account-gift-feedback');
 const more=panel.querySelector('#account-more-gifts');
 let offset=0;
 let count=0;
 const notify=message=>{feedback.hidden=!message;feedback.textContent=message};
 async function load(){
  if(more.disabled)return;
  more.disabled=true;
  list.setAttribute('aria-busy','true');
  try{
   const {data,error}=await supabase.functions.invoke('gift-cards',{body:{action:'account',offset}});
   if(error||!Array.isArray(data?.cards))throw new Error(await paymentFunctionError(error,'No pudimos cargar tus gift cards. Intenta nuevamente.'));
   if(!panel.isConnected)return;
   if(!count)list.replaceChildren();
   list.insertAdjacentHTML('beforeend',data.cards.map(gift=>accountGiftMarkup(gift,money,safe)).join(''));
   count+=data.cards.length;
   const next=data.nextOffset;
   more.hidden=next==null;
   more.textContent='Ver más';
   if(!count&&next==null)list.innerHTML=accountEmpty('gift','Aún no tienes compras de gift cards.','Las gift cards pagadas con el correo de tu cuenta aparecerán aquí.');
   if(next!=null)offset=next;
   notify('');
  }catch(error){
   if(!panel.isConnected)return;
   if(!count)list.innerHTML=accountEmpty('gift','No pudimos cargar tus gift cards.','Intenta nuevamente para consultar tus compras.');
   else notify(error.message);
   more.hidden=false;
   more.textContent='Reintentar';
  }finally{
   if(panel.isConnected){list.removeAttribute('aria-busy');more.disabled=false}
  }
 }
 more.onclick=load;
 panel.querySelector('[data-account-open-cart]')?.addEventListener('click',()=>cartButton.click());
 list.addEventListener('click',async event=>{
  const button=event.target.closest('[data-copy-gift],[data-use-gift]');
  if(!button||button.disabled)return;
  if(button.dataset.copyGift){
   try{
    await navigator.clipboard.writeText(button.dataset.copyGift);
    if(panel.isConnected){
     const icon=button.querySelector('svg');
     button.replaceChildren(icon,'Código copiado');
     announceAccount('Código de gift card copiado.');
    }
   }catch{
    const code=button.closest('article').querySelector('code');
    const range=document.createRange();
    range.selectNodeContents(code);
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    announceAccount('Código seleccionado. Usa el comando de copiar de tu dispositivo.');
   }
   return;
  }
  button.disabled=true;
  notify('');
  try{
   const {data,error}=await supabase.functions.invoke('gift-cards',{body:{action:'lookup',code:button.dataset.useGift}});
   if(error||!data?.code)throw new Error(await paymentFunctionError(error,'La gift card no está disponible. Intenta nuevamente.'));
   if(!panel.isConnected||account?.id!==userId)return;
   setCartGiftCredit({...data,accountId:userId});
   cartButton.click();
  }catch(error){
   if(panel.isConnected)notify(error.message)
  }finally{button.disabled=false}
 });
 void load();
 void loadAccountCouponHistory(panel,userId);
}

async function loadAccountCouponHistory(panel,userId){
 const {data,error}=await supabase.from('orders').select('id,coupon_code')
  .eq('user_id',userId).not('coupon_code','is',null).neq('status','draft')
  .order('created_at',{ascending:false}).limit(10);
 if(error||!panel.isConnected||!data?.length)return;
 const history=panel.querySelector('#account-coupon-history');
 history.innerHTML=`<h4>Códigos en tus pedidos recientes</h4><ul class="account-coupon-history">${data.map(order=>`<li>
  <code>${safe(order.coupon_code)}</code><small>Pedido #${safe(order.id)}</small>
 </li>`).join('')}</ul>`;
 history.hidden=false;
}
function showAccountSection(section){
 const workspace=document.querySelector('#account-content .account-workspace');
 if(!workspace||!Object.hasOwn(accountSections,section))return;
 const navigation=workspace.querySelector('.account-sections');
 if(navigation.querySelector('.active')?.dataset.accountSection===section)return;
 stopAccountOrdersWatch();
 accountDataDisclosure?.destroy();
 accountDataDisclosure=null;
 accountOrderView=null;
 for(const button of navigation.querySelectorAll('[data-account-section]')){
  const active=button.dataset.accountSection===section;
  button.classList.toggle('active',active);
  if(active)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
 const main=workspace.querySelector('.account-workspace-main');
 main.innerHTML=accountSectionMarkup(section);
 document.querySelector('#account-content').scrollTop=0;
 const panel=main.querySelector('#account-panel');
 if(section==='data'){
  panel.innerHTML='<div class="account-loading"><span></span>Cargando tus datos…</div>';
  void renderAccountData();
 }else if(section==='coupons')mountAccountCoupons(panel);
 else mountAccountOrders(panel);
}
function renderAccountDashboard(section='orders'){
 const content=document.querySelector('#account-content');
 document.querySelector('#account-title').textContent=`Hola, ${account.givenName||account.name.split(' ')[0]}.`;
 content.innerHTML=accountDashboardShell(account,safe);
 content.querySelectorAll('[data-account-section]').forEach(button=>button.onclick=()=>showAccountSection(button.dataset.accountSection));
 content.querySelector('#logout-account').onclick=event=>signOutAccount(event.currentTarget);
 showAccountSection(section);
}
function storefrontOAuthMarkup(){
 return `<p class="account-social-status" data-oauth-feedback role="alert" hidden></p>
 <div class="account-social" role="group" aria-label="Accesos con Google y Apple" ${import.meta.env.DEV?'':'hidden'}>
  ${Object.entries(storefrontOAuthProviders).map(([provider,name])=>`<button type="button" data-storefront-oauth="${provider}" disabled>
   <span class="account-social-logo"><img src="/auth-${provider}.png" alt="" width="36" height="36"></span>
   Continuar con ${name}
  </button>`).join('')}
  <p class="account-social-status" data-oauth-availability role="status">Consultando opciones de acceso…</p>
  <span class="account-social-divider">o con tu correo</span>
 </div>`;
}

function showStorefrontOAuthFeedback(message){
 const feedback=accountModal.querySelector('[data-oauth-feedback]');
 if(feedback){feedback.textContent=message;feedback.hidden=!message}
}

function bindStorefrontOAuth(){
 const group=accountModal.querySelector('.account-social');
 const controls=[...group.querySelectorAll('[data-storefront-oauth]')];
 const status=group.querySelector('[data-oauth-availability]');
 let enabled=[];
 let starting=false;
 function syncControls(){
  controls.forEach(button=>{
   const available=enabled.includes(button.dataset.storefrontOauth);
   button.hidden=!import.meta.env.DEV&&!available;
   button.disabled=starting||!available;
  });
 }
 void loadStorefrontOAuthProviders().then(providers=>{
  if(!group.isConnected)return;
  enabled=providers;
  syncControls();
  group.hidden=!import.meta.env.DEV&&!providers.length;
  status.hidden=!import.meta.env.DEV||providers.length===controls.length;
  status.textContent=providers.length?'También puedes continuar con tu correo.':'El acceso con correo está disponible.';
 }).catch(()=>{
  if(group.isConnected)status.textContent='Puedes usar tu correo mientras volvemos a consultar Google y Apple.';
 });

 controls.forEach(button=>button.onclick=async()=>{
  const provider=button.dataset.storefrontOauth;
  if(starting||!enabled.includes(provider))return;
  starting=true;
  syncControls();
  showStorefrontOAuthFeedback('');
  status.hidden=false;
  status.textContent=`Abriendo ${storefrontOAuthProviders[provider]}…`;
  const reset=()=>{
   if(!group.isConnected)return;
   starting=false;
   syncControls();
   status.hidden=true;
  };
  window.addEventListener('pageshow',reset,{once:true});
  try{
   await startStorefrontOAuth(provider,AUTH_ACCOUNT_REDIRECT,resumeCheckoutAfterAuth?'checkout':'account');
  }catch(error){
   window.removeEventListener('pageshow',reset);
   if(!group.isConnected)return;
   reset();
   showStorefrontOAuthFeedback(error.message);
   button.focus();
  }
 });
}
function renderAccount(mode='login',pendingEmail=''){
 if(mode==='confirmed'&&account){
  const title=document.querySelector('#account-title');
  title.textContent='¡Correo confirmado!';
  document.querySelector('#account-content').innerHTML=`<section class="account-confirmation">
   <span class="account-confirmation-icon" aria-hidden="true">✓</span>
   <p>Tu cuenta Droska ya está activa.</p>
  </section><div class="account-confirmation-actions">
   <button type="button" class="button dark commerce-wide ds-cta" id="confirmed-account">Ir a mi cuenta</button>
  </div>`;
  document.querySelector('#confirmed-account').onclick=()=>{renderAccount('orders');title.focus()};
  return;
 }
 if(mode==='forgot'){document.querySelector('#account-title').textContent='Recupera tu contraseña.';document.querySelector('#account-content').innerHTML=`<p class="commerce-copy">Te enviaremos un enlace seguro para crear una contraseña nueva.</p><form id="password-recovery-form" class="account-form"><label>Email<input class="ds-field" name="email" required type="email" autocomplete="email" placeholder="tu@email.com" value="${safe(pendingEmail||state.email)}"></label><button class="button dark commerce-wide ds-cta" type="submit">Enviar enlace</button></form><button type="button" class="commerce-switch" id="account-switch">Volver a iniciar sesión</button><small class="commerce-note">Por seguridad, el enlace tendrá una vigencia limitada.</small>`;document.querySelector('#account-switch').onclick=()=>renderAccount('login');document.querySelector('#password-recovery-form').onsubmit=async event=>{event.preventDefault();const form=event.currentTarget,email=String(new FormData(form).get('email')).trim(),submit=form.querySelector('[type="submit"]');submit.disabled=true;submit.textContent='Enviando…';const {error}=await authWithCaptcha(captchaToken=>supabase.auth.resetPasswordForEmail(email,{redirectTo:`${AUTH_REDIRECT_URL}/?panel=account`,captchaToken}));submit.disabled=false;submit.textContent='Enviar enlace';if(error)return toast(authErrorMessage(error),'error');state.email=state.email||email;document.querySelector('#account-title').textContent='Revisa tu correo.';document.querySelector('#account-content').innerHTML=`<p class="commerce-copy">Si existe una cuenta para <strong>${safe(email)}</strong>, recibirás un enlace para cambiar tu contraseña.</p><button type="button" class="button dark commerce-wide ds-cta" id="recovery-back">Volver a ingresar</button>`;document.querySelector('#recovery-back').onclick=()=>renderAccount('login',email)};return}
 if(mode==='update-password'){document.querySelector('#account-title').textContent='Crea una contraseña nueva.';document.querySelector('#account-content').innerHTML='<p class="commerce-copy">Elige una contraseña de al menos 6 caracteres.</p><form id="password-update-form" class="account-form"><label>Nueva contraseña<input class="ds-field" name="password" required type="password" minlength="6" autocomplete="new-password" placeholder="Mínimo 6 caracteres"></label><button class="button dark commerce-wide ds-cta" type="submit">Guardar contraseña</button></form>';document.querySelector('#password-update-form').onsubmit=async event=>{event.preventDefault();const form=event.currentTarget,password=String(new FormData(form).get('password')),submit=form.querySelector('[type="submit"]');submit.disabled=true;submit.textContent='Guardando…';const {error}=await supabase.auth.updateUser({password});submit.disabled=false;submit.textContent='Guardar contraseña';if(error)return toast(error.message);toast('Contraseña actualizada.');accountModal.close();};return}
 if(account){renderAccountDashboard(Object.hasOwn(accountSections,mode)?mode:'orders');return}
 if(mode==='expired'){
  document.querySelector('#account-title').textContent='Tu enlace venció.';
  document.querySelector('#account-content').innerHTML=`<section class="account-confirmation account-expired" aria-labelledby="expired-confirmation-title"><span class="account-confirmation-icon" aria-hidden="true">!</span><h3 id="expired-confirmation-title">No necesitas crear otra cuenta.</h3><p>El enlace de confirmación caducó por seguridad. Escribe el correo con el que te registraste y te enviaremos uno nuevo.</p><form id="expired-confirmation-form" class="account-form"><label for="expired-confirmation-email">Email<input id="expired-confirmation-email" class="ds-field" name="email" required type="email" autocomplete="email" placeholder="tu@email.com" value="${safe(pendingEmail||state.email)}"></label><button type="submit" class="button dark commerce-wide ds-cta">Enviar nuevo enlace</button></form><small>Si no lo encuentras, revisa también tu carpeta de spam.</small></section><button type="button" class="commerce-switch" id="account-switch">Volver a iniciar sesión</button>`;
  document.querySelector('#account-switch').onclick=()=>renderAccount('login',pendingEmail);
  document.querySelector('#expired-confirmation-form').onsubmit=async event=>{event.preventDefault();const form=event.currentTarget,email=String(new FormData(form).get('email')).trim(),button=form.querySelector('[type="submit"]');button.disabled=true;button.textContent='Enviando…';const {error}=await authWithCaptcha(captchaToken=>supabase.auth.resend({type:'signup',email,options:{emailRedirectTo:AUTH_ACCOUNT_REDIRECT,captchaToken}}));button.disabled=false;button.textContent='Enviar nuevo enlace';if(error)return toast(authErrorMessage(error),'error');state.email=email;storeCustomerDetails();document.querySelector('#account-title').textContent='Revisa tu correo.';document.querySelector('#account-content').innerHTML=`<p class="commerce-copy">Te enviamos un nuevo enlace de confirmación a <strong>${safe(email)}</strong>. No necesitas registrarte otra vez.</p><button type="button" class="button dark commerce-wide ds-cta" id="expired-back">Volver a ingresar</button>`;document.querySelector('#expired-back').onclick=()=>renderAccount('login',email)};
  return;
 }
 if(mode==='confirm'){document.querySelector('#account-title').textContent='Revisa tu correo.';document.querySelector('#account-content').innerHTML=`<section class="account-confirmation" aria-label="Confirmación de cuenta"><span class="account-confirmation-icon" aria-hidden="true">✓</span><p>Para activar tu cuenta, abre el enlace que enviamos a:</p><strong class="account-confirmation-email">${safe(pendingEmail)}</strong><small>El enlace vence por seguridad. Revisa también tu carpeta de spam.</small></section><div class="account-confirmation-actions"><button type="button" class="button dark commerce-wide ds-cta" id="resend-confirmation">Reenviar enlace</button><button type="button" class="commerce-switch" id="account-switch">Ya confirmé mi cuenta · Ingresar</button></div>`;document.querySelector('#account-switch').onclick=()=>renderAccount('login');document.querySelector('#resend-confirmation').onclick=async event=>{const button=event.currentTarget;button.disabled=true;button.textContent='Enviando…';const {error}=await authWithCaptcha(captchaToken=>supabase.auth.resend({type:'signup',email:pendingEmail,options:{emailRedirectTo:AUTH_ACCOUNT_REDIRECT,captchaToken}}));button.disabled=false;button.textContent='Reenviar enlace';if(error)return toast(authErrorMessage(error),'error');toast('Te enviamos un nuevo enlace de confirmación.');return};return}
 const isRegister=mode==='register',suggestedName=[state.firstName,state.lastName].filter(Boolean).join(' ');document.querySelector('#account-title').textContent=isRegister?'Crea tu cuenta.':'Qué bueno verte.';document.querySelector('#account-content').innerHTML=`<p class="commerce-copy">${isRegister?'Tus datos de contacto y despacho quedarán precargados para tu próxima compra.':'Ingresa para recuperar tus datos y avanzar más rápido.'}</p>${storefrontOAuthMarkup()}<form id="account-form" class="account-form">${isRegister?`<label>Nombre completo<input class="ds-field" name="name" required autocomplete="name" placeholder="Cómo te llamas" value="${safe(suggestedName)}"></label>`:''}<label>Email<input class="ds-field" name="email" required type="email" autocomplete="email" placeholder="tu@email.com" value="${safe(state.email)}"></label><label>Contraseña<input class="ds-field" name="password" required type="password" minlength="6" autocomplete="${isRegister?'new-password':'current-password'}" placeholder="Mínimo 6 caracteres"></label>${isRegister?'':'<button type="button" class="account-forgot" id="account-forgot">Olvidé mi contraseña</button>'}<button class="button dark commerce-wide ds-cta" type="submit">${isRegister?'Crear mi cuenta':'Ingresar'}</button></form><button type="button" class="commerce-switch" id="account-switch">${isRegister?'Ya tengo cuenta · Ingresar':'¿Primera vez por aquí? · Crear cuenta'}</button>`;
 bindStorefrontOAuth();
 document.querySelector('#account-switch').onclick=()=>renderAccount(isRegister?'login':'register');
 document.querySelector('#account-forgot')?.addEventListener('click',()=>renderAccount('forgot',document.querySelector('#account-form [name="email"]')?.value));
 document.querySelector('#account-form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,data=new FormData(form),email=String(data.get('email')).trim(),password=String(data.get('password')),name=isRegister?String(data.get('name')).trim():'';const submit=form.querySelector('[type="submit"]');submit.disabled=true;submit.textContent='Un momento…';const customerProfile={phone:state.phone,region:state.region,commune:state.commune,address:state.address,address_extra:state.addressExtra,delivery_notes:state.deliveryNotes};const result=isRegister?await authWithCaptcha(captchaToken=>supabase.auth.signUp({email,password,options:{data:{full_name:name,customer_profile:customerProfile},emailRedirectTo:AUTH_ACCOUNT_REDIRECT,captchaToken}})):await authWithCaptcha(captchaToken=>supabase.auth.signInWithPassword({email,password,options:{captchaToken}}));submit.disabled=false;submit.textContent=isRegister?'Crear mi cuenta':'Ingresar';if(result.error){console.error('Supabase Auth error',result.error);return toast(authErrorMessage(result.error),'error')}state.email=state.email||email;if(isRegister&&name)state.firstName=state.firstName||name.split(' ')[0];if(!result.data.session){renderAccount('confirm',email);return}account=accountFromUser(result.data.user);state.checkoutAsGuest=false;await claimOrdersToAccount();await hydrateCheckoutFromProfile();updateCommerceNav();accountModal.close();toast(`Listo, ${account.name.split(' ')[0]}. Tu sesión está activa.`);if(resumeCheckoutAfterAuth){resumeCheckoutAfterAuth=false;beginCheckout();return}if(studio.open&&state.step===3)renderStep();if(resumeIdeaAfterAuth){resumeIdeaAfterAuth=false;openStudio('ready')}};
}
function closeCartDrawer(next){cartModal.classList.add('is-closing');window.setTimeout(()=>{cartModal.classList.remove('is-closing');cartModal.close();next?.()},450)}
cartModal.addEventListener('cancel',event=>{event.preventDefault();closeCartDrawer()});
function cartTotal(){return cart.reduce((sum,item)=>sum+item.price*item.quantity,0)}
async function hydrateCheckoutFromProfile(){if(!account)return;try{const profile=await accountProfile(),parts=String(profile.full_name||account.name).split(/\s+/).filter(Boolean);Object.assign(state,{firstName:parts[0]||state.firstName,lastName:parts.slice(1).join(' ')||state.lastName,email:account.email||state.email,phone:profile.phone||state.phone,region:profile.region||state.region,commune:profile.commune||state.commune,address:profile.address||state.address,addressExtra:profile.address_extra||state.addressExtra,deliveryNotes:profile.delivery_notes||state.deliveryNotes});storeCustomerDetails()}catch(error){console.error(error)}}
async function beginCheckout(asGuest=false){
 if(isGiftCheckout()&&(cart.some(item=>item.modelCode==='body')||cart.reduce((sum,item)=>sum+item.quantity,0)>GIFT_LIMIT))
  return toast('El pedido de regalo admite de 1 a 4 poleras o totebags. Ajusta tu carro para continuar.','error');
 if(giftCoupon)clearCheckoutCoupon();
 if(!await loadProductPrices())return toast('No pudimos consultar las variantes actuales. Intenta nuevamente.','error');
 for(const item of cart){
  const design=catalogDesigns.find(candidate=>candidate.id===item.catalogDesignSlug)||null;
  if(item.catalogDesignSlug&&!design)return toast('Un diseño del carro ya no está disponible. Quítalo y vuelve a elegirlo antes de pagar.','error');
  if(design&&!designForProduct(design,modelProductSlug(item.modelCode)))return toast('El diseño ya no está disponible para ese producto. Quítalo y vuelve a elegirlo.','error');
  const selected=resolveExactVariant(variantRows,item.modelCode,item.size,item.color,catalogDesignForVariantSelection(design,Boolean(item.catalogDesignCustomerImage)));
  if(!selected.variant)return toast('Un producto del carro ya no está disponible en ese color o talla. Quítalo y vuelve a elegirlo antes de pagar.','error');
  item.variantId=selected.variant.id;
 }
 normalizeCartPrices();
 saveLocal(CART_KEY,cart);
 publicFlowStates.delete('checkout');
 if(state.catalogDesignCustomerImage){
  Object.assign(state,{catalogDesignCustomerImage:false,catalogDesignPurchaseMode:'base',catalogDesign:null,catalogDesignSlug:null,catalogDesignName:null});
 }
 state.mode='ready';state.checkoutAsGuest=!account&&asGuest;
 if(account)await hydrateCheckoutFromProfile();
 if(isGiftCheckout()||giftNeedsDelivery()){
  state.fulfillment='delivery';
  for(const key of addressKeys)state[key]=giftCheckoutAddress?.[key]||'';
 }else if(giftCheckoutAddress){
  const personal=loadSavedData(CUSTOMER_DETAILS_KEY)||{};
  for(const key of addressKeys)state[key]=personal[key]||'';
 }
 state.editingContact=!(state.firstName&&state.lastName&&state.email&&state.phone);state.shippingQuote=null;recalculateShippingQuote();state.step=3;if(!studio.open)openDialog(studio);renderStep();faceSelectedSide()
}
function catalogPreviewForCart(slug,kind='basic'){const source=catalogDesigns.find(item=>item.id===slug),design=source&&designForProduct(source,modelProductSlug(kind));return design?artworkUrl(design):''}
async function cartPreviewPng(file,fallback=''){if(!(file instanceof Blob))return fallback;const url=URL.createObjectURL(file);try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas'),limit=320,scale=Math.min(limit/image.naturalWidth,limit/image.naturalHeight,1);canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));canvas.getContext('2d')?.drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/png')}catch{return fallback}finally{URL.revokeObjectURL(url)}}
async function cartPreviewFile(preview,side){
 if(!preview||String(preview).startsWith('blob:'))return null;
 try{
  const response=await fetch(preview);if(!response.ok)return null;
  const blob=await response.blob();
  if(!['image/png','image/jpeg','image/webp'].includes(blob.type)||!blob.size)return null;
  const extension=blob.type==='image/jpeg'?'jpg':blob.type.split('/')[1];
  return new File([blob],`droska-${side}.${extension}`,{type:blob.type});
 }catch{return null}
}
let addingCurrentToCart=false;
const cartDesignMemory=new Map();
async function addCurrentToCart(petDraft=null){
 if(addingCurrentToCart)return;
 const giftOrder=giftSelection||isGiftCheckout();
 const otherItems=cart.filter(item=>item.id!==state.cartItemId);
 if(giftOrder&&(state.kind==='body'||otherItems.some(item=>item.modelCode==='body')||otherItems.reduce((sum,item)=>sum+item.quantity,1)>GIFT_LIMIT))
  return toast('El pedido de regalo admite de 1 a 4 poleras o totebags. Ajusta tu carro para añadir otro producto.','error');
 const selection=resolveAvailableVariant(state.kind,state.size,state.color,selectedCatalogDesign());
 if(!selection.variant)return toast('El color o la talla ya no está disponible. Elige una combinación válida.','error');
 addingCurrentToCart=true;
  try{
  const product=products[state.kind],personalized=currentPurchaseType()==='personalized',basePrice=productPrice(state.kind,state.size,state.color,selectedCatalogDesign(),personalized),qualityReview=effectiveQualityReview({catalogDesignSlug:state.catalogDesignSlug,catalogDesignCustomerImage:state.catalogDesignCustomerImage,qualityReview:Boolean(petDraft)||state.qualityReview}),pricing=currentPrintPricing(basePrice,qualityReview?qualityReviewFee():0),id=state.cartItemId||`${state.kind==='tote'?'tote':'shirt'}-${Date.now()}`,catalogPreview=state.catalogDesignCustomerImage?'':catalogPreviewForCart(state.catalogDesignSlug,state.kind),fallback=state.images.front||state.images[state.printSide]||'',designPreview=catalogPreview||await cartPreviewPng(state.uploadFiles.front||state.uploadFiles[state.printSide],fallback),item={id,kind:product.name,modelCode:state.kind,size:state.size,sides:printSidesLabel(),printSides:printChoice(),printConfiguration:currentPrintConfiguration(),color:state.color,variantId:state.variantId,catalogDesignSlug:state.catalogDesignSlug,catalogDesignCustomerImage:Boolean(state.catalogDesignCustomerImage),purchaseType:currentPurchaseType(),qualityReview,designPreview,initial:state.files[state.printSide]?.slice(0,1).toUpperCase()||'*',basePrice,price:pricing.total,quantity:1,isGift:giftSelection},existing=cart.findIndex(entry=>entry.id===id);
  let storageWarning=false;
  if(petDraft){
   const references=petFiles(petDraft),error=petPhotoError(references,selectedCatalogDesign()?.customerPhotoSubject);
   if(error)throw new Error(error);
   const petPersonalization={references,name:petDraft.petName||'',notes:petDraft.notes||''};
   item.petPhotoReview=true;
   cartDesignMemory.set(id,{petPersonalization});
   try{await saveCartDesignFiles(id,null,null,{},petPersonalization)}catch{storageWarning=true}
  }else if(!item.catalogDesignSlug||item.catalogDesignCustomerImage){
   const front=includedSides().includes('front')?state.uploadFiles.front:null,back=includedSides().includes('back')?state.uploadFiles.back:null,prints=Object.fromEntries(state.additionalPrints.map(print=>[print.id,print.file]));
   if((includedSides().includes('front')&&!(front instanceof Blob))||(includedSides().includes('back')&&!(back instanceof Blob))||state.additionalPrints.some(print=>!(print.file instanceof Blob)))throw new Error('Falta el archivo original de un estampado. Vuelve a cargarlo antes de añadir la polera.');
   cartDesignMemory.set(id,{front,back,prints});
   try{await saveCartDesignFiles(id,front,back,prints)}catch(error){storageWarning=true;console.warn('No pudimos persistir el original del diseño; queda disponible durante esta sesión.',error)}
  }else{cartDesignMemory.delete(id);await removeCartDesignFiles(id).catch(()=>{})}
  if(existing>=0)cart[existing]={...cart[existing],...item};else cart.push(item);
  state.cartItemId=id;giftSelection=false;saveLocal(CART_KEY,cart);updateCommerceNav();persistDraft();studio.close();renderCart();openDialog(cartModal);
  const productLabel=state.kind==='tote'?'tote bag':state.kind==='body'?'body bebé':'polera';
  toast(storageWarning?`Tu ${productLabel} quedó en el carro. Mantén esta pestaña abierta para continuar la compra.`:existing>=0?`Actualizamos tu ${productLabel} en el carro.`:`Tu ${productLabel} quedó añadida al carro.`);
 }catch(error){toast(error.message||'No pudimos guardar el diseño para el pedido.','error')}finally{addingCurrentToCart=false}
}
async function checkoutUser(allowGuest=state.checkoutAsGuest){
 const {user,created}=await checkoutIdentity(supabase,{allowGuest});
 if(state.checkoutDraftId&&(created||state.checkoutDraftUserId&&state.checkoutDraftUserId!==user.id)){
  state.checkoutDraftId=null;
  state.checkoutDraftUserId=null;
  persistDraft();
 }
 return user;
}
function showCartAccessGate(target){
 document.querySelector('#cart-checkout')?.setAttribute('hidden','');
 target.querySelector('.cart-access-gate')?.remove();
 target.querySelector('#cart-keep-shopping')?.remove();
 target.insertAdjacentHTML('beforeend','<section class="cart-access-gate" aria-labelledby="cart-access-title"><div><span class="eyebrow">ANTES DE PAGAR</span><h3 id="cart-access-title">¿Cómo quieres comprar?</h3><p>Compra como invitado o entra a tu cuenta para consultar tus pedidos.</p></div><button type="button" class="button dark ds-cta" id="cart-guest">Continuar como invitado</button><button type="button" class="cart-access-secondary" id="cart-login">Iniciar sesión</button><button type="button" class="cart-access-guest" id="cart-register">Crear cuenta</button></section><button type="button" class="cart-keep-shopping" id="cart-keep-shopping">← Seguir comprando</button>');
 const openAccount=mode=>{resumeCheckoutAfterAuth=true;closeCartDrawer(()=>{renderAccount(mode);accountModal.showModal()})};
 const loginButton=target.querySelector('#cart-login'),registerButton=target.querySelector('#cart-register');
 loginButton.onclick=()=>openAccount('login');
 registerButton.onclick=()=>openAccount('register');
 target.querySelector('#cart-keep-shopping').onclick=()=>closeCartDrawer();
 target.querySelector('#cart-guest').onclick=async event=>{
  const button=event.currentTarget;
  setCheckoutButtonLoading(button,true,'Preparando compra…');
  loginButton.disabled=true;
  registerButton.disabled=true;
  try{
   const user=await checkoutUser(true);
   if(!cartModal.open||!button.isConnected)return;
   account=accountFromUser(user);
   closeCartDrawer(()=>beginCheckout(!account));
  }catch(error){
   if(cartModal.open&&button.isConnected)toast(error.message,'error');
   setCheckoutButtonLoading(button,false,'Continuar como invitado');
   loginButton.disabled=false;
   registerButton.disabled=false;
  }
 };
}
function cartProductLabel(item){return item.modelCode==='tote'||item.kind==='Tote bag'?'Tote bag':item.modelCode==='body'?'Body bebé':`Polera ${item.kind}`}
function cartColorLabel(item){return variantRows.find(variant=>variant.id===item.variantId)?.colorName||variantRows.find(variant=>variant.modelCode===(item.modelCode==='kids'?'kid':item.modelCode)&&variant.size===item.size&&variant.color===normalizeVariantColor(item.color))?.colorName||item.color}
function cartItemBreakdown(item){
 const design=catalogDesigns.find(candidate=>candidate.id===item.catalogDesignSlug)||null;
 const pricingDesign=catalogDesignForVariantSelection(design,Boolean(item.catalogDesignCustomerImage));
 const currentBase=cartVariantBasePrice(resolveExactVariant(variantRows,item.modelCode,item.size,item.color,pricingDesign).variant,item);
 return cartPriceBreakdown(item,currentBase,qualityReviewFee(design??null),catalogPrintRates(design,PRINT_PRICES,item.modelCode),catalogPoleraComposition(design,item.modelCode));
}
function normalizeCartPrices(){
 let changed=false;
 for(const item of cart){
  const design=catalogDesigns.find(candidate=>candidate.id===item.catalogDesignSlug);
  const composition=catalogPoleraComposition(design,item.modelCode);
  if(composition){
   const configuration=normalizePrintConfiguration(composition.configuration,composition.printSides);
   if(item.printSides!==composition.printSides||JSON.stringify(item.printConfiguration)!==JSON.stringify(configuration)||!item.catalogPoleraPrints){
    item.printConfiguration=configuration;item.printSides=composition.printSides;item.catalogPoleraPrints=true;
    item.sides=composition.printSides==='both'?'Frente + Espalda':sideNames[composition.printSides];
    changed=true;
   }
  }
  const breakdown=cartItemBreakdown(item);
  if(item.basePrice!==breakdown.base||item.price!==breakdown.unit||item.qualityReview!==breakdown.qualityReview){item.basePrice=breakdown.base;item.price=breakdown.unit;item.qualityReview=breakdown.qualityReview;changed=true}
 }
 if(changed)saveLocal(CART_KEY,cart);
}
function printChargeRowsMarkup(rows,summary=false){
 const labelTag=summary?'span':'dt',valueTag=summary?'strong':'dd';
 return rows.map(({label,amount})=>`<div><${labelTag}>${safe(label)}</${labelTag}><${valueTag}>${amount===null?'Incluido':amount===0?money(0):`+${money(amount)}`}</${valueTag}></div>`).join('');
}
function cartBreakdownMarkup(item){
 const breakdown=cartItemBreakdown(item);
 const prints=item.catalogPoleraPrints&&item.printConfiguration?.prints?.length
  ?catalogPrintPriceRows(item.printConfiguration,catalogPrintRates(catalogDesigns.find(design=>design.id===item.catalogDesignSlug),PRINT_PRICES,item.modelCode))
  :item.catalogDesignSlug&&breakdown.print===0?[]:[{label:'Estampados',amount:breakdown.print}];
 return `<dl class="cart-item-breakdown"><div><dt>Producto base</dt><dd>${money(breakdown.base)}</dd></div>${printChargeRowsMarkup(prints)}${breakdown.qualityReview?`<div><dt>${item.petPhotoReview?'Revisión técnica de fotos':'Ajuste técnico'}</dt><dd>+${money(breakdown.review)}</dd></div>`:''}${item.quantity>1?`<div><dt>${item.quantity} unidades</dt><dd>${money(breakdown.unit)} c/u</dd></div>`:''}</dl>`;
}
function cartPrintConfigurationLabel(item){const sides=item.printSides||(/^Espalda$/i.test(item.sides)?'back':item.sides?.includes('+')?'both':'front');return printConfigurationLabel(item.printConfiguration,sides)}
function renderCartGift(target){
 const gift=cartGiftCredit();
 if(!gift)return;
 const shipping=gift.deliveryIncluded?'Incluye el envío indicado en el regalo.':gift.shippingCredit?`Despacho prepagado por separado · ${money(gift.shippingCredit)}`:'El transporte se paga al hacer el pedido.';
 const notice=document.createElement('div');
 notice.className='cart-gift-credit';
 notice.innerHTML=`<div><strong>Gift card precargada · ${money(gift.value)}</strong><small>${safe(shipping)}</small></div><button type="button" class="gift-link" aria-label="Quitar gift card del carro">Quitar</button>`;
 notice.querySelector('button').onclick=()=>setCartGiftCredit(null);
 target.prepend(notice);
}
function renderCart(){normalizeCartPrices();const target=document.querySelector('#cart-content');queueMicrotask(()=>{if(!account&&cart.length&&target.isConnected)showCartAccessGate(target)});if(!cart.length){target.innerHTML='<div class="cart-empty"><span>✳</span><h3>Aún no hay poleras aquí.</h3><p>Elige un diseño del catálogo o crea una polera desde cero.</p><div class="cart-empty-actions"><button type="button" class="button dark commerce-wide ds-cta" id="cart-choose">Elegir una polera <span aria-hidden="true">→</span></button><button type="button" class="cart-empty-create" id="cart-start">Crear mi polera</button></div></div>';document.querySelector('#cart-choose').onclick=()=>closeCartDrawer(()=>{location.hash='catalogo'});document.querySelector('#cart-start').onclick=()=>closeCartDrawer(()=>openStudio('ready'));renderCartGift(target);return}const visibleItems=cartExpanded?cart:cart.slice(0,2),hiddenItems=Math.max(0,cart.length-visibleItems.length),itemLabel=cart.reduce((sum,item)=>sum+item.quantity,0)===1?'producto':'productos';target.innerHTML=`<div class="cart-overview"><strong>${cart.reduce((sum,item)=>sum+item.quantity,0)} ${itemLabel} en tu pedido</strong><span>Resumen antes de pagar</span></div><div class="cart-list cart-list--compact">${visibleItems.map(item=>`<article class="cart-item cart-item--compact"><div class="cart-art" style="--cart-color:${safe(item.color)}">${item.designPreview?`<img src="${safe(item.designPreview)}" alt="Diseño elegido">`:`<span>${safe(item.initial)}</span>`}</div><div class="cart-item-copy"><strong>${safe(cartProductLabel(item))}</strong>${item.isGift?'<small>Regalo · despacho obligatorio</small>':''}<small>Talla ${safe(sizeLabel(item.modelCode,item.size))} · ${safe(cartColorLabel(item))} · ${safe(item.sides)}</small>${item.catalogPoleraPrints?'':`<small class="cart-item-placement">${safe(cartPrintConfigurationLabel(item))}</small>`}${cartBreakdownMarkup(item)}<button type="button" data-cart-remove="${safe(item.id)}">Quitar</button></div><div class="cart-price"><strong>${money(item.price*item.quantity)}</strong><div class="quantity"><button type="button" data-cart-quantity="${safe(item.id)}" data-change="-1" aria-label="Reducir cantidad">−</button><span>${item.quantity}</span><button type="button" data-cart-quantity="${safe(item.id)}" data-change="1" aria-label="Aumentar cantidad" ${isGiftCheckout()&&cart.reduce((sum,row)=>sum+row.quantity,0)>=GIFT_LIMIT?'disabled':''}>+</button></div></div></article>`).join('')}</div>${hiddenItems?`<button type="button" class="cart-show-more" id="cart-show-more">Ver ${hiddenItems} diseño${hiddenItems===1?'':'s'} más <span aria-hidden="true">↓</span></button>`:''}${cartExpanded&&cart.length>2?'<button type="button" class="cart-show-more" id="cart-show-less">Mostrar resumen</button>':''}<div class="cart-total"><span>Subtotal productos</span><strong>${money(cartTotal())}</strong><div class="cart-total-detail"><span>Despacho</span><b>Por calcular</b></div><small>El total final será el subtotal de productos más el despacho calculado en el checkout.</small></div><button type="button" class="button dark commerce-wide ds-cta" id="cart-checkout">Continuar compra <span>→</span></button><button type="button" class="cart-keep-shopping" id="cart-keep-shopping">← Seguir comprando</button>`;target.querySelectorAll('.cart-art').forEach((art,index)=>{const current=visibleItems[index],preview=current?.catalogDesignCustomerImage?'':catalogPreviewForCart(current?.catalogDesignSlug,current?.modelCode);if(preview)art.innerHTML=`<img src="${safe(preview)}" alt="Diseño elegido">`});target.querySelectorAll('[data-cart-remove]').forEach(button=>button.onclick=()=>{cart=cart.filter(item=>item.id!==button.dataset.cartRemove);if(cart.length<=2)cartExpanded=false;saveLocal(CART_KEY,cart);updateCommerceNav();renderCart()});target.querySelectorAll('[data-cart-quantity]').forEach(button=>button.onclick=()=>{const item=cart.find(entry=>entry.id===button.dataset.cartQuantity);if(!item)return;const change=Number(button.dataset.change);if(change>0&&isGiftCheckout()&&cart.reduce((sum,row)=>sum+row.quantity,0)>=GIFT_LIMIT)return;item.quantity+=change;if(item.quantity<1)cart=cart.filter(entry=>entry!==item);if(cart.length<=2)cartExpanded=false;saveLocal(CART_KEY,cart);updateCommerceNav();renderCart()});target.querySelector('#cart-show-more')?.addEventListener('click',()=>{cartExpanded=true;renderCart()});target.querySelector('#cart-show-less')?.addEventListener('click',()=>{cartExpanded=false;renderCart()});document.querySelector('#cart-keep-shopping').onclick=()=>closeCartDrawer();document.querySelector('#cart-checkout').onclick=()=>account?closeCartDrawer(()=>beginCheckout(false)):showCartAccessGate(target);renderCartGift(target)}
document.querySelector('#cart-content').addEventListener('click',event=>{const id=event.target.closest('[data-cart-remove],[data-cart-quantity]')?.dataset.cartRemove||event.target.closest('[data-cart-quantity]')?.dataset.cartQuantity;if(id&&!cart.some(item=>item.id===id))removeCartDesignFiles(id).catch(()=>{})});
async function checkoutItems(userId){
 const items=[];
 for(const item of cart){
  let artwork=giftCoupon&&item.giftCheckoutArtwork?.userId===userId?item.giftCheckoutArtwork.artwork:null;
  if(!artwork){
   artwork=await paymentArtworkFor(item,userId);
   if(giftCoupon){item.giftCheckoutArtwork={userId,artwork};saveLocal(CART_KEY,cart)}
  }
  const printSides=item.printSides||(/^Espalda$/i.test(item.sides)?'back':item.sides?.includes('+')?'both':'front');
  items.push({modelCode:item.modelCode||Object.entries(products).find(([,product])=>product.name===item.kind)?.[0]||'basic',size:item.size,color:item.color,printSides,printConfiguration:normalizePrintConfiguration(item.printConfiguration,printSides),quantity:item.quantity,qualityReview:effectiveQualityReview(item),variantId:item.variantId||null,catalogDesignSlug:item.catalogDesignSlug||null,catalogDesignCustomerImage:Boolean(item.catalogDesignCustomerImage),...artwork});
 }
 return items;
}
async function requestCheckoutPayment(paymentMethod,errorMessage){
 const user=await checkoutUser();
 const items=await checkoutItems(user.id);
 const payload={paymentMethod,draftOrderId:state.checkoutDraftId,items,couponCode:state.couponCode||null,fulfillment:state.fulfillment,shippingQuoteClp:state.shippingQuote?.amount??null,customer:{firstName:state.firstName,lastName:state.lastName,email:state.email,phone:state.phone},isGiftOrder:isGiftCheckout(),shippingAddress:checkoutAddress()};
 const {data,error}=await supabase.functions.invoke('create-payment-preference',{body:payload});
 if(error||!data?.orderId)throw new Error(data?.error||await paymentFunctionError(error,errorMessage));
 if(paymentMethod==='draft')state.checkoutDraftUserId=user.id;
 return data;
}
async function createCheckoutDraft(){
 const data=await requestCheckoutPayment('draft','No pudimos registrar tu pedido en el admin.');
 state.checkoutDraftId=data.orderId;
 persistDraft();
 return data;
}
function setCheckoutButtonLoading(button,loading,label){
 if(!button)return;
 button.disabled=loading;
 button.classList.toggle('is-loading',loading);
 if(loading)button.setAttribute('aria-busy','true');else button.removeAttribute('aria-busy');
 button.textContent=label;
 if(loading){const spinner=document.createElement('span');spinner.className='payment-spinner';spinner.setAttribute('aria-hidden','true');button.prepend(spinner)}
}
async function paymentFunctionError(error,fallback){
 try{const body=await error?.context?.json();if(typeof body?.error==='string'&&body.error.trim())return body.error}catch{}
 return fallback;
}
function setPaymentLoading(loading,label,description=''){
 paymentSubmitting=loading;
 const target=document.querySelector('#payment-content'),button=target?.querySelector('#continue-to-payment'),status=target?.querySelector('#payment-wait-status');
 setCheckoutButtonLoading(button,loading,label);
 target?.querySelectorAll('[name="payment-method"]').forEach(input=>{input.disabled=loading||input.dataset.available==='false'});
 const close=target?.querySelector('.mp-payment-close');if(close)close.disabled=loading;
 if(status){status.hidden=!loading;status.textContent=loading?description:''}
}
async function confirmGiftRedemption(){
 if(checkoutOpening)return;
 const next=document.querySelector('#next'),label=next?.textContent;
 const content=document.querySelector('#step-content'),back=document.querySelector('#back'),close=studio.querySelector('.dialog-header [data-close]');
 const payload={paymentMethod:'gift',couponCode:state.couponCode,fulfillment:state.fulfillment,shippingAddress:checkoutAddress(),isGiftOrder:isGiftCheckout(),
  giftBalanceClp:Math.max(0,cartTotal()+(state.shippingQuote?.amount||0)-state.couponDiscount),
  customer:{firstName:state.firstName,lastName:state.lastName,email:state.email,phone:state.phone}};
 checkoutOpening=true;
 if(content)content.inert=true;
 if(back)back.disabled=true;
 if(close)close.disabled=true;
 setCheckoutButtonLoading(next,true,payload.giftBalanceClp?'Preparando el pago…':'Canjeando gift card…');
 try{
  const user=await checkoutUser();
  const items=await checkoutItems(user.id);
  const {data,error}=await supabase.functions.invoke('create-payment-preference',{body:{...payload,items}});
  if(error||!data?.orderId)throw new Error(await paymentFunctionError(error,'No pudimos canjear tu gift card.'));
  storeCustomerDetails();
  if(data.initPoint){
   state.checkoutDraftId=data.orderId;state.checkoutDraftUserId=user.id;persistDraft();
   location.assign(data.initPoint);return;
  }
  if(data.paymentStatus==='pending'){
   showCommerceReceipt({label:'Gift card',title:'Pago pendiente',reference:`Pedido #${data.orderId}`,message:'Estamos esperando la confirmación de Mercado Pago.'});return;
  }
  setCartGiftCredit(null);clearSubmittedCart();studio.close();
  showCommerceReceipt({label:'Gift card',title:data.paymentStatus==='paid'?'Pago aprobado':'Gift card canjeada',reference:`Pedido #${data.orderId}`,message:'Nuestro equipo revisará tu pedido para comenzar a prepararlo.'});
 }catch(error){toast(error.message,'error')}finally{
  checkoutOpening=false;
  if(content)content.inert=false;
  if(back)back.disabled=false;
  if(close)close.disabled=false;
  setCheckoutButtonLoading(next,false,label);
 }
}
async function openPaymentConfirmation(){
 if(checkoutOpening)return;
 if(giftCoupon){await confirmGiftRedemption();return}
 if(giftCodeFromLink)return toast('Aplica el código de la gift card antes de confirmar.','error');
 checkoutOpening=true;
 const next=document.querySelector('#next'),originalLabel=next?.textContent||'Ir a pagar';
 const progress=document.querySelector('#checkout-progress');if(progress){progress.hidden=false;progress.textContent='Estamos preparando tu pedido. Espera un momento.'}
 const content=document.querySelector('#step-content'),back=document.querySelector('#back'),close=studio.querySelector('.dialog-header [data-close]');
 if(content)content.inert=true;
 if(back)back.disabled=true;
 if(close)close.disabled=true;
 setCheckoutButtonLoading(next,true,'Preparando tu pedido…');
 let draft;
 try{draft=await createCheckoutDraft()}catch(error){showCommerceReceipt({title:'No pudimos preparar el pago',message:error.message||'No pudimos confirmar el pedido.',nextStep:'Tu selección sigue en el carro. Vuelve a «Datos y pago» y reintenta la confirmación.',tone:'error'});return}finally{checkoutOpening=false;setCheckoutButtonLoading(next,false,originalLabel);if(progress){progress.textContent='';progress.hidden=true}if(content)content.inert=false;if(back)back.disabled=false;if(close)close.disabled=false}
 if(draft?.paymentMethod==='transfer'){studio.close();return showCheckoutTransferReceipt(draft)}
 const target=document.querySelector('#payment-content'),shipping=state.shippingQuote?.amount||0,total=cartTotal()+shipping-state.couponDiscount,items=cart.reduce((sum,item)=>sum+item.quantity,0);
 studio.close();
 preparedCheckoutUrl='';preparedCheckoutTotal=0;
 target.innerHTML=`<div class="mp-payment-head"><img class="mp-payment-logo" src="/mercado-pago-logo.svg" alt="Mercado Pago"><button type="button" class="close-button mp-payment-close ds-icon-button" aria-label="Cerrar confirmación de pago"><span aria-hidden="true"></span></button></div><div class="mp-payment-body"><span class="eyebrow">ELIGE CÓMO PAGAR</span><h2 id="payment-title">Revisa tu pedido.</h2><p class="mp-payment-lead">El despacho ya fue calculado. Confirmaremos el importe con los precios vigentes antes de crear tu pedido.</p><div class="mp-payment-summary"><span>${items} ${items===1?'producto':'productos'}<small>Despacho ${money(shipping)}</small></span><strong>${money(total)}</strong></div><div class="payment-methods" role="radiogroup" aria-label="Medio de pago"><label class="payment-method is-selected"><input type="radio" name="payment-method" value="mercado_pago" checked><span><strong>Mercado Pago</strong><small>Paga en el sitio seguro de Mercado Pago.</small></span></label><label class="payment-method"><input type="radio" name="payment-method" value="transfer" data-available="false" disabled><span><strong>Transferencia bancaria</strong><small data-transfer-availability>Comprobando disponibilidad…</small></span></label></div><p class="mp-payment-error" role="alert" hidden></p><button type="button" class="button mp-payment-button" id="continue-to-payment">Continuar a Mercado Pago</button><p class="mp-payment-wait" id="payment-wait-status" role="status" aria-live="polite" hidden></p><small class="mp-payment-legal">Comenzaremos a preparar tu pedido cuando confirmemos el pago.</small></div>`;
 openDialog(paymentModal);
 target.querySelector('.mp-payment-close').onclick=()=>paymentModal.close();
 const transferInput=target.querySelector('[name="payment-method"][value="transfer"]'),transferHelp=target.querySelector('[data-transfer-availability]');
 supabase.functions.invoke('create-payment-preference',{method:'GET'}).then(({data,error})=>{
  if(!paymentModal.open||!transferInput?.isConnected)return;
  const available=!error&&data?.bankTransferAvailable===true;
  transferInput.dataset.available=String(available);
  transferInput.disabled=!available||paymentSubmitting;
  transferHelp.textContent=available?BANK_TRANSFER_POLICY:error?'No pudimos comprobar esta opción. Usa Mercado Pago por ahora.':'No disponible por ahora. Puedes pagar con Mercado Pago.';
 }).catch(()=>{if(transferInput?.isConnected)transferHelp.textContent='No pudimos comprobar esta opción. Usa Mercado Pago por ahora.'});
 const submit=target.querySelector('#continue-to-payment'),methods=[...target.querySelectorAll('[name="payment-method"]')];const syncMethod=()=>{if(paymentSubmitting)return;const selected=target.querySelector('[name="payment-method"]:checked')?.value==='transfer';target.querySelectorAll('.payment-method').forEach(method=>method.classList.toggle('is-selected',method.querySelector('input')?.checked));submit.textContent=selected?'Solicitar pago por transferencia':preparedCheckoutUrl?`Confirmar ${money(preparedCheckoutTotal)} e ir a Mercado Pago`:'Continuar a Mercado Pago'};methods.forEach(method=>method.onchange=syncMethod);submit.onclick=()=>{if(paymentSubmitting)return;if(target.querySelector('[name="payment-method"]:checked')?.value==='transfer')return submitTransferOrder();if(preparedCheckoutUrl){setPaymentLoading(true,'Abriendo Mercado Pago…','Te estamos llevando al sitio seguro de pago.');window.location.assign(preparedCheckoutUrl);return}return openMercadoPagoCheckout()};
}
accountButton.onclick=()=>{renderAccount(account?'orders':'register');accountModal.showModal()};headerLogoutButton.onclick=event=>signOutAccount(event.currentTarget);cartButton.onclick=()=>{renderCart();cartModal.showModal()};document.querySelectorAll('[data-commerce-close]').forEach(button=>button.onclick=()=>button.closest('#cart-modal')?closeCartDrawer():button.closest('dialog').close());accountModal.addEventListener('close',()=>{stopAccountOrdersWatch();accountOrderView=null;accountDataDisclosure?.destroy();accountDataDisclosure=null;if(!account)resumeCheckoutAfterAuth=false});updateCommerceNav();supabase.auth.getUser().then(({data})=>{account=accountFromUser(data.user);updateCommerceNav()});supabase.auth.onAuthStateChange((event,session)=>{const nextAccount=accountFromUser(session?.user);const changed=account?.id!==nextAccount?.id;if(changed)state.cloudSaved={front:false,back:false};account=nextAccount;const credit=cartGiftCredit();if(credit?.accountId&&credit.accountId!==account?.id)setCartGiftCredit(null);updateCommerceNav();if(changed&&accountModal.open&&document.querySelector('.account-workspace')){stopAccountOrdersWatch();accountOrderView=null;accountDataDisclosure?.destroy();accountDataDisclosure=null;renderAccount(account?'orders':'register')}if(event==='PASSWORD_RECOVERY'&&accountAuthCallback?.type!=='recovery'){renderAccount('update-password');if(!accountModal.open)accountModal.showModal()}});
const commerceUrl=new URL(location.href);
const requestedCommercePanel=commerceUrl.searchParams.get('panel');
if(requestedCommercePanel==='account'||requestedCommercePanel==='cart'){
 commerceUrl.searchParams.delete('panel');
 if(accountAuthCallback?.type==='oauth')cleanStorefrontOAuthUrl(commerceUrl);
 history.replaceState(null,'',commerceUrl);
}
if(expiredConfirmationLink()){
 clearExpiredConfirmationLink();
 queueMicrotask(()=>{renderAccount('expired',state.email);accountModal.showModal()});
}else if(accountAuthCallback){
 const {type,result,intent,cancelled}=accountAuthCallback;
 result.then(async user=>{
  if(type==='oauth'){
   if(user){
    account=accountFromUser(user);
    updateCommerceNav();
    if(intent==='checkout'&&cart.length){
     await Promise.all([refreshCatalog(),loadProductPrices()]);
     await beginCheckout();
     if(!studio.open)cartButton.click();
     return;
    }
    renderAccount('orders');
   }else{
    renderAccount('login');
    showStorefrontOAuthFeedback(cancelled?'El inicio de sesión se canceló. Puedes intentarlo de nuevo.':'No pudimos completar el inicio de sesión. Vuelve a intentarlo desde esta pestaña.');
   }
   if(!accountModal.open)accountModal.showModal();
   queueMicrotask(()=>document.querySelector('#account-title').focus());
   return;
  }
  if(user){account=accountFromUser(user);updateCommerceNav()}
  else if(location.hash===commerceUrl.hash&&commerceUrl.hash){
   const cleanUrl=new URL(location.href);
   cleanUrl.hash='';
   history.replaceState(null,'',cleanUrl);
  }
  const mode=type==='recovery'?'update-password':'confirmed';
  renderAccount(user?mode:'login');
  if(!accountModal.open)accountModal.showModal();
  queueMicrotask(()=>document.querySelector('#account-title').focus());
 });
}else if(requestedCommercePanel==='account'||requestedCommercePanel==='cart'){
 queueMicrotask(()=>requestedCommercePanel==='account'?accountButton.click():cartButton.click());
}
document.querySelectorAll('.garment-meta > span').forEach(el=>el.textContent='Elige en el estudio');
document.querySelector('.price-note')?.remove();
document.querySelector('.how')?.remove();
const faqIntro=document.querySelector('.faq-intro');if(faqIntro){faqIntro.querySelector('.eyebrow').textContent='COMPRA CON CLARIDAD';faqIntro.querySelector('h2').textContent='Todo para elegir tu diseño.';faqIntro.querySelector('p').textContent='Resolvemos lo esencial antes de que personalices.';faqIntro.querySelector('.faq-facts').innerHTML='<span>Diseños originales</span><span>Productos disponibles</span><span>Despachos en Chile</span>'}
const faqs=[
 ['¿Cómo elijo un diseño?','Parte por Colecciones para descubrir una temática. Luego abre Diseños para comparar las piezas disponibles y elegir la que quieres personalizar.'],
 ['¿Qué productos puedo personalizar?','En Productos verás solo las opciones activas. Al elegir una, el catálogo muestra los diseños que tienen un mockup disponible para ese producto.'],
 ['¿Cómo sé si un diseño sirve para el producto que quiero?','Cada diseño muestra sus productos compatibles. También puedes usar el filtro Productos para ver únicamente los diseños disponibles para Poleras, Bodys o Totebags.'],
 ['¿Puedo personalizar el diseño que elija?','Sí. Abre “Ver diseño”, revisa los mockups y la descripción, y elige “Personalizar” para seleccionar las opciones disponibles.'],
 ['¿Hacen despachos a regiones?','Sí. Coordinamos despachos dentro de Chile. El costo y el plazo se calculan antes de pagar, según tu dirección y tu pedido.'],
 ['¿Qué medios de pago aceptan?','Puedes pagar de forma segura con Mercado Pago. Verás el total del pedido y el despacho antes de confirmar el pago.']
];
const faqList=document.querySelector('.faq-list');if(faqList){faqList.replaceChildren(...faqs.map(([question,answer])=>{const item=document.createElement('details'),summary=document.createElement('summary'),toggle=document.createElement('span'),copy=document.createElement('p');summary.append(question,Object.assign(toggle,{textContent:'+'}));copy.textContent=answer;item.append(summary,copy);return item}));faqList.querySelectorAll('details').forEach(item=>item.addEventListener('toggle',()=>{if(!item.open)return;faqList.querySelectorAll('details[open]').forEach(other=>{if(other!==item)other.open=false})}))}
const ticker=document.querySelector('.ticker');if(ticker){const items=[...ticker.childNodes].map(node=>node.cloneNode(true));const track=document.createElement('div');track.className='ticker-track';track.append(...items,...items.map(node=>node.cloneNode(true)));ticker.replaceChildren(track)}
const designPath=document.querySelector('.path[data-start="ready"]');if(designPath){const title=designPath.querySelector('h3');const copy=designPath.querySelector('p');if(title)title.innerHTML='Sube, mira,<br>decide.';if(copy)copy.textContent='Comprueba cómo se ve tu diseño sobre la polera antes de elegir.';const flow=document.createElement('div');flow.className='design-flow';flow.innerHTML='<span><b>01</b> Sube</span><i>→</i><span><b>02</b> Mira en 3D</span><i>→</i><span><b>03</b> Elige</span>';copy?.after(flow);const link=designPath.querySelector('.text-link');if(link)link.innerHTML='Subir mi diseño <span>↗</span>';designPath.remove()}
const whatsappFloat=document.createElement('a');whatsappFloat.className='whatsapp-float';whatsappFloat.href='https://wa.me/56965217926';whatsappFloat.target='_blank';whatsappFloat.rel='noreferrer';whatsappFloat.setAttribute('aria-label','Abrir chat de ayuda');whatsappFloat.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.8 8.8 0 0 1-3.7-.8L4 20l1.5-3.7A7.2 7.2 0 0 1 4 12a7.5 7.5 0 0 1 8-7.5 7.5 7.5 0 0 1 8 7Z"/><circle cx="8.5" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="15.5" cy="12" r=".8"/></svg><span>¿Dudas?</span>';document.body.append(whatsappFloat);
const footerCatalog=document.querySelector('.footer-catalog');
function renderFooterCatalog(){
 footerCatalog.replaceChildren();
 const title=document.createElement('strong');title.textContent='Catálogo';footerCatalog.append(title);
 const visibleProducts=homeCatalogProducts.length?homeCatalogProducts:[{slug:'poleras',name:'Poleras'}];
 const appendGroup=(label,entries)=>{if(!entries.length)return;const group=document.createElement('section');group.className='footer-catalog-group';const heading=document.createElement('strong');heading.textContent=label;group.append(heading,...entries);footerCatalog.append(group)};
 appendGroup('Productos',visibleProducts.map(product=>{const link=document.createElement('a');link.href=catalogProductPath(product.slug);link.textContent=product.name;return link}));
 appendGroup('Colecciones',collections.map(collection=>{const link=document.createElement('a');link.href=catalogCollectionPath(collection.productSlug||'poleras',collection.id);link.textContent=collection.label;return link}));
}
const spaceContent=document.querySelector('#space .space-content');if(spaceContent){const avatar=document.createElement('div');avatar.className='space-avatar';avatar.innerHTML='<img src="/cris.png" alt="Avatar de Cristian"><div><span class="eyebrow">TU ESTUDIO TOLSKA</span><strong>Cristian</strong></div>';spaceContent.prepend(avatar)}
const humanStory=document.createElement('section');humanStory.className='human-story section';humanStory.innerHTML='<div class="human-story-avatar"><div class="human-story-avatar-circle"><img class="avatar-body-layer" src="/cris.png" alt="Cristian, fundador de droska SHIRT"></div><img class="avatar-head-layer" src="/cris.png" alt="" aria-hidden="true"></div><div><span class="eyebrow">DETRÁS DE CADA POLERA</span><h2>Hola, soy Cristian.</h2><p class="human-story-lead">No es una fábrica. Es una mesa en mi casa.</p><p>Empecé droska SHIRT para estar más cerca de Benja, mi hijo. Cada pedido se trabaja uno a uno, con tiempo y cariño. Gracias por ayudarnos a seguir eligiendo estar juntos.</p></div>';document.querySelector('.closing')?.before(humanStory);
const storyParagraphs=[...humanStory.querySelectorAll('p')];if(storyParagraphs.length>1){const unified=storyParagraphs.map(p=>p.textContent.trim()).join(' ');storyParagraphs[0].textContent=unified;storyParagraphs.slice(1).forEach(p=>p.remove())}
const closingSection=document.querySelector('.closing');if(closingSection){const storyGroup=document.createElement('section');storyGroup.className='human-closing';storyGroup.hidden=true;humanStory.before(storyGroup);storyGroup.append(humanStory,closingSection)}
const heroMessage=document.querySelector('.hero-copy>p');if(heroMessage)heroMessage.innerHTML='Tu mascota, ese recuerdo, una idea muy tuya.<br>Lo convertimos en la polera que solo tú tienes.<br><strong>También puedes enviarnos tu diseño generado con IA.</strong>';
const heroEyebrow=document.querySelector('.hero-copy>.eyebrow');if(heroEyebrow)heroEyebrow.innerHTML='<i></i> DEL PROMPT A TU POLERA';const heroTitle=document.querySelector('.hero-copy h1');if(heroTitle){heroTitle.classList.add('hero-gpt');heroTitle.setAttribute('aria-label','Trae tu diseño de GPT, foto, dibujo o idea a una polera.');heroTitle.innerHTML='Trae tu<br><span class="hero-variable-wrap"><span id="hero-variable-word" aria-hidden="true">diseño de GPT</span></span><br><span class="hero-tail">a una <em>polera.</em></span><svg class="hero-star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0 59 34 86 14 69 41 100 50 69 59 86 86 59 66 50 100 41 66 14 86 31 59 0 50 31 41 14 14 41 34Z" fill="#dfff6b" stroke="#242720" stroke-width="3" stroke-linejoin="round"/></svg>';const words=['diseño de GPT','foto','dibujo','idea'];const word=heroTitle.querySelector('#hero-variable-word');let wordIndex=0;const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;window.setInterval(()=>{wordIndex=(wordIndex+1)%words.length;if(reducedMotion){word.textContent=words[wordIndex];return}word.classList.add('is-leaving');window.setTimeout(()=>{word.textContent=words[wordIndex];word.classList.remove('is-leaving');word.classList.add('is-entering');window.setTimeout(()=>word.classList.remove('is-entering'),420)},190)},2700)}if(heroMessage)heroMessage.innerHTML='Acá lo ajustamos para que se vea bien, se imprima mejor<br>y quede realmente a tu pinta.';const heroCta=document.querySelector('.hero-copy [data-start="ready"]');if(heroCta)heroCta.innerHTML='Traer mi diseño <span>↗</span>';
const heroCopy=document.querySelector('.hero-copy');const heroArt=document.querySelector('.hero-art');if(heroCopy&&heroTitle&&heroMessage&&heroCta&&heroArt){const catalogTitle=document.createElement('h1');catalogTitle.className='hero-gpt hero-catalog-title';catalogTitle.hidden=true;catalogTitle.innerHTML='Encuentra<br>tu próxima<br><span>favorita.</span>';heroTitle.after(catalogTitle);const pager=document.createElement('div');pager.className='hero-slider-controls';pager.setAttribute('aria-label','Slides destacados');pager.innerHTML='<span aria-live="polite">01 / 02</span><button type="button" class="is-active" aria-label="Ver slide 1: crear con mi diseño">01</button><button type="button" aria-label="Ver slide 2: explorar el catálogo">02</button>';heroCopy.append(pager);const pagerButtons=[...pager.querySelectorAll('button')];const artLabel=heroArt.querySelector('.art-label');const bubble=heroArt.querySelector('.bubble');const pinkChip=heroArt.querySelector('.floating-chip.pink');const artBottom=heroArt.querySelector('.art-bottom span:last-child');const setHeroSlide=index=>{const catalog=index===1;heroTitle.hidden=catalog;catalogTitle.hidden=!catalog;heroEyebrow.innerHTML=catalog?'<i></i> DISEÑOS LISTOS PARA ELEGIR':'<i></i> DEL PROMPT A TU POLERA';heroMessage.innerHTML=catalog?'Explora diseños originales, míralos sobre la polera<br>y elige el que más se parece a ti.':'Acá lo ajustamos para que se vea bien, se imprima mejor<br>y quede realmente a tu pinta.';heroCta.innerHTML=catalog?'Explorar catálogo <span>↓</span>':'Traer mi diseño <span>↗</span>';heroCta.onclick=catalog?()=>document.querySelector('#catalogo')?.scrollIntoView({behavior:'smooth'}):()=>beginIdea();if(artLabel)artLabel.textContent=catalog?'DISEÑOS LISTOS PARA LLEVAR':'EL LIENZO ERES TÚ';if(bubble)bubble.innerHTML=catalog?'Elige una portada <span aria-hidden="true">↙</span>':'Esta puede ser tu mascota <span aria-hidden="true"><svg viewBox="0 0 70 90" role="img"><path d="M8 8 C50 12, 65 32, 57 55 C52 69, 43 76, 31 78" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M19 64 L30 79 L43 66" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';if(pinkChip)pinkChip.innerHTML=catalog?'ELIGE.<br>PERSONALIZA. <span>✷</span>':'ÚNICA.<br>COMO TÚ. <span>✷</span>';if(artBottom)artBottom.textContent=catalog?'COLECCIONES PARA EXPLORAR':'↙ HECHA A TU PINTA';pager.querySelector('span').textContent=`0${index+1} / 02`;pagerButtons.forEach((button,buttonIndex)=>{button.classList.toggle('is-active',buttonIndex===index);button.setAttribute('aria-pressed',String(buttonIndex===index))})};pagerButtons.forEach((button,index)=>button.addEventListener('click',()=>setHeroSlide(index)));setHeroSlide(0)}
const heroCatalogStage=document.querySelector('.hero-art');
if(heroCatalogStage){
 const heroRoot=heroCatalogStage.closest('.hero');
 const samples=document.createElement('div');samples.className='hero-catalog-samples';samples.setAttribute('aria-label','Tres diseños destacados del catálogo');samples.setAttribute('role','list');heroCatalogStage.append(samples);
 const editorialDecor=document.createElement('div');editorialDecor.className='hero-editorial-decor';editorialDecor.setAttribute('aria-hidden','true');editorialDecor.innerHTML='<div class="hero-editorial-top"><span>DISEÑOS LISTOS<br>PARA LLEVAR</span><i></i></div><div class="hero-editorial-rail hero-editorial-rail--right"><span class="hero-editorial-star">✦</span><b>COLECCIONES<br>PARA EXPLORAR</b><i></i></div></div>';
 heroCatalogStage.closest('.hero')?.append(editorialDecor);
 const setEditorialCopy=catalog=>{const top=editorialDecor.querySelector('.hero-editorial-top span'),right=editorialDecor.querySelector('.hero-editorial-rail--right b');if(top)top.innerHTML=catalog?'DISEÑOS LISTOS<br>PARA LLEVAR':'EL LIENZO<br>ERES TÚ';if(right)right.innerHTML=catalog?'COLECCIONES<br>PARA EXPLORAR':'HECHA<br>A TU PINTA'};
 heroRoot?.classList.add('is-creative-slide');
 setEditorialCopy(false);
 const heroSlideControls=[...document.querySelectorAll('.hero-slider-controls button')];
 heroSlideControls[0]?.addEventListener('click',()=>{heroCatalogStage.classList.remove('is-catalog-slide');heroRoot?.classList.remove('is-catalog-slide');heroRoot?.classList.add('is-creative-slide');setEditorialCopy(false)});
 heroSlideControls[1]?.addEventListener('click',()=>{heroCatalogStage.classList.add('is-catalog-slide');heroRoot?.classList.remove('is-creative-slide');heroRoot?.classList.add('is-catalog-slide');setEditorialCopy(true)});
}
const heroSlider=document.querySelector('.hero-slider-controls');
if(heroSlider){
 const slideButtons=[...heroSlider.querySelectorAll('button')];
 const heroRoot=heroSlider.closest('.hero');
 const autoplayToggle=document.createElement('button');
 autoplayToggle.type='button';autoplayToggle.className='hero-slider-toggle';autoplayToggle.setAttribute('aria-label','Pausar rotación automática');autoplayToggle.setAttribute('aria-pressed','false');autoplayToggle.title='Pausar rotación automática';autoplayToggle.innerHTML='<span aria-hidden="true">Ⅱ</span>';
 heroSlider.append(autoplayToggle);
 let autoplayTimer=null,autoplayPaused=false;
 const currentSlide=()=>Math.max(0,slideButtons.findIndex(button=>button.classList.contains('is-active')));
 const stopAutoplay=()=>{if(autoplayTimer){window.clearTimeout(autoplayTimer);autoplayTimer=null}};
 const scheduleAutoplay=()=>{stopAutoplay();if(autoplayPaused||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;autoplayTimer=window.setTimeout(()=>{slideButtons[(currentSlide()+1)%slideButtons.length]?.click();scheduleAutoplay()},6000)};
 const pauseAutoplay=()=>{autoplayPaused=true;stopAutoplay();autoplayToggle.setAttribute('aria-pressed','true');autoplayToggle.setAttribute('aria-label','Reanudar rotación automática');autoplayToggle.title='Reanudar rotación automática';autoplayToggle.innerHTML='<span aria-hidden="true">▶</span>'};
 const resumeAutoplay=()=>{autoplayPaused=false;autoplayToggle.setAttribute('aria-pressed','false');autoplayToggle.setAttribute('aria-label','Pausar rotación automática');autoplayToggle.title='Pausar rotación automática';autoplayToggle.innerHTML='<span aria-hidden="true">Ⅱ</span>';scheduleAutoplay()};
 slideButtons.forEach(button=>button.addEventListener('click',scheduleAutoplay));
 autoplayToggle.addEventListener('click',()=>autoplayPaused?resumeAutoplay():pauseAutoplay());
 heroRoot?.addEventListener('pointerenter',stopAutoplay);
 heroRoot?.addEventListener('pointerleave',scheduleAutoplay);
 heroRoot?.addEventListener('focusin',stopAutoplay);
 heroRoot?.addEventListener('focusout',event=>{if(!heroRoot.contains(event.relatedTarget))scheduleAutoplay()});
 document.addEventListener('visibilitychange',()=>document.hidden?stopAutoplay():scheduleAutoplay());
 scheduleAutoplay();
}
const studio=document.querySelector('#studio');const fullscreenViewerDialog=document.querySelector('#fullscreen-viewer');let viewer,viewerPromise,viewerKind=null,viewerVersion=0,fullscreenViewer,fullscreenViewerVersion=0,productTransitionVersion=0,introTurn=null,introSession=0,introInteracted=false;const uploadVersions={front:0,back:0};
const studioGallery=document.createElement('section');
studioGallery.className='studio-gallery';
studioGallery.setAttribute('aria-label','Fotografías del diseño');
studioGallery.hidden=true;
studioGallery.innerHTML='<div class="studio-gallery-grid"></div>';
document.querySelector('#live-preview').after(studioGallery);
const syncFeaturedDesignVideo=createFeaturedDesignVideo();
const stagePhoto=document.createElement('div');
stagePhoto.className='studio-stage-photo';
stagePhoto.dataset.catalogVideoHost='';
stagePhoto.hidden=true;
stagePhoto.innerHTML='<img class="studio-stage-photo-image" alt=""><img class="studio-stage-photo-image" alt=""><video class="drop-featured-video studio-stage-video" data-featured-design-video muted playsinline preload="none" aria-hidden="true"></video><button type="button" class="ds-secondary-button drop-featured-video-control" data-featured-video-control hidden>Ver video</button><div class="studio-stage-photo-pills"></div><button type="button" class="studio-stage-photo-nav studio-stage-photo-nav--prev" aria-label="Fotografía anterior"><span aria-hidden="true">‹</span></button><button type="button" class="studio-stage-photo-nav studio-stage-photo-nav--next" aria-label="Fotografía siguiente"><span aria-hidden="true">›</span></button><div class="studio-stage-photo-dots" aria-hidden="true"></div><button type="button" class="studio-stage-photo-pause" aria-pressed="false"><span aria-hidden="true">Ⅱ</span><span>Pausar fotos</span></button>';
document.querySelector('#live-preview').append(stagePhoto);
let galleryKey='',galleryItems=[],photoOpener=null,stageAngle=0,activePhotoIndex=0,photoRotationTimer=null,photoRotationPaused=false,photoTransitionVersion=0,activePhotoImage=null,photoFadeTimer=null;
const stageControls=document.createElement('div');
stageControls.className='studio-view-controls';
stageControls.setAttribute('role','group');
stageControls.setAttribute('aria-label','Controles de vista 3D');
stageControls.innerHTML='<button type="button" data-stage-action="rotate-left" aria-label="Girar prenda a la izquierda">↶</button><button type="button" data-stage-action="rotate-right" aria-label="Girar prenda a la derecha">↷</button><button type="button" data-stage-action="zoom-in" aria-label="Acercar prenda">+</button><button type="button" data-stage-action="zoom-out" aria-label="Alejar prenda">−</button><span class="sr-only" role="status" aria-live="polite"></span>';
document.querySelector('#live-preview').append(stageControls);
stageControls.addEventListener('click',event=>{
 const action=event.target.closest('[data-stage-action]')?.dataset.stageAction;
 if(!action)return;
 cancelIntroTurn();
 if(action.startsWith('rotate'))stageAngle+=action==='rotate-left'?-Math.PI/8:Math.PI/8;
 const apply=created=>{
  if(!created)return;
  if(action.startsWith('rotate'))created.turn(stageAngle);
  else created.zoomBy(action==='zoom-in'?-.5:.5);
  stageControls.querySelector('[role="status"]').textContent=action.startsWith('rotate')?'Prenda girada.':`Acercamiento ${created.zoomPercent()}%.`;
 };
 if(viewer)apply(viewer);else viewerPromise?.then(apply);
});
function closeStagePhoto({restoreFocus=true}={}){
 if(stagePhoto.hidden)return;
 photoTransitionVersion++;
 clearInterval(photoRotationTimer);photoRotationTimer=null;
 clearTimeout(photoFadeTimer);photoFadeTimer=null;activePhotoImage=null;
 stagePhoto.hidden=true;
 syncFeaturedDesignVideo(stagePhoto,false);
 stagePhoto.querySelectorAll('.studio-stage-photo-image').forEach(image=>{image.onload=null;image.onerror=null;image.classList.remove('is-visible');image.style.removeProperty('z-index')});
 const livePreview=document.querySelector('#live-preview');
 livePreview.classList.remove('is-photo-open','is-portrait-photo');
 livePreview.style.removeProperty('--stage-photo-aspect');
 studioGallery.querySelectorAll('[data-gallery-index][aria-pressed="true"]').forEach(button=>button.setAttribute('aria-pressed','false'));
 if(restoreFocus&&photoOpener?.isConnected)photoOpener.focus({preventScroll:true});
 photoOpener=null;
 requestAnimationFrame(()=>viewer?.resize());
}
function showStagePhoto(index){
 const item=galleryItems[index];if(!item)return;
 const transitionVersion=++photoTransitionVersion;
 activePhotoIndex=index;
 studioGallery.querySelectorAll('[data-gallery-index]').forEach(card=>card.setAttribute('aria-pressed',String(Number(card.dataset.galleryIndex)===index)));
 clearTimeout(photoFadeTimer);photoFadeTimer=null;
 const currentImage=activePhotoImage;
 const image=[...stagePhoto.querySelectorAll('.studio-stage-photo-image')].find(candidate=>candidate!==currentImage);
 image.classList.remove('is-visible');
 image.onload=null;image.onerror=null;
 const livePreview=document.querySelector('#live-preview');
 const revealPhoto=()=>{
  if(transitionVersion!==photoTransitionVersion||stagePhoto.hidden||!image.naturalWidth||!image.naturalHeight)return;
  const ratio=image.naturalWidth/image.naturalHeight;
  livePreview.style.setProperty('--stage-photo-aspect',String(ratio));livePreview.classList.toggle('is-portrait-photo',ratio<.9);
  stagePhoto.classList.toggle('is-artwork-fallback',Boolean(item.artworkFallback));
  const design=selectedCatalogDesign();
  const productKind=Object.keys(products).find(kind=>modelProductSlug(kind)===item.productSlug);
  const price=!item.printDetail&&productKind&&designSupportsProduct(design,productKind)?catalogPriceWithPrints(productPrice(productKind,null,null,design),design,productKind):null;
  const icon=productFamilyIcon(({poleras:'men',bodys:'body',totebags:'tote'})[item.productSlug]);
  const designType=design?.acceptsCustomerImage?'Diseño personalizable':design?.featured?'✦ Diseño destacado':'Diseño original';
  stagePhoto.querySelector('.studio-stage-photo-pills').innerHTML=`<span class="studio-stage-photo-product">${icon}<span>${escapeText(item.label)}</span></span><span class="studio-stage-photo-type">${designType}</span>${price==null?'':`<span class="studio-stage-photo-price">Desde ${money(price)}</span>`}`;
  image.style.objectPosition=`${Number(item.focusX)||50}% ${Number(item.focusY)||50}%`;
  image.style.zIndex='2';
  if(currentImage)currentImage.style.zIndex='1';
  image.classList.add('is-visible');activePhotoImage=image;
  syncFeaturedDesignVideo(stagePhoto);
  photoFadeTimer=window.setTimeout(()=>{if(transitionVersion===photoTransitionVersion){currentImage?.classList.remove('is-visible');currentImage?.style.removeProperty('z-index')}},430);
 };
 const preload=new Image();
 preload.onload=()=>{
  if(transitionVersion!==photoTransitionVersion)return;
  image.src=preload.src;
  image.alt=`${item.label} con el diseño ${selectedCatalogDesign()?.name||'elegido'}`;
  if(image.complete)revealPhoto();else image.onload=revealPhoto;
 };
 preload.onerror=()=>{if(transitionVersion===photoTransitionVersion){image.removeAttribute('src');syncFeaturedDesignVideo(stagePhoto)}};
 stagePhoto.dataset.kind=state.kind;stagePhoto.dataset.step=String(state.step);
 stagePhoto.hidden=false;
 syncFeaturedDesignVideo(stagePhoto,false);
 const stageVideo=stagePhoto.querySelector('video');
 stageVideo.dataset.featuredDesignVideo=item.videoPath||'';
 stagePhoto.querySelector('[data-featured-video-control]').dataset.videoLabel=item.label;
 livePreview.classList.add('is-photo-open');
 preload.src=item.src;
 stagePhoto.querySelectorAll('.studio-stage-photo-dots span').forEach((dot,dotIndex)=>dot.classList.toggle('is-active',dotIndex===index));
}
function schedulePhotoRotation(){
 clearInterval(photoRotationTimer);photoRotationTimer=null;
 if(stagePhoto.hidden||photoRotationPaused||introReducedMotion.matches||document.hidden||galleryItems.length<2)return;
 photoRotationTimer=setInterval(()=>{
  if(Object.hasOwn(stagePhoto.dataset,'videoActive'))return;
  showStagePhoto((activePhotoIndex+1)%galleryItems.length);
 },3000);
}
function renderStudioGallery(){
 const design=selectedCatalogDesign();
 const items=studioGalleryItems(design,catalogProducts);
 if(designForProduct(design,'poleras')&&catalogProducts.some(product=>product.slug==='poleras')){
  const {mockups}=normalizePoleraPrints(design.poleraPrints);
  items.push(...Object.entries(mockups).map(([location,path])=>({src:catalogAssetUrl(path),label:POLERA_PRINT_LOCATIONS[location].label,productSlug:'poleras',focusX:50,focusY:50,artworkFallback:true,printDetail:true})));
 }
 if(design&&!items.some(item=>item.productSlug===modelProductSlug(state.kind)&&!item.printDetail)){
  const selectedProduct=modelProductSlug(state.kind);
  const artwork=designForProduct(design,selectedProduct);
  const src=artwork&&artworkUrl(artwork);
  if(src)items.unshift({src,label:'Vista del diseño',productSlug:selectedProduct,focusX:50,focusY:50,artworkFallback:true});
 }
 const key=JSON.stringify([design?.id,design?.name,items]);
 const browsingPhotos=state.mode==='browse'&&items.length>0;
 const singleProduct=browsingPhotos&&items.every(item=>item.productSlug===items[0].productSlug);
 studio.classList.toggle('has-single-gallery-product',singleProduct);
 studioGallery.hidden=!browsingPhotos||items.length===1;
 if(!stagePhoto.hidden&&(!browsingPhotos||stagePhoto.dataset.kind!==state.kind||stagePhoto.dataset.step!==String(state.step)||key!==galleryKey))closeStagePhoto({restoreFocus:false});
 if(key===galleryKey)return;
 galleryKey=key;galleryItems=items;
 stagePhoto.querySelector('.studio-stage-photo-dots').innerHTML=items.length>1?items.map(()=>'<span></span>').join(''):'';
 stagePhoto.querySelectorAll('.studio-stage-photo-nav,.studio-stage-photo-pause,.studio-stage-photo-dots').forEach(control=>control.hidden=items.length<2);
 const grid=studioGallery.querySelector('.studio-gallery-grid');
 grid.replaceChildren(...items.map((item,index)=>{
  const button=document.createElement('button');button.type='button';button.className='studio-gallery-card';button.dataset.galleryIndex=String(index);button.setAttribute('aria-label',`Ver fotografía ${index+1} en el visor: ${item.label}`);button.setAttribute('aria-pressed','false');
  const image=document.createElement('img');image.src=item.src;image.alt=`${item.label} con el diseño ${design.name}`;image.loading='lazy';image.decoding='async';image.style.objectPosition=`${item.focusX}% ${item.focusY}%`;
  const caption=document.createElement('span');caption.className='studio-gallery-caption';caption.innerHTML=`${productFamilyIcon(({poleras:'men',bodys:'body',totebags:'tote'})[item.productSlug])}<span></span>`;caption.querySelector('span').textContent=item.label;
  const productKind=Object.keys(products).find(kind=>modelProductSlug(kind)===item.productSlug);
  const price=!item.printDetail&&productKind&&designSupportsProduct(design,productKind)?catalogPriceWithPrints(productPrice(productKind,null,null,design),design,productKind):null;
  if(price!=null){const pricePill=document.createElement('span');pricePill.className='studio-gallery-price';pricePill.textContent=`Desde ${money(price)}`;button.append(pricePill)}
  button.append(image,caption);return button;
 }));
}
stagePhoto.querySelectorAll('.studio-stage-photo-nav').forEach(button=>button.addEventListener('click',()=>{
 if(galleryItems.length<2)return;
 const direction=button.classList.contains('studio-stage-photo-nav--prev')?-1:1;
 showStagePhoto((activePhotoIndex+direction+galleryItems.length)%galleryItems.length);
 schedulePhotoRotation();
}));
let photoSwipeStart=null;
stagePhoto.addEventListener('touchstart',event=>{
 photoSwipeStart=event.touches.length===1&&!event.target.closest('button')?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;
},{passive:true});
stagePhoto.addEventListener('touchend',event=>{
 if(!photoSwipeStart||galleryItems.length<2)return;
 const touch=event.changedTouches[0];
 const dx=touch.clientX-photoSwipeStart.x,dy=touch.clientY-photoSwipeStart.y;
 photoSwipeStart=null;
 if(Math.abs(dx)<44||Math.abs(dx)<Math.abs(dy)*1.2)return;
 showStagePhoto((activePhotoIndex+(dx<0?1:-1)+galleryItems.length)%galleryItems.length);
 schedulePhotoRotation();
},{passive:true});
stagePhoto.addEventListener('touchcancel',()=>{photoSwipeStart=null},{passive:true});
studioGallery.addEventListener('click',event=>{
 const button=event.target.closest('[data-gallery-index]');
 if(!button)return;
 if(!galleryItems[Number(button.dataset.galleryIndex)])return;
 photoOpener=button;
 showStagePhoto(Number(button.dataset.galleryIndex));
 schedulePhotoRotation();
 if(window.matchMedia('(max-width:760px)').matches)document.querySelector('#live-preview').scrollIntoView({behavior:introReducedMotion.matches?'auto':'smooth',block:'start'});
});
stagePhoto.querySelector('.studio-stage-photo-pause').addEventListener('click',event=>{
 photoRotationPaused=!photoRotationPaused;
 event.currentTarget.querySelector('span:first-child').textContent=photoRotationPaused?'▶':'Ⅱ';
 event.currentTarget.querySelector('span:last-child').textContent=photoRotationPaused?'Reanudar fotos':'Pausar fotos';
 event.currentTarget.setAttribute('aria-pressed',String(photoRotationPaused));
 schedulePhotoRotation();
});
const introReducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const cancelIntroTurn=()=>{introInteracted=true;introTurn?.cancel()};
studio.addEventListener('pointerdown',cancelIntroTurn,{passive:true});
studio.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(event.key))cancelIntroTurn()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelIntroTurn();schedulePhotoRotation()});
introReducedMotion.addEventListener?.('change',event=>{if(event.matches)cancelIntroTurn();schedulePhotoRotation()});
studio.addEventListener('close',()=>{cancelIntroTurn();introSession++;closeStagePhoto({restoreFocus:false});closeFullscreenViewer()});
const previewFallbackTemplate=document.querySelector('.preview-fallback')?.cloneNode(true);
document.querySelector('.preview-fallback')?.setAttribute('hidden','');
const previewLoading=document.createElement('div');
previewLoading.id='studio-viewer-loading';
previewLoading.className='studio-viewer-loading';
previewLoading.setAttribute('role','status');
previewLoading.innerHTML='<span class="studio-viewer-spinner" aria-hidden="true"></span><span>Preparando vista 3D…</span>';
previewLoading.hidden=true;
document.querySelector('#live-preview')?.append(previewLoading);
function setPreviewLoading(loading){
 if(previewLoading)previewLoading.hidden=!loading;
 const container=document.querySelector('#viewer');
 if(container)container.setAttribute('aria-busy',String(loading));
}
function showPreviewLoading(){
 document.querySelector('#viewer')?.replaceChildren();
 setPreviewLoading(true);
}
document.querySelector('#viewer').addEventListener('viewer-ready',event=>{
 const canvas=event.detail?.canvas;
 if(canvas!==document.querySelector('#viewer canvas'))return;
 const finish=()=>{if(canvas===document.querySelector('#viewer canvas'))setPreviewLoading(false)};
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
 canvas.addEventListener('transitionend',transition=>{if(transition.propertyName==='opacity')finish()},{once:true});
 setTimeout(finish,800);
});
function showPreviewFallback(preview){
 const container=document.querySelector('#viewer');
 if(!container||!previewFallbackTemplate)return;
 const shell=previewFallbackTemplate.cloneNode(true);
 shell.hidden=false;
 shell.classList.toggle('body-fallback',preview.kind==='body');
 shell.style.setProperty('--shirt',preview.color||'#f4f0e5');
 const image=shell.querySelector('img');
 if(image){image.hidden=!preview.image;image.alt=preview.kind==='body'?'Tu diseño sobre el body':'Tu diseño sobre la polera';if(preview.image)image.src=preview.image}
 container.replaceChildren(shell);
 setPreviewLoading(false);
}
document.querySelector('#viewer').addEventListener('preview-error',event=>{
 if(!studio.open||state.mode!=='ready')return;
 const {layer,catalogDesign}=event.detail||{};
 if(catalogDesign||state.catalogDesignSlug){
  const print=layer?` «${catalogPrintLabel(layer)}»`:' del catálogo';
  const retry=studio.querySelector('.catalog-studio-print-views')?'Vuelve a elegir esa vista.':'Intenta abrir el diseño de nuevo.';
  toast(`No pudimos mostrar el estampado${print} en 3D. ${retry}`,'error');
 }else toast('No pudimos mostrar tu estampado en 3D. Intenta volver a cargar el archivo.','error');
});
const colorDock=document.createElement('div');colorDock.className='color-dock';colorDock.innerHTML='<span>COLOR</span>';
const sizeDock=document.createElement('div');sizeDock.className='size-dock';sizeDock.innerHTML='<span>TAMAÑO</span><input id="print-scale" type="range" min="0.55" max="1.70" step="0.01" value="1" aria-label="Tamaño del estampado" title="Tamaño calculado automáticamente"><output id="print-scale-value">100%</output>';
const catalogDesignLocked=()=>Boolean(state.catalogDesign);
const maxPrintScale=()=>catalogDesignLocked()?CATALOG_ARTWORK_SCALE:state.isDefault?1:USER_ARTWORK_MAX_SCALE;
const closestPrintSize=scale=>Object.entries(PRINT_SIZE_SCALE).sort((a,b)=>Math.abs(a[1]-scale)-Math.abs(b[1]-scale))[0][0];
const activeAdditionalPrint=()=>state.additionalPrints.find(item=>item.id===state.activePrintId)||null;
const activePrintConfiguration=()=>activeAdditionalPrint()?.configuration||(state.printConfigurations[state.printSide]||(state.printConfigurations[state.printSide]=defaultPrintSideConfiguration(state.printSide)));
const syncScaleControl=()=>{const input=sizeDock.querySelector('input'),config=activePrintConfiguration(),max=maxPrintScale();input.max=max.toFixed(2);state.printScale=Math.min(Number(config.scale)||PRINT_SIZE_SCALE[config.size],max);config.scale=state.printScale;config.size=closestPrintSize(state.printScale);input.value=state.printScale;sizeDock.querySelector('output').textContent=Math.round(state.printScale*100)+'%';input.title=`Tamaño solicitado: ${Math.round(state.printScale*100)}% · el visor lo ajusta si excede la polera · estampado hasta 28 × 40 cm`};
sizeDock.querySelector('input').oninput=e=>{const config=activePrintConfiguration();state.printScale=Math.min(Number(e.target.value),maxPrintScale());config.scale=state.printScale;config.size=closestPrintSize(state.printScale);syncScaleControl();viewer?.update(previewState());persistDraft()};
document.querySelector('.path[data-start="improve"]')?.remove();
const howCatalogLink=document.querySelector('.how .text-link[href="#caminos"]');if(howCatalogLink){howCatalogLink.href='#catalogo';howCatalogLink.textContent='Explorar diseños ↗'}
const footerHowLink=document.querySelector('.footer-how-link[href="#caminos"]');if(footerHowLink){footerHowLink.href='#catalogo';footerHowLink.innerHTML='Explorar catálogo <span aria-hidden="true">↗</span>'}
document.querySelector('#caminos')?.remove();
const pathsIntro=document.querySelector('#caminos .section-heading p');if(pathsIntro)pathsIntro.innerHTML='Un camino para llegar<br>a tu polera favorita.';const ideaPath=document.querySelector('.path[data-start="custom"] .path-top');if(ideaPath&&ideaPath.firstChild)ideaPath.firstChild.textContent='01 / MI IDEA ';
const ideaCard=document.querySelector('.path[data-start="custom"]');if(ideaCard){const ideaCopy=ideaCard.querySelector('p');if(ideaCopy)ideaCopy.outerHTML='<div class="path-stepper"><div><b>01</b><i class="step-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 4 6 6M4 20l3-7L17 3l4 4L11 17l-7 3Zm2-6 4 4M5 5h3M6.5 3.5v3M18 14h3M19.5 12.5v3"/></svg></i><span>Trae tu idea.<small>Una foto, un dibujo o un diseño hecho con IA.</small></span></div><div><b>02</b><i class="step-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg></i><span>Sube tu archivo al estudio.</span></div><div><b>03</b><i class="step-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11a8 8 0 0 1-9 8 9 9 0 0 1-4-.9L3 20l1.8-4A8 8 0 1 1 21 11Z"/></svg></i><span>Lo afinamos contigo.</span></div></div>';ideaCard.querySelector('.path-art')?.insertAdjacentHTML('beforeend','<img class="custom-doodles" src="/idea-collage.png" alt=""><img class="custom-shirt-image" src="/idea-shirt.png" alt="Ejemplo de polera personalizada">')}
const ideaLink=document.querySelector('.path[data-start="custom"] .text-link');if(ideaLink)ideaLink.innerHTML='Empezar mi idea <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
const primaryCtaMarkup='Empezar mi idea <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
document.querySelector('.hero-personalize')?.remove();
const primaryCtas=[...document.querySelectorAll('.nav-cta[data-start],.hero-copy [data-start],.closing [data-start]')];
primaryCtas.forEach(cta=>{cta.classList.add('primary-idea-cta');cta.dataset.start='ready';cta.innerHTML=primaryCtaMarkup});
ideaLink?.classList.add('primary-idea-cta');
function previewState(){
 const preview=studioPreviewState(state,DEFAULT_PLACEHOLDER_IMAGE);
 if(state.catalogDesignSlug){const design=catalogDesigns.find(item=>item.id===state.catalogDesignSlug);preview.catalogPrintLayout=catalogPrintLayoutFor(design,modelProductSlug(state.kind));}
 return preview;
}
function updateFullscreenZoomStatus(){const status=document.querySelector('#fullscreen-zoom-status'),value=fullscreenViewer?.zoomPercent?.();if(status&&Number.isFinite(value))status.value=`${value}%`}
function disposeFullscreenViewer(){fullscreenViewerVersion++;fullscreenViewer?.dispose();fullscreenViewer=null;document.querySelector('#fullscreen-viewer-canvas')?.replaceChildren()}
function closeFullscreenViewer(){if(fullscreenViewerDialog?.open)fullscreenViewerDialog.close();else disposeFullscreenViewer()}
async function openFullscreenViewer(){
 const renderState=previewState();
 if(!renderState.image&&!renderState.printLayers?.length)return;
 const host=document.querySelector('#fullscreen-viewer-canvas');
 const wantedKind=state.kind==='tote'?'tote':'shirt';
 disposeFullscreenViewer();
 const version=fullscreenViewerVersion;
 host.replaceChildren(Object.assign(document.createElement('span'),{textContent:'Preparando vista…'}));
 openDialog(fullscreenViewerDialog);
 try{
  const module=await import(wantedKind==='tote'?'./tote-viewer.js':'./garment.js');
  const created=wantedKind==='tote'?await module.createToteViewer(host,renderState,{minDistance:2.8}):await module.createViewer(host,renderState,{cameraDistance:5.8,minDistance:3.15});
  if(version!==fullscreenViewerVersion||!fullscreenViewerDialog.open){created.dispose();return}
  fullscreenViewer=created;
  created.face(state.printSide,activePrintConfiguration().placement);
  created.resize();
  updateFullscreenZoomStatus();
 }catch(error){
  if(version===fullscreenViewerVersion){host.replaceChildren(Object.assign(document.createElement('p'),{className:'fullscreen-viewer-error',textContent:'No pudimos abrir la vista 3D. Vuelve a intentarlo.'}));console.warn('No pudimos abrir la vista ampliada:',error)}
 }
}
document.querySelector('#open-fullscreen-viewer')?.addEventListener('click',openFullscreenViewer);
document.querySelector('#close-fullscreen-viewer')?.addEventListener('click',closeFullscreenViewer);
document.querySelector('#fullscreen-zoom-out')?.addEventListener('click',()=>{fullscreenViewer?.zoomBy(.65);updateFullscreenZoomStatus()});
document.querySelector('#fullscreen-zoom-in')?.addEventListener('click',()=>{fullscreenViewer?.zoomBy(-.65);updateFullscreenZoomStatus()});
document.querySelector('#fullscreen-reset-view')?.addEventListener('click',()=>{fullscreenViewer?.reset();updateFullscreenZoomStatus()});
fullscreenViewerDialog?.addEventListener('close',disposeFullscreenViewer);
function syncPreview(){
 const checkoutPreview=document.querySelector('#checkout-cart-preview');
 renderStudioGallery();
 if(state.step===3&&!state.catalogDesignCustomerImage){document.querySelector('#reference-panel').hidden=true;document.querySelector('#live-preview').hidden=true;renderCheckoutCartPreview();checkoutPreview.hidden=false;return}
 if(checkoutPreview)checkoutPreview.hidden=true;
 if(state.mode==='browse'){
  const livePreview=document.querySelector('#live-preview');
  livePreview.hidden=false;
  livePreview.classList.remove('is-forging');
  stageControls.hidden=true;
  if(viewer||viewerPromise){viewerVersion++;viewer?.dispose();viewer=null;viewerPromise=null;viewerKind=null;introTurn?.cancel();introTurn=null}
  previewLoading.hidden=true;
  if(stagePhoto.hidden&&galleryItems.length){
   const selectedProduct=modelProductSlug(state.kind);
   const selectedIndex=galleryItems.findIndex(item=>item.productSlug===selectedProduct);
   showStagePhoto(selectedIndex<0?0:selectedIndex);
   schedulePhotoRotation();
  }
  return;
 }
 const petPlaceholder=Boolean(state.catalogDesignCustomerImage);
 const sideImage=activeAdditionalPrint()?.image||state.images?.[state.printSide]||'';
 const catalogPreviewReady=Boolean(catalogDesignLocked()&&sideImage);
 const showSample=Boolean(!petPlaceholder&&state.isDefault&&!state.catalogDesign&&!sideImage);
 const renderState=previewState(),hasArtwork=Boolean(renderState.printLayers?.length||renderState.image);
 const isForging=!petPlaceholder&&!hasArtwork&&!showSample&&!catalogPreviewReady,showMockup=Boolean(petPlaceholder||hasArtwork||showSample);
 const livePreview=document.querySelector('#live-preview');livePreview.hidden=!(isForging||showMockup);livePreview.classList.toggle('is-forging',isForging);
 stageControls.hidden=!showMockup;
 let story=livePreview.querySelector('.studio-personalization-story');
 const personalizedDesign=state.catalogDesignCustomerImage&&selectedCatalogDesign();
 if(personalizedDesign&&sideImage){
  if(!story){story=document.createElement('div');story.className='studio-personalization-story';livePreview.append(story)}
  const storyKey=JSON.stringify([personalizedDesign.id,personalizedDesign.customerPhotoSubject,personalizedDesign.personalizationArrow]);
  if(story.dataset.key!==storyKey){story.innerHTML=catalogPetStory(personalizedDesign.personalizationArrow,personalizedDesign.customerPhotoSubject,true);story.dataset.key=storyKey}
 }else story?.remove();
 renderCatalogPrintViews();
 const liveEyebrow=livePreview.querySelector(':scope > .eyebrow');if(liveEyebrow){liveEyebrow.hidden=false;liveEyebrow.textContent=catalogPreviewReady?`TU DISEÑO ELEGIDO, EN ${state.kind==='tote'?'LA TOTE BAG':state.kind==='body'?'EL BODY':'LA POLERA'}`:'UNA VISTA A TU PRÓXIMA FAVORITA'}
 let effects=livePreview.querySelector('.forge-3d-effects');
 if(!effects){const particles=Array.from({length:34},(_,index)=>`<i style="--i:${index};--x:${5+(index*37)%90}%;--y:${8+(index*53)%84}%;--s:${3+(index%5)*1.4}px;--drift:${-34+(index*29)%68}px;--duration:${2.6+(index%6)*.28}s"></i>`).join('');livePreview.insertAdjacentHTML('beforeend',`<div class="forge-3d-effects" aria-hidden="true"><div class="forge-3d-halo"></div><div class="forge-3d-scan"></div><div class="forge-3d-particles">${particles}</div><div class="forge-3d-status"><span></span><div><strong></strong><small></small></div></div></div>`);effects=livePreview.querySelector('.forge-3d-effects')}
 effects.hidden=!isForging;if(isForging){effects.querySelector('strong').textContent=sideImage?'Afinando tu mockup…':'Tu próxima polera empieza acá.';effects.querySelector('small').textContent=sideImage?'Te mostraremos una vista previa al terminar la revisión.':'Sube tu diseño y míralo tomar forma en este lienzo.'}
 const panel=document.querySelector('#reference-panel');panel.hidden=true;panel.replaceChildren();
 const fallbackShell=document.querySelector('.preview-fallback');
 if(fallbackShell){fallbackShell.classList.toggle('body-fallback',state.kind==='body');fallbackShell.style.setProperty('--shirt',state.color);const fallback=fallbackShell.querySelector('img');if(fallback){fallback.hidden=!renderState.image;fallback.alt=state.kind==='body'?'Tu diseño sobre el body':'Tu diseño sobre la polera';if(!fallback.hidden)fallback.src=renderState.image}}
 if((isForging||showMockup)&&studio.open){const wantedKind=state.kind==='tote'?'tote':'shirt';if(viewerKind!==wantedKind){viewer?.dispose();viewer=null;viewerPromise=null;introTurn=null;viewerKind=wantedKind;viewerVersion++;stageAngle=0;showPreviewLoading()}viewer?.update(renderState);if(!viewerPromise){const version=viewerVersion,session=introSession;viewerPromise=import(wantedKind==='tote'?'./tote-viewer.js':'./garment.js').then(async m=>{const created=wantedKind==='tote'?await m.createToteViewer(document.querySelector('#viewer'),renderState):await m.createViewer(document.querySelector('#viewer'),renderState,{cameraDistance:4.9});if(version!==viewerVersion){created.dispose();return null}viewer=created;introTurn=createIntroTurn({turn:created.turn,reducedMotion:()=>introReducedMotion.matches});requestAnimationFrame(()=>requestAnimationFrame(()=>{if(session!==introSession||introInteracted||!studio.open||viewer!==created)return;if(state.printSide==='back'||activePrintConfiguration().placement.startsWith('sleeve_'))faceSelectedSide();else if(!introReducedMotion.matches)introTurn.start()}));return viewer}).catch(()=>{if(version===viewerVersion){viewerPromise=null;showPreviewFallback(renderState);stageControls.hidden=true;toast('El visor 3D no está disponible en este navegador.','error')}return null})}
 viewerPromise?.then(created=>{created?.update(renderState);created?.resize()})}
 if(fullscreenViewerDialog?.open)fullscreenViewer?.update(renderState);
}
function renderCheckoutCartPreview(){normalizeCartPrices();const target=document.querySelector('#checkout-cart-preview');if(!target)return;const items=cart,itemCount=cart.reduce((sum,item)=>sum+item.quantity,0),designCount=cart.length,shipping=state.shippingQuote?.amount,hasQuote=Boolean(state.shippingQuote),total=cartTotal()+(shipping||0)-state.couponDiscount,couponSummary=state.couponDiscount?`−${money(state.couponDiscount)}`:'Disponible';target.innerHTML=`<span class="eyebrow">TU PEDIDO · ${designCount} ${designCount===1?'DISEÑO':'DISEÑOS'} · ${itemCount} ${itemCount===1?'PRODUCTO':'PRODUCTOS'}</span><h3>Resumen del pedido</h3><div class="checkout-cart-preview-list">${items.map((item,index)=>{const image=item.catalogDesignCustomerImage?'':catalogPreviewForCart(item.catalogDesignSlug,item.modelCode)||item.designPreview,breakdown=cartItemBreakdown(item);return `<article><div class="checkout-cart-preview-art" style="--cart-color:${safe(item.color)}">${image?`<img src="${safe(image)}" alt="Diseño ${index+1} de tu pedido">`:`<span>${safe(item.initial)}</span>`}</div><div><strong>${safe(cartProductLabel(item))}</strong>${item.isGift?'<span class="checkout-gift-badge">Para regalo</span>':''}<small>Talla ${safe(sizeLabel(item.modelCode,item.size))} · ${safe(cartColorLabel(item))} · ${safe(item.sides)} · ${item.quantity} ${item.quantity===1?'unidad':'unidades'}</small>${item.catalogPoleraPrints?'':`<small class="cart-item-placement">${safe(cartPrintConfigurationLabel(item))}</small>`}${cartBreakdownMarkup(item)}<div class="checkout-cart-line-total"><span>Total del producto</span><b>${money(breakdown.line)}</b></div></div></article>`}).join('')}</div><div class="checkout-cart-preview-total"><table><tbody><tr><th scope="row">Subtotal de productos</th><td>${money(cartTotal())}</td></tr><tr><th scope="row">Despacho</th><td>${hasQuote?(shipping?money(shipping):'Gratis'):'Por calcular'}</td></tr><tr class="checkout-cart-preview-coupon"><th scope="row">Cupón de descuento</th><td>${couponSummary}</td></tr>${hasQuote?`<tr class="checkout-cart-preview-grand-total"><th scope="row">Total</th><td>${money(total)}</td></tr>`:''}</tbody></table></div>`}
function openStudio(mode='choose',kind){giftSelection=false;state.mode=mode;state.cartItemId=null;state.checkoutAsGuest=false;introSession++;introInteracted=false;introTurn?.reset();introTurn=null;if(mode==='browse'){photoRotationPaused=false;const pause=stagePhoto.querySelector('.studio-stage-photo-pause');pause.querySelector('span:first-child').textContent='Ⅱ';pause.querySelector('span:last-child').textContent='Pausar fotos';pause.setAttribute('aria-pressed','false')}if(kind){state.kind=kind;state.size=products[kind].sizes[0]}state.step=1;studio.showModal();document.body.classList.add('locked');renderStep();loadProductPrices()}
function resetIdea(){
 detailsDisclosure=createDisclosureState();detailsDisclosureScope='own';publicFlowStates.clear();state.referencesBusy=false;
 state.catalogDesignCustomerImage=false;
 state.catalogDesignPurchaseMode='base';
 state.catalogDesignName=null;
 try{localStorage.removeItem(CATALOG_DRAFT_KEY)}catch{}
 [...Object.values(state.images),...state.references.map(reference=>reference.url)].forEach(url=>{if(url?.startsWith('blob:'))URL.revokeObjectURL(url)});
 Object.assign(state,{mode:'choose',kind:'basic',size:'M',color:'#ffffff',variantId:null,image:'',images:{front:'',back:''},files:{front:'',back:''},uploadFiles:{front:null,back:null},cloudSaved:{front:false,back:false},additionalPrints:[],activePrintId:null,references:[],creativeRequestId:crypto.randomUUID(),creativeOrderId:null,uploaded:false,isDefault:true,file:'',catalogDesign:null,catalogDesignSlug:null,assessment:null,assessments:{front:null,back:null},printSide:'front',printSides:[],printScale:1,printConfigurations:{front:defaultPrintSideConfiguration('front'),back:defaultPrintSideConfiguration('back')},printAdjustmentsOpen:false,checking:false,checkingSide:'',artworkTone:'',qualityAccepted:false,qualityReview:false,customIdea:'',customName:'',customEmail:'',customPhone:'',customSubmitted:false,customChannel:null});
}
function beginIdea(){resetIdea();openStudio('choose')}
document.querySelector('[data-bring-design]')?.addEventListener('click',beginIdea);
document.querySelectorAll('[data-start]').forEach(button=>button.onclick=()=>beginIdea());
const catalogSection=document.createElement('section');
catalogSection.id='catalogo';
catalogSection.className='section ready-catalog';
catalogSection.setAttribute('aria-labelledby','catalog-title');
catalogSection.innerHTML=`<div class="section-heading catalog-heading"><div><span class="eyebrow">DISEÑOS LISTOS PARA ELEGIR</span><h2 id="catalog-title">Explora diseños originales.</h2></div><p>Elige uno y personalízalo a tu pinta.</p></div><div class="catalog-actions"></div><div class="catalog-results-bar"><p class="catalog-count" aria-live="polite" aria-atomic="true"></p><button type="button" class="catalog-reset" hidden>Limpiar filtros <span aria-hidden="true">↺</span></button></div><div class="catalog-grid"></div>`;
document.querySelector('.ticker').after(catalogSection);
const trustStrip=document.createElement('section');
trustStrip.className='trust-strip';
trustStrip.setAttribute('aria-label','Beneficios de comprar en droska SHIRT');
trustStrip.innerHTML=`<ul><li><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M39 8C23 9 12 17 10 34c12 2 23-5 29-26Z"/><path d="M8 41c7-11 14-18 25-25"/></svg><span><strong>Diseños originales</strong><small>Creaciones exclusivas Droska.</small></span></li><li><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 12h23v22H6zM29 21h7l6 7v6H29z"/><circle cx="14" cy="36" r="4"/><circle cx="36" cy="36" r="4"/></svg><span><strong>Despachos a todo Chile</strong><small>Rápido y seguro.</small></span></li><li><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5c5 4 10 6 16 7v11c0 10-6 17-16 21C14 40 8 33 8 23V12c6-1 11-3 16-7Z"/><path d="m17 24 5 5 10-11"/></svg><span><strong>Compra segura</strong><small>Tus datos siempre protegidos.</small></span></li></ul>`;
catalogSection.before(trustStrip);
let dropExplore=null;
if(useDropWall){
document.querySelector('.drop-intro').after(catalogSection);
catalogSection.after(trustStrip);
dropExplore=document.createElement('section');
dropExplore.className='drop-explore';
dropExplore.setAttribute('aria-labelledby','drop-explore-title');
dropExplore.innerHTML='<div class="drop-explore-heading"><h2 id="drop-explore-title">Recién llegados</h2><span aria-hidden="true"></span><button type="button" data-explore-all>Ver todos los diseños <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button></div><div class="drop-explore-track"></div>';
catalogSection.after(dropExplore);
dropExplore.addEventListener('click',event=>{
 if(event.target.closest('[data-explore-all]')){
  catalogFilterMode='designs';catalogView='designs';
  renderCatalogWithMotion().then(()=>{catalogSection.querySelector('[data-catalog-view="designs"]')?.focus();catalogSection.scrollIntoView({behavior:introReducedMotion.matches?'auto':'smooth'})});
  return;
 }
 const button=event.target.closest('[data-explore-design]');
 if(!button)return;
 void chooseCatalogDesign(button);
});

document.querySelector('.ticker').remove();
document.body.classList.add('drop-wall-enabled');
document.querySelector('main').prepend(document.querySelector('.drop-intro-decor'));
const pageDots=document.createElement('div');pageDots.className='drop-page-dots';pageDots.setAttribute('aria-hidden','true');document.body.prepend(pageDots);
}
const PET_COLLECTION_PREVIEW_LIMIT=6;
const petCollectionSection=document.createElement('section');
petCollectionSection.className='pet-collection';
petCollectionSection.hidden=true;
petCollectionSection.setAttribute('aria-labelledby','pet-collection-title');
petCollectionSection.innerHTML=`<div class="pet-collection-lookbook">
 <div class="pet-collection-intro">
  <h2 id="pet-collection-title">Tu mascota <span>en una polera.</span></h2>
  <p>Envíanos una foto. Ilustramos a tu mascota en el estilo que elijas.</p>
 </div>
 <figure class="pet-collection-preview">
  <div class="pet-collection-visual"></div>
  <figcaption class="pet-collection-name"></figcaption>
 </figure>
 <div class="pet-collection-controls">
  <fieldset class="pet-collection-picker">
   <legend>Elige un estilo</legend>
   <div class="pet-collection-options"></div>
  </fieldset>
  <button type="button" class="pet-collection-choice ds-cta ds-cta--md" data-product="poleras">
   <span class="pet-collection-choice-label">Personalizar este estilo</span>${dropArrowIcon}
  </button>
  <button type="button" class="pet-collection-all" hidden>Ver más estilos ${dropArrowIcon}</button>
  <figure class="pet-collection-example">
   <img src="/hero-customization.webp" alt="La foto de un perro junto a su retrato ilustrado y estampado en una polera" width="1254" height="1254" loading="lazy" decoding="async">
   <figcaption>Ejemplo de<br> foto a estampado</figcaption>
  </figure>
 </div>
</div>`;
document.querySelector(useDropWall?'.drop-intro':'.hero').after(petCollectionSection);
const petCollectionVisual=petCollectionSection.querySelector('.pet-collection-visual');
const petCollectionName=petCollectionSection.querySelector('.pet-collection-name');
const petCollectionPicker=petCollectionSection.querySelector('.pet-collection-picker');
const petCollectionOptions=petCollectionSection.querySelector('.pet-collection-options');
const petCollectionChoice=petCollectionSection.querySelector('.pet-collection-choice');
const petCollectionAll=petCollectionSection.querySelector('.pet-collection-all');
let petCollectionStyles=[];
petCollectionAll.addEventListener('click',()=>openCatalogCollection(petCollectionAll.dataset.collection,'poleras'));
petCollectionOptions.addEventListener('change',event=>{
 const design=petCollectionStyles.find(style=>style.id===event.target.value);
 if(design)showPetCollectionStyle(design);
});
petCollectionChoice.addEventListener('click',async()=>{
 const focusStyle=()=>petCollectionChoice.focus({preventScroll:true});
 petCollectionPicker.disabled=true;
 try{await chooseCatalogDesign(petCollectionChoice,{mode:'ready'})}
 finally{petCollectionPicker.disabled=false}
 if(studio.open)studio.addEventListener('close',focusStyle,{once:true});
 else focusStyle();
});
const catalogDialog=document.createElement('dialog');
catalogDialog.className='catalog-dialog';
catalogDialog.setAttribute('aria-labelledby','catalog-dialog-title');
catalogDialog.innerHTML=`<div class="catalog-dialog-shell"><header class="catalog-dialog-head"><div><span class="eyebrow">DISEÑOS DE LA COLECCIÓN</span><h2 id="catalog-dialog-title"></h2><p class="catalog-dialog-count"></p></div><button type="button" class="catalog-dialog-close ds-icon-button close-button" data-close aria-label="Cerrar colección"><span aria-hidden="true"></span></button></header><div class="catalog-dialog-body"><div class="catalog-dialog-grid"></div><p class="catalog-dialog-note">Elige un diseño para abrirlo en el estudio. Después podrás seleccionar modelo, talla y color, y revisar los estampados.</p></div></div>`;
document.body.append(catalogDialog);
const designDialog=document.createElement('dialog');
designDialog.className='catalog-dialog catalog-design-dialog catalog-dialog--single';
designDialog.setAttribute('aria-labelledby','catalog-design-dialog-title');
designDialog.innerHTML=`<div class="catalog-dialog-shell"><header class="catalog-dialog-head"><div><span class="eyebrow">DISEÑO DE LA COLECCIÓN</span><h2 id="catalog-design-dialog-title"></h2><p class="catalog-design-dialog-collection"></p></div><button type="button" class="catalog-dialog-close ds-icon-button close-button" data-close aria-label="Cerrar diseño"><span aria-hidden="true"></span></button></header><div class="catalog-dialog-body"><div class="catalog-dialog-grid"></div><button type="button" class="catalog-view-all" data-view-collection>Ver toda la colección <span aria-hidden="true">→</span></button></div></div>`;
document.body.append(designDialog);
document.querySelector('.closing p').textContent='Parte con un diseño del catálogo o crea el tuyo desde cero. A tu pinta.';
let catalogAvailable=false;
let catalogMotionPending=false;
function catalogPetArrow(focus,variant='main',fromRight=Number(focus?.x??50)<50){
 const x=Number(focus?.x??50),y=Number(focus?.y??50);
 const startX=fromRight?80:20,startY=64;
 const controlX=(startX+x)/2,controlY=Math.max(startY,y)+22;
 const angle=Math.atan2(y-controlY,x-controlX),head=3.6;
 const leftX=x-head*Math.cos(angle-.6),leftY=y-head*Math.sin(angle-.6);
 const rightX=x-head*Math.cos(angle+.6),rightY=y-head*Math.sin(angle+.6);
 const path=`M${startX} ${startY} Q${controlX} ${controlY} ${x} ${y} M${leftX} ${leftY} L${x} ${y} ${rightX} ${rightY}`;
 return `<svg class="catalog-pet-arrow catalog-pet-arrow--${variant}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="catalog-pet-arrow-outline" d="${path}"/><path d="${path}"/></svg>`;
}
function catalogPetStory(arrowFocus,subject='pets',centerArrow=false){
 const fromRight=Number(arrowFocus?.x??50)<50;
 if(subject==='people')return `<div class="catalog-pet-story${fromRight?' catalog-pet-story--right':''}" aria-hidden="true"><div class="catalog-pet-polaroid catalog-pet-polaroid--dog"><span class="catalog-person-photo"><img src="/people-reference-diptych.webp" alt="" loading="lazy"></span><span>Tu familia</span></div><div class="catalog-pet-polaroid catalog-pet-polaroid--cat"><span class="catalog-person-photo catalog-person-photo--second"><img src="/people-reference-diptych.webp" alt="" loading="lazy"></span><span>Tus amigos</span></div>${catalogPetArrow(centerArrow?{x:50,y:50}:arrowFocus,'main',fromRight)}</div><span class="sr-only">Ejemplo visual: fotos de familiares o amigos apuntan al diseño final. Puedes usar una foto de colegas también.</span>`;
 return `<div class="catalog-pet-story${fromRight?' catalog-pet-story--right':''}" aria-hidden="true"><div class="catalog-pet-polaroid catalog-pet-polaroid--dog"><img src="/pet-reference-dog.webp" alt="" loading="lazy"><span>Tu perro</span></div><div class="catalog-pet-polaroid catalog-pet-polaroid--cat"><img src="/pet-reference-cat.webp" alt="" loading="lazy"><span>Tu gato</span></div>${catalogPetArrow(centerArrow?{x:50,y:50}:arrowFocus,'main',fromRight)}</div><span class="sr-only">Ejemplo visual: fotos separadas de tu perro y tu gato apuntan al diseño final.</span>`;
}
const catalogProductFamily=slug=>({poleras:'men',bodys:'body',totebags:'tote'})[slug];
const catalogProductName=slug=>catalogProducts.find(product=>product.slug===slug)?.name||({poleras:'Poleras',bodys:'Bodys',totebags:'Totebags'})[slug]||slug;
function catalogCardProduct(designs,cardKey,defaultSlug=''){
 const options=catalogProductOptions(catalogProducts,designs);
 const requested=catalogCardProducts.get(cardKey)||(selectedCatalogProduct!=='all'?selectedCatalogProduct:'')||defaultSlug;
 const selected=options.some(product=>product.slug===requested)?requested:(options[0]?.slug||'');
 return {options,selected};
}
function catalogProductBadges(designs,selected,cardKey){
 return catalogProductToggleMarkup({products:catalogProductOptions(catalogProducts,designs),selected,cardKey});
}
function catalogMissingMockup(design){
 const product=catalogProductName(design.previewProductSlug);
 return `<div class="catalog-missing-mockup">${productFamilyIcon(catalogProductFamily(design.previewProductSlug))}<strong>${safe(product)}</strong><span>Mockup pendiente</span><small>Vista del diseño para este producto</small>${artworkUrl(design)?`<img src="${safe(artworkUrl(design))}" alt="Diseño ${safe(design.name)} sin mockup de ${safe(product)}" loading="lazy">`:''}</div>`;
}
function showPetCollectionStyle(design){
 const {x,y}=design.mockupFocus;
 petCollectionVisual.innerHTML=design.featuredPhoto
  ?`<img class="pet-collection-photo" src="${safe(design.featuredPhoto)}" alt="Polera con el diseño ${safe(design.name)}" style="object-position:${x}% ${y}%" loading="lazy" decoding="async">`
  :catalogMissingMockup(design);
 petCollectionName.textContent=design.name;
 petCollectionChoice.dataset.design=design.id;
 petCollectionChoice.setAttribute('aria-label',`Personalizar este estilo · ${design.name}`);
}
function renderPetCollection(){
 const feature=catalogAvailable?storefrontPetCollection(collections,catalogDesigns,catalogProducts):null;
 petCollectionSection.hidden=!feature;
 if(!feature)return;
 const {collection,styles}=feature;
 petCollectionStyles=styles.slice(0,PET_COLLECTION_PREVIEW_LIMIT).map(style=>designWithProductMockup(style,'poleras'));
 const selected=petCollectionStyles.find(style=>style.id===petCollectionChoice.dataset.design)||petCollectionStyles[0];
 petCollectionOptions.innerHTML=petCollectionStyles.map(design=>{
  const {x,y}=design.mockupFocus;
  const image=design.featuredPhoto||artworkUrl(design);
  return `<label class="pet-collection-option">
   <input type="radio" name="pet-collection-style" value="${safe(design.id)}"${design===selected?' checked':''}>
   <span class="pet-collection-option-body">
    <img src="${safe(image)}" alt="" style="object-position:${x}% ${y}%" loading="lazy" decoding="async">
    <span class="pet-collection-option-name">${safe(design.name)}</span>
   </span>
  </label>`;
 }).join('');
 showPetCollectionStyle(selected);
 petCollectionAll.dataset.collection=collection.id;
 petCollectionAll.hidden=styles.length<=PET_COLLECTION_PREVIEW_LIMIT;
}
function catalogPreviewDesign(design,defaultSlug,productSlug=selectedCatalogProduct){return designWithProductMockup(design,productSlug,defaultSlug,catalogProducts.filter(product=>product.active!==false).map(product=>product.slug))}
function catalogDesignPrice(design,productSlug){
 if(productSlug==='totebags')return productPrice('tote','M',null,design);
 if(productSlug==='bodys')return productPrice('body',null,null,design);
 if(productSlug==='poleras')return catalogPriceWithPrints(productPrice('basic','M',null,design),design,'basic');
 return null;
}
function refreshCatalogDialogPrices(){
 for(const dialog of [catalogDialog,designDialog]){
  if(!dialog.open)continue;
  for(const card of dialog.querySelectorAll('.catalog-design-card')){
   const design=catalogDesigns.find(item=>item.id===card.dataset.designId),price=card.querySelector('.catalog-price');
   if(design&&price)price.textContent=priceLabel(catalogDesignPrice(design,card.dataset.productSlug));
  }
 }
}
function catalogModalPrintDetails(design){
 const {primary,additional,mockups}=normalizePoleraPrints(design.poleraPrints);
 const locations=[primary,...Object.keys(additional)];
 const photos=locations.filter(location=>mockups[location]);
 if(locations.length===1&&primary==='front'&&!photos.length)return '';
 const label=locations.map(location=>POLERA_PRINT_LOCATIONS[location].label).join(' · ');
 const photoButton=(title,url='')=>`<button type="button" class="ds-secondary-button" data-print-photo="${safe(url)}" aria-pressed="${!url}">${title}</button>`;
 return `<div class="catalog-print-details"><p><strong>Estampados</strong> ${label}</p>${photos.length?`<div class="catalog-print-photo-options" role="group" aria-label="Fotos de detalle">${photoButton('Vista general')}${photos.map(location=>photoButton(POLERA_PRINT_LOCATIONS[location].label,catalogAssetUrl(mockups[location]))).join('')}</div><p class="catalog-print-photo-status" role="status"></p>`:''}</div>`;
}
function catalogDesignCard(design,index,collection,preferredProduct='',wall=false,wallFeatured=false,inDialog=false,shareCollection=false){
 const sourceDesign=design;
 const cardKey=`design:${design.id}`;
 const productChoice=catalogCardProduct([design],cardKey,preferredProduct||collection?.productSlug);
 design=catalogPreviewDesign(design,collection?.productSlug,productChoice.selected);
 const productSlug=design.previewProductSlug;
 const commerceSupported=['poleras','bodys','totebags'].includes(productSlug);
 const chooseLabel=commerceSupported?'Ver diseño':'Próximamente';
 const mainFocus=design.mockupFocus||{x:50,y:50};
 const hoverFocus=design.mockupHoverFocus||{x:50,y:50};
 const personalizationArrow=design.personalizationArrow||{x:50,y:50};
 const mainFocusStyle=`--catalog-focus-x:${mainFocus.x}%;--catalog-focus-y:${mainFocus.y}%`;
 const hoverFocusStyle=`--catalog-hover-focus-x:${hoverFocus.x}%;--catalog-hover-focus-y:${hoverFocus.y}%`;
 const petStory=Boolean(design.acceptsCustomerImage);
 const visual=design.featuredPhoto?`<img class="catalog-3d catalog-featured-photo${productSlug==='totebags'?' catalog-featured-photo--tote':''}" style="${mainFocusStyle}" src="${design.featuredPhoto}" alt="Foto principal del diseño ${safe(design.name)}">${design.featuredPhotoHover?`<img class="catalog-3d catalog-featured-photo-hover${productSlug==='totebags'?' catalog-featured-photo--tote':''}" style="${hoverFocusStyle}" src="${design.featuredPhotoHover}" alt="" aria-hidden="true">`:''}`:catalogMissingMockup(design);
 const shareUrl=collection?catalogCollectionDialogPath(collection.id):'';
 const printDetails=inDialog&&productSlug==='poleras'?catalogModalPrintDetails(sourceDesign):'';
 const price=priceLabel(catalogDesignPrice(design,productSlug));
 const clip=catalogDesignVideoUrl(design.id,productSlug,design.featuredVideo);
 const video=clip?`<video class="drop-featured-video" data-featured-design-video="${safe(clip)}" muted playsinline preload="none" aria-hidden="true" disablepictureinpicture></video>`:'';
 const videoControl=clip?`<button type="button" class="drop-featured-video-control ${inDialog?'ds-secondary-button':'catalog-card-video-control'}" data-featured-video-control data-video-label="${safe(design.name)}" hidden>${inDialog?'Ver video':`<span class="catalog-card-video-control-content"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path class="catalog-card-video-play" d="M5 2.5 13 8l-8 5.5z"/><rect class="catalog-card-video-stop" x="3.5" y="3.5" width="9" height="9" rx="1"/></svg><span data-featured-video-label>Ver video</span></span>`}</button>`:'';
 if(wall){
  const personalizationStory=petStory&&design.featuredPhoto?catalogPetStory(personalizationArrow,design.customerPhotoSubject):'';
  return `<article class="catalog-card drop-collection drop-design-card${petStory?' catalog-card--pet-story':''}${design.featured||wallFeatured?' drop-collection--featured':''}" data-design-id="${safe(design.id)}" data-preview-id="${safe(design.id)}" data-product-slug="${safe(productSlug)}" data-catalog-video-host><div class="catalog-visual catalog-visual--${safe(design.surface)} catalog-theme-${index%4}"><button type="button" class="drop-collection-link" data-design="${safe(design.id)}" data-product="${safe(productSlug)}"${commerceSupported?'':' disabled'} aria-label="${safe(chooseLabel)} para ${safe(design.name)}"><span class="drop-card-media">${visual.replaceAll('<img ',`<img loading="${index<3?'eager':'lazy'}" decoding="async" `)}${video}${personalizationStory}</span><span class="drop-labels">${petStory?'<span class="drop-personalizable">Diseño personalizable</span>':`<span class="drop-collection-type">${wallFeatured?'✦ Diseño destacado':design.featured?'✦ Destacado':'Diseño original'}</span>`}</span><span class="drop-design-price">${price}</span><span class="drop-caption"><span><small>${safe(collection?.label||'Diseño original')}</small><strong>${safe(design.name)}</strong>${commerceSupported?'':'<small>Próximamente</small>'}</span>${dropArrowMarkup('Ver diseño')}</span></button>${videoControl}</div></article>`;
 }

 return `<article class="catalog-card catalog-design-card${petStory?' catalog-card--pet-story':''}" data-design-id="${safe(design.id)}" data-preview-id="${safe(design.id)}" data-product-slug="${safe(productSlug)}" data-catalog-video-host><div class="catalog-visual catalog-visual--${safe(design.surface)} catalog-theme-${index%4}">${design.featured?'<span class="catalog-featured-pill">Destacado</span>':''}<span class="catalog-design-kicker"><span aria-hidden="true">✦</span> Diseño original</span><span class="catalog-design-number" aria-hidden="true">${String(index+1).padStart(2,'0')}</span>${visual}${video}${videoControl}${printDetails?'<img class="catalog-print-photo" hidden alt="">':''}${petStory&&design.featuredPhoto?catalogPetStory(personalizationArrow,design.customerPhotoSubject):''}<span class="catalog-price">${price}</span></div><div class="catalog-card-info"><div>${inDialog?catalogProductBadges([sourceDesign],productChoice.selected,cardKey):''}${collection?`<span class="catalog-design-collection">${safe(collection.label)}</span>`:''}<h3>${safe(design.name)}</h3><details class="catalog-description"><summary><span class="catalog-description-show">Ver descripción</span><span class="catalog-description-hide">Ocultar descripción</span></summary><p>${safe(design.caption)}</p></details>${printDetails}</div></div><div class="catalog-card-actions"><button type="button" class="catalog-choose ds-cta" data-design="${safe(design.id)}" data-product="${safe(productSlug)}"${commerceSupported?'':' disabled'} aria-label="${safe(chooseLabel)} para ${safe(design.name)}">${chooseLabel} <span aria-hidden="true">→</span></button>${shareCollection?`<button type="button" class="catalog-share share-button" data-share-url="${safe(shareUrl)}" data-share-title="Colección ${safe(collection.label)} · Droska" data-share-text="Mira esta colección de Droska.">${shareIcon}<span>Compartir colección</span></button>`:''}</div></article>`;
}
function catalogCollectionCard(item,index,productDesigns){
 const designs=filterCatalog(item.id,productDesigns);
 const cardKey=`collection:${item.id}`;
 const productChoice=catalogCardProduct(designs,cardKey,item.productSlug);
 const compatibleDesigns=productChoice.selected?designs.filter(design=>designAppliesToProduct(design,productChoice.selected)):designs;
 const sourceCover=[...compatibleDesigns].sort(compareCatalogPriority)[0];
 const cover=sourceCover?catalogPreviewDesign(sourceCover,item.productSlug,productChoice.selected):null;
 const count=designs.length,countText=designCountLabel(count),preview=cover?` data-preview-id="${cover.id}"`:'';
 const productSlug=cover?.previewProductSlug||productChoice.selected||item.productSlug||'poleras';
 const mainFocus=cover?.mockupFocus||{x:50,y:50},hoverFocus=cover?.mockupHoverFocus||{x:50,y:50};
 const mainFocusStyle=`--catalog-focus-x:${mainFocus.x}%;--catalog-focus-y:${mainFocus.y}%`,hoverFocusStyle=`--catalog-hover-focus-x:${hoverFocus.x}%;--catalog-hover-focus-y:${hoverFocus.y}%`;
 const coverVisual=cover?.featuredPhoto?`<img class="catalog-3d catalog-featured-photo${productSlug==='totebags'?' catalog-featured-photo--tote':''}" style="${mainFocusStyle}" src="${cover.featuredPhoto}" alt="Portada de la colección ${safe(item.label)} en ${safe(catalogProductName(productSlug))}">${cover.featuredPhotoHover?`<img class="catalog-3d catalog-featured-photo-hover${productSlug==='totebags'?' catalog-featured-photo--tote':''}" style="${hoverFocusStyle}" src="${cover.featuredPhotoHover}" alt="" aria-hidden="true">`:''}`:cover?catalogMissingMockup(cover):`<div class="catalog-empty-cover" aria-hidden="true"><span>+</span><small>PRIMER DISEÑO</small></div>`;
 const petStory=Boolean(cover?.acceptsCustomerImage),petArrowFocus=cover?.personalizationArrow||{x:50,y:50};
 if(!useDropWall){
 return `<article class="catalog-card catalog-collection-card${petStory?' catalog-card--pet-story':''}" data-collection-id="${safe(item.id)}" data-product-slug="${safe(productSlug)}"${preview}><div class="catalog-visual catalog-visual--${safe(cover?.surface||'pink')} catalog-theme-${index%4}"><div class="catalog-status-pills">${item.featured?'<span class="catalog-featured-pill">Destacada</span>':''}${item.isNewCollection?'<span class="catalog-new-collection-pill">Nueva colección</span>':''}</div><span class="catalog-card-collection">COLECCIÓN</span><span class="collection-count-pill">${countText}</span>${coverVisual}${petStory&&cover?.featuredPhoto?catalogPetStory(petArrowFocus,cover?.customerPhotoSubject): ''}<button type="button" class="catalog-round-arrow" data-open-collection="${safe(item.id)}" data-product="${safe(productSlug)}" aria-label="Ver colección ${safe(item.label)} en ${safe(catalogProductName(productSlug))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7h8v8"/></svg></button></div><div class="catalog-card-info"><div><h3>${safe(item.label)}</h3><p>${cover?(petStory?(cover?.customerPhotoSubject==='people'?'De la foto de alguien especial a un diseño único.':'De tu foto de mascota a un diseño único.'):'Diseños listos para llevar.'):'Colección lista para recibir diseños.'}</p></div></div><div class="catalog-card-actions"><button type="button" class="catalog-choose ds-cta" data-open-collection="${safe(item.id)}" data-product="${safe(productSlug)}" aria-label="Ver colección ${safe(item.label)}, ${countText}, en ${safe(catalogProductName(productSlug))}">Ver colección <span aria-hidden="true">→</span></button></div></article>`;
 }
 const dropCoverVisual=coverVisual.replaceAll('<img ',`<img loading="${index<3?'eager':'lazy'}" decoding="async" `)+(petStory&&cover?.featuredPhoto?catalogPetStory(petArrowFocus,cover?.customerPhotoSubject):'');
 return `<article class="catalog-card catalog-collection-card drop-collection${petStory?' catalog-card--pet-story':''}${item.featured?' drop-collection--featured':''}" data-collection-id="${safe(item.id)}" data-product-slug="${safe(productSlug)}"${preview}><div class="catalog-visual catalog-visual--${safe(cover?.surface||'pink')} catalog-theme-${index%4}"><button type="button" class="drop-collection-link" data-open-collection="${safe(item.id)}" data-product="${safe(productSlug)}" aria-label="Ver colección ${safe(item.label)}, ${countText}, en ${safe(catalogProductName(productSlug))}"><span class="drop-card-media">${dropCoverVisual}</span><span class="drop-labels">${petStory?'':'<span class="drop-collection-type">Colección</span>'}${item.isNewCollection?'<span class="drop-new">Nueva colección</span>':''}${petStory?'<span class="drop-personalizable">Diseño personalizable</span>':''}</span>${item.featured?`<span class="drop-featured-count">${countText}</span>`:''}<span class="drop-caption">${item.featured?'<span class="drop-photo-badge"><i aria-hidden="true">✦</i> Colección destacada</span>':''}<span><small class="drop-featured-overline">${item.featured?'✦ SELECCIÓN DESTACADA':countText}</small><strong>${safe(item.label)}</strong>${item.featured?`<span class="drop-featured-description">${petStory?(cover?.customerPhotoSubject==='people'?'De la foto de alguien especial a un diseño único.':'De tu foto de mascota a un diseño único.'):'Diseños originales para llevar a tu manera.'}</span>`:''}</span>${item.featured?'':dropArrowMarkup('')}</span></button></div></article>`;
}
function featuredDropDesignCard(design,collection){
 let markup=catalogDesignCard(design,0,collection,'',true,true);
 markup=markup.replace(`data-design-id="${safe(design.id)}"`, `data-collection-id="${safe(collection.id)}" data-design-id="${safe(design.id)}"`);
 return markup;
}
function renderDropCollectionSections(shownCollections,productDesigns){
 const sectionMarkup=shownCollections.map((collection,sectionIndex)=>{
  const allDesigns=filterCatalog(collection.id,productDesigns);
  const cardKey=`collection:${collection.id}`;
  const productChoice=catalogCardProduct(allDesigns,cardKey,collection.productSlug);
  const compatibleDesigns=productChoice.selected?allDesigns.filter(design=>designAppliesToProduct(design,productChoice.selected)):allDesigns;
  const coverDesign=[...compatibleDesigns].sort(compareCatalogPriority)[0];
  const designLimit=Math.max(1,Math.min(12,Number(collection.homeDesignLimit)||4));
  const designs=allDesigns.filter(design=>design.id!==coverDesign?.id).slice(0,Math.max(0,designLimit-1)).map((design,index)=>catalogDesignCard(design,index+1,collection,'',true));
  const entries=[featuredDropDesignCard(coverDesign,collection),...designs];
  const plan=planDropWall(entries.length),sectionId=`drop-section-${String(collection.id).replace(/[^a-z0-9_-]/gi,'-')}`;
  const createTile=plan.filler?`<button type="button" class="drop-create-tile${plan.filler.columns<=3?' drop-create-tile--narrow':''}${plan.filler.rows===1?' drop-create-tile--short':''}" data-drop-create><span class="drop-create-eyebrow">¿TIENES UNA IDEA?</span><strong>Trae tu<br> diseño</strong><span class="drop-create-tile-copy">Tu foto, tu dibujo o un diseño de IA.<br>Hazlo a tu pinta.</span><span class="drop-create-tile-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 18 18 6M6 6h12v12"/></svg></span></button>`:'';
  const cards=entries.join('');
  return `<section class="drop-collection-section" aria-labelledby="${sectionId}-title"><div class="drop-collection-section-head"><div class="drop-collection-section-copy"><span class="eyebrow"><i aria-hidden="true"></i>${collection.featured?'Selección destacada':'Colección'}</span><h2 id="${sectionId}-title">${safe(collection.label)}</h2></div><span class="drop-collection-section-count">${designCountLabel(allDesigns.length)}</span></div><div class="catalog-grid drop-wall drop-wall--auto drop-collection-section-grid" data-section-id="${safe(collection.id)}" style="--drop-auto-tracks:${plan.rowHeights.map(height=>`${height}px`).join(' ')||'none'}">${cards}${createTile}</div><button type="button" class="drop-collection-more" data-open-collection="${safe(collection.id)}" data-product="${safe(collection.productSlug||'poleras')}">Ver esta colección <span aria-hidden="true">↗</span></button></section>`;
 }).join('');
 return sectionMarkup||'<p class="catalog-empty">No hay colecciones disponibles.</p>';
}
function renderCatalog(){
  const animateCatalogChange=catalogMotionPending;
  catalogMotionPending=false;
  const activeDesigns=catalogDesigns.filter(design=>design.active!==false&&catalogProductOptions(catalogProducts,[design]).length);
  const productOptions=catalogProductOptions(catalogProducts,activeDesigns);
  if(selectedCatalogProduct!=='all'&&!productOptions.some(product=>product.slug===selectedCatalogProduct))selectedCatalogProduct='all';
  const productDesigns=catalogProductDesigns(activeDesigns,selectedCatalogProduct);
  const activeCollections=collections.filter(collection=>productDesigns.some(design=>design.collection===collection.id));
  const visibleCategories=catalogCategories.filter(category=>activeCollections.some(collection=>collection.category===category.id));
  if(selectedCatalogCategory!=='all'&&!visibleCategories.some(category=>category.id===selectedCatalogCategory))selectedCatalogCategory='all';
  const shownCollections=selectedCatalogCategory==='all'?activeCollections:activeCollections.filter(collection=>collection.category===selectedCatalogCategory);
  const shownDesigns=shownCollections.flatMap(collection=>filterCatalog(collection.id,productDesigns).map(design=>({design,collection})));
  const isDesignView=catalogView==='designs';
  const displayedCount=isDesignView?shownDesigns.length:shownCollections.length;
  const itemLabel=isDesignView?(displayedCount===1?'diseño':'diseños'):(displayedCount===1?'colección':'colecciones');
  const scope=[selectedCatalogCategory!=='all'?visibleCategories.find(category=>category.id===selectedCatalogCategory)?.label:'',selectedCatalogProduct!=='all'?catalogProductName(selectedCatalogProduct):''].filter(Boolean);
  catalogSection.querySelector('.catalog-count').textContent=catalogAvailable?`${displayedCount} ${itemLabel}${scope.length?` · ${scope.join(' · ')}`:''}`:'Mostrando ejemplos. El catálogo publicado no está disponible para comprar en este momento.';
  catalogSection.querySelector('.catalog-reset').hidden=!scope.length;
  catalogSection.querySelector('.catalog-actions').innerHTML=catalogFiltersMarkup({view:catalogView,mode:catalogFilterMode,category:selectedCatalogCategory,product:selectedCatalogProduct,columns:catalogGridColumns,categories:visibleCategories,products:['poleras','bodys','totebags'].map(slug=>productOptions.find(item=>item.slug===slug)||{slug,name:catalogProductName(slug),disabled:true})});
  const grid=catalogSection.querySelector('.catalog-grid');
  if(dropExplore?.parentElement===grid)catalogSection.after(dropExplore);
  if(useDropWall&&!isDesignView){
   grid.innerHTML=renderDropCollectionSections(shownCollections,productDesigns);
   const sections=grid.querySelectorAll('.drop-collection-section');
   if(sections.length>=2){
    const explore=document.createElement('section');
    explore.className='drop-collection-links';
    explore.setAttribute('aria-labelledby','drop-collection-links-title');
    explore.innerHTML=`<h2 id="drop-collection-links-title">Explora colecciones</h2><div class="drop-collection-links-grid">${activeCollections.map(collection=>{const count=productDesigns.filter(design=>design.collection===collection.id).length;return `<button type="button" data-open-collection="${safe(collection.id)}" data-product="${safe(collection.productSlug||'poleras')}" aria-label="Ver colección ${safe(collection.label)}, ${designCountLabel(count)}"><strong>${safe(collection.label)}</strong><span>${designCountLabel(count)} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></span></button>`}).join('')}</div>`;
    sections[1].after(explore);
   }
  }else{
   grid.innerHTML=isDesignView?shownDesigns.map(({design,collection},index)=>catalogDesignCard(design,index,collection,'',useDropWall)).join(''):shownCollections.map((item,index)=>catalogCollectionCard(item,index,productDesigns)).join('');
  }
  if(useDropWall){
  if(!isDesignView){
   grid.querySelectorAll('.drop-collection-section-grid').forEach(sectionGrid=>{
    const plan=planDropWall(sectionGrid.querySelectorAll('.drop-collection').length);
    sectionGrid.classList.toggle('drop-wall--tablet-complete',!plan.tabletNeedsFiller);
    const place=(element,position)=>{if(!element||!position)return;element.style.setProperty('--drop-column',position.column);element.style.setProperty('--drop-columns',position.columns);element.style.setProperty('--drop-row',position.row);element.style.setProperty('--drop-rows',position.rows)};
    sectionGrid.querySelectorAll('.drop-collection').forEach((card,index)=>place(card,plan.cards[index]));
    const tile=sectionGrid.querySelector('.drop-create-tile');
    place(tile,plan.filler);
    tile?.classList.toggle('drop-create-tile--narrow',plan.filler?.columns<=3);
    tile?.classList.toggle('drop-create-tile--short',plan.filler?.rows===1);
   });
  }
  const wallPlan=planDropWall(shownCollections.length);
  if(false&& !isDesignView&&wallPlan.filler){
   grid.insertAdjacentHTML('beforeend',`<button type="button" class="drop-create-tile" data-drop-create><svg class="drop-create-blueprint" viewBox="0 0 520 480" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<g fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
<!-- Balanced shirt: relaxed sleeves, broad torso and shallow ribbed neck. -->
<g transform="translate(22 30)">
<path d="M64 40 91 26Q115 44 139 26L166 40 230 83 201 124 185 110V252H45V110L29 124 0 83Z"/>
<path d="M91 26Q96 61 115 61T139 26M64 40 45 110M166 40 185 110M45 242h140M5 88l24 30M225 88l-24 30"/>
<rect x="84" y="91" width="62" height="90" rx="2" stroke-dasharray="4 5"/>
<path d="M115 79v114M77 136h76" stroke-dasharray="2 6"/>
<g opacity=".45"><path d="M4 26v226m-4-226h8m-8 226h8M45 270h140m-140-4v8m140-8v8"/></g>
</g>
<!-- Tote: straight rectangular bag with two flat, moderately long handles. -->
<g transform="translate(300 34)">
<path d="M20 87h132l-5 166H25Z"/>
<path d="M28 95h116l-5 150H33ZM55 87V39Q55 7 86 7T117 39v48M64 87V39q0-23 22-23t22 23v48M48 87v14m17-14v14m42-14v14m17-14v14"/>
<rect x="51" y="126" width="70" height="84" rx="2" stroke-dasharray="4 5"/>
<path d="M86 115v107M42 168h88" stroke-dasharray="2 6"/>
<g opacity=".45"><path d="M169 87v166m-4-166h8m-8 166h8M25 270h122m-122-4v8m122-8v8"/></g>
</g>
<!-- Tape: one continuous ribbon, with a consistent width and a soft folded end. -->
<g transform="translate(39 367) rotate(-8 90 25)">
<path d="M0 0h143a23 23 0 0 1 0 46H73a13 13 0 0 1 0-26h70a3 3 0 0 0 0-6H0ZM73 20v26"/>
<path d="M12 0v9m12-9v6m12-6v9m12-9v6m12-6v9m12-9v6m12-6v9m12-9v6m12-6v9m12-9v6m12-6v9M88 36v10m12-10v6m12-6v10m12-10v6m12-6v10"/>
</g>
<!-- Baby body: rounded hips, curved leg openings and a short snap closure. -->
<g transform="translate(308 338) scale(.9)">
<path d="M37 18 61 6q19 14 38 0l24 12 31 29-20 28-23-15v31q0 22-21 36v13H70v-13Q49 113 49 91V60L26 75 6 47Z"/>
<path d="M61 6q2 26 19 26T99 6M37 18l29 10m57-10-29 10M49 91q16 6 21 36m41-36q-16 6-21 36M70 132h20"/>
<circle cx="75" cy="136" r="1.3"/><circle cx="85" cy="136" r="1.3"/>
<rect x="61" y="48" width="38" height="42" rx="2" stroke-dasharray="4 5"/>
<g opacity=".45"><path d="M172 6v134m-4-134h8m-8 134h8"/></g>
</g>
<!-- Construction guides remain outside the garment silhouettes. -->
<g opacity=".25" stroke-dasharray="3 7"><path d="M270 22v438M16 322h488"/></g>
</g>
<g fill="currentColor" font-family="monospace" font-size="8" text-anchor="middle" letter-spacing="2" opacity=".8">
<text x="137" y="320">POLERA</text><text x="386" y="320">TOTE BAG</text><text x="380" y="478">BODY BEBÉ</text><text x="124" y="439">HUINCHA / TALLER</text>
</g></svg><span class="drop-create-eyebrow">¿TIENES UNA IDEA?</span><strong>Trae tu<br> diseño</strong><span class="drop-create-tile-copy">Tu foto, tu dibujo o un diseño de IA.<br>Hazlo a tu pinta.</span><span class="drop-create-tile-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 18 18 6M6 6h12v12"/></svg></span><svg class="drop-create-tile-spark" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 7v86M7 50h86M20 20l60 60M80 20 20 80"/></svg></button>`);
  }
  grid.classList.toggle('drop-wall',isDesignView);
  grid.classList.toggle('drop-wall--auto',false);
  grid.classList.toggle('drop-wall--tablet-complete',!wallPlan.tabletNeedsFiller);
  grid.style.setProperty('--drop-auto-tracks',wallPlan.rowHeights.map(height=>`${height}px`).join(' ')||'none');

  grid.classList.toggle('drop-wall--with-promo',Boolean(grid.querySelector('.drop-create-tile')));
  grid.style.setProperty('--drop-full-rows',String(Math.floor(shownCollections.length/4)*2));
  grid.classList.toggle('drop-design-wall',isDesignView);
  }
  grid.classList.toggle('drop-collection-sections',useDropWall&&!isDesignView);
  syncFeaturedDesignVideo(grid);
  grid.classList.toggle('catalog-grid--filtering',animateCatalogChange);
  grid.classList.toggle('catalog-grid--four',catalogGridColumns===4);
  grid.querySelectorAll('.catalog-card').forEach((card,index)=>{
    const id=card.dataset.designId||card.dataset.collectionId;
    if(id)card.style.viewTransitionName=`catalog-card-${String(id).replace(/[^a-z0-9_-]/gi,'-')}`;
    card.style.setProperty('--catalog-entry-index',index);
  });
  if(!isDesignView){
    grid.querySelectorAll('.catalog-collection-card').forEach(card=>{
      const pill=card.querySelector('.catalog-featured-pill');
      if(pill){
        card.classList.add('catalog-collection-card--featured');
        pill.className='catalog-featured-pill catalog-featured-pill--collection';
        pill.textContent='Colección destacada';
        card.querySelector('.catalog-card-info>div')?.insertAdjacentHTML('afterbegin','<span class="catalog-featured-overline"><span aria-hidden="true">✦</span> Selección destacada</span>');
      }
    });
  }
  if(useDropWall){positionDropExplore();renderDropExplore(shownDesigns,isDesignView);dropHeroSearch?.refresh()}
  renderFooterCatalog();
  (isDesignView?shownDesigns.map(item=>item.design):shownDesigns.map(item=>item.design)).forEach(design=>{if(design&&!design.featuredPhoto)showCatalogMockup(design.id)});
}
function positionDropExplore(){
 if(!dropExplore)return;
 const grid=catalogSection.querySelector('.catalog-grid');
 grid.before(dropExplore);
}
function renderDropExplore(entries,isDesignView){
 const recent=entries.filter(({design})=>Number.isFinite(new Date(design.createdAt).getTime())).sort((a,b)=>new Date(b.design.createdAt)-new Date(a.design.createdAt)).slice(0,6);
 dropExplore.hidden=isDesignView||!recent.length;
 if(dropExplore.hidden)return;
 dropExplore.querySelector('.drop-explore-track').innerHTML=recent.map(({design,collection})=>{
  const preview=catalogPreviewDesign(design,collection.productSlug);
  const image=preview.featuredPhoto||artworkUrl(preview);
  const focus=preview.mockupFocus||{x:50,y:50};
  return `<button type="button" class="drop-explore-card${preview.featuredPhoto?'':' drop-explore-card--art'}" data-explore-design="${safe(design.id)}" data-design="${safe(design.id)}" data-product="${safe(preview.previewProductSlug)}" aria-label="Ver diseño ${safe(design.name)}, colección ${safe(collection.label)}">${image?`<img src="${safe(image)}" alt="${safe(design.name)} en ${safe(catalogProductName(preview.previewProductSlug))}" loading="lazy" decoding="async" style="object-position:${Number(focus.x)}% ${Number(focus.y)}%">`:'<span class="drop-explore-placeholder">Mockup pendiente</span>'}<span class="drop-explore-caption"><small>${safe(collection.label)}</small><strong>${safe(design.name)}</strong><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg></span></button>`;
 }).join('');
}
function renderCatalogWithMotion({animate=true}={}){
  catalogMotionPending=animate;
  if(!animate){
    renderCatalog();
    return Promise.resolve();
  }
  if(introReducedMotion.matches||typeof document.startViewTransition!=='function'){
    renderCatalog();
    return Promise.resolve();
  }
  document.documentElement.classList.add('catalog-view-transition');
  const transition=document.startViewTransition(()=>renderCatalog());
  transition.finished.then(
    ()=>document.documentElement.classList.remove('catalog-view-transition'),
    ()=>document.documentElement.classList.remove('catalog-view-transition')
  );
  return transition.updateCallbackDone;
}
function arrangeSingleCatalogDialog(dialog){
 if(!dialog.classList.contains('catalog-dialog--single'))return;
 const info=dialog.querySelector('.catalog-card-info>div');
 const products=info?.querySelector('.catalog-product-badges');
 const description=info?.querySelector('.catalog-description');
 if(description)description.open=true;
 if(!info||!products)return;
 const group=document.createElement('div');
 group.className='catalog-single-products';
 const label=document.createElement('span');
 label.className='catalog-single-products-label';
 label.textContent='Elige el producto';
 group.append(label,products);
 info.insertBefore(group,info.querySelector('.catalog-print-details'));
}
function openCatalogCollection(collectionId,productSlug=''){
 const collection=collections.find(item=>item.id===collectionId);if(!collection)return;
 catalogDialog.dataset.collectionId=collectionId;
 catalogDialog.dataset.productSlug=productSlug;
 const activeProduct=productSlug||(selectedCatalogProduct!=='all'?selectedCatalogProduct:'all');
 const designs=catalogProductDesigns(filterCatalog(collectionId,catalogDesigns),activeProduct).filter(design=>catalogProductOptions(catalogProducts,[design]).length);
 catalogDialog.classList.toggle('catalog-dialog--single',designs.length===1);
 catalogDialog.classList.toggle('catalog-dialog--compact',designs.length===2);
 catalogDialog.classList.toggle('catalog-dialog--three-up',designs.length===3);
 catalogDialog.querySelector('#catalog-dialog-title').textContent=collection.label;
 catalogDialog.querySelector('.catalog-dialog-count').textContent=`${designCountLabel(designs.length)} en esta colección`;
 catalogDialog.querySelector('.catalog-dialog-note').textContent=designs.some(design=>design.acceptsCustomerImage)?'Elige un diseño. Si se personaliza con una foto, podrás subirla y enviar tus indicaciones al equipo.':'Elige un diseño para abrirlo en el estudio. Después podrás seleccionar modelo, talla y color, y revisar los estampados.';
 catalogDialog.querySelector('.catalog-dialog-grid').innerHTML=designs.length?designs.map((design,index)=>catalogDesignCard(design,index,collection,activeProduct==='all'?'':activeProduct,false,false,true)).join(''):`<div class="catalog-empty-collection"><span aria-hidden="true">+</span><h3>Esta colección aún no tiene diseños.</h3><p>Cuando agregues el primero desde el panel, aparecerá aquí automáticamente.</p></div>`;
 arrangeSingleCatalogDialog(catalogDialog);
 syncFeaturedDesignVideo(catalogDialog);
 if(!catalogDialog.open)catalogDialog.showModal();document.body.classList.add('locked');
 designs.forEach(design=>{if(!design.featuredPhoto)showCatalogMockup(design.id)});
}
function openCatalogDesign(design,collection,preferredProduct=''){
  designDialog.dataset.designId=design.id;
  designDialog.querySelector('#catalog-design-dialog-title').textContent=design.name;
  designDialog.querySelector('.catalog-design-dialog-collection').textContent=collection.label;
  designDialog.querySelector('.catalog-dialog-grid').innerHTML=catalogDesignCard(design,0,collection,preferredProduct,false,false,true,true);
  arrangeSingleCatalogDialog(designDialog);
  syncFeaturedDesignVideo(designDialog);
  designDialog.querySelector('[data-view-collection]').dataset.collectionId=collection.id;
  if(!designDialog.open)designDialog.showModal();document.body.classList.add('locked');
  if(!design.featuredPhoto)showCatalogMockup(design.id);
}
const catalogMockups=new Map();
const catalogMockupKeys=new Map();
function renderHeroCatalogSamples(){
 const target=document.querySelector('.hero-catalog-samples');if(!target)return;
 const shirtCollectionIds=new Set(collections.filter(collection=>(collection.productSlug||'poleras')==='poleras').map(collection=>collection.id));
 const candidates=catalogDesigns.filter(design=>design.active!==false&&shirtCollectionIds.has(design.collection));
 const selectedIds=storefrontSettings.hero_catalog_design_ids||[];
 const selected=selectedIds.map(id=>candidates.find(design=>Number(design.databaseId)===Number(id))).filter(Boolean);
 const picks=selected.length===3?selected:candidates.slice(0,3);
 target.innerHTML=picks.map(source=>{const design=designWithProductMockup(source,'poleras');const image=design.featuredPhoto||catalogMockups.get(design.id);return `<figure class="hero-catalog-sample" role="listitem">${image?`<img src="${image}" alt="${design.featuredPhoto?'Foto principal':'Polera de colección'}: ${safe(design.name)}">`:`<span class="hero-catalog-sample-loader" role="status"><i aria-hidden="true"></i><span>Preparando diseño</span></span>`}</figure>`}).join('');
}
function showCatalogMockup(id){
 const design=catalogDesigns.find(item=>item.id===id);if(design?.featuredPhoto){renderHeroCatalogSamples();return}
 const image=catalogMockups.get(id);if(!image)return;
 const cards=[...document.querySelectorAll('.catalog-card')].filter(item=>item.dataset.previewId===id);
 for(const card of cards){const visual=card.querySelector('.catalog-visual'),mockup=visual.querySelector('.catalog-3d');if(!mockup||visual.querySelector('.catalog-missing-mockup'))continue;mockup.src=image;mockup.hidden=false;visual.classList.add('is-3d');visual.removeAttribute('aria-busy');visual.querySelector('.catalog-viewer-loading')?.remove()}
 renderHeroCatalogSamples();
}
function loadCatalogArtwork(design){
 const source=artworkUrl(design);
 const load=(useCors)=>new Promise((resolve,reject)=>{
  const artwork=new Image();
  if(useCors&&/^https?:/i.test(source))artwork.crossOrigin='anonymous';
  artwork.onload=()=>resolve(artwork);
  artwork.onerror=()=>reject(new Error('No se pudo cargar el archivo del diseño'));
  artwork.src=source;
 });
 // Preferimos CORS para los previews que necesitan inspección, pero una
 // imagen pública no debería impedir abrir el estudio mientras se propaga la
 // política CORS del dominio de R2.
 return load(true).catch(()=>load(false));
}
function drawContainedArtwork(context,image,width,height){
 context.clearRect(0,0,width,height);const scale=Math.min(width/image.naturalWidth,height/image.naturalHeight);const drawWidth=image.naturalWidth*scale,drawHeight=image.naturalHeight*scale;context.drawImage(image,(width-drawWidth)/2,(height-drawHeight)/2,drawWidth,drawHeight);
}
async function prepareCatalogMockups(){
 const pending=catalogDesigns.flatMap(design=>{
  if(design.featuredPhoto||design.active===false)return [];
  const productSlug=designForProduct(design,'poleras')?'poleras':'totebags';
  const productDesign=designForProduct(design,productSlug);
  if(!productDesign)return [];
  const key=previewKey(design,productSlug,artworkUrl(productDesign));
  return needsGeneratedPreview(design,key,catalogMockupKeys)?[{design,productSlug,productDesign,key}]:[];
 });
 if(!pending.length)return;
 let viewport,viewer,toteViewer,toteViewport;
 try{
  const {createViewer}=await import('./garment.js');
  viewport=document.createElement('div');viewport.className='catalog-render-viewport';viewport.setAttribute('aria-hidden','true');document.body.append(viewport);
  const preview={kind:'basic',color:'#ffffff',image:'',printSide:'front',printScale:1.4,assessment:null,catalogPreview:true};
  viewer=await createViewer(viewport,preview,{cameraDistance:5.15});
  for(const {design,productSlug,productDesign,key} of pending){
   let activeViewer=viewer;
   const previewColor=productSlug==='totebags'?(eligibleVariants('tote','M',design)[0]?.color||'#d9c7a4'):normalizeSampleColor(design.sampleColor);
   if(productSlug==='totebags'){if(!toteViewer){toteViewport=document.createElement('div');toteViewport.className='catalog-render-viewport';toteViewport.setAttribute('aria-hidden','true');document.body.append(toteViewport);const {createToteViewer}=await import('./tote-viewer.js');toteViewer=await createToteViewer(toteViewport,{...preview,kind:'tote',size:'M',color:previewColor})}activeViewer=toteViewer}
   const artwork=await loadCatalogArtwork(productDesign);
   const canvas=document.createElement('canvas');canvas.width=1800;canvas.height=2160;
   drawContainedArtwork(canvas.getContext('2d'),artwork,canvas.width,canvas.height);
   await activeViewer.update({...preview,kind:productSlug==='totebags'?'tote':'basic',size:'M',color:previewColor,image:canvas.toDataURL('image/png'),catalogDesign:true,catalogPrintLayout:catalogPrintLayoutFor(design,productSlug)});
   catalogMockups.set(design.id,activeViewer.snapshot());
   catalogMockupKeys.set(design.id,key);
   showCatalogMockup(design.id);
  }
 }catch(error){console.warn('Se conserva la vista alternativa del catálogo:',error)}
 finally{viewer?.dispose();viewport?.remove();toteViewer?.dispose();toteViewport?.remove()}
}
let catalogRenderStarted=false,catalogMockupPromise=null,catalogMockupRerun=false;
function requestCatalogMockups(){
 if(!catalogRenderStarted)return;
 if(catalogMockupPromise){catalogMockupRerun=true;return catalogMockupPromise}
 catalogMockupPromise=prepareCatalogMockups().finally(()=>{catalogMockupPromise=null;if(catalogMockupRerun){catalogMockupRerun=false;requestCatalogMockups()}});
 return catalogMockupPromise;
}
renderCatalog();
renderHeroCatalogSamples();
let catalogRefreshPending=null;
async function refreshCatalog(){
 if(catalogRefreshPending)return catalogRefreshPending;
 catalogRefreshPending=(async()=>{
  const result=await loadCatalog(supabase);
  if(result.source==='fallback'){
   console.warn('No se pudo cargar el catálogo publicado:',result.error);
   catalogAvailable=false;renderCatalog();renderPetCollection();
   return;
  }
  const wasAvailable=catalogAvailable;catalogAvailable=true;
  const productsChanged=JSON.stringify(catalogProducts)!==JSON.stringify(result.productTypes);
  catalogProducts=result.productTypes;
  updateCommerceNav();
  publishedProductSlugs=new Set(result.designs.filter(design=>design.active!==false).flatMap(design=>Object.keys(designProductArtworks(design))));
  homeCatalogProducts=result.productTypes.filter(product=>publishedProductSlugs.has(product.slug));
  const publicCollections=collectionsWithDesigns(result.collections,result.designs);
  const publicCollectionIds=new Set(publicCollections.map(collection=>collection.id));
  const publicDesigns=result.designs.filter(design=>publicCollectionIds.has(design.collection));
  publishedCollections=publicCollections;
  publishedDesigns=publicDesigns;
  const previousDesign=selectedCatalogDesign();
  const before=JSON.stringify([catalogCategories,collections,catalogDesigns]);
  const after=JSON.stringify([result.categories,publicCollections,publicDesigns]);
  catalogCategories=result.categories;collections=publicCollections;catalogDesigns=publicDesigns;
  if(state.catalogDesignSlug){
   const savedDesign=catalogDesigns.find(design=>design.id===state.catalogDesignSlug);
   if(savedDesign){
    applyCatalogDesignPurchaseMode(savedDesign,state.catalogDesignPurchaseMode);state.catalogDesignName=savedDesign.name;state.catalogDesign=savedDesign.name;
    if(JSON.stringify(savedDesign)!==JSON.stringify(previousDesign)&&designSupportsProduct(savedDesign,state.kind)){
     const kind=state.kind;
     try{
      const artwork=await prepareCatalogArtwork(savedDesign,kind);
      if(state.catalogDesignSlug===savedDesign.id&&state.kind===kind){applyCatalogArtwork(artwork);if(studio.open&&state.step!==3)renderStep()}
     }catch(error){console.warn('No pudimos actualizar la vista del diseño:',error)}
    }
   }
   else{state.catalogDesign=null;state.catalogDesignName=null;state.catalogDesignSlug=null;state.catalogDesignCustomerImage=false;state.catalogDesignPurchaseMode='base'}
  }
  if(variantRows.length)reconcileVariant(selectedCatalogDesign()?.sampleColor,true);
  normalizeCartPrices();
  if(before!==after||productsChanged||!wasAvailable){
   renderCatalog();renderPetCollection();renderHeroCatalogSamples();if(catalogRenderStarted)requestCatalogMockups();
   if(catalogDialog.open){const collection=collections.find(item=>item.id===catalogDialog.dataset.collectionId);if(collection)openCatalogCollection(collection.id,catalogDialog.dataset.productSlug);else catalogDialog.close()}
   if(designDialog.open){const design=catalogDesigns.find(item=>item.id===designDialog.dataset.designId),collection=collections.find(item=>item.id===design?.collection);if(design&&collection&&catalogProductOptions(catalogProducts,[design]).length)openCatalogDesign(design,collection);else designDialog.close()}
  }
 })().finally(()=>{catalogRefreshPending=null});
 return catalogRefreshPending;
}
refreshCatalog().finally(()=>{
  // Las fotos editoriales aparecen de inmediato; las restantes se preparan una
  // vez que el catálogo remoto ya está disponible, sin dejar loaders permanentes.
  catalogRenderStarted=true;
  requestCatalogMockups();
});
const catalogChannel=supabase.channel('droska-public-catalog')
 .on('postgres_changes',{event:'*',schema:'public',table:'catalog_categories'},refreshCatalog)
 .on('postgres_changes',{event:'*',schema:'public',table:'catalog_product_types'},refreshCatalog)
 .on('postgres_changes',{event:'*',schema:'public',table:'catalog_collections'},refreshCatalog)
 .on('postgres_changes',{event:'*',schema:'public',table:'catalog_designs'},refreshCatalog)
 .subscribe();
window.addEventListener('focus',refreshCatalog);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCatalog()});
window.addEventListener('beforeunload',()=>supabase.removeChannel(catalogChannel),{once:true});
loadProductPrices();
const touchCatalogZoom=window.matchMedia('(hover: none) and (pointer: coarse)');
function toggleCatalogZoom(event){
  if(!touchCatalogZoom.matches||!event.target.closest('[data-zoom-preview]'))return false;
  const preview=event.target.closest('.catalog-3d,.catalog-shirt');if(!preview)return false;
  const visual=preview.closest('.catalog-visual');if(!visual)return false;
  event.preventDefault();event.stopPropagation();
  document.querySelectorAll('.catalog-visual.is-zoomed').forEach(item=>{if(item!==visual)item.classList.remove('is-zoomed')});
  visual.classList.toggle('is-zoomed');
  return true;
}
function clearRevealedDesignCards(){
 catalogSection.querySelectorAll('.drop-design-card.is-touch-revealed').forEach(card=>{card.classList.remove('is-touch-revealed');card.querySelector('.drop-collection-link')?.removeAttribute('aria-expanded')});
}
catalogSection.querySelector('.catalog-grid').addEventListener('click',async event=>{
  if(event.target.closest('[data-drop-create]')){beginIdea();return}
  if(toggleCatalogZoom(event))return;
  const touchedCard=event.target.closest('.drop-wall-enabled .catalog-grid.drop-wall .drop-design-card');
  if(touchedCard&&window.matchMedia('(max-width:1000px)').matches&&event.detail>0){
    if(!touchedCard.classList.contains('is-touch-revealed')){
      event.preventDefault();
      clearRevealedDesignCards();
      touchedCard.classList.add('is-touch-revealed');
      touchedCard.querySelector('.drop-collection-link')?.setAttribute('aria-expanded','true');
      return;
    }
    clearRevealedDesignCards();
  }
  const productButton=event.target.closest('[data-card-product]');
  if(productButton){event.preventDefault();event.stopPropagation();selectCatalogCardProduct(productButton);return}
  const shareButton=event.target.closest('[data-share-url]');
  if(shareButton){event.preventDefault();event.stopPropagation();await shareCatalogLink(shareButton);return}
  const visual=event.target.closest('.catalog-visual');
  if(visual&&!event.target.closest('button,summary,[data-card-product]')){
    const card=visual.closest('.catalog-card');
    if(card?.dataset.collectionId){openCatalogCollection(card.dataset.collectionId,card.dataset.productSlug);return}
    const design=catalogDesigns.find(item=>item.id===card?.dataset.designId);
    const collection=collections.find(item=>item.id===design?.collection);
    if(design&&collection){openCatalogDesign(design,collection,card.dataset.productSlug);return}
  }
  const collectionButton=event.target.closest('[data-open-collection]');if(collectionButton){openCatalogCollection(collectionButton.dataset.openCollection,collectionButton.dataset.product);return}
  await chooseCatalogDesign(event.target.closest('[data-design]'));
});
document.addEventListener('click',event=>{
 if(event.target.closest('.drop-wall-enabled .catalog-grid.drop-wall .drop-design-card'))return;
 clearRevealedDesignCards();
});
function focusCatalogCardProduct(root,cardKey,productSlug){
 [...root.querySelectorAll('[data-card-product]')].find(button=>button.dataset.cardKey===cardKey&&button.dataset.cardProduct===productSlug)?.focus();
}
function selectCatalogCardProduct(button){
 const {cardKey,cardProduct}=button.dataset;
 if(!cardKey||!cardProduct||button.getAttribute('aria-pressed')==='true')return;
 catalogCardProducts.set(cardKey,cardProduct);
 if(catalogDialog.contains(button)){
  openCatalogCollection(catalogDialog.dataset.collectionId,catalogDialog.dataset.productSlug);
  focusCatalogCardProduct(catalogDialog,cardKey,cardProduct);
  return;
 }
 if(designDialog.contains(button)){
  const design=catalogDesigns.find(item=>item.id===designDialog.dataset.designId);
  const collection=collections.find(item=>item.id===design?.collection);
  if(design&&collection)openCatalogDesign(design,collection);
  focusCatalogCardProduct(designDialog,cardKey,cardProduct);
  return;
 }
 renderCatalogWithMotion({animate:false}).then(()=>focusCatalogCardProduct(catalogSection,cardKey,cardProduct));
}
async function shareCatalogLink(button){
  const result=await shareLink({url:button.dataset.shareUrl,title:button.dataset.shareTitle,text:button.dataset.shareText});
  if(result==='copied')toast('Link copiado.');
  else if(result==='failed')toast('No pudimos compartir el enlace. Puedes copiarlo desde la barra del navegador.','error');
}
catalogSection.querySelector('.catalog-reset').addEventListener('click',()=>{
 selectedCatalogCategory='all';selectedCatalogProduct='all';
 renderCatalogWithMotion().then(()=>catalogSection.querySelector('[data-category="all"]')?.focus());
});
catalogSection.querySelector('.catalog-actions').addEventListener('click',event=>{
 const layoutButton=event.target.closest('[data-catalog-grid-columns]');if(layoutButton){catalogGridColumns=Number(layoutButton.dataset.catalogGridColumns)===4?4:3;renderCatalogWithMotion().then(()=>catalogSection.querySelector(`[data-catalog-grid-columns="${catalogGridColumns===3?4:3}"]`)?.focus());return}
  const viewButton=event.target.closest('[data-catalog-view]');if(viewButton){catalogFilterMode=viewButton.dataset.catalogView;catalogView=catalogFilterMode;renderCatalogWithMotion().then(()=>catalogSection.querySelector(`[data-catalog-view="${catalogFilterMode}"]`)?.focus());return}
 const button=event.target.closest('[data-category]');if(!button)return;
  selectedCatalogCategory=button.dataset.category;renderCatalogWithMotion().then(()=>catalogSection.querySelector(`[data-category="${selectedCatalogCategory}"]`)?.focus());
});
catalogSection.querySelector('.catalog-actions').addEventListener('change',event=>{
 const select=event.target.closest('select[data-catalog-product]');if(!select)return;
 selectedCatalogProduct=select.value;
 renderCatalogWithMotion().then(()=>catalogSection.querySelector('select[data-catalog-product]')?.focus());
});
async function chooseCatalogDesign(button,{mode='browse'}={}){
  if(!button||button.disabled)return;
  if(!catalogAvailable){toast('El catálogo publicado no está disponible. Vuelve a intentarlo más tarde.','error');return}
  const design=catalogDesigns.find(item=>item.id===button.dataset.design);if(!design)return;
  const loading=document.createElement('span');
  loading.className='catalog-design-loading';
  loading.setAttribute('role','status');
  loading.setAttribute('aria-live','polite');
  loading.innerHTML='<span class="catalog-design-loading-content"><i aria-hidden="true"></i><span>Preparando tu diseño</span></span>';
  button.disabled=true;button.classList.add('is-preparing');button.setAttribute('aria-busy','true');
  (button.querySelector('.drop-card-media')||button).append(loading);
  try{
    const requestedProduct=button.dataset.product||(selectedCatalogProduct!=='all'?selectedCatalogProduct:new URLSearchParams(location.search).get('product'));
    const kind=requestedProduct==='totebags'&&designAppliesToProduct(design,'totebags')?'tote':requestedProduct==='bodys'&&designAppliesToProduct(design,'bodys')?'body':designForProduct(design,'poleras')?'basic':designForProduct(design,'totebags')?'tote':designForProduct(design,'bodys')?'body':null;
    if(!kind)throw new Error('Este diseño no tiene productos disponibles en el estudio.');
    const artwork=await prepareCatalogArtwork(design,kind);
    state.catalogDesignName=design.name;state.catalogDesign=design.name;state.catalogDesignSlug=design.id;
    applyCatalogDesignPurchaseMode(design,'personalized');
    if(state.catalogDesignCustomerImage){
     detailsDisclosure=createDisclosureState();
     detailsDisclosureScope='';
    }
    state.kind=kind;state.size=products[kind].sizes[0]||'';state.color=normalizeSampleColor(design.sampleColor);
    reconcileVariant(design.sampleColor,true);
    if(state.petRequest?.designId!==design.id||state.petRequest?.orderId)state.petRequest=newPetRequest(design.id);
    applyCatalogArtwork(artwork);
    persistDraft();
    syncPreview();
    catalogDialog.close();designDialog.close();
    openStudio(mode);
  }catch(error){console.warn('No pudimos abrir el diseño del catálogo:',error);toast('No pudimos abrir este diseño. Vuelve a intentarlo.')}finally{loading.remove();button.disabled=false;button.classList.remove('is-preparing');button.removeAttribute('aria-busy')}
}
let requestedDesignOpened=false;
function openRequestedCatalogCollection(){
  const collectionSlug=new URLSearchParams(location.search).get('collection');
  const collection=collections.find(item=>item.id===collectionSlug);
  if(collection)openCatalogCollection(collection.id);
}
function openRequestedCatalogDesignDialog(){
  const designSlug=new URLSearchParams(location.search).get('shared-design');
  const design=catalogDesigns.find(item=>item.id===designSlug);
  const collection=collections.find(item=>item.id===design?.collection);
  if(design&&collection)openCatalogDesign(design,collection);
}
async function openRequestedCatalogDesign(){
  const designSlug=new URLSearchParams(location.search).get('design');
  if(!designSlug||requestedDesignOpened||!catalogDesigns.some(item=>item.id===designSlug))return;
  requestedDesignOpened=true;
  const trigger=document.createElement('button');trigger.dataset.design=designSlug;
  await chooseCatalogDesign(trigger);
  const cleanUrl=new URL(location.href);cleanUrl.searchParams.delete('design');cleanUrl.searchParams.delete('product');history.replaceState({},'',`${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
}
refreshCatalog().then(async()=>{
  const params=new URLSearchParams(location.search);
  if(params.get('shared-design'))openRequestedCatalogDesignDialog();
  else if(!params.get('design'))openRequestedCatalogCollection();
  await openRequestedCatalogDesign();
});
async function handleCatalogDialogCardClick(event){
  const photo=event.target.closest('[data-print-photo]');
  if(photo){
   const card=photo.closest('.catalog-design-card'),image=card.querySelector('.catalog-print-photo'),visual=image.parentElement;
   const status=card.querySelector('.catalog-print-photo-status'),url=photo.dataset.printPhoto;
   const buttons=[...card.querySelectorAll('[data-print-photo]')];
   const showGeneral=()=>{
    image.hidden=true;visual.classList.remove('is-print-detail');
    buttons.forEach(button=>button.setAttribute('aria-pressed',String(!button.dataset.printPhoto)));
   };
   visual.dataset.printPhoto=url;visual.classList.remove('is-zoomed');
   if(!url){showGeneral();status.textContent='';return}
   buttons.forEach(button=>button.setAttribute('aria-pressed',String(button===photo)));
   status.textContent='Cargando foto…';
   const next=new Image();next.src=url;
   try{
    await next.decode();
    if(visual.dataset.printPhoto!==url)return;
    image.src=url;image.alt=`Detalle de ${photo.textContent.toLowerCase()}`;
    image.hidden=false;visual.classList.add('is-print-detail');status.textContent='';
   }catch{
    if(visual.dataset.printPhoto!==url)return;
    showGeneral();status.textContent='No se pudo cargar esta foto. Puedes volver a intentarlo.';
   }
   return;
  }
  if(toggleCatalogZoom(event))return;
  const productButton=event.target.closest('[data-card-product]');
  if(productButton){event.preventDefault();event.stopPropagation();selectCatalogCardProduct(productButton);return}
  const shareButton=event.target.closest('[data-share-url]');
  if(shareButton){event.preventDefault();await shareCatalogLink(shareButton);return}
  await chooseCatalogDesign(event.target.closest('[data-design]'));
}
catalogDialog.querySelector('.catalog-dialog-grid').addEventListener('click',handleCatalogDialogCardClick);
designDialog.querySelector('.catalog-dialog-grid').addEventListener('click',handleCatalogDialogCardClick);
designDialog.querySelector('[data-view-collection]').onclick=()=>{
  const collectionId=designDialog.querySelector('[data-view-collection]').dataset.collectionId;
  designDialog.close();
  const nextUrl=new URL(location.href);nextUrl.searchParams.delete('shared-design');nextUrl.searchParams.set('collection',collectionId);
  history.replaceState(null,'',`${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
  openCatalogCollection(collectionId);
};
catalogDialog.addEventListener('click',event=>{if(event.target===catalogDialog)catalogDialog.close()});
designDialog.addEventListener('click',event=>{if(event.target===designDialog)designDialog.close()});
catalogDialog.addEventListener('close',()=>{
  const cleanUrl=new URL(location.href);
  if(!cleanUrl.searchParams.has('collection'))return;
  cleanUrl.searchParams.delete('collection');
  history.replaceState(null,'',`${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
});
designDialog.addEventListener('close',()=>{
  const cleanUrl=new URL(location.href);
  if(!cleanUrl.searchParams.has('shared-design'))return;
  cleanUrl.searchParams.delete('shared-design');cleanUrl.searchParams.delete('collection');
  history.replaceState(null,'',`${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
});
document.querySelectorAll('[data-close]').forEach(button=>button.onclick=()=>button.closest('dialog').close());
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.classList.remove('locked')}));
document.querySelector('#space-create').onclick=()=>{document.querySelector('#space').close();openStudio()};
const sideNames={front:'Frente',back:'Espalda'};
function renderCatalogPrintViews(){
 const composition=catalogPoleraComposition(selectedCatalogDesign(),state.kind);
 const layers=composition?.configuration.prints;
 if(state.mode!=='ready'||!layers?.length||layers.length===1&&layers[0].side==='front'&&layers[0].placement==='center')return;
 const content=document.querySelector('#step-content'),heading=content?.querySelector('h2');
 if(!heading)return;
 const views=catalogPrintViews(layers);
 let controls=content.querySelector('.catalog-studio-print-views');
 if(!controls){
  controls=document.createElement('fieldset');controls.className='catalog-studio-print-views';
  controls.innerHTML=`<legend>Ver estampados en 3D</legend><div>${views.map(view=>`<button type="button" class="ds-secondary-button" data-catalog-print-view="${view.key}">${view.label}</button>`).join('')}</div>`;
  heading.after(controls);
  controls.addEventListener('click',event=>{
   const button=event.target.closest('[data-catalog-print-view]');
   const view=views.find(candidate=>candidate.key===button?.dataset.catalogPrintView);
   if(!view)return;
   cancelIntroTurn();
   activatePrintLayer(view.id);state.catalogPrintView=view.key;
   faceSelectedSide(view.placement);syncPreview();
  });
 }
 const selected=state.catalogPrintView||views.find(view=>view.id===(state.activePrintId||`primary-${state.printSide}`))?.key;
 controls.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.catalogPrintView===selected)));
}

async function prepareCatalogArtwork(design,kind){
 const productArtwork=designForProduct(design,modelProductSlug(kind));
 const composition=catalogPoleraComposition(design,kind);
 const layers=composition?.configuration.prints||[{side:'front',...defaultPrintSideConfiguration('front'),scale:CATALOG_ARTWORK_SCALE}];
 const main=await loadCatalogArtwork(productArtwork);
 return layers.map((layer,index)=>({
  ...layer,
  image:index===0?artworkUrl(productArtwork):artworkUrl({artworkPath:catalogAssetUrl(layer.catalogArtworkPath)}),
  fileName:`droska-${design.id}-${layer.id||'front'}.webp`,
  assessment:index===0?checkResolution(main.naturalWidth,main.naturalHeight):null,
 }));
}

function applyCatalogArtwork([primary,...additional]){
 for(const url of [...Object.values(state.images),...state.additionalPrints.map(print=>print.image)])if(url?.startsWith('blob:'))URL.revokeObjectURL(url);
 state.images={front:'',back:'',[primary.side]:primary.image};
 state.files={front:'',back:'',[primary.side]:primary.fileName};
 state.uploadFiles={front:null,back:null};state.cloudSaved={front:false,back:false};
 state.assessments={front:null,back:null,[primary.side]:primary.assessment};
 state.printConfigurations={front:defaultPrintSideConfiguration('front'),back:defaultPrintSideConfiguration('back'),[primary.side]:normalizePrintSideConfiguration(primary,primary.side)};
 state.printSides=[primary.side];
 state.additionalPrints=additional.map(layer=>({id:layer.id,side:layer.side,configuration:normalizePrintSideConfiguration(layer,layer.side),image:layer.image,fileName:layer.fileName,assessment:layer.assessment}));
 state.catalogPrintView=null;state.printAdjustmentsOpen=false;state.qualityAccepted=false;state.qualityReview=false;state.uploaded=true;
 activateSide(primary.side);
}
const includedSides=()=>state.kind==='tote'?['front']:state.printSides;
const printLayerSides=()=>[...new Set([...includedSides(),...state.additionalPrints.map(item=>item.side)])];
const hasTwoSides=()=>printLayerSides().length===2;
const printChoice=()=>hasTwoSides()?'both':printLayerSides()[0]||'front';
const printSidesLabel=()=>printLayerSides().map(side=>sideNames[side]).join(' + ');
const primaryPrintLayers=()=>includedSides().map(side=>({id:`primary-${side}`,side,...state.printConfigurations[side],fileName:state.files[side]||''}));
const allPrintLayers=()=>[...primaryPrintLayers(),...state.additionalPrints.map(item=>({id:item.id,side:item.side,...item.configuration,fileName:item.fileName||''}))];
function currentPrintConfiguration(designPaths={}){
 const prints=allPrintLayers().map(item=>({...item,...(designPaths[item.id]?{designPath:designPaths[item.id]}:{})}));
 if(!prints.length)return {prints:[]};
 return normalizePrintConfiguration({...state.printConfigurations,prints},printChoice());
}
const printCount=()=>allPrintLayers().length;
function currentPrintPricing(base,review){
 const composition=catalogPoleraComposition(selectedCatalogDesign(),state.kind);
 const configuration=composition?catalogChargeablePrints(composition.configuration):state.kind==='tote'?null:currentPrintConfiguration();
 return orderTotal(base,printChoice(),review,printCount(),configuration,catalogPrintRates(selectedCatalogDesign(),PRINT_PRICES,state.kind),!composition&&isCatalogPrintIncluded(state,printChoice(),printCount()),composition?CATALOG_PRINT_MAX_LAYERS:PRINT_MAX_LAYERS);
}
const hasRequiredFiles=()=>includedSides().every(side=>Boolean(state.images[side]))&&state.additionalPrints.every(item=>Boolean(item.image));
const failingSides=()=>[...includedSides().map(side=>state.assessments[side]),...state.additionalPrints.map(item=>item.assessment)].filter(assessment=>assessment&&!assessment.qualifies);
function activateSide(side){if(!includedSides().includes(side))return;state.activePrintId=null;state.printSide=side;state.image=state.images[side]||'';state.assessment=state.assessments[side]||null;state.isDefault=!state.images.front&&!state.images.back&&!state.additionalPrints.some(item=>item.image);const config=activePrintConfiguration();state.printScale=Number(config.scale)||PRINT_SIZE_SCALE[config.size]}
function activateAdditionalPrint(id){const item=state.additionalPrints.find(candidate=>candidate.id===id);if(!item)return;state.activePrintId=item.id;state.printSide=item.side;state.image=item.image||'';state.assessment=item.assessment||null;state.isDefault=false;state.printScale=Number(item.configuration.scale)||PRINT_SIZE_SCALE[item.configuration.size]}
function faceSelectedSide(placement=activePrintConfiguration().placement){
 const side=state.printSide,face=placement==='sleeve_both'?'sleeve_left':placement;
 if(viewer)viewer.face(side,face);
 else viewerPromise?.then(created=>created?.face(side,face));
}
function moveCatalogDesignTo(side){
 const source=state.images.front?'front':'back';
 if(source===side)return;
 state.images[side]=state.images[source];state.files[side]=state.files[source];state.uploadFiles[side]=state.uploadFiles[source];state.cloudSaved[side]=state.cloudSaved[source];state.assessments[side]=state.assessments[source];
 state.images[source]='';state.files[source]='';state.uploadFiles[source]=null;state.cloudSaved[source]=false;state.assessments[source]=null;
}
function addPrimaryPrint(side){
 if(state.kind==='tote'){state.printSides=['front'];activateSide('front');return}
 if(!['front','back'].includes(side)||state.printSides.includes(side))return;
 if(printCount()>=PRINT_MAX_LAYERS)return toast(`Puedes combinar hasta ${PRINT_MAX_LAYERS} estampados por producto.`);
 if(catalogDesignLocked())moveCatalogDesignTo(side);
 state.printSides=[...state.printSides,side].sort((left,right)=>left==='front'?-1:right==='front'?1:0);activateSide(side);
 openPrintLayerId=`primary-${side}`;state.qualityAccepted=false;state.qualityReview=false;persistDraft();renderStep();faceSelectedSide();
}
function removePrimaryPrint(side){
 if(state.kind==='tote')return;
 const previous=state.images[side];if(previous?.startsWith('blob:'))URL.revokeObjectURL(previous);
 state.images[side]='';state.files[side]='';state.uploadFiles[side]=null;state.cloudSaved[side]=false;state.assessments[side]=null;state.printSides=state.printSides.filter(item=>item!==side);
 if(side==='front'&&!state.catalogDesignCustomerImage){state.catalogDesign=null;state.catalogDesignSlug=null;state.catalogDesignName=null}
 state.qualityAccepted=false;state.qualityReview=false;state.uploaded=hasRequiredFiles();state.activePrintId=null;state.printSide=includedSides()[0]||'front';state.image=state.images[state.printSide]||'';state.assessment=state.assessments[state.printSide]||null;removeSavedDesignFile(side).catch(()=>{});persistDraft();renderStep();toast('Ubicación eliminada.');
}
function removeSide(side){const previous=state.images[side];if(previous?.startsWith('blob:'))URL.revokeObjectURL(previous);state.images[side]='';state.files[side]='';state.uploadFiles[side]=null;state.cloudSaved[side]=false;state.assessments[side]=null;if(side==='front'&&!state.catalogDesignCustomerImage){state.catalogDesign=null;state.catalogDesignSlug=null;state.catalogDesignName=null}state.qualityAccepted=false;state.qualityReview=false;state.uploaded=hasRequiredFiles();if(includedSides().length)activateSide(includedSides()[0]);removeSavedDesignFile(side).catch(()=>{})}
function addAdditionalPrint(type='arm'){
 if(state.kind==='tote'||state.catalogDesignCustomerImage)return toast('Los estampados adicionales no están disponibles para este producto.');
 if(printCount()>=PRINT_MAX_LAYERS)return toast(`Puedes combinar hasta ${PRINT_MAX_LAYERS} estampados por producto.`);
 const side='front',id=`extra-${crypto.randomUUID()}`,pocket=type==='pocket';
 state.additionalPrints.push({id,side,configuration:{...defaultPrintSideConfiguration(side),placement:pocket?'chest_left':'sleeve_left',size:'pocket',scale:PRINT_SIZE_SCALE.pocket},image:state.catalogDesign?state.images.front:'',fileName:state.catalogDesign?state.catalogDesignName||'Diseño de colección':'',file:null,assessment:null,checking:false});
 activateAdditionalPrint(id);openPrintLayerId=id;state.printAdjustmentsOpen=true;state.qualityAccepted=false;state.qualityReview=false;persistDraft();renderStep();faceSelectedSide();
}
function removeAdditionalPrint(id){
 const index=state.additionalPrints.findIndex(item=>item.id===id);if(index<0)return;
 const [item]=state.additionalPrints.splice(index,1);if(item.image?.startsWith('blob:'))URL.revokeObjectURL(item.image);removeSavedDesignFile(`extra:${id}`).catch(()=>{});
 activateSide(includedSides()[0]);state.qualityAccepted=false;state.qualityReview=false;persistDraft();renderStep();toast('Estampado adicional eliminado.');
}
function changeAdditionalPrintSide(side){
 const item=activeAdditionalPrint();if(!item||!['front','back'].includes(side))return;
 item.side=side;item.configuration=normalizePrintSideConfiguration({...item.configuration,placement:side==='back'?'center':item.configuration.placement},side);state.printSide=side;state.printScale=item.configuration.scale;persistDraft();renderStep();faceSelectedSide();
}
function artworkTone(image){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=48;
 const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0,48,48);
 const pixels=context.getImageData(0,0,48,48).data;let visible=0,light=0,luminance=0;
 for(let index=0;index<pixels.length;index+=4){
  if(pixels[index+3]<48)continue;
  const value=.2126*pixels[index]+.7152*pixels[index+1]+.0722*pixels[index+2];visible++;luminance+=value;if(value>175)light++;
 }
 return visible&&((light/visible)>.22||luminance/visible>150)?'light':'dark';
}
const shirtPlacementOptions=side=>side==='back'
 ? [['center','Centro'],['upper_back','Espalda alta']]
 : [['center','Centro'],['chest_left','Pecho izquierdo'],['chest_right','Pecho derecho'],['sleeve_left','Manga izquierda'],['sleeve_right','Manga derecha']];
const movementDescription=config=>{
 const horizontal=config.offsetX<0?'un poco a la izquierda':config.offsetX>0?'un poco a la derecha':'';
 const vertical=config.offsetY<0?'un poco arriba':config.offsetY>0?'un poco abajo':'';
 return [horizontal,vertical].filter(Boolean).join(' y ')||'Sin desplazamiento';
};
function printLayerConfiguration(id){
 if(id?.startsWith('primary-'))return state.printConfigurations[id.replace('primary-','')];
 return state.additionalPrints.find(item=>item.id===id)?.configuration||null;
}
function activatePrintLayer(id){
 if(!id)return;
 if(id.startsWith('primary-'))activateSide(id.replace('primary-',''));
 else activateAdditionalPrint(id);
}
function printLayerSettingsHtml(id,side,config,kind){
 if(!['basic','over','woman','kids','body'].includes(state.kind))return '';
 const isArm=kind==='Brazo',isPocket=kind==='Bolsillo';
 const positions=isArm?[['sleeve_left','Izquierdo'],['sleeve_right','Derecho'],['sleeve_both',`Ambos · +${money(PRINT_PRICES.arm_clp*2)}`]]:isPocket?[['chest_left','Izquierdo'],['chest_right','Derecho']]:[];
 const hasArtwork=id.startsWith('primary-')?Boolean(state.images[side]):Boolean(state.additionalPrints.find(item=>item.id===id)?.image);
 const scale=Number(config.scale)||PRINT_SIZE_SCALE[config.size];
 return `<section class="print-layer-settings" data-print-layer-id="${id}">${positions.length?`<fieldset class="print-adjustment-group"><legend>Lado del ${kind.toLowerCase()}</legend><div class="print-placement-options ${positions.length===3?'three-options':''}">${positions.map(([value,text])=>`<button type="button" data-print-placement="${value}" class="${config.placement===value?'selected':''}" aria-pressed="${config.placement===value}"><strong>${text}</strong></button>`).join('')}</div></fieldset>`:''}${hasArtwork?`<fieldset class="print-adjustment-group print-scale-group"><legend>Tamaño del diseño · opcional</legend><div class="print-scale-control"><button type="button" data-print-scale="shrink" ${scale<=.55?'disabled':''}>− Achicar</button><output aria-live="polite">${Math.round(scale*100)}%</output><button type="button" data-print-scale="grow" ${scale>=maxPrintScale()?'disabled':''}>+ Agrandar</button></div><small>El visor lo ajusta si alcanza el borde de la prenda.</small></fieldset>`:''}<fieldset class="print-adjustment-group print-movement-group"><legend>Ajustar posición · opcional</legend><div class="print-movement-control"><button type="button" data-print-move="up" aria-label="Subir diseño" ${config.offsetY<=-2?'disabled':''}>↑</button><button type="button" data-print-move="left" aria-label="Mover diseño a la izquierda" ${config.offsetX<=-2?'disabled':''}>←</button><button type="button" data-print-move="reset" aria-label="Centrar diseño">•</button><button type="button" data-print-move="right" aria-label="Mover diseño a la derecha" ${config.offsetX>=2?'disabled':''}>→</button><button type="button" data-print-move="down" aria-label="Bajar diseño" ${config.offsetY>=2?'disabled':''}>↓</button></div><output>${escapeText(movementDescription(config))}</output></fieldset><div class="print-adjustment-footer"><p>Podrás confirmar la ubicación antes de producir.</p><button type="button" class="text-link" data-reset-print-adjustments>Restablecer ajustes</button></div></section>`;
}
let openPrintLayerId=null;
function printLayerCardHtml({id,side,kind,position,config,fileName,image,index}){
 const active=openPrintLayerId===id;
 const price=kind==='Brazo'?PRINT_PRICES.arm_clp*(config.placement==='sleeve_both'?2:1):kind==='Bolsillo'?PRINT_PRICES.front_pocket_clp:side==='back'?PRINT_PRICES.back_large_clp:PRINT_PRICES.front_large_clp;
 const upload=state.catalogDesign?'':currentPurchaseMethod()==='whatsapp'?'<p class="print-file-instruction">Adjunta la imagen de esta ubicación cuando se abra el chat de WhatsApp.</p>':id.startsWith('primary-')?uploadCardHtml(side,true):additionalUploadCardHtml(state.additionalPrints.find(item=>item.id===id),index,true);
 const remove=id.startsWith('primary-')?`<button type="button" class="print-layer-remove" data-remove-primary-print="${side}" aria-label="Quitar ${kind.toLowerCase()}">Quitar</button>`:`<button type="button" class="print-layer-remove" data-remove-print-layer="${id}" aria-label="Quitar ${kind.toLowerCase()}">Quitar</button>`;
 const status=state.catalogDesign?'Diseño de colección':currentPurchaseMethod()==='whatsapp'?'Archivo por WhatsApp':image?'Archivo listo':'Falta adjuntar imagen';
 return `<details class="print-layer-card ${active?'selected':''}" data-print-layer-panel="${id}" ${active?'open':''}><summary><span class="print-layer-copy"><strong>${kind}</strong><small>${position} · ${status}</small></span><span class="print-layer-meta"><strong>+${money(price)}</strong><b>${active?'Cerrar':'Editar'}</b></span></summary><div class="print-layer-body"><div class="print-layer-upload">${upload}</div>${printLayerSettingsHtml(id,side,config,kind)}<div class="print-layer-actions">${remove}<button type="button" class="ds-secondary-button" data-close-print-layer="${id}">Cerrar ${kind.toLowerCase()}</button></div></div></details>`;
}
function printCompositionHtml(){
 if(state.kind==='tote'||state.catalogDesignCustomerImage)return '';
 const primary=side=>includedSides().includes(side)?printLayerCardHtml({id:`primary-${side}`,side,kind:sideNames[side],position:side==='front'?'Grande centrado arriba':'Grande centrado',config:state.printConfigurations[side],fileName:state.files[side],image:state.images[side]}):'';
 const extra=prefix=>{const index=state.additionalPrints.findIndex(item=>item.configuration.placement.startsWith(prefix));if(index<0)return '';const item=state.additionalPrints[index],placement=item.configuration.placement;return printLayerCardHtml({id:item.id,side:item.side,kind:prefix==='sleeve_'?'Brazo':'Bolsillo',position:placement==='sleeve_both'?'Ambos brazos':placement.endsWith('right')?'Derecho':'Izquierdo',config:item.configuration,fileName:item.fileName,image:item.image,index})};
 const add=(kind,label,price,primary=false)=>`<button type="button" class="add-print-layer" data-add-${primary?'primary-print':'print-layer'}="${kind}" ${printCount()>=PRINT_MAX_LAYERS?'disabled':''}><strong>+ Añadir ${label}</strong><span>+${money(price)}</span></button>`;
 return `<section class="print-composition" aria-label="Ubicaciones del estampado">${primary('front')||add('front','frente',PRINT_PRICES.front_large_clp,true)}${primary('back')||add('back','espalda',PRINT_PRICES.back_large_clp,true)}${extra('sleeve_')||add('arm','brazo',PRINT_PRICES.arm_clp)}${extra('chest_')||add('pocket','bolsillo',PRINT_PRICES.front_pocket_clp)}</section>`;
}
function printSidesHtml(){
 if(state.kind==='tote')return `<fieldset class="print-side-picker tote-front-only"><legend>Frente · Grande centrado</legend><p>Única ubicación disponible.</p>${state.catalogDesign?'':currentPurchaseMethod()==='whatsapp'?'<p>Adjunta tu imagen cuando se abra el chat de WhatsApp.</p>':uploadCardHtml('front',true)}</fieldset>`;
 return printCompositionHtml();
}
function uploadCardHtml(side,inline=false){
 const image=state.images[side];const assessment=state.assessments[side];const checking=state.checking&&state.checkingSide===side;
 const readyLabel=side==='front'?'Frente listo':'Espalda lista';
 const action=checking?'Revisando archivo…':image?`${readyLabel} · Cambiar imagen`:`Adjuntar imagen ${side==='front'?'frente':'espalda'}`;
 const detail=checking?'Optimizando formato y resolución':image?(assessment?.qualifies?'Archivo cargado':'Archivo cargado · revisaremos su calidad'):'JPG, PNG o WEBP · hasta 12 MB · se optimiza antes de enviar';
 const suffix=inline?'-layer':'';
 if(checking)return `<div class="upload-card upload-processing" role="status" aria-live="polite"><span class="upload-processing-spinner" aria-hidden="true"></span><div><strong>Optimizando tu archivo</strong><small>Validamos formato, resolución y calidad de impresión. Esto puede tomar unos segundos.</small></div></div>`;
 return `<div class="upload-card ${image?'uploaded':''}" data-upload-card="${side}"><label class="dropzone upload-zone" data-drop-side="${side}"><input id="file-${side}${suffix}" data-file-side="${side}" type="file" accept="image/png,image/jpeg,image/webp"/><span>${image?'<img src="'+image+'" alt="Miniatura del diseño para '+sideNames[side].toLowerCase()+'">':'<svg class="upload-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m-5 5 5-5 5 5"/><path d="M5 14v5h14v-5"/></svg>'}</span><strong>${action}</strong><small>${detail}</small></label>${image?`<label class="upload-file-name"><span>Nombre del archivo</span><input type="text" data-file-name-side="${side}" value="${escapeText(state.files[side])}" maxlength="120" spellcheck="false" aria-describedby="file-name-help-${side}${suffix}"><small id="file-name-help-${side}${suffix}">Puedes cambiarlo sin alterar la imagen.</small></label><button type="button" class="small-button" data-remove-side="${side}">Quitar archivo</button>`:''}</div>`;
}
function additionalUploadCardHtml(item,index,inline=false){
 const image=item.image,checking=item.checking,placement=item.configuration.placement,kind=placement.startsWith('sleeve_')?'brazo':'bolsillo',where=`${sideNames[item.side]} · ${PRINT_PLACEMENT_LABEL[placement]}`;
 if(checking)return `<div class="upload-card upload-processing" role="status" aria-live="polite"><span class="upload-processing-spinner" aria-hidden="true"></span><div><strong>Optimizando tu archivo</strong><small>Validamos formato, resolución y calidad de impresión. Esto puede tomar unos segundos.</small></div></div>`;
 return `<div class="upload-card additional-upload-card ${image?'uploaded':''}" data-extra-upload-card="${item.id}"><div class="additional-upload-heading"><strong>Adjuntar imagen ${kind}</strong><small>${escapeText(where)}</small></div><label class="dropzone upload-zone"><input data-extra-file="${item.id}" type="file" accept="image/png,image/jpeg,image/webp"/><span>${image?`<img src="${image}" alt="Miniatura del estampado ${index+1}">`:'<svg class="upload-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m-5 5 5-5 5 5"/><path d="M5 14v5h14v-5"/></svg>'}</span><strong>${image?'Archivo listo · Cambiar':`Adjuntar imagen ${kind}`}</strong><small>${image?(item.assessment?.qualifies?'Archivo optimizado':'Revisaremos su calidad'):'JPG, PNG o WEBP · hasta 12 MB'}</small></label>${image?`<button type="button" class="small-button" data-remove-extra-file="${item.id}">Quitar archivo</button>`:''}</div>`;
}
function fulfillmentPickerHtml(){
 if(isGiftCheckout()||giftNeedsDelivery())return '<p class="gift-delivery-note"><strong>Despacho a domicilio</strong> · Completa la dirección de quien recibe.</p>';
 const deliveryPrice=state.shippingQuote&&state.fulfillment==='delivery'?money(state.shippingQuote.amount):'Por calcular';return `<fieldset class="fulfillment-picker"><legend>¿Cómo quieres recibirla?</legend><div class="fulfillment-options"><button type="button" data-fulfillment="delivery" class="fulfillment-choice ${state.fulfillment==='delivery'?'selected':''}" aria-pressed="${state.fulfillment==='delivery'}"><span class="fulfillment-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7zM7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/></svg></span><span><strong>Despacho</strong><small>Calculamos el valor con tu dirección</small></span><b>${deliveryPrice}</b></button><button type="button" data-fulfillment="pickup" class="fulfillment-choice ${state.fulfillment==='pickup'?'selected':''}" aria-pressed="${state.fulfillment==='pickup'}"><span class="fulfillment-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/></svg></span><span><strong>Retiro</strong><small>Coordinamos contigo el punto y horario</small></span><b>Gratis</b></button></div></fieldset>`}
const escapeText=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const formatChilePhoneLocal=value=>{let digits=String(value||'').replace(/\D/g,'');if(digits.startsWith('569')&&digits.length>=11)digits=digits.slice(3);else if(digits.startsWith('56')&&digits.length>=10)digits=digits.slice(2).replace(/^9/,'');else if(digits.startsWith('9')&&digits.length===9)digits=digits.slice(1);else if(digits.length>8)digits=digits.slice(-8);return digits.slice(0,8).replace(/^(\d{4})(\d+)/,'$1 $2')};
const fullChilePhone=value=>{const local=formatChilePhoneLocal(value);return local?`+56 9 ${local}`:''};
const phoneFieldHtml=(id,value,name='')=>`<div class="phone-input"><span class="phone-prefix" aria-hidden="true">🇨🇱 <b>+56 9</b></span><input id="${id}"${name?` name="${name}"`:''} type="tel" required autocomplete="tel" inputmode="numeric" pattern="[0-9]{4} [0-9]{4}" maxlength="9" placeholder="1234 5678" value="${escapeText(formatChilePhoneLocal(value))}"></div>`;
const searchFilterHtml=(value,id,name,autocomplete,placeholder,required=false)=>`<div class="region-filter"><input id="${id}" class="ds-field" name="${name}"${required?' required':''} autocomplete="${autocomplete}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-options" placeholder="${placeholder}" value="${escapeText(value)}"><div id="${id}-options" class="region-filter-options" role="listbox" hidden></div></div>`;
const regionFilterHtml=(value,id)=>searchFilterHtml(value,id,'region','address-level1','Busca tu región');
function setupSearchFilter(input,getItems,onChange,emptyLabel){if(!input)return;const options=input.parentElement.querySelector('.region-filter-options');let active=-1;const render=()=>{const query=input.value.trim().toLocaleLowerCase('es-CL'),items=getItems(),matches=items.filter(item=>item.toLocaleLowerCase('es-CL').includes(query));options.innerHTML=matches.length?matches.map((item,index)=>`<button type="button" role="option" aria-selected="${index===active}" data-value="${escapeText(item)}">${escapeText(item)}</button>`).join(''):`<p>${emptyLabel}</p>`;options.hidden=false;input.setAttribute('aria-expanded','true')};const notify=(committed=false)=>onChange?.(input.value,committed);const choose=value=>{input.value=value;options.hidden=true;input.setAttribute('aria-expanded','false');active=-1;notify(true)};input.onfocus=render;input.oninput=()=>{active=-1;notify(false);render()};input.onkeydown=event=>{const items=[...options.querySelectorAll('[role=option]')];if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();active=Math.max(0,Math.min(items.length-1,active+(event.key==='ArrowDown'?1:-1)));render()}else if(event.key==='Enter'&&active>=0&&items[active]){event.preventDefault();choose(items[active].dataset.value)}else if(event.key==='Escape'){options.hidden=true;input.setAttribute('aria-expanded','false')}};options.onmousedown=event=>{const option=event.target.closest('[data-value]');if(option){event.preventDefault();choose(option.dataset.value)}};input.addEventListener('blur',()=>setTimeout(()=>{options.hidden=true;input.setAttribute('aria-expanded','false')},120))}
const setupRegionFilter=(input,onChange)=>setupSearchFilter(input,()=>chileRegions,onChange,'No encontramos una región.');
const MAX_IDEA_REFERENCES=5;
function customReferencesHtml(){
 if(ideaRequestMethod()==='whatsapp')return `<aside class="whatsapp-file-note" role="note"><strong>Envía tus referencias por WhatsApp</strong><span>Cuando abras el chat podrás adjuntar fotos, bocetos o ejemplos directamente allí. No subas archivos en este formulario.</span></aside>`;
 const items=state.references.map((reference,index)=>`<div class="reference-thumb"><img src="${reference.url}" alt="Referencia ${index+1}"><span title="${escapeText(reference.name)}">${escapeText(reference.name)}</span><button type="button" data-remove-reference="${index}" aria-label="Quitar ${escapeText(reference.name)}">×</button></div>`).join('');
 const full=state.references.length>=MAX_IDEA_REFERENCES;
 return `<div class="custom-references"><div class="custom-references-heading"><strong>Fotos de referencia <span>Opcional</span></strong><small>Mascotas, familiares, personas, objetos o estilos que quieras considerar.</small></div><label class="reference-dropzone ${full?'is-full':''}"><input id="reference-files" type="file" accept="image/png,image/jpeg,image/webp" multiple ${full?'disabled':''}><span>＋</span><strong>${full?'Límite de fotos alcanzado':'Adjuntar fotos'}</strong><small>${state.references.length} de ${MAX_IDEA_REFERENCES} fotos · JPG, PNG o WEBP · hasta 12 MB cada una · se optimizan antes de enviar${full?' · Quita una para agregar otra':''}</small></label>${items?`<div class="reference-thumbs">${items}</div>`:''}</div>`;
}
function fulfillmentDetailsHtml(){
 const date=estimatedDateLabel();
 const contact=state.editingContact?`<div class="fulfillment-contact editing"><label><small>Nombre</small><input id="summary-first-name" required autocomplete="given-name" placeholder="Nombre" value="${escapeText(state.firstName)}"></label><label><small>Apellido</small><input id="summary-last-name" required autocomplete="family-name" placeholder="Apellido" value="${escapeText(state.lastName)}"></label><label><small>Email</small><input id="summary-email" type="email" required autocomplete="email" placeholder="tu@email.com" value="${escapeText(state.email)}"></label><label><small>Teléfono</small>${phoneFieldHtml('summary-phone',state.phone)}</label><button type="button" class="contact-edit-button done" id="finish-contact-edit">Listo</button></div>`:`<div class="fulfillment-contact-summary"><div><span><small>Nombre</small><strong>${escapeText(state.firstName)}</strong></span><span><small>Apellido</small><strong>${escapeText(state.lastName)}</strong></span><span><small>Email</small><strong>${escapeText(state.email)}</strong></span><span><small>Teléfono</small><strong>${escapeText(state.phone)}</strong></span></div><button type="button" class="contact-edit-button" id="edit-contact">Editar</button></div>`;
 if(state.fulfillment==='pickup')return `<section class="fulfillment-details pickup-details">${contact}<span class="eyebrow">RETIRO</span><strong>Retiro coordinado en ${PICKUP_LOCATION}</strong><p>Te confirmaremos por email el punto de encuentro y el horario.</p><div class="estimated-date"><span>Disponible desde</span><b>${date}</b></div></section>`;
 return `<section class="fulfillment-details delivery-details">${contact}<div class="delivery-fields">${isGiftCheckout()?`<label class="field">Nombre de quien recibe<input id="gift-recipient-name" required minlength="2" maxlength="90" autocomplete="off" value="${escapeText(giftRecipientName)}"></label><label class="field">Celular de entrega${phoneFieldHtml('gift-recipient-phone',giftRecipientPhone)}</label>`:''}<label class="field">Región${searchFilterHtml(state.region,'delivery-region','region','address-level1','Busca tu región',true)}</label><label class="field">Comuna${searchFilterHtml(state.commune,'delivery-commune','commune','address-level2','Busca tu comuna',true)}</label><label class="field">Dirección<input id="delivery-address" required autocomplete="street-address" placeholder="Calle y número" value="${escapeText(state.address)}"></label><label class="field"><span class="field-label">Depto., casa u oficina <em>Opcional</em></span><input id="delivery-address-extra" autocomplete="address-line2" placeholder="Ej. Depto. 304" value="${escapeText(state.addressExtra)}"></label><label class="field"><span class="field-label">Indicaciones de entrega <em>Opcional</em></span><input id="delivery-notes" placeholder="Ej. Llamar al llegar" value="${escapeText(state.deliveryNotes)}"></label></div><div class="estimated-date"><span>Entrega estimada</span><b>${date}</b></div><small>Si la fecha cae en fin de semana o feriado, se mueve al siguiente día hábil.</small></section>`;
}
function checkoutGiftMessageHtml(){
 if(!isGiftCheckout())return '';
 return `<div class="checkout-gift-message"><label class="field" for="gift-message"><span class="field-label">Mensaje para quien recibe <em>Opcional</em></span>
  <textarea id="gift-message" rows="3" maxlength="${GIFT_MESSAGE_LIMIT}" aria-describedby="gift-message-help"></textarea>
  <small id="gift-message-help">Lo incluiremos en una tarjeta dentro del paquete. Hasta ${GIFT_MESSAGE_LIMIT} caracteres.</small></label></div>`;
}
function checkoutAccessHtml(){
 if(account)return `<section class="checkout-access signed-in"><span class="account-initial">${safe(account.name).slice(0,1).toUpperCase()}</span><div><strong>Comprando como ${safe(account.name.split(' ')[0])}</strong><small>${safe(account.email)}</small></div></section>`;
 return `<section class="checkout-access guest-checkout"><span aria-hidden="true">✓</span><div><strong>Compra como invitado</strong><small>Solo pediremos los datos necesarios para entregar este pedido.</small></div></section>`;
}
async function applyCheckoutCoupon(automatic=false){
 const input=document.querySelector('#checkout-coupon'),status=document.querySelector('#checkout-coupon-status'),button=document.querySelector('#apply-coupon');
 const code=input?.value.trim().toUpperCase();
 if(button?.disabled)return;
 const quoteKey=giftCouponQuoteKey(code);
 if(!code)return input?.focus();
 if(giftCodeFromLink&&!GIFT_CODE.test(code)){status.textContent='Ingresa el código de la gift card.';return}
 button.disabled=true;button.textContent='Validando…';
 const {data,error}=await supabase.functions.invoke('validate-coupon',{body:{
  code,subtotal:cartTotal(),items:cart.map(({modelCode,quantity})=>({modelCode,quantity})),
  fulfillment:state.fulfillment,shippingAddress:checkoutAddress()
 }});
 if(!button.isConnected)return;
 button.disabled=false;button.textContent='Aplicar';
 if(giftCouponQuoteKey(input.value.trim().toUpperCase())!==quoteKey)return;
 if(error||data?.error){
  const hadCoupon=Boolean(state.couponCode);
  clearCheckoutCoupon();
  giftAutoAttempt=quoteKey;
  const message=data?.error||await paymentFunctionError(error,'No pudimos validar el cupón.');
  if(hadCoupon)renderStep();
  const feedback=document.querySelector('#checkout-coupon-status');
  if(feedback){feedback.textContent=message;feedback.dataset.tone='error'}
  return;
 }
 state.couponCode=data.code;
 state.couponDiscount=Number(data.discountClp||0);
 state.couponLabel=data.label;
 giftCoupon=data.gift===true;giftCouponIncludesDelivery=giftCoupon&&data.deliveryIncluded===true;giftShippingDiscount=Number(data.shippingDiscountClp)||0;
 if(giftCoupon&&state.shippingQuote)state.shippingQuote={...state.shippingQuote,amount:data.shippingClp};
 renderStep();
 if(!automatic)toast(giftCoupon?'Gift card aplicada.':`Cupón ${data.code} aplicado.`);
}
function giftCouponQuoteKey(code){
 return JSON.stringify([code,state.fulfillment,checkoutAddress(),cartTotal(),cart.map(({modelCode,quantity})=>[modelCode,quantity])]);
}
function applyPreloadedGift(){
 const input=document.querySelector('#checkout-coupon');
 if(state.step!==3||!input||!giftCodeFromLink||state.couponCode||!state.shippingQuote)return;
 const key=giftCouponQuoteKey(giftCodeFromLink);
 if(giftAutoAttempt===key)return;
 giftAutoAttempt=key;
 void applyCheckoutCoupon(true);
}
let activePublicFlow=null,publicRequestBusy=false;
function lockStudioRequest(){
 publicRequestBusy=true;state.publicRequestBusy=true;
 const controls=[...studio.querySelectorAll('button,input,textarea,select')],disabled=controls.map(control=>control.disabled);
 controls.forEach(control=>control.disabled=true);studio.setAttribute('aria-busy','true');
 return ()=>{publicRequestBusy=false;state.publicRequestBusy=false;controls.forEach((control,index)=>control.disabled=disabled[index]);studio.removeAttribute('aria-busy');activePublicFlow?.refresh()};
}
const publicFlowStates=new Map();
function publicFlowState(key){if(!publicFlowStates.has(key))publicFlowStates.set(key,createDisclosureState());return publicFlowStates.get(key)}
function confirmCheckoutDecision(id){const confirmed=activePublicFlow?.confirm(id);if(confirmed){const flow=publicFlowState('checkout');flow.focus=flow.active||'next'}return confirmed}
let detailsDisclosure=createDisclosureState(savedDraftDetails.disclosure);
let detailsDisclosureScope=savedDraftDetails.disclosure?.scope||'';
function detailDisclosureSteps(){
 const source=selectedCatalogDesign(),family=productFamilyForKind(state.kind);
 const available=([id])=>designSupportsProduct(source,id)&&eligibleVariants(id,null,source).length>0;
 const families=productFamilies.filter(item=>productsForFamily(item.id).some(available));
 const models=productsForFamily(family).filter(available);
 const sizes=products[state.kind].sizes.filter(size=>eligibleVariants(state.kind,size,source).length);
 const colors=[...new Map(eligibleVariants(state.kind,state.size,source).map(row=>[row.color,row.colorName])).entries()];
 const sides=state.kind==='tote'?['front']:['front','back','both'];
 const definitions=[
  {id:'product',title:'Producto',selector:'.product-family-block',value:family,summary:productFamilies.find(item=>item.id===family)?.name||family,valid:families.some(item=>item.id===family),single:families.length===1},
  {id:'model',title:family==='tote'?'Formato':'Modelo',selector:'.model-block',value:state.kind,summary:products[state.kind].name,valid:models.some(([id])=>id===state.kind),single:models.length===1},
  {id:'size',title:['kids','body'].includes(state.kind)?'Edad':'Talla',selector:'.size-block',value:`${modelProductSlug(state.kind)}:${state.size}`,summary:sizeLabel(state.kind,state.size),valid:sizes.includes(state.size),single:sizes.length===1},
  {id:'color',title:state.kind==='tote'?'Tela':'Color',selector:'.color-block',value:state.color,summary:colors.find(([value])=>value===state.color)?.[1]||'Sin disponibilidad',valid:colors.some(([value])=>value===state.color),single:colors.length===1},
 ];
 if(studioDetailIncludesPrintPlacement(state.catalogDesignSlug))definitions.push({id:'side',title:state.kind==='tote'?'Diseño de tu tote bag':state.kind==='body'?'Diseño de tu body':'Crea tu polera',instruction:currentPurchaseMethod()==='whatsapp'?'Añade las ubicaciones. Adjuntarás las imágenes en WhatsApp.':state.kind==='tote'?'Adjunta la imagen para el frente.':'Añade una ubicación, adjunta su imagen y ajusta el diseño. Puedes combinar varias.',preserveSelection:true,selector:'.print-placement-block',value:JSON.stringify(currentPrintConfiguration()),summary:printCount()?printConfigurationLabel(currentPrintConfiguration(),printChoice()):'Sin estampados aún',valid:printCount()>0&&sides.includes(printChoice())&&(currentPurchaseMethod()==='whatsapp'||(hasRequiredFiles()&&!state.checking&&!state.additionalPrints.some(item=>item.checking))),single:false});
 if(catalogDesignAllowsBasePurchase(source))definitions.unshift({id:'purchaseMode',title:'Versión del diseño',selector:'.catalog-purchase-mode',value:state.catalogDesignPurchaseMode,summary:state.catalogDesignPurchaseMode==='base'?'Comprar tal cual':'Personalizar con tus fotos',valid:['base','personalized'].includes(state.catalogDesignPurchaseMode),single:false});
 return definitions;
}
function ensureDetailsDisclosure(){
 const scope=state.catalogDesignSlug?`catalog:${state.catalogDesignSlug}:${state.catalogDesignPurchaseMode}`:'own';
 if(scope!==detailsDisclosureScope){detailsDisclosure=createDisclosureState();detailsDisclosureScope=scope;}
 const result=reconcileDisclosure(detailsDisclosure,detailDisclosureSteps(),{ready:variantLoadStatus==='ready'});
 if(result.lost.length)detailsDisclosure.focus=result.pending||'next';
 return result;
}
function confirmDetail(id){
 const result=ensureDetailsDisclosure(),steps=detailDisclosureSteps();
 const confirmed=confirmDisclosure(detailsDisclosure,steps,id,{ready:variantLoadStatus==='ready'});
 const affected=result.lost.filter(title=>title!==steps.find(step=>step.id===id)?.title);
 if(confirmed&&affected.length)detailsDisclosure.message=`Revisa ${affected.join(', ').toLocaleLowerCase('es-CL')}. Conservamos las selecciones compatibles.`;
 return confirmed;
}
function detailsCanContinue(){
 const result=ensureDetailsDisclosure(),steps=detailDisclosureSteps();
 return result.complete||result.pending==='side'&&steps.find(step=>step.id==='side')?.valid;
}
function mountStudioDetails(container){
 if(!studioDetailIncludesPrintPlacement(state.catalogDesignSlug))container.querySelector('.print-placement-block')?.remove();
 const grid=container.querySelector('.details-grid');
 if(grid){while(grid.firstChild)grid.before(grid.firstChild);grid.remove();}
 const group=document.createElement('div');group.className='studio-detail-disclosure';
 container.querySelector('.product-family-block').before(group);
 const steps=detailDisclosureSteps().map(step=>({...step,node:container.querySelector(step.selector)}));
 steps.forEach(step=>{if(step.node)group.append(step.node)});
 const result=mountDisclosure({container:group,state:detailsDisclosure,steps,ready:variantLoadStatus==='ready',onEdit:()=>renderStep(),idPrefix:'studio-detail'});
 if(state.catalogDesignSlug&&variantLoadStatus==='ready')group.querySelector('.ds-disclosure-status')?.remove();
 if(variantLoadStatus!=='ready'){
  const status=group.querySelector('.ds-disclosure-status');status.textContent=variantLoadStatus==='loading'?'Cargando productos y variantes…':'No pudimos cargar las variantes. Reintenta para continuar.';
  if(variantLoadStatus==='error'){const retry=document.createElement('button');retry.type='button';retry.className='ds-secondary-button';retry.textContent='Reintentar carga';retry.onclick=()=>{variantLoadStatus='loading';renderStep();void loadProductPrices()};status.append(document.createElement('br'),retry);}
 }
 const price=container.querySelector('.studio-price-summary');group.after(price);
 if(!['product','model','size','color'].every(id=>Object.hasOwn(detailsDisclosure.confirmed,id))){
  const design=selectedCatalogDesign(),photoCheckout=isCatalogPhotoCheckout(),base=productPrice(state.kind,null,null,design,photoCheckout);
  price.querySelector('strong').textContent=!Object.hasOwn(detailsDisclosure.confirmed,'product')?'Elige un producto':priceLabel(photoCheckout?studioOptionPrice(base,design,state.kind):catalogPriceWithPrints(base,design,state.kind));
  price.querySelector('small').textContent=photoCheckout?'Incluye la revisión de la foto. Confirma la talla y el color para ver tu total.':'Confirma producto, modelo, talla y color para ver el precio de tu selección.';
 }else if(studioDetailIncludesPrintPlacement(state.catalogDesignSlug)&&!Object.hasOwn(detailsDisclosure.confirmed,'side')){
  const variant=resolveAvailableVariant(state.kind,state.size,state.color,selectedCatalogDesign()).variant;
  const personalized=currentPurchaseType()==='personalized',reviewRequired=Boolean(state.qualityReview||failingSides().length),current=variant?currentPrintPricing(variantPriceForPurchase(variant,personalized),reviewRequired?qualityReviewFee():0):null;
  price.querySelector('strong').textContent=current?money(current.total):'Precio por confirmar';price.querySelector('small').textContent=current?`Producto ${money(current.base)}${current.extras?` · Revisión +${money(current.extras)}`:''}`:'Elige la ubicación para confirmar el estampado.';
 }
 container.querySelectorAll('.sizes').forEach(node=>node.classList.add('disclosure-sizes'));
 const next=document.querySelector('#next');next.disabled=state.checking||!detailsCanContinue();
 sizeDock.hidden=true;
 if(detailsDisclosure.focus){const target=detailsDisclosure.focus;detailsDisclosure.focus=null;requestAnimationFrame(()=>{if(state.step!==1||!studio.open)return;focusDisclosure(target==='next'?next:target.startsWith('edit:')?container.querySelector(`[data-disclosure-edit="${target.slice(5)}"]`):document.querySelector(`#studio-detail-${target}-heading`))});}
 return result;
}
function renderStep(){
 const previousDetailPanelId=studio.querySelector('.studio-detail-disclosure .is-active>.ds-disclosure-panel')?.id;
 const previousField=activePublicFlow&&document.activeElement?.closest('#step-content')&&document.activeElement.matches('input,textarea,select')?document.activeElement:null;
 const previousFocus=previousField?{id:previousField.id,petValue:previousField.dataset.petValue,start:previousField.selectionStart,end:previousField.selectionEnd,scroll:studio.querySelector('.studio-controls')?.scrollTop||0}:null;
 const restorePublicFocus=()=>{if(!previousFocus||!activePublicFlow)return;const target=previousFocus.id?document.getElementById(previousFocus.id):document.querySelector(`[data-pet-value="${CSS.escape(previousFocus.petValue||'')}"]`);if(!target||target.matches(':disabled')||target.closest('[hidden]'))return;const scroller=studio.querySelector('.studio-controls');if(scroller)scroller.scrollTop=previousFocus.scroll;target.focus({preventScroll:true});try{if(previousFocus.start!==null)target.setSelectionRange(previousFocus.start,previousFocus.end)}catch{}};
 activePublicFlow?.destroy();activePublicFlow=null;
 const studioBody=studio.querySelector('.studio-body');
 const studioScroller=['auto','scroll'].includes(getComputedStyle(studioBody).overflowY)?studioBody:studio.querySelector('.studio-controls');
 const preserveScroll=state.step===1&&studioScroller?studioScroller.scrollTop:0;
 const focused=document.activeElement;
 const focusedLayer=focused?.closest('[data-print-layer-panel]')?.dataset.printLayerPanel;
 const printFocusAttribute=['data-print-placement','data-print-scale','data-print-move','data-reset-print-adjustments'].find(key=>focused?.hasAttribute(key));
 const printFocusValue=printFocusAttribute?focused.getAttribute(printFocusAttribute):null;
 const preserveFocus=state.step===1&&focused?.closest('#step-content')?['data-product-family','data-product','data-size','data-color','data-print-sides'].map(key=>focused.dataset?.[key]).find(Boolean):null;
 studio.classList.toggle('is-checkout-step',state.step===3&&!state.catalogDesignCustomerImage);
 studio.classList.toggle('is-entry-choice',state.mode==='choose');
 studio.classList.toggle('is-request-mode',state.mode==='custom');
 studio.classList.toggle('is-browse',state.mode==='browse');
 studio.classList.toggle('is-catalog-design',Boolean(selectedCatalogDesign())&&state.mode!=='choose'&&state.mode!=='custom');
 colorDock.hidden=true;sizeDock.hidden=catalogDesignLocked();
 const stepContent=document.querySelector('#step-content');
 const next=document.querySelector('#next');
 const back=document.querySelector('#back');
 if(state.mode==='browse'){
  const design=selectedCatalogDesign();
  const collection=collections.find(item=>item.id===design?.collection);
  const shareUrl=`/?design=${encodeURIComponent(design?.id||'')}&product=${encodeURIComponent(modelProductSlug(state.kind))}#catalogo`;
  const startingOffer=Object.keys(products)
   .filter(kind=>catalogProducts.some(product=>product.active!==false&&product.slug===modelProductSlug(kind))&&designSupportsProduct(design,kind))
   .map(kind=>({kind,price:catalogPriceWithPrints(productPrice(kind,null,null,design),design,kind)}))
   .filter(offer=>offer.price!==null)
   .sort((a,b)=>a.price-b.price)[0];
  const startingPrice=startingOffer?.price??null;
  const startingFormat=startingOffer?.kind==='tote'?'tote bag':startingOffer?.kind==='body'?'body bebé':'polera';
  const benefits=[
   ['Impresión de alta calidad','<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 11V3h16v8M8 24H4V12h24v12h-4M8 21h16v8H8zM24 16h1"/></svg>'],
   ['Fabricación a pedido','<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 2 2.3 8.7L27 13l-8.7 2.3L16 24l-2.3-8.7L5 13l8.7-2.3L16 2Zm11 19 .9 3.1L31 25l-3.1.9L27 29l-.9-3.1L23 25l3.1-.9L27 21ZM5 21l.9 3.1L9 25l-3.1.9L5 29l-.9-3.1L1 25l3.1-.9L5 21Z"/></svg>'],
   ['Despacho a todo Chile','<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 7h17v17H3zM20 12h5l4 5v7h-9M7 24a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Zm16 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Z"/></svg>'],
   ['Cambios y devoluciones','<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2 28 7v8c0 7-4.7 11.8-12 15C8.7 26.8 4 22 4 15V7L16 2Zm-6 13 4 4 8-8"/></svg>'],
  ];
  const benefitRows=benefits.map(([label,icon])=>`<li><span class="studio-browse-benefit-icon">${icon}</span><span class="studio-browse-benefit-label">${label}</span></li>`).join('');
  document.querySelector('.steps').innerHTML='';
  next.hidden=true;back.hidden=true;colorDock.hidden=true;sizeDock.hidden=true;
  stepContent.innerHTML=`<section class="studio-browse-details" aria-labelledby="studio-browse-title">
    <div class="studio-browse-intro"><span class="studio-browse-kicker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18v12H3zM3 9l2-5h16l-2 5m4-5 2 5M9 13l5 2.5L9 18z"/></svg>${escapeText(collection?.label||'DISEÑO ORIGINAL')}</span><h2 id="studio-browse-title">${escapeText(design?.name||'Tu diseño')}</h2><p>${escapeText(design?.caption||'Mira cómo se ve este diseño en los productos disponibles.')}</p></div>
    <div class="studio-browse-purchase"><div class="studio-browse-price" aria-label="Precio según formato"><span>${startingPrice==null?'Precio según formato':`Precio inicial en ${startingFormat}`}</span><strong>${startingPrice==null?'Precio por confirmar':`Desde ${money(startingPrice)}`}</strong></div><div class="studio-browse-actions"><button type="button" class="studio-browse-cta ds-cta ds-cta--md" id="studio-start-personalizing">Personalizar ${dropArrowIcon}</button><button type="button" class="studio-browse-share" data-share-url="${escapeText(shareUrl)}" data-share-title="${escapeText(`${design?.name||'Diseño'} · Droska`)}" data-share-text="Mira este diseño de Droska.">${shareIcon}<span>Compartir</span></button></div></div>
    <section class="studio-browse-benefits" aria-labelledby="studio-browse-benefits-title"><h3 id="studio-browse-benefits-title">Lo que hace especial tu compra</h3><ul>${benefitRows}</ul></section>
  </section>`;
  stepContent.querySelector('#studio-start-personalizing').onclick=()=>{state.mode='ready';renderStep();requestAnimationFrame(()=>{const title=stepContent.querySelector('h2');if(title){title.tabIndex=-1;title.focus({preventScroll:true})}})};
  stepContent.querySelector('.studio-browse-share').onclick=event=>shareCatalogLink(event.currentTarget);
  syncPreview();
  return;
 }
 if(state.mode==='choose'){
  document.querySelector('.steps').innerHTML='';
  next.hidden=true;back.hidden=true;colorDock.hidden=true;sizeDock.hidden=true;
  stepContent.innerHTML=`<span class="eyebrow">ANTES DE PARTIR</span><h2>¿Qué tienes hoy?</h2><p class="studio-choice-intro">Elige la ruta que mejor describe tu punto de partida.</p><div class="studio-choice-grid"><button type="button" class="studio-choice-card studio-choice-card--design" data-studio-choice="ready"><span class="studio-choice-number">01</span><span class="studio-choice-icon" aria-hidden="true">↑</span><strong>Tengo un diseño</strong><small>Ya tengo un archivo listo para estampar y quiero verlo sobre la polera.</small><span class="studio-choice-link">Cargar mi diseño <span aria-hidden="true">→</span></span></button><button type="button" class="studio-choice-card studio-choice-card--idea" data-studio-choice="custom"><span class="studio-choice-number">02</span><span class="studio-choice-icon" aria-hidden="true">✳</span><strong>Tengo una idea</strong><small>No tengo un diseño listo. Quiero que el equipo de Droska lo cree conmigo.</small><span class="studio-choice-link">Contar mi idea <span aria-hidden="true">→</span></span></button></div><p class="studio-choice-note">Si eliges “Tengo una idea”, primero revisaremos tu solicitud. La polera y el precio se definen después de la propuesta.</p>`;
  applyDesignSystemClasses(stepContent);
  stepContent.querySelectorAll('[data-studio-choice]').forEach(button=>button.onclick=()=>{state.mode=button.dataset.studioChoice;renderStep()});
  syncPreview();
  return;
 }
 if(state.mode==='custom'){
  document.querySelector('.steps').innerHTML='';
  next.hidden=true;back.hidden=true;colorDock.hidden=true;sizeDock.hidden=true;
  if(!state.customChannel){
   const whatsappMessage=[
    'Hola, quiero solicitar un diseño personalizado en Droska.',
    state.customIdea&&`Mi idea: ${state.customIdea}`,
    state.customName&&`Mi nombre: ${state.customName}`,
    state.customEmail&&`Mi correo: ${state.customEmail}`,
    state.customPhone&&`Mi teléfono: ${state.customPhone}`,
    'Te enviaré mis fotos de referencia por este chat.'
   ].filter(Boolean).join('\n\n');
   const whatsappUrl=whatsappPurchaseUrl(storefrontSettings.whatsapp_number,whatsappMessage);
   stepContent.innerHTML=`<button type="button" class="studio-back-choice" data-studio-choice="choose">← Cambiar ruta</button><span class="eyebrow">RUTA 2 · TU IDEA</span><h2>¿Cómo quieres solicitar tu diseño?</h2><p class="studio-choice-intro">Elige cómo enviarnos tu idea. Primero la revisaremos y te contactaremos con una propuesta.</p><div class="studio-choice-grid"><button type="button" class="studio-choice-card studio-choice-card--design" data-custom-channel="form"><span class="studio-choice-number">01 · EN ESTA PÁGINA</span><span class="studio-choice-icon" aria-hidden="true">✎</span><strong>Solicitar por formulario</strong><small>Cuéntanos tu idea, adjunta referencias y envía la solicitud aquí.</small><span class="studio-choice-link">Abrir formulario <span aria-hidden="true">→</span></span></button><a class="studio-choice-card studio-choice-card--idea" data-idea-whatsapp href="${escapeText(whatsappUrl)}" target="_blank" rel="noopener noreferrer"><span class="studio-choice-number">02 · EN WHATSAPP</span><span class="studio-choice-icon" aria-hidden="true">↗</span><strong>Solicitar por WhatsApp</strong><small>Cuéntanos tu idea y adjunta las fotos directamente en el chat.</small><span class="studio-choice-link">Abrir WhatsApp <span aria-hidden="true">↗</span></span></a></div>`;
   applyDesignSystemClasses(stepContent);
   stepContent.querySelector('[data-studio-choice]').onclick=()=>{state.mode='choose';renderStep()};
   stepContent.querySelectorAll('[data-custom-channel]').forEach(button=>button.onclick=()=>{state.customChannel=button.dataset.customChannel;renderStep()});
   stepContent.querySelector('[data-idea-whatsapp]').addEventListener('click',()=>{
    const contents=[state.customIdea.trim()&&'Tu idea de diseño',(state.customName||state.customEmail||state.customPhone)&&'Los datos de contacto que ingresaste'].filter(Boolean);
    showWhatsAppReceipt({url:whatsappUrl,contents,pendingAttachments:'tus imágenes de referencia si tienes'});
   });
   restorePublicFocus();return;
  }
  stepContent.innerHTML=state.customSubmitted?`<span class="eyebrow">COMPROBANTE DE SOLICITUD</span><h2 tabindex="-1" data-request-receipt>Recibimos tu idea.</h2><p><strong>Solicitud #${safe(state.creativeOrderId)}</strong></p><ul><li>Descripción de tu idea</li><li>A nombre de ${safe(state.customName)}</li><li>Correo · ${safe(state.customEmail)}</li><li>Teléfono · ${safe(state.customPhone)}</li>${state.references.map(reference=>`<li>Referencia adjunta · ${safe(reference.name)}</li>`).join('')}</ul><p class="custom-request-lead">${safe(quoteEmailFollowUp(state.customEmail))} Puedes seguir la solicitud en «Mis pedidos» con ese mismo correo.</p>${state.creativeReceiptNote?`<p>${safe(state.creativeReceiptNote)}</p>`:''}<button type="button" class="button dark ds-cta" data-request-done>Entendido</button>`:`<div class="custom-route-actions"><button type="button" class="studio-back-choice" data-studio-choice="choose">← Cambiar ruta</button><button type="button" class="studio-back-choice" id="custom-change-channel">Cambiar canal</button></div><span class="eyebrow">RUTA 2 · TU IDEA</span><h2>Cuéntanos qué imaginas.</h2><p class="custom-request-lead">No necesitas tener un diseño listo. Con tu idea y algunas referencias, preparamos una propuesta contigo.</p><label class="field">¿Qué te gustaría crear?<textarea id="custom-idea" required minlength="10" maxlength="4000" placeholder="Ej. Una polera para mi banda, con un dibujo de una serpiente y la frase…">${escapeText(state.customIdea)}</textarea></label>${customReferencesHtml()}<div class="custom-request-contact"><label class="field">Tu nombre<input id="custom-name" required autocomplete="name" placeholder="Cómo te llamas" value="${escapeText(state.customName)}"></label><label class="field">Tu email<input id="custom-email" required type="email" autocomplete="email" placeholder="tu@email.com" value="${escapeText(state.customEmail)}"></label><label class="field">Tu teléfono<input id="custom-phone" required type="tel" autocomplete="tel" placeholder="+56 9 1234 5678" value="${escapeText(state.customPhone)}"></label></div><button type="button" class="button dark ds-cta custom-submit" id="custom-submit">Enviar mi idea <span aria-hidden="true">→</span></button><p class="studio-choice-note">Todavía no estás comprando. Primero te enviaremos una propuesta y cotización.</p>`;
  applyDesignSystemClasses(stepContent);
  if(!state.customSubmitted&&ideaRequestMethod()==='whatsapp'){
   const customButton=stepContent.querySelector('#custom-submit');if(customButton)customButton.innerHTML='Solicitar por WhatsApp <span aria-hidden="true">→</span>';
   const note=stepContent.querySelector('.studio-choice-note');if(note)note.textContent='Al abrir WhatsApp podrás adjuntar tus referencias directamente en el chat.';
  }
  stepContent.querySelector('[data-studio-choice]')?.addEventListener('click',()=>{state.mode='choose';renderStep()});
  stepContent.querySelector('#custom-change-channel')?.addEventListener('click',()=>{state.customChannel=null;renderStep()});
  for(const [id,key] of [['custom-idea','customIdea'],['custom-name','customName'],['custom-email','customEmail'],['custom-phone','customPhone']])stepContent.querySelector('#'+id)?.addEventListener('input',event=>{state[key]=event.target.value});
  stepContent.querySelector('#reference-files')?.addEventListener('change',event=>addReferenceFiles(event.target.files));
  stepContent.querySelectorAll('[data-remove-reference]').forEach(button=>button.onclick=()=>{const index=Number(button.dataset.removeReference),reference=state.references.splice(index,1)[0];if(reference?.url?.startsWith('blob:'))URL.revokeObjectURL(reference.url);renderStep()});
  stepContent.querySelector('#custom-submit')?.addEventListener('click',async event=>{if(publicRequestBusy||activePublicFlow&&!activePublicFlow.guardFinal(event))return;const fields=['custom-idea','custom-name','custom-email','custom-phone'].map(id=>document.querySelector(`#${id}`));for(const field of fields)if(!field.checkValidity())return field.reportValidity();const button=event.currentTarget;state.customIdea=fields[0].value.trim();state.customName=fields[1].value.trim();state.customEmail=fields[2].value.trim();state.customPhone=fields[3].value.trim();const signature=JSON.stringify([state.customIdea,state.customEmail.toLowerCase(),state.customPhone,state.references.map(reference=>reference.name)]);try{const attempt=JSON.parse(localStorage.getItem('droska-creative-attempt')||'null');state.creativeRequestId=attempt?.signature===signature&&attempt?.id||crypto.randomUUID();localStorage.setItem('droska-creative-attempt',JSON.stringify({signature,id:state.creativeRequestId}))}catch{}const release=lockStudioRequest();button.disabled=true;button.textContent='Enviando…';try{let {data:{session}}=await supabase.auth.getSession();if(!session){const result=await signInAnonymouslyWithCaptcha(supabase);if(result.error)throw result.error;session=result.data.session}if(!session)throw new Error('No pudimos iniciar la sesión de solicitud.');const references=[];for(const reference of state.references){if(reference.path&&reference.userId!==session.user.id){reference.path=null}if(!reference.path){button.textContent='Subiendo referencias…';reference.path=await uploadPrivateDesign(supabase,session.user.id,'reference',reference.file);reference.userId=session.user.id}references.push({name:reference.name,path:reference.path})}button.textContent='Verificando solicitud…';const captchaToken=await requestCaptchaToken();button.textContent='Enviando idea…';const {data,error}=await supabase.functions.invoke('create-design-request',{body:{requestId:state.creativeRequestId,idea:state.customIdea,customer:{firstName:state.customName,email:state.customEmail,phone:state.customPhone},references,catalogDesignSlug:state.catalogDesignCustomerImage?state.catalogDesignSlug:null,captchaToken}});if(error||!data?.orderId){const detail=error?.context?.json?await error.context.json().catch(()=>null):null;throw new Error(data?.error||detail?.error||error?.message||'No pudimos enviar tu idea.');}state.creativeOrderId=data.orderId;state.creativeReceiptNote=receiptEmailFeedback(data.receipt,state.customEmail,'Los datos de la solicitud');state.customSubmitted=true;try{localStorage.removeItem('droska-creative-attempt')}catch{}renderStep();stepContent.querySelector('[data-request-receipt]')?.focus()}catch(error){if(error?.name==='CaptchaError'||/verificaci[oó]n de seguridad|verificar tu solicitud/i.test(String(error?.message||error))){button.disabled=false;button.innerHTML='Reintentar envío <span aria-hidden="true">→</span>';showCommerceReceipt(unconfirmedRequestFeedback(error.message));return}if(/anonymous sign-ins are disabled/i.test(String(error?.message||error))){button.disabled=false;button.innerHTML='Reintentar envío <span aria-hidden="true">→</span>';state.email=state.customEmail;renderAccount('login');document.querySelector('#account-title').textContent='Ingresa para enviar tu idea.';document.querySelector('#account-content .commerce-copy').textContent='Tus respuestas y fotos siguen aquí. Inicia sesión o crea una cuenta y luego reintenta el envío.';if(!accountModal.open)accountModal.showModal();return}button.textContent='Registrando respaldo para contactarte…';try{const order=await createWhatsAppOrder({requestType:'creative',idea:state.customIdea,details:'La solicitud web falló. El cliente enviará sus referencias por WhatsApp.',customer:{name:state.customName,email:state.customEmail,phone:state.customPhone}});const message=`Hola, soy ${state.customName}. Quiero continuar la solicitud #${order.orderId}.\n\nMi idea: ${state.customIdea}\n\nEmail: ${state.customEmail}\nTeléfono: ${state.customPhone}${state.references.length?`\n\nTengo ${state.references.length} foto(s) de referencia para enviar por aquí.`:''}`;const url=whatsappPurchaseUrl(storefrontSettings.whatsapp_number,message);button.innerHTML='Reintentar envío <span aria-hidden="true">→</span>';showWhatsAppReceipt({url,orderId:order.orderId,contents:['Tu idea de diseño',`A nombre de ${state.customName}`,'Tus datos de contacto'],pendingAttachments:state.references.length?'tus fotos de referencia':''})}catch(fallbackError){button.disabled=false;button.innerHTML='Reintentar envío <span aria-hidden="true">→</span>';showCommerceReceipt(unconfirmedRequestFeedback(fallbackError.message||error.message))}}finally{release()}});
  stepContent.querySelector('[data-request-done]')?.addEventListener('click',()=>studio.close());
  if(!state.customSubmitted)activePublicFlow=mountIdeaFlow({container:stepContent,button:stepContent.querySelector('#custom-submit'),state,disclosure:publicFlowState(`idea:${state.creativeRequestId}:${ideaRequestMethod()}`),purchaseMethod:ideaRequestMethod()});
  restorePublicFocus();return;
 }
 if(state.step===2&&!resolveAvailableVariant(state.kind,state.size,state.color,selectedCatalogDesign()).variant){state.step=1;toast('La talla o el color cambió. Revisa una opción disponible.','error')}
 if(isCatalogPhotoCheckout()&&state.step===2){
  const draft=state.petRequest||(state.petRequest=newPetRequest(state.catalogDesignSlug));
  const variant=resolveAvailableVariant(state.kind,state.size,state.color,selectedCatalogDesign()).variant;
  const subject=selectedCatalogDesign()?.customerPhotoSubject;
  const selection={variantId:variant?.id,model:products[state.kind].name,size:sizeLabel(state.kind,state.size),color:variant?.colorName||state.color,side:state.printSide,preliminaryPrice:preliminarySelectionPrice(variant,{personalized:true})};
  if(variant){
   const base=variantPriceForPurchase(variant,true)??variant.priceClp,review=qualityReviewFee(),pricing=currentPrintPricing(base,review);
   selection.purchasePrice={base:money(base),print:pricing.print?money(pricing.print):'',review:money(review),subtotal:money(pricing.total)};
  }
  document.querySelector('.steps').innerHTML='<div class="steps-rail" style="--step-count:3;--rail-progress:'+((state.step-1)/3*100)+'%;--rail-edge:16.67%"><i aria-hidden="true"></i>'+['Detalles',subject==='people'?'Tus fotos':'Tu mascota','Datos y pago'].map((label,index)=>`<span class="${state.step===index+1?'active':''}" ${state.step===index+1?'aria-current="step"':''}><b>${index+1}</b><small>${label}</small></span>`).join('')+'</div>';
  stepContent.innerHTML=petStepHtml({step:state.step,draft,selection,designName:state.catalogDesignName,subject,purchaseMethod:'cart',escapeText});
  bindPetStep(stepContent,draft,()=>activePublicFlow?.refresh(),subject);
  applyDesignSystemClasses(stepContent);
  next.hidden=Boolean(draft.orderId);back.hidden=Boolean(draft.orderId);next.disabled=false;
  next.textContent='Continuar a la compra';
  stepContent.querySelector('[data-pet-done]')?.addEventListener('click',()=>studio.close());
  if(!draft.orderId)activePublicFlow=mountPetFlow({container:stepContent,button:next,draft,step:state.step,disclosure:publicFlowState(`pet:${draft.designId}:${state.step}:cart`),purchaseMethod:'cart'});
  restorePublicFocus();syncPreview();return;
 }
 const labels=['Detalles','Resumen','Datos y pago'];
 const railProgress=((state.step-1)/labels.length)*100,railEdge=50/labels.length;
 document.querySelector('.steps').innerHTML=`<div class="steps-rail" style="--step-count:${labels.length};--rail-progress:${railProgress.toFixed(2)}%;--rail-edge:${railEdge.toFixed(2)}%"><i aria-hidden="true"></i>${labels.map((label,index)=>`<span class="${index+1===state.step?'active':''} ${index+1<state.step?'done':''}" aria-label="Paso ${index+1} de ${labels.length}: ${label}" ${index+1===state.step?'aria-current="step"':''}><b aria-hidden="true">${index+1<state.step?'✓':String(index+1).padStart(2,'0')}</b><small>${label}</small></span>`).join('')}</div>`;
  const p=products[state.kind],personalizedSelection=currentPurchaseType()==='personalized',choice=printChoice(),selectedVariant=resolveAvailableVariant(state.kind,state.size,state.color,selectedCatalogDesign()).variant,selectedPrice=variantPriceForPurchase(selectedVariant,personalizedSelection),qualityReview=effectiveQualityReview({catalogDesignSlug:state.catalogDesignSlug,catalogDesignCustomerImage:state.catalogDesignCustomerImage,qualityReview:isCatalogPhotoCheckout()||state.qualityReview}),pricing=currentPrintPricing(selectedPrice??0,qualityReview?qualityReviewFee():0),whatsappPurchase=currentPurchaseMethod()==='whatsapp';
 next.hidden=false;next.disabled=state.checking||state.step===1&&!resolveAvailableVariant(state.kind,state.size,state.color,selectedCatalogDesign()).variant;back.hidden=state.step===1;
 const ctas=['Ver resumen',whatsappPurchase?purchaseMethodLabel('whatsapp',{purchaseType:currentPurchaseType()}):'Añadir al carro','Confirmar pedido'];next.textContent=state.catalogDesignCustomerImage?(selectedCatalogDesign()?.customerPhotoSubject==='people'?'Continuar · Tus fotos':'Continuar · Foto de tu mascota'):ctas[state.step-1];
 let html='';
 if(state.step===1){
  ensureDetailsDisclosure();
  const activeFamily=productFamilyForKind(state.kind),source=selectedCatalogDesign(),available=([id])=>designSupportsProduct(source,id)&&eligibleVariants(id,null,source).length>0;
  const colorOptions=[...new Map(eligibleVariants(state.kind,state.size,source).map(variant=>[variant.color,[variant.color,variant.colorName]])).values()].sort((a,b)=>colorDisplayRank(a[1])-colorDisplayRank(b[1])||String(a[1]).localeCompare(String(b[1]),'es'));
  const familyOptions=productFamilies.filter(family=>productsForFamily(family.id).some(available));
  const familyCards=familyOptions.map(family=>{
   const enabled=productsForFamily(family.id).some(available),selected=detailsDisclosure.confirmed.product===family.id;
   return enabled?`<button type="button" class="${selected?'selected':''}" data-product-family="${family.id}" aria-pressed="${selected}"><span class="family-heading"><span class="family-kicker">${family.kicker}</span>${productFamilyIcon(family.id)}</span><strong>${family.name}</strong><span class="family-description">${family.description}</span><small class="family-price">${priceLabel(familyPrice(family.id,personalizedSelection))}</small></button>`:`<div class="product-family-unavailable"><span class="family-heading"><span class="family-kicker">${family.kicker}</span>${productFamilyIcon(family.id)}</span><strong>${family.name}</strong><span class="family-description">${family.description}</span><small class="family-price">Próximamente · Precio por confirmar</small></div>`;
  }).join('');
  const modelOptions=productsForFamily(activeFamily).filter(available);
  const purchaseModeChoice=catalogDesignAllowsBasePurchase(source)?`<section class="catalog-purchase-mode"><div class="catalog-purchase-mode-options" role="group" aria-label="Versión del diseño"><button type="button" data-catalog-purchase-mode="base" aria-pressed="${state.catalogDesignPurchaseMode==='base'}" class="${state.catalogDesignPurchaseMode==='base'?'selected':''}"><span aria-hidden="true">✓</span><strong>Comprar tal cual</strong><small>Recibe el diseño original que ves en la muestra.</small></button><button type="button" data-catalog-purchase-mode="personalized" aria-pressed="${state.catalogDesignPurchaseMode==='personalized'}" class="${state.catalogDesignPurchaseMode==='personalized'?'selected':''}"><span aria-hidden="true">☺</span><strong>Personalizar con tus fotos</strong><small>Cambiamos los rostros por tu familia, amigos o colegas.</small></button></div></section>`:'';
  html=`<span class="eyebrow">PASO 1 · DETALLES</span><h2>${state.catalogDesignPurchaseMode==='base'?'Elige tu producto.':'Elige qué quieres personalizar.'}</h2>${purchaseModeChoice}<section class="detail-block product-family-block"><div class="detail-heading"><strong>Elige un producto</strong><small>Después define modelo, talla y color</small></div><div class="product-family-options" role="group" aria-label="Tipo de producto">${familyCards}</div></section><section class="detail-block model-block"><div class="detail-heading"><strong>${activeFamily==='tote'?'Formato':'Modelo'}</strong><small>Precio base ${personalizedSelection?'de personalización':''}</small></div><div class="product-options">${modelOptions.map(([id,item])=>`<button type="button" class="${state.kind===id?'selected':''}" data-product="${id}"><strong>${item.name}</strong><span class="model-price">${priceLabel(studioOptionPrice(productPrice(id,null,null,source,personalizedSelection),source,id))}</span></button>`).join('')}</div></section><div class="details-grid"><section class="detail-block color-block"><div class="detail-heading"><strong>${state.kind==='tote'?'Tela':'Color'}</strong><small>${colorOptions.length===1?'Única opción':'Elige uno'}</small></div><div class="colors" role="group" aria-label="Color del producto">${colorOptions.map(([color,name])=>`<button type="button" aria-label="${escapeText(name)}" aria-pressed="${state.color===color}" data-color="${color}" style="--swatch:${color}" class="${state.color===color?'chosen':''}"><i aria-hidden="true"></i><span>${escapeText(name)}</span></button>`).join('')}</div>${!colorOptions.length?`<p class="field-note" role="status">${variantLoadStatus==='loading'?'Cargando colores disponibles…':'No hay colores disponibles para esta talla y diseño.'}</p>`:''}</section><section class="detail-block size-block"><div class="detail-heading"><strong>${state.kind==='kids'?'Edad':state.kind==='body'?'Edad':'Talla'}</strong><button type="button" class="size-guide-trigger" id="open-size-guide"><span class="size-guide-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 16 16V4m-5 5 5-5 5 5"/><path d="M5 14v5h14v-5"/></svg></span><span class="size-guide-label">Guía de tallas</span><i aria-hidden="true">›</i></button></div><div class="sizes ${adultShirtKinds.has(state.kind)?'named-garment-sizes':''}">${p.sizes.map(size=>`<button type="button" data-size="${size}" class="${state.size===size?'selected':''}" aria-pressed="${state.size===size}"><span class="size-name">${sizeLabel(state.kind,size)}</span><small class="size-price">${sizePriceLabel(state.kind,size,source,personalizedSelection)}</small></button>`).join('')}</div></section></div><div class="studio-price-summary" aria-live="polite"><div><span>Precio de tu selección</span><strong>${selectedVariant?money(pricing.total):'Elige talla y color'}</strong></div>${selectedVariant?`<small>Producto ${money(selectedPrice)} · Estampado ${pricing.print?`+${money(pricing.print)}`:'incluido'}${qualityReview?` · Revisión +${money(qualityReviewFee())}`:''}</small>`:'<small>El precio final depende de la talla, el color y el estampado.</small>'}</div><section class="detail-block print-placement-block">${printSidesHtml()}</section>`;
 }
 if(state.step===1&&!state.catalogDesign&&failingSides().length){const names=[...includedSides().filter(side=>state.assessments[side]&&!state.assessments[side].qualifies).map(side=>sideNames[side].toLowerCase()),...state.additionalPrints.filter(item=>item.assessment&&!item.assessment.qualifies).map(item=>item.configuration.placement.startsWith('sleeve_')?'brazo':'bolsillo')].join(' y ');html+=`<aside class="quality-inline-notice" role="status"><strong>Revisión técnica necesaria</strong><p>El archivo de ${names} podría verse pixelado al imprimir. Lo revisaremos antes de producirlo; el ajuste se verá desglosado en el resumen.</p><span>+${money(qualityReviewFee())}</span></aside>`}
 const catalogComposition=state.step===2&&catalogPoleraComposition(selectedCatalogDesign(),state.kind);
 const summaryPrintCharges=catalogComposition?catalogPrintPriceRows(catalogComposition.configuration,catalogPrintRates(selectedCatalogDesign(),PRINT_PRICES,state.kind)):pricing.print?[{label:'Estampados',amount:pricing.print}]:[];
 if(state.step===2)html=`<span class="eyebrow">PASO 2 · RESUMEN</span><h2>Tu idea, lista para pedir.</h2>${hasTwoSides()?`<div class="mockup-sides">${includedSides().map(side=>`<button type="button" data-view-side="${side}" class="${state.printSide===side?'selected':''}">${sideNames[side]}</button>`).join('')}</div>`:''}<p class="mockup-note">Gira el producto y revisa todos los detalles antes de añadirla al carro.</p>${qualityReview?`<div class="review-chip">Revisión del equipo incluida · ${money(qualityReviewFee())}</div>`:''}<div class="order-summary"><div><span>${state.kind==='tote'?'Tote bag':state.kind==='body'?'Body bebé':`Polera ${p.name}`} · talla ${sizeLabel(state.kind,state.size)} · ${escapeText(selectedVariant?.colorName||state.color)}</span><strong>${money(pricing.base)}</strong></div><div class="order-summary-detail"><span>Diseño · ${printSidesLabel()}</span><strong>${escapeText(printConfigurationLabel(currentPrintConfiguration(),choice))}</strong></div>${printChargeRowsMarkup(summaryPrintCharges,true)}${qualityReview?`<div><span>Ajuste técnico del archivo</span><strong>+${money(qualityReviewFee())}</strong></div>`:''}<div class="total"><span>Total</span><strong>${money(pricing.total)}</strong></div></div>`;
 if(state.step===2&&state.kind!=='body'&&!giftCodeFromLink)html+=`<section class="studio-gift-options"><label><input type="checkbox" id="studio-gift" ${giftSelection?'checked':''}> <strong>${state.kind==='tote'?'Regalar este totebag':'Regalar esta polera'}</strong></label><p ${giftSelection?'':'hidden'}>Conservamos tu selección. Completarás los datos de quien recibe y su dirección en el checkout.</p></section>`;
 if(state.step===2&&currentPurchaseMethod()==='whatsapp')html+=`<section class="whatsapp-purchase-contact" aria-labelledby="whatsapp-contact-title"><div class="whatsapp-contact-heading"><span class="eyebrow">DATOS PARA CONTACTARTE</span><h3 id="whatsapp-contact-title">Te escribiremos por WhatsApp.</h3><p>Completa tus datos para enviar la solicitud con tu selección.</p></div><div class="whatsapp-contact-fields"><label class="field"><span>Nombre completo</span><input id="whatsapp-name" required autocomplete="name" placeholder="Tu nombre" value="${escapeText(state.name||[state.firstName,state.lastName].filter(Boolean).join(' '))}"></label><label class="field"><span>Email</span><input id="whatsapp-email" required type="email" autocomplete="email" placeholder="tu@email.com" value="${escapeText(state.email)}"></label><label class="field"><span>Teléfono</span><input id="whatsapp-phone" required type="tel" autocomplete="tel" placeholder="+56 9 1234 5678" value="${escapeText(state.phone)}"></label></div><small class="whatsapp-contact-note"><span aria-hidden="true">📎</span><span>Al abrir WhatsApp, adjunta ahí tus imágenes o archivos de referencia.</span></small></section>`;
 if(state.step===3){state.editingContact=true;const shipping=state.shippingQuote?.amount||0,subtotal=cartTotal(),total=subtotal+shipping-state.couponDiscount,hasQuote=Boolean(state.shippingQuote);html=`<span class="eyebrow">PASO 3 · DATOS Y PAGO</span><div class="checkout-title-row"><h2>${isGiftCheckout()?'Envía tu regalo.':'Completa tu pedido.'}</h2><button type="button" class="checkout-edit-order" id="edit-order">← Editar mi polera</button></div>${checkoutAccessHtml()}${fulfillmentPickerHtml()}${fulfillmentDetailsHtml()}${checkoutGiftMessageHtml()}${hasQuote?`<section class="shipping-quote" aria-live="polite"><span class="shipping-quote-icon" aria-hidden="true">✓</span><div><strong>${state.shippingQuote.label} calculado</strong><small>${state.fulfillment==='delivery'?`${state.commune}, ${state.region}`:'Coordinaremos el punto y horario contigo.'}</small></div><b>${shipping?money(shipping):'Gratis'}</b></section>`:`<p class="shipping-calculation-note">Completa los datos y calcula el despacho antes de pasar al pago.</p>`}${giftShippingDiscount?`<p class="shipping-calculation-note">Despacho prepagado aplicado · ${money(giftShippingDiscount)}</p>`:''}<div class="notice">${giftCoupon?(total>0?`La diferencia se paga en Mercado Pago · ${money(total)}.`:'Tu gift card cubre todo el pedido.'):'Elige tu medio de pago después de revisar el pedido.'}</div>`;next.textContent=giftCoupon?(total>0?`Pagar saldo · ${money(total)}`:'Canjear gift card'):hasQuote?`Ir a pagar · ${money(total)}`:'Calcular despacho';}
 document.querySelector('#step-content').innerHTML=html;
 const giftCheck=stepContent.querySelector('#studio-gift');
 if(giftCheck)giftCheck.onchange=()=>{
  giftSelection=giftCheck.checked;
  if(giftSelection&&!state.catalogDesign&&!hasRequiredFiles()){state.step=1;toast('Carga tu estampado para preparar el regalo.')}
  renderStep();
  stepContent.querySelector('#studio-gift')?.focus();
 };
 if(state.step===2&&giftSelection)next.textContent='Añadir regalo al carro';
 if(state.step===1){
  stepContent.querySelectorAll('[data-catalog-purchase-mode]').forEach(button=>button.onclick=()=>chooseCatalogDesignPurchaseMode(button.dataset.catalogPurchaseMode));
  const details=stepContent.querySelector('.details-grid');
  const sizeBlock=details?.querySelector('.size-block');
  const colorBlock=details?.querySelector('.color-block');
  if(details&&sizeBlock&&colorBlock)details.insertBefore(sizeBlock,colorBlock);
  const blocks=stepContent.querySelectorAll('.product-family-block,.model-block,.size-block,.color-block,.print-placement-block');
  const positions=[...blocks].map(block=>DETAIL_BLOCK_ORDER.indexOf([...block.classList].find(name=>DETAIL_BLOCK_ORDER.includes(name))));
  if(positions.some((value,index)=>value!==index))console.warn('El orden del detalle no coincide con la secuencia comercial.',positions);
  const lookup=key=>stepContent.querySelector(`[data-product-family="${CSS.escape(key)}"],[data-product="${CSS.escape(key)}"],[data-size="${CSS.escape(key)}"],[data-color="${CSS.escape(key)}"],[data-print-sides="${CSS.escape(key)}"]`);
  preserveStudioView({scrollTop:preserveScroll,activeKey:preserveFocus,find:lookup});
 }
 if(state.step===1){
  mountStudioDetails(stepContent);
  const activePanel=stepContent.querySelector('.studio-detail-disclosure .is-active>.ds-disclosure-panel');
  if(activePanel&&activePanel.id===previousDetailPanelId)activePanel.style.animation='none';
 }
 if(state.step===1&&state.kind==='tote')stepContent.querySelector('.size-block .sizes')?.classList.add('named-tote-sizes');
 if(state.step===1&&state.catalogDesign){
  if(state.kind==='tote'&&(!state.catalogDesignCustomerImage||detailsDisclosure.confirmed.product==='tote')){
   stepContent.querySelector('h2').textContent='Elige tu tote bag.';
   const locked=stepContent.querySelector('.locked-color span');if(locked)locked.textContent='Tela natural para este diseño.';
  }
 }
 if(state.step===2&&state.kind==='tote'){
  const note=stepContent.querySelector('.mockup-note');if(note)note.textContent='Gira la tote bag y revisa todos los detalles antes de añadirla al carro.';
  const summary=stepContent.querySelector('.order-summary span');if(summary)summary.textContent=`Tote bag · talla ${sizeLabel(state.kind,state.size)} · ${selectedVariant?.colorName||state.color}`;
 }
 if(state.step===2){
  const placementSummary=stepContent.querySelector('.order-summary-detail strong');if(placementSummary)placementSummary.textContent=printConfigurationLabel(currentPrintConfiguration(),printChoice());
  let mockupTabs=stepContent.querySelector('.mockup-sides');
  const catalogComposition=catalogPoleraComposition(selectedCatalogDesign(),state.kind);
  if(catalogComposition){
   placementSummary?.closest('.order-summary-detail')?.remove();
   mockupTabs?.remove();
  }else if(!mockupTabs&&(printCount()>1||state.catalogDesign&&state.kind!=='tote')){
   mockupTabs=document.createElement('div');mockupTabs.className='mockup-sides';stepContent.querySelector('.mockup-note')?.before(mockupTabs);
  }
  if(mockupTabs&&!catalogComposition){
   mockupTabs.innerHTML=allPrintLayers().map((item,index)=>{
    const active=state.activePrintId?state.activePrintId===item.id:state.printSide===item.side&&item.id===`primary-${item.side}`;
    const label=`${index+1}. ${sideNames[item.side]}${item.placement==='center'?'':` · ${PRINT_PLACEMENT_LABEL[item.placement]}`}`;
    return `<button type="button" data-view-print-layer="${item.id}" aria-pressed="${active}" class="${active?'selected':''}">${label}</button>`;
   }).join('');
  }
 }
 if(state.step===3)renderCheckoutCartPreview();
 if(state.step===3){const notice=document.querySelector('#step-content .notice');if(notice)notice.insertAdjacentHTML('beforebegin',`<section class="checkout-coupon"><label for="checkout-coupon">Cupón o gift card</label><div><input id="checkout-coupon" value="${safe(state.couponCode||giftCodeFromLink)}" placeholder="Ingresa tu código"><button type="button" id="apply-coupon">Aplicar</button></div><small id="checkout-coupon-status" ${state.couponLabel?'data-tone="success"':''}>${safe(state.couponLabel||(giftCodeFromLink?'Aplica tu código con la dirección indicada en el correo de regalo.':'El descuento se validará antes del pago.'))}</small></section>`)}
 applyDesignSystemClasses(document.querySelector('#step-content'));
 ['summary-email','summary-first-name','summary-last-name','summary-phone'].forEach(id=>{const input=document.querySelector(`#${id}`);if(!input)return;if(!input.placeholder)input.placeholder='tu@email.com';const wrapper=document.createElement('div');wrapper.className='clearable-input';input.before(wrapper);wrapper.append(input);const clear=document.createElement('button');clear.type='button';clear.className='clear-input';clear.setAttribute('aria-label',`Borrar ${id.includes('phone')?'teléfono':id.includes('last-name')?'apellido':id.includes('name')?'nombre':'email'}`);clear.innerHTML='<span aria-hidden="true"></span>';clear.onclick=()=>{input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus()};wrapper.append(clear)});
 const addPrintInPlace=(button,update)=>replaceStudioControl({control:button,scroller:studioScroller,update,findReplacement:()=>stepContent.querySelector('.print-layer-card[open]>summary'),focus:element=>focusDisclosure(element,{scroll:false})});
 stepContent.querySelectorAll('[data-add-primary-print]').forEach(button=>button.onclick=()=>addPrintInPlace(button,()=>addPrimaryPrint(button.dataset.addPrimaryPrint)));
 stepContent.querySelectorAll('[data-add-print-layer]').forEach(button=>button.addEventListener('click',()=>addPrintInPlace(button,()=>addAdditionalPrint(button.dataset.addPrintLayer))));
 if(focusedLayer&&printFocusAttribute)stepContent.querySelector(`[data-print-layer-panel="${CSS.escape(focusedLayer)}"] [${printFocusAttribute}="${CSS.escape(printFocusValue)}"]`)?.focus({preventScroll:true});
 stepContent.querySelectorAll('[data-print-layer-panel]').forEach(panel=>panel.ontoggle=()=>{
  if(!panel.isConnected)return;
  panel.classList.toggle('selected',panel.open);panel.querySelector('summary b').textContent=panel.open?'Cerrar':'Editar';
  if(!panel.open){if(openPrintLayerId===panel.dataset.printLayerPanel)openPrintLayerId=null;return;}
  openPrintLayerId=panel.dataset.printLayerPanel;
  stepContent.querySelectorAll('[data-print-layer-panel]').forEach(other=>{if(other!==panel)other.open=false});
  activatePrintLayer(openPrintLayerId);persistDraft();faceSelectedSide();viewer?.update(previewState());
 });
 stepContent.querySelectorAll('[data-close-print-layer]').forEach(button=>button.onclick=()=>{const panel=button.closest('details');panel.open=false;openPrintLayerId=null;panel.querySelector('summary').focus({preventScroll:true})});
 stepContent.querySelectorAll('[data-remove-print-layer]').forEach(button=>button.onclick=event=>{event.stopPropagation();removeAdditionalPrint(button.dataset.removePrintLayer)});
 stepContent.querySelectorAll('[data-remove-primary-print]').forEach(button=>button.onclick=event=>{event.stopPropagation();removePrimaryPrint(button.dataset.removePrimaryPrint)});
 stepContent.querySelectorAll('[data-extra-print-side]').forEach(button=>button.onclick=()=>changeAdditionalPrintSide(button.dataset.extraPrintSide));
 stepContent.querySelectorAll('[data-adjust-print-side]').forEach(button=>button.onclick=()=>{state.printAdjustmentsOpen=true;activateSide(button.dataset.adjustPrintSide);persistDraft();renderStep();faceSelectedSide()});
 const configurationFor=button=>{const id=button.closest('[data-print-layer-id]')?.dataset.printLayerId;activatePrintLayer(id);return [id,printLayerConfiguration(id)]};
 stepContent.querySelectorAll('[data-print-placement]').forEach(button=>button.onclick=()=>{const [,config]=configurationFor(button);if(!config)return;config.placement=button.dataset.printPlacement;if(['chest_left','chest_right','sleeve_left','sleeve_right','sleeve_both'].includes(config.placement)&&config.size==='large'){config.size='pocket';config.scale=PRINT_SIZE_SCALE.pocket}state.printScale=config.scale;persistDraft();renderStep();faceSelectedSide()});
 stepContent.querySelectorAll('[data-print-size]').forEach(button=>button.onclick=()=>{const [,config]=configurationFor(button);if(!config)return;config.size=button.dataset.printSize;config.scale=PRINT_SIZE_SCALE[config.size];state.printScale=config.scale;persistDraft();renderStep();viewer?.update(previewState())});
 stepContent.querySelectorAll('[data-print-scale]').forEach(button=>button.onclick=()=>{const [,config]=configurationFor(button);if(!config)return;const change=button.dataset.printScale==='grow'?.1:-.1;config.scale=Math.round(Math.max(.55,Math.min(maxPrintScale(),(Number(config.scale)||PRINT_SIZE_SCALE[config.size])+change))*100)/100;config.size=closestPrintSize(config.scale);state.printScale=config.scale;persistDraft();renderStep();viewer?.update(previewState())});
 stepContent.querySelectorAll('[data-print-move]').forEach(button=>button.onclick=()=>{const [,config]=configurationFor(button);if(!config)return;const direction=button.dataset.printMove;if(direction==='reset'){config.offsetX=0;config.offsetY=0}else if(direction==='left')config.offsetX=Math.max(-2,config.offsetX-1);else if(direction==='right')config.offsetX=Math.min(2,config.offsetX+1);else if(direction==='up')config.offsetY=Math.max(-2,config.offsetY-1);else if(direction==='down')config.offsetY=Math.min(2,config.offsetY+1);persistDraft();renderStep();viewer?.update(previewState())});
 stepContent.querySelectorAll('[data-reset-print-adjustments]').forEach(button=>button.addEventListener('click',()=>{const [id,config]=configurationFor(button);if(!config)return;const extra=state.additionalPrints.find(item=>item.id===id);if(extra)extra.configuration={...defaultPrintSideConfiguration(extra.side),placement:extra.configuration.placement?.startsWith('chest_')?'chest_left':'sleeve_left',size:'pocket',scale:PRINT_SIZE_SCALE.pocket};else state.printConfigurations[config===state.printConfigurations.back?'back':'front']=defaultPrintSideConfiguration(config===state.printConfigurations.back?'back':'front');state.printScale=printLayerConfiguration(id).scale;persistDraft();renderStep();viewer?.update(previewState())}));
 const selectProductKind=async (kind,decision='model')=>{
  if(kind===state.kind){confirmDetail(decision);persistDraft();renderStep();return;}
  const source=catalogDesigns.find(item=>item.id===state.catalogDesignSlug),design=source&&designForProduct(source,modelProductSlug(kind));
  if(source&&!design)return toast('Este diseño no está disponible para ese producto.','error');
  const changingProduct=source&&modelProductSlug(kind)!==modelProductSlug(state.kind);
  if(changingProduct){
   const transition=++productTransitionVersion;
   const controls=[...stepContent.querySelectorAll('button,input')],disabled=controls.map(control=>control.disabled);controls.forEach(control=>control.disabled=true);
   try{
    const artwork=await prepareCatalogArtwork(source,kind);
    if(transition!==productTransitionVersion){controls.forEach((control,index)=>control.disabled=disabled[index]);return}
    state.kind=kind;
    applyCatalogArtwork(artwork);
   }catch{controls.forEach((control,index)=>control.disabled=disabled[index]);return toast('No pudimos cargar el archivo para ese producto. Inténtalo otra vez.','error')}
  }
  state.kind=kind;
  if(kind==='tote'){if(!state.images.front&&state.images.back)moveCatalogDesignTo('front');state.printSides=['front'];activateSide('front')}
  if(!products[kind].sizes.includes(state.size))state.size=products[kind].sizes[0]||'';reconcileVariant(source?.sampleColor,true);confirmDetail(decision);persistDraft();renderStep();if(changingProduct)faceSelectedSide();
 };
 document.querySelectorAll('[data-product-family]').forEach(button=>{
  button.onclick=()=>{
   const source=selectedCatalogDesign(),next=productsForFamily(button.dataset.productFamily).find(([id])=>designSupportsProduct(source,id)&&eligibleVariants(id,null,source).length);
   if(next)void selectProductKind(next[0],'product');
  };
 });
 stepContent.querySelectorAll('[data-product]').forEach(button=>button.onclick=()=>selectProductKind(button.dataset.product));
 document.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{state.size=b.dataset.size;reconcileVariant(selectedCatalogDesign()?.sampleColor,true);confirmDetail('size');persistDraft();renderStep()});
 document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{state.color=b.dataset.color;reconcileVariant();confirmDetail('color');persistDraft();renderStep();viewer?.update(previewState())});
 const guide=document.querySelector('#size-guide-modal');
 const openGuide=document.querySelector('#open-size-guide');
 if(openGuide)openGuide.onclick=()=>{
  renderSizeGuide(guide,state.kind);
  guide.querySelector('.size-guide-help').open=window.matchMedia('(min-width: 701px)').matches;
  guide.scrollTop=0;
  guide.showModal();
 };
 guide.querySelector('#size-guide-product').onchange=event=>renderSizeGuide(guide,event.currentTarget.value);
 guide.querySelector('[data-size-close]').onclick=()=>guide.close();
 document.querySelectorAll('[data-view-side]').forEach(b=>b.onclick=()=>{activateSide(b.dataset.viewSide);renderStep();faceSelectedSide()});
 document.querySelectorAll('[data-view-print-layer]').forEach(button=>button.onclick=()=>{const id=button.dataset.viewPrintLayer;if(id.startsWith('primary-'))activateSide(id.replace('primary-',''));else activateAdditionalPrint(id);renderStep();faceSelectedSide()});
 document.querySelectorAll('[data-remove-side]').forEach(b=>b.onclick=()=>{removeSide(b.dataset.removeSide);renderStep();toast('Archivo eliminado.')});
 document.querySelectorAll('[data-file-side]').forEach(file=>{const side=file.dataset.fileSide;file.onchange=()=>upload(file.files[0],side);const drop=file.closest('.dropzone');drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging')};drop.ondragleave=()=>drop.classList.remove('dragging');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('dragging');upload(e.dataTransfer.files[0],side)}})
 document.querySelectorAll('[data-extra-file]').forEach(input=>{const id=input.dataset.extraFile;input.onchange=()=>uploadAdditionalPrint(input.files[0],id);const drop=input.closest('.dropzone');drop.ondragover=event=>{event.preventDefault();drop.classList.add('dragging')};drop.ondragleave=()=>drop.classList.remove('dragging');drop.ondrop=event=>{event.preventDefault();drop.classList.remove('dragging');uploadAdditionalPrint(event.dataTransfer.files[0],id)}});
 document.querySelectorAll('[data-remove-extra-file]').forEach(button=>button.onclick=()=>removeAdditionalPrintFile(button.dataset.removeExtraFile));
 const clearShippingQuote=invalidateShippingQuote;
 const refreshShippingQuote=decision=>{recalculateShippingQuote();if(decision)confirmCheckoutDecision(decision);renderStep()};
 const address=document.querySelector('#delivery-address');if(address){address.oninput=()=>{clearShippingQuote();state.address=address.value;storeCustomerDetails()};address.onchange=()=>activePublicFlow?.refresh()}
 const commune=document.querySelector('#delivery-commune');setupSearchFilter(commune,()=>communesForRegion(document.querySelector('#delivery-region')?.value||state.region),(value,committed)=>{clearShippingQuote();commune.setCustomValidity('');state.commune=value;storeCustomerDetails();if(committed)refreshShippingQuote('commune')},'No encontramos una comuna en esta región.');
 const region=document.querySelector('#delivery-region');setupRegionFilter(region,(value,committed)=>{clearShippingQuote();region.setCustomValidity('');state.region=value;const allowed=communesForRegion(value);if(commune&&commune.value&&!allowed.some(item=>samePlace(item,commune.value))){commune.value='';state.commune=''}storeCustomerDetails();if(committed)refreshShippingQuote('region')});
 const addressExtra=document.querySelector('#delivery-address-extra');if(addressExtra)addressExtra.oninput=()=>{if(giftCoupon)invalidateShippingQuote();state.addressExtra=addressExtra.value;storeCustomerDetails()};
 const deliveryNotes=document.querySelector('#delivery-notes');if(deliveryNotes)deliveryNotes.oninput=()=>{state.deliveryNotes=deliveryNotes.value;storeCustomerDetails()};
 const summaryFirstName=document.querySelector('#summary-first-name');if(summaryFirstName)summaryFirstName.oninput=()=>{state.firstName=summaryFirstName.value;storeCustomerDetails()};
 const summaryLastName=document.querySelector('#summary-last-name');if(summaryLastName)summaryLastName.oninput=()=>{state.lastName=summaryLastName.value;storeCustomerDetails()};
 const summaryEmail=document.querySelector('#summary-email');if(summaryEmail)summaryEmail.oninput=()=>{state.email=summaryEmail.value.trim();storeCustomerDetails()};
 const summaryPhone=document.querySelector('#summary-phone');if(summaryPhone)summaryPhone.oninput=()=>{summaryPhone.value=formatChilePhoneLocal(summaryPhone.value);state.phone=fullChilePhone(summaryPhone.value);storeCustomerDetails()};
 const editContact=document.querySelector('#edit-contact');if(editContact)editContact.onclick=()=>{state.editingContact=true;renderStep()};
 const finishContactEdit=document.querySelector('#finish-contact-edit');if(finishContactEdit)finishContactEdit.onclick=()=>{const fields=[document.querySelector('#summary-first-name'),document.querySelector('#summary-last-name'),document.querySelector('#summary-email'),document.querySelector('#summary-phone')];for(const field of fields)if(!field?.checkValidity())return field?.reportValidity();state.firstName=fields[0].value.trim();state.lastName=fields[1].value.trim();state.email=fields[2].value.trim();state.phone=fullChilePhone(fields[3].value);storeCustomerDetails();state.editingContact=false;renderStep()};
 const checkoutEmail=document.querySelector('#checkout-email');if(checkoutEmail)checkoutEmail.oninput=()=>{state.email=checkoutEmail.value.trim();storeCustomerDetails()};
 const editOrder=document.querySelector('#edit-order');if(editOrder)editOrder.onclick=()=>{if(cart.some(item=>item.petPhotoReview))return reopenCartFromCheckout();giftSelection=cart.some(item=>item.id===state.cartItemId&&item.isGift);state.checkoutDraftId=null;state.shippingQuote=null;state.checkoutReady=false;state.step=1;renderStep();faceSelectedSide()};
 const applyCoupon=document.querySelector('#apply-coupon');if(applyCoupon)applyCoupon.onclick=()=>applyCheckoutCoupon();
 const messageField=stepContent.querySelector('#gift-message');
 if(messageField){
  messageField.value=giftMessage;
  messageField.oninput=()=>{giftMessage=messageField.value};
 }
 const recipientName=document.querySelector('#gift-recipient-name'),recipientPhone=document.querySelector('#gift-recipient-phone');
 if(recipientName)recipientName.oninput=()=>{giftRecipientName=recipientName.value};
 if(recipientPhone)recipientPhone.oninput=()=>{recipientPhone.value=formatChilePhoneLocal(recipientPhone.value);giftRecipientPhone=fullChilePhone(recipientPhone.value)};
 document.querySelectorAll('[data-fulfillment]').forEach(button=>button.onclick=()=>{state.fulfillment=button.dataset.fulfillment;invalidateShippingQuote();recalculateShippingQuote();confirmCheckoutDecision('fulfillment');persistDraft();renderStep()});
 if(state.step===2&&currentPurchaseMethod()==='whatsapp'){
  for(const [id,key] of [['whatsapp-name','name'],['whatsapp-email','email'],['whatsapp-phone','phone']]){const input=stepContent.querySelector('#'+id);if(input)input.oninput=()=>{state[key]=input.value;if(key==='name'){const parts=input.value.trim().split(/\s+/);state.firstName=parts.shift()||'';state.lastName=parts.join(' ')}}}
  activePublicFlow=mountWhatsAppFlow({container:stepContent,button:next,disclosure:publicFlowState(`whatsapp:${state.catalogDesignSlug||'own'}:${state.kind}`),busy:()=>publicRequestBusy});
 }
 if(state.step===3&&!state.catalogDesignCustomerImage)activePublicFlow=mountCheckoutFlow({container:stepContent,button:next,state,mandatoryDelivery:isGiftCheckout()||giftNeedsDelivery(),couponExpanded:Boolean(giftCodeFromLink)||giftCoupon,disclosure:publicFlowState('checkout'),regions:chileRegions,communesForRegion,samePlace,onConfirm:id=>{
  if(id!=='address')return;
  recalculateShippingQuote();
  const gift=isGiftCheckout();
  if(!gift)publicFlowState('checkout').focus='next';
  queueMicrotask(()=>{
   if(!studio.open||state.step!==3)return;
   renderStep();
   if(gift)focusDisclosure(stepContent.querySelector('.public-form-review h3'),{align:'nearest'});
  });
 }});
 restorePublicFocus();syncScaleControl();syncPreview();
 if(state.step===3)queueMicrotask(applyPreloadedGift);
 if(checkoutScrollSnapshot){const {scroller,top}=checkoutScrollSnapshot;checkoutScrollSnapshot=null;requestAnimationFrame(()=>{if(scroller)scroller.scrollTop=top;const quote=document.querySelector('.shipping-quote');quote?.classList.add('is-new');quote?.scrollIntoView({block:'nearest'});setTimeout(()=>quote?.classList.remove('is-new'),1400)})}
 normalizeTextSymbols(document.querySelector('#step-content')||document);
 // Restore only after the disclosure has moved its nodes and hidden other steps.
 if(state.step===1&&studioScroller)studioScroller.scrollTop=preserveScroll;
}
async function addReferenceFiles(fileList){
 const incoming=[...(fileList||[])];if(!incoming.length)return;
 if(state.references.length>=MAX_IDEA_REFERENCES)return toast(`Puedes adjuntar hasta ${MAX_IDEA_REFERENCES} fotos de referencia.`);
 if(state.referencesBusy)return;const requestId=state.creativeRequestId;state.referencesBusy=true;activePublicFlow?.refresh();
 let added=0;
 for(const file of incoming){
  if(state.references.length>=MAX_IDEA_REFERENCES)break;
  if(imageFileError(file,CUSTOMER_IMAGE_POLICY))continue;
  try{const optimized=await optimizeImage(file,{policy:CUSTOMER_IMAGE_POLICY,baseName:file.name}),url=URL.createObjectURL(optimized.file);if(requestId!==state.creativeRequestId){URL.revokeObjectURL(url);return}if(state.references.length>=MAX_IDEA_REFERENCES){URL.revokeObjectURL(url);break}state.references.push({name:optimized.file.name,url,file:optimized.file,path:null});added++}catch{}
 }
 state.referencesBusy=false;renderStep();
 if(!added)return toast('Elige fotos JPG, PNG o WEBP legibles de hasta 12 MB.');
 if(added<incoming.length)toast(`Adjuntamos ${added} foto${added===1?'':'s'}. El máximo es ${MAX_IDEA_REFERENCES}; algunas fotos no eran compatibles o no se pudieron leer.`);
 else toast(`${added} foto${added===1?' adjunta':'s adjuntas'} como referencia opcional.`);
}
async function upload(file,side=state.printSide,fromCatalog=false){
 if(!file)return false;
 const validation=imageFileError(file,CUSTOMER_IMAGE_POLICY);if(validation){toast(validation);return false}
 openPrintLayerId=`primary-${side}`;const token=++uploadVersions[side];let url='';state.checking=true;state.checkingSide=side;activateSide(side);renderStep();viewer?.face(side);
 try{
  await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  const optimized=await optimizeImage(file,{policy:CUSTOMER_IMAGE_POLICY,baseName:file.name});file=optimized.file;url=URL.createObjectURL(file);
  const img=new Image();img.src=url;await img.decode();if(token!==uploadVersions[side]){URL.revokeObjectURL(url);return false}
  const previous=state.images[side];if(previous?.startsWith('blob:'))URL.revokeObjectURL(previous);
  state.images[side]=url;state.files[side]=file.name;state.uploadFiles[side]=file;state.cloudSaved[side]=false;if(side==='front'&&!fromCatalog&&!state.catalogDesignCustomerImage){state.catalogDesign=null;state.catalogDesignSlug=null;state.catalogDesignName=null}activateSide(side);state.uploaded=hasRequiredFiles();state.file=file.name;state.artworkTone=artworkTone(img);state.assessment=checkResolution(img.naturalWidth,img.naturalHeight);state.assessments[side]=state.assessment;if(!fromCatalog){const config=activePrintConfiguration();config.size='large';config.scale=USER_ARTWORK_SCALE;state.printScale=config.scale}state.checking=false;state.checkingSide='';state.qualityAccepted=false;state.qualityReview=false;saveDesignFile(side,file).catch(()=>toast('El diseño se cargó, pero este navegador no pudo guardarlo para después.'));renderStep();faceSelectedSide();toast(state.assessment.qualifies?'Diseño optimizado y mockup actualizado.':'Diseño optimizado y mockup actualizado. Incluiremos revisión técnica.');return true
 }catch(error){if(url)URL.revokeObjectURL(url);if(token===uploadVersions[side]){state.checking=false;state.checkingSide='';renderStep();toast(error.message||'El archivo no se pudo leer. Prueba con otra imagen.')}return false}}
async function uploadAdditionalPrint(file,id){
 const item=state.additionalPrints.find(candidate=>candidate.id===id);if(!file||!item)return false;
 const validation=imageFileError(file,CUSTOMER_IMAGE_POLICY);if(validation){toast(validation);return false}
 openPrintLayerId=id;const versionKey=`extra:${id}`,token=uploadVersions[versionKey]=(uploadVersions[versionKey]||0)+1;let url='';item.checking=true;activateAdditionalPrint(id);renderStep();faceSelectedSide();
 try{
  await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  const optimized=await optimizeImage(file,{policy:CUSTOMER_IMAGE_POLICY,baseName:file.name});file=optimized.file;url=URL.createObjectURL(file);
  const image=new Image();image.src=url;await image.decode();if(token!==uploadVersions[versionKey]){URL.revokeObjectURL(url);return false}
  if(item.image?.startsWith('blob:'))URL.revokeObjectURL(item.image);item.image=url;item.file=file;item.fileName=file.name;item.assessment=checkResolution(image.naturalWidth,image.naturalHeight);item.checking=false;state.qualityAccepted=false;state.qualityReview=false;state.uploaded=hasRequiredFiles();saveDesignFile(versionKey,file).catch(()=>toast('El estampado se cargó, pero este navegador no pudo guardarlo para después.'));persistDraft();renderStep();faceSelectedSide();toast(item.assessment.qualifies?'Estampado optimizado y listo.':'Estampado optimizado. Incluiremos revisión técnica.');return true
 }catch(error){if(url)URL.revokeObjectURL(url);if(token===uploadVersions[versionKey]){item.checking=false;renderStep();toast(error.message||'El archivo no se pudo leer. Prueba con otra imagen.')}return false}
}
function removeAdditionalPrintFile(id){const item=state.additionalPrints.find(candidate=>candidate.id===id);if(!item)return;if(item.image?.startsWith('blob:'))URL.revokeObjectURL(item.image);item.image='';item.file=null;item.fileName='';item.assessment=null;removeSavedDesignFile(`extra:${id}`).catch(()=>{});state.uploaded=hasRequiredFiles();state.qualityAccepted=false;state.qualityReview=false;persistDraft();renderStep();toast('Archivo eliminado.')}
function renamedFileName(value,originalName){
 const typed=String(value||'').trim().replace(/[\\/:*?"<>|]/g,'-').replace(/\s+/g,' ');
 const original=String(originalName||'diseno.png');
 const extension=original.match(/\.[a-z0-9]{2,5}$/i)?.[0]||'';
 const base=typed.replace(/\.[a-z0-9]{2,5}$/i,'').trim();
 return `${(base||'Diseño').slice(0,115)}${extension}`;
}
async function renameUploadedFile(side,value){
 const file=state.uploadFiles[side];if(!(file instanceof Blob))return;
 const nextName=renamedFileName(value,file.name||state.files[side]);
 if(nextName===state.files[side])return;
 const renamed=new File([file],nextName,{type:file.type,lastModified:file.lastModified});
 state.files[side]=nextName;state.uploadFiles[side]=renamed;state.file=nextName;
 saveDesignFile(side,renamed).catch(()=>toast('El nombre cambió, pero no pudimos guardar el archivo para después.'));
 persistDraft();
}
async function openWhatsAppForCurrentSelection(){
 if(publicRequestBusy)return;
 const fields=[document.querySelector('#whatsapp-name'),document.querySelector('#whatsapp-email'),document.querySelector('#whatsapp-phone')];
 for(const field of fields)if(!field?.checkValidity()){field?.reportValidity();return}
 const popup=window.open('about:blank','droska-whatsapp'),release=lockStudioRequest();
 try{
  const [name,email,phone]=fields.map(field=>field.value.trim());state.name=name;state.email=email;state.phone=phone;
  const variant=resolveAvailableVariant(state.kind,state.size,state.color,selectedCatalogDesign()).variant;
  if(!variant)throw new Error('La talla o el color ya no están disponibles.');
  const personalization=state.catalogDesignCustomerImage?'Adjuntaré la imagen del cliente en este chat.':currentPurchaseType()==='personalized'?'Adjuntaré mi diseño o referencia en este chat.':'';
  const printSides=printChoice(),printConfiguration=currentPrintConfiguration();
  const order=await createWhatsAppOrder({requestType:'purchase',customer:{name,email,phone},details:personalization,product:{variantId:variant.id,modelCode:state.kind,size:state.size,color:state.color,printSides,printConfiguration,catalogDesignSlug:state.catalogDesignSlug,catalogDesignCustomerImage:Boolean(state.catalogDesignCustomerImage),purchaseType:currentPurchaseType()}});
  const message=buildWhatsAppPurchaseMessage({purchaseType:currentPurchaseType(),productName:state.kind==='tote'?'Tote bag':state.kind==='body'?'Body bebé':'Polera',designName:state.catalogDesignName||state.catalogDesign,model:products[state.kind]?.name,size:sizeLabel(state.kind,state.size),color:variant?.colorName||state.color,sides:printConfigurationLabel(printConfiguration,printSides),quantity:1,personalization:[personalization,`Solicitud #${order.orderId}`].filter(Boolean).join(' · '),customer:{name,email,phone}});
  const url=whatsappPurchaseUrl(storefrontSettings.whatsapp_number,message);storeCustomerDetails();persistDraft();
  showWhatsAppReceipt({url,popup,orderId:order.orderId,contents:whatsappSelectionContents(variant,{name,email,phone}),preliminaryPrice:preliminarySelectionPrice(variant,{review:state.qualityReview?qualityReviewFee():0}),pendingAttachments:state.catalogDesignCustomerImage?'la foto para personalizar':personalization?'tu archivo de diseño o referencia':'',isPurchase:currentPurchaseType()==='catalog'});
 }catch(error){popup?.close();showCommerceReceipt(unconfirmedRequestFeedback(error.message,currentPurchaseType()==='catalog'?'pedido':'solicitud'))}finally{release()}
}
async function restoreSavedDesigns(){
 if(state.catalogDesignSlug)return;
 try{
  const saved=await savedDesignFiles();
  for(const stored of saved){
   if(stored.expiresAt<=Date.now()){removeSavedDesignFile(stored.side).catch(()=>{});continue}
   if(!(stored.file instanceof Blob))continue;
   const url=URL.createObjectURL(stored.file),image=new Image();image.src=url;
   try{await image.decode()}catch{URL.revokeObjectURL(url);removeSavedDesignFile(stored.side).catch(()=>{});continue}
   if(String(stored.side).startsWith('extra:')){
    const extra=state.additionalPrints.find(item=>`extra:${item.id}`===stored.side);if(!extra){URL.revokeObjectURL(url);continue}
    extra.image=url;extra.file=stored.file;extra.fileName=stored.file.name||extra.fileName||'Diseño guardado';extra.assessment=checkResolution(image.naturalWidth,image.naturalHeight);continue
   }
   if(!['front','back'].includes(stored.side)){URL.revokeObjectURL(url);continue}
   state.images[stored.side]=url;state.files[stored.side]=stored.file.name||'Diseño guardado';state.uploadFiles[stored.side]=stored.file;state.assessments[stored.side]=checkResolution(image.naturalWidth,image.naturalHeight);state.artworkTone=artworkTone(image)
  }
  state.uploaded=hasRequiredFiles();activateSide(includedSides()[0]);syncPreview();if(studio.open)renderStep()
 }catch{}
}
function persistDraft(){syncFullName();try{saveForFifteenDays(DRAFT_KEY,{kind:state.kind,size:state.size,color:state.color,variantId:state.variantId,printSides:state.printSides,printConfigurations:normalizePrintConfiguration(state.printConfigurations,printChoice()),additionalPrints:state.additionalPrints.map(item=>({id:item.id,side:item.side,configuration:item.configuration,fileName:item.fileName})),qualityReview:state.qualityReview,fulfillment:state.fulfillment,checkoutDraftId:state.checkoutDraftId,checkoutDraftUserId:state.checkoutDraftId?state.checkoutDraftUserId:null,disclosure:{version:1,scope:detailsDisclosureScope,confirmed:detailsDisclosure.confirmed},date:new Date().toISOString()});saveForFifteenDays(CATALOG_DRAFT_KEY,{catalogDesignSlug:state.catalogDesignSlug,catalogDesignName:state.catalogDesignName,catalogDesignCustomerImage:Boolean(state.catalogDesignCustomerImage),catalogDesignPurchaseMode:state.catalogDesignPurchaseMode})}catch{toast('No pudimos guardar el avance en este navegador.')}}
document.querySelector('#back').onclick=()=>{
 if(state.step===3&&!state.catalogDesignCustomerImage&&cart.some(item=>item.petPhotoReview))return reopenCartFromCheckout();
 state.step=Math.max(1,state.step-1);renderStep();
};
function reopenCartFromCheckout(){
 studio.close();renderCart();openDialog(cartModal);
}
document.querySelector('#design-form').onsubmit=e=>{
 e.preventDefault();if(state.checking||checkoutOpening||state.petRequest?.busy||publicRequestBusy)return;
 if(activePublicFlow&&!activePublicFlow.guardFinal(e))return;
 if(state.mode==='custom'){document.querySelector('#custom-submit')?.click();return;}
 if(isCatalogPhotoCheckout()&&state.step===2)return addCurrentToCart(state.petRequest||newPetRequest(state.catalogDesignSlug));
 if(state.step===1){const customPlacement=studioDetailIncludesPrintPlacement(state.catalogDesignSlug);if(!detailsCanContinue()){detailsDisclosure.focus=ensureDetailsDisclosure().pending;renderStep();return toast(customPlacement?'Completa la ubicación y los archivos pendientes para continuar.':'Completa las opciones pendientes para continuar.','error')}if(customPlacement&&!confirmDetail('side')){detailsDisclosure.focus='side';renderStep();return toast('Completa la ubicación y los archivos pendientes para continuar.','error')}persistDraft();const whatsappPurchase=currentPurchaseMethod()==='whatsapp';if(!resolveAvailableVariant(state.kind,state.size,state.color,selectedCatalogDesign()).variant)return toast('Elige una talla y color disponibles para este diseño.','error');if(customPlacement&&!whatsappPurchase&&!hasRequiredFiles())return toast('Carga el archivo pendiente de cada estampado para continuar.');state.qualityAccepted=true;state.qualityReview=effectiveQualityReview({catalogDesignSlug:state.catalogDesignSlug,catalogDesignCustomerImage:state.catalogDesignCustomerImage,qualityReview:Boolean(failingSides().length)});state.step=2;activateSide(includedSides()[0]);return renderStep()}
 if(state.step===2){if(currentPurchaseMethod()==='whatsapp'){void openWhatsAppForCurrentSelection();return}addCurrentToCart();return}
 const summaryFirstName=document.querySelector('#summary-first-name'),summaryLastName=document.querySelector('#summary-last-name'),summaryEmail=document.querySelector('#summary-email'),summaryPhone=document.querySelector('#summary-phone');
 if(state.editingContact){for(const field of [summaryFirstName,summaryLastName,summaryEmail,summaryPhone])if(!field?.checkValidity())return field?.reportValidity();state.firstName=summaryFirstName.value.trim();state.lastName=summaryLastName.value.trim();state.email=summaryEmail.value.trim();state.phone=fullChilePhone(summaryPhone.value)}
 if(!state.firstName||!state.lastName||!state.email||!state.phone){state.editingContact=true;renderStep();return document.querySelector('#summary-first-name')?.focus()}
 if(state.fulfillment==='delivery'){const fields=['delivery-region','delivery-address','delivery-commune'].map(id=>document.querySelector(`#${id}`));for(const field of fields)if(!field?.checkValidity())return field?.reportValidity();const matchedRegion=chileRegions.find(region=>samePlace(region,fields[0].value.trim()));if(!matchedRegion){fields[0].setCustomValidity('Selecciona una región de la lista.');return fields[0].reportValidity()}const matchedCommune=communesForRegion(matchedRegion).find(commune=>samePlace(commune,fields[2].value.trim()));if(!matchedCommune){fields[2].setCustomValidity('Selecciona una comuna de la lista.');return fields[2].reportValidity()}state.region=matchedRegion;state.address=fields[1].value.trim();state.commune=matchedCommune;state.addressExtra=document.querySelector('#delivery-address-extra')?.value.trim()||'';state.deliveryNotes=document.querySelector('#delivery-notes')?.value.trim()||''}
 if(isGiftCheckout()||giftNeedsDelivery()){
  giftCheckoutAddress=Object.fromEntries(addressKeys.map(key=>[key,state[key]]));
 }
 storeCustomerDetails();state.editingContact=false;state.checkoutReady=true;persistDraft();if(!state.shippingQuote){const scroller=studio.querySelector('.studio-controls');checkoutScrollSnapshot={scroller,top:scroller?.scrollTop||0};state.shippingQuote=quoteShipping(state.fulfillment,state.region,cart.reduce((sum,item)=>sum+item.quantity,0));renderStep();return}openPaymentConfirmation()
};
async function paymentArtworkFor(item,userId){
 if(item.petPhotoReview){
  const originals=await cartDesignFiles(item.id);
  const pet=originals?.petPersonalization;
  const design=catalogDesigns.find(design=>design.id===item.catalogDesignSlug);
  const error=petPhotoError(pet?.references,design?.customerPhotoSubject);
  if(error)throw new Error('Faltan las fotos de una personalización. Vuelve al estudio a adjuntarlas antes de pagar.');
  const uploads=originals.referenceUploads?.userId===userId?originals.referenceUploads:{userId,references:[]};
  originals.referenceUploads=uploads;
  cartDesignMemory.set(item.id,originals);
  for(let i=uploads.references.length;i<pet.references.length;i++){
   const file=pet.references[i];
   uploads.references.push({name:file.name,path:await uploadPrivateDesign(supabase,userId,'reference',file)});
  }
  return {petPersonalization:{name:pet.name,notes:pet.notes,references:uploads.references}};
 }
  if(item.catalogDesignSlug&&!item.catalogDesignCustomerImage)return {frontDesignPath:null,backDesignPath:null,printConfiguration:normalizePrintConfiguration(item.printConfiguration,item.printSides)};
 const sides=item.printSides==='both'?['front','back']:[item.printSides];
 let originals=await cartDesignFiles(item.id);
 if(!originals&&sides.length===1){
  const preview=await cartPreviewFile(item.designPreview,sides[0]);
  if(preview)originals={[sides[0]]:preview};
 }
 if(!originals)throw new Error('Falta el diseño de una polera del carro. Vuelve al estudio y añádela nuevamente antes de pagar.');
 const paths={frontDesignPath:null,backDesignPath:null};
 const configuration=normalizePrintConfiguration(item.printConfiguration,item.printSides);
 if(configuration.prints?.length){
  const prints=[];
  for(const print of configuration.prints){
   const primarySide=print.id===`primary-${print.side}`;
   const file=primarySide?originals[print.side]:originals.prints?.[print.id];
   if(!(file instanceof Blob))throw new Error(`Falta el archivo original del estampado ${print.fileName||print.id}. Vuelve a añadir la polera.`);
   const designPath=await uploadPrivateDesign(supabase,userId,print.side,file);prints.push({...print,designPath});
   if(primarySide)paths[print.side==='front'?'frontDesignPath':'backDesignPath']=designPath;
  }
  return {...paths,printConfiguration:normalizePrintConfiguration({...configuration,prints},item.printSides)};
 }
 for(const side of sides){
  const file=originals[side];
  if(!(file instanceof Blob))throw new Error(`Falta el archivo original del ${side==='front'?'frente':'reverso'}. Vuelve a añadir la polera.`);
  paths[side==='front'?'frontDesignPath':'backDesignPath']=await uploadPrivateDesign(supabase,userId,side,file);
 }
 return {...paths,printConfiguration:configuration};
}
async function openMercadoPagoCheckout(){
 if(paymentSubmitting)return;
 const errorNode=document.querySelector('#payment-content .mp-payment-error');
 setPaymentLoading(true,'Guardando diseños…','Estamos guardando tus diseños. Espera aquí mientras preparamos el pago.');
 if(errorNode)errorNode.hidden=true;
 try{
  const data=await requestCheckoutPayment('mercado_pago','No pudimos iniciar el pago con Mercado Pago. Intenta nuevamente.');
  if(!data.initPoint)throw new Error('No recibimos el enlace de Mercado Pago. Intenta nuevamente.');
  persistDraft();
  const confirmedTotal=cartTotal()+(state.shippingQuote?.amount||0)-state.couponDiscount;
  if(Number.isInteger(data.totalClp)&&data.totalClp!==confirmedTotal){
   const amount=document.querySelector('#payment-content .mp-payment-summary strong');
   if(amount)amount.textContent=money(data.totalClp);
   if(errorNode){errorNode.textContent=`El total actualizado es ${money(data.totalClp)}. Confirma este importe para continuar.`;errorNode.hidden=false}
   preparedCheckoutUrl=data.initPoint;preparedCheckoutTotal=data.totalClp;
   setPaymentLoading(false,`Confirmar ${money(data.totalClp)} e ir a Mercado Pago`);
   return;
  }
  setPaymentLoading(true,'Abriendo Mercado Pago…','Te estamos llevando al sitio seguro de pago.');
  window.location.assign(data.initPoint);
 }catch(error){
  preparedCheckoutUrl='';preparedCheckoutTotal=0;
  setPaymentLoading(false,'Continuar a Mercado Pago');
  if(errorNode){errorNode.textContent=`${error.message||'No pudimos preparar el pago.'} Tu selección sigue en el carro. Revisa el mensaje y vuelve a intentar cuando estés listo.`;errorNode.hidden=false}
 }
}
async function submitTransferOrder(){
 if(paymentSubmitting)return;
 const errorNode=document.querySelector('#payment-content .mp-payment-error');
 setPaymentLoading(true,'Guardando pedido…','Estamos registrando tu pedido y preparando los datos de transferencia.');
 if(errorNode)errorNode.hidden=true;
 try{
  const data=await requestCheckoutPayment('transfer','No pudimos ingresar el pedido por transferencia. Intenta nuevamente.');
  if(!data.paymentInstructions?.transfer)throw new Error('No recibimos los datos para transferir.');
  setPaymentLoading(false,'Solicitar pago por transferencia');
  showCheckoutTransferReceipt(data);
 }catch(error){setPaymentLoading(false,'Solicitar pago por transferencia');if(errorNode){errorNode.textContent=`${error.message||'No pudimos confirmar el pedido por transferencia.'} Tu selección sigue en el carro. Reintenta para obtener los datos bancarios del pedido.`;errorNode.hidden=false}}
}
function showCheckoutTransferReceipt(data){
  const contents=cart.map(item=>`${item.quantity} × ${[cartProductLabel(item),catalogDesigns.find(design=>design.id===item.catalogDesignSlug)?.name||(!item.catalogDesignSlug?'Diseño propio':''),sizeLabel(item.modelCode,item.size),cartColorLabel(item)].filter(Boolean).join(' · ')}`);
  contents.push(`A nombre de ${[state.firstName,state.lastName].filter(Boolean).join(' ')}`);
  contents.push(state.fulfillment==='delivery'?'Tus datos de contacto y despacho':'Tus datos de contacto y la opción de retiro');
  clearSubmittedCart();
  showTransferReceipt(data,{contents,email:state.email});
}
function showTransferReceipt(data,{contents,email,creative=false}){
 const transfer=data.paymentInstructions?.transfer||{};
 const deadline=data.paymentInstructions?.transfer_due_at;
 const fields=[
  ['Monto a transferir',money(data.totalClp)],
  ['Titular',transfer.holder],['Banco',transfer.bank],
  ['Cuenta',`${transfer.account_type||''} ${transfer.account_number||''}`.trim()],['RUT',transfer.rut],['Email',transfer.email]
 ];
 const accountDetails=isBankTransferExpired(deadline)?'':`<dl class="account-order-payment">${fields.filter(([,value])=>value).map(([label,value])=>`<div><dt>${label}</dt><dd>${safe(value)}</dd></div>`).join('')}</dl>`;
 const emailNote=receiptEmailFeedback(data.email,email,'Los datos para transferir');
 showCommerceReceipt({
  label:creative?'Datos de transferencia':'Comprobante de pedido',title:creative?'Transferencia habilitada':'Pedido recibido',reference:`${creative?'Solicitud':'Pedido'} #${data.orderId}`,
  message:bankTransferWindowNotice(deadline),
  nextStep:'Si ya transferiste, usa «Avisar que ya pagué» en «Mis pedidos». '+paymentConfirmationFollowUp(email),
  contents,details:`${accountDetails}<p>${safe(emailNote||'Puedes volver a consultar estos datos bancarios en «Mis pedidos».')}</p>`
 });
}
function clearSubmittedCart(){
 for(const item of cart){cartDesignMemory.delete(item.id);removeCartDesignFiles(item.id).catch(()=>{})}
 if(isGiftCheckout()||giftCheckoutAddress){
  const personal=loadSavedData(CUSTOMER_DETAILS_KEY);
  for(const key of addressKeys)state[key]=personal[key]||'';
 }
 cart=[];state.cartItemId=null;state.checkoutDraftId=null;giftCheckoutAddress=null;giftRecipientName='';giftRecipientPhone='';giftMessage='';
 saveLocal(CART_KEY,cart);updateCommerceNav();persistDraft();
}
async function showMercadoPagoReturn(){
 const params=new URLSearchParams(location.search),returnStatus=params.get('mp_status');
 if(!returnStatus)return;
 const rawOrderId=params.get('order_id'),orderId=/^\d+$/.test(rawOrderId||'')?rawOrderId:null;
 const cleanUrl=new URL(location.href);
 ['mp_status','order_id','payment_id','collection_id','collection_status','status','external_reference','payment_type','merchant_order_id','preference_id','site_id','processing_mode','merchant_account_id'].forEach(key=>cleanUrl.searchParams.delete(key));
 history.replaceState(null,'',`${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
 let order=null;
 if(orderId){
  try{
   const result=await supabase.from('orders').select('request_type,total_clp,coupon_code,shipping_address,payment_confirmed_at,payment_confirmed_by,payments(provider,status,provider_payment_id),order_items(name_snapshot,quantity)').eq('id',orderId).maybeSingle();
   order=result.data;
  }catch{}
 }
 const receipt=mercadoPagoFeedback({returnStatus,order,orderId});
 if(receipt.tone==='success'&&order?.request_type!=='creative'&&orderId===String(state.checkoutDraftId)){
  if(order?.coupon_code===cartGiftCredit()?.code)setCartGiftCredit(null);
  clearSubmittedCart();
 }
 const customer=order?.shipping_address?.customer;
 const recipient=order?.shipping_address?.gift_recipient;
 if(recipient?.name)receipt.contents.push(`Recibe el regalo · ${recipient.name}`);
 const name=[customer?.first_name,customer?.last_name].filter(Boolean).join(' ');
 if(name)receipt.contents.push(`A nombre de ${name}`);
 if(Number.isInteger(order?.total_clp))receipt.contents.push(`Monto · ${money(order.total_clp)}`);
 showCommerceReceipt({...receipt,contentsLabel:'Detalle del pago'});
}
function showSaved(){}
let toastTimer;function toast(message,tone='info'){const raw=String(message||''),guestCheckoutFailure=/no pudimos iniciar la compra como invitado/i.test(raw),looksTechnical=/invalid|credentials|email not confirmed|already registered|password should|rate limit|auth|anonymous sign-ins are disabled/i.test(raw),localized=(looksTechnical||guestCheckoutFailure)?authErrorMessage(raw):raw,resolvedTone=guestCheckoutFailure?'error':tone;const el=document.querySelector('#toast');(document.querySelector('dialog[open]')||document.body).append(el);el.dataset.tone=resolvedTone;el.setAttribute('role',resolvedTone==='error'?'alert':'status');el.innerHTML=`<span aria-hidden="true">${resolvedTone==='error'?'!':'✓'}</span><p>${safe(localized)}</p>`;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),4500)}
showMercadoPagoReturn();
normalizeTextSymbols();
restoreSavedDesigns();

// Las poleras acompañan levemente el scroll para dar profundidad sin distraer.
const reduceShirtMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let shirtMotionFrame=0;
function updateShirtMotion(){
 shirtMotionFrame=0;
 if(reduceShirtMotion.matches)return;
 const viewportHeight=window.innerHeight||1;
 document.querySelectorAll('.custom-shirt-image').forEach((element,index)=>{
  const box=element.getBoundingClientRect();
  const distance=(box.top+box.height/2-viewportHeight/2)/viewportHeight;
  const direction=index%2===0?1:-1;
  const turn=Math.max(-.22,Math.min(.22,distance*.34*direction));
  element.style.setProperty('--shirt-turn',`${(turn*57.2958).toFixed(2)}deg`);
 });
}
function requestShirtMotion(){
 if(!shirtMotionFrame)shirtMotionFrame=requestAnimationFrame(updateShirtMotion);
}
window.addEventListener('scroll',requestShirtMotion,{passive:true});
window.addEventListener('resize',requestShirtMotion,{passive:true});
reduceShirtMotion.addEventListener?.('change',requestShirtMotion);
requestShirtMotion();

const revealSite=async()=>{
 const preloader=document.querySelector('#site-preloader');
 const app=document.querySelector('#app');
 if(!preloader){app?.removeAttribute('aria-busy');return}
 const started=performance.now();
 const pageLoaded=document.readyState==='complete'?Promise.resolve():new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));
 const fontsLoaded=document.fonts?.ready||Promise.resolve();
 await Promise.race([Promise.allSettled([pageLoaded,fontsLoaded]),new Promise(resolve=>setTimeout(resolve,3500))]);
 const remaining=Math.max(0,520-(performance.now()-started));
 if(remaining)await new Promise(resolve=>setTimeout(resolve,remaining));
 requestAnimationFrame(()=>{
  preloader.classList.add('is-leaving');
  document.body.classList.remove('is-preloading');
  app?.setAttribute('aria-busy','false');
  setTimeout(()=>preloader.remove(),380);
 });
};
mountHomeSnow();
revealSite();
supabase.auth.onAuthStateChange((event,session)=>{if(event!=='SIGNED_IN'||!session?.user||session.user.is_anonymous)return;setTimeout(async()=>{account=accountFromUser(session.user);await claimOrdersToAccount();updateCommerceNav();if(new URLSearchParams(location.search).get('panel')==='account'&&!accountModal.open){renderAccountDashboard('orders');accountModal.showModal()}},0)});
supabase.auth.getSession().then(async({data})=>{if(!data.session?.user||data.session.user.is_anonymous)return;account=accountFromUser(data.session.user);await claimOrdersToAccount();updateCommerceNav()});

// El fondo editorial acompaña el estado del segundo slide, incluido autoplay y teclado.
const homeHero=document.querySelector('.hero');
document.querySelectorAll('.hero-slider-controls button:not(.hero-slider-toggle)').forEach((control,index)=>{
 control.addEventListener('click',()=>homeHero?.classList.toggle('is-catalog-slide',index===1));
});

const THEME_STORAGE_KEY='droska-theme';
const themeColor=document.querySelector('meta[name="theme-color"]');
const setTheme=(theme,{persist=true}={})=>{
 const dark=theme==='dark';
 document.body.classList.toggle('theme-dark',dark);
 themeColor?.setAttribute('content',dark?'#262920':'#f9f7f2');
 if(persist)try{localStorage.setItem(THEME_STORAGE_KEY,dark?'dark':'light')}catch{}
};
let savedTheme='dark';
try{const storedTheme=localStorage.getItem(THEME_STORAGE_KEY);if(storedTheme==='dark'||storedTheme==='light')savedTheme=storedTheme}catch{}
if(import.meta.env.DEV){const theme=new URLSearchParams(location.search).get('preview-theme');if(theme==='light'||theme==='dark')savedTheme=theme}
setTheme(savedTheme,{persist:false});
mountStorefrontAnalytics(document.querySelector('.footer-bottom'));

Promise.resolve(initialStoreSettings).then(settings=>{storefrontSettings=settings;QUALITY_ADJUSTMENT_CLP=settings.quality_review_fee_clp;PRINT_PRICES=settings;normalizeCartPrices();if(catalogAvailable){renderCatalog();refreshCatalogDialogPrices()}applyStoreSettings(settings);whatsappFloat.href=`https://wa.me/${settings.whatsapp_number}`;updateCommerceNav();renderHeroCatalogSamples();if(studio.open)renderStep()}).catch(error=>console.warn('No pudimos actualizar la información de la tienda:',error));
