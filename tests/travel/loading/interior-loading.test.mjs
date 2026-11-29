import assert from 'node:assert/strict'
import test from 'node:test'
import { LocationLoadingService } from '../../../src/app/services/session/LocationLoadingService.ts'
import { InteriorTransition } from '../../../src/game/locations/world/InteriorTransition.ts'

test('interior loading covers door changes, honors real-time fades and rejects duplicate actions', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 })
  const loading = new LocationLoadingService(600, 3000)
  const transition = new InteriorTransition(loading)
  let changes = 0
  assert.equal(transition.start('Apartment 21', 500, () => { changes++ }), true)
  assert.equal(transition.start('Other room', 1000, () => { changes++ }), false)
  assert.equal(loading.fadeMs, 250)
  t.mock.timers.tick(249)
  assert.equal(changes, 0)
  assert.equal(loading.getSnapshot().phase, 'fade-out')
  t.mock.timers.tick(1)
  assert.equal(changes, 1)
  assert.equal(loading.getSnapshot().phase, 'fade-in')
  t.mock.timers.tick(249)
  assert.equal(loading.getSnapshot().phase, 'fade-in')
  t.mock.timers.tick(1)
  assert.equal(loading.getSnapshot().phase, 'idle')
  assert.equal(changes, 1)
  loading.begin('Factory')
  assert.equal(loading.fadeMs, 600)
  assert.equal(loading.remainingMs, 3000)
})

test('scene shutdown cancels a door action before it can change the world', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 })
  const loading = new LocationLoadingService(600, 3000)
  const transition = new InteriorTransition(loading)
  let changes = 0
  transition.start('Shop', 1000, () => { changes++ })
  transition.destroy()
  t.mock.timers.tick(5000)
  assert.equal(changes, 0)
  assert.equal(loading.getSnapshot().phase, 'fade-out')
  assert.equal(transition.start('Bar', 1000, () => { changes++ }), false)
})

test('shutdown after covering cannot finish a replacement loading cycle', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 })
  const loading = new LocationLoadingService(600, 3000)
  const transition = new InteriorTransition(loading)
  transition.start('Shop', 1000, () => {})
  t.mock.timers.tick(500)
  transition.destroy()
  loading.ready()
  loading.finish()
  loading.begin('Factory')
  t.mock.timers.tick(5000)
  assert.deepEqual(loading.getSnapshot(), {
    phase: 'fade-out', locationName: 'Factory', progress: 0,
  })
})
