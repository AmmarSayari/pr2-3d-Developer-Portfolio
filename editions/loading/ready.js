const overlay = document.getElementById('arrival')
let closing = false

function localize() {
  const label = overlay.querySelector('.ls-status')
  label.lang = document.documentElement.lang
  label.textContent = label.lang === 'ar' ? 'جارٍ التحميل' : 'Loading'
}

// Wait for the first usable frame, not the offscreen galleries or idle prefetch.
export async function revealPage() {
  if (!overlay || closing) return
  closing = true
  const images = [...document.querySelectorAll('main img:not([loading="lazy"])')]
    .filter(img => img.getBoundingClientRect().top < innerHeight)
  await Promise.race([
    Promise.allSettled([...images.map(img => img.decode()), document.fonts.ready]),
    new Promise(resolve => setTimeout(resolve, 1400)),
  ])
  clearTimeout(window.arrivalTimeout)
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const center = overlay.querySelector('.ls-center')
    if (Number(getComputedStyle(center).opacity) < .1) {
      overlay.hidden = true
      return
    }
    overlay.classList.add('ls-out')
    setTimeout(() => {
      if (overlay.classList.contains('ls-out')) overlay.hidden = true
    }, 240)
  }))
}

export function waitingForSection() {
  const timer = setTimeout(() => {
    if (!overlay || !closing) return
    localize()
    overlay.className = 'ls-mini'
    overlay.hidden = false
  }, 260)
  return () => {
    clearTimeout(timer)
    if (overlay?.classList.contains('ls-mini')) overlay.hidden = true
  }
}
