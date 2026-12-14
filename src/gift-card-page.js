import {communes, provinces} from '@clregions/data/array'
import {chileRegions, giftAddressLabel, localCommunes} from '../supabase/functions/_shared/delivery-address.js'
import {GIFT_CODE, GIFT_LIMIT, GIFT_MAX_AMOUNT, giftAmountExample, giftAmountFor, giftShippingFor, validGiftAmount, validGiftEmail} from '../supabase/functions/_shared/gift-card.js'
import {giftDeliveryLabels, giftMoney, giftRecipientEmail} from '../supabase/functions/_shared/gift-email.js'
import {cartGiftCredit, setCartGiftCredit} from './gift-cart-credit.js'
import {productFamilyIcon} from './product-family-icons.js'
import {supabase} from './storefront-runtime.js'
import dialogMarkup from './gift-card-dialog.html?raw'
import './gift-card-page.css'

document.body.insertAdjacentHTML('beforeend', dialogMarkup)
export const giftDialog = document.querySelector('#gift-card-dialog')
const $ = selector => giftDialog.querySelector(selector)
const form = $('#gift-form')
const items = $('#gift-items')
const status = $('#gift-status')
const alert = $('#gift-error')
const receipt = $('#gift-receipt')
const pay = $('#gift-pay')
const add = $('#gift-add')
const buyer = $('#gift-email')
const activation = $('#gift-activate')
const activationCode = $('#gift-activation-code')
const activationStatus = $('#gift-activation-status')
const activationLookup = $('#gift-activation-lookup')
const activationResult = $('#gift-activation-result')
const activationSubmit = activation.querySelector('[type="submit"]')
const preload = $('#gift-preload')
const back = $('#gift-back')
const emailHelp = $('#gift-email-help')
const paymentHelp = $('#gift-payment-help')
const emailHelpText = emailHelp.textContent
const paymentHelpText = paymentHelp.textContent
const storagePrefix = 'droska-gift-payment/'
const canPreview = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const giftModelFamilies = {basic:'men', over:'men', woman:'women', kid:'kids', body:'body', tote:'tote'}
let amounts
let checkoutAvailable = false
let preview
let attempt
let busy = false
let cardCount = 0
let catalogRequest
let receiptQuery
let receiptParams
let view
let verifiedGift
let activationRequest = 0
form.noValidate = true

async function invoke(options) {
  const {data, error} = await supabase.functions.invoke('gift-cards', options)
  if (!error) return data
  const details = await error.context?.json?.().catch(() => null)
  if (details?.amounts) {
    amounts = details.amounts
    refreshAmounts()
  }
  throw new Error(details?.error || 'No pudimos comunicarnos con la tienda. Intenta nuevamente.')
}

function renderAmounts(card) {
  const grid = card.querySelector('.gift-model-grid')
  const selected = grid.querySelector(':checked')?.value
  grid.replaceChildren(...[...amounts.options, {id: 'custom'}].map(option => {
    const custom = option.id === 'custom'
    const example = option.value && giftAmountExample(option.value, amounts)
    const label = node('label', '', custom ? 'gift-model-option gift-model-custom' : 'gift-model-option')
    const radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = `${card.id}-amount`
    radio.value = option.id
    radio.checked = option.id === selected
    const tile = node('span', '', 'gift-model-tile')
    const heading = node('span', '', 'gift-model-visual')
    const icon = node('span', '', 'gift-model-icon')
    icon.setAttribute('aria-hidden', 'true')
    if (custom) icon.append($('#gift-other-amount-icon').content.cloneNode(true))
    else if (option.model || example) icon.innerHTML = productFamilyIcon(giftModelFamilies[option.model || example.model])
    if (!icon.childElementCount) icon.append($('#gift-amount-icon').content.cloneNode(true))
    const indicator = node('span', '✓', 'gift-model-indicator')
    indicator.setAttribute('aria-hidden', 'true')
    const copy = node('span', '', 'gift-model-copy')
    const amount = option.value ? `${option.from ? 'Desde ' : ''}${giftMoney(option.value)}` : 'Otro monto'
    copy.append(node('strong', amount), node('span', option.label || (example ? `Alcanza para ${example.text}` : `Desde ${giftMoney(amounts.minimum)}`), 'gift-model-detail'))
    heading.append(icon, indicator)
    tile.append(heading, copy)
    label.append(radio, tile)
    return label
  }))
  const input = card.querySelector('[name="amount"]')
  input.min = amounts.minimum
  input.max = GIFT_MAX_AMOUNT
}

