import { createClient } from 'npm:@supabase/supabase-js@2.98.0'
import { communes, provinces } from 'npm:@clregions/data@1.0.0/array'
import { giftProducts, quoteGiftCards, validGiftEmail } from '../_shared/gift-card.js'
import { deliverGiftEmails, giftEmailsAvailable, mayCheckGiftPayment, recordGiftPayment, releasedGiftCards } from '../_shared/gift-payment.ts'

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
  const quoteProducts = async () => {
    const [variants, settings] = await Promise.all([
      admin.from('product_variants').select('id,sku,size,color_name,color_hex,price_clp,personalization_base_price_clp,active,product_models!inner(code,active)').eq('active', true).eq('product_models.active', true),
      admin.from('storefront_settings').select('front_large_clp').eq('id', true).single(),
    ])
    if (variants.error || settings.error) throw variants.error || settings.error
    return giftProducts(variants.data || [], settings.data)
  }

  try {
    if (request.method === 'GET') return json({ products: await quoteProducts(), checkoutAvailable })
    const body = await request.json().catch(() => null)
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
    const products = await quoteProducts()
    const pricing = quoteGiftCards(body.items, products, communes, provinces)
    if (!pricing) return json({ error: 'Revisa los productos, las direcciones y los correos de tus gift cards.' }, 400)
    if (body.expectedTotal !== pricing.total) return json({ error: 'Los precios cambiaron. Revisa el nuevo total antes de continuar.', products }, 409)
    const { error: upsertError } = await admin.from('gift_purchases').upsert({
      receipt_hash: receiptHash, buyer_email: email, lines: pricing.lines, total_clp: pricing.total,
    }, { onConflict: 'receipt_hash', ignoreDuplicates: true })
    if (upsertError) throw upsertError
    const { data: purchase, error: purchaseError } = await admin.from('gift_purchases').select('*').eq('receipt_hash', receiptHash).single()
    if (purchaseError) throw purchaseError
    if (purchase.buyer_email !== email || purchase.total_clp !== pricing.total || purchase.lines.some((line: typeof pricing.lines[number], index: number) => {
      const requested = pricing.lines[index]
      if (!requested) return true
      return line.model !== requested.model || line.value !== requested.value || line.shipping !== requested.shipping ||
        line.method !== requested.method || line.email !== requested.email ||
        Object.entries(requested.destination).some(([key, value]) => value !== line.destination[key as keyof typeof line.destination])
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
            ...pricing.lines.map((line, index) => ({ id: `gift-${index + 1}`, title: `Gift card Droska · ${line.name}`, currency_id: 'CLP', quantity: 1, unit_price: line.value })),
            { id: 'despacho', title: 'Despacho de gift cards', currency_id: 'CLP', quantity: 1, unit_price: pricing.shipping },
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
