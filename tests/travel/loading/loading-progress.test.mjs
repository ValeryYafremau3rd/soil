import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { LocationLoadingService } from '../../../src/app/services/session/LocationLoadingService.ts'
import { observeLocationLoad } from '../../../src/game/scenes/observeLocationLoad.ts'

test('each completed asset advances the bar equally and completion releases listeners', () => {
  const loading = new LocationLoadingService(0)
  const loader = Object.assign(new EventEmitter(), { totalToLoad: 4 })
  loading.begin('Center', false)
  observeLocationLoad(loader, loading)
  loader.emit('start')
  assert.equal(loading.getSnapshot().progress, 0)
  for (const progress of [0.25, 0.5, 0.75, 1]) {
    loader.emit('filecomplete')
    assert.equal(loading.getSnapshot().progress, progress)
  }
  loader.emit('complete')
  assert.equal(loader.listenerCount('filecomplete'), 0)
  assert.equal(loader.listenerCount('start'), 0)
  assert.equal(loader.listenerCount('complete'), 0)
})

test('cached empty queues finish immediately; interrupted listeners cannot update another load', () => {
  const loading = new LocationLoadingService(0)
  const loader = Object.assign(new EventEmitter(), { totalToLoad: 0 })
  loading.begin('Center', false)
  observeLocationLoad(loader, loading)
  loader.emit('complete')
  assert.equal(loading.getSnapshot().progress, 1)
  loading.ready()
  loading.finish()
  loading.begin('Factory', false)
  assert.equal(loading.getSnapshot().progress, 0)
  const dispose = observeLocationLoad(loader, loading)
  dispose()
  loader.emit('filecomplete')
  assert.equal(loading.getSnapshot().progress, 0)
})

test('progress ignores idle updates and invalid counts, and clamps the displayed fraction', () => {
  const loading = new LocationLoadingService(0)
  loading.updateProgress(1, 1)
  assert.equal(loading.getSnapshot().progress, 0)
  loading.begin('Factory', false)
  loading.updateProgress(2, 4)
  loading.updateProgress(NaN, 4)
  loading.updateProgress(2, -1)
  assert.equal(loading.getSnapshot().progress, 0.5)
  loading.updateProgress(10, 4)
  assert.equal(loading.getSnapshot().progress, 1)
})
