import { QuestMarkerService } from '../../src/app/services/quests/QuestMarkerService.ts'
import { TravelService } from '../../src/app/services/world/TravelService.ts'
import { storySetup } from './story.mjs'
import { content } from './content.mjs'
import { buildContainerSeeds } from '../../src/app/content/inventory/containerSeeds.ts'

/** Compose the shared tracker from real content and gameplay state owners under Node. */
export function markerSetup(session) {
  if (!session) {
    const data = content()
    session = storySetup([], 'night', () => ({}), buildContainerSeeds(data.containers, data.items))
  }
  const data = session.data
  const travel = new TravelService(data.locations, session.daytime)
  const markers = new QuestMarkerService({ ...data, templates: data.quests }, { ...session, travel })
  const labels = (questId, readyOnly = false) => markers.getSnapshot().labels
    .filter(label => label.questId === questId && (!readyOnly || label.ready))
  const namesAt = (kind, id) => [...new Set(markers.getSnapshot().labels
    .filter(label => label.ready && label.target.kind === kind && label.target.id === id)
    .map(label => label.questName))]
  return { ...session, travel, markers, labels, namesAt }
}
