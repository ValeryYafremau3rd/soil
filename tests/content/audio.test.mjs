import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { content } from '../helpers/content.mjs'
import { validateContent } from '../../src/app/content/validateContent.ts'

test('every bundled sound is referenced by an authored audio track', () => {
  const files = readdirSync(new URL('../../src/sounds/', import.meta.url), { recursive: true })
    .filter(file => /\.(mp3|wav)$/.test(file)).map(file => file.replaceAll('\\', '/')).sort()
  const tracks = [...new Set(Object.values(content().audio.tracks).map(track => track.path))].sort()
  assert.deepEqual(files, tracks)
})

test('configured sound files exist and audio references and volumes are validated', () => {
  const input = content()
  validateContent(input)
  for (const track of Object.values(input.audio.tracks)) {
    assert.ok(existsSync(new URL(`../../src/sounds/${track.path}`, import.meta.url)), track.path)
  }
  for (const mutate of [
    audio => { audio.events.shot = 'missing' },
    audio => { audio.locations.unknown = [] },
    audio => { audio.masterVolume = 1.1 },
    audio => { audio.locations.factory[0].inside = -1 },
    audio => { audio.tracks.jump.durationMs = 0 },
    audio => { audio.tracks.jump.durationMs = -1 },
    audio => { audio.uiReplacements = ['missing'] },
    audio => { audio.weatherAmbient.track = 'missing' },
    audio => { audio.weatherAmbient.conditions = ['hail'] },
  ]) {
    const broken = structuredClone(input)
    mutate(broken.audio)
    assert.throws(() => validateContent(broken), /audio.json/)
  }
})
