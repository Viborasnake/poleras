import { communes, provinces } from 'npm:@clregions/data@1.0.0/array'
import { deliveryAddress } from '../_shared/delivery-address.js'
import { GIFT_CODE, giftCheckoutProblem, priceGiftRedemption } from '../_shared/gift-card.js'
import { giftCodeDetails } from '../_shared/gift-payment.ts'
import { createClient } from 'npm:@supabase/supabase-js@2.98.0'

const corsHeaders = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type'}
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json'}})

Deno.serve(async request=>{
  if(request.method==='OPTIONS')return new Response('ok',{headers:corsHeaders})
  if(request.method!=='POST')return json({error:'Método no permitido.'},405)
  const url=Deno.env.get('SUPABASE_URL'),secret=Deno.env.get('SUPABASE_SECRET_KEY')||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if(!url||!secret)return json({error:'La función no está configurada.'},500)
  const body=await request.json().catch(()=>({})),code=String(body.code||'').trim().toUpperCase(),subtotal=Math.max(0,Number(body.subtotal||0))
  if(!code||!subtotal)return json({error:'Ingresa un cupón válido.'},400)
  const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}})
  if (GIFT_CODE.test(code)) {
    try {
      const gift = await giftCodeDetails(admin, code)
      if (!gift?.approved) return json({error:'La gift card no está disponible o ya fue canjeada.'},409)
      if (gift.coupon.used_count > 0) {
        const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
        const {data: account} = token ? await admin.auth.getUser(token) : {data: null}
        const {data: reservation, error} = await admin.from('coupon_redemptions')
          .select('orders!inner(user_id,status,total_clp,payments(provider,status))').eq('coupon_id', gift.coupon.id)
          .eq('orders.user_id', account?.user?.id || '00000000-0000-0000-0000-000000000000').maybeSingle()
        if (error) throw error
        const order = Array.isArray(reservation?.orders) ? reservation.orders[0] : reservation?.orders
        if (!order || order.total_clp <= 0 || !['draft', 'submitted'].includes(order.status) ||
            !order.payments?.some(payment => payment.provider === 'mercado_pago' && ['pending', 'rejected', 'cancelled'].includes(payment.status))) {
          return json({error:'La gift card no está disponible o ya fue canjeada.'},409)
        }
      }
      const fulfillment = body.fulfillment === 'pickup' ? 'pickup' : 'delivery'
      const address = fulfillment === 'delivery' ? deliveryAddress(body.shippingAddress, communes, provinces) : null
      if (fulfillment === 'delivery' && !address) return json({error:'Completa una dirección de despacho válida.'},409)
      const problem = giftCheckoutProblem(gift.line, {...body, shippingAddress: address, subtotal})
      if (problem) return json({error:problem},409)
      const items: {quantity: number}[] = Array.isArray(body.items) ? body.items : []
      const quantity = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
      const pricing = priceGiftRedemption(gift.line, subtotal, fulfillment, address?.region, quantity)
      return json({code, gift: true, discountClp: pricing.discount, shippingClp: pricing.shipping,
        shippingDiscountClp: Math.min(pricing.shipping, gift.line.shipping), balanceClp: pricing.total,
        deliveryIncluded: gift.line.kind !== 'amount', label: 'Gift card aplicada'})
    } catch {
      return json({error:'No pudimos revisar la gift card. Intenta nuevamente.'},503)
    }
  }
  const {data:coupon,error}=await admin.from('coupons').select('*').eq('code',code).eq('active',true).maybeSingle()
  if(error||!coupon)return json({error:'El cupón no existe o no está activo.'},404)
  const now=Date.now()
  if(coupon.starts_at&&new Date(coupon.starts_at).getTime()>now)return json({error:'Este cupón todavía no comienza.'},409)
  if(coupon.ends_at&&new Date(coupon.ends_at).getTime()<now)return json({error:'Este cupón ya venció.'},409)
  if(coupon.max_uses!==null&&coupon.used_count>=coupon.max_uses)return json({error:'Este cupón alcanzó su límite de usos.'},409)
  if(subtotal<coupon.min_subtotal_clp)return json({error:`Este cupón requiere una compra mínima de $${coupon.min_subtotal_clp.toLocaleString('es-CL')}.`},409)
  let discount=coupon.kind==='percent'?Math.floor(subtotal*coupon.value/100):coupon.value
  if(coupon.max_discount_clp!==null)discount=Math.min(discount,coupon.max_discount_clp)
  discount=Math.min(subtotal,discount)
  return json({code:coupon.code,discountClp:discount,label:coupon.kind==='percent'?`${coupon.value}% de descuento`:`$${coupon.value.toLocaleString('es-CL')} de descuento`})
})
