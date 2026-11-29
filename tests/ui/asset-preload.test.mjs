import assert from 'node:assert/strict'
import test from 'node:test'
import { warmAssetCache, downloadAsset } from '../../src/platform/assets/warmAssetCache.ts'
import { ImagePreloader } from '../../src/platform/assets/ImagePreloader.ts'

test('background progress counts unique successful assets equally and reports completion', async () => {
  const snapshots = []
  let release
  const stalled = new Promise(resolve => { release = resolve })
  const pending = warmAssetCache(['first', 'second', 'first'],
    { concurrency: 1, timeoutMs: 1000 }, new AbortController().signal,
    async url => { if (url === 'second') await stalled }, state => snapshots.push(state))
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(snapshots.at(-1), { active: true, completed: 1, total: 2, failed: 0 })
  release()
  await pending
  assert.deepEqual(snapshots.at(-1), { active: false, completed: 2, total: 2, failed: 0 })
})

test('failed background assets never count as successfully loaded', async () => {
  const snapshots = []
  await warmAssetCache(['missing', 'ready'], { concurrency: 1, timeoutMs: 1000 },
    new AbortController().signal, async url => { if (url === 'missing') throw Error('404') },
    state => snapshots.push(state))
  assert.deepEqual(snapshots.at(-1), { active: false, completed: 1, total: 2, failed: 1 })
})

test('background preload deduplicates files, limits concurrency and survives failures', async () => {
  const visited = []
  let active = 0
  let peak = 0
  const download = async url => {
    visited.push(url)
    peak = Math.max(peak, ++active)
    await new Promise(resolve => setTimeout(resolve, 5))
    active--
    if (url === 'missing') throw new Error('404')
  }
  await warmAssetCache(['image', 'missing', 'image', 'music', 'last'],
    { concurrency: 2, timeoutMs: 1000 }, new AbortController().signal, download)
  assert.deepEqual(visited, ['image', 'missing', 'music', 'last'])
  assert.equal(peak, 2)
})

test('page cancellation aborts active work and skips queued assets', async () => {
  const controller = new AbortController()
  const visited = []
  const download = async (url, signal) => {
    visited.push(url)
    const cancelled = new Promise(resolve => signal.addEventListener('abort', resolve,
      { once: true }))
    controller.abort()
    await cancelled
  }
  await warmAssetCache(['image', 'queued'], { concurrency: 1, timeoutMs: 1000 },
    controller.signal, download)
  assert.deepEqual(visited, ['image'])
})

test('a stalled download times out and the queue continues', async () => {
  const visited = []
  const keepAlive = setTimeout(() => {}, 1000)
  try {
    await warmAssetCache(['stalled', 'next'], { concurrency: 1, timeoutMs: 10 },
      new AbortController().signal, async (url, signal) => {
        visited.push(url)
        if (url === 'stalled') await new Promise(resolve =>
          signal.addEventListener('abort', resolve, { once: true }))
      })
    assert.deepEqual(visited, ['stalled', 'next'])
  } finally {
    clearTimeout(keepAlive)
  }
})

test('browser downloader consumes the complete response with low cache priority', async () => {
  const original = globalThis.fetch
  let consumed = false
  const controller = new AbortController()
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/assets/image.png')
    assert.equal(options.cache, 'force-cache')
    assert.equal(options.priority, 'low')
    assert.equal(options.signal, controller.signal)
    return { ok: true, arrayBuffer: async () => { consumed = true } }
  }
  try {
    await downloadAsset('/assets/image.png', controller.signal)
    assert.equal(consumed, true)
  } finally {
    globalThis.fetch = original
  }
})

test('image preload releases failed requests and allows a later retry', async () => {
  const original = globalThis.Image
  const instances = []
  globalThis.Image = class {
    constructor() { instances.push(this) }
    removeAttribute() { this.removed = true }
  }
  try {
    const images = new ImagePreloader()
    const controller = new AbortController()
    const failed = images.download('/image.png', controller.signal)
    instances[0].onerror()
    await assert.rejects(failed, /Image preload failed/)
    assert.equal(instances[0].removed, true)

    const retry = images.download('/image.png', controller.signal)
    instances[1].onload()
    await retry
    assert.equal(instances[1].src, '/image.png')
    assert.equal(instances[1].removed, undefined)
    assert.equal(instances[1].onerror, null)
  } finally {
    globalThis.Image = original
  }
})

test('cancelling image preload releases its request and event handlers', async () => {
  const original = globalThis.Image
  let image
  globalThis.Image = class {
    constructor() { image = this }
    removeAttribute() { this.removed = true }
  }
  try {
    const controller = new AbortController()
    const pending = new ImagePreloader().download('/image.png', controller.signal)
    controller.abort()
    await assert.rejects(pending, { name: 'AbortError' })
    assert.equal(image.removed, true)
    assert.equal(image.onload, null)
    assert.equal(image.onerror, null)
  } finally {
    globalThis.Image = original
  }
})
