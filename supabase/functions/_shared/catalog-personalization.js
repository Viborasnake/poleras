const acceptsCustomerImage=design=>Boolean(design?.accepts_customer_image??design?.acceptsCustomerImage);
const customerPhotoSubject=design=>(design?.customer_photo_subject??design?.customerPhotoSubject)==='people'?'people':'pets';

export function isUnmodifiedCatalogItem(item={}){
  return Boolean(item.catalogDesignSlug)&&!Boolean(item.catalogDesignCustomerImage);
}

export function isCatalogPrintIncluded(item={},printSides='front',printCount=1){
  // El estampado principal forma parte del precio del diseño de catálogo,
  // también cuando el cliente reemplaza la foto. Solo las ubicaciones
  // adicionales deben conservar un recargo propio.
  return Boolean(item.catalogDesignSlug)&&printCount===1;
}

export function catalogDesignAllowsBasePurchase(design){
  return acceptsCustomerImage(design)&&customerPhotoSubject(design)==='people';
}

export const CATALOG_PRINT_RATE_KEYS=['front_large_clp','front_pocket_clp','back_large_clp','arm_clp'];
export const CATALOG_SURCHARGE_KEYS=['quality_review_fee_clp',...CATALOG_PRINT_RATE_KEYS];

function catalogSurcharge(design,key,generalValue){
  const fee=design?.[key];
  return Number.isInteger(fee)&&fee>=0&&fee<=1000000?fee:generalValue;
}

export function catalogReviewFee(design,generalFee){
  return catalogSurcharge(design,'quality_review_fee_clp',generalFee);
}

export function catalogPrintRates(design,generalRates,modelCode){
  if(!design||modelCode==='tote'||modelCode==='body')return generalRates;
  return Object.fromEntries(CATALOG_PRINT_RATE_KEYS.map(key=>[key,catalogSurcharge(design,key,generalRates?.[key])]));
}

export function catalogSurchargeOverrides(designs){
  return Object.fromEntries([...designs].flatMap(design=>{
    const entries=CATALOG_SURCHARGE_KEYS.filter(key=>design[key]!=null).map(key=>[key,design[key]]);
    return entries.length?[[design.id,Object.fromEntries(entries)]]:[];
  }));
}

export function isCatalogPhotoPurchase(design,customerImage){
  return Boolean(customerImage)&&acceptsCustomerImage(design);
}

export function normalizeCatalogDesignPurchaseMode(design,mode){
  if(!acceptsCustomerImage(design))return 'base';
  if(!catalogDesignAllowsBasePurchase(design))return 'personalized';
  return mode==='base'?'base':'personalized';
}

export function catalogDesignRequiresCustomerImage(design,customerImage){
  return Boolean(design&&!customerImage&&acceptsCustomerImage(design)&&!catalogDesignAllowsBasePurchase(design));
}

export function catalogDesignForVariantSelection(design,customerImage){
  if(!design||customerImage)return design;
  return {...design,accepts_customer_image:false,acceptsCustomerImage:false};
}
