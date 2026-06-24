import { resolveColorTokens } from './color'
import { resolveComponent } from './component'
import { resolveCss } from './css'
import { TokenLegend } from './tokens'
import { resolveTypography, TypographySegment } from './typography'

export interface SerializeOptions {
  expandInstances: boolean
  legend: TokenLegend
}

export interface SerializedNode {
  type: string
  name: string
  visible?: boolean
  text?: string
  component?: string
  variant?: { [key: string]: string }
  props?: { [key: string]: string }
  token?: { [key: string]: string }
  segments?: Array<TypographySegment>
  css?: { [key: string]: string }
  children?: Array<SerializedNode>
}

function hasChildren(node: SceneNode): node is SceneNode & ChildrenMixin {
  return 'children' in node && Array.isArray((node as ChildrenMixin).children)
}

// Recursively converts a Figma node into a token-aware object:
//   token -> design-system semantic names (typography / color / component)
//   css   -> literal standard CSS from getCSSAsync()
export async function serializeNode(
  node: SceneNode,
  options: SerializeOptions
): Promise<SerializedNode> {
  const result: SerializedNode = {
    type: node.type,
    name: node.name
  }

  if (node.visible === false) {
    result.visible = false
  }

  if (node.type === 'TEXT') {
    result.text = node.characters
  }

  // Component instance -> name + variant, stop recursion at the boundary.
  const isInstance = node.type === 'INSTANCE'
  if (isInstance) {
    const info = await resolveComponent(node)
    if (info) {
      result.component = info.component
      options.legend.components.add(info.component)
      if (info.variant) {
        result.variant = info.variant
      }
      if (info.props) {
        result.props = info.props
      }
    }
  }

  // Design-system tokens.
  const token: { [key: string]: string } = {}

  if (node.type === 'TEXT') {
    const typography = await resolveTypography(node)
    if (typography) {
      if (typography.token) {
        token.typography = typography.token
        options.legend.typography.add(typography.token)
      } else if (typography.segments) {
        result.segments = typography.segments
        for (const segment of typography.segments) {
          if (segment.token) {
            options.legend.typography.add(segment.token)
          }
        }
      }
    }
  }

  const colors = await resolveColorTokens(node)
  if (colors.color) {
    token.color = colors.color
    options.legend.color.add(colors.color)
  }
  if (colors.background) {
    token.background = colors.background
    options.legend.color.add(colors.background)
  }
  if (colors.border) {
    token.border = colors.border
    options.legend.color.add(colors.border)
  }
  if (colors.shadow) {
    token.shadow = colors.shadow
    options.legend.effect.add(colors.shadow)
  }

  if (Object.keys(token).length > 0) {
    result.token = token
  }

  // Literal CSS straight from Figma.
  const css = await resolveCss(node)
  if (Object.keys(css).length > 0) {
    result.css = css
  }

  // Children — skip instance internals unless explicitly expanded.
  if (hasChildren(node) && (!isInstance || options.expandInstances)) {
    const children: Array<SerializedNode> = []
    for (const child of node.children) {
      children.push(await serializeNode(child, options))
    }
    if (children.length > 0) {
      result.children = children
    }
  }

  return result
}
