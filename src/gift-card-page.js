import {communes, provinces} from '@clregions/data/array'
import {chileRegions, giftAddressLabel, localCommunes} from '../supabase/functions/_shared/delivery-address.js'
import {GIFT_LIMIT, validGiftEmail} from '../supabase/functions/_shared/gift-card.js'
import {giftDeliveryLabels, giftMoney, giftRecipientEmail} from '../supabase/functions/_shared/gift-email.js'
import {productFamilyIcon} from './product-family-icons.js'
import {quoteShipping} from './shipping.js'
import {supabase} from './storefront-runtime.js'
import dialogMarkup from './gift-card-dialog.html?raw'
import './gift-card-page.css'

document.body.insertAdjacentHTML('beforeend', dialogMarkup)
export const giftDialog = document.querySelector('#gift-card-dialog')
const form = document.querySelector('#gift-form')
const items = document.querySelector('#gift-items')
const status = document.querySelector('#gift-status')
const alert = document.querySelector('#gift-error')
const receipt = document.querySelector('#gift-receipt')
const pay = document.querySelector('#gift-pay')
const add = document.querySelector('#gift-add')
const buyer = document.querySelector('#gift-email')
const continueButton = document.querySelector('#gift-continue')
const edit = document.querySelector('#gift-edit-products')
const stepTitle = document.querySelector('#gift-step-title')
const stepHelp = document.querySelector('#gift-step-help')
const storagePrefix = 'droska-gift-payment/'
const destinationKeys = ['region', 'commune', 'address', 'addressExtra', 'notes', 'recipientName', 'recipientPhone']
const canPreview = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const modelDetails = {
  basic: ['men', 'Corte clásico unisex'],
  woman: ['women', 'Corte de mujer'],
  over: ['men', 'Calce amplio unisex'],
  kid: ['kids', 'Para niños y niñas'],
  tote: ['tote', 'Bolso de tela'],
}
let products = []
let checkoutAvailable = false
let preview
let attempt
let busy = false
let deliveryStep = false
let cardCount = 0
let catalogRequest
let receiptQuery
let receiptParams
form.noValidate = true

