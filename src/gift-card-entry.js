const giftHash = '#gift-card'
let gift

async function syncGiftDialog(opener = document.activeElement, preferredView) {
  const activationCode = /^#regalo=(REGALO-[0-9A-F]{24})$/.exec(location.hash)?.[1]
  if (activationCode) history.replaceState(null, '', `${location.pathname}${location.search}${giftHash}`)
  if (location.hash !== giftHash) {
    gift?.giftDialog.close()
    return
  }
  gift ??= await import('./gift-card-page.js')
  if (location.hash !== giftHash) return
  const dialog = gift.giftDialog
  if (!dialog.open) {
    dialog.showModal()
    dialog.addEventListener('close', () => {
      const restoreFocus = () => opener?.focus({preventScroll: true})
      if (location.hash === giftHash) {
        if (history.state?.giftDialogEntry) {
          window.addEventListener('popstate', () => requestAnimationFrame(restoreFocus), {once: true})
          history.back()
          return
        }
        const params = new URLSearchParams(location.search)
        history.replaceState(history.state, '', params.has('compra') ? location.pathname : location.pathname + location.search)
      }
      restoreFocus()
    }, {once: true})
  }
  gift.showGiftRoute(activationCode, preferredView)
}

function syncRoute() {
  void syncGiftDialog().catch(console.error)
}

window.addEventListener('hashchange', syncRoute)
document.addEventListener('click', event => {
  const link = event.target.closest('a[href="#gift-card"]')
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  if (location.hash !== giftHash) history.pushState({...history.state, giftDialogEntry: true}, '', giftHash)
  void syncGiftDialog(link, link.dataset.giftPath).catch(() => location.reload())
})
if (location.hash === giftHash || location.hash.startsWith('#regalo=')) syncRoute()
