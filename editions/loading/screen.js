import { readFileSync } from 'node:fs'
import { editions } from '../../src/editions.js'
import { illustration } from './art.js'

const css = readFileSync(new URL('./loading.css', import.meta.url), 'utf8')

// Inline the first screen ahead of the site's CSS and deferred modules.
// No image, external font or JavaScript bundle is required for first paint.
export function addLoadingScreen(html, path) {
  const edition = editions.find(({ id }) => path.endsWith('/' + id + '/index.html'))
  if (!edition) return html

  const styles = []
  const page = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*>/gi, tag => {
    styles.push(tag)
    return ''
  })
  const overlay = `<div id="arrival" data-theme="${edition.id}" role="status" aria-live="polite">
    <div class="ls-center">
      ${illustration(edition.id)}
      <strong>${edition.name}</strong>
      <span class="ls-track" aria-hidden="true"></span>
      <span class="ls-status" lang="en">Loading</span>
    </div>
  </div>
  <script>
    (() => {
      const overlay = document.getElementById('arrival')
      const label = overlay.querySelector('.ls-status')
      try {
        if (localStorage.getItem('amar9dev.portfolio.language.v1') === 'ar') {
          label.lang = 'ar'
          label.textContent = 'جارٍ التحميل'
        }
      } catch {}
      // A failed bundle must never leave an endless, unresponsive splash.
      window.arrivalTimeout = setTimeout(() => {
        const retry = document.createElement('a')
        retry.href = location.href
        retry.onclick = e => { e.preventDefault(); location.reload() }
        retry.textContent = label.lang === 'ar' ? 'إعادة المحاولة' : 'Reload page'
        label.replaceChildren(retry)
      }, 15000)
    })()
  </script>`
  return page.replace('</head>', `<style>${css}</style><noscript><style>#arrival{display:none}</style></noscript></head>`)
    .replace('<body>', () => '<body>' + overlay + styles.join(''))
}
