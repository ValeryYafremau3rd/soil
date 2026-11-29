import type { TravelLocation } from '../../contracts/world/travel'
import type {
  BuildingDefinition, ContainerConfiguration, FurnitureConfiguration, NpcDefinition,
  PatrolConfiguration, RoomDefinition, TaskboardConfiguration,
} from '../../../content/runtime/types'
import type { DialogueDefinition } from '../../../domain/dialogue/dialogue'
import type { StoryConfig } from '../../../domain/quests/narrative/story'
import type { QuestDefinition } from '../../../domain/quests/quests'

/** Authored world data injected into target discovery, validation and quest tracking. */
export interface QuestMarkerContent {
  locations: readonly TravelLocation[]
  npcs: Readonly<Record<string, NpcDefinition>>
  dialogues: Readonly<Record<string, DialogueDefinition>>
  buildings: Readonly<Record<string, BuildingDefinition>>
  rooms: Readonly<Record<string, RoomDefinition>>
  containers: ContainerConfiguration
  furniture: FurnitureConfiguration
  taskboards: TaskboardConfiguration
  patrols: PatrolConfiguration
  story: StoryConfig
  templates: readonly QuestDefinition[]
}
