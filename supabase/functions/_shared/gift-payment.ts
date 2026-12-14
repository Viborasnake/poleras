import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.98.0'
import { giftBuyerEmail, giftRecipientEmail } from './gift-email.js'
import { mercadoPaymentStatus } from './mercado-payment-status.js'

export const giftReference = /^DROSKA-GIFT-([0-9a-f-]{36})$/
const paymentStates = ['approved', 'refunded', 'partially_refunded', 'charged_back', 'in_mediation']

export async function recordGiftPayment(admin: SupabaseClient, id: string, payment: any) {
  const total = Number(payment.transaction_amount)
  const updated = Date.parse(payment.date_last_updated || payment.date_approved || payment.date_created || '')
  if (payment.currency_id !== 'CLP' || !Number.isSafeInteger(total) || !Number.isFinite(updated)) return false
  const { data, error } = await admin.rpc('record_gift_payment', {
    p_purchase_id: id, p_payment_id: String(payment.id), p_total: total,
    p_status: mercadoPaymentStatus(payment), p_updated_at: new Date(updated).toISOString(),
  })
  if (error) throw error
  return Boolean(data)
}

export async function giftCodeDetails(admin: SupabaseClient, code: string) {
  const { data: coupon, error: couponError } = await admin.from('coupons').select('id,value,active,used_count').eq('code', code).maybeSingle()
  if (couponError) throw couponError
  if (!coupon) return null
  const { data: link, error: linkError } = await admin.from('gift_purchase_coupons').select('purchase_id,position').eq('coupon_id', coupon.id).maybeSingle()
  if (linkError) throw linkError
  if (!link) return null
  const { data: purchase, error } = await admin.from('gift_purchases').select('lines,status').eq('id', link.purchase_id).single()
  if (error) throw error
  const line = purchase.lines[link.position - 1]
  return { coupon, line: { ...line, value: Math.min(line.value, coupon.value) }, approved: purchase.status === 'approved' && coupon.active }
}

export async function releasedGiftCards(admin: SupabaseClient, purchase: any) {
  if (purchase.status !== 'approved') return []
  const { data, error } = await admin.from('gift_purchase_coupons').select('position,email_sent_at,coupons(code,used_count)').eq('purchase_id', purchase.id).order('position')
  if (error) throw error
  return (data || []).map(({ position, email_sent_at, coupons }) => {
    const coupon = Array.isArray(coupons) ? coupons[0] : coupons
    return { ...purchase.lines[position - 1], position, code: coupon?.code, used: Boolean(coupon?.used_count), emailSent: Boolean(email_sent_at) }
  })
}

export const giftEmailsAvailable = () => Boolean(Deno.env.get('RESEND_API_KEY') && Deno.env.get('RESEND_FROM_EMAIL'))

async function sendGiftMessage(to: string, email: {subject: string, text: string, html: string}, key: string) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    },
    body: JSON.stringify({ from: Deno.env.get('RESEND_FROM_EMAIL'), to: [to], ...email }),
    signal: AbortSignal.timeout(4000),
  })
  if (!response.ok) throw new Error(`Resend respondió ${response.status} para una gift card.`)
}

export async function deliverGiftEmails(admin: SupabaseClient, purchaseId: string, site: string) {
  const { data: purchase, error } = await admin.from('gift_purchases').select('*').eq('id', purchaseId).single()
  if (error) throw error
  if (purchase.status !== 'approved') return
  if (!giftEmailsAvailable()) throw new Error('El correo transaccional no está configurado.')
  const cards = await releasedGiftCards(admin, purchase)
  if (cards.length !== purchase.lines.length) throw new Error('La emisión de gift cards todavía está pendiente.')
  let failed = false
  for (const card of cards.filter(card => card.method === 'auto' && !card.emailSent)) {
    try {
      await sendGiftMessage(card.email, giftRecipientEmail(card, site), `droska-gift/${purchaseId}/${card.position}`)
      const { error } = await admin.from('gift_purchase_coupons').update({ email_sent_at: new Date().toISOString() }).eq('purchase_id', purchaseId).eq('position', card.position)
      if (error) throw error
      card.emailSent = true
    } catch (error) {
      console.error('Envío de gift card pendiente', error)
      failed = true
    }
  }
  // El cuerpo del comprobante es estable aunque Resend deba reintentar su entrega.
  if (!purchase.buyer_email_sent_at) {
    const email = giftBuyerEmail(purchase, cards)
    await sendGiftMessage(purchase.buyer_email, email, `droska-gift/${purchaseId}/buyer`)
    const { error } = await admin.from('gift_purchases').update({ buyer_email_sent_at: new Date().toISOString() }).eq('id', purchaseId)
    if (error) throw error
  }
  if (failed) throw new Error('Hay correos de gift card pendientes.')
}

export function mayCheckGiftPayment(purchase: any) {
  return !paymentStates.includes(purchase.status)
}
