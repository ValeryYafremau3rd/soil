import { UI_CONFIG } from '../../../content/runtime/interface/ui'

/**
 * Expose the player manual in menus while keeping developer documentation unlisted.
 * @returns {ReactElement} Keyboard-accessible manual link opening in a separate tab.
 */
export function DocumentLinks() {
  const manual = UI_CONFIG.documents.manual

  return <a className="ui-button" href={`${import.meta.env.BASE_URL}${manual.path}`}
    target="_blank" rel="noopener noreferrer">{manual.label}</a>
}
