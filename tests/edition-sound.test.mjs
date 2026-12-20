import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {editions} from '../src/editions.js'

for (const {id} of editions) {
  test(id + ': sound is opt-in and yields to media and background tabs', async t => {
    const html = readFileSync('editions/' + id + '/index.html', 'utf8')
    assert.equal(html.split('id="' + id + '-sound"').length, 2)
    const button = Object.assign(new EventTarget(), {
      setAttribute(name, value) { this[name] = value },
      toggleAttribute(name, value) { this[name] = value },
    })
    const video = {paused: true}
    const chapter = Object.assign(new EventTarget(), {
      documentElement: {style: {setProperty() {}}},
      querySelectorAll: () => [video],
    })
    const doc = Object.assign(id === 'base' ? chapter : new EventTarget(), {
      documentElement: {dataset: {edition: id}},
      getElementById: () => button,
      querySelector: () => id === 'base' ? null : {contentDocument: chapter},
    })
    let contexts = 0
    const calls = []
    class AudioContext {
      constructor() { contexts++ }
      async resume() {}
      async suspend() {}
    }
    class MutationObserver { observe() {} disconnect() {} }
    Object.assign(globalThis, {document: doc, window: {AudioContext}, MutationObserver})
    t.after(() => {
      delete globalThis.document
      delete globalThis.window
      delete globalThis.MutationObserver
    })
    const {initSound, soundTravel} = await import('../editions/sound.js?' + id)
    initSound(() => ({
      fade: on => calls.push(on),
      chime() {},
      flight: (seconds, hz, target) => calls.push([seconds, target]),
    }))
    assert.equal(contexts, 0)
    assert.equal(button['aria-pressed'], 'false')
    button.dispatchEvent(new Event('click'))
    soundTravel('experience', 900)
    assert.equal(button['aria-pressed'], 'true')
    video.paused = false
    chapter.dispatchEvent(new Event('play'))
    assert.equal(button['data-paused'], true)
    doc.hidden = true
    doc.dispatchEvent(new Event('visibilitychange'))
    video.paused = true
    chapter.dispatchEvent(new Event('pause'))
    assert.equal(button['data-paused'], true)
    doc.hidden = false
    doc.dispatchEvent(new Event('visibilitychange'))
    assert.equal(button['data-paused'], false)
    button.dispatchEvent(new Event('click'))
    soundTravel('projects', 800)
    assert.equal(contexts, 1)
    assert.deepEqual(calls, [true, [0.9, 'experience'], false, true, false])
  })
}
