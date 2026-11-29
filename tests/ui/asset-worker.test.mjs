import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { AssetCache } from '../../scripts/asset-cache/cache.mjs'
import { assetRange } from '../../scripts/asset-cache/range.mjs'
import { assetRevision } from '../../scripts/asset-cache/plugin.mjs'

const scope = 'https://game.test/subgame/'
const options = { timeoutMs: 1000, concurrency: 2 }

/** Build isolated browser storage and restore mocked globals after each case. */
function setup(t, replies = {}) {
  const saved = { caches: globalThis.caches, fetch: globalThis.fetch }
  const stored = new Map()
  const visits = []
  const cache = {
    match: async key => stored.get(String(key))?.clone(),
    put: async (key, response) => { stored.set(String(key), response.clone()) },
    keys: async () => [...stored.keys()].map(url => ({ url })),
    delete: async key => stored.delete(key.url),
  }
  globalThis.caches = { open: async () => cache }
  globalThis.fetch = async (url, init) => {
    visits.push({ url, init })
    return replies[url]?.() ?? new Response(`contents:${url}`)
  }
  t.after(() => Object.assign(globalThis, saved))
  return { stored, visits, cache }
}

test('worker caches deduplicate simultaneous reads and reuse unchanged deployment assets', async t => {
  const s = setup(t)
  const url = `${scope}assets/hero.png`
  const first = new AssetCache(scope, { 'assets/hero.png': 'same' }, options)
  const responses = await Promise.all([first.read(url), first.read(url)])
  assert.equal(s.visits.length, 1)
  assert.equal(await responses[0].text(), await responses[1].text())
  const next = new AssetCache(scope, { 'assets/hero.png': 'same' }, options)
  await next.read(url)
  assert.equal(s.visits.length, 1)
  assert.equal(s.visits[0].init.cache, 'no-cache')
  assert.equal(s.visits[0].init.priority, 'auto')
})

test('changed revisions download again; activation removes only obsolete entries', async t => {
  const s = setup(t)
  const first = new AssetCache(scope, { 'a.png': 'old', 'b.png': 'same' }, options)
  await first.read(`${scope}a.png`)
  await first.read(`${scope}b.png`)
  const next = new AssetCache(scope, { 'a.png': 'new', 'b.png': 'same' }, options)
  await next.read(`${scope}a.png`)
  await next.read(`${scope}b.png`)
  assert.equal(s.visits.length, 3)
  assert.equal(s.stored.size, 3)
  await next.prune()
  assert.equal(s.stored.size, 2)
  assert.equal([...s.stored.keys()].some(key => key.includes('__revision=old')), false)
})

test('HTTP errors, partial responses and denied storage never poison the cache', async t => {
  const url = `${scope}audio.mp3`
  const s = setup(t, { [url]: () => new Response('missing', { status: 404 }) })
  const assets = new AssetCache(scope, { 'audio.mp3': 'v1' }, options)
  assert.equal((await assets.read(url)).status, 404)
  assert.equal(s.stored.size, 0)
  globalThis.fetch = async () => new Response('partial', { status: 206 })
  await assets.read(url)
  assert.equal(s.stored.size, 0)
  globalThis.caches.open = async () => { throw new Error('Storage denied') }
  globalThis.fetch = async () => new Response('complete')
  assert.equal(await (await assets.read(url)).text(), 'complete')
  await assets.prune()
})

test('failed requests can retry and stalled downloads respect the authored timeout', async t => {
  setup(t)
  const assets = new AssetCache(scope, { 'a.png': 'v1' }, { timeoutMs: 10 })
  globalThis.fetch = async (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
  const keepAlive = setTimeout(() => {}, 1000)
  try {
    await assert.rejects(assets.read(`${scope}a.png`), { name: 'TimeoutError' })
  } finally { clearTimeout(keepAlive) }
  globalThis.fetch = async () => new Response('recovered')
  assert.equal(await (await assets.read(`${scope}a.png`)).text(), 'recovered')
})

test('cached audio supports explicit, suffix, open and invalid byte ranges', async () => {
  for (const [range, body, contentRange] of [
    ['bytes=2-4', '234', 'bytes 2-4/10'],
    ['bytes=-3', '789', 'bytes 7-9/10'],
    ['bytes=7-', '789', 'bytes 7-9/10'],
  ]) {
    const response = await assetRange(new Response('0123456789'), range)
    assert.equal(response.status, 206)
    assert.equal(await response.text(), body)
    assert.equal(response.headers.get('Content-Range'), contentRange)
  }
  const invalid = await assetRange(new Response('123'), 'bytes=10-20')
  assert.equal(invalid.status, 416)
  assert.equal(invalid.headers.get('Content-Range'), 'bytes */3')
  assert.equal(await assetRange(new Response('123'), 'bytes=0-1,2-3'), null)
})

test('installation caches only the shell; bulk warmup limits concurrency and survives failures', async t => {
  const s = setup(t)
  const handlers = {}
  const manifest = { 'index.html': 'v1', 'app.js': 'v1', 'style.css': 'v1',
    'a.png': 'v1', 'missing.png': 'v1', 'audio.mp3': 'v1' }
  runInNewContext(readFileSync('scripts/asset-cache/worker.mjs', 'utf8'), {
    self: { registration: { scope }, clients: { claim: async () => {} },
      addEventListener: (name, handler) => { handlers[name] = handler } },
    manifest, warmupOptions: options, AssetCache, assetRange, URL, Promise, fetch,
  })
  let pending
  const progress = []
  const waitUntil = promise => { pending = promise }
  handlers.install({ waitUntil })
  await pending
  assert.equal(s.visits.length, 3)
  assert.equal(s.visits.some(visit => visit.url.endsWith('.png')), false)
  let active = 0
  let peak = 0
  globalThis.fetch = async (url, init) => {
    assert.equal(init.priority, 'low')
    peak = Math.max(peak, ++active)
    await new Promise(resolve => setTimeout(resolve, 5))
    active--
    if (url.endsWith('missing.png')) throw new Error('unavailable')
    return new Response('asset')
  }
  handlers.message({ data: { type: 'warm-assets', ...options }, waitUntil,
    ports: [{ postMessage: state => progress.push({ ...state }), close() {} }] })
  await pending
  assert.equal(peak, 2)
  assert.equal(s.stored.size, 5)
  assert.deepEqual(progress.at(0), { active: true, completed: 0, total: 6, failed: 0 })
  assert.deepEqual(progress.at(-1), { active: false, completed: 5, total: 6, failed: 1 })
})

test('content revisions change with bytes and remain stable across deployment names', () => {
  assert.equal(assetRevision('same bytes'), assetRevision(Buffer.from('same bytes')))
  assert.notEqual(assetRevision('old'), assetRevision('new'))
})
