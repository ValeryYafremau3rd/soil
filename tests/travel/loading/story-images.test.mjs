import assert from 'node:assert/strict'
import test from 'node:test'
import { preloadArrivalStory } from '../../../src/game/scenes/preloadArrivalStory.ts'
import { content } from '../../helpers/content.mjs'

test('arrival queues all story images before the scene loader can complete', () => {
  const story = content().ui.story
  const queued = []
  const scene = {
    textures: { exists: () => false },
    load: { image: (key, url) => queued.push({ key, url }) },
  }
  preloadArrivalStory(scene, story.sourceLocationId, story, '/game/')
  assert.deepEqual(queued, [])
  preloadArrivalStory(scene, story.destinationLocationId, story, '/game/')
  assert.deepEqual(queued.map(entry => entry.url),
    story.slides.map(slide => `/game/${slide.image}`))
  assert.equal(new Set(queued.map(entry => entry.key)).size, story.slides.length)
})

test('return visits reuse images and duplicate slides enqueue their image once', () => {
  const story = content().ui.story
  const queued = []
  const cached = new Set([`arrival-story:${story.slides[0].image}`])
  const scene = {
    textures: { exists: key => cached.has(key) },
    load: { image: (key, url) => queued.push(url) },
  }
  preloadArrivalStory(scene, story.destinationLocationId,
    { ...story, slides: [...story.slides, ...story.slides] }, '/')
  assert.deepEqual(queued, story.slides.slice(1).map(slide => `/${slide.image}`))
})
