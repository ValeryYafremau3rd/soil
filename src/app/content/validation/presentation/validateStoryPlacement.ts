import type { StoryInteraction } from '../../../../domain/quests/narrative/story'
import type { ContentContext } from '../context'
import { requireCondition as check } from '../assertions.ts'

/**
 * Reject story points that cannot be reached on their declared building floor.
 * @param {StoryInteraction} object - Point using building-local horizontal coordinates.
 * @param {ContentContext} context - Authored locations and building geometry.
 * @returns {void} Throws an object-specific diagnostic for invalid indoor placement.
 */
export function validateStoryPlacement(
  object: StoryInteraction, context: ContentContext,
): void {
  const location = context.locations.find(location => location.id === object.locationId)
  check(location, `story.json.${object.id}: unknown district`)
  const instance = location!.buildings.find(building => building.id === object.buildingId)
  if (!object.buildingId) {
    check(object.floor === undefined && object.roomId === undefined,
      `story.json.${object.id}: indoor context requires a building`)
    return
  }

  check(instance, `story.json.${object.id}: unknown building`)
  const building = context.buildings[instance!.type]
  const floor = building.inner.floors[object.floor ?? 0]
  check(floor, `story.json.${object.id}: unknown floor`)
  check(object.x >= floor!.left && object.x <= floor!.right,
    `story.json.${object.id}: position outside floor bounds`)
}
