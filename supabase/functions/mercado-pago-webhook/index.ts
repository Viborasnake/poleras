import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.98.0'
import { sendAdminOrderNotice, sendOrderEmail } from '../_shared/order-email.ts'
import { deliverGiftEmails, giftReference, recordGiftPayment } from '../_shared/gift-payment.ts'
import { mercadoPaymentStatus } from '../_shared/mercado-payment-status.js'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
})

const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false
  let difference = 0
  for (let index = 0; index < a.length; index++) difference |= a.charCodeAt(index) ^ b.charCodeAt(index)
  return difference === 0
}

const emailOrderSelect = 'source,payment_email_sent_at,shipping_address,subtotal_clp,shipping_clp,discount_clp,coupon_code,total_clp,price_snapshot,order_items(name_snapshot,quantity,unit_price_clp,line_total_clp,print_sides,print_configuration)'
const emailDetailsFromOrder = (order: any) => {
  const shippingAddress = { ...(order?.shipping_address || {}), delivery_notes: order?.shipping_address?.delivery_notes || (order?.source === 'online' ? order?.shipping_address?.notes : '') }
  delete shippingAddress.notes
  return { items: order?.order_items || [], subtotal_clp: order?.subtotal_clp, shipping_clp: order?.shipping_clp, discount_clp: order?.discount_clp, coupon_code: order?.coupon_code, total_clp: order?.total_clp, shipping_address: shippingAddress, price_snapshot: order?.price_snapshot }
}

async function sendGiftOrderReceipt(admin: SupabaseClient, orderId: number, order: any) {
  if (!order?.price_snapshot?.gift_order || order.payment_email_sent_at) return
  const customer = order.shipping_address?.customer
  if (!customer?.email) return
  const email = await sendOrderEmail(customer.email, customer.first_name || '', String(orderId), 'gift_payment_approved', false, {
    ...emailDetailsFromOrder(order), giftPaymentReceipt: true,
  })
  if (!email.sent) throw new Error('Correo de regalo pendiente.')
  const { error } = await admin.from('orders').update({ payment_email_sent_at: new Date().toISOString() }).eq('id', orderId)
  if (error) throw error
}

