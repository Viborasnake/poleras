import { createClient } from 'npm:@supabase/supabase-js@2.98.0'
import { communes, provinces } from 'npm:@clregions/data@1.0.0/array'
import { GIFT_CODE, giftAmountConfig, giftProducts, quoteGiftCards, validGiftEmail } from '../_shared/gift-card.js'
import { deliverGiftEmails, giftCodeDetails, giftEmailsAvailable, mayCheckGiftPayment, recordGiftPayment, releasedGiftCards } from '../_shared/gift-payment.ts'

import { giftAdminLedger } from '../_shared/gift-admin-ledger.ts'

const headers = {
  'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json', 'Cache-Control': 'no-store',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers })
const tokenFormat = /^[0-9a-f]{64}$/
const uuidFormat = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
const hash = async (token: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), byte => byte.toString(16).padStart(2, '0')).join('')
const edge = (globalThis as typeof globalThis & {EdgeRuntime?: {waitUntil: (promise: Promise<unknown>) => void}}).EdgeRuntime

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (!['GET', 'POST'].includes(request.method)) return json({ error: 'Método no permitido.' }, 405)
  const url = Deno.env.get('SUPABASE_URL')
  const secret = Deno.env.get('SUPABASE_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !secret) return json({ error: 'Las gift cards no están disponibles por ahora.' }, 503)
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const mpToken = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN')
  const site = (Deno.env.get('SITE_URL') || Deno.env.get('VITE_SITE_URL') || '').replace(/\/$/, '')
  const checkoutAvailable = Boolean(mpToken && /^https:\/\//.test(site) && giftEmailsAvailable())
  const quoteCatalog = async () => {
    const [variants, settings] = await Promise.all([
      admin.from('product_variants').select('id,sku,size,color_name,color_hex,price_clp,personalization_base_price_clp,active,product_models!inner(code,active)').eq('active', true).eq('product_models.active', true),
      admin.from('storefront_settings').select('front_large_clp').eq('id', true).single(),
    ])
    if (variants.error || settings.error) throw variants.error || settings.error
    return { products: giftProducts(variants.data || [], settings.data), amounts: giftAmountConfig(variants.data || []) }
  }

  try {
    if (request.method === 'GET') return json({ ...await quoteCatalog(), checkoutAvailable })
    const body = await request.json().catch(() => null)
    if (body?.action === 'admin-ledger') {
      const result = await giftAdminLedger(request, admin, url, body)
      return json(result.body, result.status)
    }
    if (body?.action === 'account') {
      const token = /^Bearer (\S+)$/i.exec(request.headers.get('Authorization') || '')?.[1]
      if (!token) return json({ error: 'Inicia sesión para ver tus gift cards.' }, 401)
      const { data: { user }, error: authError } = await admin.auth.getUser(token)
      const email = user?.email?.trim().toLowerCase()
      if (authError || !email || !user?.email_confirmed_at || user.is_anonymous) {
        return json({ error: 'Confirma el correo de tu cuenta para ver tus gift cards.' }, 401)
      }
      const offset = body.offset ?? 0
      if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1_000_000) return json({ error: 'Página inválida.' }, 400)
      const pageSize = 12
      const emailPattern = `^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`
      const { data: purchases, error } = await admin.from('gift_purchases')
        .select('id,buyer_email,lines,gift_purchase_coupons(position,coupons(code,active,used_count))')
        .filter('buyer_email', 'imatch', emailPattern)
        .eq('status', 'approved')
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .range(offset, offset + pageSize)
      if (error) throw error
      // The receipt belongs to the verified buyer email, even for purchases made as a guest.
      const cards = (purchases || []).slice(0, pageSize)
        .filter(purchase => purchase.buyer_email.trim().toLowerCase() === email)
        .flatMap(purchase => [...purchase.gift_purchase_coupons].sort((a, b) => a.position - b.position).flatMap(link => {
          const line = purchase.lines[link.position - 1]
          const coupon = Array.isArray(link.coupons) ? link.coupons[0] : link.coupons
          if (!line || !coupon) return []
          const status = coupon.used_count > 0 ? 'used' : coupon.active ? 'available' : 'unavailable'
          return [{ name: line.name, value: line.value, shippingCredit: line.shipping,
            status, code: status === 'available' ? coupon.code : null }]
        }))
      return json({ cards, nextOffset: (purchases || []).length > pageSize ? offset + pageSize : null })
    }
    if (body?.action === 'lookup') {
      const code = String(body.code || '').trim().toUpperCase()
      if (!GIFT_CODE.test(code)) return json({ error: 'Ingresa un código de gift card válido.' }, 400)
      const gift = await giftCodeDetails(admin, code)
      if (!gift?.approved || gift.coupon.used_count > 0) return json({ error: 'La gift card no está disponible o ya fue canjeada.' }, 404)
      return json({ code, value: gift.line.value, shippingCredit: gift.line.shipping, deliveryIncluded: gift.line.kind !== 'amount', name: gift.line.name })
    }
    if (!tokenFormat.test(body?.token || '')) return json({ error: 'El acceso a la compra no es válido.' }, 400)
    const receiptHash = await hash(body.token)
    if (body.action === 'status') {
      if (!uuidFormat.test(body.purchaseId || '')) return json({ error: 'Compra inválida.' }, 400)
      let { data: purchase, error } = await admin.from('gift_purchases').select('*').eq('id', body.purchaseId).eq('receipt_hash', receiptHash).maybeSingle()
      if (error) throw error
      if (!purchase) return json({ error: 'No encontramos esta compra.' }, 404)
      if (mpToken && /^\d{1,20}$/.test(body.paymentId || '') && mayCheckGiftPayment(purchase)) {
        const response = await fetch(`https://api.mercadopago.com/v1/payments/${body.paymentId}`, { headers: { Authorization: `Bearer ${mpToken}` }, signal: AbortSignal.timeout(3500) }).catch(() => null)
        if (response?.ok) {
          const payment = await response.json()
          if (String(payment.id) === body.paymentId && payment.external_reference === `DROSKA-GIFT-${purchase.id}`) {
            await recordGiftPayment(admin, purchase.id, payment)
            const updated = await admin.from('gift_purchases').select('*').eq('id', purchase.id).single()
            if (updated.error) throw updated.error
            purchase = updated.data
          }
        }
      }
      if (purchase.status === 'approved') {
        const delivery = deliverGiftEmails(admin, purchase.id, site).catch(error => console.error('Reintento de correo de gift card pendiente', error))
        if (edge) edge.waitUntil(delivery)
        else await delivery
      }
      return json({
        status: purchase.status, total: purchase.total_clp, cards: await releasedGiftCards(admin, purchase),
        buyerEmailSent: Boolean(purchase.buyer_email_sent_at),
        checkoutUrl: mayCheckGiftPayment(purchase) ? purchase.checkout_url : null,
      })
    }

    if (body.action !== 'checkout') return json({ error: 'Acción no permitida.' }, 400)
    if (!checkoutAvailable) return json({ error: 'El pago de gift cards no está disponible por ahora.' }, 503)
    const email = String(body.email || '').trim()
    if (!validGiftEmail(email)) return json({ error: 'Ingresa un correo válido para recibir tu comprobante.' }, 400)
    const catalog = await quoteCatalog()
    const pricing = quoteGiftCards(body.items, catalog.products, communes, provinces, catalog.amounts)
    if (!pricing || body.expectedTotal !== pricing.total) return json({ error: 'Revisa los montos vigentes y los datos de tus gift cards antes de continuar al pago.', ...catalog }, 409)
    const { error: upsertError } = await admin.from('gift_purchases').upsert({
      receipt_hash: receiptHash, buyer_email: email, lines: pricing.lines, total_clp: pricing.total,
    }, { onConflict: 'receipt_hash', ignoreDuplicates: true })
    if (upsertError) throw upsertError
    const { data: purchase, error: purchaseError } = await admin.from('gift_purchases').select('*').eq('receipt_hash', receiptHash).single()
    if (purchaseError) throw purchaseError
    if (purchase.buyer_email !== email || purchase.total_clp !== pricing.total || purchase.lines.some((line: typeof pricing.lines[number], index: number) => {
      const requested = pricing.lines[index]
      if (!requested) return true
      return line.kind !== requested.kind || line.model !== requested.model || line.value !== requested.value || line.shipping !== requested.shipping ||
        line.method !== requested.method || line.email !== requested.email ||
        Object.entries(requested.destination || {}).some(([key, value]) => value !== line.destination?.[key])
    }) || purchase.lines.length !== pricing.lines.length) return json({ error: 'La compra guardada tiene otra configuración. Inicia un intento nuevo.' }, 409)
    if (purchase.checkout_url) return json({ purchaseId: purchase.id, checkoutUrl: purchase.checkout_url })

    const startedAt = new Date().toISOString()
    const previous = new Date(Date.now() - 60_000).toISOString()
    const claim = await admin.from('gift_purchases').update({ preference_started_at: startedAt }).eq('id', purchase.id)
      .is('checkout_url', null).or(`preference_started_at.is.null,preference_started_at.lt.${previous}`).select('id').maybeSingle()
    if (claim.error) throw claim.error
    if (!claim.data) return json({ error: 'El enlace se está preparando. Vuelve a intentar en unos segundos.' }, 409)
    try {
      const reference = `DROSKA-GIFT-${purchase.id}`
      const back = `${site}/gift-card.html?compra=${purchase.id}`
      const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: { Authorization: `Bearer ${mpToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [
            ...pricing.lines.map((line, index) => ({ id: `gift-${index + 1}`, title: line.kind === 'amount' ? line.name : `Gift card Droska · ${line.name}`, currency_id: 'CLP', quantity: 1, unit_price: line.value })),
            ...(pricing.shipping ? [{ id: 'despacho', title: 'Despacho de gift cards', currency_id: 'CLP', quantity: 1, unit_price: pricing.shipping }] : []),
          ],
          payer: { email }, external_reference: reference,
          notification_url: `${url}/functions/v1/mercado-pago-webhook`,
          back_urls: { success: back, pending: back, failure: `${back}&pago=fallido` }, auto_return: 'approved',
        }),
        signal: AbortSignal.timeout(8000),
      })
      const preference = await response.json()
      const checkout = new URL(preference.init_point)
      if (!response.ok || !preference.id || checkout.protocol !== 'https:' || !/^([a-z0-9-]+\.)*mercadopago\.cl$/i.test(checkout.hostname)) throw new Error('Preferencia inválida de Mercado Pago.')
      const saved = await admin.from('gift_purchases').update({ checkout_url: checkout.href, preference_id: preference.id }).eq('id', purchase.id)
      if (saved.error) throw saved.error
      return json({ purchaseId: purchase.id, checkoutUrl: checkout.href }, 201)
    } catch (error) {
      await admin.from('gift_purchases').update({ preference_started_at: null }).eq('id', purchase.id).eq('preference_started_at', startedAt)
      throw error
    }
  } catch (error) {
    console.error('Error en gift cards', error instanceof Error ? error.message : 'Error de base de datos o proveedor')
    return json({ error: 'No pudimos completar la solicitud. Intenta nuevamente.' }, 503)
  }
})
