import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { addLoadingScreen } from '../editions/loading/screen.js'
import { editions } from '../src/editions.js'

function page(id) {
  const path = '/editions/' + id + '/index.html'
  return addLoadingScreen(readFileSync('.' + path, 'utf8'), path)
}

for (const {id, name} of editions) {
  test(id + ' inlines just its own artwork before blocking styles or app content', () => {
    const html = page(id)
    const overlay = html.split('<body>')[1].split('<script>')[0]
    assert.ok(overlay.includes('data-theme="' + id + '"'))
    assert.ok(overlay.includes('<strong>' + name + '</strong>'))
    assert.ok(overlay.includes('<svg'))
    assert.doesNotMatch(overlay, /<(?:img|link|script)\b/)
    assert.ok(html.includes('prefers-reduced-motion:reduce'))
    assert.doesNotMatch(html.split('<body>')[0], /rel="stylesheet"/)
  })
}

test('shared chapters have no independent splash', () => {
  const chapters = readFileSync('editions/chapters.html','utf8')
  assert.equal(addLoadingScreen(chapters, '/editions/chapters.html'), chapters)
})

test('startup handles Arabic or blocked storage and offers a retry on network failure', () => {
  const code = page('horizon').split('<script>')[1].split('</script>')[0]
  for (const ar of [true, false]) {
    let retry, timeout
    const label = { lang:'en', replaceChildren: node => { retry = node } }
    runInNewContext(code, {
      window:{}, location:{href:'https://amar9dev.com/'},
      localStorage:{getItem(){if (ar) return 'ar'; throw Error('private mode')}},
      document:{getElementById:()=>({querySelector:()=>label}), createElement:()=>({})},
      setTimeout: fn => {timeout=fn},
    })
    assert.equal(label.lang, ar ? 'ar' : 'en')
    timeout()
    assert.equal(retry.textContent, ar ? 'إعادة المحاولة' : 'Reload page')
  }
})
