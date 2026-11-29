import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { content } from '../../helpers/content.mjs'
import { contentContext } from '../../../src/app/content/validation/context.ts'
import { validateStoryPlacement } from '../../../src/app/content/validation/presentation/validateStoryPlacement.ts'

test('all story points fit their district image or declared building floor', () => {
  const data = content()
  const context = contentContext(data)
  for (const point of data.story.interactions) {
    assert.doesNotThrow(() => validateStoryPlacement(point, context), point.id)
    if (point.buildingId) continue

    const location = data.locations.find(location => location.id === point.locationId)
    const image = readFileSync(new URL(`../../../public/${location.background.path}`, import.meta.url))
    const width = image.readUInt32BE(16) / image.readUInt32BE(20)
      * location.background.height * (location.background.scale ?? 1)
    assert.ok(point.x >= 0 && point.x <= width, `${point.id} outside district`)
  }
})

test('story placement rejects invalid floors, horizontal bounds and orphan indoor context', () => {
  const data = content()
  const context = contentContext(data)
  const point = data.story.interactions.find(point => point.id === 'factory-locker')
  assert.throws(() => validateStoryPlacement({ ...point, floor: 99 }, context), /unknown floor/)
  assert.throws(() => validateStoryPlacement({ ...point, x: -1 }, context), /outside floor bounds/)
  assert.throws(() => validateStoryPlacement({ ...point, x: 10000 }, context), /outside floor bounds/)
  assert.throws(() => validateStoryPlacement({ ...point, buildingId: undefined }, context),
    /indoor context requires a building/)
})
