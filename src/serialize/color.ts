import { tokenName } from './tokens'

export interface ColorTokens {
  color?: string // text fill
  background?: string // shape / frame fill
  border?: string // stroke
  shadow?: string // effect style
}

// Reads the first bound variable for a paint-like field ("fills" / "strokes")
// and returns its variable name (the token), e.g. "gray-900" or "primary".
async function boundVariableName(
  node: SceneNode,
  field: 'fills' | 'strokes'
): Promise<string | undefined> {
  const bound = (node as unknown as { boundVariables?: Record<string, unknown> })
    .boundVariables
  if (!bound) {
    return undefined
  }
  const entry = bound[field]
  const binding = Array.isArray(entry) ? entry[0] : entry
  if (
    !binding ||
    typeof binding !== 'object' ||
    (binding as { type?: string }).type !== 'VARIABLE_ALIAS'
  ) {
    return undefined
  }
  const id = (binding as { id: string }).id
  const variable = await figma.variables.getVariableByIdAsync(id)
  return variable ? tokenName(variable.name) : undefined
}

// Reads a named paint/effect style id and returns its style name (the token).
async function styleName(styleId: unknown): Promise<string | undefined> {
  if (typeof styleId !== 'string' || styleId === '') {
    return undefined
  }
  const style = await figma.getStyleByIdAsync(styleId)
  return style ? tokenName(style.name) : undefined
}

// Resolves all color-family tokens for a node, mapped to their CSS role so
// Claude Code knows whether a token is a text color, background, border, or
// shadow. Literal hex/shadow values still live in the node's `css`.
export async function resolveColorTokens(
  node: SceneNode
): Promise<ColorTokens> {
  const result: ColorTokens = {}
  const isText = node.type === 'TEXT'
  const anyNode = node as unknown as {
    fillStyleId?: unknown
    strokeStyleId?: unknown
    effectStyleId?: unknown
  }

  // Fill: variable first, then paint style.
  const fillToken =
    (await boundVariableName(node, 'fills')) ??
    (await styleName(anyNode.fillStyleId))
  if (fillToken) {
    if (isText) {
      result.color = fillToken
    } else {
      result.background = fillToken
    }
  }

  // Stroke: variable first, then paint style.
  const strokeToken =
    (await boundVariableName(node, 'strokes')) ??
    (await styleName(anyNode.strokeStyleId))
  if (strokeToken) {
    result.border = strokeToken
  }

  // Effect (shadow) style.
  const effectToken = await styleName(anyNode.effectStyleId)
  if (effectToken) {
    result.shadow = effectToken
  }

  return result
}
