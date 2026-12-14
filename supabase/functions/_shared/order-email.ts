import { printConfigurationLabel } from './print-configuration.js'
import { surveyTokenPattern } from './service-survey.js'
import { BANK_TRANSFER_WINDOW_MINUTES, bankTransferDeadlineLabel, isBankTransferExpired } from './bank-transfer.js'

export const orderEmailLabels: Record<string, string> = {
  submitted: 'Pedido ingresado',
  gift_payment_approved: 'Pago recibido',
  quoted: 'Cotización disponible',
  awaiting_deposit: 'Pago pendiente',
  paid: 'Pedido ingresado',
  in_production: 'Preparando pedido',
  ready: 'Pedido preparado',
  shipped: 'En despacho',
  ready_for_pickup: 'Listo para retirar',
  delivered: 'Pedido entregado',
}

const deliverySteps = [
  ['submitted', 'Pedido ingresado'],
  ['in_production', 'Preparando pedido'],
  ['ready', 'Pedido preparado'],
  ['shipped', 'En despacho'],
  ['delivered', 'Entregado'],
] as const
const pickupSteps = [
  ['submitted', 'Pedido ingresado'],
  ['in_production', 'Preparando pedido'],
  ['ready_for_pickup', 'Listo para retirar'],
  ['delivered', 'Retirado'],
] as const
const fallbackWhatsAppNumber = '56965217926'

async function configuredWhatsAppNumber() {
  const url = Deno.env.get('SUPABASE_URL'), key = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !key) return fallbackWhatsAppNumber
  try {
    const response = await fetch(`${url}/rest/v1/storefront_settings?select=whatsapp_number&id=eq.true`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(3000) })
    if (!response.ok) return fallbackWhatsAppNumber
    const rows = await response.json()
    const number = String(rows?.[0]?.whatsapp_number || '')
    return /^56\d{9}$/.test(number) ? number : fallbackWhatsAppNumber
  } catch { return fallbackWhatsAppNumber }
}

async function adminNotificationSettings() {
  const url = Deno.env.get('SUPABASE_URL'), key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SECRET_KEY')
  if (!url || !key) return { enabled: true, recipient_email: '' }
  try {
    const response = await fetch(`${url}/rest/v1/admin_notification_settings?select=enabled,recipient_email&id=eq.true`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(3000) })
    if (!response.ok) return { enabled: true, recipient_email: '' }
    const rows = await response.json()
    const row = rows?.[0]
    return { enabled: row?.enabled !== false, recipient_email: String(row?.recipient_email || '').trim() }
  } catch { return { enabled: true, recipient_email: '' } }
}

