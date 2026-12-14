import {communes, provinces} from '@clregions/data/array'
import {giftAmountConfig, quoteGiftCards} from '../supabase/functions/_shared/gift-card.js'
import {giftMoney} from '../supabase/functions/_shared/gift-email.js'

const referenceRows = [['basic',16990], ['woman',16990], ['over',21990], ['kid',12990,'S'], ['kid',14990], ['tote',10990]].map(([code, price_clp, size = 'M']) => ({
  active:true, price_clp, size, color_hex:'#ffffff', product_models:{code, active:true},
}))

async function readPublishedAmounts(supabase) {
  const {data, error} = await supabase.from('product_variants')
    .select('id,sku,size,color_name,color_hex,price_clp,personalization_base_price_clp,active,product_models!inner(code,active)')
    .eq('active', true).eq('product_models.active', true).abortSignal(AbortSignal.timeout(3500))
  return error ? null : giftAmountConfig(data || [])
}

export async function createGiftCardPreview({supabase, amounts, form, receipt, pay, alert, onApprove}) {
  const published = amounts?.minimum ? amounts : await readPublishedAmounts(supabase).catch(() => null)
  const options = published?.minimum ? published : giftAmountConfig(referenceRows)
  const notice = document.querySelector('#gift-preview-notice')
  notice.textContent = `Modo de prueba local. Los pagos y correos son simulados.${published?.minimum ? '' : ' Mostramos precios de referencia.'}`
  notice.hidden = false
  pay.textContent = 'Ir al pago de prueba'
  document.querySelector('#gift-email-help').textContent = 'Usa un correo de ejemplo para el comprobante de prueba.'
  document.querySelector('#gift-payment-help').textContent = 'Los códigos de prueba aparecen al simular la aprobación.'

  function openPayment(cards, expectedTotal) {
    const quote = quoteGiftCards(cards, [], communes, provinces, options)
    if (!quote || quote.total !== expectedTotal) throw new Error('Revisa los montos y los correos de tus gift cards.')
    const heading = document.createElement('h3')
    heading.id = 'gift-receipt-title'
    heading.tabIndex = -1
    heading.textContent = 'Pago de prueba'
    const summary = document.createElement('p')
    summary.textContent = `Total ${giftMoney(quote.total)}`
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

  return {amounts: options, openPayment}
}