function refreshAmounts() {
  const focused = document.activeElement
  const grid = focused?.closest('.gift-model-grid')
  for (const row of items.children) renderAmounts(row)
  renderSummary()
  if (grid && items.contains(grid)) {
    const radios = [...grid.querySelectorAll('input[type="radio"]')]
    const next = radios.find(radio => radio.value === focused.value) || radios[0]
    next?.focus({preventScroll:true})
  }
}

function addCard(focus = false) {
  if (items.children.length >= GIFT_LIMIT) return
  const card = $('#gift-item-template').content.firstElementChild.cloneNode(true)
  card.id = `gift-item-${++cardCount}`
  const legend = card.querySelector('legend')
  legend.id = `${card.id}-title`
  card.querySelector('.gift-model-grid').setAttribute('aria-labelledby', legend.id)
  const email = card.querySelector('[name="email"]')
  const includeDelivery = card.querySelector('[name="includeDelivery"]')
  const region = card.querySelector('[name="region"]')
  const commune = card.querySelector('[name="commune"]')
  const street = card.querySelector('[name="street"]')
  region.replaceChildren(new Option('Elige la región', ''), ...chileRegions.map(name => new Option(name, name)))
  const setCommunes = () => commune.replaceChildren(new Option('Elige la comuna', ''),
    ...localCommunes(region.value, communes, provinces).map(name => new Option(name, name)))
  const syncShipping = () => {
    card.querySelector('[data-gift-address]').hidden = !includeDelivery.checked
    region.disabled = street.disabled = !includeDelivery.checked
    commune.disabled = !includeDelivery.checked || !region.value
  }
  includeDelivery.onchange = syncShipping
  region.onchange = () => { setCommunes(); syncShipping() }
  setCommunes()
  syncShipping()
  renderAmounts(card)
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
    next?.querySelector('input[type="radio"]')?.focus()
  }
  items.append(card)
  renderSummary()
  if (focus) card.querySelector('input[type="radio"]')?.focus()
}

function readItem(card) {
  const field = name => card.querySelector(`[name="${name}"]`)
  const includeDelivery = field('includeDelivery').checked
  return {amountOption: card.querySelector('.gift-model-grid :checked')?.value,
    amount: field('amount').valueAsNumber, method: field('method').value, email: field('email').value.trim(), includeDelivery,
    ...(includeDelivery ? {destination:{region:field('region').value, commune:field('commune').value, address:field('street').value.trim()}} : {})}
}

function renderSummary() {
  let subtotal = 0
  let shipping = 0
  let needsAddress = false
  Array.from(items.children).forEach((card, index) => {
    const item = readItem(card)
    const amount = giftAmountFor(item, amounts)
    subtotal += amount
    const shippingQuote = giftShippingFor(item, communes, provinces)
    shipping += shippingQuote?.shipping || 0
    needsAddress ||= !shippingQuote
    card.querySelector('[data-shipping-quote]').textContent = shippingQuote?.shipping ?
      `Costo estimado de despacho ${giftMoney(shippingQuote.shipping)}` : 'Completa la dirección para calcular el despacho.'
    card.querySelector('legend').textContent = `Gift card ${index + 1}`
    const remove = card.querySelector('[data-remove]')
    remove.hidden = items.children.length === 1
    remove.setAttribute('aria-label', `Quitar gift card ${index + 1}`)
    const custom = item.amountOption === 'custom'
    card.querySelector('[data-custom-amount]').hidden = !custom
    card.querySelector('[name="amount"]').disabled = !custom
    const example = amount && giftAmountExample(amount, amounts)
    card.querySelector('[data-custom-example]').textContent = example ? `Alcanza para ${example.text} de catálogo.` : `Desde ${giftMoney(amounts.minimum)}.`
    card.querySelector('[data-email-preview]').replaceChildren(node('strong', 'Un regalo hecho a tu pinta.'),
      node('p', amount ? `¡Hola! Te regalaron ${giftMoney(amount)} para comprar en Droska.` : '¡Hola! Te regalaron una gift card Droska.'),
      node('p', shippingQuote?.shipping ? `Incluye un pago separado de ${giftMoney(shippingQuote.shipping)} para el envío. Si cuesta más, pagas la diferencia.` :
        'El despacho lo pagas al hacer tu pedido.'), node('code', 'El código se libera después del pago.'))
  })
  const total = subtotal + shipping
  $('#gift-subtotal').textContent = subtotal ? giftMoney(subtotal) : '—'
  $('#gift-shipping').textContent = needsAddress ? 'Por calcular' : shipping ? giftMoney(shipping) : 'Sin agregar'
  $('#gift-total').textContent = needsAddress ? 'Por calcular' : total ? giftMoney(total) : '—'
  pay.disabled = busy || !checkoutAvailable
  add.disabled = busy || items.children.length >= GIFT_LIMIT
  return total
}

