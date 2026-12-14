import {communes, provinces} from '@clregions/data/array'
import {chileRegions, giftAddressLabel, localCommunes} from '../supabase/functions/_shared/delivery-address.js'
import {GIFT_LIMIT, validGiftEmail} from '../supabase/functions/_shared/gift-card.js'
import {giftDeliveryLabels, giftMoney, giftRecipientEmail} from '../supabase/functions/_shared/gift-email.js'
import {quoteShipping} from './shipping.js'
import {supabase} from './storefront-runtime.js'
import './design-system.css'
import './gift-card-page.css'

const form = document.querySelector('#gift-form')
const items = document.querySelector('#gift-items')
const status = document.querySelector('#gift-status')
const alert = document.querySelector('#gift-error')
const receipt = document.querySelector('#gift-receipt')
const pay = document.querySelector('#gift-pay')
const add = document.querySelector('#gift-add')
const buyer = document.querySelector('#gift-email')
const params = new URLSearchParams(location.search)
const receiptId = params.get('compra')
const storagePrefix = 'droska-gift-payment/'
const destinationKeys = ['region', 'commune', 'address', 'addressExtra', 'notes', 'recipientName', 'recipientPhone']
const canPreview = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
let products = []
let checkoutAvailable = false
let preview
let attempt
let busy = false

async function invoke(options) {
  const {data, error} = await supabase.functions.invoke('gift-cards', options)
  if (!error) return data
  const details = await error.context?.json?.().catch(() => null)
  if (details?.products) {
    products = details.products
    for (const row of items.children) {
      const select = row.querySelector('[name="model"]')
      const selected = select.value
      setProducts(select)
      if (products.some(product => product.model === selected)) select.value = selected
    }
    renderSummary()
  }
  if (options.method === 'GET' && error.context?.status === 404) {
    throw new Error('La compra de gift cards todavía no está habilitada.')
  }
  throw new Error(details?.error || 'No pudimos comunicarnos con la tienda. Intenta nuevamente.')
}

function setOptions(select, choices, prompt) {
  select.replaceChildren(new Option(prompt, ''), ...choices.map(value => new Option(value, value)))
}

function setProducts(select) {
  select.replaceChildren(...products.map(product => new Option(`${product.name} · ${giftMoney(product.value)}`, product.model)))
}

function addCard(focus = false) {
  if (items.children.length >= GIFT_LIMIT) return
  const card = document.querySelector('#gift-item-template').content.firstElementChild.cloneNode(true)
  const model = card.querySelector('[name="model"]')
  const region = card.querySelector('[name="region"]')
  const commune = card.querySelector('[name="commune"]')
  const email = card.querySelector('[name="email"]')
  setProducts(model)
  setOptions(region, chileRegions, 'Elige la región')
  setOptions(commune, [], 'Elige la comuna')
  region.onchange = () => {
    setOptions(commune, localCommunes(region.value, communes, provinces), 'Elige la comuna')
    commune.disabled = !region.value
  }
  card.querySelector('[name="method"]').onchange = event => {
    const needsEmail = event.target.value !== 'save'
    email.required = needsEmail
    email.disabled = !needsEmail
    email.closest('label').hidden = !needsEmail
  }
  email.disabled = true
  card.querySelector('[data-remove]').onclick = () => {
    const next = card.nextElementSibling || card.previousElementSibling
    card.remove()
    renderSummary()
    next?.querySelector('[name="model"]').focus()
  }
  items.append(card)
  renderSummary()
  if (focus) model.focus()
}

function readItem(card) {
  const field = key => card.querySelector(`[name="${key}"]`).value.trim()
  return {
    model: field('model'), method: field('method'), email: field('email'),
    destination: Object.fromEntries(destinationKeys.map(key => [key, field(key)])),
  }
}

function totals() {
  let subtotal = 0
  let shipping = 0
  let quoted = true
  Array.from(items.children).forEach((card, index) => {
    const {model, destination} = readItem(card)
    const product = products.find(product => product.model === model)
    const addressReady = Boolean(destination.region && destination.commune && destination.address.length >= 5)
    const delivery = addressReady ? quoteShipping('delivery', destination.region).amount : 0
    subtotal += product?.value || 0
    shipping += delivery
    quoted &&= addressReady && Boolean(product)
    card.querySelector('legend').textContent = `Gift card ${index + 1}`
    card.querySelector('[data-remove]').hidden = items.children.length === 1
    card.querySelector('[data-remove]').setAttribute('aria-label', `Quitar gift card ${index + 1}`)
    card.querySelector('.gift-item-price').textContent = product ? giftMoney(product.value + delivery) : '—'
    const preview = card.querySelector('[data-email-preview]')
    const headline = document.createElement('strong')
    headline.textContent = 'Un regalo hecho a tu pinta.'
    const message = document.createElement('p')
    message.textContent = `${destination.recipientName ? `¡Hola, ${destination.recipientName}!` : '¡Hola!'} Te regalaron ${product?.name || 'una gift card'} con despacho incluido.`
    const sample = document.createElement('code')
    sample.textContent = 'Tu código aparecerá cuando se confirme el pago'
    preview.replaceChildren(headline, message, sample)
  })
  return {subtotal, shipping, quoted, total: subtotal + shipping}
}