const signatureIsValid = async (request: Request, dataId: string) => {
  const secret = Deno.env.get('MERCADOPAGO_WEBHOOK_SECRET')
  const requestId = request.headers.get('x-request-id')
  const signature = request.headers.get('x-signature') || ''
  if (!secret || !requestId) return false
  const parts = Object.fromEntries(signature.split(',').map(part => part.trim().split('=')))
  if (!parts.ts || !/^[a-f0-9]{64}$/i.test(parts.v1 || '')) return false
  const signedText = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${parts.ts};`
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const digest = [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedText)))].map(value => value.toString(16).padStart(2, '0')).join('')
  return safeEqual(digest, parts.v1.toLowerCase())
}

Deno.serve(async request => {
  if (request.method !== 'POST') return json({ error: 'Método no permitido.' }, 405)
  const url = Deno.env.get('SUPABASE_URL')
  const secret = Deno.env.get('SUPABASE_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const mpToken = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN')
  if (!url || !secret || !mpToken) return json({ error: 'Webhook no configurado.' }, 500)

  const body = await request.json().catch(() => ({})) as any
  const params = new URL(request.url).searchParams
  const dataId = String(params.get('data.id') || body?.data?.id || '')
  if (!/^\d+$/.test(dataId) || (body?.data?.id && String(body.data.id) !== dataId) || !(await signatureIsValid(request, dataId))) return json({ error: 'Firma inválida.' }, 401)
  if (body.type && body.type !== 'payment') return json({ ok: true })

  const response = await fetch(`https://api.mercadopago.com/v1/payments/${dataId}`, { headers: { Authorization: `Bearer ${mpToken}` } })
  if (!response.ok) return json({ error: 'No se pudo consultar el pago.' }, 502)
  const payment = await response.json()
  const reference = String(payment.external_reference || '')
  if (String(payment.id) !== dataId) return json({ error: 'Pago no reconocido.' }, 422)
  const createAdmin = () => createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const gift = reference.match(giftReference)
  if (gift) {
    try {
      const admin = createAdmin()
      if (!(await recordGiftPayment(admin, gift[1], payment))) return json({ error: 'Pago de gift card no reconocido.' }, 422)
      await deliverGiftEmails(admin, gift[1], (Deno.env.get('SITE_URL') || Deno.env.get('VITE_SITE_URL') || '').replace(/\/$/, ''))
      return json({ ok: true })
    } catch (error) {
      console.error('No pudimos confirmar el pago o los correos del regalo', error)
      return json({ error: 'Confirmación de regalo pendiente.' }, 503)
    }
  }
  if (!/^DROSKA-\d+$/.test(reference)) return json({ error: 'Pago no reconocido.' }, 422)
  const orderId = Number(reference.slice('DROSKA-'.length))
  if (!Number.isSafeInteger(orderId) || orderId < 1) return json({ error: 'Pedido inválido.' }, 422)

  const admin = createAdmin()
  const { data: pending, error: lookupError } = await admin.from('payments')
    .select('id,order_id,amount_clp,status,provider_payment_id,orders!inner(total_clp,status,price_snapshot)')
    .eq('provider', 'mercado_pago').eq('provider_reference', reference).eq('order_id', orderId).maybeSingle()
  if (lookupError || !pending) return json({ error: 'Pago pendiente de registro.' }, 503)
  if (pending.status === 'approved' && pending.provider_payment_id !== dataId) return json({ error: 'El pedido ya tiene un pago aprobado.' }, 409)
  const order = Array.isArray(pending.orders) ? pending.orders[0] : pending.orders
  const amount = Number(payment.transaction_amount)
  if (payment.currency_id !== 'CLP' || !Number.isSafeInteger(amount) || amount !== pending.amount_clp || amount !== order?.total_clp) return json({ error: 'Monto inválido.' }, 422)

  const status = mercadoPaymentStatus(payment)
  if (pending.status === status && pending.provider_payment_id === dataId) {
    if (status === 'approved' && (order as any)?.price_snapshot?.gift_order) {
      try {
        const { data: approvedOrder, error } = await admin.from('orders').select(emailOrderSelect).eq('id', orderId).single()
        if (error) throw error
        await sendGiftOrderReceipt(admin, orderId, approvedOrder)
      } catch (error) {
        console.error('Correo de regalo pendiente', error)
        return json({ error: 'Correo de regalo pendiente.' }, 503)
      }
    }
    return json({ ok: true })
  }
  if (pending.status === 'approved' && ['pending', 'rejected', 'cancelled'].includes(status)) return json({ ok: true })
  const confirmedAt = status === 'approved' ? new Date().toISOString() : null
  const { error: updateError } = await admin.from('payments').update({ provider_payment_id: dataId, status, confirmed_at: confirmedAt }).eq('id', pending.id)
  if (updateError) return json({ error: 'No se pudo actualizar el pago.' }, 503)
  if (status !== 'approved') {
    const labels: Record<string, string> = { rejected: 'Pago rechazado por Mercado Pago.', cancelled: 'Pago cancelado en Mercado Pago.', pending: 'Pago pendiente de confirmación de Mercado Pago.', refunded: 'Pago reembolsado completamente en Mercado Pago. No producir ni despachar.', partially_refunded: 'Pago reembolsado parcialmente en Mercado Pago. Revisar antes de continuar.', charged_back: 'Mercado Pago informó un contracargo. Detener el pedido y revisar.', in_mediation: 'Pago en mediación en Mercado Pago. Detener el pedido y revisar.' }
    const issue = ['refunded', 'partially_refunded', 'charged_back', 'in_mediation'].includes(status)
    if (issue) {
      const nextSnapshot = { ...((order as any)?.price_snapshot || {}), payment_alert: status, payment_alert_at: new Date().toISOString() }
      const orderUpdate: Record<string, unknown> = { payment_confirmed_at: null, payment_confirmed_by: null, price_snapshot: nextSnapshot, updated_at: new Date().toISOString() }
      if ((order as any)?.status === 'paid') orderUpdate.status = 'submitted'
      await admin.from('orders').update(orderUpdate).eq('id', orderId)
    }
    await admin.from('order_status_history').insert({ order_id: orderId, status: (order as any)?.status || 'submitted', note: labels[status] || 'Pago actualizado por Mercado Pago.' })
    if (issue) {
      const { data: affectedOrder } = await admin.from('orders').select(emailOrderSelect).eq('id', orderId).single()
      const customer = affectedOrder?.shipping_address?.customer || {}
      try { await sendAdminOrderNotice(String(orderId), labels[status], String(customer.email || 'cliente'), emailDetailsFromOrder(affectedOrder)) }
      catch (error) { console.error('No pudimos avisar al administrador de la reversa', error) }
    }
    return json({ ok: true })
  }

  // El proveedor acredita el cobro, pero solo Administración confirma el pedido.
  const { error: historyError } = await admin.from('order_status_history').insert({
    order_id: orderId,
    status: (order as any)?.status || 'submitted',
    note: 'Mercado Pago aprobó el cobro. Pago por revisar en Administración.',
  })
  if (historyError) console.error('No pudimos registrar la revisión del pago', historyError)
  const { data: pendingOrder } = await admin.from('orders').select(emailOrderSelect).eq('id', orderId).single()
  const customer = pendingOrder?.shipping_address?.customer || {}
  try { await sendAdminOrderNotice(String(orderId), 'Pago por revisar', String(customer.email || 'cliente'), emailDetailsFromOrder(pendingOrder)) }
  catch (error) { console.error('No pudimos avisar al administrador del pago', error) }
  try { await sendGiftOrderReceipt(admin, orderId, pendingOrder) }
  catch (error) {
    console.error('Correo de regalo pendiente', error)
    return json({ error: 'Correo de regalo pendiente.' }, 503)
  }
  return json({ ok: true })
})
