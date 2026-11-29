import { questTargetKey } from '../../../../domain/quests/tracking/targetKey.ts'
import type { QuestTarget } from '../../../../domain/quests/tracking/types'
import type { QuestDefinition } from '../../../../domain/quests/quests'
import type { StoryConfig } from '../../../../domain/quests/narrative/story'
import { placedQuestTargets } from '../../questTargets/placedTargets.ts'
import { requireCondition, unique } from '../assertions.ts'
import type { ContentContext } from '../context'

/**
 * Validate marker metadata after existing content checks retain their established ordering.
 * @param {ContentContext} context - Already validated world registries and quest definitions.
 * @param {StoryConfig} story - Existing interactive scenery registry.
 * @returns {void} Throws an authored quest path for unknown or duplicate target bindings.
 */
export function validateQuestTargets(context: ContentContext, story: StoryConfig): void {
  const registry = placedQuestTargets({ ...context, story, templates: context.quests }, true)
  const keys = new Set(registry.map(entry => questTargetKey(entry.target)))
  for (const quest of context.quests) {
    const path = `quests.json.${quest.id}`
    validateTargets(quest.startTargets ?? [], quest, context, keys, `${path}.startTargets`)
    for (const [index, stage] of quest.stages.entries()) {
      validateTargets(stage.targets ?? [], quest, context, keys, `${path}.stages[${index}].targets`)
    }
  }
}

/**
 * Check explicit namespaces while permitting only supported dynamic template placeholders.
 * @param {readonly QuestTarget[]} targets - Start-point or stage bindings.
 * @param {QuestDefinition} quest - Template owning source/destination or item placeholders.
 * @param {ContentContext} context - NPC and container namespaces.
 * @param {ReadonlySet<string>} keys - Existing placed-object identities, including disabled objects.
 * @param {string} path - Authored list path for diagnostics.
 * @returns {void} Rejects invalid targets without changing IDs or gameplay state.
 */
function validateTargets(
  targets: readonly QuestTarget[], quest: QuestDefinition, context: ContentContext,
  keys: ReadonlySet<string>, path: string,
): void {
  unique(targets.map(questTargetKey), path)
  for (const [index, target] of targets.entries()) {
    const valid = target.kind === 'npc' ? Boolean(context.npcs[target.id])
      || ['$source', '$destination'].includes(target.id) && Boolean(quest.destinations?.length)
      : ['$source', '$destination'].includes(target.id)
        ? Boolean(quest.destinations?.every(destination => destination.containerId))
        : keys.has(questTargetKey(target))
    requireCondition(valid, `${path}[${index}].id: unknown ${target.kind} target "${target.id}"`)
  }
}