function renderSummary() {
  const {subtotal, shipping, total, quoted} = totals()
  document.querySelector('#gift-subtotal').textContent = giftMoney(subtotal)
  document.querySelector('#gift-shipping').textContent = quoted ? giftMoney(shipping) : 'Completa las direcciones'
  document.querySelector('#gift-total').textContent = quoted ? giftMoney(total) : 'Por calcular'
  pay.disabled = busy || !checkoutAvailable
  add.disabled = items.children.length >= GIFT_LIMIT || busy
}

function setBusy(value) {
  busy = value
  form.setAttribute('aria-busy', String(value))
  for (const element of [items, buyer]) element.inert = value
  pay.textContent = value ? 'Preparando el pago…' : preview ? 'Ir al pago de prueba' : 'Ir a Mercado Pago'
  renderSummary()
}

const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('')
form.oninput = renderSummary
form.onchange = renderSummary
add.onclick = () => addCard(true)
form.onsubmit = async event => {
  event.preventDefault()
  if (busy || !checkoutAvailable) return
  alert.hidden = true
  const email = buyer.value.trim()
  const cards = Array.from(items.children, readItem)
  const {quoted, total} = totals()
  if (!quoted || !validGiftEmail(email)) return
  if (preview) {
    try {
      preview.openPayment(cards, total)
    } catch (error) {
      alert.textContent = error.message
      alert.hidden = false
    }
    return
  }
  const signature = JSON.stringify([email, cards, total])
  if (attempt?.signature !== signature) attempt = {signature, token: newToken()}
  setBusy(true)
  try {
    const result = await invoke({body: {action: 'checkout', email, items: cards, expectedTotal: total, token: attempt.token}})
    localStorage.setItem(storagePrefix + result.purchaseId, attempt.token)
    localStorage.setItem(storagePrefix + 'latest', result.purchaseId)
    location.assign(result.checkoutUrl)
  } catch (error) {
    alert.textContent = error.message
    alert.hidden = false
    setBusy(false)
  }
}

function base64(value) {
  const bytes = new TextEncoder().encode(value)
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
}

