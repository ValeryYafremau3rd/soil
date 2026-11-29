import type { DialogueChoice, DialogueDefinition } from './dialogue'

/**
 * Resolve the quest represented by a reply or its immediate quest submenu.
 * @param {DialogueChoice} choice - Reply being displayed.
 * @param {DialogueDefinition} definition - Conversation containing linked submenus.
 * @returns {string | undefined} Unambiguous quest ID, when this reply represents a quest.
 */
export function choiceQuestId(
  choice: DialogueChoice,
  definition: DialogueDefinition,
): string | undefined {
  const direct = choice.questId ?? choice.acceptQuestId ?? choice.questTopic
  if (direct) return direct
  if (!choice.next || choice.id === 'back') return undefined

  const ids = new Set(definition.nodes[choice.next]?.choices
    .map(reply => reply.questId ?? reply.acceptQuestId ?? reply.questTopic)
    .filter((id): id is string => Boolean(id)))
  return ids.size === 1 ? [...ids][0] : undefined
}

/**
 * Remove editorial tags while retaining social-action badges and explicit requirements.
 * @param {DialogueChoice} choice - Reply identifying return actions and skill requirements.
 * @param {string} text - Authored text with current social skill substitutions.
 * @returns {string} Reply ready for requirement and quest-name prefixes.
 */
export function cleanChoiceLabel(choice: DialogueChoice, text: string): string {
  if (choice.id === 'back') return '[Back]'

  return text.replace(/\[([^\]]*)\]/g, (_match, badge: string) => {
    const normalized = badge.replace(/^Persuade|^Diplomacy/, 'Persuasion')
      .replace(/^Intimidate\b/, 'Intimidation')
    return /^(Persuasion|Barter|Intimidation)(\s+\d+(\/\d+)?)?$/.test(normalized)
      ? `[${normalized}]` : text.trim() === `[${badge}]` ? badge : ''
  }).replace(/ {2,}/g, ' ').trim()
}

/**
 * Place the authored quest name before all other reply labels.
 * @param {string} text - Clean reply with any requirement badges already applied.
 * @param {string | undefined} title - Authored title of the associated quest.
 * @param {boolean} repeatable - Whether the quest is radiant; defaults to false.
 * @returns {string} Quest-prefixed reply, or the ordinary reply when unrelated to a quest.
 */
export function prefixQuestLabel(text: string, title?: string, repeatable = false): string {
  const label = title ? `[${title}] ${text}` : text
  return repeatable ? `[Repeatative] ${label}` : label
}
