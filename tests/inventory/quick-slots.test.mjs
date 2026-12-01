import { equip } from '../helpers/inventory.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { InventoryService } from '../../src/app/services/inventory/InventoryService.ts'
import { itemWeaponKind } from '../../src/domain/inventory/items.ts'
import { validateContent } from '../../src/app/content/validateContent.ts'
import { catalogue } from '../helpers/content.mjs'

test('closed-menu consumption targets the indexed bag stack and preserves failed uses', () => {
  let allowed = false, recoveries = 0
  const inventory = new InventoryService([
    { id: 'food', consumable: true, maxStack: 5, recovery: { energy: 10 } },
    { id: 'bag', equipmentSlot: 'bag', inventorySlots: 3 },
  ], [], () => 0, [{ itemId: 'bag', quantity: 1 }],
  { recover: () => { recoveries++; return allowed } })
  equip(inventory, 'bag')
  inventory.grantItems([...Array.from({ length: 7 }, () => ({ itemId: 'food', quantity: 5 })),
    { itemId: 'food', quantity: 2 }])
  const before = inventory.getSnapshot().items
  inventory.useItem(7)
  assert.equal(inventory.getSnapshot().items, before)
  allowed = true
  inventory.useItem(7)
  assert.equal(inventory.getSnapshot().items[7].quantity, 1)
  assert.equal(inventory.getSnapshot().items[0].quantity, 5)
  inventory.useItem(7)
  assert.equal(inventory.getSnapshot().items.length, 7)
  for (const slot of [7, -1, 0.5, NaN]) inventory.useItem(slot)
  assert.equal(recoveries, 3)
  assert.equal(inventory.getSnapshot().menu, null)
})

test('weapon slots request attacks without consumption and respect requirements, menus and unsubscribe', () => {
  const inventory = new InventoryService([
    { id: 'knife', damageMultiplier: 0.9, bonus: { skill: 'martialArts', amount: 1 } },
    { id: 'gun', firearm: { ammunitionId: 'round' } },
    { id: 'locked', firearm: { ammunitionId: 'round' }, eruditionRequired: 20 },
    { id: 'round', ammunition: true, maxStack: 5 },
  ], [], () => 0, ['knife', 'gun', 'locked'].map(itemId => ({ itemId, quantity: 1 })))
  const events = []
  const unsubscribe = inventory.subscribeWeaponUse((...event) => events.push(event))
  inventory.useItem(0)
  inventory.useItem(1)
  inventory.useItem(2)
  assert.deepEqual(events, [['knife', 'melee', true], ['gun', 'shot', true]])
  inventory.releaseWeapon()
  assert.deepEqual(events[2], ['', 'melee', false])
  inventory.openInventory()
  inventory.useItem(0)
  inventory.closeMenu()
  unsubscribe()
  inventory.useItem(1)
  assert.equal(events.length, 3)
  assert.equal(inventory.getSnapshot().items.length, 3)
  assert.equal(inventory.getWeaponDamageMultiplier('melee', 'knife'), 1)
})

test('firing uses the equipped gun and never falls back to a carried gun', () => {
  const inventory = new InventoryService([
    { id: 'gun-a', equipmentSlot: 'ranged', damageMultiplier: 1.1, firearm: { ammunitionId: 'a' } },
    { id: 'gun-b', equipmentSlot: 'ranged', damageMultiplier: 1.5, firearm: { ammunitionId: 'b' } },
    { id: 'a', ammunition: true, maxStack: 5 }, { id: 'b', ammunition: true, maxStack: 5 },
  ], [], () => 0, ['gun-a', 'gun-b', 'a', 'b'].map(itemId => ({ itemId, quantity: 1 })))
  assert.equal(inventory.tryShoot('gun-b'), false)
  equip(inventory, 'gun-b')
  assert.equal(inventory.getWeaponDamageMultiplier('shot', 'gun-b'), 1.5)
  assert.equal(inventory.tryShoot('gun-b'), true)
  assert.equal(inventory.getSnapshot().items.some(item => item.itemId === 'a'), true)
  assert.equal(inventory.tryShoot('gun-b'), false)
  assert.equal(inventory.tryShoot('gun-a'), false)
  equip(inventory, 'gun-a')
  assert.equal(inventory.getWeaponDamageMultiplier('shot'), 1.1)
  assert.equal(inventory.tryShoot('gun-a'), true)
  assert.equal(inventory.getWeaponDamageMultiplier('shot'), 1)
})