const htmlEntities: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}
export const escapeHtml = (value: unknown) => String(value || '').replace(/[&<>"']/g, char => htmlEntities[char] || char)
type OrderEmailItem = { name_snapshot?: string; quantity?: number; unit_price_clp?: number; line_total_clp?: number; print_sides?: string; print_configuration?: Record<string, unknown> }
type PaymentInstructions = { transfer?: { holder?: string; bank?: string; account_type?: string; account_number?: string; rut?: string; email?: string }; transfer_due_at?: string; mercado_pago_url?: string }
type OrderDelivery = { fulfillment?: string; region?: string; commune?: string; address?: string; address_extra?: string; delivery_notes?: string; gift_recipient?: { name?: string; phone?: string; message?: string } }
type OrderEmailDetails = { items?: OrderEmailItem[]; subtotal_clp?: number; shipping_clp?: number; discount_clp?: number; total_clp?: number; coupon_code?: string; shipping_address?: OrderDelivery; price_snapshot?: Record<string, unknown>; payment_instructions?: PaymentInstructions; orderEdited?: boolean; creative?: boolean; request_details?: string; quote_message?: string; adminNotice?: boolean; referenceCount?: number; surveyToken?: string; surveyIdempotency?: boolean; giftPaymentReceipt?: boolean }
function paymentLink(value?: string) {
  if (!value) return ''
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password ? url.href : ''
  } catch { return '' }
}
const formatClp = (value: unknown) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(Number(value || 0))
const lineLabel = (item: OrderEmailItem) => {
  const placement = printConfigurationLabel(item.print_configuration, item.print_sides)
  return `${item.quantity || 1} × ${item.name_snapshot || 'Producto'}${placement ? ` · ${placement}` : ''}`
}
function orderDetails(details: OrderEmailDetails = {}) {
  const items = Array.isArray(details.items) ? details.items : []
  const lines = items.map(lineLabel)
  const manual = details.price_snapshot || {}
  const notes = [manual.design_details, manual.substrate, manual.size, manual.color].filter(Boolean).map(String)
  const text = [...lines.map((line,index) => `${line}: ${formatClp(items[index]?.line_total_clp || 0)}`), ...notes.map(note => `Detalle: ${note}`)]
  const htmlLines = [...items.map(item => `<tr><td style="padding:7px 0;border-bottom:1px solid #E8E3DA">${escapeHtml(lineLabel(item))}</td><td style="padding:7px 0;border-bottom:1px solid #E8E3DA;text-align:right;white-space:nowrap">${formatClp(item.line_total_clp || 0)}</td></tr>`), ...notes.map(note => `<tr><td colspan="2" style="padding:7px 0;color:#6B6A62;border-bottom:1px solid #E8E3DA">${escapeHtml(note)}</td></tr>`)]
  const hasPriceBreakdown = ['subtotal_clp', 'shipping_clp', 'discount_clp', 'total_clp'].some(key => Object.prototype.hasOwnProperty.call(details, key))
  if (hasPriceBreakdown) {
    const fulfillment = details.shipping_address?.fulfillment
    const shippingLabel = fulfillment === 'pickup' ? 'Retiro coordinado' : 'Despacho'
    const shippingValue = Number(details.shipping_clp || 0) > 0 ? formatClp(details.shipping_clp) : 'Gratis'
    text.push(`Subtotal de productos: ${formatClp(details.subtotal_clp)}`)
    text.push(`${shippingLabel}: ${shippingValue}`)
    htmlLines.push(`<tr><td style="padding:10px 0 5px">Subtotal de productos</td><td style="padding:10px 0 5px;text-align:right;white-space:nowrap">${formatClp(details.subtotal_clp)}</td></tr>`)
    htmlLines.push(`<tr><td style="padding:5px 0">${shippingLabel}</td><td style="padding:5px 0;text-align:right;white-space:nowrap">${shippingValue}</td></tr>`)
    if (Number(details.discount_clp || 0) > 0) {
      const discountLabel = `Descuento${details.coupon_code ? ` · ${details.coupon_code}` : ''}`
      text.push(`${discountLabel}: −${formatClp(details.discount_clp)}`)
      htmlLines.push(`<tr><td style="padding:5px 0;color:#2F6B2F">${escapeHtml(discountLabel)}</td><td style="padding:5px 0;text-align:right;color:#2F6B2F;white-space:nowrap">−${formatClp(details.discount_clp)}</td></tr>`)
    }
    text.push(`Total: ${formatClp(details.total_clp)}`)
    htmlLines.push(`<tr><td style="padding:10px 0 0;border-top:1px solid #E8E3DA;font-weight:700">Total</td><td style="padding:10px 0 0;border-top:1px solid #E8E3DA;text-align:right;font-weight:700;white-space:nowrap">${formatClp(details.total_clp)}</td></tr>`)
  }
  const delivery = details.shipping_address || {}
  const deliveryText = delivery.fulfillment === 'pickup'
    ? ['Entrega: Retiro coordinado']
    : delivery.fulfillment === 'delivery'
      ? ['Entrega: Despacho a domicilio', delivery.gift_recipient?.name && `Recibe el regalo: ${delivery.gift_recipient.name}`, delivery.gift_recipient?.phone && `Celular de entrega: ${delivery.gift_recipient.phone}`, `Dirección: ${[delivery.address, delivery.address_extra, delivery.commune, delivery.region].filter(Boolean).join(', ') || 'Por confirmar'}`, delivery.delivery_notes && `Indicaciones: ${delivery.delivery_notes}`, delivery.gift_recipient?.message && `Mensaje para quien recibe: ${delivery.gift_recipient.message}`].filter(Boolean) as string[]
      : delivery.fulfillment ? ['Entrega: Por coordinar'] : []
  const deliveryHtml = deliveryText.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;padding:12px 14px;background:#F5F2FF;border-radius:10px;color:#262920;font-size:12px;line-height:1.55"><tr><td><strong style="display:block;margin-bottom:5px;color:#6A529C;font-size:10px;letter-spacing:1.4px;text-transform:uppercase">Entrega</strong>${deliveryText.map((line,index)=>`${index ? '' : '<b>'}${escapeHtml(line.replace(/^Entrega:\s*/,'')).replace(/\n/g,'<br>')}${index ? '' : '</b>'}<br>`).join('')}</td></tr></table>` : ''
  const payment = details.payment_instructions || {}
  const transfer = isBankTransferExpired(payment.transfer_due_at) ? {} : payment.transfer || {}
  const transferLines = [transfer.holder && `Titular: ${transfer.holder}`, transfer.bank && `Banco: ${transfer.bank}`, transfer.account_type && `Tipo de cuenta: ${transfer.account_type}`, transfer.account_number && `Número de cuenta: ${transfer.account_number}`, transfer.rut && `RUT: ${transfer.rut}`, transfer.email && `Email: ${transfer.email}`].filter(Boolean) as string[]
  const mercadoPagoUrl = paymentLink(payment.mercado_pago_url)
  const paymentText = [...transferLines, mercadoPagoUrl && `Pagar con Mercado Pago: ${mercadoPagoUrl}`].filter(Boolean).join('\n')
  const linkHtml = mercadoPagoUrl ? `<a href="${escapeHtml(mercadoPagoUrl)}" style="color:#262920;font-weight:700;text-decoration:underline">Pagar con Mercado Pago</a>` : ''
  const paymentHtml = paymentText ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;padding:14px 16px;background:#F4F1EB;border-radius:12px;color:#262920;font-size:13px;line-height:1.55"><tr><td><strong style="display:block;margin-bottom:6px;color:#B52D6B;font-size:11px;letter-spacing:1.5px;text-transform:uppercase">Datos para pagar</strong>${transferLines.map(line=>`${escapeHtml(line)}<br>`).join('')}${linkHtml}</td></tr></table>` : ''
  return { text: [...text, ...deliveryText, paymentText].filter(Boolean).join('\n'), html: `${htmlLines.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;color:#262920;font-size:13px;line-height:1.4"><tr><td colspan="2" style="padding-bottom:6px;color:#B52D6B;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase">Detalle del pedido</td></tr>${htmlLines.join('')}</table>` : ''}${deliveryHtml}${paymentHtml}`, mercadoPagoUrl }
}

function copyFor(status: string, pickup: boolean) {
  const copies: Record<string, { subject: string; title: string; body: string; action: string }> = {
    submitted: {
      subject: 'Recibimos tu pedido',
      title: 'Recibimos tu pedido.',
      body: 'Ya tenemos tus datos y los detalles de tu pedido. Nuestro equipo lo revisará antes de comenzar a prepararlo.',
      action: 'Revisar mi pedido',
    },
    gift_payment_approved: {
      subject: 'Recibimos el pago de tu regalo',
      title: 'Tu regalo está pagado.',
      body: 'Mercado Pago confirmó tu compra. Revisaremos el pedido antes de preparar el regalo para su despacho.',
      action: 'Ver mi pedido',
    },
    paid: {
      subject: 'Tu pedido fue ingresado',
      title: 'Tu pedido está ingresado.',
      body: 'Tu pedido quedó registrado y pronto comenzaremos a trabajar en él.',
      action: 'Ver mi pedido',
    },
    in_production: {
      subject: 'Estamos preparando tu pedido',
      title: 'Estamos preparando tu pedido.',
      body: 'Tu pedido ya entró a producción. Te avisaremos cuando esté listo para despacho o retiro.',
      action: 'Ver avance',
    },
    ready: {
      subject: pickup ? 'Tu pedido está listo para retirar' : 'Tu pedido está preparado',
      title: pickup ? 'Tu pedido está listo para retirar.' : 'Tu pedido está preparado.',
      body: pickup ? 'Ya puedes coordinar el retiro de tu pedido. Te contactaremos con los detalles.' : 'Tu pedido está preparado y será entregado a la transportista en el siguiente paso.',
      action: 'Ver detalles',
    },
    ready_for_pickup: {
      subject: 'Tu pedido está listo para retirar',
      title: 'Tu pedido está listo para retirar.',
      body: 'Tu pedido ya está disponible. Te enviaremos o confirmaremos los detalles del retiro.',
      action: 'Ver detalles',
    },
    shipped: {
      subject: 'Tu pedido va en camino',
      title: 'Tu pedido va en camino.',
      body: 'Tu pedido fue entregado a la transportista. Pronto recibirás novedades de la entrega.',
      action: 'Ver seguimiento',
    },
    delivered: {
      subject: pickup ? '¿Cómo fue tu retiro?' : '¿Cómo estuvo tu pedido?',
      title: pickup ? 'Gracias por retirar tu pedido.' : 'Tu pedido llegó.',
      body: pickup ? 'Gracias por retirar tu pedido en Droska. ¿Nos cuentas cómo fue tu experiencia?' : 'Gracias por confiar en Droska. Esperamos que disfrutes tu pedido. ¿Nos cuentas cómo fue tu experiencia?',
      action: 'Ver mi pedido',
    },
  }
  return copies[status] || copies.submitted
}

function bankTransferEmailMessage(deadline?: string) {
  const deadlineLabel = bankTransferDeadlineLabel(deadline)
  const paymentWindow = deadlineLabel
    ? `Tienes ${BANK_TRANSFER_WINDOW_MINUTES} minutos para transferir, hasta el ${deadlineLabel} (hora de Chile continental).`
    : `Tienes ${BANK_TRANSFER_WINDOW_MINUTES} minutos para transferir desde que recibes los datos.`
  const paymentDetails = deadlineLabel && isBankTransferExpired(deadline)
    ? `El plazo para transferir terminó el ${deadlineLabel} (hora de Chile continental). Si el pago sigue pendiente, escríbenos antes de transferir y te ayudamos a retomarlo.`
    : `Abajo te dejamos los datos para hacer la transferencia. ${paymentWindow}`
  return `${paymentDetails}\n\nSi ya transferiste, puedes enviarnos el comprobante por WhatsApp o responder a este correo. En cuanto confirmemos el pago, empezaremos a preparar tu pedido.`
}

export function buildOrderEmail(name: string, orderId: string, status: string, siteUrl: string, pickup = false, details: OrderEmailDetails = {}, whatsappNumber = fallbackWhatsAppNumber) {
  const label = orderEmailLabels[status] || 'Actualización de pedido'
  const copy = copyFor(status, pickup)
  const steps = pickup ? pickupSteps : deliverySteps
  const stepStatus = ['paid','gift_payment_approved'].includes(status) ? 'submitted' : status
  const currentIndex = steps.findIndex(([key]) => key === stepStatus)
  const stepper = steps.map(([, stepLabel], index) => {
    const active = index === currentIndex
    const complete = index < currentIndex
    const background = active ? '#F957A4' : complete ? '#DFFF78' : '#F4F1EB'
    const color = active ? '#262920' : '#6B6A62'
    return `<td style="width:20%;padding:0 3px;text-align:center"><div style="height:8px;border-radius:99px;background:${background}"></div><p style="margin:7px 0 0;color:${color};font-size:11px;line-height:1.25;font-weight:${active ? 700 : 500}">${escapeHtml(stepLabel)}</p></td>`
  }).join('')
  const safeOrderId = escapeHtml(orderId)
  const surveyToken = details.surveyToken || ''
  const hasSurvey = status === 'delivered' && (surveyTokenPattern.test(surveyToken) || surveyToken === 'vista-previa')
  const actionUrl = hasSurvey ? `${siteUrl}/encuesta.html#${encodeURIComponent(surveyToken)}` : `${siteUrl}/?panel=account`
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hola Droska, necesito ayuda con mi pedido #${orderId}`)}`
  const summary = orderDetails(details)
  const transferNotice = details.payment_instructions?.transfer
    ? bankTransferEmailMessage(details.payment_instructions.transfer_due_at)
    : ''
  if (details.creative && status !== 'delivered') {
    const quote = status === 'quoted' || status === 'awaiting_deposit'
    const subject = `${details.adminNotice ? 'Nueva idea recibida' : quote ? 'Tu cotización está disponible' : status === 'paid' ? 'Confirmamos tu pago' : 'Recibimos tu idea'} · Solicitud #${orderId}`
    const message = details.adminNotice ? `Nueva solicitud de ${name}. Idea: ${details.request_details || ''}. Referencias adjuntas: ${details.referenceCount || 0}. Revisa los archivos en Administración.` : transferNotice || (quote ? `Tu propuesta: ${details.quote_message || ''}. Total: ${formatClp(details.total_clp)}. Crea una cuenta con este correo o ingresa a Mis pedidos para aceptarla y continuar al pago.` : status === 'paid' ? `Confirmamos el pago de tu solicitud por ${formatClp(details.total_clp)}. Nuestro equipo continuará con tu diseño.` : 'Recibimos tu idea y la revisaremos. Crea una cuenta con este correo para seguir la solicitud en Mis pedidos.')
    const action = details.adminNotice ? `${siteUrl}/admin#pedidos` : `${siteUrl}/?panel=account`
    return { subject, text: `${message}${summary.text ? `\n\n${summary.text}` : ''}\n\nSolicitud #${orderId}\n${action}`, html: `<!doctype html><html lang="es"><body style="font-family:Arial,sans-serif;background:#F9F7F2;color:#262920;padding:24px"><main style="max-width:600px;margin:auto;background:#FFFDFA;padding:30px;border-radius:18px"><h1 style="font-size:27px">${escapeHtml(subject)}</h1><p style="line-height:1.6;white-space:pre-wrap">${escapeHtml(message)}</p>${summary.html}<a href="${escapeHtml(action)}" style="display:inline-block;margin-top:20px;background:#262920;color:white;padding:14px 20px;border-radius:99px;text-decoration:none">${details.adminNotice ? 'Abrir pedidos' : 'Ver mi solicitud'}</a></main></body></html>` }
  }
  const hasPaymentInstructions = Boolean(transferNotice || summary.mercadoPagoUrl)
  const emailBody = hasPaymentInstructions ? (transferNotice ? `Gracias por tu pedido. ${transferNotice}` : 'Te dejamos el enlace para pagar tu pedido en Mercado Pago.') : details.orderEdited ? 'Actualizamos tu pedido con los cambios aprobados por nuestro equipo. Revisa el nuevo detalle y total a continuación.' : status === 'delivered' && !hasSurvey ? 'Gracias por confiar en Droska. Esperamos que disfrutes tu pedido.' : copy.body
  const actionLabel = hasSurvey ? 'Responder encuesta' : copy.action
  const emailTitle = transferNotice ? 'Cómo pagar tu pedido' : hasPaymentInstructions ? 'Datos para pagar tu pedido.' : copy.title
  const greeting = transferNotice ? (name ? `¡Hola, ${name}!` : '¡Hola!') : `Hola ${name || 'creativa/o'},`
  const introduction = transferNotice
    ? `${escapeHtml(greeting)}<br><br>${escapeHtml(emailBody).replaceAll('\n\n', '<br><br>')}`
    : `${escapeHtml(greeting)} ${escapeHtml(emailBody)}`
  return {
    subject: `${hasPaymentInstructions ? 'Datos de pago' : details.orderEdited ? 'Tu pedido fue actualizado' : status === 'delivered' && !hasSurvey ? label : copy.subject} · Pedido #${orderId}`,
    text: `${greeting}\n\n${emailBody}\n\n${summary.text ? `${summary.text}\n\n` : ''}Estado actual: ${label}\nPedido #${orderId}\n\n${hasSurvey ? 'Responde la encuesta' : 'Revisa tu pedido'}: ${actionUrl}\n\n¿Necesitas ayuda? Escríbenos por WhatsApp: ${whatsappUrl}\n\nDroska · Hecho a tu pinta.`,
    html: `<!doctype html><html lang="es"><body style="margin:0;background:#F7F4EF;color:#262920;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:28px 12px"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffdfa;border:1px solid #DEDAD1;border-radius:18px;overflow:hidden"><tr><td style="padding:28px 30px 20px;border-bottom:1px solid #E8E3DA"><div style="font-size:25px;font-weight:800;letter-spacing:-1px">droska <span style="color:#F957A4">SHIRT</span></div></td></tr><tr><td style="padding:32px 30px 20px"><p style="margin:0 0 10px;color:#B52D6B;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase">PEDIDO #${safeOrderId}</p><h1 style="margin:0 0 14px;font-size:30px;line-height:1.1;letter-spacing:-.6px">${escapeHtml(emailTitle)}</h1><p style="margin:0;color:#56564F;font-size:16px;line-height:1.6">${introduction}</p>${summary.html}</td></tr><tr><td style="padding:8px 30px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${stepper}</tr></table></td></tr><tr><td style="padding:0 30px 30px"><a href="${escapeHtml(actionUrl)}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 18px;border-radius:999px;background:#262920;color:#fff;text-decoration:none;font-size:14px;font-weight:700">${escapeHtml(actionLabel)} →</a><a href="${escapeHtml(whatsappUrl)}" style="display:inline-block;margin:0 0 8px;padding:13px 18px;border-radius:999px;background:#E4F6E8;color:#167B3C;border:1px solid #167B3C;text-decoration:none;font-size:14px;font-weight:700">💬 Hablar por WhatsApp</a></td></tr><tr><td style="padding:18px 30px;background:#F4F1EB;color:#6B6A62;font-size:12px;line-height:1.5">Estado actual: <strong style="color:#262920">${escapeHtml(label)}</strong><br>Droska · Hecho a tu pinta.</td></tr></table></td></tr></table></body></html>`,
  }
}

export async function sendOrderEmail(to: string, name: string, orderId: string, status: string, pickup = false, details: OrderEmailDetails = {}) {
  const apiKey = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('RESEND_FROM_EMAIL')
  if (!apiKey || !from) return { sent: false, reason: 'email_not_configured' }
  const siteUrl = (Deno.env.get('SITE_URL') || 'https://droska.frontbook.cl').replace(/\/$/, '')
  const email = buildOrderEmail(name, orderId, status, siteUrl, pickup, details, await configuredWhatsAppNumber())
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
  if (details.giftPaymentReceipt) headers['Idempotency-Key'] = `droska-order-gift/${orderId}`
  if (details.surveyIdempotency && details.surveyToken) headers['Idempotency-Key'] = `service-survey/${details.surveyToken}`
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers, body: JSON.stringify({ from, to: [to], subject: email.subject, text: email.text, html: email.html }) })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload?.message || 'No se pudo enviar el correo.')
  return { sent: true, id: payload?.id }
}