async function invoke(options) {
  const {data, error} = await supabase.functions.invoke('gift-cards', options)
  if (!error) return data
  const details = await error.context?.json?.().catch(() => null)
  if (details?.products) {
    products = details.products
    for (const row of items.children) {
      renderProducts(row)
    }
    if (firstIncompleteCard()) setStep(false)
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

function renderProducts(card) {
  const grid = card.querySelector('.gift-model-grid')
  const selected = grid.querySelector(':checked')?.value
  grid.replaceChildren(...products.map(product => {
    const [icon, description] = modelDetails[product.model] || []
    const label = node('label', '', 'gift-model-option')
    const radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = card.id + '-model'
    radio.value = product.model
    radio.checked = product.model === selected
    const tile = node('span', '', 'gift-model-tile')
    const visual = node('span', '', 'gift-model-visual')
    visual.innerHTML = productFamilyIcon(icon)
    const indicator = node('span', '✓', 'gift-model-indicator')
    indicator.setAttribute('aria-hidden', 'true')
    visual.append(indicator)
    tile.append(visual, node('strong', product.name), node('span', description || '', 'gift-model-detail'),
      node('span', giftMoney(product.value), 'gift-model-price'))
    label.append(radio, tile)
    return label
  }))
}

function addCard(focus = false) {
  if (items.children.length >= GIFT_LIMIT) return
  const card = document.querySelector('#gift-item-template').content.firstElementChild.cloneNode(true)
  card.id = `gift-item-${++cardCount}`
  const legend = card.querySelector('legend')
  legend.id = `${card.id}-title`
  card.querySelector('.gift-model-grid').setAttribute('aria-labelledby', legend.id)
  const region = card.querySelector('[name="region"]')
  const commune = card.querySelector('[name="commune"]')
  const email = card.querySelector('[name="email"]')
  renderProducts(card)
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
    const nextControl = next?.querySelector('input[type="radio"]:checked') || next?.querySelector('input[type="radio"]') || add
    nextControl.focus()
  }
  items.append(card)
  renderSummary()
  if (focus) card.querySelector('input[type="radio"]')?.focus()
}

function readItem(card) {
  const field = key => card.querySelector(`[name="${key}"]`).value.trim()
  return {
    model: card.querySelector('.gift-model-grid :checked')?.value, method: field('method'), email: field('email'),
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
    card.querySelector('[data-remove]').hidden = deliveryStep || items.children.length === 1
    card.querySelector('[data-remove]').setAttribute('aria-label', `Quitar gift card ${index + 1}`)
    card.querySelector('[data-selected-model]').textContent = product?.name || ''
    card.querySelector('[data-selected-price]').textContent = product ? giftMoney(product.value) : ''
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
  document.querySelector('#gift-subtotal').textContent = subtotal ? giftMoney(subtotal) : '—'
  document.querySelector('#gift-shipping').textContent = quoted ? giftMoney(shipping) : 'Por calcular'
  document.querySelector('#gift-total').textContent = quoted ? giftMoney(total) : 'Por calcular'
  pay.disabled = busy || !checkoutAvailable
  edit.disabled = busy
  add.disabled = items.children.length >= GIFT_LIMIT || busy
}

function firstIncompleteCard() {
  return [...items.children].find(card => !card.querySelector('.gift-model-grid :checked'))
}

function setStep(isDelivery) {
  deliveryStep = isDelivery
  form.dataset.step = isDelivery ? 'delivery' : 'products'
  stepTitle.textContent = isDelivery ? 'Completa los datos del regalo' : 'Elige qué quieres regalar'
  stepHelp.textContent = isDelivery ? 'El despacho se calcula por dirección y queda pagado con la gift card.' :
    'Hasta cuatro productos, con un estampado frontal por gift card.'
  for (const step of form.querySelectorAll('[data-gift-step]')) {
    if ((step.dataset.giftStep === 'delivery') === isDelivery) step.setAttribute('aria-current', 'step')
    else step.removeAttribute('aria-current')
  }
  for (const card of items.children) {
    card.querySelector('.gift-model-grid').hidden = isDelivery
    card.querySelector('.gift-delivery').hidden = !isDelivery
  }
  document.querySelector('#gift-buyer').hidden = !isDelivery
  document.querySelector('#gift-payment-help').hidden = !isDelivery
  add.hidden = isDelivery
  continueButton.hidden = isDelivery
  edit.hidden = !isDelivery
  pay.hidden = !isDelivery
  alert.hidden = true
  renderSummary()
}

function focusStep() {
  stepTitle.focus({preventScroll: true})
  giftDialog.querySelector('.gift-scroll').scrollTop = 0
}

continueButton.onclick = () => {
  const incomplete = firstIncompleteCard()
  if (incomplete) {
    alert.textContent = `Elige un producto para ${incomplete.querySelector('legend').textContent.toLowerCase()}.`
    alert.hidden = false
    incomplete.querySelector('input[type="radio"]')?.focus()
    return
  }
  setStep(true)
  focusStep()
}
edit.onclick = () => {
  setStep(false)
  focusStep()
}

function setBusy(value) {
  busy = value
  giftDialog.setAttribute('aria-busy', String(value))
  form.setAttribute('aria-busy', String(value))
  for (const element of [items, buyer]) element.inert = value
  pay.textContent = value ? 'Preparando el pago…' : preview ? 'Ir al pago de prueba' : 'Ir a Mercado Pago'
  renderSummary()
}

const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('')
form.oninput = renderSummary
form.onchange = event => {
  if (event.target.matches('.gift-model-grid input')) alert.hidden = true
  renderSummary()
}
add.onclick = () => addCard(true)
form.onsubmit = async event => {
  event.preventDefault()
  if (!deliveryStep) return continueButton.click()
  if (busy || !checkoutAvailable) return
  for (const field of form.querySelectorAll('input, select')) {
    if (!field.checkValidity()) {
      const disclosure = field.closest('details')
      if (disclosure) disclosure.open = true
      field.reportValidity()
      return
    }
  }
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
  const processing = result.status === 'pending' && receiptParams?.get('pago') !== 'fallido'
  const retryable = ['pending', 'rejected', 'cancelled'].includes(result.status)
  const heading = node('h3', simulated ? 'Tus gift cards de prueba están listas.' :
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
      panel.append(node('h4', card.name), node('p', giftAddressLabel(card.destination)), node('code', card.code, 'gift-receipt-code'))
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
  const restart = action('Crear otra gift card', () => {
    history.replaceState(history.state, '', '/#gift-card')
    form.reset()
    items.replaceChildren()
    attempt = undefined
    receiptQuery = undefined
    showGiftRoute()
    if (!form.hidden) focusStep()
  })
  actions.append(restart)
  list.push(actions)
  const moveFocus = receipt.childElementCount === 0 || receipt.contains(document.activeElement) || simulated
  receipt.replaceChildren(...list)
  if (moveFocus && giftDialog.open) {
    heading.tabIndex = -1
    heading.focus()
  }
}

async function checkReceipt(token, repeats = 0, params = receiptParams) {
  if (!params || params !== receiptParams) return
  try {
    const data = await invoke({body: {action: 'status', token, purchaseId: params.get('compra'), paymentId: params.get('payment_id') || params.get('collection_id')}})
    if (params !== receiptParams) return
    showReceipt(data, token)
    if (repeats && (data.status === 'pending' && params.get('pago') !== 'fallido' ||
        data.status === 'approved' && (!data.buyerEmailSent || data.cards.some(card => card.method === 'auto' && !card.emailSent)))) {
      setTimeout(() => checkReceipt(token, repeats - 1, params), 4000)
    }
  } catch (error) {
    if (params !== receiptParams) return
    status.hidden = false
    status.textContent = error.message
    status.append(' ', action('Intentar nuevamente', () => checkReceipt(token)))
  }
}

async function loadCatalog() {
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
}

function renderCatalog() {
  if (!products.length) {
    status.hidden = false
    status.textContent = 'No hay gift cards disponibles por ahora.'
    return
  }
  status.hidden = checkoutAvailable
  status.textContent = checkoutAvailable ? '' : 'El pago de gift cards no está disponible por ahora.'
  const latest = readSavedReceipt('latest')
  if (latest) {
    const link = action('Consulta tu última compra', () => {
      history.replaceState(history.state, '', `/?compra=${encodeURIComponent(latest)}#gift-card`)
      showGiftRoute()
    })
    status.hidden = false
    status.append(' ', link)
  }
  if (!items.childElementCount) {
    addCard()
    setStep(false)
  }
  if (receipt.hidden) form.hidden = false
}

function readSavedReceipt(key) {
  try { return localStorage.getItem(storagePrefix + key) } catch { return null }
}

export function showGiftRoute() {
  const params = new URLSearchParams(location.search)
  const purchaseId = params.get('compra')
  const nextQuery = purchaseId ? location.search : ''
  if (receiptQuery === nextQuery) {
    if (!purchaseId && products.length && receipt.hidden) renderCatalog()
    return
  }
  receiptQuery = nextQuery
  receiptParams = purchaseId ? params : null
  form.hidden = true
  receipt.hidden = true
  receipt.replaceChildren()
  status.hidden = false
  if (purchaseId) {
    const token = readSavedReceipt(purchaseId)
    status.textContent = token ? 'Estamos consultando el estado de tu pago…' :
      'Abre esta compra en el navegador desde el que pagaste. Si el pago fue aprobado, también recibirás el comprobante por correo.'
    if (token) void checkReceipt(token, 5)
    return
  }
  status.textContent = 'Estamos cargando las gift cards…'
  catalogRequest ??= loadCatalog()
  void catalogRequest.then(() => {
    if (!receiptParams) renderCatalog()
  }).catch(error => {
    catalogRequest = undefined
    if (receiptParams) return
    status.textContent = error.message
    status.append(' ', action('Intentar nuevamente', () => {
      receiptQuery = undefined
      showGiftRoute()
    }))
  })
}
