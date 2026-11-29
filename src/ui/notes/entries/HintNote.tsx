import { UI_CONFIG } from '../../../content/runtime/interface/ui'

/**
 * Display a survival hint from the shared loading and death screen advice.
 * @param {object} props - The selected hint entry.
 * @param {string} props.id - Zero-based index in the authored hint list.
 * @returns {Element} The hint heading and complete advice text.
 */
export function HintNote({ id }: { id: string }) {
  return <>
    <h3>Hint {Number(id) + 1}</h3>
    <p>{UI_CONFIG.death.tips[Number(id)]}</p>
  </>
}
