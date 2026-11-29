import test from 'node:test'
import assert from 'node:assert/strict'
import { DecodedAudioCache } from '../../../src/platform/audio/DecodedAudioCache.ts'

function installDevice(t, context) {
  const original = globalThis.AudioContext
  globalThis.AudioContext = function () { return context }
  t.after(() => {
    if (original === undefined) delete globalThis.AudioContext
    else globalThis.AudioContext = original
  })
}

function device() {
  const sources = []
  const gains = []
  let decodes = 0
  const context = {
    state: 'running', destination: {},
    resume: async () => {},
    decodeAudioData: async data => { decodes++; return { data } },
    createGain: () => {
      const gain = { gain: { value: 1 }, connect() {}, disconnect() {} }
      gains.push(gain)
      return gain
    },
    createBufferSource: () => {
      const source = { connect() {}, disconnect() {},
        start() { this.started = true }, stop() { this.stopped = true } }
      sources.push(source)
      return source
    },
  }
  return { context, sources, gains, decodes: () => decodes }
}

test('foreground bytes decode once and independent voices play without fetching', async t => {
  const fake = device()
  installDevice(t, fake.context)
  const cache = new DecodedAudioCache()
  const bytes = new ArrayBuffer(8)
  assert.equal(cache.create('running'), undefined)
  await Promise.all([cache.prepare('running', bytes), cache.prepare('running', bytes)])
  await cache.prepare('running', bytes)
  assert.equal(fake.decodes(), 1)
  const first = cache.create('running')
  const second = cache.create('running')
  first.volume = 0.4
  first.loop = true
  await first.play()
  await second.play()
  assert.equal(fake.sources.length, 2)
  assert.equal(fake.sources[0].buffer, fake.sources[1].buffer)
  assert.notEqual(fake.sources[0].buffer.data, bytes, 'decoder receives a copy of Phaser bytes')
  assert.equal(fake.sources[0].loop, true)
  first.muted = true
  assert.equal(fake.gains[0].gain.value, 0)
  first.volume = 0.2
  first.muted = false
  assert.equal(fake.gains[0].gain.value, 0.2)
  first.pause()
  assert.equal(fake.sources[0].stopped, true)
  assert.equal(second.paused, false)
  second.pause()
})

test('stopping during device authorization cannot start stale sounds afterward', async t => {
  const fake = device()
  let authorize
  fake.context.resume = () => new Promise(resolve => { authorize = resolve })
  installDevice(t, fake.context)
  const cache = new DecodedAudioCache()
  await cache.prepare('spotted', new ArrayBuffer(8))
  const clip = cache.create('spotted')
  const playing = clip.play()
  clip.pause()
  authorize()
  await playing
  assert.equal(fake.sources.length, 0)
  assert.equal(clip.paused, true)
})

test('failed decoding rejects readiness and allows a later retry', async t => {
  const fake = device()
  installDevice(t, fake.context)
  const cache = new DecodedAudioCache()
  fake.context.decodeAudioData = async () => { throw new Error('corrupt audio') }
  await assert.rejects(cache.prepare('fight', new ArrayBuffer(8)), /corrupt audio/)
  assert.equal(cache.create('fight'), undefined)
  fake.context.decodeAudioData = async () => ({})
  await cache.prepare('fight', new ArrayBuffer(8))
  const clip = cache.create('fight')
  let ended = 0
  clip.onended = () => { ended++ }
  await clip.play()
  fake.sources[0].onended()
  assert.equal(ended, 1)
  assert.equal(clip.paused, true)
})
