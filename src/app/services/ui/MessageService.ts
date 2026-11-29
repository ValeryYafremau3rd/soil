import type { GameMessage, MessageController, MessagePresentation } from '../../contracts/presentation/messages'
import { ObservableStore } from '../core/ObservableStore.ts'

/**
 * Owns message service state and behavior.
 */
export class MessageService extends ObservableStore<{
  messages: readonly GameMessage[]
}> implements MessageController {
  private nextId = 1

  /**
   * Initialize the MessageService instance and its collaborators.
   * @returns {MessageService} The initialized instance.
   */
  constructor() {
    super({ messages: [] })
  }

  /**
   * Replace the bottom notification while retaining independent floating success feedback.
   * @param {string} text - Message to show; blank text leaves the current message unchanged.
   * @param {MessagePresentation} [presentation] - Defaults to a bottom notification.
   * @returns {void} Publishes a fresh ID so repeated messages restart their visible lifetime.
   */
  show = (
    text: string,
    presentation?: MessagePresentation
  ): void => {
    if (text.trim()) this.publish({
      messages: [
        ...this.snapshot.messages.filter(message =>
          presentation === 'success' || message.presentation === 'success'),
        { id: this.nextId++, text, ...(presentation ? { presentation } : {}) }
      ]
    })
  }

  /**
   * Perform dismiss for MessageService.
   * @param {number} id - The id supplied to this operation.
   * @returns {void} Completes the operation without returning a value.
   */
  dismiss = (id: number): void => {
    if (this.snapshot.messages.some(message => message.id === id)) this.publish({ messages: this.snapshot.messages.filter(message => message.id !== id) })
  }
}
