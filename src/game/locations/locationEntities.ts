import type Phaser from 'phaser'
import type { DialogueController } from '../../app/contracts/interaction/dialogue'
import type { TravelLocation } from '../../app/contracts/world/travel'
import { BUILDINGS, buildingSprites } from '../../content/runtime/world/buildings'
import { NPCS } from '../../content/runtime/actors/npcs'
import { ConfiguredBuilding } from '../buildings/ConfiguredBuilding'
import { DialogueNpc } from '../entities/DialogueNpc'
import { Npc } from '../entities/Npc'
import { preloadSprites } from '../rendering/animations/prepareSprites'
import { interiorNpcScale } from '../rendering/actors/interiorNpcScale'
import { LOCATIONS } from '../../content/runtime/world/locations'
import type { DayPhase } from '../../app/contracts/world/daytime'
import { resolveNpcPlacements } from '../../app/content/population/resolveNpcPlacements'
import { ROOMS } from '../../content/runtime/world/rooms'
import { HERO_SETTINGS } from '../../content/runtime/actors/hero'
import { GAME_SETTINGS, MINIMUM_INTERIOR_HEIGHT } from '../../content/runtime/rules/world'
import type { StoryController } from '../../app/contracts/world/story'

/**
 * Queue location entities assets for loading.
 * @param {Scene} scene - Phaser scene that owns rendering and resources.
 * @param {TravelLocation} location - The location supplied to this operation.
 * @returns {void} Completes the operation without returning a value.
 */
export function preloadLocationEntities(
  scene: Phaser.Scene,
  location: TravelLocation
): void {
  preloadSprites(scene, location.buildings.filter(placement => placement.enabled !== false)
    .flatMap(placement => buildingSprites(BUILDINGS[placement.type])))

  for (const definition of Object.values(NPCS)) Npc.preloadAssets(scene, definition)
}

/**
 * Create location npcs.
 * @param {Scene} scene - Phaser scene that owns rendering and resources.
 * @param {TravelLocation} location - The location supplied to this operation.
 * @param {number} groundY - The ground y supplied to this operation.
 * @param {DialogueController} dialogue - The dialogue supplied to this operation.
 * @param {"morning" | "afternoon" | "evening" | "night"} phase - The phase supplied to this operation.
 * @param {object | undefined} story - Persistent NPC absence and narrative reply gates.
 * @returns {DialogueNpc[]} The result described by the TypeScript return signature.
 */
export function createLocationNpcs(
  scene: Phaser.Scene,
  location: TravelLocation,
  groundY: number,
  dialogue: DialogueController,
  phase: DayPhase,
  story?: Pick<StoryController, 'isNpcAbsent' | 'canChoose'>,
) {
  return resolveNpcPlacements(NPCS, LOCATIONS, location.id, phase)
    .filter(placement => !story?.isNpcAbsent(placement.type)).map(placement => {
    const definition = NPCS[placement.type]
    let x = placement.x, y = groundY, scale = (definition.scale ?? 1) * placement.scale
    if (placement.buildingId) {
      const instance = location.buildings.find(building => building.id === placement.buildingId)!
      const building = BUILDINGS[instance.type]
      const buildingScale = building.scale * (instance.scale ?? 1)
      const room = building.rooms?.find(room => room.id === placement.roomId)
      const floor = building.inner.floors[room?.floor ?? placement.floor ?? 0]
      const left = instance.entranceX - building.entranceX * buildingScale
      x = left + ((room?.x ?? 0) + placement.x) * buildingScale
      y = groundY + (floor.y - building.inner.groundY) * buildingScale
      const clearance = Math.max(
        (room ? ROOMS[room.type].groundY - ROOMS[room.type].bounds.ceiling : floor.y - floor.ceiling) * buildingScale,
        MINIMUM_INTERIOR_HEIGHT
      )
      // Indoor schedule scales do not stack with the hero's context reduction.
      scale = interiorNpcScale(
        definition,
        HERO_SETTINGS,
        clearance,
        GAME_SETTINGS.interaction.interiorHeadroom
      )
    }

    const npc = new DialogueNpc(
      scene,
      // Authored civilian sheets face right; preserve legacy flipX when facing is omitted.
      { ...definition, scale,
        flipX: placement.facing ? placement.facing === 'left' : definition.flipX },
      x,
      y,
      dialogue,
      { ...placement, npcId: placement.type }
    )
    npc.setContext()

    return npc
  })
}

/**
 * Create location entities.
 * @param {Scene} scene - Phaser scene that owns rendering and resources.
 * @param {TravelLocation} location - The location supplied to this operation.
 * @param {number} groundY - The ground y supplied to this operation.
 * @param {DialogueController} dialogue - The dialogue supplied to this operation.
 * @param {"morning" | "afternoon" | "evening" | "night"} phase - The phase supplied to this operation.
 * @param {object | undefined} story - Persistent NPC absence and narrative reply gates.
 * @returns {{ buildings: ConfiguredBuilding[]; npcs: DialogueNpc[]; }} The result described by the TypeScript return signature.
 */
export function createLocationEntities(
  scene: Phaser.Scene,
  location: TravelLocation,
  groundY: number,
  dialogue: DialogueController,
  phase: DayPhase,
  story?: Pick<StoryController, 'isNpcAbsent' | 'canChoose'>,
) {
  return {
    buildings: location.buildings.filter(placement => placement.enabled !== false)
      .map(placement => new ConfiguredBuilding(
        scene,
        placement.id,
        {
          ...BUILDINGS[placement.type],
          scale: BUILDINGS[placement.type].scale * (placement.scale ?? 1),
        },
        placement.entranceX,
        groundY
      )),
    npcs: createLocationNpcs(scene, location, groundY, dialogue, phase, story),
  }
}
