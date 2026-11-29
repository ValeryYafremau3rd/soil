import { canCompleteStage, hasQuestItems } from '../../../../../domain/quests/quests.ts'
import type { QuestDefinition, QuestStage } from '../../../../../domain/quests/quests'
import type { QuestTarget, QuestTargetLocation } from '../../../../../domain/quests/tracking/types'
import type { QuestTrackingContext } from '../types'

/**
 * Use owning quest rules to distinguish a world action from an active map destination.
 * @param {QuestDefinition} quest - Quest whose stage or start owns this binding.
 * @param {QuestStage | undefined} stage - Active objective; absent for a pickup or retry point.
 * @param {QuestTarget} target - Authored binding before item or missing-resident resolution.
 * @param {QuestTargetLocation} resolved - Concrete point and its current NPC presence.
 * @param {QuestTrackingContext} context - Existing eligibility queries and state owners.
 * @returns {boolean} Whether the overhead marker can represent an action available now.
 */
export function questTargetReady(
  quest: QuestDefinition, stage: QuestStage | undefined, target: QuestTarget,
  resolved: QuestTargetLocation, context: QuestTrackingContext,
): boolean {
  if (resolved.present === false) return false
  if (!stage) return true
  const { queries } = context
  if (stage.phases && !stage.phases.includes(queries.daytime.getSnapshot().phase)) return false
  if (target.kind === 'npc' && stage.trigger.kind === 'dialogue') {
    return npcStageReady(quest, stage, context)
  }
  return stageInventoryReady(stage, target, context)
}

/**
 * Match the authored dialogue action and its independent narrative/prerequisite gates.
 * @param {QuestDefinition} quest - Current quest definition.
 * @param {QuestStage} stage - Dialogue objective selected by the tracking index.
 * @param {QuestTrackingContext} context - Existing dialogue and quest capability queries.
 * @returns {boolean} Whether this NPC can advance the exact stage now.
 */
function npcStageReady(
  quest: QuestDefinition, stage: QuestStage, context: QuestTrackingContext,
): boolean {
  if (stage.trigger.kind !== 'dialogue') return false
  const { npcId, choiceId } = stage.trigger
  if (!context.queries.quests.canAdvanceDialogue(quest.id, npcId, choiceId)) return false

  const npc = context.content.npcs[npcId]
  const dialogue = npc?.dialogue ?? context.content.dialogues[npc?.dialogueId ?? '']
  return Object.values(dialogue?.nodes ?? {}).some(node => node.choices.some(choice =>
    choice.questId === quest.id && (choice.questChoiceId ?? choice.id) === choiceId
    && (!choice.requiresQuest || context.queries.quests.isCompleted(choice.requiresQuest))
    && context.queries.story.canChoose(choice)))
}

/**
 * Check carried goods, historical collection credit and actual pickup-source quantities.
 * @param {QuestStage} stage - Current objective.
 * @param {QuestTarget} target - Explicit destination whose pickup contents may satisfy the stage.
 * @param {QuestTrackingContext} context - Current inventory snapshot.
 * @returns {boolean} Whether the target can satisfy this objective's inventory conditions.
 */
function stageInventoryReady(
  stage: QuestStage, target: QuestTarget, context: QuestTrackingContext,
): boolean {
  const inventory = context.queries.inventory.getSnapshot()
  if (target.kind === 'container' && stage.trigger.kind === 'inventory') {
    // A pickup marker leads to missing goods; carrying them is the stage's completion condition.
    return canCompleteStage(stage, inventory.containers[target.id]?.items ?? [])
  }
  if (stage.trigger.kind === 'loot') {
    const items = inventory.containers[stage.trigger.containerId]?.items ?? []
    return items.length > 0 && hasQuestItems(items, stage.requiredItems)
  }
  return canCompleteStage(stage, inventory.items,
    stage.collectedFrom ? inventory.containers[stage.collectedFrom] : undefined)
}

