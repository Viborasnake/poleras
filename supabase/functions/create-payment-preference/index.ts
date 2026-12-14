import { communes, provinces } from 'npm:@clregions/data@1.0.0/array'
import { GIFT_MESSAGE_LIMIT, deliveryAddress, giftAddress, normalizeGiftMessage } from '../_shared/delivery-address.js'
import { GIFT_CODE, GIFT_LIMIT, GIFT_MODELS, giftCheckoutProblem, priceGiftRedemption } from '../_shared/gift-card.js'
import { giftCodeDetails } from '../_shared/gift-payment.ts'
import { quoteShipping } from '../_shared/shipping.js'
import { catalogPoleraComposition, catalogChargeablePrints, catalogOrderConfiguration } from '../_shared/catalog-polera-prints.js'
import { printPrice } from '../_shared/print-pricing.js'
import {designProductArtworks,modelProductSlug} from '../_shared/catalog-product-artworks.js'
import {bodyCommerceReady,canonicalModelCode,normalizeVariantRows,resolveExactVariant,variantPriceForPurchase} from '../_shared/variant-selection.js'
import {catalogPrintRates,catalogSurchargeOverrides,catalogReviewFee,catalogDesignForVariantSelection,catalogDesignRequiresCustomerImage,isCatalogPrintIncluded,isCatalogPhotoPurchase,isUnmodifiedCatalogItem} from '../_shared/catalog-personalization.js'
import { bankTransferDeadline } from '../_shared/bank-transfer.js'
import { loadTransferAccount } from '../_shared/transfer-account.js'
import { createClient } from 'npm:@supabase/supabase-js@2.98.0'
import { sendAdminOrderNotice, sendOrderEmail } from '../_shared/order-email.ts'
import { headPrivateDesign } from '../_shared/private-design-r2.ts'
import { normalizePrintConfiguration, printConfigurationCount } from '../_shared/print-configuration.js'

