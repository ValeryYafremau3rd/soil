import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { content } from '../../helpers/content.mjs'
import { resolveOutdoorPatrols } from '../../../src/app/content/population/resolveOutdoorPatrols.ts'
import { nearestPatrolEnemy } from '../../../src/domain/combat/patrolEnemies.ts'
import { patrolAttackKind, PatrolCombat } from '../../../src/domain/combat/patrolCombat.ts'

const config = content().patrols
const populations = (day, phase) => Object.keys(config.locations).flatMap(id =>
  resolveOutdoorPatrols(config, id, phase, day).map(entry => ({ ...entry, id })))

test('human groups stay together through repeated visits, phases and day rollover', () => {
  for (let day = 1; day <= 100; day++) for (const phase of ['morning', 'afternoon', 'evening', 'night']) {
    const entries = populations(day, phase)
    const total = type => entries.filter(entry => entry.definition === config.types[type]).reduce((sum, entry) => sum + entry.count, 0)
    const factoryHumans = entries.some(entry => entry.id === 'factory' && entry.definition.kind === 'human')
    {
      for (const id of ['factory', 'center', 'living-district']) {
        const humans = entries.some(entry => entry.id === id && entry.definition.kind === 'human')
        const soldiers = id === 'factory'
          ? phase !== 'night' ? 2 : factoryHumans ? 2 : 0
          : humans ? 2 : 0
        const militia = humans ? 1 : 0
        const districtTotal = type => entries.filter(entry => entry.id === id && entry.definition === config.types[type])
          .reduce((sum, entry) => sum + entry.count, 0)
        assert.equal(districtTotal('solider'), soldiers)
        assert.equal(districtTotal('patrol'), militia)
      }
    }
    assert.deepEqual(populations(day, phase), entries)
    assert.equal(total('titan'), phase === 'night' ? 1 : 0)
    for (const entry of entries.filter(entry => entry.definition.kind === 'monster')) {
      assert.equal(phase, 'night')
      if (entry.definition === config.types.titan) assert.equal(entry.id, 'factory')
      if (entry.definition === config.types.fly) assert.equal(entry.id, 'center')
      if (entry.definition === config.types.octopus) {
        assert.equal(entry.id, 'living-district')
        assert.equal(entry.count, 3)
      }
    }
  }
  assert.notDeepEqual(populations(1, 'night'), populations(2, 'night'))
})

test('soldiers swap damage modes and shoot without being hit first', () => {
  const militia = config.types.patrol.combat, soldier = config.types.solider.combat
  assert.equal(militia.health, 100)
  assert.equal(militia.meleeDamage, 15)
  assert.equal(militia.ranged.damage, 20)
  assert.equal(soldier.health, 150)
  assert.equal(soldier.meleeDamage, 23)
  assert.equal(soldier.ranged.damage, 30)
  assert.equal(patrolAttackKind(soldier, 300, false), 'shot')
  assert.equal(patrolAttackKind(soldier, 20, false), 'shot')
  assert.equal(patrolAttackKind(militia, 300, false), undefined)
  assert.equal(patrolAttackKind(soldier, soldier.ranged.range + 1, false), undefined)
  assert.equal(patrolAttackKind(soldier, 300, false, soldier.ranged.heightTolerance + 1), undefined)
  const combat = new PatrolCombat(soldier)
  combat.engage()
  assert.equal(combat.update(soldier.reactionDelayMs, true, true, 'shot'), 30)
  assert.equal(combat.finishAttack(true, true), 30)
  assert.equal(combat.finishAttack(true, true), 0)
})

test('night pass allows melee but blocks each human patrol shooting until provoked', () => {
  for (const type of ['patrol', 'solider']) {
    const settings = config.types[type].combat
    assert.equal(patrolAttackKind(settings, 20, false, 0, false, true), 'melee')
    assert.equal(patrolAttackKind(settings, 300, false, 0, false, true), undefined)
    assert.equal(patrolAttackKind(settings, 300, true, 0, false, true), 'shot')
    assert.equal(patrolAttackKind(settings, 20, true, 0, false, true), 'shot')
    assert.equal(patrolAttackKind(settings, 300, false, 0, true, true), 'shot')
    assert.equal(patrolAttackKind(settings, 300, false, 0, false, true), undefined)
  }
})

