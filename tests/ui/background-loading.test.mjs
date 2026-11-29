import assert from 'node:assert/strict'
import test from 'node:test'
import { AssetLoadingService } from '../../src/app/services/session/AssetLoadingService.ts'
import { startWorkerWarmup } from '../../src/platform/assets/progress/startWorkerWarmup.ts'

test('worker progress crosses a private channel into the observable page loading owner', async () => {
  const original = globalThis.window
  const page = new EventTarget()
  globalThis.window = page
  const loading = new AssetLoadingService()
  const observed = []
  let complete
  const finished = new Promise(resolve => { complete = resolve })
  const unsubscribe = loading.subscribe(() => {
    observed.push(loading.getSnapshot())
    if (!loading.getSnapshot().active) complete()
  })
  try {
    startWorkerWarmup({ postMessage(message, [port]) {
      assert.equal(message.type, 'warm-assets')
      port.postMessage({ active: true, completed: 1, total: 2, failed: 0 })
      port.postMessage({ active: false, completed: 2, total: 2, failed: 0 })
      port.close()
    } }, { concurrency: 1, timeoutMs: 1000 }, loading.update)
    await finished
    assert.deepEqual(observed, [
      { active: true, completed: 1, total: 2, failed: 0 },
      { active: false, completed: 2, total: 2, failed: 0 },
    ])
  } finally {
    unsubscribe()
    globalThis.window = original
  }
})
