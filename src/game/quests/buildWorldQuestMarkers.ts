import type { QuestMarkerController } from '../../app/contracts/progression/questMarkers'
import { GAME_SETTINGS } from '../../content/runtime/rules/world'
import { questNamesBehindDoor } from '../../domain/quests/markers/markerDoors'
import { questTargetKey } from '../../domain/quests/tracking/targetKey'
import type { QuestTargetLabel } from '../../domain/quests/tracking/types'
import type { BuildingManager } from '../buildings/BuildingManager'
import type { ContainerManager } from '../containers/ContainerManager'
import type { FurnitureManager } from '../furniture/FurnitureManager'
import type { StoryWorld } from '../interactive/story/StoryWorld'
import type { CorpseManager } from '../containers/CorpseManager'
import type { DialogueNpc } from '../entities/DialogueNpc'
import type { NamedQuestAnchor, QuestMarkerAnchor } from './markerTypes'

/** Existing world anchors and the read-only index shared with the map. */
export interface MarkerWorld {
  furniture: Pick<FurnitureManager, 'questAnchors'>
  story: Pick<StoryWorld, 'questAnchors'>
  markers: QuestMarkerController
  buildings: Pick<BuildingManager, 'questDoors'>
  containers: Pick<ContainerManager, 'questAnchors'>
  corpses: Pick<CorpseManager, 'questAnchors'>
  /**
   * Read residents after the owning world applies schedule changes.
   * @returns {readonly Pick<DialogueNpc, 'questAnchor'>[]} Current resident anchor readers.
   */
  getNpcs(): readonly Pick<DialogueNpc, 'questAnchor'>[]
}

/**
 * Position the shared index's active labels on existing objects and enclosing entrances.
 * @param {MarkerWorld} world - Live scene anchors and the session's derived quest index.
 * @param {string} locationId - District currently rendered by this scene.
 * @returns {NamedQuestAnchor[]} Presentation-only text positions; no quest rules are inferred here.
 */
export function buildWorldQuestMarkers(world: MarkerWorld, locationId: string): NamedQuestAnchor[] {
  const labels = world.markers.getSnapshot().labels.filter(label =>
    label.locationId === locationId)
  const markers = worldAnchors(world).flatMap(anchor => namedAnchor(anchor, labels))
  const doors = world.buildings.questDoors.map(door => ({
    anchor: { ...door, y: door.y - (door.destinationRoomId
      ? GAME_SETTINGS.interaction.roomQuestOffset : GAME_SETTINGS.interaction.hintOffset) },
    names: questNamesBehindDoor(labels.map(label => ({
      ...label, names: [label.questName],
    })), door.destinationBuildingId, door.destinationRoomId),
  }))
  return [...markers, ...doors]
}

/**
 * Read geometry from its owning managers after they update indoor visibility and moving actors.
 * @param {MarkerWorld} world - Scene-owned objects and immutable anchor accessors.
 * @returns {QuestMarkerAnchor[]} Current object positions, including hidden door destinations.
 */
function worldAnchors(world: MarkerWorld): QuestMarkerAnchor[] {
  return [...world.furniture.questAnchors, ...world.story.questAnchors,
    ...world.containers.questAnchors, ...world.corpses.questAnchors,
    ...world.getNpcs().map(npc => npc.questAnchor)]
}

/**
 * Match an object's authored identity to the index, keeping one title per quest at that point.
 * @param {QuestMarkerAnchor} anchor - Existing sprite or prop position.
 * @param {readonly QuestTargetLabel[]} labels - Active quest labels for this district.
 * @returns {NamedQuestAnchor[]} One named anchor, or none when no active binding matches.
 */
function namedAnchor(
  anchor: QuestMarkerAnchor, labels: readonly QuestTargetLabel[],
): NamedQuestAnchor[] {
  if (!anchor.target) return []

  const key = questTargetKey(anchor.target)
  const names = [...new Set(labels.filter(label => questTargetKey(label.target) === key)
    .map(label => label.questName))]
  return names.length ? [{ anchor: { ...anchor, id: `${key}:${anchor.id}` }, names,
    buildingId: anchor.buildingId, roomId: anchor.roomId }] : []
}