function downloadGiftEmail(card, message, simulated = false) {
  const boundary = 'DroskaGiftEmail'
  const part = (type, value) => `--${boundary}\r\nContent-Type: text/${type}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${base64(value).match(/.{1,72}/g).join('\r\n')}\r\n`
  const content = [
    'X-Unsent: 1', 'MIME-Version: 1.0', !simulated && card.email ? `To: ${card.email}` : '',
    `Subject: =?UTF-8?B?${base64(message.subject)}?=`, `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ].filter(Boolean).join('\r\n') + `\r\n\r\n${part('plain', message.text)}${part('html', message.html)}--${boundary}--\r\n`
  const url = URL.createObjectURL(new Blob([content], {type: 'message/rfc822'}))
  const link = document.createElement('a')
  link.href = url
  link.download = `droska-gift-card-${simulated ? 'prueba-' : ''}${card.position}.eml`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const node = (tag, text, className) => {
  const element = document.createElement(tag)
  element.textContent = text
  if (className) element.className = className
  return element
}
function action(label, callback) {
  const button = node('button', label, 'ds-cta-ghost ds-cta--sm')
  button.type = 'button'
  button.onclick = callback
  return button
}

function showReceipt(result, token, simulated = false) {
  receipt.hidden = false
  status.hidden = true
  form.hidden = true
  const approved = result.status === 'approved'
  const processing = result.status === 'pending' && params.get('pago') !== 'fallido'
  const retryable = ['pending', 'rejected', 'cancelled'].includes(result.status)
  const heading = node('h2', simulated ? 'Tus gift cards de prueba están listas.' :
    approved ? 'Tus gift cards están listas.' : processing ? 'Estamos confirmando tu pago.' : retryable ? 'El pago quedó sin confirmar.' : 'Tu compra está en revisión.')
  heading.id = 'gift-receipt-title'
  const message = node('p', approved ? `${simulated ? 'Total simulado' : 'Total pagado'} ${giftMoney(result.total)} · Despacho incluido` :
    processing ? 'Los códigos aparecerán cuando Mercado Pago apruebe el cobro.' :
    retryable ? 'Puedes volver a Mercado Pago para completar la compra.' : 'Las gift cards no están disponibles mientras se revisa el pago.')
  const list = [heading, message]
  if (approved) {
    list.push(node('p', simulated ? 'Comprobante de prueba. Los códigos sirven para revisar el flujo.' :
      result.buyerEmailSent ? 'Enviamos el comprobante a tu correo.' : 'El comprobante por correo está en preparación.'))
    for (const card of result.cards) {
      const panel = node('article', '', 'gift-panel gift-receipt-card')
      panel.append(node('h3', card.name), node('p', giftAddressLabel(card.destination)), node('code', card.code, 'gift-receipt-code'))
      const delivery = node('p', card.method === 'auto' ? `${simulated ? 'Envío simulado' : card.emailSent ? 'Enviada' : 'Envío pendiente'} a ${card.email}` : giftDeliveryLabels[card.method])
      const actions = node('div', '', 'gift-receipt-actions')
      const mail = giftRecipientEmail(card, location.origin)
      if (simulated) {
        mail.subject = `[Prueba] ${mail.subject}`
        mail.text = `Correo de prueba · código sin valor comercial.\n\n${mail.text}`
        mail.html = mail.html.replace('<h1 ', '<p><strong>Correo de prueba · código sin valor comercial.</strong></p><h1 ')
      }
      if (!simulated && card.method === 'manual') {
        const open = node('a', 'Abrir mi correo', 'ds-cta-ghost ds-cta--sm')
        open.href = `mailto:${encodeURIComponent(card.email)}?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.text)}`
        actions.append(open)
      }
      actions.append(action(simulated ? 'Guardar correo de prueba' : 'Guardar correo de regalo', () => downloadGiftEmail(card, mail, simulated)))
      panel.append(delivery, actions)
      list.push(panel)
    }
  } else if (result.checkoutUrl && retryable) {
    const resume = node('a', 'Volver a Mercado Pago', 'ds-cta ds-cta--sm')
    resume.href = result.checkoutUrl
    list.push(resume)
  }
  const actions = node('div', '', 'gift-receipt-actions')
  if (!simulated && (processing || approved && (!result.buyerEmailSent || result.cards.some(card => card.method === 'auto' && !card.emailSent)))) {
    actions.append(action('Actualizar estado', event => {
      event.currentTarget.disabled = true
      void checkReceipt(token)
    }))
  }
  const restart = node('a', 'Crear otra gift card', 'gift-link')
  restart.href = '/gift-card.html'
  actions.append(restart)
  list.push(actions)
  receipt.replaceChildren(...list)
  if (simulated) {
    heading.tabIndex = -1
    heading.focus()
  }
}

async function checkReceipt(token, repeats = 0) {
  try {
    const data = await invoke({body: {action: 'status', token, purchaseId: receiptId, paymentId: params.get('payment_id') || params.get('collection_id')}})
    showReceipt(data, token)
    if (repeats && (data.status === 'pending' && params.get('pago') !== 'fallido' ||
        data.status === 'approved' && (!data.buyerEmailSent || data.cards.some(card => card.method === 'auto' && !card.emailSent)))) {
      setTimeout(() => checkReceipt(token, repeats - 1), 4000)
    }
  } catch (error) {
    status.hidden = false
    status.textContent = error.message
    status.append(' ', action('Intentar nuevamente', () => checkReceipt(token)))
  }
}

async function start() {
  if (receiptId) {
    const token = localStorage.getItem(storagePrefix + receiptId)
    if (!token) {
      status.textContent = 'Abre esta compra en el navegador desde el que pagaste. Si el pago fue aprobado, también recibirás el comprobante por correo.'
      return
    }
    status.textContent = 'Estamos consultando el estado de tu pago…'
    await checkReceipt(token, 5)
    return
  }
  let data
  try {
    data = await invoke({method: 'GET', timeout: 4500})
  } catch (error) {
    if (!canPreview) throw error
  }
  if (canPreview && !data?.checkoutAvailable) {
    const {createGiftCardPreview} = await import('./gift-card-preview.js')
    preview = await createGiftCardPreview({supabase, products: data?.products, form, receipt, pay, alert,
      onApprove: result => showReceipt(result, null, true)})
    data = {products: preview.products, checkoutAvailable: true}
  }
  products = data.products
  checkoutAvailable = data.checkoutAvailable
  if (!products.length) {
    status.textContent = 'No hay gift cards disponibles por ahora.'
    return
  }
  status.hidden = checkoutAvailable
  status.textContent = checkoutAvailable ? '' : 'El pago de gift cards no está disponible por ahora.'
  const latest = localStorage.getItem(storagePrefix + 'latest')
  if (latest) {
    const link = node('a', 'Consulta tu última compra')
    link.href = `/gift-card.html?compra=${encodeURIComponent(latest)}`
    status.hidden = false
    status.append(' ', link)
  }
  addCard()
  form.hidden = false
}
function loadPage() {
  status.textContent = 'Estamos cargando las gift cards…'
  void start().catch(error => {
    status.hidden = false
    status.textContent = error.message
    status.append(' ', action('Intentar nuevamente', loadPage))
  })
}
loadPage()
