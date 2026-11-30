import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DAY_PHASES } from '../../src/app/contracts/world/daytime.ts'
import { resolveNpcPlacements } from '../../src/app/content/population/resolveNpcPlacements.ts'
import { validateContent } from '../../src/app/content/validateContent.ts'
import { catalogue, content } from '../helpers/content.mjs'

test('schedule facing overrides home facing and missing directions preserve legacy placements', () => {
  const locations = [{ id: 'home', npc: { type: 'resident', x: 20, facing: 'right' } }]
  const npcs = { resident: { schedule: {
    morning: { locationId: 'home', x: 80, facing: 'left' },
    afternoon: { locationId: 'home', x: 30 },
  } } }
  const placed = phase => resolveNpcPlacements(npcs, locations, 'home', phase)[0]
  assert.equal(placed('morning').facing, 'left')
  assert.equal(placed('afternoon').facing, 'right')
  assert.equal(placed('night').facing, 'right')
  delete locations[0].npc.facing
  assert.deepEqual(placed('afternoon'), { type: 'resident', x: 30, scale: 1 })
  assert.deepEqual(placed('night'), { type: 'resident', x: 20, scale: 1 })
  assert.equal(placed('morning').facing, 'left')
})

test('all authored NPC positions face the location or enclosing building center', () => {
  const { npcs, locations, buildings } = content()
  for (const location of locations) {
    const image = readFileSync(new URL(`../../public/${location.background.path}`, import.meta.url))
    const center = image.readUInt32BE(16) / image.readUInt32BE(20)
      * location.background.height * (location.background.scale ?? 1) / 2
    if (location.npc) {
      assert.equal(location.npc.facing, location.npc.x <= center ? 'right' : 'left')
    }
    for (const phase of DAY_PHASES) {
      for (const placement of resolveNpcPlacements(npcs, locations, location.id, phase)) {
        let target = center, x = placement.x
        if (placement.buildingId) {
          const instance = location.buildings.find(entry => entry.id === placement.buildingId)
          const building = buildings[instance.type]
          const room = building.rooms?.find(entry => entry.id === placement.roomId)
          const floor = building.inner.floors[room?.floor ?? placement.floor ?? 0]
          target = (floor.left + floor.right) / 2
          x += room?.x ?? 0
        }
        assert.equal(placement.facing, x <= target ? 'right' : 'left',
          `${placement.type} ${phase} at ${placement.buildingId ?? location.id}`)
      }
    }
  }
})

test('invalid facing values identify scheduled and fallback placement fields', () => {
  for (const target of ['schedule', 'home']) {
    const { data, sources } = catalogue()
    if (target === 'schedule') data.npcs.stranger.schedule.morning.facing = 'up'
    else data.locations.find(location => location.npc).npc.facing = true
    assert.throws(() => validateContent(data, sources), /facing/)
  }
})
