import test from 'node:test';
import assert from 'node:assert/strict';
import {minimumEligibleVariantPrice,variantPriceForPurchase} from './variant-pricing.js';
import {normalizeVariantRows} from '../supabase/functions/_shared/variant-selection.js';

import {catalogPrintRates} from '../supabase/functions/_shared/catalog-personalization.js';

const variants=[
 {id:1,modelCode:'basic',size:'M',color:'#fff000',priceClp:14990},
 {id:2,modelCode:'over',size:'M',color:'#fff000',priceClp:21990},
 {id:3,modelCode:'kid',size:'4 años',color:'#fff000',priceClp:8990},
 {id:4,modelCode:'body',size:'0-3 meses',color:'#fff000',priceClp:11990},
];
test('minimum spans eligible models and respects design colors',()=>{
 const normalized=normalizeVariantRows(variants.map(row=>({id:row.id,model_code:row.modelCode,size:row.size,color_hex:row.color,price_clp:row.priceClp,active:true,product_models:{code:row.modelCode,active:true}})));
 assert.equal(minimumEligibleVariantPrice(normalized,['basic','over']),14990);
 assert.equal(minimumEligibleVariantPrice(normalized,['kids']),8990);
 assert.equal(minimumEligibleVariantPrice(normalized,['body']),11990);
 assert.equal(minimumEligibleVariantPrice(normalized,['basic'],{allowed_colors:['#202124']}),null);
 const withInactive=normalizeVariantRows([{id:5,model_code:'basic',size:'M',color_hex:'#fff000',price_clp:1000,active:false,product_models:{code:'basic',active:true}},...variants.map(row=>({id:row.id,model_code:row.modelCode,size:row.size,color_hex:row.color,price_clp:row.priceClp,active:true,product_models:{code:row.modelCode,active:true}}))]);
 assert.equal(minimumEligibleVariantPrice(withInactive,['basic']),14990);
});

test('la base de personalización conserva como mínimo el precio publicado',()=>{
 const tote={modelCode:'tote',priceClp:10990,personalizationBasePriceClp:3990};
 assert.equal(variantPriceForPurchase(tote,true),10990);
 const polera={modelCode:'basic',priceClp:15990,personalizationBasePriceClp:18990};
 assert.equal(variantPriceForPurchase(polera,false),15990);
 assert.equal(variantPriceForPurchase(polera,true),18990);
 assert.equal(variantPriceForPurchase({modelCode:'body',priceClp:11990},true),11990);
});

test('solo las poleras usan los sobrecargos por ubicación de un diseño',()=>{
 const general={front_large_clp:3990,front_pocket_clp:2490,back_large_clp:4990,arm_clp:2990};
 const design={arm_clp:0,front_pocket_clp:1800,back_large_clp:null};
 assert.deepEqual(catalogPrintRates(design,general,'basic'),{...general,arm_clp:0,front_pocket_clp:1800});
 assert.equal(catalogPrintRates(design,general,'tote'),general);
 assert.equal(catalogPrintRates(design,general,'body'),general);
});
