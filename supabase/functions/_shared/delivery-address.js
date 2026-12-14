export const chileRegionIds = {
  'Arica y Parinacota': '15', 'Tarapacá': '01', 'Antofagasta': '02', 'Atacama': '03',
  'Coquimbo': '04', 'Valparaíso': '05', 'Metropolitana de Santiago': '13', 'O’Higgins': '06',
  'Maule': '07', 'Ñuble': '16', 'Biobío': '08', 'La Araucanía': '09',
  'Los Ríos': '14', 'Los Lagos': '10', 'Aysén': '11', 'Magallanes': '12',
}
export const chileRegions = Object.keys(chileRegionIds)
export const GIFT_MESSAGE_LIMIT = 240
const placeText = value => String(value || '').trim().replace(/’/g, "'")
export const samePlace = (a, b) => placeText(a).localeCompare(placeText(b), 'es', {sensitivity: 'base'}) === 0
export const canonicalRegion = value => chileRegions.find(region => samePlace(region, value))
export function localCommunes(region, communes, provinces) {
  const regionId = chileRegionIds[canonicalRegion(region)]
  if (!regionId) return []
  const ids = new Set(provinces.filter(province => province.regionId === regionId).map(province => province.id))
  return communes.filter(commune => ids.has(commune.provinceId)).map(commune => commune.name)
}

export function deliveryAddress(value, communes, provinces) {
  const region = canonicalRegion(value?.region)
  const commune = localCommunes(region, communes, provinces).find(name => samePlace(name, value?.commune))
  const address = String(value?.address || '').trim()
  const addressExtra = String(value?.addressExtra || '').trim()
  const notes = String(value?.notes || '').trim()
  if (!commune || address.length < 5 || address.length > 160 || addressExtra.length > 80 || notes.length > 200) return null
  return {region, commune, address, addressExtra, notes}
}

export function giftAddress(value, communes, provinces) {
  const address = deliveryAddress(value, communes, provinces)
  const recipientName = String(value?.recipientName || '').trim()
  const recipientPhone = String(value?.recipientPhone || '').trim()
  if (!address || recipientName.length < 2 || recipientName.length > 90 || !/^\+?56\s?9(?:\s?\d){8}$/.test(recipientPhone)) return null
  return {...address, recipientName, recipientPhone}
}

export function giftAddressLabel(address) {
  return [address?.address, address?.addressExtra, address?.commune, address?.region].filter(Boolean).join(', ')
}

export function normalizeGiftMessage(value) {
  if (value == null) return ''
  if (typeof value !== 'string' || value.includes('\0')) return null
  const message = value.replace(/\r\n?/g, '\n').trim()
  return message.length <= GIFT_MESSAGE_LIMIT ? message : null
}
