import test from 'node:test'
import assert from 'node:assert/strict'
import { content } from '../../helpers/content.mjs'
import { AudioService } from '../../../src/app/services/audio/AudioService.ts'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'

function store(snapshot) {
  const listeners = new Set()
  return {
    getSnapshot: () => snapshot,
    subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener) },
    update: patch => {
      snapshot = { ...snapshot, ...patch }
      for (const listener of listeners) listener()
    },
    listeners,
  }
}

function setup(inventory) {
  const services = {
    loading: store({ phase: 'idle' }), daytime: store({ phase: 'morning', day: 1 }),
    travel: store({ currentLocationId: 'factory', menuOpen: false }),
    status: store({ health: 100 }), hud: store({ menuId: null }),
    inventory: store({ menu: null, equipment: {}, readBooks: [], items: [], containers: {} }),
    dialogue: store({ conversation: null }), rest: store({ menu: null }),
    lockpicking: store({ puzzle: null }), quests: store({ boardOpen: false }),
    story: store({ flags: {} }),
  }
  const consumption = new Set()
  services.inventory.subscribeConsumption = listener => {
    consumption.add(listener)
    return () => consumption.delete(listener)
  }
  services.inventory.consume = () => consumption.forEach(listener => listener('bread'))
  if (inventory) services.inventory = inventory
  const audio = new AudioService(content().audio)
  const cues = []
  const release = audio.attach({
    play: id => cues.push(id), mix() {}, stopEffects() {}, dispose() {},
  }, services)
  return { services, audio, cues, release }
}

const tick = () => new Promise(resolve => setTimeout(resolve, 0))

test('container and lockpick openings replace generic cues, including delayed Enter feedback', async () => {
  const { services, audio, cues, release } = setup()
  audio.cue('ui')
  setTimeout(() => audio.cue('ui'), 0)
  services.inventory.update({ menu: { kind: 'container', containerId: 'box' } })
  await tick()
  assert.deepEqual(cues, ['container'])
  services.inventory.update({ menu: { kind: 'container', containerId: 'box' }, items: [] })
  await tick()
  assert.deepEqual(cues, ['container'], 'transfers do not replay the opening')
  services.inventory.update({ menu: { kind: 'container', containerId: 'corpse' } })
  await tick()
  assert.deepEqual(cues, ['container', 'container'])
  services.lockpicking.update({ puzzle: { doorId: 'locked-box' } })
  audio.cue('ui')
  await tick()
  assert.deepEqual(cues, ['container', 'container', 'lockpick'])
  services.lockpicking.update({ puzzle: { doorId: 'locked-box', numbers: [1, 2, 3] } })
  await tick()
  assert.equal(cues.length, 3)
  release()
  for (const service of Object.values(services)) assert.equal(service.listeners.size, 0)
})

test('only committed equipment, readable consumption and opened reading pages sound', async () => {
  const { services, audio, cues, release } = setup()
  services.inventory.update({ equipment: { armor: 'coat' } })
  audio.cue('ui')
  await tick()
  assert.deepEqual(cues, ['ui'])
  services.inventory.update({ equipment: { armor: 'coat' } })
  services.inventory.update({ equipment: {} })
  await tick()
  assert.deepEqual(cues, ['ui', 'ui'], 'removing equipped gear also gives feedback')
  services.inventory.update({ readBooks: ['magazine'] })
  await tick()
  assert.deepEqual(cues, ['ui', 'ui', 'read'])
  services.inventory.update({ readBooks: ['magazine'] })
  await tick()
  assert.equal(cues.length, 3, 'rejected repeated reads do not sound')
  services.inventory.update({ menu: { kind: 'reading', itemId: 'letter' } })
  await tick()
  assert.deepEqual(cues, ['ui', 'ui', 'read', 'read'])
  services.inventory.update({ menu: { kind: 'reading', itemId: 'letter' } })
  await tick()
  assert.equal(cues.length, 4)
  services.dialogue.update({ conversation: { kind: 'investigation', text: 'A notice' } })
  await tick()
  assert.equal(cues.at(-1), 'read')
  cues.length = 0
  audio.cue('ui')
  services.hud.update({ menuId: 'notes' })
  await tick()
  assert.deepEqual(cues, ['read'], 'Notes opening replaces UI before React renders its first page')
  release()
})

