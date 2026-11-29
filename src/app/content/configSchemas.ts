import { audioSchema } from './schemas/interface/audio.ts'
import { storySchema } from './schemas/gameplay/story.ts'
import type { Schema } from './schema'
import { adviceSchema } from './schemas/interface/advice.ts'
import { buildingsSchema } from './schemas/world/buildings.ts'
import { containersSchema } from './schemas/inventory/containers.ts'
import { daytimeSchema } from './schemas/gameplay/daytime.ts'
import { dialoguesSchema } from './schemas/dialogues.ts'
import { difficultySchema } from './schemas/gameplay/difficulty.ts'
import { furnitureSchema } from './schemas/world/furniture.ts'
import { heroSchema } from './schemas/actors/hero.ts'
import { itemsSchema } from './schemas/inventory/items.ts'
import { locationsSchema } from './schemas/world/locations.ts'
import { npcsSchema } from './schemas/actors/npcs.ts'
import { patrolsSchema } from './schemas/actors/patrols.ts'
import { questsSchema } from './schemas/gameplay/quests.ts'
import { roomsSchema } from './schemas/world/rooms.ts'
import { settingsSchema } from './schemas/interface/settings.ts'
import { skillsSchema } from './schemas/gameplay/skills.ts'
import { taskboardsSchema } from './schemas/world/taskboards.ts'
import { uiSchema } from './schemas/interface/ui.ts'

export const CONFIG_SCHEMAS: Record<string, Schema> = {
  story: storySchema,
  audio: audioSchema,
  advice: adviceSchema,
  quests: questsSchema,
  skills: skillsSchema,
  difficulty: difficultySchema,
  patrols: patrolsSchema,
  taskboards: taskboardsSchema,
  daytime: daytimeSchema,
  buildings: buildingsSchema,
  rooms: roomsSchema,
  furniture: furnitureSchema,
  npcs: npcsSchema,
  containers: containersSchema,
  locations: locationsSchema,
  items: itemsSchema,
  dialogues: dialoguesSchema,
  hero: heroSchema,
  settings: settingsSchema,
  ui: uiSchema,
}
