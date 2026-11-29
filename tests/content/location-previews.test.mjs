import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { content } from '../helpers/content.mjs'

test('every district provides a readable gameplay screenshot for map and bus previews', () => {
  for (const location of content().locations) {
    assert.ok(location.previewImage, location.id)
    const image = readFileSync(new URL(`../../public/${location.previewImage}`, import.meta.url))
    assert.equal(image.subarray(1, 4).toString(), 'PNG', location.id)
    assert.ok(image.readUInt32BE(16) >= 480, `${location.id}: screenshot width`)
    assert.ok(image.readUInt32BE(20) >= 270, `${location.id}: screenshot height`)
  }
})
