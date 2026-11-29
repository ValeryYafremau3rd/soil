import { resolveNpcPlacements } from '../population/resolveNpcPlacements.ts'
import type { DayPhase } from '../../contracts/world/daytime'
import type { QuestTargetLocation } from '../../../domain/quests/tracking/types'
import type { QuestMarkerContent } from './types'

/**
 * Resolve NPC target IDs to current schedules, or their known off-hours destination for maps.
 * @param {QuestMarkerContent} content - NPC roster, authored homes and recovery notices.
 * @param {DayPhase} phase - Current schedule phase.
 * @param {readonly string[]} absent - Residents removed by persistent story consequences.
 * @returns {QuestTargetLocation[]} NPC or recovery-note contexts with live presence flags.
 */
export function npcQuestTargets(
  content: QuestMarkerContent, phase: DayPhase, absent: readonly string[],
): QuestTargetLocation[] {
  return Object.entries(content.npcs).flatMap(([id, npc]) => {
    if (absent.includes(id)) return []

    const current = content.locations.flatMap(location => resolveNpcPlacements(
      { [id]: npc }, content.locations, location.id, phase)
      .map(placement => ({ ...placement, locationId: location.id })))
    const known = npc.schedule?.[phase]
    const home = content.locations.find(location => location.npc?.type === id)
    const contexts = current.length ? current : known ? [known]
      : home ? [{ locationId: home.id }] : []
    return contexts.map(context => ({ ...context, target: { kind: 'npc' as const, id },
      present: current.length > 0 }))
  })
}