export function buildAdminOrderNotice(orderId: string, kind: string, customer: string, siteUrl: string, details: OrderEmailDetails = {}) {
  const subject = `${kind} · Pedido #${orderId}`
  const message = `${kind} de ${customer}. Revisa el pedido #${orderId} en Administración.`
  const summary = orderDetails(details)
  return { subject, text: `${message}${summary.text ? `\n\n${summary.text}` : ''}\n\n${siteUrl}/admin#pedidos`, html: `<!doctype html><html lang="es"><body style="margin:0;background:#F7F4EF;color:#262920;font-family:Arial,Helvetica,sans-serif;padding:24px"><main style="max-width:600px;margin:auto;background:#FFFDFA;border:1px solid #DEDAD1;border-radius:18px;padding:30px"><p style="margin:0 0 8px;color:#B52D6B;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase">PEDIDO #${escapeHtml(orderId)}</p><h1 style="margin:0 0 14px;font-size:28px;line-height:1.15">${escapeHtml(kind)}</h1><p style="margin:0;color:#56564F;line-height:1.6">${escapeHtml(message)}</p>${summary.html}<a href="${escapeHtml(siteUrl)}/admin#pedidos" style="display:inline-block;margin-top:22px;padding:13px 18px;border-radius:999px;background:#262920;color:#fff;text-decoration:none;font-weight:700">Abrir pedido</a></main></body></html>` }
}

export async function sendAdminOrderNotice(orderId: string, kind: string, customer: string, details: OrderEmailDetails = {}) {
  const settings = await adminNotificationSettings()
  if (!settings.enabled) return { sent: false, reason: 'admin_notifications_disabled' }
  const apiKey = Deno.env.get('RESEND_API_KEY'), from = Deno.env.get('RESEND_FROM_EMAIL'), to = settings.recipient_email || Deno.env.get('ADMIN_ORDER_EMAIL')
  if (!apiKey || !from || !to) return { sent: false, reason: 'admin_email_not_configured' }
  const siteUrl = String(Deno.env.get('SITE_URL') || '').replace(/\/$/, '')
  const email = buildAdminOrderNotice(orderId, kind, customer, siteUrl, details)
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [to], ...email }) })
  if (!response.ok) throw new Error('No se pudo avisar al administrador.')
  return { sent: true }
}
