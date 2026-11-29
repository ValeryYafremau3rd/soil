import test from 'node:test'
import assert from 'node:assert/strict'
import { worldHintAnchor, setWorldHintStackTop } from '../../src/game/rendering/hints/worldHintAnchor.ts'

test('prompt anchors expose the whole Enter stack top without changing prompt geometry', () => {
  const scene = {}
  const hint = { scene, active: true, visible: true, text: 'Enter · Open container',
    getBounds: () => ({ left: 10, right: 210, top: 100, height: 24 }) }
  assert.equal(worldHintAnchor(hint).stackTop, 100)
  setWorldHintStackTop(scene, 40)
  assert.deepEqual(worldHintAnchor(hint), { left: 10, right: 210, top: 100, height: 24, stackTop: 40 })
  assert.equal(worldHintAnchor({ ...hint, scene: {} }).stackTop, 100)
  setWorldHintStackTop(scene, undefined)
  assert.equal(worldHintAnchor(hint).stackTop, 100)
})

test('only current Enter prompts provide nearby clearance anchors', () => {
  const hint = { scene: {}, active: true, visible: true, text: 'Enter · Talk to Zofia',
    getBounds: () => ({ left: 10, right: 210, top: 100, height: 24 }) }
  assert.ok(worldHintAnchor(hint))
  assert.equal(worldHintAnchor({ ...hint, visible: false }), undefined)
  assert.equal(worldHintAnchor({ ...hint, active: false }), undefined)
  assert.equal(worldHintAnchor({ ...hint, text: 'First Steps' }), undefined)
})
