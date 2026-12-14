import {communes, provinces} from '@clregions/data/array'
import {GIFT_MODELS, giftProducts, quoteGiftCards} from '../supabase/functions/_shared/gift-card.js'
import {giftMoney} from '../supabase/functions/_shared/gift-email.js'

const referencePrices = {basic: 16990, woman: 16990, over: 21990, kid: 14990, tote: 12990}
const referenceProducts = Object.entries(referencePrices).map(([model, value]) => ({model, name: GIFT_MODELS[model], value}))

async function readPublishedProducts(supabase) {
  const signal = AbortSignal.timeout(3500)
  const [variants, settings] = await Promise.all([
    supabase.from('product_variants')
      .select('id,sku,size,color_name,color_hex,price_clp,personalization_base_price_clp,active,product_models!inner(code,active)')
      .eq('active', true).eq('product_models.active', true).abortSignal(signal),
    supabase.from('storefront_settings').select('front_large_clp').eq('id', true).single().abortSignal(signal),
  ])
  return variants.error || settings.error ? [] : giftProducts(variants.data || [], settings.data)
}

export async function createGiftCardPreview({supabase, products, form, receipt, pay, alert, onApprove}) {
  const published = products?.length ? products : await readPublishedProducts(supabase).catch(() => [])
  const options = published.length ? published : referenceProducts
  const notice = document.querySelector('#gift-preview-notice')
  notice.textContent = `Modo de prueba local. Los pagos y correos son simulados.${published.length ? '' : ' Mostramos precios de referencia.'}`
  notice.hidden = false
  pay.textContent = 'Ir al pago de prueba'
  document.querySelector('#gift-email-help').textContent = 'Usa un correo de ejemplo para el comprobante de prueba.'
  document.querySelector('#gift-payment-help').textContent = 'Los códigos de prueba aparecen al simular la aprobación.'

  function openPayment(cards, expectedTotal) {
    const quote = quoteGiftCards(cards, options, communes, provinces)
    if (!quote || quote.total !== expectedTotal) throw new Error('Revisa los productos, las direcciones y los correos de tus gift cards.')
    const heading = document.createElement('h3')
    heading.id = 'gift-receipt-title'
    heading.tabIndex = -1
    heading.textContent = 'Pago de prueba'
    const summary = document.createElement('p')
    summary.textContent = `Total ${giftMoney(quote.total)} · Despacho incluido`
    const actions = document.createElement('div')
    actions.className = 'gift-receipt-actions'
    const approve = document.createElement('button')
    const reject = document.createElement('button')
    approve.type = reject.type = 'button'
    approve.className = 'ds-cta ds-cta--md'
    reject.className = 'ds-cta-ghost ds-cta--md'
    approve.textContent = 'Simular pago aprobado'
    reject.textContent = 'Simular pago rechazado'
    approve.onclick = () => {
      const released = quote.lines.map((line, index) => ({
        ...line,
        position: index + 1,
        code: `PRUEBA-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      }))
      onApprove({status: 'approved', total: quote.total, cards: released})
    }
    reject.onclick = () => {
      receipt.hidden = true
      form.hidden = false
      alert.textContent = 'Pago de prueba rechazado. Puedes reintentar con la misma configuración.'
      alert.hidden = false
      pay.focus()
    }
    actions.append(approve, reject)
    receipt.replaceChildren(heading, summary, actions)
    form.hidden = true
    receipt.hidden = false
    heading.focus()
  }

  return {products: options, openPayment}
}
