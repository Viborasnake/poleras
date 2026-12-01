import { catalogPoleraComposition, catalogChargeablePrints, catalogOrderConfiguration } from '../_shared/catalog-polera-prints.js'
import { printPrice } from '../_shared/print-pricing.js'
import {designProductArtworks,modelProductSlug} from '../_shared/catalog-product-artworks.js'
import {bodyCommerceReady,normalizeVariantRows,resolveExactVariant,variantPriceForPurchase} from '../_shared/variant-selection.js'
import {catalogPrintRates,catalogSurchargeOverrides,catalogReviewFee,catalogDesignForVariantSelection,catalogDesignRequiresCustomerImage,isCatalogPrintIncluded,isUnmodifiedCatalogItem} from '../_shared/catalog-personalization.js'
import { createClient } from 'npm:@supabase/supabase-js@2.98.0'
import { normalizePrintConfiguration, printConfigurationCount } from '../_shared/print-configuration.js'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
})

const allowedModels = new Set(['basic', 'woman', 'over', 'kid', 'kids', 'tote', 'body'])
const allowedSizeForModel = (_model: string, size: unknown) => typeof size === 'string' && size.trim().length > 0 && size.trim().length <= 40
const allowedSides = new Set(['front', 'back', 'both'])
const hexColor = /^#[0-9a-f]{6}$/i
const normalizedPlace = (value: unknown) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const shippingFor = (fulfillment: 'delivery' | 'pickup', region: string, quantity: number) => {
  if (fulfillment === 'pickup') return 0
  const place = normalizedPlace(region)
  let base = 7990
  if (place.includes('metropolitana')) base = 3990
  else if (place.includes('valparaiso') || place.includes("o'higgins")) base = 4990
  else if (['coquimbo', 'maule', 'nuble', 'biobio'].some(name => place.includes(name))) base = 5990
  else if (['araucania', 'rios', 'lagos'].some(name => place.includes(name))) base = 6990
  return base + Math.max(0, quantity - 1) * 1000
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Método no permitido.' }, 405)

  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) return json({ error: 'Debes identificarte para crear el pedido.' }, 401)

  const url = Deno.env.get('SUPABASE_URL')
  const secret = Deno.env.get('SUPABASE_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !secret) return json({ error: 'La función no está configurada.' }, 500)

  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const token = authorization.slice('Bearer '.length)
  const { data: userData, error: userError } = await admin.auth.getUser(token)
  if (userError || !userData.user) return json({ error: 'La sesión no es válida.' }, 401)

  let body: any
  try { body = await request.json() } catch { return json({ error: 'Solicitud inválida.' }, 400) }
  const requestId = String(body?.requestId || '').trim()
  const items = Array.isArray(body?.items) ? body.items : []
  const customer = body?.customer || {}
  const fulfillment = body?.fulfillment === 'pickup' ? 'pickup' : 'delivery'
  if (!requestId || requestId.length > 120 || !items.length || items.length > 20) return json({ error: 'El pedido no contiene productos válidos.' }, 400)
  if (!bodyCommerceReady && items.some((item: any) => item.modelCode === 'body')) return json({ error: 'Los Bodys aún no están disponibles para compra.' }, 409)
  if (!String(customer.firstName || '').trim() || !String(customer.lastName || '').trim() || !String(customer.email || '').includes('@') || !String(customer.phone || '').trim()) return json({ error: 'Faltan datos de contacto.' }, 400)
  if (fulfillment === 'delivery') {
    const address = body?.shippingAddress || {}
    if (!address.region || !address.commune || !address.address) return json({ error: 'Falta la dirección de despacho.' }, 400)
  }

  for (const item of items) {
    if (!allowedModels.has(item.modelCode) || !allowedSizeForModel(item.modelCode, item.size) || !allowedSides.has(item.printSides) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20 || !hexColor.test(item.color || '')) return json({ error: 'Uno de los productos no es válido.' }, 400)
    if (item.catalogDesignCustomerImage != null && typeof item.catalogDesignCustomerImage !== 'boolean') return json({ error: 'Uno de los productos no es válido.' }, 400)
    if (item.modelCode === 'tote' && (!['M', 'L'].includes(item.size) || item.printSides !== 'front')) return json({ error: 'La tote bag debe usar talla M o L e impresión solo por el frente.' }, 400)
  }

  const { data: previousPayment } = await admin.from('payments').select('order_id,amount_clp').eq('provider_reference', requestId).maybeSingle()
  if (previousPayment) return json({ orderId: previousPayment.order_id, totalClp: previousPayment.amount_clp, reference: requestId })

  const { data: variants, error: variantError } = await admin.from('product_variants').select('id,sku,size,color_name,color_hex,price_clp,personalization_base_price_clp,active,product_models!inner(code,name,active)').eq('active', true).eq('product_models.active',true)
  if (variantError) return json({ error: 'No pudimos validar los precios vigentes.' }, 503)
  const normalizedVariants=normalizeVariantRows(variants||[])
  const { data: storeSettings, error: settingsError } = await admin.from('storefront_settings').select('quality_review_fee_clp,front_large_clp,front_pocket_clp,back_large_clp,arm_clp').eq('id', true).single()
  if (settingsError) return json({ error: 'No pudimos validar el valor de revisión técnica.' }, 503)
  const qualityReviewFee = Number.isSafeInteger(storeSettings?.quality_review_fee_clp) && storeSettings.quality_review_fee_clp >= 0 && storeSettings.quality_review_fee_clp <= 1000000 ? storeSettings.quality_review_fee_clp : 4990

  const designSlugs = [...new Set(items.map((item: any) => item.catalogDesignSlug).filter(Boolean))]
  const designMap = new Map<string, any>()
  if (designSlugs.length) {
    const { data: designs, error: designError } = await admin.from('catalog_designs').select('id,slug,name,active,accepts_customer_image,customer_photo_subject,quality_review_fee_clp,front_large_clp,front_pocket_clp,back_large_clp,arm_clp,allowed_colors,allowed_product_colors,sample_color,product_artworks,polera_prints').in('slug', designSlugs)
    if (designError) return json({ error: 'No pudimos validar el diseño de colección.' }, 503)
    for (const design of designs || []) if (design.active) designMap.set(design.slug, design)
    if (designSlugs.some(slug => !designMap.has(slug))) return json({ error: 'Uno de los diseños ya no está disponible.' }, 409)
  }

  if (items.some((item: any) => item.catalogDesignCustomerImage && !designMap.get(item.catalogDesignSlug)?.accepts_customer_image)) return json({ error: 'Este diseño no admite una imagen del cliente.' }, 409)
  if (items.some((item: any) => item.catalogDesignSlug && catalogDesignRequiresCustomerImage(designMap.get(item.catalogDesignSlug), item.catalogDesignCustomerImage))) return json({ error: 'Este diseño requiere una foto del cliente.' }, 409)
  if (items.some((item: any) => item.catalogDesignSlug && !item.catalogDesignCustomerImage && !designProductArtworks(designMap.get(item.catalogDesignSlug))[modelProductSlug(item.modelCode)])) return json({ error: 'El diseño no tiene un archivo para el producto elegido. Vuelve a elegir el producto.' }, 409)
  const selectedVariants=items.map((item:any)=>resolveExactVariant(normalizedVariants,item.modelCode,item.size,item.color,item.catalogDesignSlug?catalogDesignForVariantSelection(designMap.get(item.catalogDesignSlug),item.catalogDesignCustomerImage):null))
  const unavailable=selectedVariants.find(result=>result.error)
  if(unavailable)return json({error:unavailable.error==='ambiguous'?'Hay más de una variante activa para esa combinación de modelo, talla y color.':'El color o la talla ya no está disponible para este diseño. Vuelve a elegir.'},409)
  if(items.some((item:any,index:number)=>item.variantId!=null&&Number(item.variantId)!==selectedVariants[index].variant?.id))return json({error:'La variante seleccionada cambió. Vuelve a revisar talla y color.'},409)

  let subtotal = 0
  const preparedItems = items.map((item: any,index:number) => {
    const variant=selectedVariants[index].variant!
    const modelRow=variants?.find((row:any)=>row.id===variant.id)
    const model=Array.isArray(modelRow?.product_models)?modelRow.product_models[0]:modelRow?.product_models
    const design = item.catalogDesignSlug ? designMap.get(item.catalogDesignSlug) : null
    const composition = catalogPoleraComposition(design, item.modelCode)
    const printSides = composition?.printSides ?? item.printSides
    const configuration = composition ? catalogOrderConfiguration(composition, item.catalogDesignCustomerImage) : normalizePrintConfiguration(item.printConfiguration, printSides)
    const printRates = catalogPrintRates(design, storeSettings, item.modelCode)
    const printExtra = composition
      ? printPrice(catalogChargeablePrints(configuration), printSides, printRates)
      : item.modelCode === 'tote' || isCatalogPrintIncluded(item, printSides, printConfigurationCount(configuration, printSides))
        ? 0 : printPrice(configuration, printSides, printRates)
    const qualityExtra = item.qualityReview && !isUnmodifiedCatalogItem(item) ? catalogReviewFee(design, qualityReviewFee) : 0
    const personalized = !design || Boolean(item.catalogDesignCustomerImage)
    const unitPrice = (variantPriceForPurchase(variant, personalized) ?? variant.priceClp) + printExtra + qualityExtra
    const lineTotal = unitPrice * item.quantity
    subtotal += lineTotal
    const productLabel=item.modelCode==='tote'?'Tote bag':item.modelCode==='body'?'Body bebé':`Polera ${model?.name||item.modelCode}`
    return {
      product_variant_id: variant.id,
      catalog_design_id: design?.id || null, catalog_artwork_path: design && !item.catalogDesignCustomerImage ? designProductArtworks(design)[modelProductSlug(item.modelCode)] : null,
      name_snapshot: design?.name ? `${productLabel} · ${design.name}` : `${productLabel} ${item.modelCode==='body'?'personalizado':'personalizada'}`,
      sku_snapshot: variant.sku,
      color_hex: variant.color.toUpperCase(),
      print_sides: printSides,
      print_configuration: configuration,
      quantity: item.quantity,
      unit_price_clp: unitPrice,
      line_total_clp: lineTotal,
    }
  })

  const now = new Date().toISOString()
  const shipping = shippingFor(fulfillment, String(body?.shippingAddress?.region || ''), items.reduce((sum: number, item: any) => sum + item.quantity, 0))
  if (body?.shippingQuoteClp !== undefined && body.shippingQuoteClp !== null && Number(body.shippingQuoteClp) !== shipping) return json({ error: 'El valor del despacho cambió. Vuelve a calcularlo antes de pagar.' }, 409)
  const couponCode = String(body?.couponCode || '').trim().toUpperCase()
  let coupon: any = null
  let discount = 0
  if (couponCode) {
    const { data } = await admin.from('coupons').select('*').eq('code', couponCode).eq('active', true).maybeSingle()
    const timestamp = Date.now()
    if (!data || (data.starts_at && new Date(data.starts_at).getTime() > timestamp) || (data.ends_at && new Date(data.ends_at).getTime() < timestamp) || (data.max_uses !== null && data.used_count >= data.max_uses) || subtotal < data.min_subtotal_clp) return json({ error: 'El cupón ya no es válido para esta compra.' }, 409)
    coupon = data
    discount = data.kind === 'percent' ? Math.floor(subtotal * data.value / 100) : data.value
    if (data.max_discount_clp !== null) discount = Math.min(discount, data.max_discount_clp)
    discount = Math.min(subtotal, discount)
  }
  const shippingAddress = {
    fulfillment,
    customer: {
      first_name: String(customer.firstName).trim(),
      last_name: String(customer.lastName).trim(),
      email: String(customer.email).trim(),
      phone: String(customer.phone).trim(),
    },
    ...(fulfillment === 'delivery' ? {
      region: String(body.shippingAddress.region).trim(),
      commune: String(body.shippingAddress.commune).trim(),
      address: String(body.shippingAddress.address).trim(),
      address_extra: String(body.shippingAddress.addressExtra || '').trim(),
      notes: String(body.shippingAddress.notes || '').trim(),
    } : {}),
  }

  const { data: order, error: orderError } = await admin.from('orders').insert({
    user_id: userData.user.id,
    status: 'submitted',
    source: 'online',
    coupon_code: coupon?.code || null,
    subtotal_clp: subtotal,
    shipping_clp: shipping,
    discount_clp: discount,
    total_clp: subtotal + shipping - discount,
    price_snapshot: { demo: true, request_id: requestId, provider: 'mercado_pago_simulation', quality_review_fee_clp: qualityReviewFee, surcharges_by_design: catalogSurchargeOverrides(designMap.values()), shipping_calculated: true, shipping_quote_clp: shipping, coupon_code: coupon?.code || null },
    shipping_address: shippingAddress,
    submitted_at: now,
  }).select('id,total_clp').single()
  if (orderError || !order) return json({ error: 'No pudimos crear el pedido.' }, 503)

  try {
    const orderItems = preparedItems.map(item => ({ ...item, order_id: order.id }))
    const { error: itemsError } = await admin.from('order_items').insert(orderItems)
    if (itemsError) throw itemsError
    const { error: historyError } = await admin.from('order_status_history').insert([
      { order_id: order.id, status: 'submitted', note: 'Pedido creado desde el checkout.' },
      { order_id: order.id, status: 'submitted', note: 'Pago simulado aprobado; pendiente de revisión por administración.' },
    ])
    if (historyError) throw historyError
    const { error: paymentError } = await admin.from('payments').insert({
      order_id: order.id,
      provider: 'mercado_pago_simulation',
      provider_reference: requestId,
      kind: 'full',
      status: 'approved',
      amount_clp: subtotal + shipping - discount,
      confirmed_at: now,
    })
    if (paymentError) throw paymentError
    if (coupon) {
      const { error: redemptionError } = await admin.from('coupon_redemptions').insert({ coupon_id: coupon.id, order_id: order.id, amount_clp: discount })
      if (redemptionError) throw redemptionError
      const { error: couponUpdateError } = await admin.from('coupons').update({ used_count: coupon.used_count + 1, updated_at: now }).eq('id', coupon.id).eq('used_count', coupon.used_count)
      if (couponUpdateError) throw couponUpdateError
    }
  } catch (error) {
    await admin.from('orders').delete().eq('id', order.id)
    console.error(error)
    return json({ error: 'No pudimos completar el registro del pedido.' }, 503)
  }

  return json({ orderId: order.id, totalClp: order.total_clp, reference: requestId }, 201)
})
