import {deliveryAddress, giftAddress, samePlace} from './delivery-address.js'
import {bodyCommerceReady, canonicalModelCode, normalizeVariantRows, variantPriceForPurchase} from './variant-selection.js'
import {normalizePrintPrices} from './print-pricing.js'
import {quoteShipping} from './shipping.js'

export const GIFT_LIMIT = 4
export const GIFT_CODE = /^REGALO-[0-9A-F]{24}$/
export const GIFT_MODELS = {
  basic: 'Polera clásica', woman: 'Polera mujer', over: 'Polera oversize', kid: 'Polera infantil', tote: 'Totebag',
}
export const GIFT_METHODS = ['auto', 'manual', 'save']
export const GIFT_MAX_AMOUNT = 2147483647
export const validGiftEmail = value => typeof value === 'string' && value.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value)
export const validGiftAmount = value => Number.isSafeInteger(value) && value > 0 && value <= GIFT_MAX_AMOUNT

export function giftAmountConfig(rows) {
  const names = {...GIFT_MODELS, ...(bodyCommerceReady ? {body:'Body bebé'} : {})}
  const variants = normalizeVariantRows(rows).filter(variant => validGiftAmount(variant.priceClp) && Object.hasOwn(names, variant.modelCode))
  if (!variants.length) return {minimum: 0, options: []}
  const products = Object.entries(names).flatMap(([model, name]) => {
    const prices = variants.filter(variant => variant.modelCode === model).map(variant => variant.priceClp)
    return prices.length ? [{model, name, value: Math.min(...prices), maxValue: Math.max(...prices)}] : []
  })
  const minimum = Math.min(...products.map(product => product.value))
  const suggestions = [
    {id:'tote', model:'tote', label:'Regala una tote'},
    {id:'kid', model:'kid', label:'Regala una polera de niño', highest:true},
    {id:'catalog', model:'basic', label:'Regala una polera de adulto'},
    {id:'oversize', model:'over', label:'Alcanza para una polera oversize'},
    {id:'basic-pair', model:'basic', label:'Alcanza para 2 poleras clásicas', quantity:2},
    {id:'oversize-pair', model:'over', label:'Alcanza para 2 poleras oversize', quantity:2},
  ]
  const options = suggestions.flatMap(({id, model, label, highest, quantity = 1}) => {
    const product = products.find(item => item.model === model)
    if (!product) return []
    const value = quantity * (highest ? product.maxValue : product.value)
    return validGiftAmount(value) ? [{id, model, label, value, from: !highest && product.maxValue > product.value}] : []
  })
  if (!options.some(option => option.value === minimum)) options.push({id:'minimum', value:minimum})
  options.sort((first, second) => first.value - second.value)
  return {minimum, options, products}
}

export function giftAmountExample(value, config) {
  const products = config?.products || []
  const basic = products.find(product => product.model === 'basic')
  const oversize = products.find(product => product.model === 'over')
  if (oversize && value >= 2 * oversize.value) return {model:'over', text:'2 poleras oversize'}
  if (basic && value >= 2 * basic.value) return {model:'basic', text:'2 poleras clásicas'}
  const example = products.filter(product => product.value <= value).sort((first, second) => second.value - first.value)[0]
  if (basic?.value === example?.value && basic) return {model:'basic', text:'una polera clásica'}
  return example ? {model:example.model, text:`${example.model === 'body' ? 'un' : 'una'} ${example.name.toLowerCase()}`} : null
}

export function giftAmountFor(item, config) {
  if (!config?.minimum) return 0
  const option = item?.amountOption
  const value = option === 'custom' ? item.amount : option === 'minimum' ? config.minimum : config.options.find(candidate => candidate.id === option)?.value
  return validGiftAmount(value) && value >= config.minimum ? value : 0
}

export function giftShippingFor(item, communes, provinces) {
  if (item?.includeDelivery !== true) return {shipping: 0}
  const destination = deliveryAddress(item.destination, communes, provinces)
  if (!destination) return null
  return {destination, shipping: quoteShipping('delivery', destination.region).amount}
}

export function giftProducts(rows, settings) {
  const frontPrint = normalizePrintPrices(settings).front_large_clp
  const variants = normalizeVariantRows(rows)
  return Object.entries(GIFT_MODELS).flatMap(([model, name]) => {
    const prices = variants.filter(variant => variant.modelCode === model).map(variant =>
      Math.max(variant.priceClp, variantPriceForPurchase(variant, true) + (model === 'tote' ? 0 : frontPrint)),
    )
    const value = Math.max(0, ...prices)
    return value > 0 ? [{model, name, value}] : []
  })
}

export function quoteGiftCards(items, products, communes, provinces, amounts) {
  if (!Array.isArray(items) || items.length < 1 || items.length > GIFT_LIMIT) return null
  const lines = []
  for (const item of items) {
    const method = item?.method
    const email = method === 'save' ? '' : String(item?.email || '').trim()
    if (!GIFT_METHODS.includes(method) || (method !== 'save' && !validGiftEmail(email))) return null
    if (item.amountOption) {
      const value = giftAmountFor(item, amounts)
      const shipping = giftShippingFor(item, communes, provinces)
      if (!value || !shipping || (item.expectedAmount !== undefined && item.expectedAmount !== value)) return null
      lines.push({kind: 'amount', name: 'Gift card Droska', value, ...shipping, method, email})
      continue
    }
    const product = products.find(product => product.model === item.model)
    const destination = giftAddress(item.destination, communes, provinces)
    if (!product || !destination) return null
    lines.push({...product, destination, shipping: quoteShipping('delivery', destination.region).amount, method, email})
  }
  const subtotal = lines.reduce((sum, line) => sum + line.value, 0)
  const shipping = lines.reduce((sum, line) => sum + line.shipping, 0)
  if (!validGiftAmount(subtotal + shipping)) return null
  return {
    lines,
    subtotal, shipping, total: subtotal + shipping,
  }
}

export function giftCheckoutProblem(line, {items, subtotal, fulfillment, shippingAddress}) {
  if (!Number.isSafeInteger(subtotal) || subtotal <= 0) return 'Revisa el precio de los productos de tu pedido.'
  if (line.kind === 'amount') return ''
  if (!Array.isArray(items) || items.length !== 1 || items[0]?.quantity !== 1 || canonicalModelCode(items[0].modelCode) !== line.model)
    return `Este regalo cubre una unidad de ${line.name}. Deja solo ese producto en el carro.`
  if (fulfillment !== 'delivery') return 'Elige despacho a domicilio para canjear tu gift card.'
  if (!['region', 'commune', 'address', 'addressExtra'].every(field =>
    samePlace(line.destination[field], shippingAddress?.[field])))
    return 'Elige despacho y usa la dirección indicada en tu gift card.'
  return ''
}

export function priceGiftRedemption(line, subtotal, fulfillment, region, quantity) {
  const shipping = line.kind === 'amount' ? quoteShipping(fulfillment, region, quantity).amount : line.shipping
  const discount = line.kind === 'amount' ? Math.min(subtotal, line.value) + Math.min(shipping, line.shipping) : Math.min(subtotal + shipping, line.value + line.shipping)
  return {shipping, discount, total: subtotal + shipping - discount}
}