test('militia shoot monsters without hero provocation while respecting range and height', () => {
  const settings = config.types.patrol.combat
  assert.equal(patrolAttackKind(settings, 300, false, 0, true), 'shot')
  assert.equal(patrolAttackKind(settings, 20, false, 0, true), 'shot')
  assert.equal(patrolAttackKind(settings, 300, false), undefined)
  assert.equal(patrolAttackKind(settings, 20, false), 'melee')
  assert.equal(patrolAttackKind(settings, settings.ranged.range + 1, false, 0, true), undefined)
  assert.equal(patrolAttackKind(
    settings, 300, false, settings.ranged.heightTolerance + 1, true
  ), undefined)
})

test('soldier animation crops fit the existing atlas and nighttime rolls use the requested probabilities', () => {
  const soldier = config.types.solider
  const png = readFileSync(new URL(`../../../public/${soldier.path}`, import.meta.url))
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20)
  assert.equal(soldier.referenceWidth, width)
  for (const frames of [soldier.idleSteps, ...['walk', 'run', 'attack', 'shoot', 'death'].map(action => soldier[action].steps)]) {
    for (const frame of frames) {
      assert.ok(frame.x >= 0 && frame.y >= 0 && frame.x + frame.width <= width && frame.y + frame.height <= height)
    }
  }
  assert.equal(config.locations.center.outdoorSpawns.find(entry => entry.type === 'fly').chance, 0.5)
  assert.equal(config.locations['living-district'].outdoorSpawns
    .find(entry => entry.type === 'octopus').chance, 0.5)
  const factoryNightHumans = config.locations.factory.outdoorSpawns.filter(entry =>
    config.types[entry.type].kind === 'human' && entry.counts.night > 0)
  assert.equal(factoryNightHumans.length, 2)
  assert.ok(factoryNightHumans.every(entry => entry.chance === 0.3))
  assert.equal(factoryNightHumans[0].chanceGroup, factoryNightHumans[1].chanceGroup)
})

test('district human and monster rolls independently allow both, either, or neither', () => {
  for (const id of ['center', 'living-district']) {
    const outcomes = new Set()
    const humanSpawns = config.locations[id].outdoorSpawns
      .filter(entry => config.types[entry.type].kind === 'human')
    assert.equal(humanSpawns.length, 2)
    assert.ok(humanSpawns.every(entry => entry.chance === 0.7))
    assert.equal(humanSpawns[0].chanceGroup, humanSpawns[1].chanceGroup)
    for (let day = 1; day <= 200; day++) {
      const entries = resolveOutdoorPatrols(config, id, 'night', day)
      const humans = entries.some(entry => entry.definition.kind === 'human')
      const monsters = entries.some(entry => entry.definition.kind === 'monster')
      outcomes.add(`${humans}:${monsters}`)
    }
    assert.deepEqual(outcomes, new Set(['true:true', 'true:false', 'false:true', 'false:false']))
  }
})

test('opposing patrol factions select living visible enemies in range and ignore allies', () => {
  const actor = (kind, x, overrides = {}) => ({ kind, health: 100, detectionRadius: 100,
    sprite: { x, y: 0, active: true, visible: true }, ...overrides })
  const human = actor('human', 0), ally = actor('human', 5), monster = actor('monster', 100)
  assert.equal(nearestPatrolEnemy(human, [ally, monster]), monster)
  assert.equal(nearestPatrolEnemy(monster, [human]), human)
  assert.equal(nearestPatrolEnemy(human, [ally, actor('monster', 101), actor('monster', 5, { health: 0 })]), undefined)
  monster.sprite.visible = false
  assert.equal(nearestPatrolEnemy(human, [monster]), undefined)
  monster.sprite.visible = true; monster.sprite.active = false
  assert.equal(nearestPatrolEnemy(human, [monster]), undefined)
})
