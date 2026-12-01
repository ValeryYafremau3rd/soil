import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveDifficulty, patrolDifficulty, patrolMovementDifficulty } from '../../../src/domain/character/difficulty.ts'
import { fallDamage } from '../../../src/domain/movement/fallDamage.ts'
import { StatusService } from '../../../src/app/services/character/StatusService.ts'
import { RestService } from '../../../src/app/services/world/RestService.ts'
import { InventoryService } from '../../../src/app/services/inventory/InventoryService.ts'
import { DayTimeService } from '../../../src/app/services/world/DayTimeService.ts'
import { drainStatusWithTime } from '../../../src/app/services/character/drainStatusWithTime.ts'
import { validateContent } from '../../../src/app/content/validateContent.ts'
import { content, catalogue } from '../../helpers/content.mjs'

const data = content()
const base = { hero: data.hero.settings, stats: data.ui.stats, rest: data.ui.rest, timeCosts: data.daytime.statCostsPerPhase }
const rules = id => resolveDifficulty(data.difficulty, id, base)

test('starting vitals and limits gain ten percent on Easy and lose ten percent on Hard', () => {
  for (const [id, multiplier] of [['easy', 1.1], ['normal', 1], ['hard', 0.9]]) {
    const selected = rules(id)
    const status = new StatusService()
    status.configure(selected.stats, selected.modifiers.itemRecovery)
    for (const original of base.stats) {
      const expected = Math.round(original.value * multiplier)
      assert.equal(status.getSnapshot()[original.id], expected)
      assert.equal(status.getLimits()[original.id], Math.round(original.max * multiplier))
    }
  }
})

test('percentage phase drain preserves difficulty scaling and day rollover', () => {
  for (const [id, energy, sanity] of [['easy', 1.5, 5], ['normal', 2.5, 5], ['hard', 4, 10]]) {
    const selected = rules(id)
    assert.ok(Math.abs(selected.timeCosts.energy - energy) < 1e-10)
    assert.equal(selected.timeCosts.sanity, sanity)
    const time = new DayTimeService(1, 'night')
    const status = new StatusService()
    status.configure(selected.stats, selected.modifiers.itemRecovery)
    status.restoreState({ health: 50, energy: 50, sanity: 50 })
    const stop = drainStatusWithTime(time, status, selected.timeCosts)
    time.advance()
    assert.equal(time.getSnapshot().day, 2)
    assert.equal(status.getSnapshot().energy, 50 - selected.stats[1].max * energy / 100)
    assert.equal(status.getSnapshot().sanity, 50 - selected.stats[2].max * sanity / 100)
    stop()
  }
})

test('phase drain stays active above and below fifty percent Energy', () => {
  for (const energy of [80, 50, 20]) {
    const time = new DayTimeService()
    const status = new StatusService()
    status.restoreState({ health: 50, energy, sanity: 50 })
    const stop = drainStatusWithTime(time, status, rules('normal').timeCosts)
    time.advance()
    assert.equal(status.getSnapshot().energy, energy - 2.5)
    assert.equal(status.getSnapshot().sanity, 45)
    stop()
  }
})

test('three configured presets exist and Normal preserves current gameplay balance', () => {
  assert.deepEqual(data.difficulty.presets.map(preset => preset.id), ['easy', 'normal', 'hard'])
  assert.equal(data.difficulty.defaultId, 'normal')
  const normal = rules('normal')
  assert.deepEqual(normal.hero, base.hero)
  assert.deepEqual(normal.stats, base.stats)
  assert.deepEqual(normal.timeCosts, base.timeCosts)
  assert.deepEqual(normal.recovery.rest, { health: 0, energy: 15, sanity: 0 })
  assert.deepEqual(normal.recovery.sleep, { health: 10, energy: 50, sanity: 10 })
  assert.deepEqual(patrolDifficulty(data.patrols.types.patrol.combat, normal), {
    ...data.patrols.types.patrol.combat, chaseSpeed: data.patrols.types.patrol.combat.chaseSpeed * 0.8,
  })
})

