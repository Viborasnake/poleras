import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.98.0'
import { GIFT_CODE, validGiftEmail } from './gift-card.js'

const paymentStates = ['pending', 'approved', 'rejected', 'cancelled', 'refunded', 'partially_refunded', 'charged_back', 'in_mediation']

export async function giftAdminLedger(
  request: Request, admin: SupabaseClient, url: string,
  input: { offset?: number; paymentState?: string; search?: string },
) {
  const authorization = request.headers.get('Authorization') || ''
  const token = /^Bearer (\S+)$/i.exec(authorization)?.[1]
  if (!token) return { status: 401, body: { error: 'Inicia sesión para consultar las ventas de gift cards.' } }
  const publishable = Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY')
  if (!publishable) throw new Error('Falta la clave pública para validar la sesión administrativa.')
  const caller = createClient(url, publishable, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const [{ data: { user }, error: userError }, { data: isAdmin, error: adminError }] = await Promise.all([
    admin.auth.getUser(token), caller.rpc('is_admin'),
  ])
  if (userError || !user || user.is_anonymous) return { status: 401, body: { error: 'La sesión no es válida.' } }
  if (adminError || !isAdmin) return { status: 403, body: { error: 'No tienes permisos de administración.' } }

  const offset = input.offset ?? 0
  const paymentState = input.paymentState ?? ''
  const search = String(input.search ?? '').trim()
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1_000_000 || paymentState && !paymentStates.includes(paymentState) || search.length > 254) {
    return { status: 400, body: { error: 'Filtros inválidos.' } }
  }

  const pageSize = 15
  let query = admin.from('gift_purchases').select(
    'id,buyer_email,status,created_at,total_clp,buyer_email_sent_at,lines,gift_purchase_coupons(position,email_sent_at,coupons(code,active,used_count,coupon_redemptions(order_id,orders(status))))',
  ).order('created_at', { ascending: false }).order('id', { ascending: false })
  if (paymentState) query = query.eq('status', paymentState)
  if (GIFT_CODE.test(search.toUpperCase())) {
    const { data: coupon, error: codeError } = await admin.from('coupons').select('gift_purchase_coupons(purchase_id)').eq('code', search.toUpperCase()).maybeSingle()
    if (codeError) throw codeError
    const link = Array.isArray(coupon?.gift_purchase_coupons) ? coupon.gift_purchase_coupons[0] : coupon?.gift_purchase_coupons
    if (!link) return { status: 200, body: { purchases: [], nextOffset: null } }
    query = query.eq('id', link.purchase_id)
  } else if (search) {
    if (!validGiftEmail(search)) return { status: 400, body: { error: 'Ingresa el correo completo del comprador o un código completo de gift card.' } }
    const pattern = '^' + search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'
    query = query.filter('buyer_email', 'imatch', pattern)
  }

  const { data, error } = await query.range(offset, offset + pageSize)
  if (error) throw error
  const purchases = (data || []).slice(0, pageSize).map(purchase => ({
    id: purchase.id, buyerEmail: purchase.buyer_email, status: purchase.status, createdAt: purchase.created_at,
    total: purchase.total_clp, buyerEmailSent: Boolean(purchase.buyer_email_sent_at),
    cards: purchase.lines.map((line: { name?: string; value: number; shipping: number; method: string }, index: number) => {
      const link = purchase.gift_purchase_coupons.find(row => row.position === index + 1)
      const coupon = Array.isArray(link?.coupons) ? link.coupons[0] : link?.coupons
      const redemption = coupon?.coupon_redemptions?.[0]
      const order = Array.isArray(redemption?.orders) ? redemption.orders[0] : redemption?.orders
      const state = !coupon ? 'unissued' : purchase.status !== 'approved' || !coupon.active ? 'unavailable' :
        order?.status === 'draft' ? 'reserved' : coupon.used_count ? 'redeemed' : 'available'
      return { name: line.name, value: line.value, shipping: line.shipping, method: line.method,
        codeSuffix: coupon?.code.slice(-6), sent: Boolean(link?.email_sent_at), state, orderId: redemption?.order_id }
    }),
  }))
  return { status: 200, body: { purchases, nextOffset: (data || []).length > pageSize ? offset + pageSize : null } }
}
