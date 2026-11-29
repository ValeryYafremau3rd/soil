import { roomContainerPlacements } from '../assembly/locations/roomContainerPlacements.ts'
import type { QuestTargetLocation } from '../../../domain/quests/tracking/types'
import type { QuestMarkerContent } from './types'

/**
 * Index authored storage destinations, including containers inside reusable rooms.
 * @param {QuestMarkerContent} content - Existing registries and reusable room definitions.
 * @param {boolean} [includeDisabled=false] - Include disabled objects for reference checks.
 * @returns {QuestTargetLocation[]} Immutable target contexts, including hidden interior objects.
 */
export function placedQuestTargets(
  content: QuestMarkerContent, includeDisabled = false,
): QuestTargetLocation[] {
  const containers = [...content.containers.placements,
    ...roomContainerPlacements(content.locations, content.buildings, content.rooms)]
    .filter(container => includeDisabled
      || container.enabled !== false && !container.developerStock)
  const storage: QuestTargetLocation[] = containers.map(container => ({ ...container,
    target: { kind: 'container', id: container.id } }))
  const interactions: QuestTargetLocation[] = content.story.interactions.map(object => ({
    ...object, target: { kind: 'interaction', id: object.id },
  }))
  const vehicles: QuestTargetLocation[] = content.furniture.placements
    .filter(object => (includeDisabled || object.enabled !== false)
      && content.furniture.types[object.type]?.action === 'vehicle')
    .map(object => ({ ...object, target: { kind: 'vehicle', id: object.id } }))
  return [...storage, ...interactions, ...roomQuestTargets(content), ...vehicles]
}

/**
 * Index corridor destinations independently of any loot hidden inside their rooms.
 * @param {QuestMarkerContent} content - District instances and reusable building room bindings.
 * @returns {QuestTargetLocation[]} Room identities scoped to their building and district.
 */
function roomQuestTargets(content: QuestMarkerContent): QuestTargetLocation[] {
  return content.locations.flatMap(location =>
    location.buildings.flatMap(instance =>
      (content.buildings[instance.type]?.rooms ?? []).map(room => ({
        locationId: location.id, buildingId: instance.id, roomId: room.id,
        target: { kind: 'room', id: room.id,
          locationId: location.id, buildingId: instance.id },
      }))))
}
