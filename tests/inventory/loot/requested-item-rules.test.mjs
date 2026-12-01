import assert from 'node:assert/strict'
import test from 'node:test'
import { content } from '../../helpers/content.mjs'
import { buildVendorSeeds } from '../../../src/app/content/inventory/vendorSeeds.ts'
import { DialogueService } from '../../../src/app/services/dialogue/DialogueService.ts'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'
import { consumeForBuffs, emptyPerks } from '../../../src/domain/character/perks/perks.ts'
import { createCharacter } from '../../../src/domain/skills/character.ts'
import { resolveEffectiveCharacter } from '../../../src/domain/skills/condition.ts'
import { CONFIG_SCHEMAS } from '../../../src/app/content/configSchemas.ts'
import { validateShape } from '../../../src/app/content/schema.ts'
import { contentContext } from '../../../src/app/content/validation/context.ts'
import { validateItems } from '../../../src/app/content/validation/inventory/validateItems.ts'
import { validateLoot } from '../../../src/app/content/validation/inventory/validateLoot.ts'
import { validatePerks } from '../../../src/app/content/validation/progression/validatePerks.ts'

const data = content()

test('affected item, buff, Dusan dialogue and loot definitions validate', () => {
  validateShape(data.items, CONFIG_SCHEMAS.items, 'items')
  validateShape(data.ui, CONFIG_SCHEMAS.ui, 'ui')
  validateShape({ dusan: data.dialogues['citizen-mechanic'] },
    CONFIG_SCHEMAS.dialogues, 'dialogues')
  const context = contentContext(data)
  validateItems(context)
  validateLoot(context)
  validatePerks(context)
})

test('only Dusan quest stock generates firearms or ammunition; passes are never stocked', () => {
  const definitions = Object.fromEntries(data.items.map(item => [item.id, item]))
  for (const seed of buildVendorSeeds(data.dialogues, data.items)) {
    const stock = [...seed.items, ...(seed.loot?.offers ?? [])]
    assert.ok(stock.every(item => item.itemId !== 'work-pass'))
    if (stock.some(item => definitions[item.itemId].firearm
      || definitions[item.itemId].ammunition)) {
      assert.equal(seed.id, 'merchant:dusan-weapons')
      assert.equal(seed.requiresQuest, 'smuggler-4')
    }
  }
})

test('Dusan keeps tools available and keeps a single tools shop after the illegal weapon quest', () => {
  let completed = false
  const opened = []
  const dialogue = new DialogueService(id => opened.push(id), {
    isCompleted: id => completed && id === 'smuggler-4',
    canChoose: () => false, choose: () => false,
  })
  dialogue.openDialogue('Dusan', data.dialogues['citizen-mechanic'], 'citizen-mechanic')
  dialogue.chooseReply('smuggler-weapons')
  assert.deepEqual(opened, [])
  dialogue.chooseReply('smuggler-trade')
  assert.deepEqual(opened, ['merchant:worker-basic'])
  completed = true
  dialogue.openDialogue('Dusan', data.dialogues['citizen-mechanic'], 'citizen-mechanic')
  dialogue.chooseReply('smuggler-weapons')
  assert.equal(opened.at(-1), 'merchant:worker-basic')
  assert.equal(opened.length, 1, 'the removed weapons reply does not open another shop')
})

test('balm buffs all five attributes without healing or stacking on reuse', () => {
  const balm = data.items.find(item => item.id === 'balm-tin')
  assert.deepEqual(balm.recovery, {})
  const hero = createCharacter({ id: 'test', name: 'Test', startingItems: [],
    attributes: { strength: 3, agility: 3, intelligence: 3, willpower: 3, charisma: 3 } })
  let state = consumeForBuffs(emptyPerks(), data.ui.consumableBuffs, 'balm-tin', 0, 4)
  state = consumeForBuffs(state, data.ui.consumableBuffs, 'balm-tin', 1, 4)
  const full = { energy: 100, sanity: 100 }
  const effective = resolveEffectiveCharacter(hero, [], {}, full, full, state,
    data.ui.consumableBuffs, data.ui.perks, false, { medicine: 0 })
  assert.deepEqual(Object.values(effective.attributes), [4, 4, 4, 4, 4])
  assert.equal(state.buffs.length, 5)
  assert.ok(state.buffs.every(buff => buff.expiresAt === 5))
})

test('eligible equipped melee weapons increase attack damage and unequipping removes the bonus', () => {
  const knife = data.items.find(item => item.id === 'knife')
  const inventory = new InventoryService(data.items, [], () => 0,
    [{ itemId: 'knife', quantity: 1 }], undefined, undefined, undefined, undefined,
    () => 20, false, undefined, undefined,
    () => ({ stealth: 20, martialArts: 20, erudition: 20 }))
  assert.equal(inventory.getWeaponDamageMultiplier('melee'), 1)
  inventory.openInventory()
  inventory.useItem(0)
  assert.equal(inventory.getWeaponDamageMultiplier('melee'), knife.damageMultiplier)
  assert.ok(knife.damageMultiplier > 1)
  inventory.unequip('melee')
  assert.equal(inventory.getWeaponDamageMultiplier('melee'), 1)
})

test('water never grants Sanity, fish is removed, and duffel grants Scavenging', () => {
  const byId = Object.fromEntries(data.items.map(item => [item.id, item]))
  assert.equal(byId['canned-fish'], undefined)
  assert.equal(byId['water-bottle'].recovery.sanity, undefined)
  assert.ok(data.ui.consumableBuffs.filter(buff => buff.itemIds.includes('water-bottle'))
    .every(buff => buff.vital !== 'sanity' && buff.attribute !== 'willpower'))
  assert.deepEqual(byId['duffel-bag'].bonus, { skill: 'scraper', amount: 3 })
  for (const [itemId, vital] of [
    ['open-sardines', 'health'], ['water-bottle', 'energy'], ['berry-jam', 'sanity'],
  ]) {
    assert.ok(data.ui.consumableBuffs.some(buff => buff.itemIds.includes(itemId)
      && buff.vital === vital && buff.amount === 10))
  }
})
