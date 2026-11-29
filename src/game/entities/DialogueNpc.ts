import type Phaser from 'phaser'
import type { DialogueController } from '../../app/contracts/interaction/dialogue'
import type { NpcDefinition } from '../../content/runtime/types'
import type { Hero } from './Hero'
import { Npc } from './Npc'
import type { QuestMarkerAnchor } from '../quests/markerTypes'

/**
 * Owns a resident sprite and dialogue interaction, exposing its position to shared quest labels.
 */
export class DialogueNpc extends Npc {
  private readonly dialogue: DialogueController
  private readonly context: {
    buildingId?: string
    roomId?: string
    npcId?: string
  }
  /**
   * Snapshot the head position and authored NPC identity for shared quest marker rendering.
   * @returns {QuestMarkerAnchor} Current sprite position and indoor visibility.
   */
  get questAnchor(): QuestMarkerAnchor {
    const id = this.context.npcId ?? ''
    return { ...this.context, id, target: { kind: 'npc', id },
      x: this.sprite.x, y: this.sprite.getBounds().top, visible: this.sprite.visible,
      prompt: this.questPrompt }
  }

  /**
   * Initialize the DialogueNpc instance and its collaborators.
   * @param {Scene} scene - Phaser scene that owns rendering and resources.
   * @param {NpcDefinition} definition - The definition supplied to this operation.
   * @param {number} x - Horizontal coordinate.
   * @param {number} groundY - The ground y supplied to this operation.
   * @param {DialogueController} dialogue - The dialogue supplied to this operation.
   * @param {{ buildingId?: string | undefined; roomId?: string | undefined; npcId?: string | undefined; }} context - The context supplied to this operation.
   * @returns {DialogueNpc} The initialized instance.
   */
  constructor(
    scene: Phaser.Scene,
    definition: NpcDefinition,
    x: number,
    groundY: number,
    dialogue: DialogueController,
    context: {
      buildingId?: string
      roomId?: string
      npcId?: string
    } = {}
  ) {
    super(scene, definition, x, groundY)
    this.dialogue = dialogue
    this.context = context
    this.setPrompt(`Enter · Talk to ${definition.name}`)
  }

  /**
   * Match the resident's visibility to the hero's current indoor context.
   * @param {string | undefined} buildingId - Occupied building, or outdoors when omitted.
   * @param {string | undefined} roomId - Occupied room, or the building corridor when omitted.
   * @returns {void} Completes the operation without returning a value.
   */
  setContext(
    buildingId?: string,
    roomId?: string
  ): void {
    this.setVisible(this.context.buildingId === buildingId && this.context.roomId === roomId)
  }

  /**
   * Check whether interact with is allowed.
   * @param {Hero} hero - The hero supplied to this operation.
   * @returns {boolean} Whether the requested condition is satisfied.
   */
  override canInteractWith(hero: Hero): boolean {
    return this.definition.dialogue !== undefined && super.canInteractWith(hero)
  }

  /**
   * Open the resident's authored conversation through the dialogue service.
   * @returns {void} Leaves scene rendering and quest tracking with their existing owners.
   */
  protected interact(): void {
    if (this.definition.dialogue) this.dialogue.openDialogue(
      this.definition.name,
      this.definition.dialogue,
      this.context.npcId
    )
  }
}