test('authored weapon multipliers stay in range and training books never trigger melee', () => {
  const data = catalogue().data
  const weapons = data.items.filter(item => itemWeaponKind(item))
  assert.equal(weapons.length, 12)
  assert.equal(Math.min(...weapons.map(item => item.damageMultiplier)), 1)
  assert.equal(Math.max(...weapons.map(item => item.damageMultiplier)), 1.5)
  assert.equal(itemWeaponKind(data.items.find(item => item.id === 'anatomy-martialArts')), undefined)
  for (const id of ['knife', 'compact-pistol']) {
    for (const value of [0.9, 0.99, 1.6, undefined]) {
      const invalid = structuredClone(data)
      invalid.items.find(item => item.id === id).damageMultiplier = value
      assert.throws(() => validateContent(invalid), /damageMultiplier/)
    }
    const minimum = structuredClone(data)
    minimum.items.find(item => item.id === id).damageMultiplier = 1
    assert.doesNotThrow(() => validateContent(minimum))
  }
})

test('automatic attacks use equipped weapons and recheck requirements after skill loss', () => {
  let education = 0
  const inventory = new InventoryService([
    { id: 'weak', equipmentSlot: 'melee', damageMultiplier: 1 },
    { id: 'strong', equipmentSlot: 'melee', damageMultiplier: 1.3, eruditionRequired: 10 },
    { id: 'gun', equipmentSlot: 'ranged', damageMultiplier: 1.5, firearm: { ammunitionId: 'ammo' } },
    { id: 'ammo', ammunition: true, maxStack: 5 },
  ], [], () => 0, ['weak', 'strong', 'gun', 'ammo'].map(itemId => ({ itemId, quantity: 1 })),
  undefined, undefined, undefined, undefined, () => education)
  equip(inventory, 'weak')
  assert.equal(inventory.getWeaponDamageMultiplier('melee'), 1)
  inventory.openInventory()
  const before = inventory.getSnapshot()
  inventory.useItem(0)
  assert.equal(inventory.getSnapshot(), before)
  inventory.closeMenu()
  education = 10
  equip(inventory, 'strong')
  assert.equal(inventory.getWeaponDamageMultiplier('melee'), 1.3)
  education = 0
  assert.equal(inventory.getWeaponDamageMultiplier('melee'), 1)
  equip(inventory, 'gun')
  assert.equal(inventory.getWeaponDamageMultiplier('shot'), 1.5)
  assert.equal(inventory.tryShoot(), true)
  assert.equal(inventory.tryShoot(), false)
})

test('numbered key slots open their list without consumption and leave container menus alone', () => {
  const inventory = new InventoryService([
    { id: 'test-key', keys: [{ id: 'door-key', name: 'Door key', doorId: 'door' }] },
  ], [{ id: 'storage', name: 'Storage', locationId: 'test' }], () => 0,
  [{ itemId: 'test-key', quantity: 1 }])
  const items = inventory.getSnapshot().items
  inventory.useItem(0)
  assert.deepEqual(inventory.getSnapshot().menu, { kind: 'keys', itemId: 'test-key', quickSlot: true })
  inventory.useItem(0)
  assert.equal(inventory.getSnapshot().items, items)
  inventory.closeMenu()
  assert.equal(inventory.getSnapshot().menu, null)
  inventory.openContainer('storage')
  inventory.useItem(0)
  assert.deepEqual(inventory.getSnapshot().menu, { kind: 'container', containerId: 'storage' })
})

test('numbered text slots open journals and letters without consuming or replacing an open view', () => {
  const definitions = ['journal', 'letter'].map(id => ({ id, name: id, readingText: `${id} text` }))
  const inventory = new InventoryService(definitions,
    [{ id: 'storage', name: 'Storage', locationId: 'test' }], () => 0,
    definitions.map(item => ({ itemId: item.id, quantity: 1 })))
  const items = inventory.getSnapshot().items
  for (const slot of [0, 1]) {
    inventory.useItem(slot)
    assert.deepEqual(inventory.getSnapshot().menu, {
      kind: 'reading', itemId: definitions[slot].id, title: 'Letter',
      text: definitions[slot].readingText, quickSlot: true,
    })
    const opened = inventory.getSnapshot()
    inventory.useItem(1 - slot)
    assert.equal(inventory.getSnapshot(), opened)
    inventory.closeMenu()
    assert.equal(inventory.getSnapshot().items, items)
  }
  inventory.openInventory()
  inventory.useItem(0)
  assert.equal(inventory.getSnapshot().menu.quickSlot, undefined)
  inventory.openContainer('storage')
  inventory.useItem(1)
  assert.deepEqual(inventory.getSnapshot().menu, { kind: 'container', containerId: 'storage' })
})
