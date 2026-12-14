import {giftAddress, samePlace} from './delivery-address.js'
import {canonicalModelCode, normalizeVariantRows, variantPriceForPurchase} from './variant-selection.js'
import {normalizePrintPrices} from './print-pricing.js'
import {quoteShipping} from './shipping.js'

export const GIFT_LIMIT = 4
export const GIFT_CODE = /^REGALO-[0-9A-F]{24}$/
export const GIFT_MODELS = {
  basic: 'Polera clásica', woman: 'Polera mujer', over: 'Polera oversize', kid: 'Polera infantil', tote: 'Totebag',
}
export const GIFT_METHODS = ['auto', 'manual', 'save']
export const validGiftEmail = value => typeof value === 'string' && value.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value)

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

export function quoteGiftCards(items, products, communes, provinces) {
  if (!Array.isArray(items) || items.length < 1 || items.length > GIFT_LIMIT) return null
  const lines = []
  for (const item of items) {
    const product = products.find(product => product.model === item?.model)
    const destination = giftAddress(item?.destination, communes, provinces)
    const method = item?.method
    const email = method === 'save' ? '' : String(item?.email || '').trim()
    if (!product || !destination || !GIFT_METHODS.includes(method) || (method !== 'save' && !validGiftEmail(email))) return null
    lines.push({...product, destination, shipping: quoteShipping('delivery', destination.region).amount, method, email})
  }
  return {
    lines,
    subtotal: lines.reduce((sum, line) => sum + line.value, 0),
    shipping: lines.reduce((sum, line) => sum + line.shipping, 0),
    total: lines.reduce((sum, line) => sum + line.value + line.shipping, 0),
  }
}

export function giftCheckoutProblem(line, {items, subtotal, fulfillment, shippingAddress}) {
  if (!Array.isArray(items) || items.length !== 1 || items[0]?.quantity !== 1 || canonicalModelCode(items[0].modelCode) !== line.model)
    return `Este regalo cubre una unidad de ${line.name}. Deja solo ese producto en el carro.`
  if (fulfillment !== 'delivery' || !['region', 'commune', 'address', 'addressExtra'].every(field =>
    samePlace(line.destination[field], shippingAddress?.[field])))
    return 'Elige despacho y usa la dirección indicada en tu gift card.'
  if (!Number.isSafeInteger(subtotal) || subtotal <= 0 || subtotal > line.value)
    return 'Esta configuración supera lo cubierto por el regalo. Prueba con un solo estampado frontal y sin extras.'
  return ''
}
