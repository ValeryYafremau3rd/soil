import { trackQuests } from '../../../../domain/quests/tracking/trackQuests.ts'
import type { QuestDefinition, QuestStage } from '../../../../domain/quests/quests'
import type { QuestTargetLabel, TrackedQuest } from '../../../../domain/quests/tracking/types'
import type { QuestMarkerSnapshot } from '../../../contracts/progression/questMarkers'
import { availableTrackedQuests } from './availableQuests.ts'
import { resolveQuestTarget } from './resolveQuestTarget.ts'
import { questTargetReady } from './readiness/targetReadiness.ts'
import type { QuestTrackingContext } from './types'

/**
 * Derive one quest/stage index and its world/map labels from the existing state owners.
 * @param {QuestTrackingContext} context - Injected target registry and live gameplay queries.
 * @returns {QuestMarkerSnapshot} Complete statuses and labels shared by every presentation layer.
 */
export function buildQuestTrackingSnapshot(context: QuestTrackingContext): QuestMarkerSnapshot {
  const definitions = context.queries.quests.definitions
  const quests = trackQuests(definitions, context.queries.quests.getSnapshot().progress,
    availableTrackedQuests(context.queries))
  const labels = quests.flatMap(tracked => questLabels(tracked,
    definitions.find(quest => quest.id === tracked.id)!, context))
  const locations = Object.fromEntries(context.content.locations.map(location => [location.id,
    [...new Set(labels.filter(label => label.locationId === location.id)
      .map(label => label.questName))],
  ]))
  return { quests, labels, locations }
}

/**
 * Expose fixed-quest start points, then only current objectives once any quest is accepted.
 * @param {TrackedQuest} tracked - Derived quest/stage statuses.
 * @param {QuestDefinition} definition - Existing resolved gameplay definition.
 * @param {QuestTrackingContext} context - Target resolution and readiness queries.
 * @returns {QuestTargetLabel[]} Concrete labels, with no radiant pickup advertisements.
 */
function questLabels(
  tracked: TrackedQuest, definition: QuestDefinition, context: QuestTrackingContext,
): QuestTargetLabel[] {
  if (tracked.status === 'active') {
    return tracked.stages.filter(stage => stage.status === 'active').flatMap(stage =>
      targetLabels(definition, definition.stages.find(entry => entry.id === stage.id), context))
  }
  return tracked.available && !tracked.radiant ? targetLabels(definition, undefined, context) : []
}

/**
 * Attach the owning quest name to explicitly authored targets without inspecting stage triggers.
 * @param {QuestDefinition} quest - Quest providing the displayed name.
 * @param {QuestStage | undefined} stage - Active stage or a quest's start/retry points.
 * @param {QuestTrackingContext} context - Concrete target registry and owning service rules.
 * @returns {QuestTargetLabel[]} Map destinations and current world readiness for each point.
 */
function targetLabels(
  quest: QuestDefinition, stage: QuestStage | undefined, context: QuestTrackingContext,
): QuestTargetLabel[] {
  return (stage?.targets ?? quest.startTargets ?? []).flatMap(target =>
    resolveQuestTarget(target, context).flatMap(resolved => {
      const ready = questTargetReady(quest, stage, target, resolved, context)
      if (!stage && !ready) return []

      return [{ ...resolved, binding: target, questId: quest.id, questName: quest.name,
        ...(stage ? { stageId: stage.id } : {}), ready }]
    }))
}
