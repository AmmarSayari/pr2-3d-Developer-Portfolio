import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {editions} from '../src/editions.js'

for (const {id} of editions) {
  test(id + ': sound starts enabled and yields to media and background tabs', async t => {
    const html = readFileSync('editions/' + id + '/index.html', 'utf8')
    assert.equal(html.split('id="' + id + '-sound"').length, 2)
    assert.ok(html.includes(id + '-sound" type="button" aria-label="Sound" aria-pressed="true"'))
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
      constructor() { contexts++; this.state = 'running' }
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
    assert.equal(contexts, 1)
    assert.equal(button['aria-pressed'], 'true')
    assert.deepEqual(calls, [true])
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
    assert.equal(button['aria-pressed'], 'false')
    soundTravel('projects', 800)
    doc.dispatchEvent(new Event('pointerdown'))
    assert.equal(contexts, 1)
    assert.deepEqual(calls, [true, [0.9, 'experience'], false, true, false])
    button.dispatchEvent(new Event('click'))
    assert.equal(calls.at(-1), true)
  })
}

test('blocked autoplay retries inside a chapter, respects first-tap mute and never queues effects', async t => {
  const button = Object.assign(new EventTarget(), {
    setAttribute(name, value) { this[name] = value },
    toggleAttribute(name, value) { this[name] = value },
  })
  const chapter = Object.assign(new EventTarget(), {
    documentElement: {style: {setProperty() {}}},
    querySelectorAll: () => [],
  })
  const doc = Object.assign(new EventTarget(), {
    documentElement: {dataset: {edition: 'arcade'}},
    getElementById: () => button,
    querySelector: () => ({contentDocument: chapter}),
  })
  let allowed = false, attempts = 0
  class AudioContext {
    state = 'suspended'
    async resume() {
      attempts++
      if (!allowed) throw new DOMException('Tap required', 'NotAllowedError')
      this.state = 'running'
      queueMicrotask(() => this.onstatechange())
    }
  }
  class MutationObserver { observe() {} disconnect() {} }
  Object.assign(globalThis, {document: doc, window: {AudioContext}, MutationObserver})
  t.after(() => {
    delete globalThis.document
    delete globalThis.window
    delete globalThis.MutationObserver
  })
  const {initSound, soundTravel} = await import('../editions/sound.js?blocked')
  const calls = []
  initSound(() => ({
    fade: on => calls.push(on),
    destination: name => calls.push(name),
    flight: () => calls.push('flight'),
  }))
  await Promise.resolve()
  assert.equal(button['aria-pressed'], 'true')
  assert.equal(button['data-waiting'], true)
  assert.equal(attempts, 1)
  const tapMute = new Event('pointerup')
  tapMute.composedPath = () => [button, doc]
  doc.dispatchEvent(tapMute)
  button.dispatchEvent(new Event('click'))
  soundTravel('education', 700)
  doc.documentElement.dataset.chapter = 'education'
  chapter.dispatchEvent(new Event('touchend'))
  assert.equal(attempts, 1)
  assert.equal(button['aria-pressed'], 'false')
  assert.deepEqual(calls, [])
  button.dispatchEvent(new Event('click'))
  await Promise.resolve()
  allowed = true
  chapter.dispatchEvent(new Event('touchend'))
  await Promise.resolve()
  assert.equal(button['data-waiting'], false)
  assert.deepEqual(calls, ['education', true])
})