const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } })
const models = new Set(['basic', 'woman', 'over', 'kids', 'kid', 'tote', 'body'])
const allowedSizeForModel = (_model: string, size: unknown) => typeof size === 'string' && size.trim().length > 0 && size.trim().length <= 40
const sides = new Set(['front', 'back', 'both'])
const hex = /^#[0-9a-f]{6}$/i
Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers })
  if (request.method !== 'POST' && request.method !== 'GET') return json({ error: 'Método no permitido.' }, 405)
  const auth = request.headers.get('Authorization')
  const url = Deno.env.get('SUPABASE_URL'), secret = Deno.env.get('SUPABASE_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), token = auth?.replace(/^Bearer\s+/, '')
  const mpToken = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN'), siteUrl = (Deno.env.get('SITE_URL') || Deno.env.get('VITE_SITE_URL') || '').replace(/\/$/, '')
  if (!auth || !token || !url || !secret) return json({ error: 'La integración de pago no está configurada.' }, 500)
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: userData, error: userError } = await admin.auth.getUser(token)
  if (userError || !userData.user) return json({ error: 'La sesión no es válida.' }, 401)
  if (request.method === 'GET') return json({ bankTransferAvailable: Boolean(await loadTransferAccount(admin)) })
  const body = await request.json().catch(() => null) as any, paymentMethod = body?.paymentMethod === 'transfer' ? 'transfer' : body?.paymentMethod === 'draft' ? 'draft' : body?.paymentMethod === 'gift' ? 'gift' : 'mercado_pago'
  if (paymentMethod === 'mercado_pago' && (!mpToken || !siteUrl)) return json({ error: 'La integración de Mercado Pago no está configurada.' }, 500)
  const items: any[] = Array.isArray(body?.items) ? body.items : [], customer = body?.customer || {}, fulfillment = body?.fulfillment === 'pickup' ? 'pickup' : 'delivery'
  if (!items.length || items.length > 20 || !customer.firstName || !customer.lastName || !String(customer.email).includes('@') || !customer.phone) return json({ error: 'Faltan datos de contacto o productos.' }, 400)
  if (!bodyCommerceReady && items.some((item: any) => item.modelCode === 'body')) return json({ error: 'Los Bodys aún no están disponibles para compra.' }, 409)
  if (fulfillment === 'delivery' && (!body.shippingAddress?.region || !body.shippingAddress?.commune || !body.shippingAddress?.address)) return json({ error: 'Falta la dirección de despacho.' }, 400)
  if (items.some((item: any) => !models.has(item.modelCode) || !allowedSizeForModel(item.modelCode, item.size) || !sides.has(item.printSides) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20 || !hex.test(item.color || '') || (item.catalogDesignCustomerImage != null && typeof item.catalogDesignCustomerImage !== 'boolean') || (item.catalogDesignSlug && typeof item.catalogDesignSlug !== 'string') || (item.modelCode === 'tote' && (!['M', 'L'].includes(item.size) || item.printSides !== 'front')))) return json({ error: 'Uno de los productos no es válido.' }, 400)
  const couponCode = String(body.couponCode || '').trim().toUpperCase()
  const giftCode = GIFT_CODE.test(couponCode)
  if (giftCode !== (paymentMethod === 'gift')) return json({ error: 'Confirma el canje desde el resumen de tu gift card.' }, 400)
  const quantity = items.reduce((sum: number, item: any) => sum + item.quantity, 0)
  const isGiftOrder = body.isGiftOrder === true
  const giftDestination = isGiftOrder ? giftAddress(body.shippingAddress, communes, provinces) : null
  if (isGiftOrder && (fulfillment !== 'delivery' || !giftDestination || quantity > GIFT_LIMIT ||
      items.some((item: any) => !Object.hasOwn(GIFT_MODELS, canonicalModelCode(item.modelCode))))) {
    return json({ error: 'El pedido de regalo requiere despacho, datos del destinatario y entre 1 y 4 poleras o totebags.' }, 400)
  }
  const giftMessage = giftDestination ? normalizeGiftMessage(body.shippingAddress.giftMessage) : ''
  if (giftMessage === null) return json({ error: `Ingresa una dedicatoria válida de hasta ${GIFT_MESSAGE_LIMIT} caracteres.` }, 400)
  const printConfigurations = items.map((item: any) => normalizePrintConfiguration(item.printConfiguration, item.printSides))


  const { data: variants, error: variantError } = await admin.from('product_variants').select('id,sku,size,color_name,color_hex,price_clp,personalization_base_price_clp,active,product_models!inner(code,name,active)').eq('active', true).eq('product_models.active',true)
  if (variantError) return json({ error: 'No pudimos validar los precios vigentes.' }, 503)
  const normalizedVariants=normalizeVariantRows(variants||[])
  const slugs = [...new Set(items.map((item: any) => item.catalogDesignSlug).filter(Boolean))], designs = new Map<string, any>()
  if (slugs.length) { const { data, error } = await admin.from('catalog_designs').select('id,slug,name,active,accepts_customer_image,customer_photo_subject,quality_review_fee_clp,front_large_clp,front_pocket_clp,back_large_clp,arm_clp,allowed_colors,allowed_product_colors,sample_color,product_artworks,polera_prints').in('slug', slugs); if (error) return json({ error: 'No pudimos validar los diseños.' }, 503); for (const design of data || []) if (design.active) designs.set(design.slug, design); if (slugs.some(slug => !designs.has(slug))) return json({ error: 'Uno de los diseños ya no está disponible.' }, 409) }
  if (items.some((item: any) => item.catalogDesignCustomerImage && !designs.get(item.catalogDesignSlug)?.accepts_customer_image)) return json({ error: 'Este diseño no admite una imagen del cliente.' }, 409)
  if (items.some((item: any) => item.catalogDesignSlug && catalogDesignRequiresCustomerImage(designs.get(item.catalogDesignSlug), item.catalogDesignCustomerImage))) return json({ error: 'Este diseño requiere una foto del cliente.' }, 409)
  const photoPurchaseItems = items.map((item: any) => isCatalogPhotoPurchase(designs.get(item.catalogDesignSlug), item.catalogDesignCustomerImage))
  if (items.some((item: any) => item.catalogDesignSlug && !designProductArtworks(designs.get(item.catalogDesignSlug))[modelProductSlug(item.modelCode)])) return json({ error: 'El diseño no tiene un archivo para el producto elegido. Vuelve a elegir el producto.' }, 409)
  const requestReferences = []
  const requestDetails = []
  const referencePath = new RegExp(`^${userData.user.id}/reference/[0-9a-f-]{36}\\.(png|jpg|webp)$`, 'i')
  for (const [index, item] of items.entries()) {
    if (!photoPurchaseItems[index]) continue
    const photos = item.petPersonalization?.references
    if (!Array.isArray(photos) || photos.length < 1 || photos.length > 3) return json({ error: 'Adjunta entre una y tres fotos para cada diseño personalizado.' }, 400)
    const design = designs.get(item.catalogDesignSlug)
    const itemLabel = `Producto ${index + 1} · ${design.name}`
    const name = String(item.petPersonalization.name || '').trim().slice(0, 100)
    const notes = String(item.petPersonalization.notes || '').trim().slice(0, 2000)
    const paths = new Set<string>()
    for (const photo of photos) {
      const path = typeof photo?.path === 'string' ? photo.path : ''
      if (!referencePath.test(path) || paths.has(path)) return json({ error: 'Una foto de referencia no pertenece a este pedido o está repetida.' }, 400)
      paths.add(path)
      const file = await headPrivateDesign(path).catch(() => null)
      if (!file?.size || file.size > 3 * 1024 * 1024) return json({ error: 'No pudimos encontrar una foto de referencia optimizada.' }, 409)
      requestReferences.push({ path, name: `${itemLabel} · ${String(photo.name || 'Foto').trim().slice(0, 120)}`, item_index: index })
    }
    requestDetails.push([itemLabel, name && `${design.customer_photo_subject === 'people' ? 'Persona' : 'Mascota'}: ${name}`, notes && `Indicaciones: ${notes}`].filter(Boolean).join('\n'))
  }
  const catalogCompositions = items.map((item: any) => catalogPoleraComposition(designs.get(item.catalogDesignSlug), item.modelCode))
  if (printConfigurations.some((configuration: any, index: number) => {
    if (catalogCompositions[index]) return false
    const count = printConfigurationCount(configuration, items[index].printSides)
    const configuredSides = configuration.prints ? [...new Set(configuration.prints.map((print: any) => print.side))].sort().join(',') : items[index].printSides === 'both' ? 'back,front' : items[index].printSides
    const declaredSides = items[index].printSides === 'both' ? 'back,front' : items[index].printSides
    return count < 1 || count > 4 || configuredSides !== declaredSides
  })) return json({ error: 'La composición de estampados no es válida.' }, 400)
  const selectedVariants=items.map((item: any)=>resolveExactVariant(normalizedVariants,item.modelCode,item.size,item.color,item.catalogDesignSlug?catalogDesignForVariantSelection(designs.get(item.catalogDesignSlug),item.catalogDesignCustomerImage):null))
  const unavailable=selectedVariants.find(result=>result.error)
  if(unavailable)return json({error:unavailable.error==='ambiguous'?'Hay más de una variante activa para esa combinación de modelo, talla y color.':'El color o la talla ya no está disponible para este diseño. Vuelve a elegir.'},409)
  if(items.some((item:any,index:number)=>item.variantId!=null&&Number(item.variantId)!==selectedVariants[index].variant?.id))return json({error:'La variante seleccionada cambió. Vuelve a revisar talla y color.'},409)
  const flowTypes = [...new Set(items.map((item: any) => {
    const design = item.catalogDesignSlug ? designs.get(item.catalogDesignSlug) : null
    if (item.catalogDesignCustomerImage) return design?.customer_photo_subject === 'people' ? 'people_personalization' : 'pet_personalization'
    if (!design) return 'own_artwork'
    if (design.accepts_customer_image && design.customer_photo_subject === 'people') return 'people_base'
    return 'catalog_design'
  }))]
  const flowType = flowTypes.length === 1 ? flowTypes[0] : 'mixed'
  const personalizedFlows = ['own_artwork', 'people_personalization', 'pet_personalization']
  const purchaseType = flowTypes.some(type => personalizedFlows.includes(type)) ? (flowTypes.every(type => personalizedFlows.includes(type)) ? 'personalized' : 'mixed') : 'catalog'
  if (paymentMethod !== 'draft') for (const [itemIndex, item] of items.entries()) {
    if (photoPurchaseItems[itemIndex] || (item.catalogDesignSlug && !item.catalogDesignCustomerImage)) continue
    const composition = catalogCompositions[itemIndex]
    const configuredPrints = composition ? composition.configuration.prints.slice(0, 1).map((print: {side: string}) => ({ ...print, designPath: print.side === 'front' ? item.frontDesignPath : item.backDesignPath })) : printConfigurations[itemIndex].prints
    const files = configuredPrints?.length ? configuredPrints.map((print: any) => ({ side: print.side, path: print.designPath })) : (item.printSides === 'both' ? ['front', 'back'] : [item.printSides]).map(side => ({ side, path: side === 'front' ? item.frontDesignPath : item.backDesignPath }))
    for (const file of files) {
      const side = file.side, path = String(file.path || '')
      if (!new RegExp(`^${userData.user.id}/${side}/[0-9a-f-]{36}\\.(png|jpg|webp)$`, 'i').test(path)) return json({ error: 'El diseño no pertenece a esta compra.' }, 400)
      const fileInfo = await headPrivateDesign(path)
      if (!fileInfo || !fileInfo.size || fileInfo.size > 3 * 1024 * 1024) return json({ error: 'No pudimos encontrar el diseño optimizado.' }, 409)
    }
  }
  const { data: storeSettings, error: settingsError } = await admin.from('storefront_settings').select('quality_review_fee_clp,front_large_clp,front_pocket_clp,back_large_clp,arm_clp').eq('id', true).single()
  if (settingsError) return json({ error: 'No pudimos validar el valor de revisión técnica.' }, 503)
  const qualityReviewFee = Number.isSafeInteger(storeSettings?.quality_review_fee_clp) && storeSettings.quality_review_fee_clp >= 0 && storeSettings.quality_review_fee_clp <= 1000000 ? storeSettings.quality_review_fee_clp : 4990
  let subtotal = 0
  const prepared = items.map((item: any, index: number) => {
    const variant = selectedVariants[index].variant!
    const modelRow = variants?.find((row: any) => row.id === variant.id)
    const model = Array.isArray(modelRow?.product_models) ? modelRow.product_models[0] : modelRow?.product_models
    const design = designs.get(item.catalogDesignSlug)
    const composition = catalogCompositions[index]
    const printSides = composition?.printSides ?? item.printSides
    const configuration = composition ? catalogOrderConfiguration(composition, item.catalogDesignCustomerImage) : printConfigurations[index]
    const qualityReview = photoPurchaseItems[index] || (Boolean(item.qualityReview) && !isUnmodifiedCatalogItem(item))
    const personalized = !design || Boolean(item.catalogDesignCustomerImage)
    const catalogPrimarySide = composition?.configuration.prints[0].side
    const saveCustomerArtwork = !photoPurchaseItems[index] && (!design || item.catalogDesignCustomerImage)
    const basePrice = variantPriceForPurchase(variant, personalized) ?? variant.priceClp
    const printRates = catalogPrintRates(design, storeSettings, item.modelCode)
    const printExtra = composition
      ? printPrice(catalogChargeablePrints(configuration), printSides, printRates)
      : item.modelCode === 'tote' || isCatalogPrintIncluded(item, printSides, printConfigurationCount(configuration, printSides))
        ? 0 : printPrice(configuration, printSides, printRates)
    const unit = basePrice + printExtra + (qualityReview ? catalogReviewFee(design, qualityReviewFee) : 0)
    const line = unit * item.quantity
    subtotal += line
    const label = item.modelCode === 'tote' ? 'Tote bag' : item.modelCode === 'body' ? 'Body bebé' : `Polera ${model?.name || item.modelCode}`
    return {
      product_variant_id: variant.id, catalog_design_id: design?.id || null,
      catalog_artwork_path: design && !item.catalogDesignCustomerImage ? designProductArtworks(design)[modelProductSlug(item.modelCode)] : null,
      name_snapshot: design?.name ? `${label} · ${design.name}` : `${label} ${item.modelCode === 'body' ? 'personalizado' : 'personalizada'}`,
      sku_snapshot: variant.sku, color_hex: variant.color.toUpperCase(), quality_review: qualityReview,
      print_sides: printSides, print_configuration: configuration,
      front_design_path: saveCustomerArtwork && (!catalogPrimarySide || catalogPrimarySide === 'front') ? item.frontDesignPath || null : null,
      back_design_path: saveCustomerArtwork && (!catalogPrimarySide || catalogPrimarySide === 'back') ? item.backDesignPath || null : null,
      quantity: item.quantity, unit_price_clp: unit, line_total_clp: line,
    }
  })

  const destination = giftDestination || body.shippingAddress
  const shipping = quoteShipping(fulfillment, destination?.region || '', quantity).amount
  if (!giftCode && body.shippingQuoteClp != null && Number(body.shippingQuoteClp) !== shipping) return json({ error: 'El valor del despacho cambió. Vuelve a calcularlo.' }, 409)
  let coupon: any = null; let discount = 0
  if (couponCode && !giftCode) { const { data } = await admin.from('coupons').select('*').eq('code', couponCode).eq('active', true).maybeSingle(); const now = Date.now(); if (!data || (data.starts_at && new Date(data.starts_at).getTime() > now) || (data.ends_at && new Date(data.ends_at).getTime() < now) || (data.max_uses !== null && data.used_count >= data.max_uses) || subtotal < data.min_subtotal_clp) return json({ error: 'El cupón ya no es válido para esta compra.' }, 409); coupon = data; discount = data.kind === 'percent' ? Math.floor(subtotal * data.value / 100) : data.value; if (data.max_discount_clp !== null) discount = Math.min(discount, data.max_discount_clp); discount = Math.min(subtotal, discount) }
  const total = subtotal + shipping - discount, now = new Date().toISOString(), address = { fulfillment, customer: { first_name: String(customer.firstName).trim(), last_name: String(customer.lastName).trim(), email: String(customer.email).trim(), phone: String(customer.phone).trim() }, ...(fulfillment === 'delivery' ? { region: String(destination.region).trim(), commune: String(destination.commune).trim(), address: String(destination.address).trim(), address_extra: String(destination.addressExtra || '').trim(), delivery_notes: String(destination.notes || '').trim() } : {}), ...(giftDestination ? { gift_recipient: { name: giftDestination.recipientName, phone: giftDestination.recipientPhone, ...(giftMessage ? { message: giftMessage } : {}) } } : {}) }
  const draftOrderId = Number.isSafeInteger(Number(body?.draftOrderId)) ? Number(body.draftOrderId) : null
  let order: any = null
  let draftUpdatedAt: string | undefined
  const petDetails = requestReferences.length ? { request_details: requestDetails.join('\n\n'), request_references: requestReferences } : {}
  const priceSnapshot = { provider: paymentMethod === 'transfer' ? 'bank_transfer' : paymentMethod === 'draft' ? 'checkout_draft' : 'mercado_pago', purchase_type: purchaseType, flow_type: flowType, flow_types: flowTypes, quality_review_fee_clp: qualityReviewFee, surcharges_by_design: catalogSurchargeOverrides(designs.values()), shipping_calculated: true, shipping_quote_clp: shipping, coupon_code: coupon?.code || null, ...(isGiftOrder ? { gift_order: true } : {}) }
  const orderEmailDetails = { items: prepared, subtotal_clp: subtotal, shipping_clp: shipping, discount_clp: discount, coupon_code: coupon?.code || undefined, total_clp: total, shipping_address: address, price_snapshot: priceSnapshot }
  if (giftCode) {
    try {
      const gift = await giftCodeDetails(admin, couponCode)
      if (!gift?.approved) return json({ error: 'La gift card ya no está disponible.' }, 409)
      const delivery = fulfillment === 'delivery' ? deliveryAddress(destination, communes, provinces) : null
      if (fulfillment === 'delivery' && !delivery) return json({ error: 'Revisa la dirección de despacho.' }, 400)
      const problem = giftCheckoutProblem(gift.line, { items, subtotal, fulfillment, shippingAddress: delivery })
      if (problem) return json({ error: problem }, 409)
      const pricing = priceGiftRedemption(gift.line, subtotal, fulfillment, delivery?.region, quantity)
      const reviewedTotal = body.giftBalanceClp ?? 0
      if (pricing.total !== reviewedTotal) return json({ error: 'El monto a pagar cambió. Vuelve a aplicar la gift card y revisa el total.' }, 409)
      if (pricing.total > 0 && (!mpToken || !siteUrl)) return json({ error: 'Mercado Pago no está disponible por ahora.' }, 503)
      const orderAddress = delivery ? { ...address, region:delivery.region, commune:delivery.commune, address:delivery.address,
        address_extra:delivery.addressExtra, delivery_notes:delivery.notes } : address
      const bytes = new TextEncoder().encode(JSON.stringify([orderAddress, prepared, petDetails]))
      const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('')
      const { data: checkout, error } = await admin.rpc('prepare_gift_checkout', {
        p_code:couponCode, p_user_id:userData.user.id, p_items:prepared, p_address:orderAddress, p_shipping:pricing.shipping,
        p_expected_total:reviewedTotal, p_price_snapshot:{ ...priceSnapshot, coupon_code:couponCode, gift_order:true },
        p_model:canonicalModelCode(items[0].modelCode), p_order_details:petDetails, p_fingerprint:fingerprint,
      })
      if (error) throw error
      if (checkout?.status === 'price_changed') return json({ error: 'El monto a pagar cambió. Vuelve a aplicar la gift card.' }, 409)
      if (!checkout?.orderId) return json({ error: 'Esta gift card se está usando en otro pedido o dejó de estar disponible.' }, 409)
      const result = { orderId:checkout.orderId, totalClp:checkout.total }
      if (checkout.status === 'complete') return json({ ...result, paymentMethod:'gift' }, 201)
      if (checkout.status === 'paid' || checkout.status === 'pending') return json({ ...result, paymentMethod:'gift', paymentStatus:checkout.status })
      if (checkout.initPoint) return json({ ...result, initPoint:checkout.initPoint })
      const reference = `DROSKA-${checkout.orderId}`
      const returnUrl = (status: string) => `${siteUrl}/?mp_status=${status}&order_id=${checkout.orderId}`
      const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method:'POST', headers:{Authorization:`Bearer ${mpToken}`, 'Content-Type':'application/json'},
        body:JSON.stringify({items:[{id:reference, title:`Saldo del pedido Droska #${checkout.orderId}`, currency_id:'CLP', quantity:1, unit_price:checkout.total}],
          payer:{name:address.customer.first_name, surname:address.customer.last_name, email:address.customer.email},
          external_reference:reference, notification_url:`${url}/functions/v1/mercado-pago-webhook`, auto_return:'approved',
          back_urls:{success:returnUrl('success'), failure:returnUrl('failure'), pending:returnUrl('pending')}}),
        signal:AbortSignal.timeout(8000),
      })
      const preference = await mpResponse.json()
      if (!mpResponse.ok || !preference.id || !preference.init_point) throw new Error('Mercado Pago no devolvió un enlace de pago.')
      const paymentUrl = new URL(preference.init_point)
      if (paymentUrl.protocol !== 'https:' || !/^([a-z0-9-]+\.)*mercadopago\.cl$/i.test(paymentUrl.hostname)) throw new Error('Enlace de Mercado Pago inválido.')
      const {data: saved, error: saveError} = await admin.rpc('save_gift_checkout_preference', {
        p_order_id:checkout.orderId, p_user_id:userData.user.id, p_preference_id:preference.id, p_checkout_url:paymentUrl.href,
      })
      if (saveError) throw saveError
      if (!saved?.initPoint) return json({ error: 'El estado de tu pedido cambió. Revisa el pago en Mis pedidos.' }, 409)
      return json({ ...result, initPoint:saved.initPoint }, 201)
    } catch (error) {
      console.error('No pudimos canjear la gift card', error)
      return json({ error: 'No pudimos preparar el canje de la gift card. Puedes reintentar con el mismo pedido.' }, 503)
    }
  }
  if (draftOrderId) {
    const { data: existing, error: existingError } = await admin.from('orders').select('id,total_clp,status,price_snapshot,payment_instructions,updated_at').eq('id', draftOrderId).eq('user_id', userData.user.id).eq('request_type', 'purchase').eq('source', 'online').in('status', ['draft', 'submitted']).maybeSingle()
    if (existingError || !existing) return json({ error: 'El borrador de compra ya no está disponible.' }, 409)
    if (existing.status === 'submitted' && existing.payment_instructions?.transfer) {
      if (paymentMethod === 'mercado_pago') return json({ error: 'Este pedido ya tiene datos de transferencia. Revísalos en Mis pedidos.' }, 409)
      const { data: prior, error: priorError } = await admin.from('payments').select('status').eq('order_id', existing.id).eq('provider', 'transferencia_bancaria').maybeSingle()
      if (priorError || prior?.status !== 'pending') return json({ error: 'No pudimos recuperar la transferencia pendiente. Revisa el estado en Mis pedidos.' }, 409)
      return json({ orderId: existing.id, totalClp: existing.total_clp, paymentMethod: 'transfer', paymentInstructions: existing.payment_instructions })
    }
    if (existing.status === 'submitted') {
      const { data: prior, error: priorError } = await admin.from('payments').select('status,amount_clp,provider_preference_id').eq('order_id', existing.id).eq('provider', 'mercado_pago').maybeSingle()
      if (priorError) return json({ error: 'No pudimos comprobar el estado del pago. Intenta nuevamente.' }, 503)
      if (prior?.status === 'approved') return json({ error: 'Este pedido ya tiene un pago aprobado.' }, 409)
      if (prior?.status === 'pending') {
        if (paymentMethod === 'transfer') return json({ error: 'Este pedido ya tiene un pago pendiente en Mercado Pago. Contáctanos para cambiar el medio de pago.' }, 409)
        if (paymentMethod === 'draft') return json({ orderId: existing.id, totalClp: existing.total_clp, paymentMethod })
        if (prior.provider_preference_id === existing.price_snapshot?.mp_preference_id && existing.price_snapshot?.mp_checkout_url) return json({ orderId: existing.id, totalClp: existing.total_clp, preferenceId: prior.provider_preference_id, initPoint: existing.price_snapshot.mp_checkout_url }, 200)
        return json({ error: 'No pudimos recuperar el enlace de Mercado Pago. Revisa el estado en Mis pedidos.' }, 409)
      }
      if (!prior) return json({ error: 'El medio de pago se está preparando. Intenta nuevamente en unos segundos.' }, 409)
      if (!['rejected', 'cancelled'].includes(prior.status)) return json({ error: 'Revisa el estado de este pago en Mis pedidos antes de continuar.' }, 409)
    }
    draftUpdatedAt = existing.updated_at
  }
  const transfer = paymentMethod === 'transfer' ? await loadTransferAccount(admin) : null
  if (paymentMethod === 'transfer' && !transfer) return json({ error: 'La transferencia bancaria no está disponible. Elige Mercado Pago o inténtalo más tarde.' }, 503)
  const paymentInstructions = transfer ? { transfer, transfer_due_at: bankTransferDeadline(now, null) } : null
  if (draftOrderId) {
    const { data: updated, error: updateError } = await admin.from('orders').update({ status: paymentMethod === 'draft' ? 'draft' : 'submitted', coupon_code: coupon?.code || null, subtotal_clp: subtotal, shipping_clp: shipping, discount_clp: discount, total_clp: total, price_snapshot: priceSnapshot, shipping_address: address, payment_instructions: paymentInstructions, request_details: null, request_references: [], ...petDetails, submitted_at: paymentMethod === 'draft' ? null : now, updated_at: now }).eq('id', draftOrderId).eq('updated_at', draftUpdatedAt).select('id,total_clp').single()
    if (updateError || !updated) return json({ error: 'No pudimos actualizar el pedido.' }, 503)
    order = updated
  } else {
    const { data: created, error: orderError } = await admin.from('orders').insert({ user_id: userData.user.id, status: paymentMethod === 'draft' ? 'draft' : 'submitted', source: 'online', coupon_code: coupon?.code || null, subtotal_clp: subtotal, shipping_clp: shipping, discount_clp: discount, total_clp: total, price_snapshot: priceSnapshot, shipping_address: address, payment_instructions: paymentInstructions, ...petDetails, submitted_at: paymentMethod === 'draft' ? null : now }).select('id,total_clp').single()
    if (orderError || !created) return json({ error: 'No pudimos crear el pedido.' }, 503)
    order = created
  }
  try {
    if (draftOrderId) {
      const { error: removeError } = await admin.from('order_items').delete().eq('order_id', order.id)
      if (removeError) throw removeError
    }
    const { error: itemError } = await admin.from('order_items').insert(prepared.map(item => ({ ...item, order_id: order.id }))); if (itemError) throw itemError
    if (paymentMethod === 'draft') return json({ orderId: order.id, totalClp: total, paymentMethod }, 201)
    if (paymentInstructions) {
      const { error: paymentError } = await admin.from('payments').insert({ order_id: order.id, provider: 'transferencia_bancaria', provider_reference: `DROSKA-TRANSFER-${order.id}`, kind: 'full', status: 'pending', amount_clp: total }); if (paymentError) throw paymentError
      await admin.from('order_status_history').insert({ order_id: order.id, status: 'submitted', note: 'Pedido creado; esperando confirmación de transferencia bancaria.' })
      try { await sendAdminOrderNotice(String(order.id), 'Pedido por transferencia', address.customer.email, orderEmailDetails) } catch (error) { console.error('Admin notice failed', error) }
      let email: { sent: boolean; reason?: string; id?: string } = { sent: false, reason: 'email_not_configured' }
      try {
        email = await sendOrderEmail(address.customer.email, address.customer.first_name, String(order.id), 'submitted', fulfillment === 'pickup', { ...orderEmailDetails, payment_instructions: paymentInstructions })
        if (email.sent) await admin.from('orders').update({ payment_email_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', order.id)
      } catch (emailError) { console.error('No pudimos enviar los datos de transferencia', emailError); email = { sent: false, reason: 'provider_error' } }
      return json({ orderId: order.id, totalClp: total, paymentMethod, paymentInstructions, email }, 201)
    }
    const externalReference = `DROSKA-${order.id}`
    const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', { method: 'POST', headers: { Authorization: `Bearer ${mpToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ id: externalReference, title: `Pedido Droska #${order.id}`, description: `${quantity} producto${quantity === 1 ? '' : 's'} personalizados`, currency_id: 'CLP', quantity: 1, unit_price: total }], payer: { name: address.customer.first_name, surname: address.customer.last_name, email: address.customer.email }, external_reference: externalReference, notification_url: `${url}/functions/v1/mercado-pago-webhook`, back_urls: { success: `${siteUrl}/?mp_status=success&order_id=${order.id}`, failure: `${siteUrl}/?mp_status=failure&order_id=${order.id}`, pending: `${siteUrl}/?mp_status=pending&order_id=${order.id}` }, auto_return: 'approved' }) })
    const preference = await mpResponse.json(); if (!mpResponse.ok || !preference.id || !preference.init_point) throw new Error(preference.message || 'Mercado Pago rechazó la preferencia')
    const payment = { order_id: order.id, provider: 'mercado_pago', provider_reference: externalReference, provider_preference_id: preference.id, kind: 'full', status: 'pending', amount_clp: total, provider_payment_id: null, confirmed_at: null }
    const { data: priorPayment } = await admin.from('payments').select('id,status').eq('provider_reference', externalReference).maybeSingle()
    if (priorPayment?.status === 'approved') throw new Error('El pedido ya tiene un pago aprobado')
    const paymentResult = priorPayment ? await admin.from('payments').update(payment).eq('id', priorPayment.id).neq('status', 'approved') : await admin.from('payments').insert(payment)
    if (paymentResult.error) throw paymentResult.error
    const { error: snapshotError } = await admin.from('orders').update({ price_snapshot: { ...priceSnapshot, mp_preference_id: preference.id, mp_checkout_url: preference.init_point }, updated_at: new Date().toISOString() }).eq('id', order.id)
    if (snapshotError) throw snapshotError
    await admin.from('order_status_history').insert({ order_id: order.id, status: 'submitted', note: 'Pedido creado; esperando confirmación de Mercado Pago.' })
    try { await sendAdminOrderNotice(String(order.id), 'Nuevo pedido en Mercado Pago', address.customer.email, orderEmailDetails) } catch (error) { console.error('Admin notice failed', error) }
    return json({ orderId: order.id, totalClp: total, preferenceId: preference.id, initPoint: preference.init_point }, 201)
  } catch (error) {
    const failedAt = new Date().toISOString()
    if (order?.id) {
      await admin.from('orders').update({ status: 'draft', price_snapshot: { ...priceSnapshot, checkout_error: 'payment_initialization_failed', checkout_error_at: failedAt }, updated_at: failedAt }).eq('id', order.id)
      await admin.from('order_status_history').insert({ order_id: order.id, status: 'draft', note: 'No se pudo iniciar el pago. Conservamos contacto, selección y archivos para reintento o seguimiento de Administración.' })
      try { await sendAdminOrderNotice(String(order.id), 'Intento de pago no completado', address.customer.email, orderEmailDetails) } catch (noticeError) { console.error('Admin notice failed', noticeError) }
    }
    console.error(error)
    return json({ error: 'No pudimos preparar el pago. Tu pedido quedó guardado para reintentar.', orderId: order?.id || null }, 503)
  }
})
