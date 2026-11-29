import { GAME_SETTINGS } from '../../../content/runtime/rules/world'

/** One physical key paired with the action described beside its diagram. */
interface Binding {
  key: string
  action: string
}

/**
 * Draw a keycap and its connected action caption without making it a clickable control.
 * @param {{keyName: string, action: string}} props - Printed key and its action caption.
 * @returns {ReactElement} Accessible key and caption pair.
 */
export function KeyBinding({ keyName, action }: { keyName: string; action: string }) {
  return <div className="control-binding">
    <kbd>{keyName}</kbd><span className="control-binding__line" aria-hidden="true" />
    <span>{action}</span>
  </div>
}

/**
 * Arrange movement or navigation keys in the familiar inverted-T keyboard shape.
 * @param {object} props - Whether to show menu arrows instead of configured movement keys.
 * @returns {ReactElement} Four labelled keys with the upper key centered above the lower row.
 */
export function KeyBindingDiagram({ navigation = false }: { navigation?: boolean }) {
  const input = GAME_SETTINGS.input
  const bindings: Binding[] = navigation ? [
    { key: '↑', action: 'Previous option' },
    { key: '←', action: 'Previous tab / option' },
    { key: '↓', action: 'Next option' },
    { key: '→', action: 'Next tab / option' },
  ] : [
    { key: input.up, action: 'Stairs up' },
    { key: input.left, action: 'Move left' },
    { key: input.down, action: 'Stairs down' },
    { key: input.right, action: 'Move right' },
  ]

  return <div className="control-key-diagram">
    {bindings.map(binding => <KeyBinding key={binding.key}
      keyName={binding.key} action={binding.action} />)}
  </div>
}
