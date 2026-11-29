import assert from 'node:assert/strict'
import test from 'node:test'
import { content } from '../../helpers/content.mjs'
import { preloadSceneAudio } from '../../../src/game/scenes/preloadSceneAudio.ts'
import { validateAudio } from '../../../src/app/content/validation/presentation/validateAudio.ts'

test('initial scene queues running, jumping, shooting and every configured gameplay sound', () => {
  const config = content().audio
  const queued = []
  const scene = {
    cache: { binary: { exists: () => false } },
    load: { binary: (key, url) => queued.push({ key, url }) },
  }
  preloadSceneAudio(scene, config, path => `/audio/${path}`)
  const gameplay = [config.running, ...Object.values(config.events),
    ...Object.values(config.pursuit), ...Object.values(config.spotted), config.weatherAmbient.track]
  const required = [...gameplay, ...config.music.daytime, config.music.loading,
    config.music.ending, ...config.nightAmbient.map(layer => layer.track),
    ...config.locations.factory.map(layer => layer.track)]
  const expected = required.map(id => `/audio/${config.tracks[id].path}`)
  assert.deepEqual(queued.map(entry => entry.url).sort(), [...new Set(expected)].sort())
  assert.ok(queued.some(entry => entry.url.endsWith('titan_spotted.mp3')))
  assert.ok(queued.some(entry => entry.url.endsWith('shot.mp3')))
  assert.ok(!queued.some(entry => entry.url.endsWith('city_ambient.mp3')))
  assert.equal(config.tracks[config.events.jump].path, config.tracks[config.running].path)
})

test('scene sound cache reuse and duplicate paths do not add loading work', () => {
  const config = content().audio
  const queued = []
  const cached = `scene-audio:${config.tracks[config.running].path}`
  preloadSceneAudio({
    cache: { binary: { exists: key => key === cached } },
    load: { binary: (key, url) => queued.push(url) },
  }, { ...config, startupTracks: [config.running, config.running] }, path => path)
  assert.deepEqual(queued, [])
})

test('audio configuration cannot omit a gameplay sound from the first load', () => {
  const { audio, locations } = content()
  audio.startupTracks = audio.startupTracks.filter(id => id !== audio.events.shot)
  assert.throws(() => validateAudio(audio, locations),
    /startupTracks: missing gameplay track shot/)
})