test('Easy and Hard change all configured damage, patrol, recovery and time modifiers consistently', () => {
  const easy = rules('easy'), normal = rules('normal'), hard = rules('hard')
  assert.ok(easy.hero.meleeDamage > normal.hero.meleeDamage && hard.hero.meleeDamage < normal.hero.meleeDamage)
  assert.ok(easy.hero.shotDamage > normal.hero.shotDamage && hard.hero.shotDamage < normal.hero.shotDamage)
  assert.ok(fallDamage(300, easy.hero.fallDamage) < fallDamage(300, normal.hero.fallDamage))
  assert.ok(fallDamage(300, hard.hero.fallDamage) > fallDamage(300, normal.hero.fallDamage))
  for (const key of ['health', 'meleeDamage']) {
    const config = data.patrols.types.patrol.combat
    assert.ok(patrolDifficulty(config, easy)[key] < config[key])
    assert.ok(patrolDifficulty(config, hard)[key] > config[key])
  }
  assert.ok(easy.recovery.rest.energy > normal.recovery.rest.energy && hard.recovery.rest.energy < normal.recovery.rest.energy)
  assert.ok(easy.recovery.sleep.health > normal.recovery.sleep.health && hard.recovery.sleep.health < normal.recovery.sleep.health)
  for (const selected of [easy, normal, hard]) {
    for (const stat of selected.stats) assert.equal(stat.value, stat.max)
  }
  assert.deepEqual(easy.timeCosts, { energy: 1.5, sanity: 5 })
  assert.ok(Math.abs(hard.timeCosts.energy - 4) < 1e-10)
  assert.equal(hard.timeCosts.sanity, 10)
})

test('difficulty damage is 125/75 on Easy, 100/100 on Normal and 75/125 on Hard', () => {
  for (const [id, dealt, taken] of [['easy', 1.25, 0.75], ['normal', 1, 1], ['hard', 0.75, 1.25]]) {
    const selected = rules(id)
    assert.equal(selected.modifiers.heroDamage, dealt)
    assert.equal(selected.modifiers.patrolDamage, taken)
    assert.equal(selected.hero.meleeDamage, Math.round(base.hero.meleeDamage * dealt))
    assert.equal(selected.hero.shotDamage, Math.round(base.hero.shotDamage * dealt))
    for (const definition of Object.values(data.patrols.types)) {
      const combat = patrolDifficulty(definition.combat, selected, definition.kind)
      assert.equal(combat.meleeDamage, Math.round(definition.combat.meleeDamage * taken))
      if (definition.combat.ranged) {
        assert.equal(combat.ranged.damage, Math.round(definition.combat.ranged.damage * taken))
      }
    }
  }
})

test('militia speed uses the authored Hard baseline and detection uses the Normal baseline', () => {
  const definition = data.patrols.types.patrol
  for (const [id, speed, detection] of [['easy', 0.6, 0.9], ['normal', 0.8, 1], ['hard', 1, 1.1]]) {
    const combat = patrolDifficulty(definition.combat, rules(id), definition.kind)
    assert.equal(combat.chaseSpeed, definition.combat.chaseSpeed * speed)
    assert.equal(combat.detectionRadius, definition.combat.detectionRadius * detection)
    assert.equal(patrolMovementDifficulty(definition.movement, rules(id), definition.kind).speed, definition.movement.speed * speed)
  }
})

