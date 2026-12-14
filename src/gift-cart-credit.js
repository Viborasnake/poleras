import {GIFT_CODE, validGiftAmount} from '../supabase/functions/_shared/gift-card.js'

const storageKey = 'droska-cart-gift'
let inMemory

export function cartGiftCredit() {
  if (inMemory !== undefined) return inMemory
  try {
    const gift = JSON.parse(sessionStorage.getItem(storageKey))
    return GIFT_CODE.test(gift?.code) && validGiftAmount(gift?.value) ? gift : null
  } catch { return null }
}

export function setCartGiftCredit(gift) {
  inMemory = gift
  try {
    if (gift) sessionStorage.setItem(storageKey, JSON.stringify(gift))
    else sessionStorage.removeItem(storageKey)
  } catch {}
  document.dispatchEvent(new Event('cart-gift-change'))
}