function setBusy(value) {
  busy = value
  giftDialog.setAttribute('aria-busy', String(value))
  form.setAttribute('aria-busy', String(value))
  for (const element of [items, buyer, $('#gift-back')]) element.inert = value
  pay.textContent = value ? 'Preparando el pago…' : preview ? 'Ir al pago de prueba' : 'Ir a Mercado Pago'
  renderSummary()
}

const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('')
form.oninput = () => { alert.hidden = true; renderSummary() }
form.onchange = form.oninput
add.onclick = () => addCard(true)
form.onsubmit = async event => {
  event.preventDefault()
  if (busy || !checkoutAvailable) return
  alert.hidden = true
  const email = buyer.value.trim()
  const cards = Array.from(items.children, card => {
    const item = readItem(card)
    return {...item, expectedAmount: giftAmountFor(item, amounts)}
  })
  const incomplete = cards.findIndex(item => !item.expectedAmount)
  const total = renderSummary()
  if (incomplete !== -1 || !validGiftAmount(total)) {
    alert.textContent = `Elige un monto válido por gift card, desde ${giftMoney(amounts.minimum)}.`
    alert.hidden = false
    const row = items.children[incomplete]
    const control = cards[incomplete]?.amountOption === 'custom' ? row.querySelector('[name="amount"]') : row?.querySelector('input[type="radio"]')
    control?.focus()
    return
  }
  if (!form.reportValidity()) return
  if (cards.some(item => !giftShippingFor(item, communes, provinces))) {
    alert.textContent = 'Completa la dirección para calcular el costo del despacho.'
    alert.hidden = false
    return
  }
  if (!validGiftEmail(email) || cards.some(card => card.method !== 'save' && !validGiftEmail(card.email))) {
    alert.textContent = 'Revisa el correo del comprador y de quien recibe cada gift card.'
    alert.hidden = false
    return
  }
  if (preview) {
    preview.openPayment(cards, total)
    return
  }
  const signature = JSON.stringify([email, cards, total])
  if (attempt?.signature !== signature) attempt = {signature, token: newToken()}
  setBusy(true)
  try {
    const result = await invoke({body: {action:'checkout', email, items:cards, expectedTotal:total, token:attempt.token}})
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
  const message = node('p', approved ? `${simulated ? 'Total simulado' : 'Total pagado'} ${giftMoney(result.total)}` :
    processing ? 'Los códigos aparecerán cuando Mercado Pago apruebe el cobro.' :
    retryable ? 'Puedes volver a Mercado Pago para completar la compra.' : 'Las gift cards no están disponibles mientras se revisa el pago.')
  const list = [heading, message]
  if (approved) {
    list.push(node('p', simulated ? 'Comprobante de prueba. Los códigos sirven para revisar el flujo.' :
      result.buyerEmailSent ? 'Enviamos el comprobante a tu correo.' : 'El comprobante por correo está en preparación.'))
    for (const card of result.cards) {
      const panel = node('article', '', 'gift-panel gift-receipt-card')
      panel.append(node('h4', `${card.name} · ${giftMoney(card.value)}`))
      if (card.shipping) panel.append(node('p', `Despacho pagado por separado · ${giftMoney(card.shipping)}`))
      if (card.destination) panel.append(node('p', giftAddressLabel(card.destination)))
      panel.append(node('code', card.code, 'gift-receipt-code'))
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
    receiptParams = null
    receiptQuery = ''
    receipt.replaceChildren()
    changeView('create')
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
  let nextPreview
  try {
    data = await invoke({method:'GET', timeout:4500})
  } catch (error) {
    if (!canPreview) throw error
  }
  if (canPreview && (!data?.checkoutAvailable || !data.amounts)) {
    const {createGiftCardPreview} = await import('./gift-card-preview.js')
    nextPreview = await createGiftCardPreview({supabase, amounts:data?.amounts, form, receipt, pay, alert,
      onApprove: result => showReceipt(result, null, true)})
    data = {amounts:nextPreview.amounts, checkoutAvailable:true}
  }
  return {amounts:data.amounts, checkoutAvailable:data.checkoutAvailable, preview:nextPreview}
}

function fetchCatalog() {
  catalogRequest ??= loadCatalog().finally(() => { catalogRequest = undefined })
  return catalogRequest
}

function renderCatalog(catalog) {
  ({amounts,checkoutAvailable,preview} = catalog)
  if (!amounts?.options.length) {
    form.hidden = true
    status.hidden = false
    status.textContent = 'No hay gift cards disponibles por ahora.'
    return
  }
  status.hidden = checkoutAvailable
  status.textContent = checkoutAvailable ? '' : 'El pago de gift cards no está disponible por ahora.'
  const latest = readSavedReceipt('latest')
  if (latest) {
    status.hidden = false
    status.append(' ', action('Consulta tu última compra', () => {
      history.replaceState(history.state, '', `/?compra=${encodeURIComponent(latest)}#gift-card`)
      showGiftRoute()
    }))
  }
  const notice = $('#gift-preview-notice')
  notice.hidden = !preview
  if (preview) notice.textContent = `Modo de prueba local. Los pagos y correos son simulados.${preview.usesReferencePrices ? ' Mostramos precios de referencia.' : ''}`
  pay.textContent = preview ? 'Ir al pago de prueba' : 'Ir a Mercado Pago'
  emailHelp.textContent = preview ? 'Usa un correo de ejemplo para el comprobante de prueba.' : emailHelpText
  paymentHelp.textContent = preview ? 'Los códigos de prueba aparecen al simular la aprobación.' : paymentHelpText
  if (!items.childElementCount) addCard()
  else refreshAmounts()
  form.hidden = false
}

function readSavedReceipt(key) {
  try { return localStorage.getItem(storagePrefix + key) } catch { return null }
}

function changeView(nextView) {
  if (view === 'activate' || nextView === 'activate') clearActivation()
  view = nextView
  $('#gift-paths').hidden = view !== 'paths'
  back.hidden = view === 'paths' || view === 'receipt'
  activation.hidden = view !== 'activate'
  form.hidden = true
  receipt.hidden = true
  status.hidden = true
  $('#gift-preview-notice').hidden = true
  if (view === 'activate') activationCode.focus()
  if (view !== 'create') return
  back.focus()
  status.hidden = false
  status.textContent = 'Estamos cargando los montos…'
  void fetchCatalog().then(catalog => {
    if (!giftDialog.open || view !== 'create') return
    renderCatalog(catalog)
    if (!form.hidden && document.activeElement === back) $('#gift-create-heading').focus()
  }).catch(error => {
    if (!giftDialog.open || view !== 'create') return
    status.textContent = error.message
    status.append(' ', action('Intentar nuevamente', () => changeView('create')))
  })
}

document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !giftDialog.open || view !== 'create' || form.hidden || busy) return
  const catalogSignature = catalog => JSON.stringify([catalog.amounts,catalog.checkoutAvailable,catalog.preview?.usesReferencePrices])
  let catalog
  try {
    catalog = await fetchCatalog()
  } catch { return }
  if (giftDialog.open && view === 'create' && !busy &&
      catalogSignature({amounts,checkoutAvailable,preview}) !== catalogSignature(catalog)) {
    renderCatalog(catalog)
    alert.textContent = 'Los montos de gift cards se actualizaron. Revisa tu selección antes de pagar.'
    alert.hidden = false
  }
})

