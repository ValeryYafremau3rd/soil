import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { content } from '../helpers/content.mjs'

test('Topa crops fit the replacement sheet and prepared canvas without clipping poses', () => {
  const definition = content().patrols.types.fly
  const png = readFileSync(new URL(`../../public/${definition.path}`, import.meta.url))
  const width = png.readUInt32BE(16)
  const height = png.readUInt32BE(20)
  assert.equal(definition.referenceWidth, width)
  const groups = [definition.idleSteps,
    ...['walk', 'run', 'attack', 'death'].map(action => definition[action].steps)]

  for (const frames of groups) for (const frame of frames) {
    assert.ok(frame.x >= 0 && frame.y >= 0)
    assert.ok(frame.x + frame.width <= width && frame.y + frame.height <= height)
    const left = definition.frameSize.width / 2 - frame.anchorX
    const top = definition.frameSize.height - frame.anchorY
    assert.ok(left >= 0 && left + frame.width <= definition.frameSize.width)
    assert.ok(top >= 0 && frame.height - frame.anchorY <= 3)
    for (const mask of frame.excludeRegions ?? []) {
      assert.ok(mask.x >= 0 && mask.y >= 0)
      assert.ok(mask.x + mask.width <= frame.width && mask.y + mask.height <= frame.height)
    }
  }
})
