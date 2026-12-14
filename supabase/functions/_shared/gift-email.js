import {giftAddressLabel} from './delivery-address.js'

const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
export const escapeGiftHtml = value => String(value ?? '').replace(/[&<>"']/g, char => entities[char])
export const giftMoney = value => new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(value)
export const giftDeliveryLabels = {
  auto: 'Envío automático', manual: 'Lo envías tú', save: 'Guardado por ti',
}

function emailFrame(title, contents) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f9f7f2;color:#262920;font-family:Arial,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 12px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fffdfa;border:1px solid #d8d3ca;border-radius:20px">
    <tr><td style="padding:24px 28px;background:#6652c5;color:white;border-radius:19px 19px 0 0;font-weight:700;font-size:24px">droska<span style="font-size:17px"> ✳</span></td></tr>
    <tr><td style="padding:28px;line-height:1.6"><h1 style="margin:0 0 14px;font-size:30px;line-height:1.15">${escapeGiftHtml(title)}</h1>${contents}</td></tr>
    </table></td></tr></table></body></html>`
}

export function giftRecipientEmail(line, site) {
  const subject = '¡Te regalaron una gift card Droska!'
  const url = `${site.replace(/\/$/, '')}/#regalo=${encodeURIComponent(line.code)}`
  const {name, code, destination} = line
  const address = giftAddressLabel(destination)
  const directions = 'Elige el diseño, talla y color disponibles. Añade una unidad al carro, usa la dirección de esta gift card y aplica el código al pagar.'
  return {
    subject,
    text: `¡Hola, ${destination.recipientName}! Te regalaron una ${name} con despacho incluido.\n\nTu código: ${code}\nDirección: ${address}\n\n${directions}\n${url}`,
    html: emailFrame('Un regalo hecho a tu pinta.', `<p>¡Hola, ${escapeGiftHtml(destination.recipientName)}! Te regalaron una <strong>${escapeGiftHtml(name)}</strong> con despacho incluido.</p>
      <div style="padding:18px;background:#dfff78;border-radius:12px"><div style="font-size:13px">Tu código de regalo</div><strong style="font-size:20px;word-break:break-word">${escapeGiftHtml(code)}</strong></div>
      <p>${directions}</p><p><strong>Dirección de despacho</strong><br>${escapeGiftHtml(address)}</p>
      <a href="${escapeGiftHtml(url)}" style="display:inline-block;padding:12px 20px;background:#262920;color:white;border-radius:999px;text-decoration:none;font-weight:700">Elegir mi diseño</a>`),
  }
}

export function giftBuyerEmail(purchase, cards) {
  const subject = 'Tus gift cards Droska están listas'
  const shipping = cards.reduce((sum, card) => sum + card.shipping, 0)
  const amounts = [['Productos', purchase.total_clp - shipping], ['Despacho', shipping], ['Total pagado', purchase.total_clp]]
  const destinationDetails = card => [card.destination.recipientName, card.destination.recipientPhone,
    giftAddressLabel(card.destination), card.destination.notes].filter(Boolean).join(' · ')
  const delivery = card => card.method === 'auto'
    ? `${giftDeliveryLabels.auto} a ${card.email}`
    : [giftDeliveryLabels[card.method], card.email].filter(Boolean).join(' · ')
  return {
    subject,
    text: [subject, ...cards.map(card => [card.name, card.code, delivery(card), destinationDetails(card)].join('\n')),
      amounts.map(([label, value]) => `${label} ${giftMoney(value)}`).join('\n')].join('\n\n'),
    html: emailFrame(subject, `<p>Mercado Pago confirmó tu compra. Cada código incluye el despacho a la dirección indicada.</p>
      ${cards.map(card => `<div style="padding:16px;margin:12px 0;background:#f5f2ff;border-radius:12px"><strong>${escapeGiftHtml(card.name)}</strong><br>
      <code>${escapeGiftHtml(card.code)}</code><br>${escapeGiftHtml(delivery(card))}<br>
      ${escapeGiftHtml(destinationDetails(card))}</div>`).join('')}
      ${amounts.map(([label, value]) => `<div><strong>${label}</strong> ${giftMoney(value)}</div>`).join('')}`),
  }
}