test('monster strength scales non-damage stats while combat damage uses difficulty damage', () => {
  for (const definition of Object.values(data.patrols.types).filter(entry => entry.kind === 'monster')) {
    for (const [id, scale] of [['easy', 0.9], ['normal', 1], ['hard', 1.1]]) {
      const original = structuredClone(definition)
      const combat = patrolDifficulty(definition.combat, rules(id), definition.kind)
      assert.equal(combat.health, Math.round(definition.combat.health * scale))
      assert.equal(combat.meleeDamage,
        Math.round(definition.combat.meleeDamage * rules(id).modifiers.patrolDamage))
      for (const key of ['chaseSpeed', 'detectionRadius', 'meleeRange']) assert.equal(combat[key], definition.combat[key] * scale)
      for (const key of ['attackCooldownMs', 'reactionDelayMs']) assert.equal(combat[key], definition.combat[key] / scale)
      assert.equal(combat.fear.radius, definition.combat.fear.radius * scale)
      assert.equal(combat.fear.sanityPerSecond, definition.combat.fear.sanityPerSecond * scale)
      assert.equal(combat.fear.noticeSanityDamage, Math.round(definition.combat.fear.noticeSanityDamage * scale))
      assert.equal(patrolMovementDifficulty(definition.movement, rules(id), definition.kind).speed, definition.movement.speed * scale)
      if (id === 'normal') assert.deepEqual(combat, definition.combat)
      assert.deepEqual(definition, original)
    }
  }
})

test('configured limits replace hardcoded caps and preview initial values match the clamped result', () => {
  const custom = structuredClone(data.difficulty)
  const easy = custom.presets.find(preset => preset.id === 'easy')
  easy.modifiers.maximumStats = 0.5
  const selected = resolveDifficulty(custom, 'easy', base)
  assert.equal(selected.stats[0].value, 50)
  const status = new StatusService()
  status.configure(selected.stats, easy.modifiers.itemRecovery)
  status.recover({ health: 500, energy: 500, sanity: 500 })
  assert.deepEqual(status.getSnapshot(), { health: 50, energy: 50, sanity: 50 })
  assert.deepEqual(status.getLimits(), { health: 50, energy: 50, sanity: 50 })
  status.configure([{ id: 'health', value: 150, max: 200 }, { id: 'energy', value: 80, max: 120 }, { id: 'sanity', value: 60, max: 90 }], 1)
  status.recover({ health: 500, energy: 500, sanity: 500 })
  assert.deepEqual(status.getSnapshot(), { health: 200, energy: 120, sanity: 90 })
})

test('consumable recovery matches the selected preset without changing item config or quantity rules', () => {
  for (const [id, expected] of [['easy', 31], ['normal', 25], ['hard', 19]]) {
    const selected = rules(id), status = new StatusService()
    status.configure(selected.stats, selected.modifiers.itemRecovery)
    status.takeDamage(status.getSnapshot().health - 1)
    const medicine = data.items.find(item => item.id === 'bandage')
    const inventory = new InventoryService([medicine], [], () => 0, [{ itemId: medicine.id, quantity: 2 }], status,
      undefined, undefined, undefined, () => 0, false, undefined, undefined, () => ({ medicine: 30 }))
    inventory.openInventory()
    inventory.useItem(0)
    status.updateRecovery(medicine.recoveryDurationMs)
    assert.equal(status.getSnapshot().health, 1 + expected)
    assert.equal(inventory.getSnapshot().items[0].quantity, 1)
    assert.equal(medicine.recovery.health, 25)
  }
})

test('rest, sleep and time costs support all vitals and selected presets', () => {
  for (const id of ['easy', 'normal', 'hard']) {
    const selected = rules(id), time = new DayTimeService(), status = new StatusService()
    status.configure(selected.stats, selected.modifiers.itemRecovery)
    const rest = new RestService(time, status, selected.recovery)
    drainStatusWithTime(time, status, selected.timeCosts, () => rest.isAdvancingTime)
    rest.open('rest', 'Bench'); rest.confirm()
    assert.equal(status.getSnapshot().energy, Math.min(selected.stats[1].max, selected.stats[1].value + selected.recovery.rest.energy))
    assert.equal(status.getSnapshot().sanity, selected.stats[2].value - selected.stats[2].max * selected.timeCosts.sanity / 100)
    assert.equal(status.getSnapshot().health, Math.min(selected.stats[0].max, selected.stats[0].value + selected.recovery.rest.health))
  }
  const status = new StatusService(), rest = new RestService(new DayTimeService(), status, { rest: { energy: 10, sanity: 5 }, sleep: { energy: 25 } })
  status.restoreState({ health: 50, energy: 50, sanity: 50 })
  rest.open('rest', 'Bench'); rest.confirm()
  assert.deepEqual(status.getSnapshot(), { health: 50, energy: 60, sanity: 50 })
})

