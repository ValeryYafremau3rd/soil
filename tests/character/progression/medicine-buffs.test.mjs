import assert from 'node:assert/strict'
import test from 'node:test'
import { content } from '../../helpers/content.mjs'
import { medicineMultiplier, medicalBuffAmount } from '../../../src/domain/character/medicineEffects.ts'
import { buffVitals, buffDamageResistance, buffFearResistance, emptyPerks, consumeForBuffs } from '../../../src/domain/character/perks/perks.ts'
import { createCharacter } from '../../../src/domain/skills/character.ts'
import { resolveEffectiveCharacter } from '../../../src/domain/skills/condition.ts'

const { ui } = content()

test('every Medicine point adds 5 percent to all medical buff magnitudes', () => {
  for (const points of [0, 1, 10, 20]) {
    const multiplier = medicineMultiplier({ medicine: points })
    assert.equal(multiplier, 1 + points * 0.05)
    for (const buff of ui.consumableBuffs) {
      assert.equal(medicalBuffAmount(buff, multiplier),
        buff.group === 'medicine'
          ? Math.sign(buff.amount) * Math.round(Math.abs(buff.amount) * multiplier)
          : buff.amount, buff.id)
    }
  }
  for (const medicine of [-1, NaN, Infinity]) assert.equal(medicineMultiplier({ medicine }), 1)
})

test('medical magnitudes round to whole numbers, with symmetric half-point penalties', () => {
  const strength = ui.consumableBuffs.find(buff => buff.id === 'steroid-strength')
  assert.equal(medicalBuffAmount(strength, medicineMultiplier({ medicine: 1 })), 2)
  assert.equal(medicalBuffAmount(strength, medicineMultiplier({ medicine: 5 })), 3)
  assert.equal(medicalBuffAmount({ ...strength, amount: -1 }, 1.5), -2)
})

test('first aid scales all capacities and both resistances without compounding', () => {
  const state = consumeForBuffs(emptyPerks(), ui.consumableBuffs, 'first-aid-kit', 0, 4)
  const stats = ['health', 'energy', 'sanity'].map(id => ({ id, max: 100 }))
  const multiplier = medicineMultiplier({ medicine: 1 })
  assert.deepEqual(buffVitals(stats, state, ui.consumableBuffs, multiplier).map(stat => stat.max),
    [111, 111, 111])
  assert.equal(buffDamageResistance(state, ui.consumableBuffs, multiplier), 5)
  assert.equal(buffFearResistance(state, ui.consumableBuffs, multiplier), 5)
  const reused = consumeForBuffs(state, ui.consumableBuffs, 'first-aid-kit', 1, 4)
  assert.equal(buffDamageResistance(reused, ui.consumableBuffs, multiplier), 5)
  assert.ok(reused.buffs.every(buff => buff.expiresAt === 5))
})

test('steroid attributes and penalties scale, while duration stays authored', () => {
  const hero = createCharacter({ id: 'test', name: 'Test', startingItems: [],
    attributes: { strength: 3, agility: 3, intelligence: 3, willpower: 3, charisma: 3 } })
  const state = consumeForBuffs(emptyPerks(), ui.consumableBuffs, 'steroids', 0, 4)
  const full = { energy: 100, sanity: 100 }
  const activation = { ...hero.skills, medicine: 1 }
  const effective = resolveEffectiveCharacter(hero, [], {}, full, full, state,
    ui.consumableBuffs, ui.perks, false, activation)
  assert.equal(effective.attributes.strength, 5)
  assert.equal(effective.attributes.agility, 4)
  assert.equal(effective.attributes.intelligence, 2)
  assert.ok(state.buffs.every(buff => buff.expiresAt === 4))
})

test('attribute potency includes carried Medicine without amplifying its own Intelligence bonus', () => {
  const hero = createCharacter({ id: 'test', name: 'Test', startingItems: [],
    attributes: { strength: 3, agility: 3, intelligence: 1, willpower: 1, charisma: 3 } })
  const state = consumeForBuffs(emptyPerks(), ui.consumableBuffs, 'white-tablets', 0, 4)
  const full = { energy: 100, sanity: 100 }
  const items = [{ itemId: 'medical-guide', quantity: 1 }]
  const definitions = { 'medical-guide': { id: 'medical-guide', bonus: { skill: 'medicine', amount: 7 } } }
  const effective = resolveEffectiveCharacter(hero, items, definitions, full, full, state,
    ui.consumableBuffs, ui.perks, false)
  assert.equal(effective.attributes.intelligence, 3)
  assert.equal(effective.attributes.strength, 1)
})
