import { activeQuestStages } from '../quests.ts'
import type { QuestDefinition, QuestProgress } from '../quests'
import type { TrackedQuest, TrackedQuestStage, TrackedQuestStatus } from './types'

/**
 * Derive quest and stage statuses without adding a second save format.
 * @param {readonly QuestDefinition[]} definitions - Resolved quests, including radiant runs.
 * @param {readonly QuestProgress[]} progress - Existing saved progress and parallel completion IDs.
 * @param {ReadonlySet<string>} available - Quests currently offered or retryable.
 * @returns {TrackedQuest[]} Complete quest index with explicit start points and stage target IDs.
 */
export function trackQuests(
  definitions: readonly QuestDefinition[], progress: readonly QuestProgress[],
  available: ReadonlySet<string>,
): TrackedQuest[] {
  return definitions.map(quest => {
    const run = progress.find(entry => entry.questId === quest.id)
    return { id: quest.id, name: quest.name, radiant: quest.repeatable === true,
      status: questStatus(quest, run), available: available.has(quest.id),
      startTargets: quest.startTargets ?? [], stages: trackStages(quest, run) }
  })
}

/**
 * Preserve failed runs separately from unaccepted and completed quests.
 * @param {QuestDefinition} quest - Quest definition whose last stage determines completion.
 * @param {QuestProgress | undefined} run - Recorded run, if accepted or automatically started.
 * @returns {TrackedQuestStatus} Current run status used by every marker consumer.
 */
function questStatus(quest: QuestDefinition, run?: QuestProgress): TrackedQuestStatus {
  if (!run) return 'inactive'
  if (run.failed) return 'failed'
  return run.stageIndex >= quest.stages.length ? 'completed' : 'active'
}

/**
 * Track parallel objectives independently while retaining all future stage targets for inspection.
 * @param {QuestDefinition} quest - Ordered objectives and authored target bindings.
 * @param {QuestProgress | undefined} run - Existing run position and completed parallel objectives.
 * @returns {TrackedQuestStage[]} All objective statuses in their original authored order.
 */
function trackStages(quest: QuestDefinition, run?: QuestProgress): TrackedQuestStage[] {
  const active = new Set(run ? activeQuestStages(quest, run).map(stage => stage.id) : [])
  return quest.stages.map((stage, index) => ({
    id: stage.id, targets: stage.targets ?? [],
    status: !run ? 'pending' : index < run.stageIndex || run.completedStageIds?.includes(stage.id)
      ? 'completed' : run.failed && index === run.stageIndex ? 'failed'
        : active.has(stage.id) ? 'active' : 'pending',
  }))
}