test('barter does not sound like storage and successful consumption replaces UI feedback', async () => {
  const { services, audio, cues, release } = setup()
  services.inventory.update({ containers: { shop: { vendor: true } },
    menu: { kind: 'container', containerId: 'shop' } })
  await tick()
  assert.equal(cues.includes('container'), false)
  assert.deepEqual(cues, ['ui'])
  services.inventory.update({ menu: null })
  await tick()
  assert.equal(cues.includes('containerClose'), false, 'barter is not storage on close either')
  cues.length = 0
  audio.cue('ui')
  services.inventory.consume()
  await tick()
  assert.deepEqual(cues, ['consume'])
  release()
})

test('closing storage sounds once and replaces generic close feedback', async () => {
  const { services, audio, cues, release } = setup()
  services.inventory.update({ menu: { kind: 'container', containerId: 'box' } })
  await tick()
  cues.length = 0
  audio.cue('ui')
  setTimeout(() => audio.cue('ui'), 0)
  services.inventory.update({ menu: null })
  await tick()
  assert.deepEqual(cues, ['containerClose'])
  services.inventory.update({ menu: null })
  await tick()
  assert.deepEqual(cues, ['containerClose'])
  release()
})

test('queued UI feedback is cancelled on detach and action replacements respect mute', async () => {
  const { services, audio, cues, release } = setup()
  audio.toggleSound()
  try {
    services.inventory.update({ equipment: { armor: 'coat' } })
    await tick()
    assert.deepEqual(cues, [])
  } finally {
    audio.toggleSound()
  }
  audio.cue('ui')
  release()
  await tick()
  assert.deepEqual(cues, [])
})

test('real food and tool actions sound after success and rejected food use stays silent', async () => {
  const data = content()
  let canRecover = false
  const inventory = new InventoryService(data.items, [], () => 0, [
    { itemId: 'bread', quantity: 2 }, { itemId: 'pliers', quantity: 1 },
  ], { recover: () => canRecover }, undefined, undefined, undefined, undefined,
  false, undefined, undefined, () => ({ lockpicking: 20 }))
  const { audio, cues, release } = setup(inventory)
  inventory.openInventory()
  await tick()
  cues.length = 0
  const breadSlot = () => inventory.getSnapshot().items.findIndex(item => item.itemId === 'bread')
  const quantitiesAtCue = []
  const releaseConsumption = inventory.subscribeConsumption(() => {
    assert.equal(cues.at(-1), 'consume', 'playback starts before the item is removed')
    quantitiesAtCue.push(inventory.getSnapshot().items[breadSlot()].quantity)
  })
  inventory.useItem(breadSlot())
  await tick()
  assert.deepEqual(cues, [])
  canRecover = true
  audio.cue('ui')
  inventory.useItem(breadSlot())
  await tick()
  assert.deepEqual(cues, ['consume'])
  assert.deepEqual(quantitiesAtCue, [2])
  assert.equal(inventory.getSnapshot().items[breadSlot()].quantity, 1)
  releaseConsumption()
  cues.length = 0
  inventory.useItem(inventory.getSnapshot().items.findIndex(item => item.itemId === 'pliers'))
  await tick()
  assert.deepEqual(cues, ['ui'])
  cues.length = 0
  inventory.unequip('tool')
  await tick()
  assert.deepEqual(cues, ['ui'])
  cues.length = 0
  inventory.useItem(inventory.getSnapshot().items.findIndex(item => item.itemId === 'pliers'))
  await tick()
  assert.deepEqual(cues, ['ui'])
  assert.equal(inventory.getSnapshot().equipment.tool, 'pliers')
  release()
})