test('rest and sleep recover Energy for every difficulty and phase without charging elapsed Energy costs', () => {
  for (const id of ['easy', 'normal', 'hard']) {
    const selected = rules(id)
    for (const phase of ['morning', 'afternoon', 'evening', 'night']) {
      for (const kind of ['rest', 'sleep']) {
        const time = new DayTimeService(2, phase), status = new StatusService()
        status.configure(selected.stats, selected.modifiers.itemRecovery)
        status.drain({ energy: status.getSnapshot().energy - 10 })
        const rest = new RestService(time, status, selected.recovery)
        drainStatusWithTime(time, status, selected.timeCosts, () => rest.isAdvancingTime)
        const before = status.getSnapshot()
        rest.open(kind, 'Furniture'); rest.close(); rest.confirm()
        assert.deepEqual(status.getSnapshot(), before, 'cancel does not recover or charge')
        rest.open(kind, 'Furniture'); rest.confirm()
        const ticks = kind === 'sleep' ? 4 - ['morning', 'afternoon', 'evening', 'night'].indexOf(phase) : 1
        const recovery = kind === 'sleep'
          ? Math.round(selected.recovery[kind].energy * status.getLimits().energy / 100) * ticks
          : selected.recovery[kind].energy
        const expected = Math.min(status.getLimits().energy, 10 + recovery)
        assert.equal(status.getSnapshot().energy, expected, `${id} ${phase} ${kind}`)
        const after = status.getSnapshot()
        rest.confirm()
        assert.deepEqual(status.getSnapshot(), after, 'duplicate confirmation does nothing')
        time.advance()
        const phaseCost = selected.timeCosts.energy * status.getLimits().energy / 100
        assert.equal(status.getSnapshot().energy, Math.max(0, expected - phaseCost),
          'later time advancement charges one phase as a percentage of the difficulty limit')
      }
    }
    const time = new DayTimeService(), status = new StatusService()
    status.configure(selected.stats, selected.modifiers.itemRecovery)
    status.recover({ energy: 1000 })
    const rest = new RestService(time, status, selected.recovery)
    drainStatusWithTime(time, status, selected.timeCosts, () => rest.isAdvancingTime)
    for (const kind of ['rest', 'sleep']) {
      rest.open(kind, 'Furniture'); rest.confirm()
      assert.equal(status.getSnapshot().energy, status.getLimits().energy, 'maximum Energy stays full during recovery')
    }
  }
})

test('unknown presets and malformed difficulty config fail clearly', () => {
  assert.throws(() => rules('missing'), /Unknown difficulty/)
  for (const [mutate, pattern] of [
    [data => { data.difficulty.defaultId = 'missing' }, /defaultId/],
    [data => { data.difficulty.presets.pop() }, /three presets/],
    [data => { data.difficulty.presets[0].id = 'normal' }, /unique/],
    [data => { data.difficulty.presets[0].modifiers.patrolDamage = -1 }, /patrolDamage/],
    [data => { data.difficulty.presets[0].modifiers.monsterStrength = 0 }, /monsterStrength/],
    [data => { delete data.difficulty.presets[0].modifiers.itemRecovery }, /itemRecovery/],
    [data => { data.difficulty.presets[0].modifiers.typo = 1 }, /typo/],
  ]) {
    const { data, sources } = catalogue()
    mutate(data)
    assert.throws(() => validateContent(data, sources), pattern)
  }
})
