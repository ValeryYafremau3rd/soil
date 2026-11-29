import { BUILDINGS } from '../../../content/runtime/world/buildings'
import { CONTENT } from '../../../content/catalogue'
import { CONTAINER_CONFIG } from '../../../content/runtime/inventory/containers'
import { DIALOGUES } from '../../../content/runtime/interface/dialogues'
import { FURNITURE } from '../../../content/runtime/world/furniture'
import { LOCATIONS } from '../../../content/runtime/world/locations'
import { NPCS } from '../../../content/runtime/actors/npcs'
import { PATROLS } from '../../../content/runtime/actors/patrols'
import { ROOMS } from '../../../content/runtime/world/rooms'
import { TASKBOARD_CONFIG } from '../../../content/runtime/world/taskboards'
import type { QuestDefinition } from '../../../domain/quests/quests'
import type { StoryConfig } from '../../../domain/quests/narrative/story'
import type { QuestMarkerContent } from './types'

// Services receive this assembled data; they never import Vite-owned discovery themselves.
export const QUEST_MARKER_CONTENT: QuestMarkerContent = {
  buildings: BUILDINGS, containers: CONTAINER_CONFIG, dialogues: DIALOGUES,
  furniture: FURNITURE, locations: LOCATIONS, npcs: NPCS, patrols: PATROLS, rooms: ROOMS,
  taskboards: TASKBOARD_CONFIG, story: CONTENT.data.story as StoryConfig,
  templates: CONTENT.data.quests as readonly QuestDefinition[],
}