function clearActivation() {
  activationRequest++
  verifiedGift = undefined
  activationStatus.textContent = ''
  delete activationStatus.dataset.tone
  activationCode.removeAttribute('aria-invalid')
  activationLookup.hidden = false
  activationResult.hidden = true
  activationSubmit.disabled = false
}
activationCode.oninput = clearActivation
$('#gift-activation-reset').onclick = () => {
  activationCode.value = ''
  clearActivation()
  activationCode.focus()
}
activation.onsubmit = async event => {
  event.preventDefault()
  clearActivation()
  const code = activationCode.value.trim().toUpperCase()
  if (!GIFT_CODE.test(code)) {
    activationCode.setAttribute('aria-invalid', 'true')
    activationStatus.dataset.tone = 'error'
    activationStatus.textContent = 'Revisa el código de tu regalo. Debe comenzar con REGALO-.'
    activationCode.focus()
    return
  }
  const request = activationRequest
  activationSubmit.disabled = true
  activationStatus.textContent = 'Consultando tu gift card…'
  try {
    const gift = await invoke({body:{action:'lookup', code}})
    if (request !== activationRequest) return
    verifiedGift = gift
    const shipping = gift.deliveryIncluded ? 'Esta tarjeta incluye el despacho indicado en el regalo.' : gift.shippingCredit ?
      `Despacho prepagado por separado: ${giftMoney(gift.shippingCredit)}. Si el envío cuesta más, pagas la diferencia.` : 'El despacho se paga al hacer el pedido.'
    const moveFocus = activation.contains(document.activeElement) || document.activeElement === document.body
    activationStatus.textContent = ''
    $('#gift-activation-amount').textContent = giftMoney(gift.value)
    $('#gift-activation-shipping').textContent = shipping
    activationLookup.hidden = true
    activationResult.hidden = false
    if (moveFocus) $('#gift-activation-balance').focus()
  } catch (error) {
    if (request !== activationRequest) return
    activationStatus.dataset.tone = 'error'
    activationStatus.textContent = error.message
  } finally {
    if (request === activationRequest) activationSubmit.disabled = false
  }
}
preload.onclick = () => {
  if (!verifiedGift) return
  setCartGiftCredit(verifiedGift)
  giftDialog.addEventListener('close', () => document.dispatchEvent(new Event('open-gift-cart')), {once:true})
  giftDialog.close()
}
for (const button of giftDialog.querySelectorAll('[data-gift-view]')) button.onclick = () => changeView(button.dataset.giftView)
back.onclick = () => {
  const previousPath = giftDialog.querySelector(`[data-gift-view="${view}"]`) || $('#gift-title')
  changeView('paths')
  previousPath.focus()
}

export function showGiftRoute(activationFromLink = '', preferredView = '') {
  const params = new URLSearchParams(location.search)
  const purchaseId = params.get('compra')
  const nextQuery = purchaseId ? location.search : ''
  if (receiptQuery === nextQuery && !activationFromLink && !preferredView) return
  receiptQuery = nextQuery
  receiptParams = purchaseId ? params : null
  receipt.replaceChildren()
  if (purchaseId) {
    changeView('receipt')
    const token = readSavedReceipt(purchaseId)
    status.hidden = false
    status.textContent = token ? 'Estamos consultando el estado de tu pago…' :
      'Abre esta compra en el navegador desde el que pagaste. Si el pago fue aprobado, también recibirás el comprobante por correo.'
    if (token) void checkReceipt(token, 5)
    return
  }
  if (activationFromLink) {
    activationCode.value = activationFromLink
    changeView('activate')
    activation.requestSubmit()
  } else {
    activationCode.value = cartGiftCredit()?.code || ''
    changeView(['activate', 'create'].includes(preferredView) ? preferredView : 'paths')
  }
}
giftDialog.addEventListener('close', () => {
  if (view === 'activate') clearActivation()
  if (!receiptParams) receiptQuery = undefined
})
