import assert from 'node:assert/strict'
import test from 'node:test'
import { content } from '../../helpers/content.mjs'
import { rollCorpseLoot } from '../../../src/domain/combat/patrolCombat.ts'

const data = content()
const monsters = Object.values(data.patrols.types)
  .filter(type => type.kind === 'monster')
  .sort((left, right) => left.combat.health - right.combat.health)

test('stronger monsters have higher chances for common, rare and legendary rewards', () => {
  const previousChances = new Map()
  let rewardIds

  for (const monster of monsters) {
    const rewards = monster.corpseLoot.filter(drop => drop.chance !== undefined)
    assert.ok(rewards.length > 0, monster.name)
    const chancesByRarity = new Map()
    const ids = rewards.map(drop => drop.itemId)
    if (rewardIds) assert.deepEqual(ids, rewardIds)
    rewardIds = ids

    for (const reward of rewards) {
      const item = data.items.find(item => item.id === reward.itemId)
      assert.ok(['common', 'rare', 'legendary'].includes(item.rarity), item.id)
      assert.notEqual(item.category, 'Quest')
      assert.ok(reward.chance > (previousChances.get(item.id) ?? 0), monster.name)
      assert.ok(reward.chance < 1, item.id)
      previousChances.set(item.id, reward.chance)
      chancesByRarity.set(item.rarity, reward.chance)
      assert.equal(reward.min, 1)
      assert.equal(reward.max, 1)
    }

    assert.ok(chancesByRarity.get('legendary') < chancesByRarity.get('rare'))
    assert.ok(chancesByRarity.get('rare') < chancesByRarity.get('common'))
  }
})

test('optional monster drops respect probability boundaries and allow empty rolls', () => {
  for (const monster of monsters) {
    const rewards = monster.corpseLoot.filter(drop => drop.chance !== undefined)
    assert.deepEqual(rollCorpseLoot(rewards, () => 0.99), [])

    for (const reward of rewards) {
      assert.deepEqual(rollCorpseLoot([reward], () => reward.chance - 0.0001), [
        { itemId: reward.itemId, quantity: 1 },
      ])
      assert.deepEqual(rollCorpseLoot([reward], () => reward.chance), [])
    }
  }
})

test('Titan retains its guaranteed key whether rare reward rolls succeed or fail', () => {
  const drops = data.patrols.types.titan.corpseLoot
    .filter(drop => !['money', 'pistol-ammunition'].includes(drop.itemId))
  assert.deepEqual(rollCorpseLoot(drops, () => 0.99), [
    { itemId: 'strange-key', quantity: 1 },
  ])
  assert.equal(rollCorpseLoot(drops, () => 0).length, drops.length)
})

test('corpse money and monster ammunition include both configured quantity boundaries', () => {
  for (const [type, moneyMin, moneyMax, bulletMin, bulletMax] of [
    ['patrol', 0, 3], ['solider', 0, 3], ['octopus', 0, 5, 0, 3],
    ['fly', 5, 15, 2, 5], ['titan', 5, 15, 2, 5],
  ]) {
    const drops = data.patrols.types[type].corpseLoot
    const ranges = [['money', moneyMin, moneyMax]]
    if (bulletMin !== undefined) ranges.push(['pistol-ammunition', bulletMin, bulletMax])

    for (const [itemId, min, max] of ranges) {
      const drop = drops.find(drop => drop.itemId === itemId)
      assert.deepEqual(drop, { itemId, min, max }, type)
      assert.deepEqual(rollCorpseLoot([drop], () => 0),
        min === 0 ? [] : [{ itemId, quantity: min }])
      assert.deepEqual(rollCorpseLoot([drop], () => 1), [{ itemId, quantity: max }])
    }
  }
})
