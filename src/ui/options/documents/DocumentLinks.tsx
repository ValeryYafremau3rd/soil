import { UI_CONFIG } from '../../../content/runtime/interface/ui'

/**
 * Open the shipped player and developer guides using native browser navigation.
 * @returns {ReactElement} Keyboard-accessible links that open PDFs in separate tabs.
 */
export function DocumentLinks() {
  return <>
    {Object.entries(UI_CONFIG.documents).map(([id, document]) =>
      <a key={id} className="ui-button" href={`${import.meta.env.BASE_URL}${document.path}`}
        target="_blank" rel="noopener noreferrer">{document.label}</a>)}
  </>
}
