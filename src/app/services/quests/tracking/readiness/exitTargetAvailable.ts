import { planEscape } from '../../../../../domain/quests/narrative/escape.ts'
import { hasQuestItems } from '../../../../../domain/quests/quests.ts'
import type { QuestTarget } from '../../../../../domain/quests/tracking/types'
import type { QuestTrackingContext } from '../types'

/**
 * Show a departure target only after its existing story, route and carried-key checks pass.
 * @param {QuestTarget} target - Authored objective destination, which may be an exit.
 * @param {QuestTrackingContext} context - Read-only gameplay owners and story definitions.
 * @returns {boolean} Whether this target can guide the player toward an unlocked ending.
 */
export function exitTargetAvailable(target: QuestTarget, context: QuestTrackingContext): boolean {
  if (target.kind !== 'interaction') return true

  const route = context.content.story.interactions.find(object => object.id === target.id)?.route
  if (!route) return true

  const { quests, story, inventory, daytime } = context.queries
  const { flags, decisions } = story.getSnapshot()
  if (flags.prologue_complete || !flags.escape_routes_unlocked) return false
  if (route === 'official'
    && (!flags.official_exit_ready || decisions.government_exit_bargain !== 'accept')) return false

  const itemId = route === 'illegal' ? 'strange-key' : 'exit-permit'
  return hasQuestItems(inventory.getSnapshot().items, [{ itemId, quantity: 1 }])
    && Boolean(planEscape(quests.definitions, quests.getSnapshot().progress,
      route, daytime.getSnapshot().day))
}
