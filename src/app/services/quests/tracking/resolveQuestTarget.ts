import { questTargetKey } from '../../../../domain/quests/tracking/targetKey.ts'
import type { QuestTarget, QuestTargetLocation } from '../../../../domain/quests/tracking/types'
import type { QuestTrackingContext } from './types'
import { exitTargetAvailable } from './readiness/exitTargetAvailable.ts'

/**
 * Resolve authored target IDs into world contexts using one registry for maps and labels.
 * @param {QuestTarget} target - Explicit quest start or objective target.
 * @param {QuestTrackingContext} context - Current world, inventory and story facts.
 * @returns {QuestTargetLocation[]} Concrete existing targets sharing this binding.
 */
export function resolveQuestTarget(
  target: QuestTarget, context: QuestTrackingContext,
): QuestTargetLocation[] {
  if (target.kind === 'npc' && context.queries.story.isNpcAbsent(target.id)) return []
  if (!exitTargetAvailable(target, context)) return []
  const key = questTargetKey(target)
  return context.registry.filter(entry => questTargetKey(entry.target) === key)
}
