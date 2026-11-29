import type { ContentInput } from './validateContent'
import type { ItemDefinition } from '../../content/runtime/types'
import type { QuestDefinition } from '../../domain/quests/quests'
import type { DialogueDefinition } from '../../domain/dialogue/dialogue'
import { buildFindItemRequests } from './assembly/findItemRequests.ts'
import { expandLocationFiles } from './assembly/locations/expandLocationFiles.ts'
import { assemblePatrolFiles } from './assembly/actors/assemblePatrolFiles.ts'
import { assembleHeroFiles } from './assembly/actors/assembleHeroFiles.ts'
import { assembleUiFiles } from './assembly/interface/assembleUiFiles.ts'
import { lootTableFiles } from './assembly/lootTableFiles.ts'
import { ContentFileRegistry } from './assembly/ContentFileRegistry.ts'
import { collectLocationPlacements } from './assembly/collectLocationPlacements.ts'

/**
 * Assembled runtime content and source paths used for validation diagnostics.
 */
export interface ContentCatalogue {
  data: ContentInput
  sources: Record<string, string>
}

/**
 * Assemble authored files independently of the filesystem and bundler.
 * @param {Record<string, unknown>} files - The files supplied to this operation.
 * @returns {ContentCatalogue} The result described by the TypeScript return signature.
 */
export function assembleContent(files: Record<string, unknown>): ContentCatalogue {
  // Design notes are retained in authored files, never treated as runtime schema fields.
  files = Object.fromEntries(Object.entries(files).map(([path, value]) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return [path, value]

    const runtime = { ...value } as Record<string, unknown>
    delete runtime._codex
    return [path, runtime]
  }))
  files = lootTableFiles(files)
  const origins = new Map<object, string>()
  files = expandLocationFiles(files, origins)
  const sources: Record<string, string> = {}
  files = assemblePatrolFiles(files, sources)
  files = assembleHeroFiles(files, sources)
  files = assembleUiFiles(files, sources)
  const catalogue = new ContentFileRegistry(files, sources, origins)
  const placements: unknown[] = []
  const taskboards: unknown[] = []
  const furniture: unknown[] = []
  // Location ownership is authored once; flatten only at the runtime boundary.
  const locations = catalogue.list('locations').map((location, index) => {
    collectLocationPlacements(location, index, 'containers', placements, sources, origins)
    collectLocationPlacements(location, index, 'taskboards', taskboards, sources, origins)
    collectLocationPlacements(location, index, 'furniture', furniture, sources, origins)
    const definition = { ...location }
    delete definition.containers
    delete definition.taskboards
    delete definition.furniture

    return definition
  })
  sources['containers.json'] = 'src/content/containers/settings.json'
  sources['difficulty.json'] = 'src/content/difficulty.json'
  sources['skills.json'] = 'src/content/skills.json'
  sources['advice.json'] = 'src/content/advice.json'
  const items = catalogue.list('items')
  const requests = buildFindItemRequests(
    items as unknown as ItemDefinition[],
    catalogue.list('uests', 'quests') as unknown as QuestDefinition[],
    catalogue.registry('dialogues', 'dialogues.json') as unknown as
      Record<string, DialogueDefinition>
  )

  for (const quest of requests.quests) {
    if (!sources[`quests.json.${quest.id}`] && quest.findItem) {
      sources[`quests.json.${quest.id}`] = sources[`items.json.${quest.findItem}`]
    }
  }

  return {
    sources,
    data: {
      buildings: catalogue.registry('buildings', 'buildings.json'),
      npcs: catalogue.registry('npc', 'npcs.json'),
      rooms: catalogue.registry('rooms', 'rooms.json'),
      furniture: {
        types: catalogue.registry('furniture/types', 'furniture.json.types'),
        placements: furniture,
      },
      quests: requests.quests,
      dialogues: requests.dialogues,
      items,
      locations,
      taskboards: {
        types: catalogue.registry('taskboards', 'taskboards.json.types'),
        placements: taskboards,
      },
      patrols: {
        types: catalogue.registry('patrols/types', 'patrols.json.types'),
        locations: catalogue.registry('patrols/locations', 'patrols.json.locations')
      },
      containers: {
        ...(files['./containers/settings.json'] as object),
        types: catalogue.registry('containers/types', 'containers.json.types'),
        lootTables: catalogue.registry('loot-tables', 'containers.json.lootTables'), placements
      },
      audio: files['./audio.json'],
      story: files['./story.json'],
      hero: files['./hero.json'],
      settings: files['./settings.json'],
      ui: files['./ui.json'],
      daytime: files['./daytime.json'],
      difficulty: files['./difficulty.json'],
      skills: files['./skills.json'],
      advice: files['./advice.json'],
    }
  }
}
